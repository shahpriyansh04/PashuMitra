"""
RAG Handler - answers questions from the bundled guides, with the page of every source
"""
import re
from collections import defaultdict, deque
from typing import Dict, List

from langchain_core.messages import HumanMessage, SystemMessage
from pydantic import BaseModel, Field

from config import Config
from guide_index import expand, load_index, section_pattern, tokenize
from llm import call_llm, llm_available


# Pydantic models for structured output
class Reference(BaseModel):
    """A reference to a source document"""
    filename: str = Field(description="The name of the source file")
    page_number: int = Field(description="The page number in the source")
    line_number: int = Field(description="The line number in the source")
    keyword: str = Field(description="A short phrase copied exactly from the source, used to highlight the passage in the PDF")


class ResponseWithReferences(BaseModel):
    """Response with citations """
    response: str = Field(description="The answer to the user's question")
    references: List[Reference] = Field(description="List of source references used")


SYSTEM_PROMPT = """You are a helpful AI assistant specializing in farm animal diseases and biosecurity.
Answer questions based on the provided context from documentation.

Rules:
1. Answer based only on the provided context
2. If the context doesn't contain enough information, say so clearly
3. Provide clear, actionable information for farmers
4. Include all references used
5. Consider conversation history for context
6. For a sick animal, tell the farmer to have a vet confirm the disease

Context:
{context}

Conversation History:
{history}

The language in which you need to respond {language}
You need to always answer in this language

Provide your response with the answer and list of references."""


class RAGHandler:
    """Handle questions about the guides"""

    def __init__(self):
        self.index = load_index()
        # Recent questions and answers of each farmer, so chats never mix
        self.history: Dict[str, deque] = defaultdict(lambda: deque(maxlen=10))

    def handle(self, query: str, language: str = "english", farm_type: str = "", user_id: str = "", **_) -> Dict:
        passages = self.index.search(query, Config.RAG_TOP_K, farm_type=farm_type or "")
        if llm_available():
            answer = self._generate_response(query, passages, language, self.history[user_id])
            result = {**answer.model_dump(), "demo": False}
        else:
            result = {**self._quote_guides(query, passages), "demo": True}

        self.history[user_id].append(f"user: {query}")
        self.history[user_id].append(f"assistant: {result['response']}")
        return {"type": "RAG", **result}

    @staticmethod
    def _generate_response(query: str, passages: List[Dict], language: str, history) -> ResponseWithReferences:
        context = "\n\n".join(
            f"[Source {i} - File: {p['metadata']['filename']}, Page: {p['metadata']['page_number']}, "
            f"Line: {p['metadata']['line_number']}]\n{p['content']}"
            for i, p in enumerate(passages, 1)
        )
        messages = [
            SystemMessage(content=SYSTEM_PROMPT.format(context=context, history="\n".join(history), language=language)),
            HumanMessage(content=query),
        ]
        return call_llm(lambda llm: llm.with_structured_output(ResponseWithReferences).invoke(messages))

    def _quote_guides(self, query: str, passages: List[Dict]) -> Dict:
        """Without a language model: the sentences of the guides that match the question best."""
        terms = {term: weight * self.index.rarity(term) for term, weight in expand(query).items()}
        heading = section_pattern(query)
        # The rarest word of the question is its subject, e.g. "newcastle"
        subject = max((t for t in tokenize(query) if t in terms), key=terms.get, default="")
        candidates = []
        quoted_section = False
        for rank, passage in enumerate(passages):
            sentences = split_sentences(passage["content"])
            # The first passage with a heading that answers the question is quoted in order
            found = heading.search(passage["content"]) if heading and not quoted_section else None
            in_section = split_sentences(passage["content"][found.start():])[:3] if found else []
            quoted_section = quoted_section or bool(in_section)
            for sentence in sentences:
                words = set(tokenize(sentence))
                if sentence in in_section:
                    score = 100 - in_section.index(sentence)
                elif not heading or subject in words:
                    score = sum(terms.get(word, 0) for word in words) * (1 - 0.06 * rank)
                else:
                    continue
                if score <= 0:
                    continue
                candidates.append((score, sentence, passage["metadata"]))
        candidates.sort(key=lambda c: c[0], reverse=True)

        chosen, seen = [], set()
        for _score, sentence, metadata in candidates:
            if sentence.lower() not in seen:
                seen.add(sentence.lower())
                chosen.append((sentence, metadata))
            if len(chosen) == 4:
                break
        if not chosen:
            return {"response": "I could not find this in the guides. Try asking about a disease, visitors, disinfection or carcass disposal.", "references": []}

        lines = ["**From the biosecurity guides:**", ""]
        references = []
        for number, (sentence, metadata) in enumerate(chosen, 1):
            lines.append(f"{number}. {sentence}")
            references.append({**metadata, "keyword": " ".join(sentence.split()[:12])})
        lines += ["", "If an animal is sick, ask a vet before treating it."]
        return {"response": "\n".join(lines), "references": references}


# Section titles run into the first sentence once line breaks are gone
HEADINGS = re.compile(
    r"^(?:(?i:Clinical signs?|Clinical symptoms|Transmission|Treatment(?: and control)?|Prevention(?:s)?(?: and control)?|"
    r"Diagnosis|Differential Diagnosis|Biosecurity measures|Sample collection)\s+(?=[A-Z]))+")


def split_sentences(text: str) -> List[str]:
    """Whole sentences or list items of a passage, without headers and cut-off ends."""
    text = re.sub(r"\n\s*\n", ". ", text)
    text = re.sub(r"\s*\n\s*", " ", text)
    parts = re.split(r"(?<=[.;:])\s+|\s*[•·]\s*|\s(?=\d{1,2}\.\s[A-Z])", text)
    sentences = []
    for part in parts:
        part = re.sub(r"^\d{1,2}\.\s+", "", part).strip(" -")
        part = HEADINGS.sub("", part)
        if 45 <= len(part) <= 320 and part[0].isupper() and part[-1] in ".;" and "?" not in part and "Yes No" not in part and not part.isupper():
            sentences.append(part.rstrip(";") if part.endswith(";") else part)
    return sentences

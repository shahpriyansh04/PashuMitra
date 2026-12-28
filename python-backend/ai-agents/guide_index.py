"""
Search in the bundled biosecurity guides.

`python guide_index.py` splits the PDFs into passages and saves them, so the
server does not have to parse 690 pages on every start. Passages are found by
keywords (BM25), or by meaning with Chroma when the packages of
requirements-embeddings.txt are installed.
"""
import gzip
import json
import math
import re
from collections import Counter
from typing import Dict, List

from config import Config

STOPWORDS = set(
    "a an and are as at be by can do does for from has have how i if in is it me my of on or should some tell that the "
    "their them there these they this to was we what when where which who why will with you your about give show please".split()
)


def stem(word: str) -> str:
    """Cut common endings, so "disease", "diseases" and "visiting", "visit" are the same term."""
    for suffix in ("ing", "ies", "es", "s", "ed"):
        if word.endswith(suffix) and len(word) - len(suffix) >= 4:
            word = word[: -len(suffix)]
            break
    return word.rstrip("e")


# Words farmers use -> words the guides use
SYNONYMS = {
    "symptom": ["clinical", "sign"],
    "clean": ["disinfect"],
    "ranikhet": ["newcastle"],
    "chicken": ["poultry", "bird"],
    "hen": ["poultry", "bird"],
    "cure": ["treatment"],
    "medicine": ["treatment"],
    "stop": ["prevent"],
}
SYNONYMS = {stem(word): [stem(other) for other in others] for word, others in SYNONYMS.items()}


VAGUE = {stem(word) for word in ("feature", "thing", "help", "farm", "disease", "best", "way", "main", "important", "bring", "keep")}

ANIMAL_TERMS = {"poultry": ("poultry", "bird", "chick", "flock"), "pig": ("pig", "swin", "sow", "piglet")}

# What the question asks for -> how the guides head that section
SECTIONS = {
    r"symptom|signs?\b|look like|recogni": r"clinical (?:signs|symptoms|findings|picture|forms?)|(?:^|\n)\s*symptoms",
    r"spread|transmi|catch": r"mode of transmission|transmission|(?:^|\n)\s*spread",
    r"treat|cure|medicine": r"(?:^|\n)\s*treatment",
    r"prevent|avoid|protect|control|features": r"prevent(?:ion|ive)|control measures|biosecurity measures",
}


def section_pattern(query: str):
    """Heading to look for, or None for a general question"""
    for asked, heading in SECTIONS.items():
        if re.search(asked, query, re.IGNORECASE):
            return re.compile(heading, re.IGNORECASE)
    return None


def tokenize(text: str) -> List[str]:
    text = text.lower().replace("foot bath", "footbath").replace("foot dip", "footbath").replace("bio-security", "biosecurity")
    return [stem(w) for w in re.findall(r"[a-z][a-z0-9]+", text) if w not in STOPWORDS]


def expand(query: str) -> Dict[str, float]:
    """Query terms with their weight. Synonyms count less than the farmer's own words."""
    words = tokenize(query)
    terms = {term: 1.0 for term in words if term not in VAGUE} or {term: 1.0 for term in words}
    for term in list(terms):
        for synonym in SYNONYMS.get(term, []):
            terms.setdefault(synonym, 0.6)
    return terms


class KeywordIndex:
    """BM25 over the passages."""

    def __init__(self, chunks: List[Dict], k1: float = 1.5, b: float = 0.75):
        self.chunks, self.k1, self.b = chunks, k1, b
        self.postings: Dict[str, List] = {}
        self.lengths = []
        previous: Counter = Counter()
        for i, chunk in enumerate(chunks):
            own = Counter(tokenize(chunk["content"]))
            counts = Counter(own)
            # A section names its disease once, then runs on: carry the terms of the passage before
            if i and chunks[i - 1]["metadata"]["filename"] == chunk["metadata"]["filename"]:
                counts.update({term: 0.5 * n for term, n in previous.items() if n >= 1.5 and term not in own})
            previous = Counter(counts)
            # A guide's name says what all of its pages are about
            title = chunk["metadata"]["filename"].rsplit("/", 1)[-1][:-4].replace("_", " ")
            counts.update({term: 2 for term in tokenize(title)})
            self.lengths.append(sum(counts.values()))
            for term, n in counts.items():
                self.postings.setdefault(term, []).append((i, n))
        self.average = sum(self.lengths) / max(1, len(chunks))

    def rarity(self, term: str) -> float:
        """Inverse document frequency: a rare word such as "newcastle" says more than "disease"."""
        found = len(self.postings.get(term, []))
        return math.log(1 + (len(self.chunks) - found + 0.5) / (found + 0.5))

    def search(self, query: str, k: int, farm_type: str = "") -> List[Dict]:
        scores: Counter = Counter()
        for term, weight in expand(query).items():
            found = self.postings.get(term, [])
            idf = self.rarity(term)
            for i, n in found:
                norm = self.k1 * (1 - self.b + self.b * self.lengths[i] / self.average)
                scores[i] += weight * idf * n * (self.k1 + 1) / (n + norm)
        heading = section_pattern(query)
        if heading:
            for i in scores:
                if heading.search(self.chunks[i]["content"]):
                    scores[i] *= 1.4
        # The treatment guidelines cover all livestock: prefer pages about the farmer's own animals
        own_animal = ANIMAL_TERMS.get(farm_type)
        names_animal = any(term in tokenize(query) for words in ANIMAL_TERMS.values() for term in words)
        if own_animal and not names_animal:
            about = {i for term in own_animal for i, _ in self.postings.get(term, [])}
            for i in scores:
                if i not in about:
                    scores[i] *= 0.5
        guide = {"poultry": "Poultry_", "pig": "Piggery_"}.get(farm_type)
        if guide:
            for i in scores:
                if guide in self.chunks[i]["metadata"]["filename"]:
                    scores[i] *= 1.3
        return [{**self.chunks[i], "score": round(score, 3)} for i, score in scores.most_common(k)]


class ChromaIndex:
    """Meaning-based search with MiniLM embeddings (needs about 1 GB of memory)."""

    def __init__(self, chunks: List[Dict]):
        from langchain_chroma import Chroma
        from langchain_core.documents import Document
        from langchain_huggingface import HuggingFaceEmbeddings

        embeddings = HuggingFaceEmbeddings(
            model_name="sentence-transformers/all-MiniLM-L6-v2", model_kwargs={"device": "cpu"}
        )
        self.store = Chroma(persist_directory=Config.RAG_PERSIST_DIR, embedding_function=embeddings)
        if not self.store.get(limit=1)["ids"]:
            self.store.add_documents([Document(page_content=c["content"], metadata=c["metadata"]) for c in chunks])

    @staticmethod
    def rarity(_term: str) -> float:
        return 1.0

    def search(self, query: str, k: int, farm_type: str = "") -> List[Dict]:
        results = self.store.similarity_search_with_score(query, k=k)
        return [{"content": d.page_content, "metadata": d.metadata, "score": float(s)} for d, s in results]


def split_text(text: str) -> List[str]:
    """Split a page into passages of about RAG_CHUNK_SIZE characters at sentence ends."""
    chunks, start = [], 0
    while start < len(text):
        end = min(len(text), start + Config.RAG_CHUNK_SIZE)
        if end < len(text):
            stop = max(text.rfind(". ", start, end), text.rfind("\n", start, end))
            if stop > start + Config.RAG_CHUNK_SIZE // 2:
                end = stop + 1
        chunks.append(text[start:end])
        if end == len(text):
            break
        start = end - Config.RAG_CHUNK_OVERLAP
    return chunks


def build_chunks() -> List[Dict]:
    from pypdf import PdfReader

    chunks = []
    for pdf in sorted(Config.RAG_PDF_FOLDER.glob("*.pdf")):
        for page_number, page in enumerate(PdfReader(pdf).pages, 1):
            # Drop the running header: it names "poultry" on every page
            text = re.sub(r"STANDARD VETERINARY TREATMENT GUIDELINES FOR LIVESTOCK AND POULTRY\s*", "", page.extract_text() or "")
            for part in split_text(text):
                if len(part.strip()) < 60:
                    continue
                position = max(text.find(part), 0)
                chunks.append({
                    "content": part.strip(),
                    "metadata": {
                        "filename": f"docs_for_rag/{pdf.name}",
                        "page_number": page_number,
                        "line_number": text.count("\n", 0, position) + 1,
                    },
                })
    return chunks


def load_index():
    with gzip.open(Config.RAG_CHUNKS_FILE, "rt", encoding="utf-8") as f:
        chunks = json.load(f)
    if Config.RAG_BACKEND != "keyword":
        try:
            return ChromaIndex(chunks)
        except Exception as error:  # packages not installed, or the model cannot be downloaded
            if Config.RAG_BACKEND == "chroma":
                raise
            print(f"Guide search uses keywords (embeddings not available: {type(error).__name__})")
    return KeywordIndex(chunks)


if __name__ == "__main__":
    built = build_chunks()
    data = json.dumps(built, ensure_ascii=False, separators=(",", ":")).encode()
    with open(Config.RAG_CHUNKS_FILE, "wb") as out, gzip.GzipFile(fileobj=out, mode="wb", mtime=0) as f:
        f.write(data)
    print(f"Saved {len(built)} passages to {Config.RAG_CHUNKS_FILE}")

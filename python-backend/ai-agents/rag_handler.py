"""
RAG Handler - Wraps your existing RAG code into a modular handler
"""
import json
import os
from datetime import datetime
from PyPDF2 import PdfReader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_chroma import Chroma
from langchain_core.documents import Document
from langchain_openai import ChatOpenAI
from langchain_core.messages import SystemMessage, HumanMessage
from pydantic import BaseModel, Field
from typing import Dict, List, Optional
from dotenv import load_dotenv

load_dotenv()


# Pydantic models for structured output
class Reference(BaseModel):
    """A reference to a source document"""
    filename: str = Field(description="The name of the source file")
    page_number: int = Field(description="The page number in the source")
    line_number: int = Field(description="The line number in the source")
    keyword : str = Field(description="The keyword that we can use to highlight relevant passages of pdf in UI")



class ResponseWithReferences(BaseModel):
    """Response with citations """
    response: str = Field(description="The answer to the user's question")
    references: List[Reference] = Field(description="List of source references used")

class RAGHandler:
    """Handle RAG queries using your existing RAG implementation"""
    
    def __init__(self, pdf_files: List[str] = None, persist_dir: str = "./chroma_db"):
        self.persist_dir = persist_dir
        self.conversation_history = []
        self.k = 5
        
        # Initialize embeddings
        self.embeddings = HuggingFaceEmbeddings(
            model_name="sentence-transformers/all-MiniLM-L6-v2",
            model_kwargs={'device': 'cpu'}
        )
        
        # Initialize text splitter
        self.text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=1500,
            chunk_overlap=250,
            length_function=len,
            separators=["\n\n", "\n", ". ", "! ", "? ", ", ", " ", ""],
            is_separator_regex=False,
            keep_separator=True
        )
        
        # Try to load existing vector store, or create new one
        self.vector_store = self._initialize_vector_store(pdf_files)
    
    def _initialize_vector_store(self, pdf_files: Optional[List[str]]):
        """Initialize or load vector store"""
        # Try to load existing database
        if os.path.exists(self.persist_dir):
            try:
                print("📂 Loading existing Chroma DB...")
                vector_store = Chroma(
                    persist_directory=self.persist_dir,
                    embedding_function=self.embeddings
                )
                print("✅ Chroma DB loaded successfully")
                return vector_store
            except Exception as e:
                print(f"⚠️ Could not load existing DB: {e}")
        
        # Create new database if PDF files provided
        if pdf_files:
            print("🆕 Creating new Chroma DB...")
            documents = self._process_pdfs(pdf_files)
            if documents:
                vector_store = Chroma.from_documents(
                    documents=documents,
                    embedding=self.embeddings,
                    persist_directory=self.persist_dir
                )
                print("✅ Chroma DB created successfully")
                return vector_store
        
        return None
    
    def _process_pdfs(self, pdf_files: List[str]) -> List[Document]:
        """Process PDF files into documents"""
        print(f"📂 Processing {len(pdf_files)} PDF files...")
        all_documents = []
        global_chunk_index = 0
        
        for filename in pdf_files:
            if not os.path.exists(filename):
                print(f"⚠️ File not found: {filename}")
                continue
                
            print(f"📄 Processing: {filename}")
            reader = PdfReader(filename)
            
            full_text = ""
            page_boundaries = []
            
            for page_num, page in enumerate(reader.pages):
                page_text = page.extract_text()
                if page_text.strip():
                    page_boundaries.append({
                        'page_number': page_num + 1,
                        'start_pos': len(full_text),
                        'text': page_text
                    })
                    if full_text and not full_text[-1].isspace() and not page_text[0].isspace():
                        full_text += " "
                    full_text += page_text
            
            chunks = self.text_splitter.split_text(full_text)
            
            for chunk in chunks:
                chunk_stripped = chunk.strip()
                if not chunk_stripped:
                    continue
                    
                chunk_start = full_text.find(chunk)
                
                # Find primary page
                primary_page = 1
                for boundary in page_boundaries:
                    if chunk_start >= boundary['start_pos']:
                        primary_page = boundary['page_number']
                    else:
                        break
                
                # Calculate line number
                line_number = 1
                for boundary in page_boundaries:
                    if boundary['page_number'] == primary_page:
                        page_start = boundary['start_pos']
                        if chunk_start >= page_start:
                            text_before_chunk = full_text[page_start:chunk_start]
                            line_number = text_before_chunk.count('\n') + 1
                        break
                
                metadata = {
                    "filename": filename.replace('\\', '/'),
                    "page_number": primary_page,
                    "line_number": line_number,
                    "chunk_index": global_chunk_index
                }
                
                doc = Document(page_content=chunk_stripped, metadata=metadata)
                all_documents.append(doc)
                global_chunk_index += 1
        
        return all_documents
    
    def handle(self, query: str, metadata_filter: Dict = None,**kwargs) -> str:
        """Main handler for RAG queries"""
        if not self.vector_store:
            return ("❌ RAG system not initialized. No document database available.\n"
                   "Please provide PDF files to initialize the system.")
        
        try:
            language = kwargs.get('language', 'english')
            
            self.conversation_history.append({
                "role": "user",
                "content": query
            })
            
            # Fetch relevant documents
            relevant_docs = self._fetch_relevant_docs(query, metadata_filter)
            
            # Generate response
            ai_response = self._generate_response(query, relevant_docs, language)
            
            # Convert to dict and add to history
            response_dict = {
                "response": ai_response.response,
                "references": [ref.model_dump() for ref in ai_response.references]
            }
            
            self.conversation_history.append({
                "role": "assistant",
                "content": response_dict
            })
            
            # Format response
            return self._format_response(response_dict)
            
        except Exception as e:
            return f"❌ Error processing query: {str(e)}"
    
    def _fetch_relevant_docs(self, query: str, metadata_filter: Optional[Dict] = None):
        """Fetch relevant documents from vector store"""
        if metadata_filter:
            results = self.vector_store.similarity_search_with_score(
                query, k=self.k, filter=metadata_filter
            )
        else:
            results = self.vector_store.similarity_search_with_score(query, k=self.k)
        
        relevant_docs = []
        for doc, score in results:
            relevant_docs.append({
                "content": doc.page_content,
                "metadata": doc.metadata,
                "similarity_score": float(score)
            })
        
        relevant_docs.sort(key=lambda x: x["similarity_score"], reverse=False)
        return relevant_docs
    
    def _generate_response(self, query: str, context_docs: List[Dict],language : str):
        """Generate AI response with references"""
        llm = ChatOpenAI(
            model_name="gpt-4o-mini",
            temperature=0.1,
            api_key=os.getenv("OPENAI_API_KEY")
        )
        
        structured_llm = llm.with_structured_output(ResponseWithReferences)
        
        system_prompt = """You are a helpful AI assistant specializing in farm animal diseases and biosecurity.
Answer questions based on the provided context from documentation.

Rules:
1. Answer based only on the provided context
2. If the context doesn't contain enough information, say so clearly
3. Provide clear, actionable information for farmers
4. Include all references used
5. Consider conversation history for context

Context:
{context}

Conversation History:
{history}

The language in which you need to respond {language}
You need to always answer in this language

Provide your response with the answer and list of references."""
        print("RESPONSE")
        print(language)
        # Format history
        history_text = ""
        for msg in self.conversation_history[-10:]:
            if isinstance(msg.get('content'), dict):
                history_text += f"{msg['role']}: {msg['content'].get('response', str(msg['content']))}\n"
            else:
                history_text += f"{msg['role']}: {msg['content']}\n"
        
        # Format context
        context = "\n\n".join([
            f"[Source {i+1} - File: {doc['metadata']['filename']}, "
            f"Page: {doc['metadata']['page_number']}, "
            f"Line: {doc['metadata']['line_number']}]\n{doc['content']}"
            for i, doc in enumerate(context_docs)
        ])
        
        formatted_prompt = system_prompt.format(
            context=context,
            history=history_text,
            language = language,
        )
        
        messages = [
            SystemMessage(content=formatted_prompt),
            HumanMessage(content=query)
        ]
        
        return structured_llm.invoke(messages)
    
    def _format_response(self, response_dict: Dict) -> str:
        """Format response with references"""
        # response = f"📚 {response_dict['response']}\n"
        
        # if response_dict['references']:
        #     response += f"\n📖 References:\n"
        #     for i, ref in enumerate(response_dict['references'], 1):
        #         response += f"  [{i}] {ref['filename']} - Page {ref['page_number']}, Line {ref['line_number']}\n"
        response_dict['type']= 'RAG'
        return response_dict


if __name__ == "__main__":
    # Test the handler
    pdf_files = [
        "docs_for_rag/all_diseases.pdf",
        "docs_for_rag/african_swine_fever.pdf",
        "docs_for_rag/avian_influenza.pdf",
        "docs_for_rag/Piggery_Biosecurity.pdf",
        "docs_for_rag/Poultry_Biosecurity.pdf"
    ]
    
    # Filter only existing files
    existing_files = [f for f in pdf_files if os.path.exists(f)]
    
    if not existing_files:
        print("⚠️ No PDF files found. Create some test files or update paths.")
        existing_files = None
    
    handler = RAGHandler(pdf_files=existing_files)
    
    print("\nTesting RAG Handler")
    print("="*80)
    
    # Test queries
    test_queries = [
        "What is avian influenza?",
        "How can I prevent disease in my pig farm?",
        "What are the symptoms of African swine fever?"
    ]
    
    for query in test_queries:
        print(f"\n📝 Query: {query}")
        print("-"*80)
        response = handler.handle(query,language="bengali")
        print(response)
        print("="*80)
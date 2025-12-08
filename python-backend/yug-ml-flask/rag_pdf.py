import json
from datetime import datetime
from PyPDF2 import PdfReader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_chroma import Chroma
from langchain_core.documents import Document
from langchain_openai import ChatOpenAI
from langchain_core.messages import SystemMessage, HumanMessage, AIMessage
from pydantic import BaseModel, Field
from typing import List
import os
from dotenv import load_dotenv
load_dotenv()

os.environ["OPENAI_API_KEY"] = os.getenv("OPENAI_API_KEY")
print()

# Pydantic models for structured output
class Reference(BaseModel):
    """A reference to a source document"""
    filename: str = Field(description="The name of the source file")
    page_number: int = Field(description="The page number in the source")
    line_number: int = Field(description="The line number in the source")

class ResponseWithReferences(BaseModel):
    """Response with citations"""
    response: str = Field(description="The answer to the user's question")
    references: List[Reference] = Field(description="List of source references used")

# Lazy-loaded embeddings to avoid network calls at import time
_embeddings_cache = None

def get_embeddings():
    """Get or create embeddings instance (lazy initialization)"""
    global _embeddings_cache
    if _embeddings_cache is None:
        try:
            print("🔗 Initializing HuggingFace embeddings...")
            _embeddings_cache = HuggingFaceEmbeddings(
                model_name="sentence-transformers/all-MiniLM-L6-v2",
                model_kwargs={'device': 'cpu'}
            )
            print("✅ Embeddings initialized successfully")
        except Exception as e:
            print(f"❌ Error initializing embeddings: {e}")
            print("⚠️ Make sure you have internet connection or the model is cached locally")
            raise
    return _embeddings_cache 

text_splitter = RecursiveCharacterTextSplitter(
    chunk_size=1500,
    chunk_overlap=250,
    length_function=len,
    separators=["\n\n", "\n", ". ", "! ", "? ", ", ", " ", ""],
    is_separator_regex=False,
    keep_separator=True
)

vector_store = None
conversation_history = []
k = 5
execution_log = []

def process_pdf(pdf_files):
    print(f"📂 Processing {len(pdf_files)} PDF files...")
    all_documents = []
    global_chunk_index = 0
    
    for filename in pdf_files:
        print(f"📄 Processing file: {filename}")
        reader = PdfReader(filename)
        
        # First, concatenate all pages into one continuous text
        full_text = ""
        page_boundaries = []  # Track where each page starts in the full text
        
        for page_num, page in enumerate(reader.pages):
            page_text = page.extract_text()
            if page_text.strip():
                page_boundaries.append({
                    'page_number': page_num + 1,
                    'start_pos': len(full_text),
                    'text': page_text
                })
                # Add space if last char of full_text and first char of page_text aren't spaces
                if full_text and not full_text[-1].isspace() and not page_text[0].isspace():
                    full_text += " "
                full_text += page_text
        
        # Now split the full text into chunks (respecting sentence boundaries)
        chunks = text_splitter.split_text(full_text)
        
        # For each chunk, determine which page(s) it spans
        for chunk in chunks:
            # Strip the chunk content
            chunk_stripped = chunk.strip()
            if not chunk_stripped:  # Skip empty chunks
                continue
                
            chunk_start = full_text.find(chunk)
            chunk_end = chunk_start + len(chunk)
            
            # Find the primary page for this chunk (where most of it appears)
            primary_page = 1
            for i, boundary in enumerate(page_boundaries):
                if chunk_start >= boundary['start_pos']:
                    primary_page = boundary['page_number']
                else:
                    break
            
            # Calculate line number within the primary page
            line_number = 1
            for boundary in page_boundaries:
                if boundary['page_number'] == primary_page:
                    page_start = boundary['start_pos']
                    page_text = boundary['text']
                    # Find where chunk starts relative to this page
                    if chunk_start >= page_start:
                        text_before_chunk = full_text[page_start:chunk_start]
                        line_number = text_before_chunk.count('\n') + 1
                    break
            
            # Normalize filename to use forward slashes for consistency
            normalized_filename = filename.replace('\\', '/')
            
            metadata = {
                "filename": normalized_filename,
                "page_number": primary_page,
                "line_number": line_number,
                "chunk_index": global_chunk_index
            }
            
            doc = Document(
                page_content=chunk_stripped,  # Use stripped content
                metadata=metadata
            )
            all_documents.append(doc)
            global_chunk_index += 1
    
    return all_documents

def create_chroma_db(documents):
    if not documents:
        print("❌ No documents to process")
        return None
    print(f"🗃️ Creating Chroma DB with {len(documents)} documents...")
    vector_store = Chroma.from_documents(
        documents=documents,
        embedding=get_embeddings(),
        persist_directory="./chroma_db"
    )
    print("✅ Chroma DB created successfully")
    return vector_store

def load_existing_chroma_db():
    """Load existing Chroma DB from disk"""
    try:
        if not os.path.exists("./chroma_db"):
            print("⚠️ No existing Chroma DB found")
            return None
        print("📂 Loading existing Chroma DB...")
        
        # Try to get embeddings (may fail if no internet and model not cached)
        try:
            embeddings = get_embeddings()
        except Exception as emb_error:
            print(f"⚠️ Warning: Could not initialize embeddings: {emb_error}")
            print("⚠️ Chroma DB loading skipped - embeddings required")
            print("💡 Solutions:")
            print("   1. Check internet connection")
            print("   2. Ensure the model is cached locally")
            print("   3. Create embeddings first via /create_embeddings endpoint")
            return None
        
        vector_store = Chroma(
            persist_directory="./chroma_db",
            embedding_function=embeddings
        )
        print("✅ Chroma DB loaded successfully")
        return vector_store
    except Exception as e:
        print(f"❌ Error loading Chroma DB: {str(e)}")
        return None

def fetch_relevant_docs(query, vector_store, k=5, metadata_filter=None):
    if not vector_store:
        return None
    if metadata_filter:
        results = vector_store.similarity_search_with_score(query, k=k, filter=metadata_filter)
    else:
        results = vector_store.similarity_search_with_score(query, k=k)
    relevant_docs = []
    for doc, score in results:
        relevant_docs.append({
            "content": doc.page_content,
            "metadata": doc.metadata,
            "similarity_score": float(score)
        })
    # Sort by similarity score in descending order (lowest score = most similar)
    # Note: In some embedding models, lower scores mean more similar
    # Adjust the reverse parameter based on your embedding model's behavior
    relevant_docs.sort(key=lambda x: x["similarity_score"], reverse=False)
    return relevant_docs

def generate_response_with_ai(query, context_docs, conversation_history):
    llm = ChatOpenAI(
        model_name="gpt-4.1",
        temperature=0.1,
    )
    
    # Use structured output
    structured_llm = llm.with_structured_output(ResponseWithReferences)
    
    system_prompt = """You are a helpful AI assistant that answers questions based on the provided context from sources. 
Rules:
1. Answer based only on the provided context
2. If the context doesn't contain enough information, say so clearly
3. Provide your answer as direct text according to the sources
4. Include all references used in the references list
5. Consider the conversation history for context

Context:
{context}

Conversation History:
{history}

Provide your response in the specified format with the answer and list of references used."""
    
    history_text = ""
    for msg in conversation_history[-10:]:
        if isinstance(msg.get('content'), dict):
            # Handle structured responses in history
            history_text += f"{msg['role']}: {msg['content'].get('response', str(msg['content']))}\n"
        else:
            history_text += f"{msg['role']}: {msg['content']}\n"

    context = "\n\n".join([
        f"[Source {i+1} - File: {doc['metadata']['filename']}, Page: {doc['metadata']['page_number']}, Line: {doc['metadata']['line_number']}]\n{doc['content']}"
        for i, doc in enumerate(context_docs)
    ])

    formatted_prompt = system_prompt.format(
        context=context,
        history=history_text
    )

    messages = [
        SystemMessage(content=formatted_prompt),
        HumanMessage(content=query)
    ]

    response = structured_llm.invoke(messages)
    return response

def save_execution_log():
    global execution_log
    filename = f"execution_log_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
    with open(filename, 'w') as f:
        json.dump(execution_log, f, indent=2)
    print(f"💾 Execution log saved to {filename}")

def setup_embeddings(pdf_filenames):
    global vector_store
    print(f"🚀 Starting embeddings setup for {len(pdf_filenames)} files")
    documents = process_pdf(pdf_filenames)
    if not documents:
        print("❌ No documents processed")
        return None
    print(f"📈 Total documents processed: {len(documents)}")
    
    vector_store = create_chroma_db(documents)
    print(f"✅ Embeddings setup completed")
    return vector_store

def query_with_rag(user_query, metadata_filter=None):
    global vector_store, conversation_history, k, execution_log
    print(f"\n🔍 Processing query: '{user_query}'")
    if metadata_filter:
        print(f"🔧 Using filter: {metadata_filter}")
    
    conversation_history.append({
        "role": "user",
        "content": user_query
    })
    print(f"📝 Added user query to conversation history")
    
    print(f"🔎 Fetching relevant documents (k={k})...")
    relevant_docs = fetch_relevant_docs(user_query, vector_store, k=k, metadata_filter=metadata_filter)
    print(f"✅ Found {len(relevant_docs) if relevant_docs else 0} relevant documents")
    
    print(f"🤖 Generating AI response...")
    ai_response = generate_response_with_ai(user_query, relevant_docs, conversation_history)
    print(f"✅ AI response generated")
    
    # Convert Pydantic model to dict for storage
    response_dict = {
        "response": ai_response.response,
        "references": [ref.model_dump() for ref in ai_response.references]
    }
    
    conversation_history.append({
        "role": "assistant", 
        "content": response_dict
    })
    print(f"📝 Added AI response to conversation history")
    
    # Log execution details
    log_entry = {
        "timestamp": datetime.now().isoformat(),
        "query": user_query,
        "metadata_filter": metadata_filter,
        "relevant_docs": relevant_docs,
        "conversation_history_state": conversation_history.copy(),
        "ai_response": response_dict
    }
    execution_log.append(log_entry)
    print(f"💾 Logged execution details")
    
    return response_dict

if __name__ == "__main__":
    print("🎯 Starting RAG System Execution")
    pdf_files = ["docs_for_rag/all_diseases.pdf",
                 "docs_for_rag/african_swine_fever.pdf",
                 "docs_for_rag/avian_influenza.pdf",
                 "docs_for_rag/Piggery_Biosecurity.pdf",
                 "docs_for_rag/Poultry_Biosecurity.pdf"
                 ]
    print(f"📚 Target PDF files: {pdf_files}")
    
    setup_result = setup_embeddings(pdf_files)
    if setup_result is not None:
        print("\n" + "="*80)
        print("🎮 INTERACTIVE QUERYING PHASE")
        print("="*80)
        
        print("\n" + "="*50)
        print("📝 QUERY 1: Basic question")
        print("="*50)
        response1 = query_with_rag("What is avian influenza?")
        print(f"\n🎯 RESPONSE 1:")
        print(f"Answer: {response1['response']}")
        print(f"References: {json.dumps(response1['references'], indent=2)}")
        
        print("\n" + "="*50)
        print("📝 QUERY 2: With filename filter")
        print("="*50)
        response2 = query_with_rag(
            "What are the surveillance plans?",
            metadata_filter={"filename": "avian_influenza.pdf"}
        )
        print(f"\n🎯 RESPONSE 2:")
        print(f"Answer: {response2['response']}")
        print(f"References: {json.dumps(response2['references'], indent=2)}")
        
        print("\n" + "="*50)
        print("📝 QUERY 3: With page number filter")
        print("="*50)
        response3 = query_with_rag(
            "What is mentioned in the first page?",
            metadata_filter={"page_number": 1}
        )
        print(f"\n🎯 RESPONSE 3:")
        print(f"Answer: {response3['response']}")
        print(f"References: {json.dumps(response3['references'], indent=2)}")
        
        print("\n" + "="*50)
        print("📝 QUERY 4: Follow-up question")
        print("="*50)
        response4 = query_with_rag("Can you elaborate more on the prevention methods?")
        print(f"\n🎯 RESPONSE 4:")
        print(f"Answer: {response4['response']}")
        print(f"References: {json.dumps(response4['references'], indent=2)}")
        
        print("\n" + "="*60)
        print("📊 FINAL CONVERSATION HISTORY")
        print("="*60)
        print(f"Total messages in history: {len(conversation_history)}")
        for i, msg in enumerate(conversation_history, 1):
            content = msg['content']
            if isinstance(content, dict):
                content_preview = content.get('response', str(content))[:100]
            else:
                content_preview = content[:100] if len(content) > 100 else content
            print(f"{i}. {msg['role']}: {content_preview}{'...' if len(str(content_preview)) >= 100 else ''}")
        
        print("\n" + "="*60)
        print("💾 SAVING EXECUTION LOG")
        print("="*60)
        save_execution_log()
    print("\n" + "="*80)
    print("📖 USAGE INSTRUCTIONS")
    print("="*80)
    print("✅ Execution completed successfully!")
    print("📁 Check the generated files:")
    print("   - execution_log_[timestamp].json (detailed execution log)")
    print("   - ./chroma_db/ (vector database)")

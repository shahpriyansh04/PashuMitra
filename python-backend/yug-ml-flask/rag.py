from langchain_huggingface import HuggingFaceEmbeddings
from langchain_chroma import Chroma

# 1. Embedding model (BGE-M3)
embeddings = HuggingFaceEmbeddings(
    model_name="BAAI/bge-m3"
)

# 2. Create or load Chroma DB
db = Chroma(
    collection_name="my_rag_db",
    embedding_function=embeddings,
    persist_directory="chroma_store"   # folder to save vectors + metadata
)

docs = [
    "The monsoon in India usually begins in June.",
    "भारत में मानसून जून से शुरू होता है।",
    "Mumbai me kal bohot tez barish ho sakti hai."   # Hinglish
]

metadatas = [
    {"topic": "weather", "lang": "en"},
    {"topic": "weather", "lang": "hi"},
    {"topic": "weather", "lang": "hinglish"}
]

ids = ["doc1", "doc2", "doc3"]

db.add_texts(texts=docs, metadatas=metadatas, ids=ids)

query = "मुंबई में कल बारिश होगी क्या?"  # Hindi query

results = db.similarity_search(
    query,
    k=3,
    filter={"lang": {"$in": ["hi", "hinglish"]}} # metadata filter - documents in Hindi OR Hinglish
)

for r in results:
    print("Document:", r.page_content)
    print("Metadata:", r.metadata)


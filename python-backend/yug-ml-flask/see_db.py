from chromadb import PersistentClient
import json
from datetime import datetime

client = PersistentClient(path="chroma_db")

collection = client.get_collection("langchain")

# Get items without including embeddings to reduce file size (embeddings are very large)
items = collection.get(include=['documents', 'metadatas'])

# Prepare data for JSON export
output_data = {
    "collection_name": collection.name,
    "total_documents": len(items['ids']),
    "timestamp": datetime.now().isoformat(),
    "documents": []
}

for i in range(len(items['ids'])):
    doc_data = {
        "id": items['ids'][i],
        "metadata": items['metadatas'][i],
        "content": items['documents'][i]
    }
    output_data["documents"].append(doc_data)

# Save to JSON file
output_file = f"chroma_db_export_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
with open(output_file, 'w', encoding='utf-8') as f:
    json.dump(output_data, f, indent=2, ensure_ascii=False)

print(f"✅ Database exported to: {output_file}")
print(f"📊 Total documents: {len(items['ids'])}")

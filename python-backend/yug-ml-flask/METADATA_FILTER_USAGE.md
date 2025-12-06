# Metadata Filter Usage Guide

This guide explains how to use metadata filters when querying the RAG system via the `/query` endpoint.

## Basic Usage

The `/query` endpoint accepts two parameters:
- `user_query`: Your question (required)
- `metadata_filter`: Filter to narrow down document search (optional)

---

## Filter Examples

### 1. **Single Field Filter (No Operator Required)**

Query documents from a specific file:
```json
{
  "user_query": "what are symptoms of avian influenza",
  "metadata_filter": {
    "filename": "docs_for_rag/avian_influenza.pdf"
  }
}
```

Query documents from a specific page:
```json
{
  "user_query": "what is mentioned in the introduction",
  "metadata_filter": {
    "page_number": 1
  }
}
```

---

### 2. **AND Operator (All Conditions Must Be True)**

Search for content on a specific page in a specific file:
```json
{
  "user_query": "what is discussed on page 5",
  "metadata_filter": {
    "$and": [
      {"filename": "docs_for_rag/avian_influenza.pdf"},
      {"page_number": 5}
    ]
  }
}
```

Multiple conditions with AND:
```json
{
  "user_query": "what is mentioned here",
  "metadata_filter": {
    "$and": [
      {"filename": "docs_for_rag/Piggery_Biosecurity.pdf"},
      {"page_number": 3},
      {"line_number": 15}
    ]
  }
}
```

---

### 3. **OR Operator (Any Condition Can Be True)**

Search across multiple specific files:
```json
{
  "user_query": "what are biosecurity measures",
  "metadata_filter": {
    "$or": [
      {"filename": "docs_for_rag/Piggery_Biosecurity.pdf"},
      {"filename": "docs_for_rag/Poultry_Biosecurity.pdf"}
    ]
  }
}
```

Search for multiple page numbers:
```json
{
  "user_query": "what are the key points",
  "metadata_filter": {
    "$or": [
      {"page_number": 1},
      {"page_number": 2},
      {"page_number": 3}
    ]
  }
}
```

---

### 4. **Nested AND/OR Operators**

Search specific pages within a specific file:
```json
{
  "user_query": "prevention methods",
  "metadata_filter": {
    "$and": [
      {"filename": "docs_for_rag/avian_influenza.pdf"},
      {
        "$or": [
          {"page_number": 5},
          {"page_number": 6},
          {"page_number": 7}
        ]
      }
    ]
  }
}
```

Search multiple files but only specific pages:
```json
{
  "user_query": "introduction sections",
  "metadata_filter": {
    "$and": [
      {
        "$or": [
          {"filename": "docs_for_rag/avian_influenza.pdf"},
          {"filename": "docs_for_rag/african_swine_fever.pdf"}
        ]
      },
      {"page_number": 1}
    ]
  }
}
```

---

### 5. **IN Operator (Multiple Values for Same Field)**

Search across specific files using `$in`:
```json
{
  "user_query": "biosecurity protocols",
  "metadata_filter": {
    "filename": {
      "$in": [
        "docs_for_rag/Piggery_Biosecurity.pdf",
        "docs_for_rag/Poultry_Biosecurity.pdf",
        "docs_for_rag/all_diseases.pdf"
      ]
    }
  }
}
```

---

### 6. **No Filter (Search All Documents)**

Search across all documents without any filter:
```json
{
  "user_query": "what are all biosecurity measures"
}
```

Or explicitly set to null:
```json
{
  "user_query": "what are all biosecurity measures",
  "metadata_filter": null
}
```

---

## Available Metadata Fields

You can filter by the following fields:

| Field | Type | Description | Example |
|-------|------|-------------|---------|
| `filename` | string | Full path to the PDF file | `"docs_for_rag/avian_influenza.pdf"` |
| `page_number` | integer | Page number in the PDF | `5` |
| `line_number` | integer | Line number on the page | `15` |
| `chunk_index` | integer | Global chunk index | `42` |

---

## Important Notes

1. **Exact Matching**: Filters use exact matching, so filenames must match exactly including the path
2. **Case Sensitive**: Filenames are case-sensitive
3. **Operators**: Use `$and`, `$or`, or `$in` for multiple conditions
4. **Single Condition**: No operator needed for single field filters
5. **Path Format**: Always use forward slashes `/` in filenames (e.g., `docs_for_rag/file.pdf`)

---

## Error Examples

❌ **Wrong - Multiple fields without operator:**
```json
{
  "user_query": "what is this",
  "metadata_filter": {
    "filename": "docs_for_rag/avian_influenza.pdf",
    "page_number": 5
  }
}
```
**Error**: `Expected where to have exactly one operator`

✅ **Correct - Use $and operator:**
```json
{
  "user_query": "what is this",
  "metadata_filter": {
    "$and": [
      {"filename": "docs_for_rag/avian_influenza.pdf"},
      {"page_number": 5}
    ]
  }
}
```

---

## Testing Examples

### Example 1: Query specific disease document
```bash
curl -X POST http://localhost:8000/query \
  -H "Content-Type: application/json" \
  -d '{
    "user_query": "what are symptoms of avian influenza",
    "metadata_filter": {"filename": "docs_for_rag/avian_influenza.pdf"}
  }'
```

### Example 2: Query multiple biosecurity documents
```bash
curl -X POST http://localhost:8000/query \
  -H "Content-Type: application/json" \
  -d '{
    "user_query": "what are biosecurity measures",
    "metadata_filter": {
      "$or": [
        {"filename": "docs_for_rag/Piggery_Biosecurity.pdf"},
        {"filename": "docs_for_rag/Poultry_Biosecurity.pdf"}
      ]
    }
  }'
```

### Example 3: Query without filter
```bash
curl -X POST http://localhost:8000/query \
  -H "Content-Type: application/json" \
  -d '{
    "user_query": "what are all disease prevention methods"
  }'
```

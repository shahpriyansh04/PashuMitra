# JSON Logging and Saving Summary

This document explains all JSON file operations in the codebase - what they do, when they're created, and what they contain.

---

## 1. **Supervisor Agent Results** 
**File:** `supervisor_results.json` (fixed filename, replaces on each save)

**Location:** `supervisor_agent.py` → `save_supervisor_results()`

**When Created:**
- Every time `/supervisor` endpoint is called with `save_to_file=True` (default)
- Also when running `supervisor_agent.py` directly as a script

**What It Contains:**
```json
{
  "timestamp": "2024-12-06T...",
  "total_queries": 2,
  "results": [
    {
      "query": "What are biosecurity measures?",
      "timestamp": "...",
      "agents_called": ["call_disease_agent"],
      "disease_agent_called": true,
      "weather_agent_called": false,
      "override_active": true,
      "response": "{...JSON string...}",
      "response_parsed": {...}
    }
  ]
}
```

**Purpose:** Track all supervisor agent queries, which agents were called, and their responses.

---

## 2. **Execution Logs (RAG System)**
**File:** `execution_log_YYYYMMDD_HHMMSS.json` (timestamped, multiple files)

**Location:** `rag_pdf.py` → `save_execution_log()`

**When Created:**
- **NOTE:** Currently **COMMENTED OUT** in `main.py` (line 165) to prevent excessive log files
- Would be created after each RAG query if uncommented
- Also created when running `rag_pdf.py` directly as a script

**What It Contains:**
```json
[
  {
    "timestamp": "...",
    "query": "What is avian influenza?",
    "metadata_filter": {"filename": "docs_for_rag/avian_influenza.pdf"},
    "relevant_docs": [...],
    "conversation_history_state": [...],
    "ai_response": {
      "response": "...",
      "references": [...]
    }
  }
]
```

**Purpose:** Detailed log of every RAG query including context documents, conversation history, and AI responses.

**Status:** Currently disabled to reduce file clutter.

---

## 3. **ChromaDB Exports**
**File:** `chroma_db_export_YYYYMMDD_HHMMSS.json` (timestamped)

**Location:** 
- `main.py` → `/create_embeddings` endpoint (line 106)
- `see_db.py` → standalone script (line 29)

**When Created:**
- When `/create_embeddings` endpoint is called
- When running `see_db.py` script directly

**What It Contains:**
```json
{
  "collection_name": "langchain",
  "total_documents": 1234,
  "timestamp": "...",
  "documents": [
    {
      "id": "...",
      "metadata": {
        "filename": "docs_for_rag/avian_influenza.pdf",
        "page_number": 1,
        "line_number": 1
      },
      "content": "Document text content..."
    }
  ]
}
```

**Purpose:** Full export of ChromaDB vector store contents (all documents, metadata, but NOT embeddings).

---

## 4. **Nearby Disease Alerts - Intermediate Results**
**File:** `intermediate_distance_calc_for_each_input_mockdb.json` (fixed filename)

**Location:** `nearby_disease_alerts.py` → `calculate_distances_and_save()` (line 82)

**When Created:**
- When running `nearby_disease_alerts.py` script

**What It Contains:**
```json
[
  {
    "user_id": "...",
    "farm_type": "pigs",
    "pincode": "400001",
    "problem_reported": "...",
    "reported_date": "2024-12-01",
    "severity": "high",
    "lat": 19.0760,
    "long": 72.8777,
    "distance_calculated_haversine": 5.23,
    "is_within_7km": "yes"
  }
]
```

**Purpose:** Intermediate step - calculates distances for all disease alerts from a mock database.

---

## 5. **Nearby Disease Alerts - Final Output**
**File:** `final_output_nearby_disease_after_all_filters.json` (fixed filename)

**Location:** `nearby_disease_alerts.py` → `main()` (line 167)

**When Created:**
- When running `nearby_disease_alerts.py` script

**What It Contains:**
```json
{
  "CURRENT_FARMER_ID": "CURRENT_FARMER",
  "alerts": [
    {
      "user_id": "...",
      "farm_type": "pigs",
      "pincode": "...",
      "problem_reported": "...",
      "reported_date": "...",
      "severity": "...",
      "lat": ...,
      "long": ...,
      "distance_calculated_haversine": ...,
      "is_within_7km": "yes",
      "days_back_from_current": 5,
      "is_same_farm_type": "yes",
      "use_for_alerts": "yes"
    }
  ]
}
```

**Purpose:** Final filtered results - disease alerts within 7km, last 30 days, same farm type.

---

## 6. **Disease Data Scraping**
**File:** `disease_forewarning_scraped_{state}_{month}.json` or `disease_data_YYYYMMDD_HHMMSS.json`

**Location:** `scrape_disease_data.py` → `save_to_json()` (line 170)

**When Created:**
- When running `scrape_disease_data.py` script

**What It Contains:**
```json
{
  "state": "punjab",
  "month": "dec",
  "diseases": [
    {
      "disease_name": "...",
      "risk_level": "...",
      "details": "..."
    }
  ]
}
```

**Purpose:** Scraped disease forewarning data from government websites for specific states/months.

---

## Summary Table

| File Pattern | Source | When Created | Status |
|-------------|--------|--------------|--------|
| `supervisor_results.json` | `supervisor_agent.py` | Every `/supervisor` call | ✅ Active |
| `execution_log_*.json` | `rag_pdf.py` | After each RAG query | ⚠️ Disabled (commented out) |
| `chroma_db_export_*.json` | `main.py` / `see_db.py` | When creating/exporting embeddings | ✅ Active |
| `intermediate_distance_calc_*.json` | `nearby_disease_alerts.py` | When running script | ✅ Active |
| `final_output_nearby_disease_*.json` | `nearby_disease_alerts.py` | When running script | ✅ Active |
| `disease_forewarning_scraped_*.json` | `scrape_disease_data.py` | When running script | ✅ Active |

---

## Recommendations

1. **Execution Logs:** Currently disabled - good for production to avoid clutter
2. **Supervisor Results:** Single file that gets replaced - good for latest results
3. **ChromaDB Exports:** Timestamped - good for backups/versioning
4. **Disease Alerts:** Fixed filenames - consider timestamping if you need history
5. **Scraped Data:** State/month based naming - good for organization

---

## File Locations

All JSON files are saved in: `python-backend/yug-ml-flask/`


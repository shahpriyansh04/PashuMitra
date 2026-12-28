"""
Centralized Configuration for Farm Assistant System
"""
import os
from pathlib import Path

from dotenv import load_dotenv

load_dotenv()

BASE_DIR = Path(__file__).resolve().parent


class Config:
    """Application configuration"""

    # API Configuration
    NODEJS_API_BASE_URL = os.getenv("NODEJS_API_BASE_URL", "http://localhost:3000").rstrip("/")
    CORS_ORIGINS = [o.strip().rstrip("/") for o in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",") if o.strip()]

    # Alerts Configuration
    ALERTS_DISTANCE_KM = float(os.getenv("ALERTS_DISTANCE_KM", "7.0"))
    ALERTS_DAYS_BACK = int(os.getenv("ALERTS_DAYS_BACK", "30"))

    # Guide search
    RAG_PDF_FOLDER = BASE_DIR / "docs_for_rag"
    RAG_CHUNKS_FILE = BASE_DIR / "data" / "guide_chunks.json.gz"
    RAG_PERSIST_DIR = os.getenv("CHROMA_DIR", str(BASE_DIR / "chroma_db"))
    # "auto" uses Chroma when requirements-embeddings.txt is installed, else keywords
    RAG_BACKEND = os.getenv("RAG_BACKEND", "auto")
    RAG_CHUNK_SIZE = 1500
    RAG_CHUNK_OVERLAP = 250
    RAG_TOP_K = 5

    # LLM Configuration
    LLM_MODEL = os.getenv("OPENAI_MODEL", "gpt-6-luna")

    # Bundled data
    PINCODES_FILE = BASE_DIR / "data" / "india_pincodes.json.gz"
    FORECASTS_DIR = BASE_DIR / "data" / "forecasts"
    SCHEMES_FILE = BASE_DIR / "government_schemes_detailed.json"

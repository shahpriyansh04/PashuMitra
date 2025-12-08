
"""
Centralized Configuration for Farm Assistant System
"""
import os
from dotenv import load_dotenv

load_dotenv()


class Config:
    """Application configuration"""
    
    # API Configuration
    NODEJS_API_BASE_URL = os.getenv("NODEJS_API_BASE_URL", "http://localhost:3000/api")
    OPENWEATHER_API_KEY = os.getenv("OPENWEATHER_API_KEY", "")
    OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")
    
    # Alerts Configuration
    ALERTS_DISTANCE_KM = float(os.getenv("ALERTS_DISTANCE_KM", "7.0"))
    ALERTS_DAYS_BACK = int(os.getenv("ALERTS_DAYS_BACK", "30"))
    ALERTS_FALLBACK_FILE = "nearby_disease_alerts_mockdb_input.json"
    
    # RAG Configuration
    RAG_PERSIST_DIR = "./chroma_db"
    RAG_CHUNK_SIZE = 1500
    RAG_CHUNK_OVERLAP = 250
    RAG_TOP_K = 5
    RAG_PDF_FOLDER = "docs_for_rag"
    
    # LLM Configuration
    LLM_MODEL = "gpt-4o-mini"
    LLM_TEMPERATURE = 0.1
    
    # Output Configuration
    ALERTS_OUTPUT_FILE = "final_output_nearby_disease_after_all_filters.json"
    
    @classmethod
    def validate(cls):
        """Validate required configuration"""
        if not cls.OPENAI_API_KEY:
            raise ValueError("OPENAI_API_KEY is required. Set it in .env file")
        
        print("✅ Configuration loaded successfully")
        print(f"   - API URL: {cls.NODEJS_API_BASE_URL}")
        print(f"   - Alerts Distance: {cls.ALERTS_DISTANCE_KM} km")
        print(f"   - Alerts Days Back: {cls.ALERTS_DAYS_BACK} days")
        print(f"   - Weather API: {'Configured' if cls.OPENWEATHER_API_KEY else 'Not configured (will use mock data)'}")
        return True


if __name__ == "__main__":
    print("="*80)
    print("Configuration Test")
    print("="*80)
    Config.validate()
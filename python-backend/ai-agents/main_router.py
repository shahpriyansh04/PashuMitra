"""
Main Router System - Routes user queries to appropriate handlers
"""
import os
from dotenv import load_dotenv
from langchain_openai import ChatOpenAI
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser

# Import modular handlers
from alerts_handler import AlertsHandler
from weather_handler import WeatherHandler
from rag_handler import RAGHandler
import requests
load_dotenv()

class QueryRouter:
    """Routes user queries to appropriate handlers"""
    
    def __init__(self, api_base_url: str = "http://localhost:3000/"):
        self.llm = ChatOpenAI(
            model="gpt-4o-mini",
            temperature=0,
            api_key=os.getenv("OPENAI_API_KEY")
        )
        
        # Initialize handlers
        self.alerts_handler = AlertsHandler(api_base_url=api_base_url)
        self.weather_handler = WeatherHandler()
        self.rag_handler = RAGHandler()
        
        # Create routing chain
        self.routing_chain = self._create_routing_chain()
    
    def _create_routing_chain(self):
        """Create the routing decision chain"""
        routing_prompt = ChatPromptTemplate.from_messages([
            ("system", """You are a routing assistant. Analyze the user query and determine which handler should process it.

Available handlers:
1. ALERTS - For disease alerts, nearby outbreaks, community reports, past disease data
   Keywords: alerts, disease, outbreak, nearby, reported, community, pig disease, poultry disease
   
2. WEATHER - For weather information, forecasts, temperature, rainfall
   Keywords: weather, temperature, rain, forecast, climate, sunny, cloudy
   
3. RAG - For questions about disease documentation, prevention methods, biosecurity, treatment
   Keywords: what is, how to, explain, documentation, prevention, treatment, symptoms, biosecurity

Respond with ONLY one word: ALERTS, WEATHER, or RAG"""),
            ("human", "{query}")
        ])
        
        return routing_prompt | self.llm | StrOutputParser()
    
    def route_query(self, user_query: str, **kwargs):
        """Route query to appropriate handler"""
        print(f"\n{'='*80}")
        print(f"🔍 USER QUERY: {user_query}")
        print(f"{'='*80}")
        
        # Get routing decision
        route = self.routing_chain.invoke({"query": user_query}).strip().upper()
        print(f"\n📍 ROUTING TO: {route}")
        print("Language")
        print(kwargs)
        
        print(f"{'-'*80}")
        
        # Route to appropriate handler
        if route == "ALERTS":
            return self.alerts_handler.handle(user_query, **kwargs)
        elif route == "WEATHER":
            return self.weather_handler.handle(user_query, **kwargs)
        elif route == "RAG":
            return self.rag_handler.handle(user_query, **kwargs)
        else:
            return f"⚠️ Unable to route query. Please rephrase your question."
    
    def interactive_mode(self):
        """Run in interactive mode"""
        print("\n" + "="*80)
        print("🤖 FARM ASSISTANT - Interactive Mode")
        print("="*80)
        print("Available queries:")
        print("  - Disease alerts: 'Show disease alerts for pincode 400001'")
        print("  - Weather: 'What's the weather in Mumbai?'")
        print("  - Documentation: 'What is avian influenza?'")
        print("\nType 'exit' to quit\n")
        
        while True:
            try:
                query = input("\n💬 You: ").strip()
                if query.lower() in ['exit', 'quit', 'q']:
                    print("\n👋 Goodbye!")
                    break
                
                if not query:
                    continue
                
                response = self.route_query(query)
                print(f"\n🤖 Assistant:\n{response}")
                print("\n" + "="*80)
                
            except KeyboardInterrupt:
                print("\n\n👋 Goodbye!")
                break
            except Exception as e:
                print(f"\n❌ Error: {str(e)}")


if __name__ == "__main__":
    # Initialize router with API URL
    # Option 1: Default localhost
    router = QueryRouter(api_base_url="http://localhost:3000")

    handler = RAGHandler(pdf_files=[
        "docs_for_rag/all_diseases.pdf",
        "docs_for_rag/african_swine_fever.pdf",
        "docs_for_rag/avian_influenza.pdf",
        "docs_for_rag/Piggery_Biosecurity.pdf",
        "docs_for_rag/Poultry_Biosecurity.pdf"
    ])
    # Option 2: Custom API URL
    # router = QueryRouter(api_base_url="https://your-api.com/api")
    
    # Option 3: No API (file fallback only)
    # router = QueryRouter(api_base_url="")
    
    # Test queries
    test_queries = [
        "What are the disease alerts near pincode 400066?",
        "What's the weather in Bhopal?",
        "What is African swine fever?",
        "Show me nearby disease outbreaks for my pig farm at 110001",
        "Will it rain tomorrow in Maharashtra?"
    ]
    
    print("\n" + "="*80)
    print("🧪 TESTING ROUTER WITH SAMPLE QUERIES")
    print("="*80)
    
    for query in test_queries:
        response = router.route_query(query, pincode="400066", farm_type="poultry",language = "Bengali")
        print(f"\n✅ Response:\n{response}\n")
    
    # Uncomment to run interactive mode
    # router.interactive_mode()

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()
router = QueryRouter(api_base_url="http://localhost:3000")

# Allow browser calls (preflight + cross-origin)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
async def health_check():
    return {"message":"Server seems to be healthy and running"}

@app.post("/chat")
async def chat(request:Request):
    try:
        body = await request.json()
        farmer_id = body.get("farmer_id")
        language = body.get("language")
        query = body.get("query")
        pincode_body = requests.get(url=f'http://localhost:3000/farmer/get-by-id/{farmer_id}')
        pincode_body = pincode_body.json()
        pincode = pincode_body.get("data").get("location").get("pincode")
        farm_type = pincode_body.get("data").get("species").get("species_type")
        print(language)
        res = router.route_query(user_query=query,language=language,farm_type=farm_type,pincode=pincode)
        return res
        
    except Exception as e:
        print(e)
        raise e 
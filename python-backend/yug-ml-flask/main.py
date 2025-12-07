from fastapi import FastAPI, HTTPException, Request, Form
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
from contextlib import asynccontextmanager
import uvicorn
import json
from datetime import datetime
from chromadb import PersistentClient
import os

# Import functions from rag_pdf.py
from rag_pdf import setup_embeddings, vector_store, load_existing_chroma_db

# Import supervisor agent
from supervisor_agent import get_supervisor_response, save_supervisor_results

# Import functions for direct routes
from nearby_disease_alerts import (
    load_alerts_db,
    calculate_distances_and_save,
    filter_records
)
from scrape_disease_data import scrape_disease_data, save_to_json

# Lifespan context manager for startup/shutdown events
@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Load existing Chroma DB
    import rag_pdf
    
    # Try to load existing Chroma DB
    if os.path.exists("./chroma_db"):
        rag_pdf.vector_store = load_existing_chroma_db()
        if rag_pdf.vector_store:
            print("✅ Existing Chroma DB loaded - Ready to query!")
        else:
            print("⚠️ Chroma DB exists but failed to load")
    else:
        print("ℹ️ No existing Chroma DB found - Call /create_embeddings to create one")
    
    yield
    # Shutdown: cleanup if needed
    print("👋 Server shutting down")

app = FastAPI(title="ML Backend API", version="1.0.0", lifespan=lifespan)

# CORS middleware configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure this based on your frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Pydantic models for request validation
class SupervisorRequest(BaseModel):
    user_query: str
    save_to_file: Optional[bool] = True

class NearbyAlertsRequest(BaseModel):
    pincode: str
    farm_type: str
    user_id: Optional[str] = "API_USER"

class DiseaseForecastRequest(BaseModel):
    state: str
    month: str

@app.get("/")
async def root():
    return {"message": "ML Backend API is running"}

@app.get("/hello")
async def hello():
    return {"message": "Hello from FastAPI!"}

@app.post("/create_embeddings")
async def create_embeddings():
    """
    Create embeddings from PDF files and save to Chroma DB
    No arguments required - uses predefined PDF files
    """
    try:
        pdf_files = [
            "docs_for_rag/all_diseases.pdf",
            "docs_for_rag/african_swine_fever.pdf",
            "docs_for_rag/avian_influenza.pdf",
            "docs_for_rag/Piggery_Biosecurity.pdf",
            "docs_for_rag/Poultry_Biosecurity.pdf"
        ]
        
        print(f"📚 Starting embeddings creation for {len(pdf_files)} files")
        
        # Create embeddings
        result = setup_embeddings(pdf_files)
        
        if result is None:
            raise HTTPException(status_code=500, detail="Failed to create embeddings")
        
        # Export Chroma DB to JSON (similar to see_db.py)
        try:
            client = PersistentClient(path="chroma_db")
            collection = client.get_collection("langchain")
            items = collection.get(include=['documents', 'metadatas'])
            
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
            
            output_file = f"chroma_db_export_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
            with open(output_file, 'w', encoding='utf-8') as f:
                json.dump(output_data, f, indent=2, ensure_ascii=False)
            
            print(f"✅ Database exported to: {output_file}")
            
            return {
                "status": "success",
                "message": "Embeddings created successfully",
                "total_documents": len(items['ids']),
                "export_file": output_file,
                "pdf_files_processed": pdf_files
            }
        except Exception as e:
            print(f"⚠️ Warning: Could not export DB to JSON: {str(e)}")
            return {
                "status": "success",
                "message": "Embeddings created successfully (DB export skipped)",
                "pdf_files_processed": pdf_files
            }
            
    except Exception as e:
        print(f"❌ Error creating embeddings: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error creating embeddings: {str(e)}")

# Removed /query endpoint to prevent deadlock when supervisor calls disease agent
# Disease agent now calls RAG functions directly instead of HTTP requests

@app.post("/supervisor")
async def supervisor_query(
    request: Request,
    user_query: Optional[str] = Form(None),
    save_to_file: Optional[bool] = Form(True)
):
    """
    Query the supervisor agent which routes to appropriate specialized agents (weather, disease, etc.)
    Accepts both JSON and form-data.
    
    Arguments:
    - user_query: The question to ask the supervisor agent
    - save_to_file: Whether to save results to JSON file (default: True)
    
    Returns:
    - Complete response with metadata about which agents were called
    """
    try:
        # Parse request body - support both JSON and form-data
        content_type = request.headers.get("content-type", "")
        
        if "application/json" in content_type:
            # JSON request
            body = await request.json()
            user_query = body.get("user_query", user_query)
            save_to_file = body.get("save_to_file", save_to_file if save_to_file is not None else True)
        elif user_query is None:
            # Try to parse as JSON if form-data not provided
            try:
                body = await request.json()
                user_query = body.get("user_query")
                save_to_file = body.get("save_to_file", True)
            except:
                pass
        
        if user_query is None:
            raise HTTPException(status_code=400, detail="user_query is required")
        
        # Convert save_to_file to boolean if it's a string
        if isinstance(save_to_file, str):
            save_to_file = save_to_file.lower() in ("true", "1", "yes")
        
        print(f"🎯 Supervisor query received: {user_query}")
        
        # Get response with metadata
        result_metadata = get_supervisor_response(user_query, return_metadata=True)
        response = result_metadata["response"]
        
        # Prepare result entry
        result_entry = {
            "query": user_query,
            "timestamp": datetime.now().isoformat(),
            "agents_called": result_metadata["agents_called"],
            "disease_agent_called": result_metadata.get("disease_agent_called", False),
            "weather_agent_called": result_metadata.get("weather_agent_called", False),
            "news_agent_called": result_metadata.get("news_agent_called", False),
            "override_active": result_metadata.get("override_active", False),
            "response": response
        }
        
        # Try to parse response as JSON if it's from disease agent
        response_parsed = None
        if result_metadata["override_active"]:
            try:
                response_parsed = json.loads(response)
                result_entry["response_parsed"] = response_parsed
            except json.JSONDecodeError:
                result_entry["response_parse_error"] = "Response is not valid JSON"
        
        # Save to file if requested
        saved_filename = None
        if save_to_file:
            saved_filename = save_supervisor_results([result_entry])
        
        # Prepare API response
        api_response = {
            "status": "success",
            "query": user_query,
            "timestamp": datetime.now().isoformat(),
            "agents_called": result_metadata["agents_called"],
            "disease_agent_called": result_metadata.get("disease_agent_called", False),
            "weather_agent_called": result_metadata.get("weather_agent_called", False),
            "news_agent_called": result_metadata.get("news_agent_called", False),
            "override_active": result_metadata.get("override_active", False),
            "response": response
        }
        
        # Add parsed response if available
        if response_parsed:
            api_response["response_parsed"] = response_parsed
        
        # Add saved filename if file was saved
        if saved_filename:
            api_response["saved_to_file"] = saved_filename
        
        return api_response
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Error processing supervisor query: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Error processing supervisor query: {str(e)}")

@app.post("/nearby_disease_alerts")
async def get_nearby_alerts(
    request: Request,
    pincode: Optional[str] = Form(None),
    farm_type: Optional[str] = Form(None),
    user_id: Optional[str] = Form("API_USER")
):
    """
    Get nearby disease alerts for a specific pincode.
    Works exactly like nearby_disease_alerts.py main function.
    Accepts both JSON and form-data.
    
    Arguments:
    - pincode: Indian postal pincode (6 digits)
    - farm_type: Type of farm - "pigs" or "poultry"
    - user_id: Optional user ID (default: "API_USER")
    
    Returns:
    - JSON with filtered disease alerts (same format as final_output_nearby_disease_after_all_filters.json)
    """
    try:
        # Parse request body - support both JSON and form-data
        content_type = request.headers.get("content-type", "")
        
        if "application/json" in content_type:
            # JSON request
            body = await request.json()
            pincode = body.get("pincode", pincode)
            farm_type = body.get("farm_type", farm_type)
            user_id = body.get("user_id", user_id if user_id else "API_USER")
        elif pincode is None or farm_type is None:
            # Try to parse as JSON if form-data not provided
            try:
                body = await request.json()
                pincode = body.get("pincode", pincode)
                farm_type = body.get("farm_type", farm_type)
                user_id = body.get("user_id", user_id if user_id else "API_USER")
            except:
                pass
        
        if pincode is None or farm_type is None:
            raise HTTPException(status_code=400, detail="pincode and farm_type are required")
        
        # Current farmer details (exactly like nearby_disease_alerts.py main function)
        current_farmer = {
            "user_id": user_id,
            "farm_type": farm_type,
            "pincode": pincode,
            "current_date": datetime.now().strftime('%Y-%m-%d')
        }
        
        # Load alerts database (exactly like nearby_disease_alerts.py)
        db_records = load_alerts_db()
        
        if not db_records:
            raise HTTPException(status_code=404, detail="No alerts database found or database is empty")
        
        # Calculate distances for all records
        intermediate_data = calculate_distances_and_save(current_farmer, db_records)
        
        if not intermediate_data:
            raise HTTPException(status_code=400, detail="Could not calculate distances. Check pincode validity.")
        
        # Filter records (within 7km, last 30 days, same farm type)
        filtered_alerts = filter_records(intermediate_data, current_farmer)
        
        # Save final output (exactly like nearby_disease_alerts.py)
        final_output = {
            "CURRENT_FARMER_ID": current_farmer['user_id'],
            "alerts": filtered_alerts
        }
        
        output_filename = "final_output_nearby_disease_after_all_filters.json"
        with open(output_filename, 'w', encoding='utf-8') as f:
            json.dump(final_output, f, indent=4, ensure_ascii=False)
        
        print(f"✓ Saved final output to: {output_filename}")
        
        return final_output
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Error processing nearby alerts: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Error processing nearby alerts: {str(e)}")

@app.post("/disease_forecast")
async def get_disease_forecast(
    request: Request,
    state: Optional[str] = Form(None),
    month: Optional[str] = Form(None)
):
    """
    Get disease forecast data for a specific state and month.
    Works exactly like scrape_disease_data.py main function.
    Accepts both JSON and form-data.
    
    Arguments:
    - state: State name (e.g., "Maharashtra", "Punjab", "Kerala") or state ID
    - month: Month name (e.g., "january", "jan", "1") or month number (1-12)
    
    Returns:
    - JSON with disease forecast data (same format as disease_forewarning_scraped_{state}_{month}.json)
    """
    try:
        # Parse request body - support both JSON and form-data
        content_type = request.headers.get("content-type", "")
        
        if "application/json" in content_type:
            # JSON request
            body = await request.json()
            state = body.get("state", state)
            month = body.get("month", month)
        elif state is None or month is None:
            # Try to parse as JSON if form-data not provided
            try:
                body = await request.json()
                state = body.get("state", state)
                month = body.get("month", month)
            except:
                pass
        
        if state is None or month is None:
            raise HTTPException(status_code=400, detail="state and month are required")
        
        # Scrape data (exactly like scrape_disease_data.py main function)
        data = scrape_disease_data(state, month)
        
        if data is None:
            raise HTTPException(
                status_code=400, 
                detail=f"Could not fetch forecast data for state '{state}' and month '{month}'. Check if state and month are valid."
            )
        
        # Save to file (exactly like scrape_disease_data.py save_to_json function)
        save_to_json(data, state, month)
        
        return data
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Error processing disease forecast: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Error processing disease forecast: {str(e)}")

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)

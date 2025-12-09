# from urllib.request import Request
from fastapi import FastAPI, HTTPException, Body, Request
from fastapi.middleware.cors import CORSMiddleware
import requests
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
import uvicorn
import json
import os
from vaccine_prediction import (
    get_farmer_context,
    get_disease_data,
    filter_diseases_by_farm_type,
    get_predicted_diseases,
    get_disease_info_via_llm
)
from main_router import QueryRouter
from nearby_disease_alerts import (
    calculate_distances_and_save,
    filter_records
)
import scrape_gov_schemes
from recommend_schemes import recommend_schemes, load_schemes

app = FastAPI(title="Vaccine Roadmap & Disease Forecast API")

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],  # React dev server and Node backend
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ForecastRequest(BaseModel):
    farmer_id: Optional[str] = "692ad38336ce3cb17f5ff7c1"
    month: Optional[str] = "jan"

class VaccineRoadmapRequest(BaseModel):
    farmer_id: Optional[str] = "692ad38336ce3cb17f5ff7c1"
    month: Optional[str] = "jan"

class NearbyAlertsRequest(BaseModel):
    current_farmer: Dict[str, Any]
    db_records: List[Dict[str, Any]]

router = QueryRouter(api_base_url="http://localhost:3000")

@app.get("/")
def read_root():
    return {
        "message": "Vaccine Roadmap & Disease Forecast API",
        "endpoints": [
            "/forecast_nivedi_data",
            "/vaccine_roadmap_before_forecast"
        ]
    }

@app.post("/forecast_nivedi_data")
async def forecast_nivedi_data(request: ForecastRequest = Body(default=ForecastRequest())):
    """
    Returns filtered disease forecast data based on farmer's location and farm type
    """
    try:
        # Get farmer context
        current_farmer_context = get_farmer_context(request.farmer_id)
        if not current_farmer_context:
            raise HTTPException(status_code=404, detail="Farmer context not found")
        
        state = current_farmer_context["current_farmer_state"]
        farm_type = current_farmer_context["current_farmer_farmtype"]
        district = current_farmer_context["current_farmer_district"]
        
        # Get disease data
        disease_data = get_disease_data(state, request.month)
        if not disease_data:
            raise HTTPException(status_code=404, detail="No disease data found for the specified state and month")
        
        # Filter diseases by farm type
        filtered_diseases = filter_diseases_by_farm_type(disease_data, current_farmer_context)
        
        if not filtered_diseases:
            return {
                "success": True,
                "message": "No diseases found for the specified farm type",
                "data": {
                    "farmer_id": request.farmer_id,
                    "state": state,
                    "district": district,
                    "farm_type": farm_type,
                    "month": request.month,
                    "filtered_diseases": []
                }
            }
        
        # Get unique disease names
        predicted_disease_names = get_predicted_diseases(filtered_diseases)
        
        return {
            "success": True,
            "message": "Disease forecast data retrieved successfully",
            "data": {
                "farmer_id": request.farmer_id,
                "state": state,
                "district": district,
                "farm_type": farm_type,
                "month": request.month,
                "total_diseases": len(filtered_diseases),
                "unique_diseases": len(predicted_disease_names),
                "predicted_diseases": predicted_disease_names,
                "filtered_diseases": filtered_diseases
            }
        }
        
    except HTTPException as he:
        raise he
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.post("/vaccine_roadmap_before_forecast")
async def vaccine_roadmap_before_forecast(request: VaccineRoadmapRequest = Body(default=VaccineRoadmapRequest())):
    """
    Returns complete vaccine roadmap with 4-week preventive care schedule for forecasted diseases
    """
    try:
        # Get farmer context
        current_farmer_context = get_farmer_context(request.farmer_id)
        if not current_farmer_context:
            raise HTTPException(status_code=404, detail="Farmer context not found")
        
        state = current_farmer_context["current_farmer_state"]
        farm_type = current_farmer_context["current_farmer_farmtype"]
        district = current_farmer_context["current_farmer_district"]
        
        # Get disease data
        disease_data = get_disease_data(state, request.month)
        if not disease_data:
            raise HTTPException(status_code=404, detail="No disease data found for the specified state and month")
        
        # Filter diseases by farm type
        filtered_diseases = filter_diseases_by_farm_type(disease_data, current_farmer_context)
        
        if not filtered_diseases:
            return {
                "success": True,
                "message": "No diseases found for the specified farm type",
                "data": {
                    "farmer_id": request.farmer_id,
                    "state": state,
                    "district": district,
                    "farm_type": farm_type,
                    "month": request.month,
                    "vaccine_roadmap": "No preventive measures needed - no diseases forecasted for your farm type."
                }
            }
        
        # Get unique disease names
        predicted_disease_names = get_predicted_diseases(filtered_diseases)
        
        # Get LLM-generated vaccine roadmap
        llm_response = get_disease_info_via_llm(predicted_disease_names, current_farmer_context)
        vaccine_roadmap = llm_response.model_dump()  # Convert Pydantic model to dict
        
        return {
            "success": True,
            "message": "Vaccine roadmap generated successfully",
            "data": {
                "farmer_id": request.farmer_id,
                "state": state,
                "district": district,
                "farm_type": farm_type,
                "month": request.month,
                "total_diseases_forecasted": len(filtered_diseases),
                "unique_diseases": len(predicted_disease_names),
                "predicted_diseases": predicted_disease_names,
                "vaccine_roadmap": vaccine_roadmap["vaccine_roadmap"]  # Extract the list from the model
            }
        }
        
    except HTTPException as he:
        raise he
    except Exception as e:
  
      raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.post("/nearby_alerts")
async def nearby_alerts(request: NearbyAlertsRequest):
    """
    Calculate and filter nearby disease alerts based on farmer location and farm type
    """
    try:
        current_farmer = request.current_farmer
        db_records = request.db_records
        
        # Validate required fields in current_farmer
        required_fields = ["pincode", "farm_type"]
        for field in required_fields:
            if field not in current_farmer:
                raise HTTPException(status_code=400, detail=f"Missing required field in current_farmer: {field}")
        
        # Calculate distances for all records
        intermediate_data = calculate_distances_and_save(current_farmer, db_records)
        
        if not intermediate_data:
            return {
                "success": True,
                "message": "No nearby alerts found",
                "data": {
                    "farmer_pincode": current_farmer.get("pincode"),
                    "farm_type": current_farmer.get("farm_type"),
                    "alerts": []
                }
            }
        
        # Filter records by distance, date, and farm type
        filtered_alerts = filter_records(intermediate_data, current_farmer)
        
        return {
            "success": True,
            "message": f"Found {len(filtered_alerts)} nearby disease alerts",
            "data": {
                "farmer_pincode": current_farmer.get("pincode"),
                "farm_type": current_farmer.get("farm_type"),
                "total_alerts": len(filtered_alerts),
                "alerts": filtered_alerts
            }
        }
        
    except HTTPException as he:
        raise he
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


# @app.get("/")
# async def health_check():
#     return {"message":"Server seems to be healthy and running"}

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

@app.get("/get_all_schemes")
async def get_all_schemes():
    """
    Get all government schemes. Returns cached data if available, otherwise scrapes fresh data.
    """
    try:
        json_file = "government_schemes_detailed.json"
        
        # Check if JSON file exists
        if os.path.exists(json_file):
            print(f"Loading schemes from {json_file}")
            with open(json_file, 'r', encoding='utf-8') as f:
                schemes_data = json.load(f)
            
            return {
                "success": True,
                "message": "Schemes loaded from cache",
                "total_schemes": len(schemes_data),
                "data": schemes_data
            }
        else:
            print("Schemes file not found. Scraping fresh data...")
            
            # Run the scraping process
            schemes_data = scrape_gov_schemes.main()
            
            return {
                "success": True,
                "message": "Schemes scraped successfully",
                "total_schemes": len(schemes_data),
                "data": schemes_data
            }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching schemes: {str(e)}")


@app.get("/recommend_schemes")
async def get_recommended_schemes():
    """
    Get top 8 recommended schemes based on static Vedica's profile
    Returns personalized scheme recommendations
    """
    try:
        # Static user profile (Vedica's profile with recommended fields)
        user_profile = {
            "personal_details": {
                "name": "Vedica Naduvallappil Mrudul",
                "phone": "8828250125",
                "gender": "female",
                "category": "General",
                "annual_income": 150000
            },
            "location": {
                "land_size_acres": 0.5,
                "village": "Borivali",
                "district": "Mumbai",
                "state": "Maharashtra",
                "pincode": "400066"
            },
            "species": {
                "species_type": "poultry",
                "poultry_details": {
                    "production_type": "broilers",
                    "flock_size": 1000,
                    "housing_type": "open",
                    "batching_system": "all-in-all-out"
                },
                "pig_details": {
                    "production_type": None,
                    "herd_size": None,
                    "housing_type": None
                }
            },
            "financial_profile": {
                "has_loan": False,
                "has_insurance": False,
                "loan_type": None,
                "insurance_type": None,
                "seeking_loan": True,
                "can_provide_bank_guarantee": False,
                "has_own_capital": False,
                "capital_available": 0
            }
        }
        
        # Load schemes
        schemes_data = load_schemes()
        
        # Get recommendations
        recommendations = recommend_schemes(user_profile, schemes_data, top_n=8)
        
        return {
            "success": True,
            "message": f"Found {len(recommendations)} recommended schemes for {user_profile['personal_details']['name']}",
            "user_profile": {
                "name": user_profile['personal_details']['name'],
                "species": user_profile['species']['species_type'],
                "production_type": user_profile['species']['poultry_details']['production_type'],
                "state": user_profile['location']['state']
            },
            "total_schemes_analyzed": len(schemes_data),
            "data": recommendations
        }
    
    except FileNotFoundError:
        raise HTTPException(
            status_code=404, 
            detail="Schemes data not found. Please run /get_all_schemes first to fetch schemes."
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error generating recommendations: {str(e)}")

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)


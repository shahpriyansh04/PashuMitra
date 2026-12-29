from datetime import datetime
from typing import Any, Dict, List, Optional
import json
import os

import requests
import uvicorn
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

import scrape_gov_schemes
from config import Config
from geocode import lookup_pincode
from llm import llm_available
from main_router import QueryRouter
from nearby_disease_alerts import find_nearby_alerts
from provider_keys import KEY_HEADERS, ProviderError, ProviderKeysMiddleware, server_key_status
from recommend_schemes import load_schemes, recommend_schemes
from vaccine_prediction import (
    filter_diseases_by_farm_type,
    get_disease_data,
    get_disease_info_via_llm,
    get_farmer,
    get_farmer_context,
    get_predicted_diseases,
    get_standard_roadmap,
)

app = FastAPI(title="Vaccine Roadmap & Disease Forecast API")

app.add_middleware(ProviderKeysMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=Config.CORS_ORIGINS,
    allow_methods=["*"],
    allow_headers=["Content-Type", "Authorization", *KEY_HEADERS],
)

router = QueryRouter()


def current_month() -> str:
    return datetime.now().strftime("%b").lower()


class ForecastRequest(BaseModel):
    farmer_id: str
    month: str = Field(default_factory=current_month)


class NearbyAlertsRequest(BaseModel):
    current_farmer: Dict[str, Any]
    db_records: List[Dict[str, Any]]


class ChatRequest(BaseModel):
    farmer_id: str
    query: str = Field(min_length=1, max_length=2000)
    language: Optional[str] = "english"
    # "RAG" answers from the guides only (used by the AI vet)
    route: str = Field(default="", pattern="^(RAG)?$")


@app.exception_handler(ProviderError)
def provider_error(_request: Request, error: ProviderError):
    return JSONResponse(status_code=502, content={"success": False, "message": str(error), "detail": str(error)})


@app.exception_handler(requests.RequestException)
def backend_error(_request: Request, error: requests.RequestException):
    message = "The farm database service could not be reached"
    return JSONResponse(status_code=503, content={"success": False, "message": message, "detail": message})


@app.get("/")
def read_root():
    return {"message": "Vaccine Roadmap & Disease Forecast API", "docs": "/docs"}


@app.get("/health")
def health():
    return {"status": "ok", "guide_search": type(router.rag_handler.index).__name__, "keys": server_key_status()}


@app.get("/pincode/{pincode}")
def pincode_location(pincode: str):
    """Coordinates, district and state of an Indian pincode"""
    place = lookup_pincode(pincode)
    if not place:
        raise HTTPException(status_code=404, detail=f"Pincode {pincode} was not found")
    return {"success": True, "data": place}


def build_forecast(request: ForecastRequest) -> Dict:
    """Forecast of the farmer's state for the month, limited to diseases of their animals"""
    farmer = get_farmer_context(request.farmer_id)
    if not farmer:
        raise HTTPException(status_code=404, detail="Farmer not found")
    state = farmer["current_farmer_state"]
    forecast = get_disease_data(state, request.month)
    if forecast["records"] is None:
        raise HTTPException(
            status_code=503,
            detail=f"The ICAR-NIVEDI forecast for {state or 'this state'} cannot be reached right now, and there is no saved copy for this month.",
        )
    diseases = filter_diseases_by_farm_type(forecast["records"], farmer)
    return {
        "farmer_id": request.farmer_id,
        "state": state,
        "district": farmer["current_farmer_district"],
        "farm_type": farmer["current_farmer_farmtype"],
        "month": request.month,
        "source": forecast["source"],
        "saved_copy": forecast["saved_copy"],
        "filtered_diseases": diseases,
        "predicted_diseases": get_predicted_diseases(diseases),
    }


@app.post("/forecast_nivedi_data")
def forecast_nivedi_data(request: ForecastRequest):
    """
    Returns filtered disease forecast data based on farmer's location and farm type
    """
    forecast = build_forecast(request)
    return {
        "success": True,
        "message": "Disease forecast data retrieved successfully",
        "data": {
            **forecast,
            "total_diseases": len(forecast["filtered_diseases"]),
            "unique_diseases": len(forecast["predicted_diseases"]),
        },
    }


@app.post("/vaccine_roadmap_before_forecast")
def vaccine_roadmap_before_forecast(request: ForecastRequest):
    """
    Returns complete vaccine roadmap with 4-week preventive care schedule for forecasted diseases
    """
    forecast = build_forecast(request)
    diseases = forecast["predicted_diseases"]
    filtered = forecast.pop("filtered_diseases")
    use_llm = bool(diseases) and llm_available()
    build = get_disease_info_via_llm if use_llm else get_standard_roadmap
    districts = sorted({record["district_name"] for record in filtered})
    return {
        "success": True,
        "message": "Vaccine roadmap generated successfully",
        "data": {
            **forecast,
            "total_diseases_forecasted": len(filtered),
            "unique_diseases": len(diseases),
            "districts_at_risk": districts,
            "vaccine_roadmap": build(diseases, forecast["farm_type"]),
            "demo": not use_llm,
        },
    }


@app.post("/nearby_alerts")
def nearby_alerts(request: NearbyAlertsRequest):
    """
    Calculate and filter nearby disease alerts based on farmer location and farm type
    """
    farmer = request.current_farmer
    for field in ("pincode", "farm_type"):
        if not farmer.get(field):
            raise HTTPException(status_code=400, detail=f"Missing required field in current_farmer: {field}")
    try:
        alerts = find_nearby_alerts(farmer["pincode"], farmer["farm_type"], request.db_records)
    except ValueError as error:
        raise HTTPException(status_code=404, detail=str(error))
    return {
        "success": True,
        "message": f"Found {len(alerts)} nearby disease alerts",
        "data": {
            "farmer_pincode": farmer["pincode"],
            "farm_type": farmer["farm_type"],
            "total_alerts": len(alerts),
            "alerts": alerts,
        },
    }


@app.post("/chat")
def chat(request: ChatRequest):
    farmer = get_farmer(request.farmer_id)
    if not farmer:
        raise HTTPException(status_code=404, detail="Farmer not found")
    try:
        return router.route_query(
            request.query,
            language=request.language or "english",
            farm_type=farmer.get("species", {}).get("species_type", ""),
            pincode=farmer.get("location", {}).get("pincode", ""),
            user_id=request.farmer_id,
            route=request.route,
        )
    except ValueError as error:
        raise HTTPException(status_code=404, detail=str(error))


@app.get("/get_all_schemes")
def get_all_schemes():
    """
    Get all government schemes. Returns cached data if available, otherwise scrapes fresh data.
    """
    if os.path.exists(Config.SCHEMES_FILE):
        with open(Config.SCHEMES_FILE, "r", encoding="utf-8") as f:
            schemes_data = json.load(f)
        message = "Schemes loaded from cache"
    else:
        schemes_data = scrape_gov_schemes.main()
        message = "Schemes scraped successfully"
    return {"success": True, "message": message, "total_schemes": len(schemes_data), "data": schemes_data}


@app.get("/recommend_schemes")
def get_recommended_schemes(farmer_id: str):
    """
    Top 8 schemes for the farmer, scored with fixed rules against their profile
    """
    farmer = get_farmer(farmer_id)
    if not farmer:
        raise HTTPException(status_code=404, detail="Farmer not found")
    schemes_data = load_schemes()
    recommendations = recommend_schemes(farmer, schemes_data, top_n=8)
    return {
        "success": True,
        "message": f"Found {len(recommendations)} recommended schemes",
        "total_schemes_analyzed": len(schemes_data),
        "data": recommendations,
    }


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=int(os.getenv("PORT", "8000")))

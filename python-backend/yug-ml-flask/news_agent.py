import os
import json
from dotenv import load_dotenv
load_dotenv()

os.environ["GOOGLE_API_KEY"] = os.getenv("GOOGLE_API_KEY")
os.environ["OPENAI_API_KEY"] = os.getenv("OPENAI_API_KEY")

from langchain.agents import create_agent
from langchain.tools import tool
from langchain.chat_models import init_chat_model

# Import functions from nearby_disease_alerts.py
from nearby_disease_alerts import (
    load_alerts_db,
    find_lat_long_details,
    haversine_distance,
    calculate_distances_and_save,
    filter_records
)

# Import functions from scrape_disease_data.py
from scrape_disease_data import (
    scrape_disease_data,
    get_state_id,
    get_month_number
)

from datetime import datetime, timedelta

model = init_chat_model("gpt-4o-mini")


def categorize_disease(disease_name: str) -> str:
    """
    Categorize a disease as pig-related, poultry-related, or both.
    
    Args:
        disease_name: Name of the disease
        
    Returns:
        "pig", "poultry", or "both"
    """
    disease_lower = disease_name.lower()
    
    # Pig-specific diseases
    pig_keywords = [
        "swine", "pig", "porcine", "african swine", "classical swine", 
        "prrs", "foot and mouth", "fmd", "piggery"
    ]
    
    # Poultry-specific diseases
    poultry_keywords = [
        "avian", "bird flu", "newcastle", "poultry", "chicken", 
        "fowl", "broiler", "layer", "coccidiosis"
    ]
    
    is_pig = any(keyword in disease_lower for keyword in pig_keywords)
    is_poultry = any(keyword in disease_lower for keyword in poultry_keywords)
    
    if is_pig and is_poultry:
        return "both"
    elif is_pig:
        return "pig"
    elif is_poultry:
        return "poultry"
    else:
        # If unclear, assume it affects both
        return "both"


def filter_forecasts_by_farm_type(forecast_data: list, farm_type: str) -> list:
    """
    Filter and prioritize forecast data based on farm type.
    
    Args:
        forecast_data: List of forecast records
        farm_type: "pigs" or "poultry"
        
    Returns:
        Filtered and prioritized list (relevant diseases first)
    """
    if not forecast_data:
        return []
    
    farm_type_lower = farm_type.lower()
    target_category = "pig" if farm_type_lower in ["pig", "pigs", "piggery", "swine"] else "poultry"
    
    # Separate into relevant, both, and other
    relevant = []
    both = []
    other = []
    
    for record in forecast_data:
        disease_cat = categorize_disease(record.get("disease_name", ""))
        
        if disease_cat == target_category:
            relevant.append(record)
        elif disease_cat == "both":
            both.append(record)
        else:
            other.append(record)
    
    # Return: relevant first, then both, then other
    return relevant + both + other


@tool
def get_nearby_disease_alerts(pincode: str, farm_type: str = "pigs", days_back: int = 30) -> str:
    """Get nearby disease alerts and community logs for a specific location.
    
    Use this tool when questions are asked about:
    - Past disease reports or alerts
    - Recent disease outbreaks in the area
    - Community logs or reports
    - Nearby diseases
    - Disease alerts within a certain radius
    - Historical disease data in the vicinity
    
    This tool finds disease alerts considering:
    1. Distance: Within 7km radius (calculated using Haversine formula)
    2. Time: From the last 30 days (or specified days_back)
    3. Farm Type: Must match the specified farm type (pigs or poultry)
    
    All three filters are applied - alerts must satisfy ALL conditions.
    
    Args:
        pincode: Indian postal pincode (6 digits) of the farmer's location
        farm_type: Type of farm - "pigs" or "poultry" (default: "pigs")
        days_back: Number of days to look back for alerts (default: 30)
        
    Returns:
        Formatted text message (not JSON) with filtered disease alerts including distance, severity, and details
    """
    try:
        # Load the alerts database
        db_records = load_alerts_db("nearby_disease_alerts_mockdb_input.json")
        
        if not db_records:
            return json.dumps({
                "status": "error",
                "detail": "No alerts database found or database is empty"
            }, indent=2)
        
        # Current farmer details
        current_farmer = {
            "user_id": "CURRENT_FARMER",
            "farm_type": farm_type.lower(),
            "pincode": pincode,
            "current_date": datetime.now().strftime('%Y-%m-%d')
        }
        
        # Calculate distances for all records
        intermediate_data = calculate_distances_and_save(current_farmer, db_records)
        
        if not intermediate_data:
            return json.dumps({
                "status": "error",
                "detail": "Could not calculate distances. Check pincode validity."
            }, indent=2)
        
        # Filter records (within 7km, last N days, same farm type)
        filtered_alerts = filter_records(intermediate_data, current_farmer, days_back=days_back)
        
        # Save final filtered output to JSON (after all 3 filters applied)
        final_output = {
            "pincode": pincode,
            "farm_type": farm_type,
            "days_back": days_back,
            "timestamp": datetime.now().isoformat(),
            "total_alerts": len(filtered_alerts),
            "filters_applied": {
                "distance_filter": "within 7km",
                "date_filter": f"last {days_back} days",
                "farm_type_filter": f"must match {farm_type}"
            },
            "alerts": filtered_alerts
        }
        
        # Fixed filename - replaces on each save
        output_filename = "final_output_nearby_disease_after_all_filters.json"
        with open(output_filename, 'w', encoding='utf-8') as f:
            json.dump(final_output, f, indent=4, ensure_ascii=False)
        
        print(f"✓ Saved final filtered alerts to: {output_filename}")
        
        # Format as user-friendly text message (not JSON)
        # Show ALL filtered alerts (no limit - all that passed the 3 filters)
        if len(filtered_alerts) == 0:
            return f"No disease alerts found within 7km of pincode {pincode} for {farm_type} farms in the last {days_back} days."
        
        response_text = f"Found {len(filtered_alerts)} disease alert(s) near pincode {pincode} for {farm_type} farms:\n\n"
        
        for i, alert in enumerate(filtered_alerts, 1):
            response_text += f"Alert {i}:\n"
            response_text += f"  - Location: Pincode {alert['pincode']} ({alert['distance_calculated_haversine']} km away)\n"
            response_text += f"  - Date: {alert['reported_date']} ({alert['days_back_from_current']} days ago)\n"
            response_text += f"  - Severity: {alert['severity'].upper()}\n"
            response_text += f"  - Problem: {alert['problem_reported']}\n"
            response_text += f"  - Farm Type: {alert['farm_type']}\n\n"
        
        return response_text
        
    except Exception as e:
        return json.dumps({
            "status": "error",
            "detail": f"Error occurred: {str(e)}"
        }, indent=2)


@tool
def get_disease_forecast(state: str, month: str, farm_type: str = "pigs") -> str:
    """Get disease forecasting and predictions for a specific state and month, prioritized by farm type.
    
    Use this tool when questions are asked about:
    - Disease forecasts or predictions
    - Future disease risks
    - Disease forewarning
    - Upcoming disease outbreaks
    - Disease forecasting data
    - Expected disease patterns
    
    This tool scrapes official disease forecast data from government sources for the specified
    state and month, providing predictions about potential disease outbreaks.
    Results are prioritized based on farm_type: pig-related diseases first for pig farms,
    poultry-related diseases first for poultry farms.
    
    Args:
        state: State name (e.g., "Maharashtra", "Punjab", "Kerala") or state ID
        month: Month name (e.g., "january", "jan", "1") or month number (1-12)
        farm_type: Type of farm - "pigs" or "poultry" (default: "pigs"). Used to prioritize relevant diseases.
        
    Returns:
        Formatted text message (not JSON) with disease forecast data prioritized by farm type
    """
    try:
        # Scrape disease forecast data
        forecast_data = scrape_disease_data(state, month)
        
        if forecast_data is None:
            return json.dumps({
                "status": "error",
                "detail": f"Could not fetch forecast data for state '{state}' and month '{month}'. Check if state and month are valid."
            }, indent=2)
        
        if len(forecast_data) == 0:
            return f"No disease forecast data available for {state} in {month}."
        
        # Filter and prioritize by farm type
        prioritized_forecasts = filter_forecasts_by_farm_type(forecast_data, farm_type)
        
        # Format as user-friendly text message (not JSON)
        response_text = f"Disease Forecasts for {state} in {month} (prioritized for {farm_type} farms):\n\n"
        response_text += f"Total forecasts: {len(prioritized_forecasts)}\n\n"
        
        # Count relevant vs other
        relevant_count = sum(1 for f in prioritized_forecasts 
                           if categorize_disease(f.get("disease_name", "")) in 
                           (("pig" if farm_type.lower() in ["pig", "pigs", "piggery", "swine"] else "poultry"), "both"))
        
        if relevant_count > 0:
            response_text += f"⚠️ {relevant_count} forecast(s) relevant to {farm_type} farms:\n\n"
        
        for i, forecast in enumerate(prioritized_forecasts, 1):
            disease_cat = categorize_disease(forecast.get("disease_name", ""))
            farm_type_lower = farm_type.lower()
            is_relevant = (disease_cat == "pig" and farm_type_lower in ["pig", "pigs", "piggery", "swine"]) or \
                         (disease_cat == "poultry" and farm_type_lower == "poultry") or \
                         (disease_cat == "both")
            
            marker = "🔴" if is_relevant else "⚪"
            
            response_text += f"{marker} Forecast {i}:\n"
            response_text += f"   - State: {forecast.get('state_name', 'N/A')}\n"
            response_text += f"   - District: {forecast.get('district_name', 'N/A')}\n"
            response_text += f"   - Disease: {forecast.get('disease_name', 'N/A')}\n"
            response_text += f"   - Month: {forecast.get('month', 'N/A')}\n"
            response_text += f"   - Outcome: {forecast.get('outcome', 'N/A')}\n"
            if is_relevant:
                response_text += f"   - ⚠️ RELEVANT TO {farm_type.upper()} FARMS\n"
            response_text += "\n"
        
        return response_text
        
    except Exception as e:
        return json.dumps({
            "status": "error",
            "detail": f"Error occurred: {str(e)}"
        }, indent=2)


NEWS_AGENT_PROMPT = (
    "You are a news and alerts agent for pig and poultry farmers. "
    "Your job is to provide information about disease alerts, community reports, and disease forecasts.\n\n"
    
    "Tool Selection Rules:\n"
    "1. Use 'get_nearby_disease_alerts' for:\n"
    "   - Past disease reports, recent outbreaks, community logs\n"
    "   - Nearby diseases, alerts in the area\n"
    "   - Historical disease data, reported diseases\n"
    "   - Questions about what diseases have been reported/altered nearby\n"
    "   - Keywords: past, recent, nearby, community, alerts, reported, outbreak, history\n\n"
    
    "2. Use 'get_disease_forecast' for:\n"
    "   - Disease forecasts, predictions, forewarning\n"
    "   - Future disease risks, upcoming outbreaks\n"
    "   - Expected disease patterns\n"
    "   - Keywords: forecast, prediction, future, upcoming, forewarning, expected\n\n"
    
    "3. Use BOTH tools when:\n"
    "   - General 'news' is asked\n"
    "   - User wants comprehensive disease information\n"
    "   - Questions about both past and future disease information\n\n"
    
    "Important:\n"
    "- For nearby alerts, you need pincode (and optionally farm_type: 'pigs' or 'poultry')\n"
    "- For forecasts, you need state name, month, and optionally farm_type (default: 'pigs')\n"
    "- If state/month not provided, use current month and ask or infer state from context\n"
    "- If pincode not provided for alerts, ask the user\n"
    "- If farm_type not provided, ask the user or default to 'pigs'\n"
    "- Tools return formatted text messages (NOT JSON) - use them directly in your response\n"
    "- Show ALL filtered alerts/forecasts returned by the tools -\n"
    "- The tools already apply all necessary filters (distance, date, farm_type) - show all results\n"
    "- Provide clear, organized responses combining information from both sources when both are used\n"
    "- Format responses in a user-friendly way with clear sections for alerts vs forecasts"
)


# Create the news agent
news_agent = create_agent(
    model,
    tools=[get_nearby_disease_alerts, get_disease_forecast],
    system_prompt=NEWS_AGENT_PROMPT,
)


# Test the news agent
if __name__ == "__main__":
    print("\n" + "#"*80)
    print("# NEWS AGENT SYSTEM")
    print("#"*80)
    
    test_queries = [
        "What are the nearby disease alerts for pincode 400001?",
        "What disease forecasts are there for Maharashtra in December?",
        "Give me news about diseases - both nearby alerts for pincode 400001 and forecasts for Maharashtra in December",
        "What diseases have been reported recently near pincode 110001?",
        "What are the disease predictions for Punjab in January?"
    ]
    
    for query in test_queries:
        print(f"\n{'='*80}")
        print(f"Query: {query}")
        print('='*80)
        
        final_messages = []
        for step in news_agent.stream({"messages": [{"role": "user", "content": query}]}):
            for update in step.values():
                for message in update.get("messages", []):
                    if hasattr(message, 'tool_calls') and message.tool_calls:
                        for tc in message.tool_calls:
                            print(f"\n[NEWS AGENT] 🔧 Tool: {tc['name']}")
                            print(f"[NEWS AGENT] 📋 Args: {tc['args']}")
                    
                    if message.type == "ai" and isinstance(message.content, str):
                        final_messages.append(message.content)
        
        print("\n" + "-"*80)
        print("Final Response from News Agent:")
        print("-"*80)
        if final_messages:
            print(final_messages[-1])
        print('='*80 + "\n")


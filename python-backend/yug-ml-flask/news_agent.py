import os
import json
import requests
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

_nodejs_api_base_url = os.getenv("NODEJS_API_BASE_URL", "http://localhost:3000")


def get_farmer_by_id(farmer_id: str) -> dict:
    """
    Fetch farmer data from Node.js API.
    
    Args:
        farmer_id: MongoDB ObjectId of the farmer
        
    Returns:
        Dictionary with farmer data, or None if error
    """
    try:
        url = f"{_nodejs_api_base_url}/farmer/get-by-id/{farmer_id}"
        print(f"🌐 Fetching farmer data from: {url}")
        response = requests.get(url, timeout=10)
        response.raise_for_status()
        farmer_data = response.json()
        print(farmer_data)
        print(f"✅ Farmer data fetched successfully")
        return farmer_data
    except requests.exceptions.RequestException as e:
        print(f"❌ Error fetching farmer data: {str(e)}")
        return None
    except json.JSONDecodeError as e:
        print(f"❌ Error parsing farmer data JSON: {str(e)}")
        return None


def get_disease_alerts_from_api() -> list:
    """
    Fetch disease alerts from Node.js API (sosdiseasealerts collection).
    Falls back to loading from file if API is not available.
    
    Returns:
        List of disease alert records, or empty list if error
    """
    try:
        # TODO: Add Node.js API endpoint for disease alerts
        url = f"{_nodejs_api_base_url}/disease-alerts/get-all"
        response = requests.get(url, timeout=10)
        response.raise_for_status()
        print(response.json())
        return response.json()
    
    except FileNotFoundError:
        # Try alternative filename
        try:
            print("📊 Trying alternative filename...")
            db_records = load_alerts_db("nearby_disease_alerts_mockdb_input.json")
            print(f"✅ Loaded {len(db_records) if db_records else 0} alert records")
            return db_records if db_records else []
        except FileNotFoundError:
            print(f"⚠️ Warning: Could not find alerts database file")
            return []
    except Exception as e:
        print(f"⚠️ Error loading disease alerts: {str(e)}")
        return []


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
def get_nearby_disease_alerts(farmer_context,days_back: int = 30) -> str:
    """Get nearby disease alerts and community logs for the current farmer's location.
    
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
    3. Farm Type: Must match the farmer's farm type (pigs or poultry)
    
    All three filters are applied - alerts must satisfy ALL conditions.
    
    IMPORTANT: This tool automatically uses the farmer's pincode and farm_type
    from the farmer_context parameter. DO NOT ask the user for pincode or farm_type.
    Simply call this tool when the user asks about nearby alerts, recent outbreaks, etc.
    
    Args:
        days_back: Number of days to look back for alerts (default: 30)
        farmer_context: Optional dictionary with farmer details (pincode, farm_type, user_id)
        
    Returns:
        Formatted text message (not JSON) with filtered disease alerts including distance, severity, and details
    """
    try:
        # Use farmer context if provided
        if farmer_context:
            farmer_pincode = farmer_context.get("pincode")
            farmer_farm_type = farmer_context.get("farm_type", "pigs")
            farmer_user_id = farmer_context.get("user_id", "CURRENT_FARMER")
            
            print(f"📍 Using pincode from farmer context: {farmer_pincode}")
            print(f"🏭 Using farm type from farmer context: {farmer_farm_type}")
            
            if not farmer_pincode:
                return f"I couldn't find your pincode in your profile. Please update your profile with your location (pincode) so I can show you nearby disease alerts."
        else:
            return f"I need to identify you to show nearby alerts. Please ensure you're logged in and try again."
        
        # Load the alerts database (from Node.js API or file fallback)
        db_records = get_disease_alerts_from_api()
        
        if not db_records or len(db_records) == 0:
            return f"No disease alerts database available. Please contact support to set up the alerts system."
        
        # Current farmer details (for distance calculation - keep same format as before)
        current_farmer = {
            "user_id": farmer_user_id,
            "farm_type": farmer_farm_type,
            "pincode": farmer_pincode,
            "current_date": datetime.now().strftime('%Y-%m-%d')
        }
        
        print("Current Farmer context for distance calculation: ", current_farmer)
        # Calculate distances for all records
        intermediate_data = calculate_distances_and_save(current_farmer, db_records)
        
        if not intermediate_data:
            return f"I couldn't calculate distances for your location. Your pincode ({farmer_pincode}) might be invalid. Please check your profile and update it if needed."
        
        # Filter records (within 7km, last N days, same farm type)
        filtered_alerts = filter_records(intermediate_data, current_farmer, days_back=days_back)
        
        # Save final filtered output to JSON (after all 3 filters applied)
        final_output = {
            "pincode": farmer_pincode,
            "farm_type": farmer_farm_type,
            "days_back": days_back,
            "timestamp": datetime.now().isoformat(),
            "total_alerts": len(filtered_alerts),
            "filters_applied": {
                "distance_filter": "within 7km",
                "date_filter": f"last {days_back} days",
                "farm_type_filter": f"must match {farmer_farm_type}"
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
            return f"No disease alerts found within 7km of pincode {farmer_pincode} for {farmer_farm_type} farms in the last {days_back} days."
        
        response_text = f"Found {len(filtered_alerts)} disease alert(s) near pincode {farmer_pincode} for {farmer_farm_type} farms:\n\n"
        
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
def get_disease_forecast(state: str, month: str, farmer_context: dict = None) -> str:
    """Get disease forecasting and predictions for a specific state and month, prioritized by the farmer's farm type.
    
    Use this tool when questions are asked about:
    - Disease forecasts or predictions
    - Future disease risks
    - Disease forewarning
    - Upcoming disease outbreaks
    - Disease forecasting data
    - Expected disease patterns
    
    This tool scrapes official disease forecast data from government sources for the specified
    state and month, providing predictions about potential disease outbreaks.
    Results are automatically prioritized based on the farmer's farm_type from their profile.
    
    IMPORTANT: Farm type is automatically determined from farmer_context parameter.
    DO NOT ask the user for farm_type. Simply call this tool with state and month.
    
    Args:
        state: State name (e.g., "Maharashtra", "Punjab", "Kerala") or state ID
        month: Month name (e.g., "january", "jan", "1") or month number (1-12)
        farmer_context: Optional dictionary with farmer details (farm_type)
        
    Returns:
        Formatted text message (not JSON) with disease forecast data prioritized by farm type
    """
    try:
        # Get farmer's farm type from context if provided
        farmer_farm_type = "pigs"  # Default fallback
        
        if farmer_context:
            farmer_farm_type = farmer_context.get("farm_type", "pigs")
            print(f"🏭 Using farm type from farmer context: {farmer_farm_type}")
        else:
            print(f"⚠️ No farmer context provided, using default farm type: {farmer_farm_type}")
        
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
        prioritized_forecasts = filter_forecasts_by_farm_type(forecast_data, farmer_farm_type)
        
        # Format as user-friendly text message (not JSON)
        response_text = f"Disease Forecasts for {state} in {month} (prioritized for {farmer_farm_type} farms):\n\n"
        response_text += f"Total forecasts: {len(prioritized_forecasts)}\n\n"
        
        # Count relevant vs other
        relevant_count = sum(1 for f in prioritized_forecasts 
                           if categorize_disease(f.get("disease_name", "")) in 
                           (("pig" if farmer_farm_type.lower() in ["pig", "pigs", "piggery", "swine"] else "poultry"), "both"))
        
        if relevant_count > 0:
            response_text += f"⚠️ {relevant_count} forecast(s) relevant to {farmer_farm_type} farms:\n\n"
        
        for i, forecast in enumerate(prioritized_forecasts, 1):
            disease_cat = categorize_disease(forecast.get("disease_name", ""))
            farm_type_lower = farmer_farm_type.lower()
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
                response_text += f"   - ⚠️ RELEVANT TO {farmer_farm_type.upper()} FARMS\n"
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
    
    "🚨 CRITICAL RULES - READ CAREFULLY:\n"
    "1. NEVER ask the user for pincode, location, address, or farm type\n"
    "2. NEVER extract pincode from the user's query\n"
    "3. The farmer's pincode and farm_type are AUTOMATICALLY available from their profile\n"
    "4. When user asks about 'nearby', 'recent', 'outbreaks near me', 'have there been any outbreaks near me', etc.\n"
    "   -> IMMEDIATELY call get_nearby_disease_alerts() with NO parameters (or just days_back if needed)\n"
    "5. The tool will automatically use the farmer's location and farm type - you don't need to provide them\n\n"
    
    "Tool Selection Rules:\n"
    "1. Use 'get_nearby_disease_alerts' for:\n"
    "   - Past disease reports, recent outbreaks, community logs\n"
    "   - Nearby diseases, alerts in the area\n"
    "   - Questions like: 'outbreaks near me', 'recent alerts', 'nearby diseases', 'what's happening around me', 'have there been any outbreaks near me'\n"
    "   - Keywords: past, recent, nearby, community, alerts, reported, outbreak, history, near me, around me\n"
    "   - CALL THIS TOOL IMMEDIATELY when user asks about nearby/recent alerts\n"
    "   - NO PARAMETERS NEEDED except optional days_back (default is 30 days)\n"
    "   - Example: User says 'have there been any outbreaks near me' -> Call get_nearby_disease_alerts() immediately\n\n"
    
    "2. Use 'get_disease_forecast' for:\n"
    "   - Disease forecasts, predictions, forewarning\n"
    "   - Future disease risks, upcoming outbreaks\n"
    "   - Expected disease patterns\n"
    "   - Keywords: forecast, prediction, future, upcoming, forewarning, expected\n"
    "   - For forecasts, you need state name and month from user query\n"
    "   - If state/month not provided, use current month and ask or infer state from context\n"
    "   - Farm type is automatically determined from farmer's profile - no need to ask\n\n"
    
    "3. Use BOTH tools when:\n"
    "   - General 'news' is asked\n"
    "   - User wants comprehensive disease information\n"
    "   - Questions about both past and future disease information\n\n"
    
    "Response Format:\n"
    "- Tools return formatted text messages (NOT JSON) - use them directly in your response\n"
    "- Show ALL filtered alerts/forecasts returned by the tools\n"
    "- The tools already apply all necessary filters (distance, date, farm_type) - show all results\n"
    "- Provide clear, organized responses combining information from both sources when both are used\n"
    "- Format responses in a user-friendly way with clear sections for alerts vs forecasts\n"
    "- If a tool returns an error message, present it to the user in a friendly way\n\n"
    
    "REMEMBER: When user asks about nearby alerts, outbreaks near them, recent reports, etc. - "
    "CALL get_nearby_disease_alerts() IMMEDIATELY without asking for pincode or location!"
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


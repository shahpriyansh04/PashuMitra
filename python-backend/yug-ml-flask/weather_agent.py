import os
import requests
from dotenv import load_dotenv
load_dotenv()

os.environ["GOOGLE_API_KEY"] = os.getenv("GOOGLE_API_KEY")
os.environ["OPENAI_API_KEY"] = os.getenv("OPENAI_API_KEY")
os.environ["WEATHER_API_KEY"] = os.getenv("WEATHER_API_KEY")

from langchain.agents import create_agent
from langchain.tools import tool
from langchain.chat_models import init_chat_model

model = init_chat_model("gpt-4o-mini")

@tool
def get_city_from_pincode(pincode: str) -> str:
    """Get city and state information from an Indian pincode using the postal API.
    
    Args:
        pincode: Indian postal pincode (6 digits)
        
    Returns:
        A string with city and state information, or error message if pincode is invalid
    """
    try:
        url = f"https://api.postalpincode.in/pincode/{pincode}"
        
        # Add headers to mimic browser request
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        }
        
        response = requests.get(url, headers=headers, timeout=30)
        response.raise_for_status()
        
        data = response.json()
        
        # Check if we got valid data
        if isinstance(data, list) and len(data) > 0:
            first_result = data[0]
            
            if first_result.get("Status") == "Success":
                post_offices = first_result.get("PostOffice", [])
                
                if post_offices and len(post_offices) > 0:
                    # Get district and state from first post office
                    district = post_offices[0].get("District", "Unknown")
                    state = post_offices[0].get("State", "Unknown")
                    
                    return f"City: {district}, State: {state}"
            elif first_result.get("Status") == "Error":
                return f"Error: Invalid pincode {pincode} - {first_result.get('Message', 'No records found')}"
        
        return f"Error: Unable to fetch location data for pincode {pincode}"
                    
    except requests.exceptions.Timeout:
        return f"Error: Request timeout while fetching data for pincode {pincode}. Please try again."
    except requests.exceptions.RequestException as e:
        return f"Error: Network error while fetching data for pincode {pincode}. Details: {str(e)}"
    except Exception as e:
        return f"Error: Unexpected error occurred for pincode {pincode}. Details: {str(e)}"


@tool
def get_weather_details(city: str) -> str:
    """Get current weather details for a given city using WeatherAPI.
    
    Args:
        city: Name of the city to get weather for
        
    Returns:
        A string with weather information including temperature, condition, humidity, wind speed, and rainfall
    """
    try:
        api_key = os.getenv("WEATHER_API_KEY")
        if not api_key:
            return "Error: WEATHER_API_KEY not found in environment variables"
            
        url = f"https://api.weatherapi.com/v1/current.json?key={api_key}&q={city}"
        response = requests.get(url, timeout=10)
        
        if response.status_code != 200:
            return f"Error: Unable to fetch weather data for {city}. Status code: {response.status_code}"
            
        data = response.json()
        
        weather_info = {
            "city": data["location"]["name"],
            "region": data["location"]["region"],
            "country": data["location"]["country"],
            "temperature_c": data["current"]["temp_c"],
            "condition": data["current"]["condition"]["text"],
            "humidity": data["current"]["humidity"],
            "wind_kph": data["current"]["wind_kph"],
            "precip_mm": data["current"]["precip_mm"],
        }
        
        result = f"""Weather in {weather_info['city']}, {weather_info['region']}, {weather_info['country']}:
- Temperature: {weather_info['temperature_c']}°C
- Condition: {weather_info['condition']}
- Humidity: {weather_info['humidity']}%
- Wind Speed: {weather_info['wind_kph']} km/h
- Rainfall: {weather_info['precip_mm']} mm"""
        
        return result
        
    except Exception as e:
        return f"Error fetching weather data: {str(e)}"


WEATHER_AGENT_PROMPT = (
    "You are a professional weather assistant. "
    "When given a pincode, use get_city_from_pincode to identify the city, "
    "then use get_weather_details to retrieve weather data. "
    "Provide a concise, professional response in 2-3 sentences in paragraph format. "
    "Include temperature (Celsius), condition, humidity, wind speed, and rainfall. "
    "Be direct and factual without unnecessary elaboration."
)

# Create the weather agent
weather_agent = create_agent(
    model,
    tools=[get_city_from_pincode, get_weather_details],
    system_prompt=WEATHER_AGENT_PROMPT,
)

# Test the weather agent
if __name__ == "__main__":
    # Example query with pincode
    query = "What's the weather like for pincode 110001?"
    
    print(f"Query: {query}\n")
    print("=" * 80)
    
    final_messages = []
    for step in weather_agent.stream({"messages": [{"role": "user", "content": query}]}):
        for update in step.values():
            for message in update.get("messages", []):
                message.pretty_print()
                
                if message.type == "ai" and isinstance(message.content, str):
                    final_messages.append(message.content)
    
    print("\n" + "=" * 80)
    print("\nFinal Response from Weather Agent:")
    if final_messages:
        final_answer = final_messages[-1]
        print(final_answer)



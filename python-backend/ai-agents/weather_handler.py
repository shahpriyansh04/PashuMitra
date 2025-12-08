"""
Weather Handler - Manages weather queries and forecasts
"""

import requests
from typing import Optional, Dict
import os
from dotenv import load_dotenv

load_dotenv()

print("WEATHER")
print(os.getenv("OPENWEATHER_API_KEY"))


class WeatherHandler:
    """Handle weather-related queries"""

    def __init__(self):
        # You can use OpenWeatherMap API or any other weather API
        self.api_key = os.getenv("OPENWEATHER_API_KEY", "")
        self.base_url = "http://api.openweathermap.org/data/2.5/weather"
        self.forecast_url = "http://api.openweathermap.org/data/2.5/forecast"

    def handle(self, query: str, location: str = None, **kwargs) -> str:
        """Main handler for weather queries"""
        # Extract location from kwargs or query
        # if not location:
        #     location = self._extract_location_from_query(query)

        # if not location:
        #     location = "Bhopal"
        if any(
            word in query.lower() for word in ["forecast", "tomorrow", "week", "next"]
        ):
            return self.get_weather_forecast(kwargs.get("pincode"))
        else:
            return self.get_current_weather(kwargs.get("pincode"))

    def _extract_location_from_query(self, query: str) -> Optional[str]:
        """Extract location from query"""
        # Simple extraction - looks for common patterns
        query_lower = query.lower()

        # Common Indian cities
        cities = [
            "mumbai",
            "delhi",
            "bangalore",
            "hyderabad",
            "chennai",
            "kolkata",
            "pune",
            "ahmedabad",
            "jaipur",
            "bhopal",
            "lucknow",
            "kanpur",
            "nagpur",
            "indore",
            "thane",
        ]

        for city in cities:
            if city in query_lower:
                return city.title()

        # Look for "in [location]" pattern
        import re

        match = re.search(r"\bin\s+([A-Za-z]+)", query)
        if match:
            return match.group(1).title()

        return None

    def get_current_weather(self, location: str) -> str:
        """Get current weather for location"""
        try:
            params = {"zip": f"{location},IN", "appid": self.api_key, "units": "metric"}

            response = requests.get(self.base_url, params=params, timeout=10)

            if response.status_code == 200:
                data = response.json()
                print(data)
                return self._format_current_weather(data, location)
            elif response.status_code == 401:
                return (
                    "⚠️ Weather API key not configured. Using mock data.\n\n"
                    + self._mock_weather_response(location)
                )
            else:
                return f"❌ Could not fetch weather data for {location}"

        except Exception as e:
            return f"❌ Error fetching weather: {str(e)}"

    def get_weather_forecast(self, location: str) -> str:
        """Get weather forecast by city name OR pincode"""
        try:
            # Detect if the user entered a PINCODE (all digits)
            if location.isdigit():
                params = {
                    "zip": f"{location},IN",
                    "appid": self.api_key,
                    "units": "metric",
                    "cnt": 16,
                }
            else:
                params = {
                    "q": f"{location},IN",
                    "appid": self.api_key,
                    "units": "metric",
                    "cnt": 16,
                }

            response = requests.get(self.forecast_url, params=params, timeout=10)
            print(response.json())

            if response.status_code == 200:
                data = response.json()
                return self._format_forecast(data, location)

            elif response.status_code == 401:
                return (
                    "⚠️ Weather API key not configured. Using mock data.\n\n"
                    + self._mock_weather_response(location)
                )
            else:
                return f"❌ Could not fetch forecast for {location}"

        except Exception as e:
            return f"❌ Error fetching forecast: {str(e)}"


    def _format_current_weather(self, data: Dict, location: str) -> str:
        """Format current weather data"""
        temp = data["main"]["temp"]
        feels_like = data["main"]["feels_like"]
        humidity = data["main"]["humidity"]
        description = data["weather"][0]["description"]
        wind_speed = data["wind"]["speed"]

        # response = f"🌤️ Current Weather in {location}:\n\n"
        # response += f"🌡️ Temperature: {temp}°C (Feels like {feels_like}°C)\n"
        # response += f"☁️ Conditions: {description.title()}\n"
        # response += f"💧 Humidity: {humidity}%\n"
        # response += f"💨 Wind Speed: {wind_speed} m/s\n"

        # # Add farming advice
        # if temp > 35:
        #     response += "\n⚠️ High temperature alert: Ensure animals have adequate water and shade"
        # if humidity > 80:
        #     response += "\n⚠️ High humidity: Monitor for respiratory issues in livestock"
        data['type']="weather"
        return data

    def _format_forecast(self, data: Dict, location: str) -> str:
        """Format weather forecast data"""
        response = f"📅 Weather Forecast for {location}:\n\n"

        # Group by day
        from datetime import datetime

        daily_data = {}

        for item in data["list"][:8]:  # Next 24 hours
            dt = datetime.fromtimestamp(item["dt"])
            date_str = dt.strftime("%Y-%m-%d")
            time_str = dt.strftime("%I:%M %p")

            if date_str not in daily_data:
                daily_data[date_str] = []

            daily_data[date_str].append(
                {
                    "time": time_str,
                    "temp": item["main"]["temp"],
                    "description": item["weather"][0]["description"],
                    "humidity": item["main"]["humidity"],
                }
            )


        daily_data["type"]="weather_weekly"
        return daily_data

    def _mock_weather_response(self, location: str) -> str:
        """Return mock weather data when API is not available"""
        response = f"🌤️ Mock Weather Data for {location}:\n\n"
        response += "🌡️ Temperature: 28°C (Feels like 30°C)\n"
        response += "☁️ Conditions: Partly Cloudy\n"
        response += "💧 Humidity: 65%\n"
        response += "💨 Wind Speed: 3.5 m/s\n\n"
        response += "ℹ️ Note: This is mock data. Configure OPENWEATHER_API_KEY in .env for real data.\n"
        response += "   Get free API key from: https://openweathermap.org/api"
        return response


if __name__ == "__main__":
    # Test the handler
    handler = WeatherHandler()

    print("Testing Weather Handler")
    print("=" * 80)

    # Test 1: Current weather
    response = handler.handle("What's the weather in Mumbai?")
    print(response)

    print("\n" + "=" * 80 + "\n")

    # Test 2: Forecast
    response = handler.handle("Weather forecast for Delhi", location="Delhi")
    print(response)

    print("\n" + "=" * 80 + "\n")

    # Test 3: Default location
    response = handler.handle("How's the weather?")
    print(response)

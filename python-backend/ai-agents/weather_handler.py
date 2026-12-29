"""
Weather Handler - Manages weather queries and forecasts
"""
from datetime import datetime, timedelta
from typing import Dict

import requests

from geocode import lookup_pincode
from provider_keys import ProviderError, get_key

BASE_URL = "https://api.openweathermap.org/data/2.5"
FORECAST_WORDS = ("forecast", "tomorrow", "week", "next")


class WeatherHandler:
    """Handle weather-related queries"""

    def handle(self, query: str, pincode: str = "", **_) -> Dict:
        wants_forecast = any(word in query.lower() for word in FORECAST_WORDS)
        if not get_key("openweather"):
            return self._demo(pincode, wants_forecast)
        if wants_forecast:
            return self._format_forecast(self._request("forecast", pincode, cnt=16))
        return {**self._request("weather", pincode), "type": "weather", "demo": False}

    @staticmethod
    def _request(endpoint: str, pincode: str, **extra) -> Dict:
        params = {"zip": f"{pincode},IN", "appid": get_key("openweather"), "units": "metric", **extra}
        try:
            response = requests.get(f"{BASE_URL}/{endpoint}", params=params, timeout=10)
        except requests.RequestException as error:
            raise ProviderError(f"OpenWeather could not be reached ({type(error).__name__})") from None
        if response.status_code == 401:
            raise ProviderError("OpenWeather did not accept the API key")
        if not response.ok:
            raise ProviderError(f"OpenWeather has no data for pincode {pincode}")
        return response.json()

    @staticmethod
    def _format_forecast(data: Dict, demo: bool = False) -> Dict:
        """Group the 3-hour slots of the next 24 hours by day"""
        days: Dict = {}
        for item in data["list"][:8]:
            moment = datetime.fromtimestamp(item["dt"])
            days.setdefault(moment.strftime("%Y-%m-%d"), []).append({
                "time": moment.strftime("%I:%M %p"),
                "temp": item["main"]["temp"],
                "description": item["weather"][0]["description"],
                "humidity": item["main"]["humidity"],
            })
        return {**days, "type": "weather_weekly", "demo": demo}

    def _demo(self, pincode: str, wants_forecast: bool) -> Dict:
        """Sample weather for the season, in the shape of the OpenWeather response"""
        month = datetime.now().month
        monsoon = 6 <= month <= 9
        base = [23, 25, 29, 32, 33, 28, 26, 26, 27, 28, 26, 23][month - 1]
        sky = {"main": "Rain", "description": "moderate rain"} if monsoon else {"main": "Clouds", "description": "scattered clouds"}
        if wants_forecast:
            start = datetime.now().replace(minute=0, second=0, microsecond=0) + timedelta(hours=1)
            slots = []
            for i in range(8):
                moment = start + timedelta(hours=3 * i)
                swing = 4 if 11 <= moment.hour <= 17 else -5 if moment.hour <= 6 else 0
                slots.append({"dt": moment.timestamp(), "main": {"temp": base + swing, "humidity": (84 if monsoon else 56) - swing}, "weather": [sky]})
            return self._format_forecast({"list": slots}, demo=True)
        place = lookup_pincode(pincode) or {}
        return {
            "type": "weather", "demo": True, "name": place.get("district") or pincode,
            "main": {"temp": base, "feels_like": base + 1, "humidity": 84 if monsoon else 56, "pressure": 1012},
            "weather": [sky], "wind": {"speed": 3.1}, "visibility": 8000,
        }

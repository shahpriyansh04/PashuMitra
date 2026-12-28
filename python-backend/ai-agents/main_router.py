"""
Main Router System - Routes user queries to appropriate handlers
"""
import re

from langchain_core.output_parsers import StrOutputParser
from langchain_core.prompts import ChatPromptTemplate

from config import Config
from llm import call_llm, llm_available
from nearby_disease_alerts import find_nearby_alerts, get_db_records
from rag_handler import RAGHandler
from weather_handler import WeatherHandler

ROUTING_PROMPT = ChatPromptTemplate.from_messages([
    ("system", """You are a routing assistant. Analyze the user query and determine which handler should process it.

Available handlers:
1. ALERTS - For disease alerts, nearby outbreaks, community reports, past disease data
   Keywords: alerts, disease, outbreak, nearby, reported, community, pig disease, poultry disease

2. WEATHER - For weather information, forecasts, temperature, rainfall
   Keywords: weather, temperature, rain, forecast, climate, sunny, cloudy

3. RAG - For questions about disease documentation, prevention methods, biosecurity, treatment
   Keywords: what is, how to, explain, documentation, prevention, treatment, symptoms, biosecurity

Respond with ONLY one word: ALERTS, WEATHER, or RAG"""),
    ("human", "{query}"),
])


def route_by_keywords(query: str) -> str:
    """The same decision with keywords, for demo mode"""
    text = query.lower()
    if re.search(r"\b(weather|temperature|rain\w*|sunny|cloudy|humid\w*)\b", text):
        return "WEATHER"
    if re.search(r"\b(alerts?|outbreaks?|nearby|near me|around me|reported|in my area)\b", text):
        return "ALERTS"
    return "RAG"


class QueryRouter:
    """Routes user queries to appropriate handlers"""

    def __init__(self):
        self.weather_handler = WeatherHandler()
        self.rag_handler = RAGHandler()

    @staticmethod
    def choose_route(query: str) -> str:
        if not llm_available():
            return route_by_keywords(query)
        answer = call_llm(lambda llm: (ROUTING_PROMPT | llm | StrOutputParser()).invoke({"query": query}))
        match = re.search(r"ALERTS|WEATHER|RAG", answer.upper())
        return match.group(0) if match else "RAG"

    def route_query(self, query: str, language: str, farm_type: str, pincode: str, user_id: str, route: str = ""):
        """Route query to appropriate handler"""
        route = route or self.choose_route(query)
        if route == "ALERTS":
            return self.nearby_alerts(pincode, farm_type)
        if route == "WEATHER":
            return self.weather_handler.handle(query, pincode=pincode)
        return self.rag_handler.handle(query, language=language, farm_type=farm_type, user_id=user_id)

    @staticmethod
    def nearby_alerts(pincode: str, farm_type: str) -> dict:
        alerts = find_nearby_alerts(pincode, farm_type, get_db_records())
        area = f"within {Config.ALERTS_DISTANCE_KM:g} km of pincode {pincode} for {farm_type} farms"
        return {
            "type": "alerts",
            "count": len(alerts),
            "message": f"Found {len(alerts)} disease alert(s) {area}" if alerts
            else f"No disease alerts found {area} in the last {Config.ALERTS_DAYS_BACK} days.",
            "alerts": alerts,
            "demo": False,
        }

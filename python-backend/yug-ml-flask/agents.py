import os
from dotenv import load_dotenv
load_dotenv()

import json
from langchain.agents import create_agent
from langchain.tools import tool
from langchain_google_genai import ChatGoogleGenerativeAI



@tool
def get_weather(location: str) -> str:
    weather_db = {"new york": "72F Sunny", "london": "62F Cloudy", "tokyo": "85F Hot"}
    return f"{location}: {weather_db.get(location.lower(), '70F Mild')}"

@tool
def check_weather_alerts(location: str) -> str:
    return f"No alerts for {location}"

@tool
def check_regulatory_standards(condition: str) -> str:
    return f"Compliance Status for '{condition}': APPROVED"

@tool
def get_health_protocols(condition: str) -> str:
    protocols = {"sunny": "Sunscreen SPF30+, Hydrate every 15min", "rainy": "Slip-resistant shoes"}
    return protocols.get(condition.lower(), "Standard safety protocols")

@tool
def get_disease_risks(weather: str) -> str:
    risks = {"sunny": "Heat Stroke, Sunburn", "rainy": "Pneumonia, Fungal"}
    return f"Risks: {risks.get(weather.lower(), 'General illness')}"

@tool
def get_preventive_measures(disease: str) -> str:
    measures = {"heat stroke": "Stay hydrated, seek shade", "pneumonia": "Get vaccine"}
    return measures.get(disease.lower(), "Consult healthcare provider")

@tool
def search_news(query: str) -> str:
    return f"Found 3 articles about {query}"

@tool
def get_trending_topics() -> str:
    return "Trending: AI, Climate, Health"

model = ChatGoogleGenerativeAI(google_api_key = os.getenv("GOOGLE_API_KEY"), model="gemini-2.5-flash", temperature=0.3)

weather_agent = create_agent(
    model=model,
    tools=[get_weather, check_weather_alerts],
    system_prompt="You are a Weather Agent. Answer weather questions accurately and concisely."
)

compliance_agent = create_agent(
    model=model,
    tools=[check_regulatory_standards, get_health_protocols],
    system_prompt="You are a Compliance Agent. Verify safety standards and provide protocols."
)

disease_agent = create_agent(
    model=model,
    tools=[get_disease_risks, get_preventive_measures],
    system_prompt="You are a Disease Agent. Identify health risks and provide prevention methods."
)

news_agent = create_agent(
    model=model,
    tools=[search_news, get_trending_topics],
    system_prompt="You are a News Agent. Search for and report current information and trends."
)

@tool
def call_weather_agent(query: str) -> str:
    print("\n" + "="*60)
    print("[SUPERVISOR] >> CALLING WEATHER AGENT")
    print(f"[SUPERVISOR] >> Query: {query}")
    print("="*60)
    
    full_response = ""
    for chunk in weather_agent.stream({"messages": [{"role": "user", "content": query}]}):
        if "messages" in chunk:
            latest_msg = chunk["messages"][-1]
            
            if hasattr(latest_msg, 'tool_calls') and latest_msg.tool_calls:
                for tc in latest_msg.tool_calls:
                    print(f"    [WEATHER AGENT] 🔧 Tool: {tc['name']}")
                    print(f"    [WEATHER AGENT] 📋 Args: {tc['args']}")
            
            if hasattr(latest_msg, 'content') and latest_msg.content:
                content = latest_msg.content[:100]
                print(f"    [WEATHER AGENT] 💬 {content}...")
                full_response += latest_msg.content
    
    print(f"[SUPERVISOR] << Weather Agent Completed\n")
    return full_response

@tool
def call_compliance_agent(query: str) -> str:
    print("\n" + "="*60)
    print("[SUPERVISOR] >> CALLING COMPLIANCE AGENT")
    print(f"[SUPERVISOR] >> Query: {query}")
    print("="*60)
    
    full_response = ""
    for chunk in compliance_agent.stream({"messages": [{"role": "user", "content": query}]}):
        if "messages" in chunk:
            latest_msg = chunk["messages"][-1]
            
            if hasattr(latest_msg, 'tool_calls') and latest_msg.tool_calls:
                for tc in latest_msg.tool_calls:
                    print(f"    [COMPLIANCE AGENT] 🔧 Tool: {tc['name']}")
                    print(f"    [COMPLIANCE AGENT] 📋 Args: {tc['args']}")
            
            if hasattr(latest_msg, 'content') and latest_msg.content:
                content = latest_msg.content[:100]
                print(f"    [COMPLIANCE AGENT] 💬 {content}...")
                full_response += latest_msg.content
    
    print(f"[SUPERVISOR] << Compliance Agent Completed\n")
    return full_response

@tool
def call_disease_agent(query: str) -> str:
    print("\n" + "="*60)
    print("[SUPERVISOR] >> CALLING DISEASE AGENT")
    print(f"[SUPERVISOR] >> Query: {query}")
    print("="*60)
    
    full_response = ""
    for chunk in disease_agent.stream({"messages": [{"role": "user", "content": query}]}):
        if "messages" in chunk:
            latest_msg = chunk["messages"][-1]
            
            if hasattr(latest_msg, 'tool_calls') and latest_msg.tool_calls:
                for tc in latest_msg.tool_calls:
                    print(f"    [DISEASE AGENT] 🔧 Tool: {tc['name']}")
                    print(f"    [DISEASE AGENT] 📋 Args: {tc['args']}")
            
            if hasattr(latest_msg, 'content') and latest_msg.content:
                content = latest_msg.content[:100]
                print(f"    [DISEASE AGENT] 💬 {content}...")
                full_response += latest_msg.content
    
    print(f"[SUPERVISOR] << Disease Agent Completed\n")
    return full_response

@tool
def call_news_agent(query: str) -> str:
    print("\n" + "="*60)
    print("[SUPERVISOR] >> CALLING NEWS AGENT")
    print(f"[SUPERVISOR] >> Query: {query}")
    print("="*60)
    
    full_response = ""
    for chunk in news_agent.stream({"messages": [{"role": "user", "content": query}]}):
        if "messages" in chunk:
            latest_msg = chunk["messages"][-1]
            
            if hasattr(latest_msg, 'tool_calls') and latest_msg.tool_calls:
                for tc in latest_msg.tool_calls:
                    print(f"    [NEWS AGENT] 🔧 Tool: {tc['name']}")
                    print(f"    [NEWS AGENT] 📋 Args: {tc['args']}")
            
            if hasattr(latest_msg, 'content') and latest_msg.content:
                content = latest_msg.content[:100]
                print(f"    [NEWS AGENT] 💬 {content}...")
                full_response += latest_msg.content
    
    print(f"[SUPERVISOR] << News Agent Completed\n")
    return full_response

SUPERVISOR_PROMPT = """
You are a Central Orchestrator Agent. You are responsible for:

1. Analyzing user queries to understand what information is needed
2. Deciding which specialized agents to call:
   - Weather Agent: weather, climate, temperature, conditions, alerts
   - Compliance Agent: safety standards, regulations, protocols, workplace compliance
   - Disease Agent: health risks, diseases, prevention, medical concerns
   - News Agent: trending topics, current news, latest information

3. Calling the appropriate agents as tools
4. Combining information from multiple agents if needed
5. Synthesizing a comprehensive final answer

Decision Logic:
- If query has weather keywords → call_weather_agent
- If query has compliance/safety keywords → call_compliance_agent  
- If query has health/disease keywords → call_disease_agent
- If query has news/trending keywords → call_news_agent
- If query needs multiple types of info → call multiple agents sequentially

Example:
Query: "What's the weather in New York and what health risks should I be aware of?"
Your decision: Call weather_agent first, then call disease_agent with weather context
Execution: Get weather data, analyze health risks for that weather, combine both

Always be verbose about your decisions and show your reasoning process.
"""

supervisor_agent = create_agent(
    model=model,
    tools=[call_weather_agent, call_compliance_agent, call_disease_agent, call_news_agent],
    system_prompt=SUPERVISOR_PROMPT
)

def run_orchestrator(user_input: str):
    print("\n" + "#"*80)
    print("# MULTI-AGENT ORCHESTRATION SYSTEM")
    print("#"*80)
    print(f"\nUser Query: {user_input}\n")
    print("*"*80)
    print("[SUPERVISOR] ANALYZING QUERY...")
    print("[SUPERVISOR] DECIDING WHICH AGENTS TO CALL...")
    print("*"*80)
    
    full_response = ""
    for chunk in supervisor_agent.stream({"messages": [{"role": "user", "content": user_input}]}):
        if "messages" in chunk:
            latest_msg = chunk["messages"][-1]
            
            if hasattr(latest_msg, 'tool_calls') and latest_msg.tool_calls:
                for tc in latest_msg.tool_calls:
                    print(f"\n[SUPERVISOR] 🎯 Decision: Call {tc['name']}")
                    print(f"[SUPERVISOR] 📝 With context: {tc['args']}")
            
            if hasattr(latest_msg, 'content') and latest_msg.content:
                content = latest_msg.content
                print(f"\n[SUPERVISOR REASONING] {content[:150]}...")
                full_response += content
    
    print("\n" + "*"*80)
    print("[SUPERVISOR] ORCHESTRATION COMPLETE")
    print("*"*80)
    print(f"\nFinal Response:\n{full_response}\n")
    print("#"*80 + "\n")

if __name__ == "__main__":
    test_queries = [
        "What's the weather in Tokyo?",
        "Check if current weather is compliant with workplace safety standards",
        "What are health risks in hot and sunny weather and how to prevent them?",
        "Get weather for London and any relevant news about it"
    ]
    
    for query in test_queries:
        run_orchestrator(query)

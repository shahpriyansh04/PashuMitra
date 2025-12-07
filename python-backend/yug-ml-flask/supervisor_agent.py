import os
import json
from datetime import datetime
from dotenv import load_dotenv
load_dotenv()

os.environ["GOOGLE_API_KEY"] = os.getenv("GOOGLE_API_KEY")
os.environ["OPENAI_API_KEY"] = os.getenv("OPENAI_API_KEY")
os.environ["WEATHER_API_KEY"] = os.getenv("WEATHER_API_KEY")

from langchain.agents import create_agent
from langchain.tools import tool
from langchain.chat_models import init_chat_model

# Import disease agent and its helper function
from disease_agent import disease_agent, get_disease_response

# Import weather agent
from weather_agent import weather_agent

# Import news agent
from news_agent import news_agent

model = init_chat_model("gpt-4o-mini")


@tool
def call_weather_agent(user_query: str) -> str:
    """Call the weather agent to get weather information for a location.
    
    Use this tool when the user asks about:
    - Weather conditions, temperature, humidity, rainfall
    - Weather for a specific pincode or location
    - Climate information
    - Weather alerts or forecasts
    
    Args:
        user_query: The user's weather-related question
        
    Returns:
        Weather information as a formatted string response
    """
    print("\n" + "="*60)
    print("[SUPERVISOR] >> CALLING WEATHER AGENT")
    print(f"[SUPERVISOR] >> Query: {user_query}")
    print("="*60)
    
    final_messages = []
    for step in weather_agent.stream({"messages": [{"role": "user", "content": user_query}]}):
        for update in step.values():
            for message in update.get("messages", []):
                if hasattr(message, 'tool_calls') and message.tool_calls:
                    for tc in message.tool_calls:
                        print(f"    [WEATHER AGENT] 🔧 Tool: {tc['name']}")
                        print(f"    [WEATHER AGENT] 📋 Args: {tc['args']}")
                
                if message.type == "ai" and isinstance(message.content, str):
                    final_messages.append(message.content)
    
    print(f"[SUPERVISOR] << Weather Agent Completed\n")
    
    # Return the final AI response
    if final_messages:
        return final_messages[-1]
    else:
        return "Error: No response from weather agent"


@tool
def call_disease_agent(user_query: str) -> str:
    """Call the disease agent to get information about pig and poultry diseases, symptoms, diagnosis, treatment, and biosecurity.
    
    Use this tool when the user asks about:
    - Pig diseases (African Swine Fever, Foot and Mouth Disease, Classical Swine Fever, PRRS, etc.)
    - Poultry diseases (Avian Influenza, Newcastle Disease, Coccidiosis, etc.)
    - Disease symptoms, diagnosis, treatment
    - Biosecurity protocols and measures
    - Disease prevention and control
    - Farm hygiene and quarantine procedures
    
    Args:
        user_query: The user's disease-related question
        
    Returns:
        JSON string with complete disease information including response and references
    """
    print("\n" + "="*60)
    print("[SUPERVISOR] >> CALLING DISEASE AGENT")
    print(f"[SUPERVISOR] >> Query: {user_query}")
    print("="*60)
    
    # Use the helper function to get the JSON response directly
    json_response = get_disease_response(user_query)
    
    print(f"[SUPERVISOR] << Disease Agent Completed\n")
    
    return json_response


@tool
def call_news_agent(user_query: str) -> str:
    """Call the news agent to get disease alerts, community reports, and disease forecasts.
    
    Use this tool when the user asks about:
    - Disease news, alerts, or updates
    - Nearby disease reports or community logs
    - Recent disease outbreaks in the area
    - Disease forecasts or predictions
    - Future disease risks
    - Disease forewarning
    - Past disease reports vs future predictions
    
    Args:
        user_query: The user's news/alerts/forecast-related question
        
    Returns:
        Formatted response with disease alerts and/or forecasts
    """
    print("\n" + "="*60)
    print("[SUPERVISOR] >> CALLING NEWS AGENT")
    print(f"[SUPERVISOR] >> Query: {user_query}")
    print("="*60)
    
    final_messages = []
    for step in news_agent.stream({"messages": [{"role": "user", "content": user_query}]}):
        for update in step.values():
            for message in update.get("messages", []):
                if hasattr(message, 'tool_calls') and message.tool_calls:
                    for tc in message.tool_calls:
                        print(f"    [NEWS AGENT] 🔧 Tool: {tc['name']}")
                        print(f"    [NEWS AGENT] 📋 Args: {tc['args']}")
                
                if message.type == "ai" and isinstance(message.content, str):
                    final_messages.append(message.content)
    
    print(f"[SUPERVISOR] << News Agent Completed\n")
    
    # Return the final AI response
    if final_messages:
        return final_messages[-1]
    else:
        return "Error: No response from news agent"


SUPERVISOR_AGENT_PROMPT = (
    "You are a Central Supervisor Agent that routes user queries to specialized agents.\n\n"
    "Your job is to:\n"
    "1. Analyze the user's query to understand what information they need\n"
    "2. Route to the appropriate specialized agent:\n"
    "   - Use 'call_weather_agent' for: weather, temperature, climate, humidity, rainfall, pincode weather, weather alerts, forecasts\n"
    "   - Use 'call_disease_agent' for: diseases, symptoms, diagnosis, treatment, biosecurity, farm hygiene, quarantine, disease prevention, pig diseases, poultry diseases, avian influenza, african swine fever, health protocols\n"
    "   - Use 'call_news_agent' for: disease news, alerts, nearby disease reports, community logs, disease forecasts, predictions, forewarning, recent outbreaks, future disease risks\n"
    "3. If a query needs information from multiple agents, call them sequentially\n"
    "4. IMPORTANT - Disease Agent Response Handling:\n"
    "   - When 'call_disease_agent' returns a response, it is a JSON string with complete disease information\n"
    "   - DO NOT modify, summarize, or rephrase the disease agent's JSON response\n"
    "   - Return the disease agent's output VERBATIM - character by character\n"
    "   - This preserves the complete structured data (response, references, etc.)\n"
    "5. Weather Agent Response Handling:\n"
    "   - Format weather responses in a clear, user-friendly way\n"
    "6. News Agent Response Handling:\n"
    "   - News agent returns formatted text messages (not JSON)\n"
    "   - Use the news agent's response directly in your answer\n"
    "   - News agent handles both nearby alerts (past/recent) and disease forecasts (future predictions)\n"
    "   - It automatically determines which tool to use based on query keywords\n"
    "7. If multiple types of information are mentioned:\n"
    "   - Call relevant agents sequentially\n"
    "   - Combine their responses appropriately\n"
    "   - Return disease agent JSON response VERBATIM (no modification)\n"
    "   - Format other agent responses clearly\n\n"
    "Routing Rules:\n"
    "- Weather keywords: weather, temperature, climate, humidity, rainfall, pincode, forecast, alert\n"
    "- Disease keywords: disease, symptom, diagnosis, treatment, biosecurity, hygiene, quarantine, prevention, pig, poultry, chicken, bird, fowl, swine, fever, influenza\n"
    "- News/Alerts keywords: news, alerts, nearby, community, reports, recent, past, outbreak, forecast, prediction, forewarning, upcoming, expected, disease news, community logs\n\n"
    "News Agent Details:\n"
    "- Handles two types of information:\n"
    "  1. Nearby Disease Alerts: Past/recent disease reports within 7km, last 30 days, matching farm type\n"
    "  2. Disease Forecasts: Future disease predictions for specific states and months\n"
    "- Use news agent when user asks about: disease news, nearby alerts, community reports, recent outbreaks, disease forecasts, predictions\n"
    "- News agent will automatically route to appropriate tool based on query\n\n"
    "CRITICAL: Disease agent responses must be returned EXACTLY as received - no modifications allowed."
)


# Create the supervisor agent
supervisor_agent = create_agent(
    model,
    tools=[call_weather_agent, call_disease_agent, call_news_agent],
    system_prompt=SUPERVISOR_AGENT_PROMPT,
)


def get_supervisor_response(user_query: str, return_metadata: bool = False):
    """
    Helper function to get the final response from supervisor agent.
    This function implements an override similar to disease_agent:
    - If disease_agent was called, extract and return the tool response directly (JSON)
    - Otherwise, return the supervisor's AI response
    
    Args:
        user_query: The user's question
        return_metadata: If True, returns dict with response and metadata (agents called, etc.)
        
    Returns:
        Final response string from the supervisor agent (or raw tool response if disease agent was used)
        If return_metadata=True, returns dict with 'response', 'agents_called', 'override_active'
    """
    disease_tool_response = None
    final_messages = []
    disease_agent_called = False
    weather_agent_called = False
    news_agent_called = False
    agents_called = []
    
    for step in supervisor_agent.stream({"messages": [{"role": "user", "content": user_query}]}):
        for update in step.values():
            for message in update.get("messages", []):
                if hasattr(message, 'tool_calls') and message.tool_calls:
                    for tc in message.tool_calls:
                        print(f"\n[SUPERVISOR] 🎯 Decision: Call {tc['name']}")
                        print(f"[SUPERVISOR] 📝 With query: {tc['args']}")
                        agents_called.append(tc['name'])
                        if tc['name'] == 'call_disease_agent':
                            disease_agent_called = True
                        if tc['name'] == 'call_weather_agent':
                            weather_agent_called = True
                        if tc['name'] == 'call_news_agent':
                            news_agent_called = True
                
                # Override: Extract tool response directly if disease agent was called
                if hasattr(message, 'type') and message.type == "tool" and disease_agent_called:
                    disease_tool_response = message.content
                    print(f"[SUPERVISOR] 🔧 Override: Captured disease agent tool response directly")
                
                if message.type == "ai" and isinstance(message.content, str):
                    final_messages.append(message.content)
    
    # Override behavior: If disease agent was called, return its tool response verbatim
    if disease_agent_called and disease_tool_response:
        print(f"[SUPERVISOR] ✅ Returning disease agent JSON response (override active)")
        response = disease_tool_response
        override_active = True
    else:
        # Otherwise, return supervisor's synthesized response
        if final_messages:
            response = final_messages[-1]
        else:
            response = "Error: No response from supervisor agent"
        override_active = False
    
    if return_metadata:
        return {
            "response": response,
            "agents_called": agents_called,
            "disease_agent_called": disease_agent_called,
            "weather_agent_called": weather_agent_called,
            "news_agent_called": news_agent_called,
            "override_active": override_active
        }
    
    return response


def save_supervisor_results(results: list, filename: str = None):
    """
    Save supervisor agent results to a JSON file.
    Uses a fixed filename that gets replaced on each save.
    
    Args:
        results: List of result dictionaries with query, response, and metadata
        filename: Optional filename. If None, uses fixed filename "supervisor_results.json"
    """
    if filename is None:
        filename = "supervisor_results.json"  # Fixed filename - replaces on each save
    
    output_data = {
        "timestamp": datetime.now().isoformat(),
        "total_queries": len(results),
        "results": results
    }
    
    with open(filename, 'w', encoding='utf-8') as f:
        json.dump(output_data, f, indent=2, ensure_ascii=False)
    
    print(f"\n💾 Supervisor results saved to: {filename}")
    return filename


# Test the supervisor agent
if __name__ == "__main__":
    print("\n" + "#"*80)
    print("# CENTRAL SUPERVISOR AGENT SYSTEM")
    print("#"*80)
    
    test_queries = [
        # "What's the weather like for pincode 400001?",
        # "Tell me about avian influenza symptoms and prevention",
        "What are the biosecurity measures for pig farms?",
        # "What's the weather in pincode 110001 and what diseases should I be aware of in this weather?",
        # "Tell me about African Swine Fever and how to prevent it"
    ]
    
    all_results = []
    
    for query in test_queries:
        print(f"\n{'='*80}")
        print(f"Query: {query}")
        print('='*80)
        
        # Get response with metadata
        result_metadata = get_supervisor_response(query, return_metadata=True)
        response = result_metadata["response"]
        
        print("\n" + "-"*80)
        print("Final Response from Supervisor:")
        print("-"*80)
        print(response)
        print('='*80 + "\n")
        
        # Prepare result for JSON
        result_entry = {
            "query": query,
            "timestamp": datetime.now().isoformat(),
            "agents_called": result_metadata["agents_called"],
            "disease_agent_called": result_metadata["disease_agent_called"],
            "weather_agent_called": result_metadata["weather_agent_called"],
            "override_active": result_metadata["override_active"],
            "response": response
        }
        
        # Try to parse response as JSON if it's from disease agent
        if result_metadata["override_active"]:
            try:
                result_entry["response_parsed"] = json.loads(response)
            except json.JSONDecodeError:
                result_entry["response_parsed"] = None
                result_entry["response_parse_error"] = "Response is not valid JSON"
        
        all_results.append(result_entry)
    
    # Save all results to JSON file
    save_supervisor_results(all_results)


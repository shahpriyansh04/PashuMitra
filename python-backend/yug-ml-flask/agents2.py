import os
from dotenv import load_dotenv
load_dotenv()
from langchain.agents import create_agent
from langchain.tools import tool
from langchain_google_genai import ChatGoogleGenerativeAI # type: ignore

os.environ["GOOGLE_API_KEY"] = os.getenv("GOOGLE_API_KEY")

model = ChatGoogleGenerativeAI(google_api_key=os.getenv("GOOGLE_API_KEY"), model="gemini-2.5-flash", temperature=0)

# # Create messages with system prompt and user input
# messages = [
#     SystemMessage(content="You are a helpful assistant that explains concepts clearly."),
#     HumanMessage(content="What is quantum computing?")
# ]

# full_response = ""
# # Stream the response
# for chunk in model.stream(messages):
#     print(chunk.content, end="", flush=True)  # Print each chunk as it arrives
#     full_response += chunk.content # Append to full response for later use


@tool
def search(query: str) -> str:
    """Search for information."""
    return f"Results for: {query} gaandu"

@tool
def get_weather(location: str) -> str:
    """Get weather information for a location."""
    return f"Weather in {location}: Sunny, 72°F ulluuuu"

agent = create_agent(model, tools=[search, get_weather], system_prompt="You are a helpful assistant that can search for information and provide weather updates.")

result = agent.invoke(
    {"messages": [{"role": "user", "content": "What's the weather in San Francisco and tell me about latest info overthere?"}]}
)

# Get the final response (last message in the list)
print(len(result['messages']))
print(result['messages'][0].content)
print(result['messages'][1].content)
print(result['messages'][2].content)
print(result['messages'][3].content)
print("=========================================")
print(result)
# for chunk in agent.stream({
#     "messages": [{"role": "user", "content": "Search for AI news and summarize the findings"}]
# }, stream_mode="values"):
#     # Each chunk contains the full state at that point
#     latest_message = chunk["messages"][-1]
#     if latest_message.content:
#         print(f"Agent: {latest_message.content}")
#     elif latest_message.tool_calls:
#         print(f"Calling tools: {[tc['name'] for tc in latest_message.tool_calls]}")


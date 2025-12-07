import os
from dotenv import load_dotenv
load_dotenv()
os.environ["GOOGLE_API_KEY"] = os.getenv("GOOGLE_API_KEY")
from langchain.agents import create_agent
from langchain.tools import tool
from langchain_google_genai import ChatGoogleGenerativeAI 

# model = ChatGoogleGenerativeAI(google_api_key=os.getenv("GOOGLE_API_KEY"), 
#                                model="gemini-2.5-flash",
#                                temperature=0.3)

import os
from langchain.chat_models import init_chat_model

os.environ["OPENAI_API_KEY"] = os.getenv("OPENAI_API_KEY")
os.environ["GOOGLE_API_KEY"] = os.getenv("GOOGLE_API_KEY")

model = init_chat_model("gpt-4.1")
# model = init_chat_model("gemini-2.5-flash")

@tool
def create_calendar_event(
    title: str,
    start_time: str,       # ISO format: "2024-01-15T14:00:00"
    end_time: str,         # ISO format: "2024-01-15T15:00:00"
    attendees: list[str],  # email addresses
    location: str = ""
) -> str:
    """Create a calendar event. Requires exact ISO datetime format."""
    # Stub: In practice, this would call Google Calendar API, Outlook API, etc.
    return f"Event created: {title} from {start_time} to {end_time} with {len(attendees)} attendees"


@tool
def send_email(
    to: list[str],  # email addresses
    subject: str,
    body: str,
    cc: list[str] = []
) -> str:
    """Send an email via email API. Requires properly formatted addresses."""
    # Stub: In practice, this would call SendGrid, Gmail API, etc.
    return f"Email sent to {', '.join(to)} - Subject: {subject}"


@tool
def get_available_time_slots(
    attendees: list[str],
    date: str,  # ISO format: "2024-01-15"
    duration_minutes: int
) -> list[str]:
    """Check calendar availability for given attendees on a specific date."""
    # Stub: In practice, this would query calendar APIs
    return ["09:00", "14:00", "16:00"]

from langchain.agents import create_agent


CALENDAR_AGENT_PROMPT = (
    "You are a calendar scheduling assistant. "
    "Parse natural language scheduling requests (e.g., 'next Tuesday at 2pm') "
    "into proper ISO datetime formats. "
    "Use get_available_time_slots to check availability when needed. "
    "Use create_calendar_event to schedule events. "
    "Always confirm what was scheduled in your final response."
)

# Create the calendar agent(sub-agent1)
calendar_agent = create_agent(
    model,
    tools=[create_calendar_event, get_available_time_slots],
    system_prompt=CALENDAR_AGENT_PROMPT,
)

EMAIL_AGENT_PROMPT = (
    "You are an email assistant. "
    "Compose professional emails based on natural language requests. "
    "Extract recipient information and craft appropriate subject lines and body text. "
    "Use send_email to send the message. "
    "Always confirm what was sent in your final response."
)

email_agent = create_agent(
    model,
    tools=[send_email],
    system_prompt=EMAIL_AGENT_PROMPT,
)

#tryign calendar agent standalone
# query = "Schedule a team meeting next Tuesday at 2pm for 1 hour"

# final_answer = ""

# for step in calendar_agent.stream({"messages": [{"role": "user", "content": query}]}):
#     for update in step.values():
#         for message in update.get("messages", []):
#             message.pretty_print()  

#             # Only capture real natural-language responses
#             if (
#                 message.type == "ai"
#                 and isinstance(message.content, str)
#                 and message.content.strip() != ""
#             ):
#                 final_answer = message.content


# print("\nFinal Response from Calendar Agent:")
# print(final_answer)

#trying email agent standalone
# query = "Send the design team a reminder about reviewing the new mockups"

# for step in email_agent.stream(
#     {"messages": [{"role": "user", "content": query}]}
# ):
#     for update in step.values():
#         for message in update.get("messages", []):
#             message.pretty_print()


@tool
def schedule_event(request: str) -> str:
    """Schedule calendar events using natural language.

    Use this when the user wants to create, modify, or check calendar appointments.
    Handles date/time parsing, availability checking, and event creation.

    Input: Natural language scheduling request (e.g., 'meeting with design team
    next Tuesday at 2pm')
    """
    # result = calendar_agent.invoke({
    #     "messages": [{"role": "user", "content": request}]
    # })
    # return result["messages"][-1].text

    calender_messages = []
    for step in calendar_agent.stream({"messages": [{"role": "user", "content": request}]}):
        for update in step.values():
            for message in update.get("messages", []):
                message.pretty_print()
                if message.type == "ai" and isinstance(message.content, str):
                    calender_messages.append(message.content)

    return calender_messages[-1]


@tool
def manage_email(request: str) -> str:
    """Send emails using natural language.

    Use this when the user wants to send notifications, reminders, or any email
    communication. Handles recipient extraction, subject generation, and email
    composition.

    Input: Natural language email request (e.g., 'send them a reminder about
    the meeting')
    """
    # result = email_agent.invoke({
    #     "messages": [{"role": "user", "content": request}]
    # })
    # return result["messages"][-1].text
    email_msgs = []
    for step in calendar_agent.stream({"messages": [{"role": "user", "content": request}]}):
        for update in step.values():
            for message in update.get("messages", []):
                message.pretty_print()
                if message.type == "ai" and isinstance(message.content, str):
                    email_msgs.append(message.content)

    return email_msgs[-1]

#The tool descriptions help the supervisor decide when to use each tool, so make them clear and specific. We return only the sub-agent’s final response, as the supervisor doesn’t need to see intermediate reasoning or tool calls.

SUPERVISOR_PROMPT = (
    "You are a helpful personal assistant. "
    "You can schedule calendar events and send emails. "
    "Break down user requests into appropriate tool calls and coordinate the results. "
    "When a request involves multiple actions, use multiple tools in sequence."
)

supervisor_agent = create_agent(
    model,
    tools=[schedule_event, manage_email],
    system_prompt=SUPERVISOR_PROMPT,
)

query = (
    "Schedule a meeting with the design team next Tuesday at 2pm for 1 hour, "
    "and send them an email reminder about reviewing the new mockups."
)


final_messages = []
for step in supervisor_agent.stream({"messages": [{"role": "user", "content": query}]}):
    for update in step.values():
        for message in update.get("messages", []):
            message.pretty_print()

            # #final response only from supervisor
            # if (
            #     message.type == "ai"
            #     and isinstance(message.content, str)
            #     and message.content.strip() != ""
            # ):
            #     full_response = message.content
            if message.type == "ai" and isinstance(message.content, str):
                final_messages.append(message.content)

print("\nFinal Response from Supervisor Agent:")
final_answer = final_messages[-1]
print(final_answer)






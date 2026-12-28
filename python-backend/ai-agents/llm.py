"""OpenAI chat model for the current request's key."""
from langchain_openai import ChatOpenAI
from openai import OpenAIError

from config import Config
from provider_keys import ProviderError, get_key


def llm_available() -> bool:
    return bool(get_key("openai"))


def call_llm(run):
    """Run `run(llm)` and turn any OpenAI failure into a ProviderError without the key in it."""
    llm = ChatOpenAI(model=Config.LLM_MODEL, api_key=get_key("openai"), timeout=40, max_retries=1)
    try:
        return run(llm)
    except OpenAIError as error:
        body = getattr(error, "body", None)
        detail = body.get("message") if isinstance(body, dict) else None
        status = getattr(error, "status_code", None)
        if status == 401:
            detail = "the API key was not accepted"
        raise ProviderError(f"OpenAI request failed: {detail or type(error).__name__}") from None

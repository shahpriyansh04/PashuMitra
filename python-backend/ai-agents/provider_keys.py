"""
Per-request provider keys ("bring your own key").

Keys arrive in request headers and live only in this request's context
variable. They are never written to os.environ, stored or logged.
Order: user's header key -> server env key -> none (demo mode).
"""
import os
from contextvars import ContextVar

PROVIDERS = {
    "openai": ("x-openai-key", "OPENAI_API_KEY"),
    "openweather": ("x-openweather-key", "OPENWEATHER_API_KEY"),
}
KEY_HEADERS = [header for header, _ in PROVIDERS.values()]

_request_keys: ContextVar[dict] = ContextVar("request_keys", default={})


def get_key(provider: str) -> str:
    return _request_keys.get().get(provider) or os.getenv(PROVIDERS[provider][1], "")


def server_key_status() -> dict:
    return {name: bool(os.getenv(env)) for name, (_, env) in PROVIDERS.items()}


class ProviderError(Exception):
    """A provider rejected the request. Shown to the user, never replaced by demo output."""


class ProviderKeysMiddleware:
    """Plain ASGI middleware, so the context reaches the endpoint and its worker thread."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)
        headers = {name.decode().lower(): value.decode("latin-1").strip() for name, value in scope["headers"]}
        keys = {name: headers[header] for name, (header, _) in PROVIDERS.items() if headers.get(header)}
        token = _request_keys.set(keys)
        try:
            await self.app(scope, receive, send)
        finally:
            _request_keys.reset(token)

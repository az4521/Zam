# -*- coding: utf-8 -*-
"""Sygnal's Web Push app, sending messages as urgent.

Sygnal's own sends everything with `Urgency: normal` and lets the push service
drop it after 15 minutes. Google holds such a push back while a phone sleeps, so
the Android app does not use the relay unless a test push came as an urgent one
(WebPushTest.java)."""
from typing import Any, Dict, Optional

from sygnal.webpushpushkin import (
    HttpDelayedRequest,
    HttpRequestFactory,
    WebpushPushkin,
)

# As long as homeservers that send Web Push themselves ask for (MSC4174).
DEFAULT_TTL = 2 * 24 * 60 * 60


def urgency_of(n: Any) -> str:
    """Only a push about an event may wake a phone, not one with a new count:
    Google stops waking an app for pushes that show nothing."""
    if n.prio == "low":
        return "low"
    return "high" if n.event_id else "normal"


class _Agent:
    """Sets the header on the one request made with it."""

    def __init__(self, agent: Any, urgency: str) -> None:
        self._agent = agent
        self._urgency = urgency

    def request(self, method: bytes, uri: bytes, headers: Any, bodyProducer: Any) -> Any:
        headers.setRawHeaders(b"Urgency", [self._urgency])
        return self._agent.request(
            method, uri, headers=headers, bodyProducer=bodyProducer
        )


class _Request(HttpDelayedRequest):
    urgency = "normal"
    # Newer pywebpush logs it; Sygnal has it only since element-hq took over.
    headers = None

    def execute(self, http_agent: Any, low_priority: bool, topic: Optional[bytes]) -> Any:
        return super().execute(_Agent(http_agent, self.urgency), low_priority, topic)


class _RequestFactory(HttpRequestFactory):
    def __init__(self, urgency: str) -> None:
        self._urgency = urgency

    def post(self, endpoint: str, data: bytes, headers: Any, timeout: int) -> _Request:
        request = _Request(endpoint, data, headers)
        request.urgency = self._urgency
        return request


class ZamWebpushPushkin(WebpushPushkin):
    def __init__(self, name: str, sygnal: Any, config: Dict[str, Any]) -> None:
        super().__init__(name, sygnal, config)
        self.ttl = self.get_config("ttl", int, DEFAULT_TTL)

    async def _dispatch_notification_unlimited(self, n: Any, device: Any, context: Any) -> Any:
        # The parent takes the factory from `self`, and several notifications
        # are sent at a time: each gets a view of this pushkin with its own.
        view = _View(self, _RequestFactory(urgency_of(n)))
        return await WebpushPushkin._dispatch_notification_unlimited(
            view, n, device, context  # type: ignore[arg-type]
        )


class _View:
    def __init__(self, pushkin: ZamWebpushPushkin, factory: _RequestFactory) -> None:
        self._pushkin = pushkin
        self.http_request_factory = factory

    def __getattr__(self, name: str) -> Any:
        return getattr(self._pushkin, name)

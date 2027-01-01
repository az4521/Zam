# -*- coding: utf-8 -*-
"""Sygnal's Web Push app, sending messages as urgent.

Sygnal's own sends everything with `Urgency: normal` and lets the push service
drop it after 15 minutes. Google holds such a push back while a phone sleeps, so
the Android app does not use the relay unless a test push came as an urgent one
(WebPushTest.java).

With `other_endpoints`, push servers that are not in `allowed_endpoints` are
allowed too, as anyone can run one. Anyone can also name one here, so those are
reached only over https at public addresses, and can't hold up other pushes."""
import ipaddress
import logging
from typing import Any, Dict, List, Optional
from urllib.parse import urlsplit

from sygnal.exceptions import NotificationDispatchException, PushkinSetupException
from sygnal.helper.context_factory import ClientTLSOptionsFactory
from sygnal.helper.proxy.proxyagent_twisted import ProxyAgent
from sygnal.webpushpushkin import (
    HttpDelayedRequest,
    HttpRequestFactory,
    WebpushPushkin,
)
from twisted.internet.defer import Deferred, DeferredSemaphore
from twisted.internet.interfaces import (
    IHostnameResolver,
    IReactorPluggableNameResolver,
    IResolutionReceiver,
)
from twisted.internet.protocol import Protocol
from twisted.python.failure import Failure
from twisted.web.client import HTTPConnectionPool, ResponseDone
from zope.interface import implementer

logger = logging.getLogger(__name__)

# As long as homeservers that send Web Push themselves ask for (MSC4174).
DEFAULT_TTL = 2 * 24 * 60 * 60

# For servers not in allowed_endpoints. They have their own turns, so that slow
# ones only delay each other.
OTHERS_AT_ONCE = 10
OTHERS_WAITING = 50
TIMEOUT_SECONDS = 10
MAX_ANSWER_BYTES = 2048

# Addresses that stand for an IPv4 one, which may be private.
_TRANSLATED = [
    ipaddress.ip_network(net) for net in ("64:ff9b::/96", "2002::/16", "2001::/32")
]


def is_public(address: str) -> bool:
    try:
        ip = ipaddress.ip_address(address.split("%")[0])
    except ValueError:
        return False
    mapped = getattr(ip, "ipv4_mapped", None)
    if mapped is not None:
        ip = mapped
    if any(ip.version == net.version and ip in net for net in _TRANSLATED):
        return False
    return ip.is_global and not ip.is_multicast


@implementer(IResolutionReceiver)
class _PublicOnly:
    def __init__(self, receiver: Any) -> None:
        self._receiver = receiver

    def resolutionBegan(self, resolution: Any) -> None:
        self._receiver.resolutionBegan(resolution)

    def addressResolved(self, address: Any) -> None:
        if is_public(address.host):
            self._receiver.addressResolved(address)

    def resolutionComplete(self) -> None:
        self._receiver.resolutionComplete()


@implementer(IHostnameResolver)
class _PublicResolver:
    def __init__(self, resolver: Any) -> None:
        self._resolver = resolver

    def resolveHostName(self, resolutionReceiver: Any, *args: Any, **kwargs: Any) -> Any:
        return self._resolver.resolveHostName(
            _PublicOnly(resolutionReceiver), *args, **kwargs
        )


@implementer(IReactorPluggableNameResolver)
class PublicReactor:
    """A reactor whose connections by host name reach public addresses only. The
    addresses it checks are the very ones connected to, so a name can't have
    another one by then. IP addresses in a URL take the same way."""

    def __init__(self, reactor: Any) -> None:
        self._reactor = reactor
        self.nameResolver = _PublicResolver(reactor.nameResolver)

    def __getattr__(self, name: str) -> Any:
        return getattr(self._reactor, name)


class _Answer:
    """A response that has been read already."""

    def __init__(self, response: Any, body: bytes) -> None:
        self.code = response.code
        self.phrase = response.phrase
        self.headers = response.headers
        # Sygnal decodes it for its log.
        self._body = body.decode("utf-8", "replace").encode()

    def deliverBody(self, protocol: Any) -> None:
        protocol.dataReceived(self._body)
        protocol.connectionLost(Failure(ResponseDone()))


class _ReadSome(Protocol):
    def __init__(self) -> None:
        self._body = b""
        self.done: "Deferred[bytes]" = Deferred(lambda _: self._finish())

    def dataReceived(self, data: bytes) -> None:
        self._body += data[: MAX_ANSWER_BYTES - len(self._body)]
        if len(self._body) >= MAX_ANSWER_BYTES:
            self._finish()

    def connectionLost(self, reason: Any = None) -> None:
        self._finish()

    def _finish(self) -> None:
        if self.done.called:
            return
        self.done.callback(self._body)
        for close in ("abortConnection", "loseConnection"):
            if hasattr(self.transport, close):
                getattr(self.transport, close)()
                return


class CautiousAgent:
    """For servers strangers name: https, and neither long waits nor long answers."""

    def __init__(self, agent: Any, reactor: Any) -> None:
        self._agent = agent
        self._reactor = reactor

    def request(self, method: bytes, uri: bytes, headers: Any, bodyProducer: Any) -> Any:
        return Deferred.fromCoroutine(self._request(method, uri, headers, bodyProducer))

    async def _request(
        self, method: bytes, uri: bytes, headers: Any, bodyProducer: Any
    ) -> _Answer:
        if not uri.lower().startswith(b"https://"):
            raise NotificationDispatchException("push server is not https")
        try:
            waiting = self._agent.request(
                method, uri, headers=headers, bodyProducer=bodyProducer
            )
            response = await waiting.addTimeout(TIMEOUT_SECONDS, self._reactor)
        except Exception as e:
            raise NotificationDispatchException(
                f"push server could not be reached: {type(e).__name__}"
            ) from e
        reader = _ReadSome()
        response.deliverBody(reader)
        # At the time-out, what has come is taken.
        body = await reader.done.addTimeout(TIMEOUT_SECONDS, self._reactor)
        return _Answer(response, body)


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
    UNDERSTOOD_CONFIG_FIELDS = WebpushPushkin.UNDERSTOOD_CONFIG_FIELDS | {
        "other_endpoints"
    }

    def __init__(self, name: str, sygnal: Any, config: Dict[str, Any]) -> None:
        super().__init__(name, sygnal, config)
        self.ttl = self.get_config("ttl", int, DEFAULT_TTL)
        self._others: Optional[Dict[str, Any]] = None
        if self.get_config("other_endpoints", bool, False):
            if sygnal.config.get("proxy"):
                # It would look the names up, where they can't be checked.
                raise PushkinSetupException("'other_endpoints' can't go with a proxy")
            reactor = PublicReactor(sygnal.reactor)
            self._others = {
                "allowed_endpoints": None,
                "connection_semaphore": DeferredSemaphore(OTHERS_AT_ONCE),
                "http_agent": CautiousAgent(
                    ProxyAgent(
                        reactor=reactor,  # type: ignore[arg-type]
                        pool=HTTPConnectionPool(sygnal.reactor, persistent=False),
                        contextFactory=ClientTLSOptionsFactory(),
                        connectTimeout=TIMEOUT_SECONDS,
                    ),
                    sygnal.reactor,
                ),
            }

    def _is_other(self, device: Any) -> bool:
        """Whether the push goes to a server not in allowed_endpoints."""
        if self._others is None or not self.allowed_endpoints:
            return self._others is not None
        data = device.data if isinstance(device.data, dict) else {}
        endpoint = data.get("endpoint")
        if not isinstance(endpoint, str):
            return False
        try:
            host = urlsplit(endpoint).netloc
        except ValueError:
            return True
        return not any(known.fullmatch(host) for known in self.allowed_endpoints)

    async def _dispatch_notification_unlimited(
        self, n: Any, device: Any, context: Any
    ) -> List[str]:
        # The parent takes the factory from `self`, and several notifications
        # are sent at a time: each gets a view of this pushkin with its own.
        mine: Dict[str, Any] = {"http_request_factory": _RequestFactory(urgency_of(n))}
        if self._is_other(device):
            assert self._others is not None
            if len(self._others["connection_semaphore"].waiting) >= OTHERS_WAITING:
                raise NotificationDispatchException("too many pushes to other servers")
            mine.update(self._others)
        view = _View(self, mine)
        return await WebpushPushkin._dispatch_notification_unlimited(
            view, n, device, context  # type: ignore[arg-type]
        )


class _View:
    def __init__(self, pushkin: ZamWebpushPushkin, mine: Dict[str, Any]) -> None:
        self._pushkin = pushkin
        self.__dict__.update(mine)

    def __getattr__(self, name: str) -> Any:
        return getattr(self._pushkin, name)

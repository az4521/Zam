# -*- coding: utf-8 -*-
"""Sygnal pushkin for the Windows desktop app: Windows Push Notification
Services (WNS), as raw notifications that start Zam while it is quit
(electron/windowsPush.cjs)."""
import json
import logging
import time
from io import BytesIO
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import quote, urlencode, urlsplit

logger = logging.getLogger(__name__)

try:
    from sygnal.exceptions import NotificationDispatchException
    from sygnal.notifications import ConcurrencyLimitedPushkin as _BasePushkin

    _SYGNAL_AVAILABLE = True
except ImportError:

    class _BasePushkin:  # type: ignore
        def __init__(self, name: str, sygnal: Any, config: Dict[str, Any]) -> None:
            self.name = name
            self.sygnal = sygnal

    class NotificationDispatchException(Exception):  # type: ignore
        pass

    _SYGNAL_AVAILABLE = False

SCOPE = "https://wns.windows.com/.default"
CHANNEL_SUFFIX = ".notify.windows.com"
# WNS refuses a raw notification over 5000 bytes.
MAX_PAYLOAD_BYTES = 5000
# Get a new token this long before the old one ends.
TOKEN_MARGIN_SECONDS = 300


def validate_channel_url(url: Any) -> str:
    """The pushkey is a URL anyone can register, and our bearer token goes to
    it, so only Microsoft's own push hosts are accepted."""
    if not isinstance(url, str):
        raise ValueError("channel is not a string")
    parts = urlsplit(url)
    if parts.scheme != "https":
        raise ValueError("channel is not https")
    if parts.username is not None or parts.password is not None:
        raise ValueError("channel carries credentials")
    if parts.port not in (None, 443):
        raise ValueError("channel names a port")
    if not (parts.hostname or "").endswith(CHANNEL_SUFFIX):
        raise ValueError("channel is not a WNS host")
    if any(ord(c) <= 32 or ord(c) > 126 for c in url) or "\\" in url:
        raise ValueError("channel has illegal characters")
    return url


def build_payload(n: Any, device: Any) -> bytes:
    """What the service worker reads (unwrapPushPayload in static/sw.js). Never
    any content, whatever format the pusher asked for."""
    body: Dict[str, Any] = {}
    for key in ("event_id", "room_id"):
        value = getattr(n, key, None)
        if value:
            body[key] = value
    counts = getattr(n, "counts", None)
    unread = getattr(counts, "unread", None)
    missed = getattr(counts, "missed_calls", None)
    if unread is not None or missed is not None:
        body["counts"] = {
            k: v
            for k, v in (("unread", unread), ("missed_calls", missed))
            if v is not None
        }
    default = (getattr(device, "data", None) or {}).get("default_payload")
    if isinstance(default, dict):
        for key in ("zam_tag", "zam_account"):
            if isinstance(default.get(key), str):
                body[key] = default[key]
    payload = json.dumps({"notification": body}, separators=(",", ":")).encode("utf-8")
    if len(payload) > MAX_PAYLOAD_BYTES:
        raise ValueError("payload is too large for WNS")
    return payload


def push_headers(token: str, has_event: bool) -> Dict[str, str]:
    return {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/octet-stream",
        "X-WNS-Type": "wns/raw",
        # Kept for a PC that is asleep; an unread count is not worth keeping.
        "X-WNS-Cache-Policy": "cache" if has_event else "no-cache",
    }


class ZamWnsPushkin(_BasePushkin):
    def __init__(self, name: str, sygnal: Any, config: Dict[str, Any]) -> None:
        super().__init__(name, sygnal, config)
        self.tenant_id = str(config.get("tenant_id") or "")
        self.client_id = str(config.get("client_id") or "")
        secret = config.get("client_secret")
        secret_file = config.get("client_secret_file")
        if not secret and secret_file:
            with open(secret_file, encoding="utf-8") as f:
                secret = f.read().strip()
        self.client_secret = str(secret or "")
        if not (self.tenant_id and self.client_id and self.client_secret):
            raise ValueError(
                f"{name}: tenant_id, client_id and client_secret(_file) are required"
            )
        self.timeout_seconds = float(config.get("timeout_seconds", 10.0))
        self._token: Optional[str] = None
        self._token_until = 0.0
        self.http_agent: Any = None
        if _SYGNAL_AVAILABLE and getattr(sygnal, "reactor", None) is not None:
            from sygnal.helper.context_factory import ClientTLSOptionsFactory
            from sygnal.helper.proxy.proxyagent_twisted import ProxyAgent
            from twisted.web.client import HTTPConnectionPool

            self.http_agent = ProxyAgent(
                reactor=sygnal.reactor,
                pool=HTTPConnectionPool(reactor=sygnal.reactor),
                contextFactory=ClientTLSOptionsFactory(),
                proxy_url_str=sygnal.config.get("proxy"),
            )

    async def _post(
        self, url: str, headers: Dict[str, str], body: bytes
    ) -> Tuple[int, Dict[str, str], bytes]:
        from twisted.web.client import FileBodyProducer, readBody
        from twisted.web.http_headers import Headers

        d = self.http_agent.request(
            b"POST",
            url.encode("ascii"),
            headers=Headers({k: [v] for k, v in headers.items()}),
            bodyProducer=FileBodyProducer(BytesIO(body)),
        )
        d.addTimeout(self.timeout_seconds, self.sygnal.reactor)
        response = await d
        reply = {
            k.decode("latin-1").lower(): v[0].decode("latin-1")
            for k, v in response.headers.getAllRawHeaders()
        }
        reading = readBody(response)
        reading.addTimeout(self.timeout_seconds, self.sygnal.reactor)
        return response.code, reply, await reading

    async def _get_token(self) -> str:
        if self._token and time.time() < self._token_until:
            return self._token
        code, _, body = await self._post(
            "https://login.microsoftonline.com/"
            f"{quote(self.tenant_id, safe='')}/oauth2/v2.0/token",
            {"Content-Type": "application/x-www-form-urlencoded"},
            urlencode(
                {
                    "grant_type": "client_credentials",
                    "client_id": self.client_id,
                    "client_secret": self.client_secret,
                    "scope": SCOPE,
                }
            ).encode("ascii"),
        )
        try:
            reply = json.loads(body)
        except ValueError:
            reply = {}
        token = reply.get("access_token")
        if code != 200 or not token:
            # An expired secret ends up here: AADSTS7000222.
            raise NotificationDispatchException(
                f"Entra refused a token (HTTP {code}): "
                f"{str(reply.get('error_description', ''))[:200]}"
            )
        self._token = token
        self._token_until = (
            time.time() + int(reply.get("expires_in", 3600)) - TOKEN_MARGIN_SECONDS
        )
        return token

    async def _dispatch_notification_unlimited(
        self, n: Any, device: Any, context: Any
    ) -> List[str]:
        try:
            url = validate_channel_url(device.pushkey)
        except ValueError as err:
            logger.warning("Rejecting a pusher: %s", err)
            return [device.pushkey]
        try:
            payload = build_payload(n, device)
        except ValueError as err:
            logger.warning("Dropping a push: %s", err)
            return []

        has_event = bool(getattr(n, "event_id", None))
        try:
            code, headers, _ = await self._post(
                url, push_headers(await self._get_token(), has_event), payload
            )
            if code == 401:
                self._token = None
                code, headers, _ = await self._post(
                    url, push_headers(await self._get_token(), has_event), payload
                )
        except NotificationDispatchException:
            raise
        except Exception as err:
            raise NotificationDispatchException(f"WNS request failed: {err!r}") from err

        if code in (404, 410):
            # The channel expired or Zam switched this off: drop the pusher.
            return [device.pushkey]
        if code != 200:
            raise NotificationDispatchException(
                f"WNS answered HTTP {code}: "
                f"{headers.get('x-wns-error-description', '')[:200]}"
            )
        logger.info("WNS push: %s", headers.get("x-wns-status", "?"))
        return []

    if not _SYGNAL_AVAILABLE:

        async def dispatch_notification(
            self, n: Any, device: Any, context: Any
        ) -> List[str]:
            return await self._dispatch_notification_unlimited(n, device, context)

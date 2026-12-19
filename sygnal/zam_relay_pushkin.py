# -*- coding: utf-8 -*-
import hashlib
import ipaddress
import json
import logging
import socket
from typing import Any, Dict, Optional, Sequence, Tuple
from urllib.parse import urlencode, urlsplit

logger = logging.getLogger(__name__)

DEFAULT_ALLOWED_HOSTS: Sequence[str] = (
    "bark.crafty.moe",
    "api.day.app",
    "ntfy.sh",
)

# Try importing Sygnal base classes; fall back to stub if Sygnal is not installed.
try:
    from sygnal.exceptions import NotificationDispatchException
    try:
        from sygnal.notifications import ConcurrencyLimitedPushkin as _BasePushkin
    except ImportError:
        from sygnal.notifications import Pushkin as _BasePushkin
    _SYGNAL_AVAILABLE = True
except ImportError:
    class _BasePushkin:  # type: ignore
        def __init__(self, name: str, sygnal: Any, config: Dict[str, Any]) -> None:
            self.name = name
            self.sygnal = sygnal
            self.config = config

    class NotificationDispatchException(Exception):  # type: ignore
        pass
    _SYGNAL_AVAILABLE = False


def validate_relay_url(
    url: str,
    allow_arbitrary_hosts: bool = False,
    allowed_hosts: Sequence[str] = DEFAULT_ALLOWED_HOSTS,
    resolve_dns: bool = False,
) -> str:
    """Validate a relay webhook URL against SSRF vulnerabilities.

    - Must use HTTPS scheme.
    - Must have a non-empty hostname.
    - Must not contain username or password.
    - Must have at least one path segment beyond `/`.
    - Rejects IP literals that are private, loopback, link-local, multicast,
      reserved, or unspecified.
    - Rejects localhost / .localhost / .local / .internal domains.
    - Enforces allowed_hosts unless allow_arbitrary_hosts is True.
    - Optionally performs DNS resolution check (resolve_dns=True) to prevent DNS rebinding.
    """
    if not isinstance(url, str) or not url.strip():
        raise ValueError("URL must be a non-empty string")

    parsed = urlsplit(url)

    if parsed.scheme.lower() != "https":
        raise ValueError(f"Invalid scheme '{parsed.scheme}': only https:// is allowed")

    if parsed.username is not None or parsed.password is not None:
        raise ValueError("URL must not contain authentication credentials")

    hostname = parsed.hostname
    if not hostname:
        raise ValueError("URL must specify a hostname")

    # Check path has at least one segment beyond '/'
    path = parsed.path or ""
    # Strip leading/trailing slashes and split
    path_segments = [s for s in path.split("/") if s]
    if not path_segments:
        raise ValueError("URL path must contain at least one segment beyond root")

    # Check if hostname is an IP literal
    lower_host = hostname.lower()
    
    # Check forbidden suffixes
    forbidden_suffixes = (".localhost", ".local", ".internal")
    if lower_host == "localhost" or any(lower_host.endswith(suf) for suf in forbidden_suffixes):
        raise ValueError(f"Hostname '{hostname}' is restricted (local/internal)")

    try:
        ip_obj = ipaddress.ip_address(lower_host)
        # It's an IP address literal
        if (
            ip_obj.is_private
            or ip_obj.is_loopback
            or ip_obj.is_link_local
            or ip_obj.is_multicast
            or ip_obj.is_reserved
            or ip_obj.is_unspecified
        ):
            raise ValueError(f"IP address '{hostname}' is restricted (private/loopback/reserved)")
    except ValueError as e:
        if "is restricted" in str(e):
            raise
        # Not an IP address literal; it's a domain name.
        pass

    # Check allowed hosts if not arbitrary
    if not allow_arbitrary_hosts:
        normalized_allowed = {h.lower() for h in allowed_hosts}
        if lower_host not in normalized_allowed:
            raise ValueError(f"Hostname '{hostname}' is not in allowed_hosts and allow_arbitrary_hosts is False")

    # Optional DNS rebinding check
    if resolve_dns:
        port = parsed.port or 443
        try:
            addr_info = socket.getaddrinfo(lower_host, port, type=socket.SOCK_STREAM)
        except socket.gaierror as err:
            raise ValueError(f"Failed to resolve hostname '{hostname}': {err}")

        for family, socktype, proto, canonname, sockaddr in addr_info:
            resolved_ip = sockaddr[0]
            try:
                ip_obj = ipaddress.ip_address(resolved_ip)
                if (
                    ip_obj.is_private
                    or ip_obj.is_loopback
                    or ip_obj.is_link_local
                    or ip_obj.is_multicast
                    or ip_obj.is_reserved
                    or ip_obj.is_unspecified
                ):
                    raise ValueError(f"Hostname '{hostname}' resolved to restricted IP address '{resolved_ip}'")
            except ValueError as ex:
                if "resolved to restricted" in str(ex):
                    raise
                pass

    return url


def build_deep_link(
    room_id: Optional[str] = None,
    event_id: Optional[str] = None,
    push_tag: Optional[str] = None,
    is_call: bool = False,
) -> str:
    """Build a deep link URL for the Zam client."""
    params: Dict[str, str] = {}
    if room_id:
        params["room"] = room_id
    if event_id:
        params["event"] = event_id
    if push_tag:
        params["tag"] = push_tag
    if is_call:
        params["call"] = "1"

    base = "moe.crafty.matrix://open"
    if params:
        return f"{base}?{urlencode(params)}"
    return base


def summarize_notification(notif: dict, device: dict) -> dict:
    """Summarize a Matrix notification payload into a clean notification record."""
    notif = notif or {}
    device = device or {}

    event_id = notif.get("event_id")
    room_id = notif.get("room_id")
    counts = notif.get("counts")
    if isinstance(counts, dict):
        unread = counts.get("unread")
    elif counts is not None:
        unread = getattr(counts, "unread", None)
    else:
        unread = None
    
    raw_tweaks = device.get("tweaks")
    if isinstance(raw_tweaks, dict):
        sound = raw_tweaks.get("sound")
    elif raw_tweaks is not None:
        sound = getattr(raw_tweaks, "sound", None)
    else:
        sound = None
    device_data = device.get("data") or {}
    default_payload = device_data.get("default_payload") or {}
    push_tag = default_payload.get("zam_tag")
    # The account's "hide message text" setting. Only matters when the pusher
    # sends content (no event_id_only): the banner keeps sender and room.
    hide_body = device_data.get("zam_hide_body") is True

    # Detect call
    notif_type = notif.get("type")
    call_types = {
        "org.matrix.msc4075.rtc.notification",
        "org.matrix.msc4075.call.notify",
        "m.call.notify",
        "m.call.invite",
    }
    is_call = (sound == "ring") or (notif_type in call_types)

    # Check for badge / unread clear (no event_id and unread == 0)
    if not event_id and unread == 0:
        return {
            "kind": "clear",
            "room_id": room_id,
            "unread": 0,
            "is_call": False,
            "push_tag": push_tag,
            "deep_link": build_deep_link(room_id=room_id, is_call=False),
        }

    room_name = notif.get("room_name")
    sender = notif.get("sender")
    sender_display_name = notif.get("sender_display_name")
    sender_name = sender_display_name or sender
    content = notif.get("content") or {}

    # Check if event_id_only mode (minimal fields present)
    has_full_fields = any([room_name, sender, notif_type, content])
    if not event_id and not is_call and not has_full_fields:
        return {
            "kind": "badge",
            "room_id": room_id,
            "unread": unread,
            "is_call": False,
            "push_tag": push_tag,
            "deep_link": build_deep_link(room_id=room_id, is_call=False),
        }
    if event_id and not has_full_fields:
        title = "Zam"
        body = "Incoming call" if is_call else "New message"
    elif is_call:
        title = sender_display_name or room_name or "Zam"
        body = "Incoming call"
    elif notif_type == "m.room.member" and content.get("membership") == "invite":
        title = room_name or "Zam"
        inviter = sender_name or "Someone"
        body = f"{inviter} invited you"
    elif notif_type == "m.room.encrypted":
        title = room_name or sender_name or "Zam"
        if room_name and sender_name and room_name != sender_name:
            body = f"{sender_name}: Encrypted message"
        else:
            body = "Encrypted message"
    else:
        # Message or fallback
        msg_body = content.get("body")
        if not isinstance(msg_body, str):
            msg_body = "New message"
        else:
            if len(msg_body) > 500:
                msg_body = msg_body[:497] + "..."

        if hide_body:
            msg_body = "New message"

        title = room_name or sender_name or "Zam"
        if room_name and sender_name and room_name != sender_name:
            body = f"{sender_name}: {msg_body}"
        else:
            body = msg_body

    deep_link = build_deep_link(
        room_id=room_id,
        event_id=event_id,
        push_tag=push_tag,
        is_call=is_call,
    )

    return {
        "kind": "alert",
        "title": title,
        "body": body,
        "room_id": room_id,
        "event_id": event_id,
        "unread": unread,
        "is_call": is_call,
        "push_tag": push_tag,
        "deep_link": deep_link,
    }


def build_bark_request(target_url: str, summary: dict) -> Optional[Tuple[str, Dict[str, str], Dict[str, Any]]]:
    """Build Bark webhook request (URL, headers, json body)."""
    if not summary:
        return None

    if summary["kind"] == "badge":
        return None

    if summary["kind"] == "clear":
        room_id = summary.get("room_id")
        if room_id:
            headers = {
                "Content-Type": "application/json; charset=utf-8",
                "User-Agent": "Zam-Sygnal-Relay/1.0",
            }
            payload = {
                "badge": 0,
                "group": room_id,
                "id": room_id,
                "delete": "1",
            }
            return (target_url, headers, payload)
        return None

    # Alert kind
    headers = {
        "Content-Type": "application/json; charset=utf-8",
        "User-Agent": "Zam-Sygnal-Relay/1.0",
    }
    payload = {
        "title": summary["title"],
        "body": summary["body"],
        "url": summary["deep_link"],
        "group": summary["room_id"] or "zam",
    }

    room_id = summary.get("room_id")
    if room_id:
        payload["id"] = room_id

    unread = summary.get("unread")
    if isinstance(unread, int):
        payload["badge"] = unread

    if summary.get("is_call"):
        payload["call"] = "1"
        payload["level"] = "timeSensitive"

    return (target_url, headers, payload)


def ntfy_sequence_id(room_id: Optional[str], push_tag: Optional[str]) -> Optional[str]:
    """ntfy sequence id for a room: one notification per room and account.

    ntfy (server 2.16+) replaces the notification that shares a sequence id and
    can clear it later. Room ids hold characters a URL path segment can't take
    as is, so the id is a hash; the push tag keeps two accounts that share a
    topic apart.
    """
    if not room_id:
        return None
    digest = hashlib.sha256(f"{push_tag or ''}|{room_id}".encode("utf-8")).hexdigest()
    return f"zam-{digest[:40]}"


def build_ntfy_request(target_url: str, summary: dict, device_data: dict) -> Optional[Tuple[str, Dict[str, str], bytes, str]]:
    """Build ntfy webhook request (URL, headers, encoded bytes body, HTTP method)."""
    if not summary:
        return None

    if summary["kind"] == "badge":
        return None

    device_data = device_data or {}
    ntfy_token = device_data.get("ntfy_token")

    if ntfy_token:
        if not isinstance(ntfy_token, str) or "\r" in ntfy_token or "\n" in ntfy_token:
            raise ValueError("ntfy_token contains illegal newline characters (CRLF)")

    seq = ntfy_sequence_id(summary.get("room_id"), summary.get("push_tag"))

    if summary["kind"] == "clear":
        # The room was read elsewhere: dismiss its notification
        # (PUT /<topic>/<sequence_id>/clear). Servers before 2.16 answer 404,
        # which the caller ignores for clears.
        if not seq:
            return None
        clear_headers = {"User-Agent": "Zam-Sygnal-Relay/1.0"}
        if ntfy_token:
            clear_headers["Authorization"] = f"Bearer {ntfy_token}"
        return (f"{target_url.rstrip('/')}/{seq}/clear", clear_headers, b"", "PUT")

    is_call = summary.get("is_call", False)
    priority = "urgent" if is_call else "default"
    tags = "telephone_receiver" if is_call else "speech_balloon"

    headers = {
        "Title": summary["title"],
        "Click": summary["deep_link"],
        "Priority": priority,
        "Tags": tags,
        "User-Agent": "Zam-Sygnal-Relay/1.0",
    }

    if seq:
        headers["X-Sequence-ID"] = seq

    if ntfy_token:
        headers["Authorization"] = f"Bearer {ntfy_token}"

    # Strip any \r or \n from all header values to prevent header injection
    cleaned_headers: Dict[str, str] = {}
    for k, v in headers.items():
        if isinstance(v, str):
            cleaned_val = v.replace("\r", "").replace("\n", " ")
        else:
            cleaned_val = str(v)
        cleaned_headers[k] = cleaned_val

    body_bytes = summary["body"].encode("utf-8")
    return (target_url, cleaned_headers, body_bytes, "POST")


class ZamRelayPushkin(_BasePushkin):
    """Sygnal pushkin delivering notifications via Bark or ntfy webhooks."""

    def __init__(self, name: str, sygnal: Any, config: Dict[str, Any]) -> None:
        config = config or {}
        super().__init__(name, sygnal, config)
        self.relay_type = str(config.get("relay_type", "bark")).lower()
        self.allow_arbitrary_hosts = bool(config.get("allow_arbitrary_hosts", False))

        raw_allowed = config.get("allowed_hosts", DEFAULT_ALLOWED_HOSTS)
        self.allowed_hosts = [str(h) for h in raw_allowed]

        try:
            self.timeout_seconds = float(config.get("timeout_seconds", 10.0))
        except (TypeError, ValueError):
            self.timeout_seconds = 10.0

        self.http_pool: Any = None
        self.http_agent: Any = None
        if _SYGNAL_AVAILABLE and getattr(sygnal, "reactor", None) is not None:
            from sygnal.helper.context_factory import ClientTLSOptionsFactory
            from sygnal.helper.proxy.proxyagent_twisted import ProxyAgent
            from twisted.web.client import HTTPConnectionPool

            self.http_pool = HTTPConnectionPool(reactor=sygnal.reactor)
            proxy_url = (
                sygnal.config.get("proxy")
                if isinstance(getattr(sygnal, "config", None), dict)
                else None
            )
            self.http_agent = ProxyAgent(
                reactor=sygnal.reactor,
                pool=self.http_pool,
                contextFactory=ClientTLSOptionsFactory(),
                proxy_url_str=proxy_url,
            )

    async def _dispatch_impl(self, n: Any, device: Any, context: Any) -> list:
        """Dispatch notification to configured relay service (Bark or ntfy)."""
        pushkey = getattr(device, "pushkey", None)
        if not pushkey:
            raise NotificationDispatchException("Device has no pushkey (relay URL)")

        # Validate relay URL against SSRF
        try:
            validated_url = validate_relay_url(
                url=pushkey,
                allow_arbitrary_hosts=self.allow_arbitrary_hosts,
                allowed_hosts=self.allowed_hosts,
                resolve_dns=True,
            )
        except ValueError as err:
            raise NotificationDispatchException(f"Invalid relay URL: {err}")

        # Determine relay mode
        device_data = getattr(device, "data", {}) or {}
        mode = str(device_data.get("zam_relay_mode", self.relay_type)).lower()

        # Summarize notification
        if callable(getattr(n, "as_dict", None)):
            n_data = n.as_dict()
        elif isinstance(n, dict):
            n_data = n
        else:
            n_data = {
                "event_id": getattr(n, "event_id", None),
                "room_id": getattr(n, "room_id", None),
                "counts": getattr(n, "counts", None),
                "type": getattr(n, "type", None),
                "content": getattr(n, "content", None),
                "sender": getattr(n, "sender", None),
                "sender_display_name": getattr(n, "sender_display_name", None),
                "room_name": getattr(n, "room_name", None),
            }

        raw_tweaks = getattr(device, "tweaks", None)
        if isinstance(raw_tweaks, dict):
            tweaks_dict = raw_tweaks
        elif raw_tweaks is not None:
            tweaks_dict = {"sound": getattr(raw_tweaks, "sound", None)}
        else:
            tweaks_dict = {}

        device_dict = {
            "tweaks": tweaks_dict,
            "data": device_data,
        }

        summary = summarize_notification(n_data, device_dict)

        # Build request according to mode
        if mode == "bark":
            req_info = build_bark_request(validated_url, summary)
            if not req_info:
                return []  # Nothing to send (e.g. clear without room_id)
            url, headers, json_body = req_info
            body_data = json.dumps(json_body).encode("utf-8")
            method = "POST"
        elif mode == "ntfy":
            req_info = build_ntfy_request(validated_url, summary, device_data)
            if not req_info:
                return []  # Nothing to send (e.g. clear on ntfy)
            url, headers, body_data, method = req_info
        else:
            raise NotificationDispatchException(f"Unknown relay mode '{mode}'")

        # Send HTTP request asynchronously via Twisted's ProxyAgent on sygnal.reactor
        if _SYGNAL_AVAILABLE and self.http_agent is not None:
            try:
                from io import BytesIO
                from twisted.web.client import FileBodyProducer, readBody
                from twisted.web.http_headers import Headers

                twisted_headers = Headers(
                    {k.encode("utf-8"): [v.encode("utf-8")] for k, v in headers.items()}
                )
                d = self.http_agent.request(
                    method.encode("ascii"),
                    url.encode("utf-8"),
                    headers=twisted_headers,
                    bodyProducer=FileBodyProducer(BytesIO(body_data)),
                )
                if hasattr(d, "addTimeout"):
                    d.addTimeout(self.timeout_seconds, self.sygnal.reactor)
                response = await d
                resp_body = await readBody(response)
                if summary["kind"] == "clear" and mode == "ntfy" and response.code == 404:
                    # Nothing to clear, or a server without sequence ids.
                    return []
                if response.code >= 400:
                    snippet = resp_body.decode("utf-8", errors="replace")[:200]
                    raise IOError(f"Relay returned HTTP status {response.code}: {snippet}")

                logger.info(
                    "Dispatched %s relay notification (kind=%s) to %s (HTTP %d)",
                    mode,
                    summary["kind"],
                    urlsplit(url).hostname,
                    response.code,
                )
            except Exception as ex:
                logger.error("Failed to dispatch relay notification: %s", ex)
                raise NotificationDispatchException(f"Failed to dispatch relay notification: {ex}")
        else:
            # Standalone environment without Sygnal/Twisted reactor
            logger.info("Mock dispatch to %s with headers %s", url, headers)

        return []

    async def _dispatch_notification_unlimited(self, n: Any, device: Any, context: Any) -> list:
        return await self._dispatch_impl(n, device, context)

    if not hasattr(_BasePushkin, "_dispatch_notification_unlimited"):
        async def dispatch_notification(self, n: Any, device: Any, context: Any) -> list:
            return await self._dispatch_impl(n, device, context)

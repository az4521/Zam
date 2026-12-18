# -*- coding: utf-8 -*-
import unittest

from sygnal.zam_relay_pushkin import (
    validate_relay_url,
    build_deep_link,
    summarize_notification,
    build_bark_request,
    build_ntfy_request,
    ZamRelayPushkin,
)


class TestZamRelayPushkin(unittest.TestCase):

    def test_validate_relay_url_valid(self):
        # Valid URLs in allowlist
        self.assertEqual(
            validate_relay_url("https://bark.crafty.moe/pushKey123"),
            "https://bark.crafty.moe/pushKey123",
        )
        self.assertEqual(
            validate_relay_url("https://api.day.app/tokenABC/"),
            "https://api.day.app/tokenABC/",
        )
        self.assertEqual(
            validate_relay_url("https://ntfy.sh/my_topic"),
            "https://ntfy.sh/my_topic",
        )

    def test_validate_relay_url_arbitrary(self):
        # Arbitrary host when allowed
        self.assertEqual(
            validate_relay_url("https://custom.example.com/endpoint", allow_arbitrary_hosts=True),
            "https://custom.example.com/endpoint",
        )

    def test_validate_relay_url_rejections(self):
        # Non-https
        with self.assertRaises(ValueError):
            validate_relay_url("http://bark.crafty.moe/key")

        # Credentials
        with self.assertRaises(ValueError):
            validate_relay_url("https://user:pass@bark.crafty.moe/key")

        # IP literals restricted
        with self.assertRaises(ValueError):
            validate_relay_url("https://127.0.0.1/key", allow_arbitrary_hosts=True)
        with self.assertRaises(ValueError):
            validate_relay_url("https://10.0.0.1/key", allow_arbitrary_hosts=True)
        with self.assertRaises(ValueError):
            validate_relay_url("https://169.254.169.254/key", allow_arbitrary_hosts=True)
        with self.assertRaises(ValueError):
            validate_relay_url("https://[::1]/key", allow_arbitrary_hosts=True)

        # Localhost / internal
        with self.assertRaises(ValueError):
            validate_relay_url("https://localhost/key", allow_arbitrary_hosts=True)
        with self.assertRaises(ValueError):
            validate_relay_url("https://myhost.local/key", allow_arbitrary_hosts=True)
        with self.assertRaises(ValueError):
            validate_relay_url("https://myhost.internal/key", allow_arbitrary_hosts=True)

        # Non-allowlisted host
        with self.assertRaises(ValueError):
            validate_relay_url("https://evil.com/key", allow_arbitrary_hosts=False)

        # Bare host with empty path
        with self.assertRaises(ValueError):
            validate_relay_url("https://bark.crafty.moe", allow_arbitrary_hosts=True)
        with self.assertRaises(ValueError):
            validate_relay_url("https://bark.crafty.moe/", allow_arbitrary_hosts=True)

    def test_build_deep_link(self):
        self.assertEqual(build_deep_link(), "moe.crafty.matrix://open")
        self.assertEqual(
            build_deep_link(room_id="!room:example.com"),
            "moe.crafty.matrix://open?room=%21room%3Aexample.com",
        )
        self.assertEqual(
            build_deep_link(room_id="!r:ex.com", event_id="$ev1", push_tag="call", is_call=True),
            "moe.crafty.matrix://open?room=%21r%3Aex.com&event=%24ev1&tag=call&call=1",
        )

    def test_summarize_notification_clear(self):
        notif = {"room_id": "!room:ex.com", "counts": {"unread": 0}}
        device = {}
        summary = summarize_notification(notif, device)
        self.assertEqual(summary["kind"], "clear")
        self.assertEqual(summary["room_id"], "!room:ex.com")
        self.assertEqual(summary["unread"], 0)
        self.assertFalse(summary["is_call"])

    def test_summarize_notification_event_id_only(self):
        notif = {"event_id": "$ev1", "room_id": "!room:ex.com", "counts": {"unread": 3}}
        device = {}
        summary = summarize_notification(notif, device)
        self.assertEqual(summary["kind"], "alert")
        self.assertEqual(summary["title"], "Zam")
        self.assertEqual(summary["body"], "New message")
        self.assertEqual(summary["unread"], 3)

    def test_summarize_notification_call_ring(self):
        notif = {"event_id": "$call1", "room_id": "!callroom:ex.com"}
        device = {"tweaks": {"sound": "ring"}}
        summary = summarize_notification(notif, device)
        self.assertEqual(summary["kind"], "alert")
        self.assertTrue(summary["is_call"])
        self.assertEqual(summary["body"], "Incoming call")

    def test_summarize_notification_full_message(self):
        notif = {
            "event_id": "$msg1",
            "room_id": "!room:ex.com",
            "room_name": "General",
            "sender": "@alice:matrix.org",
            "sender_display_name": "Alice",
            "type": "m.room.message",
            "content": {"body": "Hello world!"},
        }
        device = {}
        summary = summarize_notification(notif, device)
        self.assertEqual(summary["kind"], "alert")
        self.assertEqual(summary["title"], "General")
        self.assertEqual(summary["body"], "Alice: Hello world!")

    def test_summarize_notification_encrypted(self):
        notif = {
            "event_id": "$enc1",
            "room_id": "!room:ex.com",
            "room_name": "Secret",
            "sender": "@bob:matrix.org",
            "sender_display_name": "Bob",
            "type": "m.room.encrypted",
        }
        device = {}
        summary = summarize_notification(notif, device)
        self.assertEqual(summary["kind"], "alert")
        self.assertEqual(summary["title"], "Secret")
        self.assertEqual(summary["body"], "Bob: Encrypted message")

    def test_summarize_notification_invite(self):
        notif = {
            "event_id": "$inv1",
            "room_id": "!room:ex.com",
            "room_name": "New Room",
            "sender": "@alice:matrix.org",
            "sender_display_name": "Alice",
            "type": "m.room.member",
            "content": {"membership": "invite"},
        }
        device = {}
        summary = summarize_notification(notif, device)
        self.assertEqual(summary["kind"], "alert")
        self.assertEqual(summary["title"], "New Room")
        self.assertEqual(summary["body"], "Alice invited you")

    def test_build_bark_request(self):
        # Alert request
        summary = {
            "kind": "alert",
            "title": "General",
            "body": "Hello",
            "room_id": "!room:ex.com",
            "unread": 2,
            "is_call": False,
            "deep_link": "moe.crafty.matrix://open?room=%21room%3Aex.com",
        }
        target = "https://bark.crafty.moe/key123"
        req = build_bark_request(target, summary)
        self.assertIsNotNone(req)
        url, headers, payload = req
        self.assertEqual(url, target)
        self.assertEqual(headers["Content-Type"], "application/json")
        self.assertEqual(payload["title"], "General")
        self.assertEqual(payload["badge"], 2)
        self.assertEqual(payload["id"], "!room:ex.com")
        self.assertNotIn("call", payload)

        # Call request
        summary_call = dict(summary, is_call=True)
        _, _, payload_call = build_bark_request(target, summary_call)
        self.assertEqual(payload_call["call"], "1")
        self.assertEqual(payload_call["level"], "timeSensitive")

        # Clear request
        summary_clear = {"kind": "clear", "room_id": "!room:ex.com"}
        req_clear = build_bark_request(target, summary_clear)
        self.assertIsNotNone(req_clear)
        _, _, payload_clear = req_clear
        self.assertEqual(payload_clear["delete"], "1")
        self.assertEqual(payload_clear["badge"], 0)

    def test_build_ntfy_request(self):
        # Alert request
        summary = {
            "kind": "alert",
            "title": "General",
            "body": "Hello ntfy",
            "room_id": "!room:ex.com",
            "is_call": False,
            "deep_link": "moe.crafty.matrix://open",
        }
        target = "https://ntfy.sh/topic123"
        device_data = {"ntfy_token": "secrettoken123"}
        req = build_ntfy_request(target, summary, device_data)
        self.assertIsNotNone(req)
        url, headers, body = req
        self.assertEqual(url, target)
        self.assertEqual(headers["Title"], "General")
        self.assertEqual(headers["Priority"], "default")
        self.assertEqual(headers["Authorization"], "Bearer secrettoken123")
        self.assertEqual(body, b"Hello ntfy")

        # Call request
        summary_call = dict(summary, is_call=True)
        _, headers_call, _ = build_ntfy_request(target, summary_call, device_data)
        self.assertEqual(headers_call["Priority"], "urgent")
        self.assertEqual(headers_call["Tags"], "telephone_receiver")

        # Clear returns None
        summary_clear = {"kind": "clear"}
        self.assertIsNone(build_ntfy_request(target, summary_clear, device_data))

        # CRLF in token rejected
        with self.assertRaises(ValueError):
            build_ntfy_request(target, summary, {"ntfy_token": "token\r\ninjected"})

    def test_attribute_notification_object(self):
        class AttrNotification:
            def __init__(self):
                self.room_id = "!attr:example.com"
                self.event_id = "$attrev1"
                self.type = "m.room.message"
                self.content = {"body": "Attribute test message"}
                self.sender = "@alice:example.com"
                self.sender_display_name = "Alice"
                self.room_name = "General Room"

        n = AttrNotification()
        notif_dict = getattr(n, "as_dict", None)
        if callable(notif_dict):
            n_data = notif_dict()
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

        summary = summarize_notification(n_data, {})
        self.assertEqual(summary["kind"], "alert")
        self.assertEqual(summary["room_id"], "!attr:example.com")
        self.assertEqual(summary["event_id"], "$attrev1")
        self.assertIn("Attribute test message", summary["body"])





if __name__ == "__main__":
    unittest.main()

# -*- coding: utf-8 -*-
"""Needs Sygnal and its dependencies, unlike the other pushkins' tests:
python -m unittest test_zam_webpush_pushkin, from this folder."""
import base64
import os
import tempfile
import unittest
from types import SimpleNamespace

from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import ec
from twisted.internet import defer, reactor

from zam_webpush_pushkin import DEFAULT_TTL, ZamWebpushPushkin


def b64(raw):
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode()


def private_key_file():
    pem = ec.generate_private_key(ec.SECP256R1()).private_bytes(
        serialization.Encoding.PEM,
        serialization.PrivateFormat.PKCS8,
        serialization.NoEncryption(),
    )
    handle, path = tempfile.mkstemp(suffix=".pem")
    with os.fdopen(handle, "wb") as f:
        f.write(pem)
    return path


class Agent:
    """Keeps the requests; they never get an answer unless asked to fail."""

    def __init__(self):
        self.sent = []

    def request(self, method, uri, headers=None, bodyProducer=None):
        self.sent.append((uri.decode(), headers))
        return defer.fail(RuntimeError("no network here"))


class ZamWebpushPushkinTest(unittest.TestCase):
    def setUp(self):
        self.key = private_key_file()
        self.addCleanup(os.remove, self.key)

    def pushkin(self, **config):
        sygnal = SimpleNamespace(reactor=reactor, config={})
        made = ZamWebpushPushkin(
            "app",
            sygnal,
            {
                "type": "x",
                "vapid_private_key": self.key,
                "vapid_contact_email": "push@example.org",
                **config,
            },
        )
        made.http_agent = Agent()
        return made

    def send(self, pushkin, event_id="$e", prio=None):
        public = ec.generate_private_key(ec.SECP256R1()).public_key().public_bytes(
            serialization.Encoding.X962,
            serialization.PublicFormat.UncompressedPoint,
        )
        n = SimpleNamespace(
            event_id=event_id, room_id="!r:x", prio=prio, content=None, counts=None
        )
        device = SimpleNamespace(
            pushkey=b64(public),
            data={"endpoint": "https://push.example/1", "auth": b64(os.urandom(16))},
        )
        failed = []
        defer.ensureDeferred(
            pushkin._dispatch_notification_unlimited(n, device, None)
        ).addErrback(failed.append)
        self.assertIsInstance(failed[0].value, RuntimeError)
        uri, headers = pushkin.http_agent.sent[-1]
        self.assertEqual(uri, "https://push.example/1")
        return {
            name: headers.getRawHeaders(name)
            for name in ("urgency", "ttl", "authorization", "content-encoding")
        }

    def test_messages_are_urgent(self):
        for prio in (None, "high"):
            self.assertEqual(self.send(self.pushkin(), prio=prio)["urgency"], ["high"])

    def test_counts_and_low_priority_are_not(self):
        pushkin = self.pushkin()
        self.assertEqual(self.send(pushkin, event_id=None)["urgency"], ["normal"])
        self.assertEqual(self.send(pushkin, prio="low")["urgency"], ["low"])
        self.assertEqual(self.send(pushkin)["urgency"], ["high"])

    def test_the_rest_is_as_sygnal_sends_it(self):
        headers = self.send(self.pushkin())
        self.assertTrue(headers["authorization"][0])
        self.assertTrue(headers["content-encoding"][0])

    def test_pushes_are_kept_for_days(self):
        self.assertEqual(self.send(self.pushkin())["ttl"], [str(DEFAULT_TTL)])
        self.assertEqual(self.send(self.pushkin(ttl=60))["ttl"], ["60"])


if __name__ == "__main__":
    unittest.main()

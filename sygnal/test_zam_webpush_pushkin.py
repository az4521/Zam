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

from sygnal.exceptions import NotificationDispatchException, PushkinSetupException
from twisted.internet.address import IPv4Address
from twisted.internet.endpoints import HostnameEndpoint
from twisted.internet.protocol import Factory
from twisted.internet.task import Clock
from twisted.web.client import readBody
from twisted.web.http_headers import Headers
from zam_webpush_pushkin import (
    DEFAULT_TTL,
    MAX_ANSWER_BYTES,
    OTHERS_AT_ONCE,
    OTHERS_WAITING,
    TIMEOUT_SECONDS,
    CautiousAgent,
    PublicReactor,
    ZamWebpushPushkin,
    is_public,
)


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

    def device(self, endpoint):
        return SimpleNamespace(pushkey="k", data={"endpoint": endpoint})

    def test_other_servers_need_the_option(self):
        known = {"allowed_endpoints": ["ntfy.sh", "*.push.apple.com"]}
        off = self.pushkin(**known)
        self.assertFalse(off._is_other(self.device("https://mine.example/up1")))
        on = self.pushkin(**known, other_endpoints=True)
        for endpoint, other in (
            ("https://ntfy.sh/up1", False),
            ("https://web.push.apple.com/x", False),
            ("https://mine.example/up1", True),
            ("https://ntfy.sh:22/up1", True),
            ("https://ntfy.sh@10.0.0.1/", True),
            ("https://[", True),
        ):
            self.assertEqual(on._is_other(self.device(endpoint)), other, endpoint)
        with self.assertRaises(PushkinSetupException):
            ZamWebpushPushkin(
                "app",
                SimpleNamespace(reactor=reactor, config={"proxy": "http://p:1"}),
                {
                    "vapid_private_key": self.key,
                    "vapid_contact_email": "push@example.org",
                    "other_endpoints": True,
                },
            )

    def test_slow_servers_hold_up_only_each_other(self):
        pushkin = self.pushkin(allowed_endpoints=["push.example"], other_endpoints=True)
        turns = pushkin._others["connection_semaphore"]
        self.assertIsNot(turns, pushkin.connection_semaphore)
        for _ in range(OTHERS_AT_ONCE + OTHERS_WAITING):
            turns.acquire()
        failed = []
        defer.ensureDeferred(
            pushkin._dispatch_notification_unlimited(
                SimpleNamespace(event_id="$e", prio=None),
                self.device("https://mine.example/1"),
                None,
            )
        ).addErrback(failed.append)
        self.assertIsInstance(failed[0].value, NotificationDispatchException)
        self.assertEqual(self.send(pushkin)["urgency"], ["high"])


class PublicAddressTest(unittest.TestCase):
    def test_is_public(self):
        for address in ("1.1.1.1", "2606:4700::1111"):
            self.assertTrue(is_public(address), address)
        for address in (
            "127.0.0.1",
            "10.0.0.1",
            "172.18.0.2",
            "192.168.0.1",
            "169.254.169.254",
            "100.64.0.1",
            "0.0.0.0",
            "224.0.0.1",
            "255.255.255.255",
            "::1",
            "::",
            "fe80::1%eth0",
            "fd00::1",
            "::ffff:192.168.0.1",
            "64:ff9b::c0a8:1",
            "2002:c0a8:1::1",
            "nonsense",
        ):
            self.assertFalse(is_public(address), address)

    def connected_to(self, addresses):
        """Where a connection to a name with these addresses goes."""

        class Reactor(Clock):
            tried = []

            class nameResolver:
                @staticmethod
                def resolveHostName(receiver, *_, **__):
                    receiver.resolutionBegan(None)
                    for a in addresses:
                        receiver.addressResolved(IPv4Address("TCP", a, 443))
                    receiver.resolutionComplete()

            def connectTCP(self, host, *_, **__):
                self.tried.append(host)

        inner = Reactor()
        inner.tried = []
        HostnameEndpoint(PublicReactor(inner), b"name.example", 443).connect(
            Factory()
        ).addErrback(lambda _: None)
        inner.pump([1] * 5)
        return inner.tried

    def test_connects_only_to_public_addresses(self):
        self.assertEqual(self.connected_to(["1.1.1.1"]), ["1.1.1.1"])
        self.assertEqual(self.connected_to(["192.168.0.1"]), [])
        self.assertEqual(self.connected_to(["10.0.0.1", "1.1.1.1"]), ["1.1.1.1"])


class Response:
    code = 201
    phrase = b"Created"

    def __init__(self, *parts, ends=True):
        self.headers = Headers()
        self.parts = parts
        self.ends = ends
        self.closed = False

    def deliverBody(self, protocol):
        protocol.makeConnection(self)
        for part in self.parts:
            protocol.dataReceived(part)
        if self.ends:
            protocol.connectionLost()

    def loseConnection(self):
        self.closed = True


class CautiousAgentTest(unittest.TestCase):
    def ask(self, answer, uri=b"https://mine.example/1", wait=0):
        clock = Clock()
        agent = CautiousAgent(SimpleNamespace(request=lambda *_, **__: answer), clock)
        got = []
        agent.request(b"POST", uri, Headers(), None).addCallback(
            lambda r: readBody(r).addCallback(lambda body: (r.code, body))
        ).addBoth(got.append)
        clock.advance(wait)
        return got

    def test_passes_an_answer_on(self):
        answer = defer.succeed(Response(b"o", b"k"))
        self.assertEqual(self.ask(answer), [(201, b"ok")])

    def test_cuts_long_answers(self):
        response = Response(*[b"x" * 1000] * 50, ends=False)
        ((code, body),) = self.ask(defer.succeed(response))
        self.assertEqual((code, len(body)), (201, MAX_ANSWER_BYTES))
        self.assertTrue(response.closed)

    def test_does_not_wait_long(self):
        self.assertEqual(self.ask(defer.Deferred()), [])
        (failed,) = self.ask(defer.Deferred(), wait=TIMEOUT_SECONDS + 1)
        self.assertIsInstance(failed.value, NotificationDispatchException)
        response = Response(b"\xff", ends=False)
        self.assertEqual(self.ask(defer.succeed(response)), [])
        got = self.ask(defer.succeed(response), wait=TIMEOUT_SECONDS + 1)
        self.assertEqual(got, [(201, "\ufffd".encode())])
        self.assertTrue(response.closed)

    def test_https_only(self):
        (failed,) = self.ask(defer.Deferred(), uri=b"http://mine.example/1")
        self.assertIsInstance(failed.value, NotificationDispatchException)


if __name__ == "__main__":
    unittest.main()

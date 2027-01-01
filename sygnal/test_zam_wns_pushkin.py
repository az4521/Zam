# -*- coding: utf-8 -*-
import asyncio
import json
import unittest
from types import SimpleNamespace

from sygnal.zam_wns_pushkin import (
    NotificationDispatchException,
    ZamWnsPushkin,
    build_payload,
    validate_channel_url,
)

URL = "https://wns2-bl2p.notify.windows.com/w/?token=AwYAAAB%2bc%3d"
CONFIG = {"tenant_id": "t", "client_id": "c", "client_secret": "s&="}


def push(event_id="$e", **data):
    n = SimpleNamespace(
        event_id=event_id,
        room_id="!r:x",
        content={"body": "secret text"},
        sender="@a:x",
        counts=SimpleNamespace(unread=2, missed_calls=None),
    )
    return n, SimpleNamespace(pushkey=data.pop("pushkey", URL), data=data)


class Rig(ZamWnsPushkin):
    def __init__(self, *codes):
        super().__init__("app", None, CONFIG)
        self.codes = list(codes)
        self.posts = []
        self.tokens = 0

    async def _post(self, url, headers, body):
        if url.startswith("https://login.microsoftonline.com/t/"):
            self.tokens += 1
            return 200, {}, json.dumps(
                {"access_token": f"tok{self.tokens}", "expires_in": 3600}
            ).encode()
        self.posts.append((url, headers, body))
        return self.codes.pop(0), {}, b""

    def send(self, *args):
        return asyncio.run(self.dispatch_notification(*args, None))


class TestZamWnsPushkin(unittest.TestCase):
    def test_only_microsofts_hosts_get_the_token(self):
        self.assertEqual(validate_channel_url(URL), URL)
        for bad in (
            "http://a.notify.windows.com/",
            "https://notify.windows.com.evil.example/",
            "https://evilnotify.windows.com/",
            "https://a.notify.windows.com@evil.example/",
            "https://evil.example/?.notify.windows.com",
            "https://evil.example\\.notify.windows.com/",
            "https://a.notify.windows.com:8443/",
            "https://a.notify.windows.com/\r\nX: y",
            None,
        ):
            with self.assertRaises(ValueError, msg=str(bad)):
                validate_channel_url(bad)
        rig = Rig()
        self.assertEqual(
            rig.send(*push(pushkey="https://evil.example/")), ["https://evil.example/"]
        )
        self.assertEqual((rig.tokens, rig.posts), (0, []))

    def test_payload_names_the_event_and_account_but_no_content(self):
        body = json.loads(build_payload(*push(default_payload={"zam_tag": "T", "x": 1})))
        self.assertEqual(
            body,
            {
                "notification": {
                    "event_id": "$e",
                    "room_id": "!r:x",
                    "counts": {"unread": 2},
                    "zam_tag": "T",
                }
            },
        )

    def test_token_is_reused(self):
        rig = Rig(200, 200)
        self.assertEqual(rig.send(*push()), [])
        self.assertEqual(rig.send(*push(event_id=None)), [])
        self.assertEqual(rig.tokens, 1)
        self.assertEqual(rig.posts[0][1]["Authorization"], "Bearer tok1")
        self.assertEqual(rig.posts[0][1]["X-WNS-Type"], "wns/raw")
        self.assertEqual(
            [p[1]["X-WNS-Cache-Policy"] for p in rig.posts], ["cache", "no-cache"]
        )

    def test_a_refused_token_is_replaced_once(self):
        rig = Rig(401, 200)
        self.assertEqual(rig.send(*push()), [])
        self.assertEqual(rig.posts[1][1]["Authorization"], "Bearer tok2")

    def test_a_dead_channel_drops_the_pusher_and_other_errors_do_not(self):
        self.assertEqual(Rig(410).send(*push()), [URL])
        self.assertEqual(Rig(404).send(*push()), [URL])
        for code in (403, 406, 503):
            with self.assertRaises(NotificationDispatchException):
                Rig(code).send(*push())

    def test_config_is_checked(self):
        with self.assertRaises(ValueError):
            ZamWnsPushkin("app", None, {"tenant_id": "t", "client_id": "c"})


if __name__ == "__main__":
    unittest.main()

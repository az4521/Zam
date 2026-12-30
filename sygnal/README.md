# Zam Relay Pushkin for Sygnal

`ZamRelayPushkin` is a custom Sygnal pushkin that delivers Matrix push notifications via third-party webhooks such as [Bark](https://github.com/Finb/Bark) (`bark.crafty.moe`, `api.day.app`) or [ntfy](https://ntfy.sh) (`ntfy.sh`).

## Features

- **Pure Python Standard Library Core**: Core functions (`validate_relay_url`, `build_deep_link`, `summarize_notification`, `build_bark_request`, `build_ntfy_request`) have zero external dependencies and run cleanly under any Python 3 environment (great for isolated unit testing without full Sygnal/Twisted stacks).
- **Robust SSRF Protection**: Validates URLs against scheme (`https`), credentials presence, restricted hostname suffixes (`.localhost`, `.local`, `.internal`), IP address literals (loopback, private, link-local, multicast, reserved, unspecified), and optional DNS rebinding resolution check (`resolve_dns=True`).
- **Deep Linking**: Generates deep links (`moe.crafty.matrix://open?...`) with query parameters (`room`, `event`, `tag`, `call=1`).
- **Notification Summarization**: Handles encrypted messages, plain messages, room invitations, incoming calls, and badge/unread clears.
- **Bark & ntfy Support**: Formats payloads specifically for Bark (with time-sensitive call support and badge clears) and ntfy (with priority, title, icons, and bearer tokens).

---

## Configuration (`sygnal.yaml`)

Mount `zam_relay_pushkin.py` onto Sygnal's `PYTHONPATH` and add the two apps under `apps:` in your `sygnal.yaml`:

```yaml
apps:
    moe.crafty.matrix.ios.bark:
        type: zam_relay_pushkin.ZamRelayPushkin
        relay_type: bark
        allow_arbitrary_hosts: false
        allowed_hosts:
            - bark.crafty.moe
            - api.day.app
        timeout_seconds: 10.0

    moe.crafty.matrix.ios.ntfy:
        type: zam_relay_pushkin.ZamRelayPushkin
        relay_type: ntfy
        allow_arbitrary_hosts: false
        allowed_hosts:
            - ntfy.sh
        timeout_seconds: 10.0
```

---

## Docker Compose Setup (`bark-server` + Sygnal)

```yaml
services:
    bark:
        image: finab/bark-server:latest
        container_name: bark-server
        restart: unless-stopped
        ports:
            - "127.0.0.1:8080:8080"
        volumes:
            - bark-data:/data

    sygnal:
        image: matrixdotorg/sygnal:latest
        container_name: sygnal
        restart: unless-stopped
        environment:
            PYTHONPATH: /opt/zam_pushkins
        volumes:
            - ./sygnal.yaml:/sygnal.yaml
            - ./zam_relay_pushkin.py:/opt/zam_pushkins/zam_relay_pushkin.py:ro
        ports:
            - "5267:5267"
        depends_on:
            - bark

volumes:
    bark-data:
```

---

# Windows (WNS) Pushkin

`zam_wns_pushkin.ZamWnsPushkin` sends the Windows desktop app's pushes through the Windows Push
Notification Services. It needs a multi-tenant Entra app registration with a client secret; the
desktop build carries that app's enterprise application object ID (`REMOTE_ID` in
`electron/windowsPush.cjs`).

```yaml
apps:
    moe.crafty.matrix.windows:
        type: zam_wns_pushkin.ZamWnsPushkin
        tenant_id: <directory (tenant) id>
        client_id: <application (client) id>
        # Only the secret's value, readable by Sygnal alone.
        client_secret_file: /etc/sygnal/wns_secret
```

Mount `zam_wns_pushkin.py` beside `zam_relay_pushkin.py` on `PYTHONPATH`. When the client secret
expires, pushes fail with `Entra refused a token` in the log until it is replaced and Sygnal restarted.

---

# Web Push Pushkin

`zam_webpush_pushkin.ZamWebpushPushkin` is Sygnal's own `webpush` app with two changes: pushes about a message go
out with `Urgency: high`, and the push service keeps them for two days instead of 15 minutes (`ttl` in
seconds changes that). Without the first, Google holds a push back while the phone sleeps, so the
Android app tests for it and stays with plain FCM messages.

Mount the file as above and change only the `type` of the existing app. The key has to stay the same:
browsers are registered for it.

```yaml
apps:
    moe.crafty.matrix.webpush:
        type: zam_webpush_pushkin.ZamWebpushPushkin
        vapid_private_key: /path/to/vapid_private_key.pem
        vapid_contact_email: you@example.com
```

An `allowed_endpoints` list must have `fcm.googleapis.com` in it.

UnifiedPush servers can be anyone's, which such a list can't have. Don't leave it out: requests come from
anyone, and could then name addresses inside your network. Add `other_endpoints: true` beside it instead.
Servers not in the list are then reached over https only, at public addresses only (checked on the
address that is connected to), with a 10 second limit and few at a time, so that they can't hold up pushes
to those in the list. It does not work together with Sygnal's `proxy`.

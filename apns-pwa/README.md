# Zam Push Companion (`apns-pwa`)

Companion Web Push PWA for sideloaded iOS builds of Zam. Because free-account sideloaded iOS apps do not have APNs entitlements, this PWA runs inside iOS Safari's Home Screen web app sandbox, receives Web Push events via Sygnal (`webpush`), decrypts E2EE message previews locally using `@matrix-org/matrix-sdk-crypto-wasm`, and hands off tapped notifications to the native Zam app via `moe.crafty.matrix://open?...`.

## Build

From the repository root:

```bash
npm ci
npm run build:apns-pwa
```

This writes a self-contained static bundle to `apns-pwa/dist/`, including `app.js`, `sw.js`, `sw-crypto.js`, and `matrix_sdk_crypto_wasm_bg.wasm`.

## Hosting

Serve the contents of `apns-pwa/dist/` over **HTTPS** (required for Web Push on iOS and desktop browsers), for example at `https://push.example.com/apns_pwa/`.

Important caching headers (especially behind Cloudflare or another CDN):

- Set `Cache-Control: no-cache` on `sw.js` and `index.html` so iOS Safari picks up service worker updates without waiting for CDN TTLs to expire.

### Optional Runtime Config (`config.json`)

To point the PWA at your own Sygnal instance without modifying source files, place a `config.json` next to `index.html` in your deployed folder:

```json
{
    "push_gateway_url": "https://sygnal.example.com/_matrix/push/v1/notify",
    "webpush_vapid_public_key": "<URL-SAFE-BASE64-VAPID-PUBLIC-KEY>",
    "webpush_app_id": "moe.crafty.matrix.webpush"
}
```

You can also pass `gateway` via URL query or fragment parameters when opening the PWA.

## Sygnal Configuration (`sygnal.yaml`)

Add a `webpush` app matching `webpush_app_id`:

```yaml
apps:
    moe.crafty.matrix.webpush:
        type: webpush
        vapid_private_key: <PEM-OR-BASE64-VAPID-PRIVATE-KEY>
        vapid_claims_sub: "mailto:admin@example.com"
```

The Companion PWA registers pushers with `events_only: false`, so Sygnal forwards count-only badge and clear pushes as well as event pushes. iOS revokes a Web Push subscription after about 3 pushes that show no notification, so the service worker answers every push with a notification that is shown and closed at once (silent, unique tag). Badge pushes also dismiss notifications for rooms that were read on another device, and notifications for redacted events. Existing installs pick up the flag when the PWA is opened again while push is enabled (a silent re-register runs on open).

## iOS Setup Flow

1. Open the hosted PWA URL in **Safari** on iOS (16.4+).
2. Tap **Share** -> **Add to Home Screen** -> **Add** (iOS requires Home Screen installation before exposing `Notification` / `PushManager`, and Safari storage is isolated from the Home Screen app).
3. Open **Zam Push** from the Home Screen, sign in to your Matrix account, verify encryption via your Recovery Key/Passphrase or SAS emoji verification, and tap **Enable Push**.

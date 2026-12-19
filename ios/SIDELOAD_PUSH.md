# Sideloaded iOS Push Notifications & Implementation Status

## Implementation Status

The following sideloaded push architecture and client support are fully implemented in the repository:

- **Client Configuration & UI:** `src/lib/utils/iosSideloadPush.ts`, `src/lib/iosSideloadPush.ts`, `src/lib/push.ts`, Settings -> Notifications (`NotificationSettings.svelte`), and `moe.crafty.matrix://open` deep-link handling in `AppShell.svelte`.
- **iOS-Only Privacy Toggle:** `sendUnencryptedThroughGateway` (off by default) with an explicit privacy warning when enabled.
- **Sygnal Relay Pushkin:** `sygnal/zam_relay_pushkin.py` + `sygnal/README.md` (`moe.crafty.matrix.ios.bark` and `moe.crafty.matrix.ios.ntfy`).
- **Companion Push PWA:** `apns-pwa/` deployed at `https://zam.crafty.moe/apns_pwa/` (`moe.crafty.matrix.webpush`).

---

## Goal & Constraints

- Ship a sideloadable `.ipa` (via AltStore / SideStore) to unlock native iOS capabilities missing from the PWA:
    - iOS 17+ proxy configuration (`ProxyPlugin.swift` via `WKWebsiteDataStore.proxyConfigurations`)
    - In-call CallKit UI and audio route switching (`CallServicePlugin.swift`)
    - Share sheet extension (`ShareExtension`), link previews, media saving, file transfer sink, plugin raw sockets, etc.
    - Future ReplayKit screen sharing
- Distribute without an Apple Developer / App Store account.
- Keep Sygnal and Apple APNs completely blind to Matrix event content (`event_id_only`).

## Why Native APNs and On-Device `event_id_only` Enrichment Don't Work When Sideloaded

1. **No APNs on sideloaded IPAs:** Free Apple IDs cannot obtain the `aps-environment` entitlement, and sideloading tools re-sign the `.ipa` under the installer's own team, so APNs pushes from Zam's Sygnal cannot reach the app.
2. **Relay apps cannot wake Zam in the background:** On iOS, an App Store relay app (`Bark` or `ntfy`) cannot wake another app (`Zam`) via background IPC. Because the relay app does not hold a Matrix access token, it cannot fetch/enrich `event_id_only` events.
3. **Why a Home Screen PWA cannot seamlessly drive a sideloaded IPA:** Home Screen Web Push (`static/sw.js`) is the only Apple-sanctioned path without a paid Apple Developer account that runs Zam code on-device for `event_id_only` (using Web Push E2EE). However:
    - `clients.openWindow()` on iOS Web Push is scoped to HTTPS URLs within the PWA and cannot launch `moe.crafty.matrix://` directly (it requires opening the PWA first, then an extra user tap to hand off to the IPA).
    - It cannot loop a call ringtone (single short banner sound only).
    - It requires a separate Matrix session/device (it cannot share rotating OAuth refresh tokens with the IPA).

## Options Comparison

| Option                                           | Sygnal / APNs sees content?          | Lock screen shows sender & text?                            | Call ringing                                                        | Tap opens Zam IPA directly?                   | Maintenance / Fragility                                                                                     |
| ------------------------------------------------ | ------------------------------------ | ----------------------------------------------------------- | ------------------------------------------------------------------- | --------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| **`bark` + `bark-server`** (Recommended primary) | No (`event_id_only`)                 | No (generic `"New message"` / `"Incoming call"`)            | Yes (`call=1`, 30s looping ringtone + `timeSensitive` / `critical`) | Yes (1 tap via `moe.crafty.matrix://`)        | **Low** - stable `device_key` survives APNs token rotation; `docker pull` updates APNs key                  |
| **`ntfy`** (Recommended secondary)               | No (`event_id_only`)                 | No (generic)                                                | No (single chime only)                                              | Yes (1 tap via `Click: moe.crafty.matrix://`) | **Low** - no embedded `.p8` key, but self-hosted iOS still bounces a wake ping via `ntfy.sh` -> FCM -> APNs |
| **Custom notification-only PWA**                 | No (`event_id_only` + Web Push E2EE) | Yes (real sender, room, body + Zam icon + idle suppression) | No (single beep)                                                    | No (opens PWA first; 2-tap handoff)           | **High** - separate Matrix session and rotating OAuth token lifecycle                                       |

## Recommended Architecture (Bark + ntfy)

Supporting both **Bark** (recommended default for call ringing) and **ntfy** (popular in the self-hosting / Matrix ecosystem: ~36k GitHub stars vs Bark's ~9.5k) shares ~95% of the implementation.

### 1. Client (`ios/` + Settings -> Notifications)

- Add a push provider picker in iOS notification settings: **Bark (recommended for calls)** or **ntfy**.
- User installs **Bark** or **ntfy** from the App Store and pastes their target URL:
    - Bark: `https://bark.crafty.moe/<device_key>`, `https://api.day.app/<device_key>`, or a user-hosted `bark-server` URL.
    - ntfy: `https://ntfy.sh/<secret-topic>` (or self-hosted ntfy URL + optional auth token).
- Zam registers a standard `event_id_only` Matrix HTTP pusher on the homeserver:
    - `app_id`: `moe.crafty.matrix.ios.bark` or `moe.crafty.matrix.ios.ntfy`
    - `pushkey`: target Bark/ntfy URL
    - `data.url`: Zam push gateway notify endpoint
- Handle the `moe.crafty.matrix://open?room=<room_id>&event=<event_id>` deep link (the `moe.crafty.matrix` URL scheme is already declared in `ios/App/App/Info.plist`) to navigate directly to the room/event or incoming call.

### 2. Push Gateway

A tiny stateless Matrix Push Gateway (`/_matrix/push/v1/notify`) - or two ~25-line Sygnal pushkins - paired with a `finab/bark-server` container:

- Reads only `event_id`, `room_id`, `counts.unread`, and `devices[].tweaks` (`sound == "ring"` indicates a call).
- **Bark outgoing POST (JSON):**
    - `title`: `"Zam"`
    - `body`: `"Incoming call"` when `tweaks.sound == "ring"`, otherwise `"New message"`
    - `url`: `moe.crafty.matrix://open?room=<room_id>&event=<event_id>`
    - `group`: `<room_id>`
    - `badge`: `counts.unread`
    - When ringing: `"call": "1"` (loops ringtone up to 30s) and `"level": "timeSensitive"`
    - When `counts.unread == 0`: `"id"` + `"delete": "1"` to clear notifications
- **ntfy outgoing POST (HTTP headers + body):**
    - `Title`: `"Zam"`
    - `Click`: `moe.crafty.matrix://open?room=<room_id>&event=<event_id>&tag=<push tag>`
    - `Priority`: `"urgent"` when `tweaks.sound == "ring"` (ntfy has no ringtone; on iOS max priority becomes a critical alert only if the user opted in inside the ntfy app)
    - `X-Sequence-ID`: one per room and account (`zam-` + SHA-256 of tag and room id), so a newer message replaces the older one (server 2.16+)
    - When `counts.unread == 0` for a room: `PUT <topic>/<sequence id>/clear` (a 404 from an older server is ignored; whether the ntfy iOS app removes the banner on clear is not documented)
    - Body: `"Incoming call"` or `"New message"`
- **SSRF protection:** Because the gateway forwards HTTP requests to user-supplied pushkey URLs, it must reject loopback, RFC1918, and link-local IP addresses (or default to an allowlist such as `bark.crafty.moe`, `api.day.app`, and `ntfy.sh` with an explicit setting for custom hosts).

_(Note: Why not use ntfy's built-in `/_matrix/push/v1/notify` directly? It targets Android UnifiedPush background delivery and does not format `Click: moe.crafty.matrix://...` deep links for iOS.)_

## Caveats & Sideloading Notes

- **Generic lock-screen text:** Under `event_id_only`, banners appear under the Bark or ntfy app icon/name with generic text (`"New message"` / `"Incoming call"`). Inline reply, mark-as-read actions, and `active_session` idle suppression are not available natively.
  _(If someone self-hosts the adapter on their own homeserver host and opts out of `event_id_only`, Bark also supports AES `ciphertext` encrypted client-side so Apple APNs still sees only ciphertext, while E2EE rooms remain `"Encrypted message"`.)_
- **Call ringing vs CallKit:** True lock-screen CallKit ringing while Zam is suspended requires Apple PushKit VoIP pushes signed for Zam's own bundle ID. Bark's `call=1` 30-second looping ringtone + 1-tap open into Zam is the closest substitute when sideloaded. In-call CallKit UI and audio routing work once Zam opens.
- **Screen sharing:** Not yet implemented on iOS. It requires a ReplayKit Broadcast Upload Extension target streaming frames over the App Group to WebRTC. Removing the unused `NotificationService` target frees up an App ID slot under free Apple ID sideloading limits (AltStore / SideStore impose a 3-app and 10-App-ID/week limit; `ios/App/Shared/AppGroup.swift` already supports `ALTAppGroups` rewriting).
- **Bark APNs key dependency & token secrecy:** `finab/bark-server` embeds the `me.fin.bark` APNs credentials (`apns/apns_certs.go`), avoiding any third-party relay. If upstream rotates that key, updating the `bark-server` image picks it up without rebuilding the `.ipa`. Treat each user's Bark `device_key` / ntfy topic URL as a secret credential.
- **Current `ios/` status:** `.github/workflows/ios.yml` compiles the project and produces the IPA on macOS CI. Nothing has been tested on a physical iOS device yet. `.github/workflows/release.yml` runs `ios` and `altstore` as non-blocking jobs (a failed iOS build still publishes the rest of the release without an IPA), `App.entitlements` requests only `com.apple.security.application-groups`, and `ios.yml` strips `NotificationService.appex` when packaging the sideloaded `.ipa`.

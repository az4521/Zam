# Architecture & Design

## What this is

**Zam**, a Discord-like Matrix chat client. It's **SvelteKit + Svelte 5**, builds to static
files, and ships from that one build to five targets: the web, an installable PWA, an **Electron**
desktop app, and **Android** and **iOS** apps via Capacitor.

> These documents describe responsibilities and data flows. They deliberately do **not** inventory
> exports, file sizes or line counts — those drift within days and the previous version of this
> file was wrong about most of them. When you need the current surface of a module, read the
> module.

## Documents

This overview covers what the whole app shares. Each area has a document of its own in
[docs/architecture/](docs/architecture/):

| Document                                                        | Covers                                                                                    |
| --------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| [SDK boundary](docs/architecture/sdk-boundary.md)               | which modules may use matrix-js-sdk, checking the client after an await                   |
| [Stores](docs/architecture/stores.md)                           | the rune stores and what is saved on the device                                           |
| [User interface](docs/architecture/ui.md)                       | modals, sheets and sidebars, phone and desktop variants, shortcuts, back button, settings |
| [Accounts and sign-in](docs/architecture/accounts.md)           | OAuth, SSO, password, refresh tokens, several accounts                                    |
| [Encryption](docs/architecture/encryption.md)                   | verification, key backup, encrypted attachments, invite previews, the native vault        |
| [Messages](docs/architecture/messages.md)                       | threads, live location, polls, blocked and ignored people                                 |
| [Local message index](docs/architecture/search.md)              | search in encrypted rooms                                                                 |
| [Notifications and push](docs/architecture/notifications.md)    | pings, push on each platform, the service worker                                          |
| [Voice and video calls](docs/architecture/calls.md)             | MatrixRTC, LiveKit, the mesh, the call window                                             |
| [Widgets](docs/architecture/widgets.md)                         | room widgets, their permissions and windows                                               |
| [Plugin system](docs/architecture/plugins.md)                   | the `zam` host API, loading, sync, call transports, sockets                               |
| [Updates](docs/architecture/updates.md)                         | web, desktop and Android updates, signed bundles                                          |
| [Desktop, Android and iOS apps](docs/architecture/platforms.md) | the native code around the web app                                                        |
| [Development](docs/architecture/development.md)                 | security rules, testing, building, conventions                                            |

## Tech stack

- **SvelteKit** with `adapter-static` — no SSR, single static build, SPA fallback `index.html`
- **Svelte 5** runes throughout (`$state`, `$derived`, `$effect`, `$props`, `{#snippet}`) — no
  `svelte/store`
- **TypeScript**, **Tailwind CSS** (Discord-inspired palette), **Vitest** (jsdom)
- **matrix-js-sdk v41** (`^41.9.0`) with the **rust-crypto** E2EE stack
- **livekit-client** for MatrixRTC voice/video
- **marked** + a hand-rolled Discord-flavoured markdown layer, **DOMPurify** for sanitization,
  **@twemoji/api**, **leaflet** (location), **@ruffle-rs/ruffle** (legacy Flash embeds)
- **Capacitor** (Android, iOS) + **electron-builder** (desktop)

## Top-level layout

```
src/
  app.html, app.css                  -- app.css also holds the light-theme token block
  routes/
    +layout.svelte, +layout.ts       -- ssr=false, prerender=true; global external-link
                                        interception + Android long-press-to-copy
    +page.svelte                     -- THE route: splash / login / shell switch, session
                                        restore, session-expiry handling
    app/+page.svelte                 -- legacy redirect stub -> "/" (stale bookmarks, cached
                                        PWA start_url)
  lib/
    config.ts                        -- default homeserver per runtime
    push.ts / webPush.ts             -- Android FCM, iOS Bark/ntfy/push-PWA, browser+PWA VAPID web push
    nativeSession.ts                 -- mirrors session creds into native storage (Android
                                        SharedPreferences, iOS Preferences)
    update.ts, desktopUpdater.ts, androidUpdater.ts   -- the three update runtimes
    desktopScreenShare.ts            -- Electron desktopCapturer bridge
    matrix/
      client.ts                      -- THE SDK boundary
      runtime.ts                     -- the client slot + generation counter
      media.ts                       -- upload/send/fetch/decrypt media
      mediaUpload.ts                 -- the upload request to the media repo
      livekitCall.ts                 -- the LiveKit call engine (join/leave, tracks, devices)
      call/                          -- call transports: livekitTransport.ts, transport.ts (CallTransport),
                                        fullMesh/, pluginTransport.ts (see plugins.md)
      slidingSync.ts                 -- sliding sync connection, lists, room subscriptions
      roomHealing.ts                 -- stub-room state seeding, joined-rooms reconcile
      pluginHost.ts                  -- the plugin host bridge + core composer send
      crypto.ts                      -- the E2EE subsystem (deliberate exception)
      pushRules.ts, notifications.ts -- push-rule helpers, /notifications wrapper
    stores/                          -- the rune stores (see stores.md)
    components/
      layout/                        -- AppShell, LoginView, Splash, sidebars, panels, call UI
      messages/                      -- timeline item, composer, polls, location, voice
      settings/                      -- the settings panels
      ui/                            -- atoms: Avatar, Portal, pickers, Lightbox, toasts, maps
      debug/                         -- DebugPanel (Ctrl+Shift+D)
    utils/                           -- the pure-logic layer, each module with a colocated test
    actions/                         -- focusTrap, longPress, resizeHandle, videoTrack
    audio/                           -- device enumeration, mic/output meters, speaker test
    data/emojis.ts                   -- unicode emoji catalog
    plugins/                         -- the plugin subsystem: zam host API, loader, registry,
                                        built-in plugins (see plugins.md)
static/                              -- sw.js, manifest.webmanifest, icons, ruffle/, sounds/,
                                        twemoji/
electron/                            -- main.cjs, preload.cjs, pluginSockets.cjs
android/                             -- Capacitor shell + 3 custom Java classes
ios/                                 -- Capacitor 8 (SPM) shell: App, NotificationService, ShareExtension
scripts/                             -- gen-vapid.mjs (VAPID private key -> PKCS#8 PEM for Sygnal)
svelte.config.js                     -- adapter-static, fallback index.html, prod-only CSP
capacitor.config.ts                  -- appId moe.crafty.matrix, appName Zam, webDir build
```

## Routing

There is **one** auth-gated route.

- **`/`** (`src/routes/+page.svelte`) decides what to render: `Splash` while a stored session is
  being restored, `LoginView` when there is none, `AppShell` once sync is up. It owns session
  restore, the add-account mode (`?add`), and `handleSessionExpired`, which returns to login **in
  place** — no navigation.
- **`/app`** is a redirect stub that `goto("/")`. It exists only for stale bookmarks and cached
  PWA `start_url`s. Nothing new should point at it.

The 3-pane application itself is a component: `src/lib/components/layout/AppShell.svelte`. It
registers every subscriber, owns global keyboard and back-button handling, the mobile drawer, and
all the `init*()` wiring.

## Data flow

```
matrix-js-sdk client (single module-level slot in runtime.ts, re-exported by client.ts)
        |  emits sync / timeline / account-data / receipt / typing / crypto events
        v
client.ts subscriber helpers (onTimelineEvent, onAccountData, onRoomUpdate, onAnyReceiptEvent, ...)
        |  registered in AppShell.svelte onMount, torn down by the returned disposers
        v
$state stores (rooms, messages, notifications, voiceCall, interface, ...)
        |  Svelte 5 reactivity
        v
components re-render
```

**Tick pattern.** SDK objects mutate in place, which Svelte can't observe: the same `Room` object
comes back from `getRoom()` with different contents, so a `$derived` that reads it never re-runs.
Stores therefore expose monotonic counters. An event handler bumps a tick; a component reads it
inside a `$derived` (`const members = $derived((void roomsState.roomsTick, getRoomMembers(room)))`)
so the derived re-runs even though the underlying object identity didn't change. This is the bridge
between the SDK's event-driven model and Svelte's pull-based reactivity, and it is load-bearing —
kick/ban/rename/reaction/decryption refreshes all ride on it.

The counters live next to the state they invalidate: `roomsState.unreadTick`/`roomsTick`,
`messagesState.reactionTick`/`timelineTick` (the latter also swaps a decryption placeholder for
real content when a UTD event decrypts late), `notificationsState.tick`,
`voiceCallState.voiceTick`, `verificationState.verificationTick`, `securityState.securityTick`,
`presenceState.presenceTick`, `liveLocationState.beaconTick`, and `pushRulesState.revision` (same
idea, different name).

**Cost note:** a tick is a global invalidation. Every rendered row re-derives on every sync. Keep
the tick _read_ — that's the correctness part — but make the resulting _write_ conditional when
the derived is expensive.

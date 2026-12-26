# Architecture & Design

## What this is

**Zam**, a Discord-like Matrix chat client. It's **SvelteKit + Svelte 5**, builds to static
files, and ships from that one build to five targets: the web, an installable PWA, an **Electron**
desktop app, and **Android** and **iOS** apps via Capacitor.

> This document describes responsibilities and data flows. It deliberately does **not** inventory
> exports, file sizes or line counts — those drift within days and the previous version of this
> file was wrong about most of them. When you need the current surface of a module, read the
> module.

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
      livekitCall.ts                 -- the LiveKit call engine (join/leave, tracks, devices)
      call/                          -- call transports: livekitTransport.ts, transport.ts (CallTransport),
                                        fullMesh/, pluginTransport.ts (see "Plugin system")
      slidingSync.ts                 -- sliding sync connection, lists, room subscriptions
      roomHealing.ts                 -- stub-room state seeding, joined-rooms reconcile
      pluginHost.ts                  -- the plugin host bridge + core composer send
      crypto.ts                      -- the E2EE subsystem (deliberate exception)
      pushRules.ts, notifications.ts -- push-rule helpers, /notifications wrapper
    stores/                          -- the rune stores (see "Stores")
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
                                        built-in plugins (see "Plugin system")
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

## The SDK boundary

**`src/lib/matrix/client.ts` is the SDK boundary.** Components and stores call its exported
wrappers; they import matrix-js-sdk _types_ only. It is also the **LiveKit** boundary: the call
engine lives in `livekitCall.ts`, and `client.ts` re-exports its API.

Sanctioned exceptions, all deliberate:

- **`src/lib/matrix/runtime.ts`** — the single client slot and generation counter. Exports,
  among others, `matrixClient`, `getClient()`, `captureClient()`, `ownedClient()`,
  `ownedClientOrThrow()`, and the install/release writers that only `client.ts` calls.
  No Svelte or store imports. `client.ts` re-exports `getClient()` for callers.
- **`src/lib/matrix/crypto.ts`** — the entire E2EE subsystem, sharing the client via `getClient()`.
  Crypto work goes here, not in `client.ts`.
- **`src/lib/matrix/media.ts`** — media upload (including encrypt-on-upload), `sendFile` and
  `sendVoiceMessage`, `mxcToHttp`, authenticated and decrypting media fetch, and room media gallery
  paging. `client.ts` re-exports these names so most callers import from `client.ts` unchanged.
- **`src/lib/matrix/livekitCall.ts`** — the LiveKit side of calls: joining and leaving, SFU
  connections, local mic/camera/screen-share tracks, remote audio and per-participant volume,
  device switching, and the `on*` hooks the call UI binds to. The MatrixRTC membership side (who
  is in which call, call summaries) stays in `client.ts`, which re-exports this module's API.
- **`src/lib/matrix/slidingSync.ts`** — sliding sync: building the connection and its lists,
  growing the room-list window, subscriptions for the viewed and held rooms, and the room-data
  fixes applied before the SDK sees an update. `startSync` in `client.ts` calls
  `buildSlidingSync`; the watchdog and pagination reach the connection through its accessors.
- **`src/lib/matrix/roomHealing.ts`** — rooms sync left broken: state-less stubs get their state
  seeded from `/rooms/{id}/state` and backfilled, and rooms the server lists as joined but the
  store lacks are materialized in place after the first live sync (a cache-wipe reload is the
  last resort, at most once per room). It pings room lists through `notifyRoomUpdate()`.
- **`src/lib/matrix/widgetHost.ts`** — the Matrix widget host. It runs the matrix-widget-api
  `ClientWidgetApi` for one room's widget, feeds it live events, and reads and writes the
  `im.vector.modular.widgets` / `m.widget` room state. See "Widgets" below.
- **`src/lib/matrix/pluginHost.ts`** — the plugin host bridge. Exports `sendEventContent`
  (also the core composer's send path), `getPlugin*`, `uploadPluginMedia`, `sendPluginMedia` and `sendPluginSticker`, `redactOwnEvent`,
  plugin sync persistence, and the upload-to-send owner guard. Plugins never touch these modules themselves; they call the `zam` host API,
  and only `plugins/hostApi.ts` (per plugin) and `plugins/pluginBoot.ts` (host-level account-data
  sync) translate it into `pluginHost.ts` and `client.ts` wrappers. `client.ts` imports nothing
  from `plugins/`, so the dependency runs one way. See "Plugin system".
- **`src/lib/matrix/pushRules.ts`** and **`notifications.ts`** — small push-adjacent modules that
  import a few SDK enums.
- Two components pull exactly one runtime enum each (`DebugPanel.svelte` → `EventType`,
  `MessageItem.svelte` → `EventStatus`). Tolerated, not a pattern to copy.

Everything else in `src/` imports SDK types only. When adding an SDK capability, add a thin wrapper
in `client.ts` first.

`client.ts` is large and grouped by concern: lifecycle (owns the slot install/uninstall loop),
rooms/spaces, creation/join, display helpers, messages, threads, reactions/receipts/typing, unread
and loud, notifications, push rules, power levels/moderation, room admin, custom emoji/sticker
packs, space layout, MatrixRTC call memberships, live location, and the `on*` subscription helpers (each
returning an unsubscribe function).

**Async ownership.** Anything in `client.ts` that awaits more than once must re-check that it still
owns the client it started with — a stopped client's late callback must not act on its successor's
state. The guard lives in `runtime.ts`: take `const owner = captureClient()` on entry (client plus
generation), then after each await use `ownedClient(owner)` (null once a successor holds the slot) or
`ownedClientOrThrow(owner)`. Lifecycle code in `client.ts` uses the lower-level form of the same
check: `captureOwnership(client, clientGeneration)` then `ownsRuntime(owner, matrixClient,
clientGeneration)` (see `logout`). Many multi-await functions still do neither.

## Stores

All Svelte 5 `$state`, living outside components in `src/lib/stores/`. The ones you'll meet first:

- **`accounts.svelte.ts`** — the multi-account registry, persisted to
  `localStorage["matrix_accounts"]` as `{version, activeUserId, accounts:[{userId, accessToken,
deviceId, homeserverUrl, displayName?, avatarUrl?}]}`. Defensively parsed: a bad version or a
  non-array resets to empty; a dangling `activeUserId` is nulled without dropping the accounts.
- **`auth.svelte.ts`** — an in-memory mirror (`isAuthenticated`, `userId`, `syncState`, `error`, …).
  It persists **nothing** session-shaped; every write delegates to the registry
  (`saveSession`→`upsertAndActivate`, `clearSession`/`expireActiveSession`→`removeAccountById`).
  It owns only `matrix_last_homeserver`.
- **`interface.svelte.ts`** — the central UI slot store. See below.
- **`rooms.svelte.ts`** — spaces, orphan/direct/invited/knocked rooms, active space and room, space
  drill state, space layout, and the two room ticks.
- **`messages.svelte.ts`** — the per-room timeline cache (`byRoom`, a plain object for deep
  reactivity) plus the timeline/reaction ticks.
- **`notifications.svelte.ts`** — the notification inbox, each entry flagged loud (sound-triggering)
  or silent, persisted per account.
- **`settings.svelte.ts`** — the client preference layer: device-global settings and
  account-scoped ones, backed by the `settings:*` localStorage namespace.
- **`toasts.svelte.ts`** — the app's only generic failure surface. New user-visible error paths go
  here rather than inventing another.

Plus focused stores for verification, security status, voice calls, incoming calls, live location
and its map, composer drafts, GIF search, ignored users, presence, push-rule revisions, the update
banner, the profile card, and the dialog-target stores (invite/location/poll).

**Never persist a session key by hand.** `matrix_session` (the pre-multi-account key) is read once
at boot, migrated into the registry, and deleted. Per-account keys are namespaced `${base}:${userId}`
by `src/lib/utils/scopedStorage.ts`, which also adopts and removes the pre-multi-account bare key on
first scoped read.

## The UI slot system

`interfaceState` coordinates **four dismissal slots**, plus `callViewRoomId` (which flips a room
between its timeline and the call UI):

- **`sheet`** — a short-lived sheet or question on top of anything else, such as the options of a
  setting on phones (`LayerSheet`) or "Delete this pack?" (`ConfirmDialog`).
- **`subPage`** — a page layered _inside_ an open modal (the mobile settings drill-down).
- **`modal`** — one `ModalId` at a time (app settings, room settings, quick actions, the various
  context menus, pickers, lightbox, live map, …).
- **`sidebar`** — one `SidebarId` at a time: `members`, `pinned`, `notifications`, `search`,
  `threads`, `media`, and `plugin` (a plugin room-panel; see "Plugin system").

Each slot holds at most one owner, but **the slots are not exclusive of one another** — a sub-page
exists precisely while its modal is also open. `dismissTopmost()` (and therefore Escape, and the
mobile back button) walks them in order: sheet → sub-page → modal → sidebar.

**Ownership tokens.** `openModal(id, close)` / `openSidebar(id, close)` return an opaque
`SlotToken`. Two properties make this safe:

1. The slot is released **before** the outgoing owner's `close()` runs, so a close handler executes
   against an empty slot and cannot clobber the incoming owner. Re-entrant closes are no-ops.
2. Holders release with `clearModalIfOwner(token)`, which does nothing if a newer owner has taken
   the slot. A late unmount can therefore never null a slot someone else now owns.

The tokens are module-scope `let`s rather than `$state` fields **on purpose** — teardown paths read
them, and a `$state` read from a tracked scope would register a reactive dependency.

Components **render from the slot** (`{#if interfaceState.modal === "space-menu"}`) and keep only
their associated data (coordinates, target room) local, set just before calling the helper. The
`close` function you pass is what resets that local data, so dismissal works no matter who
triggered it.

## Phone and desktop layout

`interfaceState.isMobile` (narrow screen) decides the layout and `isTouchscreen` decides the input.
Both come from `trackViewport()`. The shared parts in `components/ui/` hold the two variants, so
features rarely branch on them:

| Part                          | Phone                                         | Desktop             |
| ----------------------------- | --------------------------------------------- | ------------------- |
| `FormDialog`, `ConfirmDialog` | bottom sheet                                  | `ModalDialog`       |
| `Select`                      | a value that opens a sheet                    | native `<select>`   |
| `SettingRow`, `GroupRow`      | grouped rows; wide controls go below the text | grouped rows        |
| `FullPage`, `PhonePages`      | full page that slides in                      | the caller's dialog |

- **Colours.** Rows, fields and cards use `zam-raised` on a page and `zam-raisedInSheet` in a sheet.
  In the AMOLED theme the other surfaces are all `#000000`, so a part without these is invisible.
- **Hover.** On touchscreens `hover:` styles apply while the finger is down, and `group-hover:` never
  applies. A control that only shows on hover also needs `touch:` or `touchReveal`.
- **Screen edges.** The page lies under the status bar, navigation bar and notch
  (`viewport-fit=cover`). Every full-height surface keeps its content clear with `pt-safe` and
  `pb-safe`. `applyPreset` colours the bars.
- **Keyboard.** Every text field sets `enterkeyhint`, and `followEnterKeyHint` makes Enter do that.
  `aboveKeyboard` keeps sheets above the on-screen keyboard.

## Keyboard and back-button handling

Centralised in **`AppShell.svelte`**: `onWindowKeydown` behind the app's primary
`<svelte:window onkeydown>`. Components do not register global key handlers; only element-scoped,
focus-dependent editor bindings stay local (composer Enter-to-send and autocomplete arrows, modal
Enter-to-submit, picker selection). Two components take a global listener of their own — `CallView`
(its own `<svelte:window onkeydown>`) and `Lightbox` (a `window.addEventListener`, deliberately
arranged not to swallow the back-button `popstate`).

- **Escape** → `dismissTopmost()` (sheet → sub-page → modal → sidebar).
- **Ctrl+Shift+D** → toggle the debug panel.
- **Ctrl+E / Ctrl+S / Ctrl+G** → open the emoji/sticker/gif composer picker, when a room with a
  composer is visible.
- **Type-to-focus** — a plain alphanumeric key focuses the composer. Skipped when a modal is open,
  when a sidebar or drawer is open on mobile, or when focus is already in an editable element. It
  does **not** `preventDefault`, so the triggering character lands in the now-focused composer.

Mobile **back button** (`popstate` plus a pushed history "guard" entry, or Capacitor's
`App.backButton` on Android): dismiss the topmost slot → open the left drawer → real back
navigation. A reactive `$effect` keeps the guard entry present whenever there is something to
intercept. The iOS Home Screen app (not Safari tabs) gets no guard entry: its only "back" is the system edge swipe, which a history entry
arms and which collides with the drawer swipes. For the same reason full reloads (account switch,
logout, add account) use `location.replace` / `goto(..., { replaceState: true })` so they never
stack history.

## Subsystems

### E2EE (`src/lib/matrix/crypto.ts`)

The whole encryption stack: rust-crypto init with a per-account IndexedDB prefix, device
verification (SAS emoji and QR) behind a verification controller, cross-signing, secret storage
(4S), and key backup/recovery. Booted from `client.ts` during client creation.

Supporting cast: `stores/verification.svelte.ts` and `stores/security.svelte.ts`,
`utils/{keyBackup,recoveryKey,cryptoStore,encryptionState,eventShield}.ts`,
`settings/SecuritySettings.svelte`, `layout/VerificationModal.svelte`, `messages/EventShield.svelte`.

**Landmine:** the SDK configures room encryption **only from the sync loop**. Any room state we
inject out of band bypasses that, leaving a room the UI calls encrypted that crypto refuses to
encrypt for. `ensureRoomCryptoConfigured(room)` replays the event through the same hook — call it
after any out-of-band state injection, and gate on the encryptor map rather than
`isEncryptionEnabledInRoom()` (the algorithm is persisted, so that call lies).

**Attachments are encrypted in encrypted rooms.** `media.ts` `uploadAttachment` and `sendFile`
encrypt the file on upload (`utils/encryptAttachment.ts`, AES-CTR `v2`, WebCrypto only), upload the
ciphertext without a filename, and send `file` instead of `url`; thumbnails go out as
`info.thumbnail_file`. The room counts as encrypted when its state event or the crypto store says
so (`isRoomEncryptedForSend`, `crypto.ts`), so an attachment is encrypted exactly when its event is.
Incoming and own encrypted media decrypt through `fetchDecryptedAttachmentBlob` (`media.ts`), which
checks the ciphertext hash before anything is shown; encrypted videos play from an object URL.

**DM invite previews** (`matrix/invitePreview.ts`, `utils/invitePreview.ts`). An invitee can't read the
room until they join, so the first message of a draft DM is also sent to their sessions as an
Olm-encrypted `moe.crafty.zam.invite_preview` to-device message. The receiving Zam shows it on the invite
only when its sender is the inviter, and drops it once the invite is answered. Previews live in IndexedDB
because the push decryptor can be the one to receive them.

### Native vault (`nativeVault.ts`, `idbMirror.ts`)

A small copy of what must survive Chromium storage loss, kept outside Chromium. It holds the
account registry (`kvSet("registry")`) and a mirror of each account's rust-crypto IndexedDB pair
(`idbMirror.ts` captures IndexedDB writes and copies the records into the vault). Why: on a full
disk Chromium can delete localStorage or IndexedDB after write errors, which took an account's
encryption store and signed the device out. The vault is native SQLite on Android (Capacitor
`NativeVault` plugin, or `window.ZamVault` in the hidden push page) and Electron
(`window.desktop.vaultCall`, `electron/vault.cjs`). On plain web `vaultAvailable()` is false and
every vault path is a no-op.

Restore runs before the engine opens: `initCrypto` calls `restoreMissingDatabases` before
`initRustCrypto`, and the push page does the same before `StoreHandle.open`, so an empty store is
never created over a recoverable one. A restore shows a toast. Mirroring starts after the engine is
ready, and pending changes are flushed on teardown and in the push page before it reports. Any
deliberate wipe (sign-out, `deleteCryptoStore`, pending-wipe sweep) drops the mirror first, so it
cannot come back. Writes not yet flushed when the process dies are lost; the flush debounce is 2 s
(15 s at most).

### Voice/video calls (MatrixRTC + LiveKit)

Real MSC4143 MatrixRTC, not legacy 1:1 WebRTC and not an Element Call widget. Membership is
published as room state through the SDK's `matrixRTC` room session; media rides a
**LiveKit SFU** discovered from an existing member's advertised service URL or the homeserver's
`.well-known` (`org.matrix.msc4143.rtc_foci`), with a JWT obtained from an **lk-jwt-service** via
an OpenID exchange. With no focus configured, we publish on the full mesh instead (see Transports).

UI: `CallView`, `VoiceCallPanel`, `VideoTile`, `ActiveCallBanner`, `IncomingCallCard`,
`CallParticipantMenu`, `ScreenSharePicker`. State: `stores/voiceCall.svelte.ts` and
`stores/incomingCalls.svelte.ts`. Device handling lives in `lib/audio/`, track attachment in
`actions/videoTrack.ts`.

**Call pop-out.** `stores/callPopout.svelte.ts` opens the whole call view (`CallPopoutView`, which
renders `CallView` with a `popout` prop) in its own window. The window comes from the desktop app's
`zam-call-popout` popup (`electron/main.cjs`), Document Picture-in-Picture where available, or a
plain popup, in that order. The call keeps running in the main client: the pop-out mounts the same
components into its own document, so it is the same JS realm, mirrors the main call and drives its
controls. The pop-out copies the app's styles and root attributes, forwards its key events to the
main window, and closes when the call ends (`watchCallPopout`) or the window is closed.

**Who is watching a share.** Shares are opt-in, and each client says which ones it watches. Zam sends
it over the call (`zam.watching` in the `moe.crafty.attributes` data message, `shareWatchers.ts`,
`peerAttributes.ts`). Lattice, an Element Call fork, sends it as an Olm-encrypted to-device message
(`io.intercom.watching`, `latticeWatching.ts`); we send that to call devices that have not announced
themselves over the call, and read it only when it arrived encrypted. Someone who does both counts by
what they said over the call. Element Call and Element X report nothing and receive
every share, so a connected device that has said nothing for 10 s counts as watching all of them
(`SilentDevices`); the tooltip marks those names as "may be watching".

**Transports.** Each member publishes on one transport, the first of its membership's `transports`:
the LiveKit SFU (`livekitTransport.ts`), the full mesh (MSC4575, `call/fullMesh/`, behind the
`CallTransport` interface in `call/transport.ts`), or a plugin transport (`call/pluginTransport.ts`,
see "Plugin system"). A member is received over the transport its membership picks, so a member on a
plugin transport is heard only by clients that have that plugin. Publishing on a plugin transport
replaces our SFU publish but not listening: we still receive from everyone else's SFU. The mesh and
plugin transports ask first (`meshConsent.svelte.ts`): the mesh before opening direct connections, a
plugin transport before the first receive over it in a call.

### Local message index (`matrix/eventIndex.ts`, `utils/eventIndex.ts`, `utils/indexBlock.ts`, `workers/searchIndex.worker.ts`)

Search for encrypted rooms runs on a per-device IndexedDB index of decrypted messages. The
server can't read them, so `searchLocalIndex` / `searchLocalIndexRooms` scan blocks off the main
thread in `searchIndex.worker.ts` (`utils/searchIndexWorker.ts`, falling back in-process where
Workers are unavailable). Background crawling and automatic peer sync pause on metered connections
(`utils/networkMetered.ts`) unless the user turns `pauseIndexOnMetered` off, which also lets the
Android prefetch worker run on metered networks.

- **Format 2 / Format 3 blocks** (`fmt: 2 | 3` rows, `utils/indexBlock.ts`): columnar metadata
  (senders, msgtypes, timestamps, hashes, flags, plus `FLAG_L` in Format 3 for plain/HTML links)
  and message bodies, both PPMd-compressed by the WASM codec in `native/ppmd-wasm`. Format 3 blocks
  also carry a per-block normalized trigram Bloom filter (`utils/trigramBloom.ts`) and `editMinTs`
  on the IndexedDB row. `scanBlocksForSearch` (`utils/indexSearchScan.ts`) prunes blocks outside
  `before:`/`after:`, skips non-matching Bloom filters, and checks `meta` alone for `from:`/`has:`
  before touching `body`, with a second pass checking edit targets in skipped newer blocks.
  Entries carry `h`, a 32-bit FNV-1a hash of the event id, never the full id. Tombstones (REDACTED)
  keep full ids. Legacy rows (deflated JSON, no `fmt`) are read until migrated.
- **Migration**: once per DB, on the write chain (`migrateLegacyIndex`). Each room with legacy
  rows is rewritten in one transaction: duplicates dropped, tombstoned messages dropped,
  blocks re-cut. A META flag records completion, and an interrupted room is redone.
- **Dedup**: a message's key is `h:t`. `writeRoom` skips keys already stored (per-room
  in-memory `Set`, built lazily by `roomCache`), so restarts and re-crawls don't store twice.
- **Compaction**: after a write, when a room has 8 or more blocks whose bodies are under
  512 KiB, adjacent blocks are merged up to 1 MiB of body (`maybeCompact`, `planCompaction`).
  Keys don't change, so the cache stays valid.
- **Matching**: a message is identified by (hash, timestamp), never by the 32-bit hash alone.
  Redactions store the redacted event's timestamp; an edit stores its original's timestamp (`ot`), found
  from the loaded event or `GET /event`. An edit without `ot` links to nothing and stands alone.
  A redaction whose lookup failed is stored `pending` and retried (live tick, and once at start,
  backing off to 6 h); until then it matches nothing by hash. An edit whose original lookup failed
  is listed in the room's pending origins (META `origins:<room>`) and retried the same way.
  A server answer of not-found clears either entry for good (full-id checks still apply).
- **Search hits** carry placeholder ids `$zamidx_<hash>_<ts>`. `jumpTo` in
  `MessageSearchPanel` calls `resolveIndexedEventId`: the server's `timestamp_to_event`,
  then `/context` around it, picking the event whose hash and timestamp match.
- **Peer sync** (`utils/eventIndexSync.ts`): when multiple verified devices are eligible, a
  `probe` / `info` round elects the single best non-busy peer (falling back to broadcast for older
  devices). Requests carry `fmt: [2, 3]` plus per-room redaction digests (`redacted`); peers answer
  in the highest mutually supported format (`fmt: 2` or `fmt: 3`), send missing redaction tombstones
  (`moe.crafty.zam.index_sync.redactions`) so receivers scrub offline-missed redactions, and stream
  missing/audited time windows.

### Threads

Real SDK threads. **`threadSupport: true` belongs in `startClient()`, not `createClient()`** — the
latter silently ignores it and threads then look completely dead. The rules live in pure modules:
`utils/threadModel.ts` (including the `belongsToMainTimeline` classification), `threadList.ts`,
`threadUnread.ts`, `threadNotify.ts`, `threadContent.ts`. UI is `ThreadPanel.svelte` plus the
`threads` sidebar slot (`ThreadsListPanel.svelte`).

Thread names are MSC4558 under its unstable identifier (`utils/threadName.ts`): type
`moe.crafty.matrix.thread_name`, content `{ name }` with an `m.relates_to` of the same rel_type
pointing at the root. The most recent one in event-graph order wins, but only from the root's sender
or a user at the room's `moe.crafty.matrix.thread_name` power level (50 if absent); an empty name
clears it. Validity reads only the sender and the
relation, which stays in the clear on the wire. `client.ts` caches the current naming event and name
per root, filled from the bundle on the root or `/relations` on first read and kept current from
live sync, with a newer bundle on the root outranking both. **Naming events are encrypted in encrypted rooms**, so `/relations` is fetched without an
event type filter and `isRenderableTimelineEvent` hides them by relation. An encrypted one would
match `.m.rule.encrypted` and notify everyone, so `ensureThreadNamePushRule` adds MSC4558's rule
(matching the relation) to the user's own rules until servers ship it. Names sent before this are
still cleartext and read the same way. Other clients ignore them.

### Notifications

A message whose push actions carry the `sound` tweak is "loud".

1. The timeline subscriber in `AppShell` plays the ping and records every notifying event.
2. The room — and every space/folder containing it — shows a red unread indicator.
3. If the actions **also** carry the `highlight` tweak, the message renders highlighted in the
   timeline. That is a distinct predicate on purpose — the default DM rule sets `sound` with no
   `highlight`, so treating them as one painted every message in a DM as a mention.
4. The inbox panel lists them, server-backed via `/notifications` once a probe succeeds; an
   unknown, unsupported or errored probe all render the local store.
5. Receipt events clear entries the user has now read.

Page notifications, service-worker notifications and native notifications (Android, iOS) are **three separate
domains**. Anything that clears or routes a notification has to address all three, and a routing
decision must check which account the notification belongs to.

### Push

Three paths — foreground (in-app Notification API), background web/PWA (VAPID web push →
`static/sw.js`), and background native: Android (FCM → `MatrixMessagingService.java`) or iOS
(sideloaded, so no APNs of its own: Bark, ntfy or the push PWA, see "iOS native"). The web and
Android paths need a Sygnal gateway, and **both have live fallbacks compiled in**; the iOS Bark and
ntfy pushes go through Sygnal's relay pushkin (`sygnal/zam_relay_pushkin.py`). See
`ANDROID_PUSH_SETUP.md`, which carries the wire shapes and the effective defaults.

Decrypting an Android push: the running page is asked first (`PushDecryptPlugin` →
`pushDecrypt.ts`), else a hidden WebView opens the crypto store itself
(`HeadlessDecryptor.java` → `pushDecryptHeadless.ts`), but only while no page holds the store's
Web Lock. **The page's JavaScript does not run while the app is in the background**: the WebView
holds a push's request until the activity resumes, even when Android thaws the renderer for the
push. So `backgroundRelease.ts` has the page let go after 10s hidden (unless a call, upload, outbox
send, live location share or voice recording is running): it stops the client and, once every
call already running inside the crypto engine has finished (`waitForCryptoEngineIdle`, which counts
them by wrapping `OlmMachine`'s methods), releases the lock, and the hidden decryptor handles every
push. Coming back restarts crypto in place
(`restartCrypto` clears the SDK's stopped engine and the client handlers bound to it, then
`initCrypto` again, waiting for the lock) and sync through the root page's `restartSync`. If that
fails the app reloads, with drafts carried across in sessionStorage. Logcat tag `PushDecrypt`
shows each push's path and the page's stage timings.

### Service worker (`static/sw.js`)

`initServiceWorker()` lives in `client.ts` but is called from the route on login/restore. The
worker has four jobs:

1. **Auth store** — holds the access token in an IndexedDB `matrix-sw/auth` store, fed by
   `postMessage` (`SET_AUTH` / `CLEAR_AUTH` / `SET_NOTIF_PRIVACY`). Writes are serialized through a
   promise chain so concurrent handlers can't persist out of order.
2. **Media auth** — Matrix media needs an `Authorization: Bearer` header that `<img src>` can't
   send, so the worker injects it. Deliberately narrow: only pathnames under
   `/_matrix/client/v1/media/`, only element-initiated requests, and only when no `Authorization`
   header is already present, so the token can't leak onto other homeserver APIs.
3. **A no-referrer proxy** for `video.twimg.com`.
4. **Web push** — receives Sygnal's `event_id_only` payloads, re-fetches the event to build a real
   notification, honours the mirrored "hide message text" privacy flag, and clears a room's
   notification when the unread count reaches zero.

It also mirrors, **by hand**, `src/lib/utils/activeSession.ts` (the account-data heartbeat that
suppresses notifications on idle devices). `MAX_FUTURE_SKEW_MS` and `MAX_GRACE_MS` are copied into
`static/sw.js`, `MatrixMessagingService.java` and the iOS notification service extension. The copies
must move together: `scripts/check-active-session-sync.mjs` runs in `npm run build` and fails the build
when any of them drifts. `activeSession.test.ts` pins the TypeScript constants.

### Sign-in (`matrix/oauth.ts`, `matrix/sso.ts`, `LoginView.svelte`)

Three ways in, chosen by what the typed homeserver offers (`getLoginOptions` in `client.ts`):

- **Native OAuth 2.0 / OIDC** (MSC3861, the spec's OAuth API), when `/_matrix/client/v1/auth_metadata`
  validates. `oauth.ts` discovers the provider, registers Zam once per (homeserver, redirect URI)
  and caches the client id, then runs authorization-code + PKCE through the SDK's `OAuth2` class.
  `loginWithOAuthCode` exchanges the code, asks `/whoami` who it is, and builds the client with
  `oauthClientId` + `refreshToken` + `onTokenRefresh`, so **the SDK refreshes on M_UNKNOWN_TOKEN
  and revokes both tokens on `logout`** — the app does not implement either. A refresh the provider
  rejects surfaces as the ordinary `SessionLoggedOut` → `handleSessionExpired` path.
- **Legacy SSO** (`sso.ts`): `m.login.sso` redirect, then `m.login.token`. The fallback for servers
  without the OAuth API, and for one whose provider refuses client registration.
- **Password** (`m.login.password`).

Both browser flows share the callback channels in `loginRedirect.ts` (web: same origin; Electron:
local server `/sso-callback` over IPC; Android and iOS: the `moe.crafty.matrix:` deep link) and the same
guard: a random `state` nonce must match the pending attempt (kept in localStorage) before anything
is redeemed; a mismatch leaves the attempt pending, a read URL is never processed twice, and attempts
expire after 30 minutes. OAuth adds the response's `iss` check. There is no OIDC `nonce` because
the Matrix scopes do not request an ID token.

Refresh tokens **rotate**, so every refresh must be persisted or the next restart is signed out:
`createAuthenticatedClient` routes the SDK's `onTokenRefresh` to a single listener
(`setTokenRefreshListener`, registered in `routes/+page.svelte`) that writes the pair onto the
account (`stores/auth.svelte.ts` → `updateAccountTokens`), the service worker and the native mirror.
`getLatestTokens` covers a refresh that lands before a new login has been saved. The account record
carries `oauth: { clientId, issuer }`, `refreshToken` and `accessTokenExpiresAt`; the native session
record (`nativeSessionRecord.ts`) mirrors the client id, issuer and expiry but deliberately **not**
the refresh token, since only the web layer refreshes.

Under OAuth the homeserver no longer owns passwords, devices or deactivation:
`isOAuthSession()` swaps those Settings forms for links to the provider's account management URL
(`getAccountManagementUrl`, https only).

### Multi-account

`stores/accounts.svelte.ts` holds the registry; `utils/scopedStorage.ts` namespaces per-account
keys; each account gets its own rust-crypto database. Switching accounts leaves any active call and
then navigates to `/` with `location.replace`, tearing down the whole module graph — so no
cross-account store state can survive. One account syncs at a time.

### Settings

`AppSettings.svelte` is a thin router over the panels in `components/settings/`. The pure
`settingsNavView()` decides between three shapes — desktop (sidebar + panel), mobile list, and
mobile detail (which owns the `subPage` slot). `utils/roomSettingsNav.ts` is the same pattern with a
permission-dependent tab list.

### Updates

Three runtimes collapse into one `UpdatePhase` union (`utils/updateStatus.ts`): the web build checks
GitHub Releases **on demand** against a build-time-injected version (`initUpdateWatch` is a no-op on
web — there is no background poll), desktop streams `electron-updater` events over IPC, and Android
drives the custom APK plugin. `UpdateBanner.svelte` renders only the actionable phases.

"Automatic updates" lets a background check download what it finds. On a metered connection it only does so
with "Update on metered networks" on (default off); otherwise the update stays `available` and the banner or
toast offers the download. Metered comes from the system: `electron/meteredNetwork.cjs` on desktop (always
unmetered on macOS) and `ApkUpdaterPlugin.isMetered` on Android, where a held download resumes once the
phone is on an unmetered network. An APK downloaded earlier is found again after a restart (`downloadedApk`).

**Desktop web bundles (no reinstall).** The desktop shell serves `build/` from a folder, so a release
that only changes the web UI ships it as a signed bundle (`scripts/build-bundle.mjs` → `zam-bundle.json`

- `.zbundle` on the release). `electron/bundleUpdater.cjs` verifies the ECDSA P-256 manifest
  (`bundleKey.cjs`), checks the SHA-512, unpacks into `userData/web-bundles/<version>`, and the server
  root (`webRoot` in `main.cjs`) switches to it. A bundle only applies to a shell with the same
  fingerprint (`scripts/shell-hash-lib.mjs`: `electron/**`, native sources, Electron version, deps and
  build config, written to `electron/shell-hash.json` by `gen-shell-hash.mjs` before packaging); any
  other release takes the `electron-updater` installer path. Status events carry `kind: "bundle" | "shell"`.
  The renderer applies a downloaded update (reload for a bundle, restart for an installer) through
  `applyDownloadedUpdateWhenIdle` in `stores/updateBanner.svelte.ts`, only when "Automatic updates" is on and
  `canApplyUpdateNow` allows it: never in or ringing for a call, and only with the window out of sight
  or the user idle for `AUTO_AWAY_MS`. A staged bundle is also taken at launch, before any page exists.
  The page confirms each applied bundle with `updates:bundle-ready`; one that never does is banned at the
  next launch. Debug > "Hide update prompts" hides the banner and toast only; checking and auto-apply
  carry on. Flatpak gets bundles too. A release that needs a new shell installs through the Flatpak
  portal's update monitor (`portalFlatpakUpdate.cjs`, decisions in `flatpakShellUpdate.cjs`): `Update` asks the
  user once, then the restart is a portal `Spawn` with LATEST_VERSION, since relaunching inside the sandbox
  runs the old `/app`. The new process gets `--zam-after-update` and waits for the old one's single-instance
  lock instead of handing over. The portal refuses an update that adds sandbox permissions; that one (and any
  Flatpak without the portal) shows "install it with your software center or `flatpak update`".
  The Pages site's `version.json` tells "repo not published yet" from "already installed, restart needed".

**Android web bundles.** Same bundle and rules, in Java: `WebBundlePlugin` (check, download, apply, ready,
setAuto), `WebBundleStore` (staging, rollback, the same state files as desktop) and `WebBundleFormat` (the
archive and ECDSA P-256 check; the key is `WebBundleKey.java`, kept equal to `bundleKey.cjs` by a test).
The shell fingerprint covers the Java, resources, manifest, Gradle files and the dependencies that become
Capacitor plugins (`gen-android-shell-hash.mjs` writes `assets/shell-hash.json` before the build). The
served folder is Capacitor's own: native writes `serverBasePath` and `setServerBasePath` reloads onto it
(Capacitor ignores it after an APK update). A backgrounded app is frozen after about 30 seconds, so nothing
waits for idleness: the check and download run while the app is open, and native applies a staged bundle at
launch (`WebBundleHost.prepareLaunch`, before the WebView exists) or in `handleOnStop`, the moment the app
leaves the screen. It does not apply in or near a call (`CallService`, `TelecomCalls.hasCall`) or when the
stop is the app opening a file picker, camera or browser (`MainActivity.leftForAnotherScreen`). The JVM
tests (`./gradlew :app:testDebugUnitTest`) read a fixture the desktop tooling signed and packed.

### Electron (`electron/main.cjs`)

Serves the static `build/` over a small local HTTP server with SPA fallback, on a **persisted
port** — localStorage is origin-keyed and the session lives there, so a changing port would log the
user out. Single window plus tray with close-to-tray, a single-instance lock, `electron-updater`
with `autoDownload` off behind `updates:*` IPC, and screen-share via `setDisplayMediaRequestHandler`
round-tripped to an in-app picker. `preload.cjs` exposes exactly `window.desktop = { showWindow,
updates, screenShare }`. Plugins' raw sockets run in main through `pluginSockets.cjs` (see "Plugin system").

### Android native

`MatrixMessagingService.java` is a `FirebaseMessagingService` that enriches data-only Sygnal pushes
by calling the homeserver with the credentials `src/lib/nativeSession.ts` mirrors into
SharedPreferences. `ApkUpdaterPlugin.java` is a custom Capacitor plugin that downloads an APK and
hands it to the system installer. `WindowColorPlugin.java` colours the window behind the system bars,
which shows on WebViews before 140: Capacitor keeps the page clear of the bars there.
`MainActivity.java` registers the plugin and routes notification
taps into the web layer.

### iOS native (`ios/`)

A Capacitor 8 project built with Swift Package Manager (no CocoaPods). It has three targets: `App`,
`NotificationService` (a `UNNotificationServiceExtension`) and `ShareExtension`. The IPA is
**sideloaded** (AltStore / SideStore, free Apple ID), so it has no `aps-environment` entitlement and
`ios.yml` strips `NotificationService.appex` from it; the extension only matters for a future store
build. `ios/App/Shared/`
(`AppGroup.swift`, `MatrixSession.swift`) compiles into all three. `ZamViewController.swift` registers
the app's plugins, the iOS counterpart of `MainActivity.java`. Layout, build and signing are in
`ios/README.md`.

- **Storage.** The web layer writes the session, account and notification settings through
  `@capacitor/preferences` (`UserDefaults.standard`, `CapacitorStorage.` prefix).
  `AppDelegate.mirrorSharedPreferences` copies `AppGroup.mirroredKeys` into the App Group defaults,
  which the extensions read. The App Group id is read from `ALTAppGroups` in Info.plist, so a
  re-signed AltStore or SideStore build works.
- **Push.** A sideloaded app gets no APNs pushes, so `initPush` takes `initIosSideloadPush`
  (`push.ts`) and the user picks a provider in Settings -> Notifications
  (`src/lib/utils/iosSideloadPush.ts`, stored under `zam_ios_sideload_push`):
    - **Bark** / **ntfy**: an HTTP pusher (app id `moe.crafty.matrix.ios.bark` / `.ios.ntfy`, pushkey =
      the user's Bark or ntfy URL, `format: event_id_only` unless the user turns on "send unencrypted
      through the gateway"). Sygnal's `zam_relay_pushkin.py` turns the Matrix push into a Bark or ntfy
      request. With `event_id_only` the banner is generic ("New message" / "Incoming call"); with
      content it shows sender, room and text (encrypted rooms still "Encrypted message", and
      `zam_hide_body` drops the text). Bark gets `call=1` + `level=timeSensitive` for calls (a 30 s
      ringtone) and `id` / `delete` per room; ntfy gets `Priority: urgent` for calls and one
      `X-Sequence-ID` per room and account, cleared with `PUT /<topic>/<seq>/clear` when the room is
      read. The tap opens `moe.crafty.matrix://open?room&event&tag[&call=1]`; `tag` names the
      account (the registry's push tag), and `handleZamDeepLink` in `AppShell.svelte` switches to it.
    - **Push PWA** (`apns-pwa/`, `https://zam.crafty.moe/apns_pwa/`): a Home Screen web app that is
      its own Matrix device with a Web Push pusher (`moe.crafty.matrix.webpush`). Its service worker
      decrypts with the key backup and shows real previews; a tap hands off to the app with
      `moe.crafty.matrix://open?...&account=`.
      The notification permission (asked once a mode is picked) only covers what Zam shows itself: the
      icon badge (`AppBadgePlugin.swift`, since WKWebView has no Badging API).
- **Notification actions.** `NotificationActions.swift` registers message, invite and call
  categories. They apply to notifications Zam posts itself (the stripped extension's); Bark, ntfy and
  PWA notifications belong to those apps and carry no Zam actions.
- **Share.** `ShareExtension` stages shared text, URLs and files in the App Group `ShareInbox`.
  `ShareInbox.swift` moves the files into `tmp/SharedIncoming` and calls `window.__matrixShare` when the
  app becomes active.
- **Calls.** CallKit runs in `CallServicePlugin.swift`. There is no PushKit VoIP ringing: incoming
  calls arrive as time-sensitive notifications, and CallKit rings only while the app is in the
  background.
- **Proxy.** `ProxyPlugin` needs iOS 17 (`WKWebsiteDataStore.proxyConfigurations`). Below 17 the
  settings are stored and the proxy reports "Proxy needs iOS 17 or later".
- **Not on iOS.** Screen share, UnifiedPush, APK and web-bundle updates, the Android-only plugins, and
  native code inside Zam plugins (`PluginNative`).
- **Build and CI.** `npx cap sync ios`, then open `ios/App/App.xcodeproj`. New Swift files must be added
  to their target in Xcode. `.github/workflows/ios.yml` builds an unsigned IPA on macOS, ad-hoc signs
  each target with its entitlements and packages `Zam-<version>.ipa`. `release.yml` calls it only for a
  release whose native iOS code changed since the last release with an IPA
  (`scripts/reusable-ios-release.mjs`). Otherwise `ios-repack` puts the new web build and version into
  that IPA on Linux (`scripts/repack-ios-ipa.py`). Neither is a release gate. The macOS DMG is also
  built on Linux (`scripts/build-mac-on-linux.mjs`). The `altstore` job writes
  `altstore/source.json` and the `pages` job publishes it at `<pages>/altstore/source.json`.
- **APNs needs a store build.** Sideloaded builds are re-signed under the installer's team, so APNs
  pushes sent by the project's Sygnal cannot reach them, hence Bark / ntfy / the push PWA. The APNs
  code (`apnsPayload`, the extension) stays for a store or TestFlight build.

### Live location and polls

Live location is MSC3672 beacons with throttled publishes and expiry timers
(`stores/liveLocation.svelte.ts`, `utils/liveLocation.ts`), rendered on real Leaflet maps
(`LocationMap.svelte`, `LiveLocationMapView.svelte`). Polls are MSC3381, parsed and tallied by the
pure `utils/pollContent.ts`, which accepts both stable and unstable poll event names on read.

### Widgets

Room widgets are iframes an app attaches to a room (custom apps, Jitsi, etherpad). The state is
`im.vector.modular.widgets` or `m.widget`, keyed by widget id; `utils/widgets.ts` parses it, drops
the Element Call types (`m.call`, `io.element.call`, `org.matrix.msc3401.call`) because Zam has
native MatrixRTC calls, and de-duplicates the two state types (`m.widget` wins). Both types are in
`SLIDING_ROOM_STATE` for the open room only.

The iframe URL is built by `buildWidgetUrl`, which fills the `$matrix_*` and `$org.matrix.msc*`
template variables and the widget's own data keys, then sets `widgetId` and `parentUrl`.

Consent and capabilities: opening a widget asks the user to load it. The widget then asks for
capabilities, and the driver in `matrix/widgetHost.ts` offers only those it supports (unsupported
capabilities, if any, are filtered out before the prompt; delayed and sticky events, RTC
transports, LiveKit tokens and delegated delayed leave under MSC4533, and room account data are
all supported). OpenID identity is a separate yes or no. Approvals are kept per room, widget id and raw
URL in scoped storage (`stores/widgets.svelte.ts`, key `zam_widget_approvals`), so a changed URL
asks again. The driver defaults to the viewed room. Other rooms are reached only through MSC2762
timeline capabilities (`timeline:<roomId>` or `timeline:*`): events from every joined room are fed
to the widget API, which filters them per capability, and `*` in a request expands to the joined
rooms. A widget's state read goes to the server only for the viewed room and rooms the request
names or an explicit timeline capability covers; rooms reached only through `*` answer from local
room state, with no request. Server state reads run at most four at a time per widget. Anything
else the driver cannot do is refused.

The iframe sandbox must not get same-origin with allow-scripts. `isUnsafeWidgetUrl` refuses any
non-http(s) URL and any URL on the app's own origin, so a widget can never run as the app.

**Widget windows and surfaces.** A widget can go full screen (the panel's wrapper element), pop
out, or float in picture-in-picture (`stores/widgetWindows.svelte.ts`). On the web the window mounts
a new `WidgetFrame`, so the widget reloads: a browser always reloads an iframe moved into another
document. The desktop app keeps it running instead. There each panel or window widget is a
_surface_ (`stores/widgetSurfaces.svelte.ts`, `electron/widgetSurfaces.cjs`): the page opens a blank
child window named `zam-widget-surface-N`, which main creates as a `WebContentsView`, and mounts the
whole `WidgetFrame` (consent cards, iframe, dialogs) into its document. `WidgetSurfaceSlot` lays the
view over itself, in the panel or in the widget window, and moving the view between windows keeps
its document. The widget API still runs in the main window: the surface forwards the frame's
messages there and posts the app's messages through the relay script (`utils/widgetFrameRelay.ts`).
The view is native, so it covers anything the page draws over the slot; the slot hit-tests a grid
of points and, while something covers it, shows a still refreshed a few times a second in place of
the view. The view is then _parked_, not removed: same size, only its top-left pixel inside the
window's bottom-right corner. A removed, hidden or wholly off-window view gets no frames, so a game
would freeze while its audio ran on, and `capturePage` on a removed view never settles. A surface
lives while a slot claims it, plus a short grace for the move between slots.

### Plugin system

A first-party plugin subsystem (`src/lib/plugins/`). Plugins are **full-trust JavaScript** — they
run with the same privileges as app code, an Obsidian-style trust model where the safety story is
**consent before code**, not a sandbox. A plugin is a module exporting `onload(zam)` and an optional
`onunload()`; it is written against the **`zam` host API** and never imports `client.ts`,
`localStorage`, or `matrix-js-sdk` directly.

**The interop rule is absolute.** Zam must render everything any Matrix client can send with **zero
plugins installed**. Nothing that _displays_ an inbound event or msgtype (`m.room.message` of any
kind, `m.sticker`, `m.poll`, `m.location`, voice, reactions) may be gated behind a plugin. Only
sender-side / compose UI, local enhancements that degrade gracefully, and non-message tools are
pluginable. The emoji, GIF, and sticker pickers are **core composer UI** that mount app-internal
Svelte components, not plugins. The plugin system's extension points — `zam.composer.addButton`,
`zam.ui.openPopover`, `zam.composer.insertText`, `zam.matrix.sendImage` and `sendSticker` — remain
available for third-party plugins to use; the app's own pickers just don't route through them.

**The `zam` host API.** `types.ts` is the full contract; `hostApi.ts` builds a per-plugin instance.
It is grouped into namespaces: `commands` (slash commands), `composer` (buttons, "+" actions,
`startReply` / `startEdit` / `insertText`), `messages` (outgoing text and content transforms, `transformOutgoingFile`
for attachments, which `pluginBoot.ts` hands to `media.ts` through `setOutgoingFileTransform`,
double-tap handlers, action-menu items, decorators, custom embeds, `registerRenderer` for custom
event types and msgtypes), `room` (header buttons, room settings tabs), `gifs` (`registerProvider`: a GIF picker tab fed by the plugin), `rooms` (room list context
menu, and mention badges: `addMentionBadge` counts unread mentions that match a predicate on a colored badge beside the red count, `messages:read` capability; see `mentionBadges.ts`), `members` (member list decorations, profile card buttons and sections), `navigation` (the
viewed room, `openRoom`), `dom` (see below), `shortcuts` (global hotkeys, conflict-checked against
core), `ui` (`openPopover` with an optional accessible `label`, `registerPanel` / `openPanel`,
full-window overlays, app settings pages, `notify`), `events` (a read-only bus with typed payloads,
`PluginEventMap`; encrypted events are handed over once they decrypt), `matrix` (a curated,
boundary-preserving slice of `client.ts` — `sendMessage` [2-arg], `sendEvent` (custom non-state
types), `sendMedia` (encrypts in encrypted rooms), `sendImage` (plaintext only), `sendSticker`,
`react`, state and account data reads and writes (minus the types Zam's own settings, moderation and
crypto own), profiles, presence, and plain room/member/event summaries, never live SDK objects),
`ringtones` (incoming-call ringtones: a looping audio `src` or `start`/`stop` callbacks, shown in
the Ringing picker and falling back to the built-in tone on failure; `audio/ringtoneChoice.ts`),
`call` (`registerTransport`: a call transport beside the SFU and the mesh, see "Call transports"),
`network` (raw sockets, desktop, Android and iOS, see "Raw sockets"), `storage` (per-plugin namespaced key/value), `settings` (schema-driven, see
below), and `unsafe` (`getClient()` — the escape hatch). The curated `matrix` API is a
stability/ergonomics layer and a seam for a future sandbox, not a security cage.
**`zam.unsafe.getClient()`** hands a plugin the live matrix-js-sdk client instance for anything the
curated API doesn't cover, with the plugin owning the stability and safety risk.
**`zam.frames.inject({ urlPrefixes, script, referrer })`** (desktop, "frames" capability) is for
the window's iframes whose URL matches, such as the YouTube player: the renderer hands the rule
to main (`electron/pluginFrames.cjs`), which sends `referrer` as the frame's Referer
(`webRequest.onBeforeSendHeaders`, subframe loads of the main window only) and runs `script` on
each frame's `dom-ready` through `WebFrameMain.executeJavaScript`, as Vencord's native hooks do.
The same listener gives YouTube players the Referer `https://localhost/` when no plugin set one,
because YouTube refuses label videos embedded on a bare address like `http://127.0.0.1:<port>/`. Every `register` /
`add` / `on` returns a **`Disposable`**, and the host tracks all of a plugin's disposables so
disabling it removes exactly its contributions.

**Zam's DOM for plugins** (`pluginDom.ts`). Plugins run in the page, so they could always reach
the DOM; `zam.dom` gives them hooks that don't change with styling: `data-zam-region` on the app's
named parts (app, space-sidebar, room-list, room-header, timeline, composer, member-list),
`data-event-id` / `data-sender` on message rows, `data-user-id` on member rows, `data-room-id` on
room rows. `observe(selector, {added})` runs one shared MutationObserver, scanned once per frame;
`style(el, props)` remembers what it overwrote and restores it on dispose or unload. Plugins must
not remove or move Svelte-owned nodes. A custom-type renderer may only take types Zam has no view
of its own for (`pluginRenderers.ts`); `client.ts` lets those types into the timeline through
`setPluginTimelineTypes`, set by `pluginBoot.ts`, so the dependency still runs one way.

**The registry** (`registry.ts` plus `stores/plugins.svelte.ts`) is a reactive `$state` store keyed
per plugin, with one array per extension point — commands, composer buttons and actions, message
actions, mention badges, decorators, embeds, GIF providers, header buttons, shortcuts, panels, outgoing text and content
transforms, double-tap handlers, event subscriptions — plus a mutation tick. Core UI reads
`[...core, ...pluginRegistry.x]` and re-derives on the tick. **Core always wins on a conflict**: a
full-trust plugin can never shadow `/ban` or a reserved hotkey, because the merge drops the colliding
plugin entry.

**Two load paths** (`loader.ts` plus `pluginBoot.ts`). Built-in plugins live in
`src/lib/plugins/builtins/` and register directly — the loader just calls the in-app module's
`onload`. Repo plugins are fetched from GitHub (`fetch` the bundle text from `raw.githubusercontent
.com` → wrap it in a `Blob` → `import(blobUrl)` → `onload`), which needs **no CSP change** because
`blob:` is already in `script-src`.

**Repo plugins are pinned to a commit.** Install and update resolve the repo branch to a commit SHA
through the unauthenticated GitHub commits API (`repo.ts` `commitShaApiUrl`) only as a fallback. On the desktop shell (`electron/gitRefs.cjs`) and Android (`GitRefsPlugin.java`) the branch is read from git's smart-HTTP ref advertisement (`github.com/<owner>/<repo>.git/info/refs`, parsed by `gitRefs.ts`), which the REST rate limit does not cover; `commitSha.ts` caches it per repo for 60 seconds. A dev API override or the web build uses the API. Install then fetches
the manifest and bundle at that SHA; update also fetches the index at it. (Install still reads the
entry path from the Browse index at the branch head, so a moved path fails closed with a 404.) If the SHA can't be resolved, the install or update fails with a
visible error; it never falls back to the branch head. The SHA is stored with the installed record
and synced with it (`pluginSync.ts`), so another device installs the same commit. `pinnedFileUrl` is
the only URL builder for plugin files and rejects unsafe paths (`..`, absolute, scheme). Fetched
bundles are cached in IndexedDB (`bundleCache.ts`, one row per plugin id); a row is reused only when
its version matches and it was cached at the pinned SHA (or is a legacy row with no SHA). When a fetch at the pin fails
(offline, 404), only a row cached at that SHA, or a legacy row, may stand in (`isCacheFallbackAllowed`;
version not checked). A cache miss refetches the same SHA, so with auto-update off the code is frozen. Only an
update moves the SHA. A record installed before pinning resolves the branch once on the next boot and
is frozen from then on (`pluginPin.ts` `decideRepoLoad`); if that resolve fails it keeps using its
cached bundle, and with no cache it loads nothing and shows "needs update". A repo plugin whose
`manifest.id` doesn't match its index entry, or collides with a built-in or another repo's plugin, is
refused (`checkInstallId`). Every load, `onload` and `onunload` is
wrapped in try/catch: a throwing plugin is auto-disabled and flagged, never fatal to boot. Boot runs
after login/sync (`initPlugins`), built-ins first, loading only the enabled set.

**State and sync.** Per-device state lives in `localStorage["zam_plugins"]` (`pluginPersist.ts` —
which plugins are installed and enabled, their source and repo ref, cached manifest, auto-update
flag); per-plugin settings live under their own namespaced key (`pluginSettingsStore.ts`). There is
**no background sync**. A manual "Sync plugins" button pushes and pulls the enabled list and settings
through Matrix account data (`moe.crafty.matrix.plugins`, `pluginSync.ts`). A pull is **two-step
consent**: it shows a summary of what would be enabled, disabled or changed, and never fetches or runs
a repo plugin that isn't already installed on this device.

**Settings are schema-driven** (`settingsSchema.ts`, `settingsForm.ts`). A plugin declares fields —
`toggle`, `text`, `number`, `select`, and a **`list`** of records — and the Manager renders a
consistent form (`PluginSettingsForm.svelte`, reached from the gear button). Labels and values render
as escaped text.

**Call transports** (`call/pluginTransport.ts`, `zam.call.registerTransport`, capability
`call:transport`). A plugin carries call media over its own network (I2P, Tor, an overlay) beside the
SFU and the mesh. Zam keeps capture, playback, the call screen, mutes and speaking indicators; the
plugin moves the media. A factory (`PluginCallTransportFactory`: `id`, `label`,
`privacy: { exposesIp, thirdParty }`, optional `use(ctx)` and `describe(ctx)`, and `create(ctx)`) is
registered once. Registering throws on a duplicate or invalid id, and applies from the next call
joined (or the current call's next membership change).

- **Publishing.** When joining, Zam asks `use({ roomId })` of each registered factory in order. The
  first that answers `true` gets the consent dialog, which shows its label and `privacy`. Allow: we
  publish on it and not on the SFU, and our membership names it with
  `type: "moe.crafty.zam.plugin_transport"`, `plugin`, `transport`, `device_id`, and `data` (what
  `describe()` returned, at most 2 KiB as JSON). Our microphone, camera and screen share are passed
  in through `ctx.local.publications()`. Deny: we join on the SFU as usual. Cancel: we don't join.
- **Receiving.** Members whose membership picks the transport are passed to the instance with
  `setMembers`. The first time a call needs one of them over a plugin transport, Zam asks once per
  call. Allow: the plugin's instance is made with `create(ctx)`, lazily, after that answer. Deny: no
  instance, and that member is not heard.
- **Media in.** `ctx.remote.addTrack(identity, { source, track })` takes any live `MediaStreamTrack`,
  one per source per peer (adding the same source again replaces it). It is shown and played like any
  other participant's track: tiles, volume, mute and speaking indicators. The returned handle's
  `enabled` says whether the user wants that video, so the plugin can stop asking for it.
- **Signalling.** `ctx.signalling.send(peer, content)` and `onMessage` carry JSON content as
  Olm-encrypted to-device messages of type `moe.crafty.zam.plugin_transport.signal`, capped at 32 KiB.
  The envelope carries the room, call slot, plugin and transport, and the receiver drops anything
  whose sender device is not the member's claimed device.
- **Call data.** Call data goes where our media goes: when we publish on a plugin transport that
  implements `sendData`, our data packets (the soundboard and other core topics, and
  `zam.call.sendData`) go over it as opaque frames (`encodePluginTransportData`: version, topic,
  payload), and frames a peer's plugin hands to `ctx.remote.deliverData` reach the call like LiveKit or
  mesh data. Data tracks (`publishDataTrack`) do not travel over plugin transports.
- **Lifetime.** An instance lives for one call. It closes when the call ends, when its factory is
  unregistered (`onPluginTransportsChange` re-syncs the call), or when the plugin unloads. A `create`
  that throws shows a notice, and the call goes on without it.

**Raw sockets** (`pluginSockets.ts`, `socketRules.ts`, `electron/pluginSockets.cjs`, `zam.network`,
capability `sockets`). Desktop, Android and iOS only (Android: `PluginSocketsPlugin.java`, iOS:
`PluginSocketsPlugin.swift`, bytes as base64,
events as `socketEvent`, sockets closed when a page starts or the activity is destroyed): on the web
`zam.network.available()` is false, and `connectTcp` and `openUdp` throw. The manifest's `sockets` lists the endpoints a plugin may reach, as `tcp:HOST:PORT` or
`udp:HOST:PORT`, with `*` for any host or port (for example `tcp:127.0.0.1:7656`, `udp:*:*`,
`tcp:[::1]:443`). The manifest parser rejects malformed entries. The page checks every connect, send
and inbound datagram against those rules (`socketAllowed`) before it reaches the bridge, and datagrams
from unlisted endpoints never reach the plugin. Main (`electron/pluginSockets.cjs`, IPC
`plugin-sockets:*`) opens the connection or socket, checks only that the request is well formed, limits
a plugin to 64 sockets, and ties each socket to the page that opened it. Sockets close when the plugin
unloads (`closeAll`), and main closes a page's sockets on navigation, renderer crash or window close.
The rules are disclosure, not a sandbox: plugins are full-trust page code and can call the bridge
without the check.

**Host-rendered plugin HTML is sanitized.** A plugin builds its own DOM inside `ui`, panel and
popover mounts — that is the plugin's own responsibility under the full-trust model — but anywhere
Zam renders HTML _on a plugin's behalf_ it passes through `sanitizeMatrixHtml`: custom-embed markup
via `embeds.ts` `mountEmbed` (`el.innerHTML = sanitizeMatrixHtml(markup)`), and message decorators
render as escaped text, never `{@html}`. Plugin popovers claim a `plugin-popover` modal slot and
plugin room-panels a `plugin` sidebar slot, sharing the UI slot system like core UI.

**The Manager UI** is the "Plugins" settings tab (`PluginsSettings.svelte`): Installed (enable
toggle, gear, update badge, remove), Browse (per-repo `index.json` listings plus Install), Repos (the
official repo, non-removable, plus user-added repos behind a third-party consent warning), and
Actions (Sync, a Disable-all kill switch, and the auto-update toggle).

**Built-in plugins** (`builtins/`, all default-enabled): `zam.slash-fun` (the novelty text-transform
commands `/me`, `/shrug`, `/spoiler`, …), `zam.double-tap-reply` (double-tap a message to reply, edit
or react per its settings; it registers its gesture handler only while an action is configured, so
default word-selection is preserved), and `zam.text-replacer` (user-configured outgoing text
substitutions).

## Security

- **Untrusted HTML must be sanitized.** Other users' `formatted_body` and reaction keys are
  rendered with `{@html}`; route everything through `sanitizeMatrixHtml()` (DOMPurify with a Matrix
  allowlist) and never `{@html}` a raw reaction key. The plain-text path is safe only because it
  escapes before converting — keep that invariant.
- **A production-only CSP** (`svelte.config.js`) is the backstop. The load-bearing directive is
  `script-src` without `unsafe-inline`. It is applied at build time only, so a dev-server test
  proves nothing about it.
- Never interpolate remote event content into a style string.

## Testing

Vitest under jsdom, with the Svelte plugin loaded so `.svelte.ts` rune stores compile — which means
**stores are unit-testable**, not just plain utils. Tests are colocated as `<name>.test.ts` next to
the module.

The house rule is visible in the ratio: `src/lib/utils/` is overwhelmingly pure modules each with
its own test file, and there are **no component tests at all**. **Extract the logic out of
components and `client.ts` into a pure util, TDD it there, and verify the SDK/UI wiring live.** A
consequence worth naming: component _wiring_ is unproven by the suite, so a mutation to a `.svelte`
file can leave every test green.

## Build & deploy

- `npm run dev` — Vite dev server. `npm run dev:https` serves over HTTPS on 5443, which is what
  service-worker and web-push work needs.
- `npm run build` — static output in `build/`. Deploy anywhere; SPA fallback is **`index.html`**
  (e.g. nginx `try_files $uri $uri/ /index.html;`). This is also the only place the CSP is applied.
- Runtime deployment settings: the web build fetches `/config.json` in the client `init` hook
  (`src/hooks.client.ts`, `src/lib/runtimeConfig.ts`; cached copy first, refreshed in the
  background), before any route module is imported. Getters in `config.ts`, `webPush.ts`,
  `klipy.ts` and `update.ts` prefer it over the build-time defaults. Its `appearance` object
  (`appearanceDefaults.ts`) supplies `settings.svelte.ts` with fallbacks for settings nobody has
  stored; `customizationSnapshot()` leaves those out so they never sync as the user's choice. `home_links` (`homeLinks.ts`) are shown by `HomeLandingPanel`. Electron/Capacitor never read it. `Dockerfile` + `docker/` package the build with
  nginx; the release workflow's `docker` job pushes it to GHCR. See `SELF_HOSTING.md`.
- `npm run check` — svelte-check. `npm run test` — Vitest, run-once. `npm run format` — Prettier.
- `npm run lint` — `prettier --check .` (no ESLint). It must pass. `.prettierignore` excludes the
  local, untracked dirs.
- CI (`.github/workflows/release.yml`): a `verify` job runs `check`, `test` and `lint`; the Android
  and desktop build jobs need it to pass.
- Android: `npx cap sync android`, then build in Android Studio (`webDir` → `build/`).
- iOS: `npx cap sync ios`, then open `ios/App/App.xcodeproj` in Xcode (see "iOS native").
- Desktop: `npm run electron:build` (electron-builder).

## Conventions for continuing development

1. **Add SDK capabilities as thin wrappers in `client.ts`.** Components import SDK _types_ only.
   Crypto goes in `crypto.ts`.
2. **Subscribe via the `on*` helpers** and always call the returned unsubscribe in teardown.
3. **When an SDK object mutates in place, bump a tick** and read it inside the relevant `$derived`.
4. **Re-check ownership after every await** in long-lived async work — the captured client
   reference for SDK work, a destroyed flag or a generation counter for component-scoped work
   (media capture especially).
5. **New popups/panels go through the slot system** and render from the slot — no ad-hoc `showX`
   booleans. Pass a `close` that resets your local data, and release with the `*IfOwner` helpers.
6. **New global keyboard shortcuts go in `onWindowKeydown`** in `AppShell.svelte`, not in
   components.
7. **Overlays that could be clipped use `<Portal>`**; desktop popovers use the local `positionMenu`
   action (currently duplicated in the three context-menu components); touch context menus render
   as bottom sheets.
8. **Never call an SDK send/receipt function unguarded inside a tracked `$effect`.** They
   synchronously synthesize local echo and fire app-level listeners, so listener reads become the
   effect's dependencies while listener writes retrigger it — `effect_update_depth_exceeded`, which
   freezes the whole component. Wrap in `untrack()` _and_ make the call idempotent.
9. **Failures must surface.** Optimistic UI updates roll back on rejection, and the error goes to
   the toast store. Never let a rejected write leave the UI claiming success.
10. **Extract pure logic to `utils/` with a test**; keep components about rendering.
11. **Text that names the browser needs a second version.** Add a `<key>.app` string and look it up
    with `tForPlatform`; the Android, iOS and desktop apps show that one.
12. **Svelte 5 only** — `$state`/`$derived`/`$effect`, no `svelte/store`. `{@const}` must be an
    immediate child of a block, not of a plain element.
13. **The timeline is a plain chronological flex column** — DOM order is visual order. Do not
    reintroduce `flex-col-reverse`; it breaks cross-message text selection.
14. **Plugins extend, never gate.** New optional or compose-side behaviour can be a plugin, but
    never gate the _rendering_ of any inbound event or msgtype behind one — Zam displays everything
    with zero plugins installed. Plugins call the `zam` host API only; only `hostApi.ts` and
    `pluginBoot.ts` reach `client.ts`, and any plugin HTML the host renders goes through
    `sanitizeMatrixHtml`. See "Plugin system".

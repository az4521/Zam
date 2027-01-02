# The SDK boundary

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
  At most three attached files upload at once (`mediaLane.ts`); a sent file goes ahead of files that
  are only attached and may be the fourth. Thumbnails upload beside the files, one at a time. If only
  the thumbnail fails, the file is sent without it. A finished upload is kept until its event is sent,
  so a send that failed or was cancelled does not upload the file again.
- **`src/lib/matrix/mediaUpload.ts`** — `uploadToMediaRepo`, the request behind every upload the app
  makes (the SDK's crypto uploads key bundles itself). It copies the SDK's `uploadContent`, token
  refresh included, but waits up to 10 minutes for the answer once all bytes are sent, where the SDK
  aborts after 30 seconds. `mediaUploadsInFlight()` counts its uploads, because the SDK's
  `getCurrentUploads()` does not see them. Never call `client.uploadContent` directly.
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
- **`src/lib/matrix/contextTimeline.ts`** — puts a `/context` response into a private timeline set
  and builds the window on it. `loadContextWindow` in `client.ts` sends the request: one per jump
  or unread room, where the SDK's own would fetch the target alone. Threads in the window start
  only once it is shown (`showContextWindow`), because each start sends further requests.
- **`src/lib/matrix/widgetHost.ts`** — the Matrix widget host. It runs the matrix-widget-api
  `ClientWidgetApi` for one room's widget, feeds it live events, and reads and writes the
  `im.vector.modular.widgets` / `m.widget` room state. See [Widgets](widgets.md).
- **`src/lib/matrix/pluginHost.ts`** — the plugin host bridge. Exports `sendEventContent`
  (also the core composer's send path), `getPlugin*`, `uploadPluginMedia`, `sendPluginMedia` and `sendPluginSticker`, `redactOwnEvent`,
  plugin sync persistence, and the upload-to-send owner guard. Plugins never touch these modules themselves; they call the `zam` host API,
  and only `plugins/hostApi.ts` (per plugin) and `plugins/pluginBoot.ts` (host-level account-data
  sync) translate it into `pluginHost.ts` and `client.ts` wrappers. `client.ts` imports nothing
  from `plugins/`, so the dependency runs one way. See [Plugin system](plugins.md).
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

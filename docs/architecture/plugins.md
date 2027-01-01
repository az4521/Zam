# Plugin system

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
`addTweetHosts` for more hosts whose status links get a tweet card,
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
crypto own), profiles (`getCachedProfile` / `onProfileChange` share the app's on-disk extended
profile cache, so plugins need not fetch and cache profiles themselves), presence, `getOpenIdToken` (`openid` capability: a short-lived token that
proves the user's Matrix ID to a server, so plugins need not reach for `unsafe`), and plain
room/member/event summaries, never live SDK objects),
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
transforms, tweet hosts, double-tap handlers, event subscriptions — plus a mutation tick. Core UI reads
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

**Hosted plugins** (`hostedPlugins.ts`, `syncHostedPlugins` in `pluginBoot.ts`, web build only:
`readsRuntimeConfig()`). The server's owner drops folders or zips into `/plugins/` next to
`index.html` ([SELF_HOSTING.md](../../SELF_HOSTING.md#plugins)). Names come from the server's
directory listing (nginx or Caddy JSON, or HTML), else from `plugins/index.json`. Boot starts the
stored copies first, then scans the folder and installs, updates or removes with source `hosted`.
There is no consent step: that server already serves the app's own code. They are on by default; the
user's off switch is kept in `zam_plugins`, even while the plugin is gone from the server (an entry
with no manifest). A copy from a repo or a local folder wins over the hosted one. A folder's assets
are fetched on demand and checked against the manifest; a zip's are stored on the device like a local
plugin's, and the zip is read again only when its ETag / Last-Modified changes. A scan the server
could not answer (offline, 5xx) changes nothing, and a plugin whose files can't be read keeps its
previous version. Hosted plugins are left out of plugin sync.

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

**HTTP requests** (`pluginFetch.ts`, `fetchRules.ts`, `electron/pluginFetch.cjs`,
`zam.network.fetch`, capability `fetch`). On the desktop, main makes the request with `net.request`
(IPC `plugin-fetch:open`, `read`, `cancel`), so CORS does not apply and the user's proxy, the HTTP
cache and pooled connections do. The page gets a normal `Response` and pulls its body chunk by chunk.
Session cookies are neither sent nor kept. The manifest's `fetch` lists the sites a plugin may reach
(`https://example.org`, `https://*.example.org`, `https://*`, `http://127.0.0.1:8080`); `*` never
matches an IP address or localhost. Main returns redirects instead of following them, and the page
checks each target against the list first. Main limits a plugin to 64 requests and ends a page's
requests when the page goes away; unloading the plugin aborts its own. Everywhere else
`fetchAvailable()` is false and `fetch` is the browser's, CORS included (its redirects are not
checked). Like `sockets`, the list is disclosure, not a sandbox.

**Host-rendered plugin HTML is sanitized.** A plugin builds its own DOM inside `ui`, panel and
popover mounts — that is the plugin's own responsibility under the full-trust model — but anywhere
Zam renders HTML _on a plugin's behalf_ it passes through `sanitizeMatrixHtml`: custom-embed markup
via `embeds.ts` `mountEmbed` (`el.innerHTML = sanitizeMatrixHtml(markup)`), and message decorators
render as escaped text, never `{@html}`. Plugin popovers claim a `plugin-popover` modal slot and
plugin room-panels a `plugin` sidebar slot, sharing the UI slot system like core UI.

**Repos on other servers.** A repo can also live on a Forgejo or Gitea server: the Repos tab's
GitHub / Custom choice takes its https URL (`https://host/owner/repo`, `@branch` or
`/src/branch/<branch>` for another branch). `normalizeRepoRef` sets `host` for any server that isn't
github.com, and every URL then goes through that server's API: `rawUrl` and `pinnedFileUrl` use
`/api/v1/repos/<owner>/<repo>/raw/<path>?ref=<branch or sha>`, and `commitSha.ts` reads the branch
head from `/api/v1/repos/<owner>/<repo>/branches/<branch>` (`commit.id`), never the native git ref
fetchers, which read GitHub only. Pinning, the index format and the SHA-256 checks are the same as
on GitHub. The server has to allow cross-origin requests (Forgejo/Gitea `[cors] ENABLED = true`),
because the page fetches from it directly; when it doesn't, `fetchRepoIndex` says so. A repo's key
(`repoKey`) and saved ref (`formatRepoRef`) start with `https://<host>/`, so the same owner/repo on
two servers stays apart. Plugins with native code (`zam.native`) are not offered from these repos:
the native side downloads from GitHub only. Widgets installed from these repos are not checked for
updates (`findRepoWidgetUpdate`): a widget's source is room state, and the check would show the IP
address of whoever opens the widget panel to any server named there.

**The Manager UI** is the "Plugins" settings tab (`PluginsSettings.svelte`): Installed (enable
toggle, gear, update badge, remove), Browse (per-repo `index.json` listings plus Install), Repos (the
official repo, non-removable, plus user-added repos on GitHub or a custom server behind a
third-party consent warning), and
Actions (Sync, a Disable-all kill switch, and the auto-update toggle).

**Built-in plugins** (`builtins/`, all default-enabled): `zam.slash-fun` (the novelty text-transform
commands `/me`, `/shrug`, `/spoiler`, …), `zam.double-tap-reply` (double-tap a message to reply, edit
or react per its settings; it registers its gesture handler only while an action is configured, so
default word-selection is preserved), and `zam.text-replacer` (user-configured outgoing text
substitutions).

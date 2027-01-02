# Widgets

Room widgets are iframes an app attaches to a room (custom apps, Jitsi, etherpad). The state is
`im.vector.modular.widgets` or `m.widget`, keyed by widget id; `utils/widgets.ts` parses it, drops
the Element Call types (`m.call`, `io.element.call`, `org.matrix.msc3401.call`) because Zam has
native MatrixRTC calls, and de-duplicates the two state types (`m.widget` wins). Both types are in
`SLIDING_ROOM_STATE` for the open room only.

The iframe URL is built by `buildWidgetUrl`, which fills the `$matrix_*` and `$org.matrix.msc*`
template variables and the widget's own data keys, then sets `widgetId` and `parentUrl`.

The HTML of the last few bundle widgets opened is kept in memory (`loadWidgetBundleHtml`), so opening one
again needs no download.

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
room state, with no request. Anything else the driver cannot do is refused.

Timeline reads go past the loaded events through `/messages` (`backfillTimeline` in `widgetHost.ts`),
without adding anything to the room's timeline. One read receives at most 12,500 events and starts no
page after 6 s; it returns the newest matches without a gap, and the next read goes on where it stopped.
(Not across a gap: when more new events than one read receives lie above the cached ones, each read
starts from the top until a longer one replaces them.)
What was read stays in memory (`utils/widgetHistoryCache.ts`), so a later read asks only for what is
newer than the cached events, normally one request. In an encrypted room the server cannot filter by
the real type, so all reads share one history of every type but a few frequent plain ones
(`SHARED_HISTORY_SKIPS`, which have a history per type). The shared history ends where the room was
encrypted; below that the server filters by type again. Reads of one history take turns.

A history holds 10,000 events, all histories together 20,000. When one is full, chat messages make room
for a widget's own events. Each shortened kind of event (a _bucket_) gets a _floor_: the cache is
complete for it down to there, and a read that wants more continues from the floor's page token without
storing the result. Events the client cannot decrypt are never passed to a widget; when keys arrive
after some of them were dropped, the history is read again from the start.

State reads from the server (`utils/widgetStateQuery.ts`) ask for the wanted types only, because
`GET /state` returns every member of the room. The reads of one tick, from all widgets, go out as one
sliding sync request with its own `conn_id` (`readStateOnce` in `slidingSync.ts`), on classic sync
accounts too, and one such request runs at a time. An answer is shared for 2 s, or until a widget
sends state to that room. Each room is also asked for its `m.room.create`: an answer without it says
nothing about the room, and is never passed on as "no such state", which once made NeoBoard
overwrite a board. Such a room, a failed request and a server without sliding sync fall back to
`GET /state`, at most four at a time, and then to local state.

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

**Leaving full screen.** `WidgetFrame` draws the exit button itself (`exitFullscreen` prop), in a bar
above the widget so it never covers the widget's own controls, because a
surface's view covers anything the panel draws. Escape pressed in the widget's iframe reaches neither
the page nor the surface's document, so `widgetSurfaces.cjs` catches it with `before-input-event`. F11 or a
maximise takes only the window out of full screen; `fullscreenSync.cjs` makes the page follow, or the
widget would go on filling a window with its title bar back.

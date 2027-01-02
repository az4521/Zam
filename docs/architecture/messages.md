# Messages

## Opening a room

`utils/roomOpenPlan.ts` decides where a room opens: at its newest message, at a read position that is
loaded (`loaded`), or in a window around a read position that has to be fetched (`window`). Under sliding
sync most unread rooms are a `window`, since they start with only their newest event. `getUnreadAnchor` in
`client.ts` mirrors the rules, so that the prefetch builds the window the room will ask for.

`MessageArea.svelte` runs this in `$effect.pre`, before the markup updates, so the new room never mounts an
old list first. Every room is held when it is opened (`heldRoomId`): it shows no rows, sends no receipt and loads
no history until the browser has painted once (`utils/afterPaint.ts`). That way the highlight in the room list, the
header and the composer answer the tap in the next frame, however many rows the room has. Then the rows are built
and fade in; nothing else fades. A room that is only opened again, because the live room replaced the saved one,
keeps its rows on screen.

A `window` room stays held until the window is there, with a skeleton 100 ms after the paint. If the window takes
longer than 2.5 s or fails, the room shows its newest messages and stays unread until the user scrolls, jumps or
sends (`openedPastUnread`); a window that comes later is dropped. A jump ends the hold, and once it has landed it
keeps the view.

While the app starts, the room on screen can be the saved one, which has no receipts, and under sliding sync
the live one gets them a moment later. No room is read until they are there (`markAsReadIfDisplayable`), and a
room that was opened before is opened again once they are.

Rooms visible in the room list load ahead, two at a time (`stores/roomPrefetch.svelte.ts`). The room under a
resting mouse or pen gets a third slot, and so does a pressed one (`actions/roomPrefetchRow.ts`). Nothing new is
loaded ahead on mobile data or with data saver on, except a pressed room. `utils/prefetchGate.ts` stops the rest
in two cases. Opening a room, a jump and every page the open room loads run in `holdPrefetchWhile`; a hold that
is never released runs out after 15 s. And any 429 from the server starts the pause it asked for, which also stops a
pressed room from loading ahead; opening it still loads it.

## Loading older messages

`MessageArea.svelte` keeps a buffer of messages loaded above the view (`backfillFromTop`). Each page needs the token
of the one before, so pages load one at a time. `utils/backfillPace.ts` decides how large the buffer and the next page
are, from how fast the user scrolls up and how long a page takes. At rest on a fast connection it asks for the minimums
in `utils/backfillSizing.ts`, which also turns messages into events for rooms where many events show nothing. On a
metered connection nothing extra is kept at rest. `onScroll` measures the speed as growth of the distance to the
bottom, because a page that loads moves `scrollTop` too. It starts again when the newest message changes, since messages
added below change that distance. Emptying and filling a room that opens, a jump and the recovery after a timeline reset
don't count as scrolling.

## Threads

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

## Which copy of a photo loads

In a room without encryption the timeline asks the server for an 800x600 thumbnail. tuwunel and continuwuity answer
with a PNG, which is often bigger than a small photo, and with the original when asked for more than 800 wide or
600 high. So `utils/serverThumb.ts` decides: a JPEG or WebP of up to 500 KB and 2.1 megapixels loads as it is, and
no request goes over 800x600. The sender's thumbnail is not loaded as a stand-in behind such a copy when its stated
size is over 40 KB, and never when it is a prefix of the photo (`utils/thumbnailPrefix.ts`), which can be 1 MB.
Animations and formats the server can't thumbnail load the original, with any sender thumbnail behind it. The
download card of an oversized image shows the sender's thumbnail, or else the server's; it does not use a prefix.
Link previews, profile banners and favourites are not limited to 800x600. Encrypted photos: see `encryption.md`.

Under all of these lies a blur of the picture, so its box is not empty before the first byte: a 10 px copy this device
kept from an earlier load (`utils/mediaPreview.ts`), or else the blurhash that some apps put into the event
(`info["xyz.amorgan.blurhash"]`, MSC2448). `utils/blurhash.ts` turns that untrusted text into the same kind of BMP data
URI. The image viewer has it under its other stand-ins too, except where a thumbnail can be transparent: behind a picture
that is not a JPEG it only fills an empty box. The setting `decodeBlurhash` turns blurhashes off. Zam never sends one.

## Names and avatars in large rooms

A room with 500 or more members never loads its full roster (`utils/largeRoomMembers.ts`). Role
holders and recent senders are fetched on open; anyone else is fetched the first time
`getMemberName` or `getMemberAvatar` is asked for them (`requestRoomMember`, batched by
`utils/memberRequestQueue.ts`). `onRoomMembersFetched` then bumps `roomsTick`, so a view that shows
names must read that tick. Code that checks `room.getMember` itself must call `requestRoomMember`.

## Live location and polls

Live location is MSC3672 beacons with throttled publishes and expiry timers
(`stores/liveLocation.svelte.ts`, `utils/liveLocation.ts`), rendered on real Leaflet maps
(`LocationMap.svelte`, `LiveLocationMapView.svelte`). Polls are MSC3381, parsed and tallied by the
pure `utils/pollContent.ts`, which accepts both stable and unstable poll event names on read.

## Blocking and ignoring people

Two separate things:

- **Block** (`stores/ignoredUsers.svelte.ts`) is the spec's `m.ignored_user_list`. The homeserver stops
  sending that person's messages and invites, so only messages loaded before the block can still be shown.
- **Ignore** (`stores/softIgnore.svelte.ts`, `utils/softIgnore.ts`) is MSC4584's soft ignore, kept in
  `net.f0rest.msc4584.soft_ignore_config`. The messages still arrive, and the client collapses them
  (`HiddenMessagesHeader`), hides DMs and invites with that person, and keeps one override push rule per
  ignored user (`im.zam.soft_ignore.*`, no actions, matched on `sender`) so the homeserver neither pushes
  nor counts them.

In the timeline and in threads, neighbouring hidden messages form one block (`hiddenRuns`) that is
shown and hidden as a whole. A date line or the unread divider starts a new block.

Anything that shows another person's text asks `hiddenSender` / `hiddenSenderText`, which cover both.

**Temporary ignores** (the profile card's Ignore offers 1 hour, 8 hours, 1 day, 1 week, or until turned
off; other entry points stay indefinite). The `users` entry stays a plain `ignore`, so other clients read
a valid MSC4584 config. The end time sits in the same account data under the namespaced top-level key
`moe.crafty.zam.soft_ignore_until` (user id to epoch ms). Other clients ignore that key and keep the
person ignored until Zam ends it. Pure rules are in `utils/softIgnore.ts`. The store keeps one timer for
the nearest end time (re-armed on every change, clamped to the 24.8 day setTimeout limit) and sweeps on
sync, start, `visibilitychange` and `focus`. The sweep writes only when something has ended, and removes
the entry and the push rule, so a second device that already did so is a no-op. Limitation: if Zam is
closed when an ignore ends, its push rule stays until the next start (the app's own checks still hide
the messages). Ignored users settings shows the end time.

## HEIF pictures and sequences

Only Safari shows HEIF in an `<img>`. `utils/heif.ts` turns a still into a WebP: HEVC (`.heic`)
through libheif in a worker, H.264 (`.avci`) through WebCodecs (`utils/heifAvc.ts`), as our libheif
build has no H.264 decoder.

An image sequence (`.avcs`, `.heics`) is an MP4 whose track is marked `pict` instead of `vide`, so it
is not re-encoded. `displayMsgtype` shows it as `m.video`, also when it was sent as `m.file` with a
generic type; `MessageVideo` plays it like a GIF video, and `attachAuthedVideo` relabels the
downloaded bytes (`utils/heifSequence.ts`). The file says how often it plays
(its repeating edit list), and `attachAuthedVideo` follows that. Saving still gives the original file. A `.heics` in a
browser without HEVC video falls back to the still path. Sequences can't be starred, since the event
the picker would send is not a playable video for other clients.

**Edits.** The edit to show is the one with the latest server time, and of two with the same time the one with the
larger event id (`newestEdit`), never the one that arrived last. An edit of ours that is still being sent wins over
those, but only for a minute after the server has it: its copy from sync can be missed. Don't rely on the server to
say that a message has a newer edit than those loaded (tuwunel doesn't bundle edits by default). Where the loaded
history may lack some (a jump view, unread messages, a thread, skipped history, a fetched reply target)
`loadNewestEdit` asks for them. An edit whose message is not loaded is in no timeline and fires no
`RoomEvent.Timeline`; it does pass through `RelationsContainer.aggregateChildEvent`.

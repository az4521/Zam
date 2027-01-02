# Stores

All Svelte 5 `$state`, living outside components in `src/lib/stores/`. The ones you'll meet first:

- **`accounts.svelte.ts`** — the multi-account registry, persisted to
  `localStorage["matrix_accounts"]` as `{version, activeUserId, accounts:[{userId, accessToken,
deviceId, homeserverUrl, displayName?, avatarUrl?}]}`. Defensively parsed: a bad version or a
  non-array resets to empty; a dangling `activeUserId` is nulled without dropping the accounts.
- **`auth.svelte.ts`** — an in-memory mirror (`isAuthenticated`, `userId`, `syncState`, `error`, …).
  It persists **nothing** session-shaped; every write delegates to the registry
  (`saveSession`→`upsertAndActivate`, `clearSession`/`expireActiveSession`→`removeAccountById`).
  It owns only `matrix_last_homeserver`.
- **`interface.svelte.ts`** — the central UI slot store. See
  [The UI slot system](ui.md#the-ui-slot-system).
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
- **`networkEstimate.ts`** — how fast each server has been, from HLS segments and lone media downloads.
  In memory only, no runes; `null` means the reader uses its own default.

Plus focused stores for verification, security status, voice calls, incoming calls, live location
and its map, composer drafts, GIF search, blocked users (`ignoredUsers`), soft-ignored users
(`softIgnore`), presence, push-rule revisions, the update
banner, the profile card, and the dialog-target stores (invite/location/poll).

**Persisted per-account caches.** Other people's extended profiles (`profileFields.svelte.ts`) are
kept in IndexedDB `zam-profile-cache` (`matrix/profileCacheStore.ts`), one record per account and
user, at most 300 users per account (least recently opened evicted), each under 32K. Opening a card
shows the disk copy at once (`expires: 0`, so it is still revalidated) and the refresh replaces the
fields whole, so a deleted field disappears. A failed refresh keeps the cached value, and only a changed
or first-seen profile is written. Own edits go through `setCachedProfile`. Sign-out and removing an
account delete that account's records (`logout`, `deleteStoredAccountData`). Cached content is read
through the same accessors as fresh content. Refreshes wait in three lanes (`utils/profileQueue.ts`):
an opened card first, then everyone else, then member list rows. Four run at once, five when a card is
next, and a waiting row is dropped when it scrolls out of the list.

**Favourite GIF stills.** A small still of each starred GIF is kept in IndexedDB `zam-favourite-stills`
(`matrix/favouriteStillStore.ts`, caps and eviction in `utils/favouriteStillRules.ts`): at most 200 stills
and about 4 MB per account, longest edge 240 px. Each record is AES-GCM encrypted with a fresh IV under a
non-extractable key kept in the same database, one key per account, and its account and url are the
additional data, so a record cannot be moved. Stills are captured only from media the page already decoded
and that a canvas can read: blob, data, same-origin, and the GIF hosts in `utils/gifCorsHosts.ts` (KLIPY,
Tenor, GIPHY), whose tiles load them with `crossorigin` so the capture reuses the tile's request. Other
cross-origin media stays with the browser's HTTP cache. Homeserver media is tried as well, since the
service worker answers it with a CORS response. A video's blank frames (a fade-in) are passed over until it
has played two seconds or half its length. Nothing is fetched only to fill the cache. A favourite
starred from a chat video has no still until it was first shown, so its tile near view
(`FavouriteChatMedia.svelte`) loads the thumbnail the message was sent with, whole, and shows and stores
that. A still comes from a video's decoded
frame when there is one, else from its still image. Captures run when idle and are stored only if the same
account is still signed in when the encode finishes, the favourite is still starred, and it is within the
cap. A favourite's rank is its place in the newest-first list; at the cap only the 200 most recent favourites
get stills, and eviction drops the least recently read still (`used` is set on read and on write). Stills are
read when the picker opens and shown under their tile until the file is decoded; the real image is drawn on
top, so animated GIFs keep animating. Object URLs are revoked when a favourite goes and on session teardown.
A star is dropped only once the favourites list has loaded (`favouritesState.loaded`, set only for a value
read, not for a locked or absent list) and is not locked. Writes check an epoch that sign-out bumps, so a
capture that finishes after sign-out stores nothing. Sign-out and removing an account delete the account's
stills and key (`deleteFavouriteStillCache`).

**Outbox** (`outbox.svelte.ts`): text written while offline, or before sync delivered its room, waits there
and is saved per account under `zam_outbox`, in plain text. It survives a reload and an expired session, and
goes on sign-out. An item's id is its Matrix transaction id on every try, so the server drops a repeat. An
item that was given up on stays failed after a reload until the user retries it. An item with `after` is
held until that attachment send is done: flushing skips it, `releaseOutbox` lets it go, and so does the
user's "Send now". `after` is not saved, so a held text goes out after a reload. `OutboxStrip.svelte` shows the
waiting texts above the message box: in the main timeline all of the room's, in a thread only that thread's.

**Attachment sends** (`attachmentSends.svelte.ts`): the composer hands a batch of files to
`startAttachmentSend` and is free at once. There is one queue per conversation (the composer key: the room id,
or the thread key). Its batches go out one after the other, different conversations at the same time. Which
files share a gallery and which event carries the caption and the reply is decided in
`utils/attachmentSendPlan.ts`. `AttachmentSendStrip.svelte` shows one row per batch.

- _Texts keep their place._ A text written while a batch of its conversation is under way goes to the outbox with
  `after` set to the newest batch, and `releaseOutbox` lets it go when that batch is over. A batch in turn waits
  for the conversation's texts that are on their way (`whenOutboxDrained`). "Send now" in `OutboxStrip.svelte` lets
  one text skip the wait. Commands, stickers, sounds, voice messages and edits never wait.
- _What was not sent goes back_ when a batch fails or is cancelled, before the next batch or text goes: the files
  into the conversation's drawer, the caption and the reply with `restoreComposerText`. This happens in the
  store, because the composer may show another chat or be closed by then. The toast then names the room.
- A batch is in memory only. A browser asks before it leaves the page while one runs (never in the desktop and phone
  apps). When the session ends or the account is switched, every batch is abandoned and gives nothing back, and
  the drawers are emptied, so one account's files never reach the next account's composer. Texts that waited stay
  in the outbox, which is saved per account.

**Text that was not sent** goes back with `restoreComposerText` (`composerDrafts.svelte.ts`): after what is written
in the conversation's open composer, or in its stored draft when none is open. While a message is edited there, it
joins the draft that waits for the edit to end. While a word is being composed (IME, Android keyboards), it waits
for the end of that word.

**Never persist a session key by hand.** `matrix_session` (the pre-multi-account key) is read once
at boot, migrated into the registry, and deleted. Per-account keys are namespaced `${base}:${userId}`
by `src/lib/utils/scopedStorage.ts`, which also adopts and removes the pre-multi-account bare key on
first scoped read.

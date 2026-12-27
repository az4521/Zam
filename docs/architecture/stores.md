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
through the same accessors as fresh content.

**Never persist a session key by hand.** `matrix_session` (the pre-multi-account key) is read once
at boot, migrated into the registry, and deleted. Per-account keys are namespaced `${base}:${userId}`
by `src/lib/utils/scopedStorage.ts`, which also adopts and removes the pre-multi-account bare key on
first scoped read.

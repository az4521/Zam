# User interface

## The UI slot system

`interfaceState` coordinates **four dismissal slots**, plus `callViewRoomId` (which flips a room
between its timeline and the call UI):

- **`sheet`** — a short-lived sheet or question on top of anything else, such as the options of a
  setting on phones (`LayerSheet`), "Delete this pack?" (`ConfirmDialog`) or a picture opened full
  size from a card or settings (`AvatarViewer`).
- **`subPage`** — a page layered _inside_ an open modal (the mobile settings drill-down).
- **`modal`** — one `ModalId` at a time (app settings, room settings, quick actions, the various
  context menus, pickers, lightbox, live map, …).
- **`sidebar`** — one `SidebarId` at a time: `members`, `pinned`, `notifications`, `search`,
  `threads`, `media`, and `plugin` (a plugin room-panel; see
  [Plugin system](plugins.md)).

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

**Loading views.** Settings, room settings and the side panels are fetched when they first open. Their
loaders are in `components/layout/viewLoaders.ts`. A button that opens one of them starts the load early
with `use:jumpIntent={() => warmView(loadX)}`: when a mouse or pen rests on it or presses it, and never on a
metered connection. A new view with a button needs both.

**Lists that load more.** `utils/loadAhead.ts` says how far before its end a list loads its next part. An
`IntersectionObserver` needs the element that scrolls as its `root`, or its margin does nothing. `onceNear` and
`observeShared` take care of that.

## Phone and desktop layout

`interfaceState.isMobile` (narrow screen) decides the layout and `isTouchscreen` decides the input.
Both come from `trackViewport()`. The shared parts in `components/ui/` hold the two variants, so
features rarely branch on them:

| Part                          | Phone                                         | Desktop             |
| ----------------------------- | --------------------------------------------- | ------------------- |
| `FormDialog`, `ConfirmDialog` | bottom sheet                                  | `ModalDialog`       |
| `Select`                      | a value that opens a sheet                    | native `<select>`   |
| `SettingRow`, `GroupRow`      | grouped rows; wide controls go below the text | grouped rows        |
| `ChoiceList`                  | pick one: rows with a check mark              | the same            |
| `FullPage`, `PhonePages`      | full page                                     | the caller's dialog |

- **Attachments.** In the Android and iOS apps the composer's "+" opens a sheet with the phone's
  photos (`GalleryGrid`, `nativeGallery.ts`, `GalleryPlugin` on both platforms). A tapped
  photo is attached at once; the Done button only closes the sheet. Browsers cannot
  list photos, so they get the desktop options menu, as does an older app without the plugin.
- **Editing a queued photo.** `EditImageDialog` crops, rotates and flips a photo in the composer
  queue (`canEditImage` gates the tile button). The queue keeps the untouched original in
  `QueuedFile.edit.source`, so a second edit starts again from it; `replaceQueuedFile` swaps the
  file in place, and an unedited save gives back the original.
- **Colours.** Use only the colours in the theme editor (`THEME_TOKENS`), so that shared themes cover
  everything. A settings page is `zam-backgroundSecondary` on phones and desktop alike. Its rows
  (`.row-group`, `.value-group`, `.setting-row`) are flat: no fill, no box, and a 1px
  `zam-divider` line between neighbours, so the section heading does the grouping. Only clickable
  rows get `hover:bg-hover`. Fields, secondary buttons and switches that are off are
  `zam-backgroundTertiary`, with a divider border. A bottom sheet is `zam-backgroundTertiary`, and
  its flat rows, and its fields and secondary buttons (`zam-backgroundSecondary`), sit on that. In the
  AMOLED theme the page and the sheet are both `#000000`, so the divider borders carry the fields,
  buttons and switches there. A panel, preview, code block or warning inside a page keeps its own fill.
- **Corners.** Rows, buttons, fields, badges, thumbnails and progress bars use 4px (`rounded`). Boxes
  that hold content use 8px (`rounded-lg`): floating panels, dialogs, cards, embeds, warnings, code
  blocks, media, call tiles and the composer. Bottom sheets and bubbles use 16px (`rounded-2xl`).
  Exceptions: inline code and mentions (3px), tiny marks (`rounded-sm`), space icons (16px, 12px when
  selected or hovered), the status bubble (16px) and the call control bar (`rounded-3xl`). `rounded-full` is for avatars, dots, switches, round icon buttons and the floating
  Done button in the photo sheet. The sizes are the `--zam-radius*` variables in `app.css`, which the
  `rounded-*` classes read. Hand-written CSS uses the variables too, never a fixed radius, so a
  theme's CSS can change them. Only `rounded-none` and `rounded-full` are fixed.
- **Hover.** Controls use `hover:bg-hover`, which paints the theme's hover colour over the element's
  own background. Leave it off elements filled with an accent or danger colour.
  A button that is only an icon uses `.icon-button`. `app.css` gives everything that reacts
  to a click the hand cursor. On touchscreens `hover:` styles apply while the finger is down, and
  `group-hover:` never applies. A control that only shows on hover also needs `touch:` or
  `touchReveal`.
- **Menus.** A menu opened at a point or from a button uses `placeMenu` (or `placeBelow` in a
  header), which keeps it on screen, also when its content grows.
- **Tap targets.** Something in a message that reacts to a tap and is not a button or link needs
  `data-tap-target`, so that double tap and long press leave it alone.
- **Screen edges.** The page lies under the status bar, navigation bar and notch
  (`viewport-fit=cover`). Every full-height surface keeps its content clear with `pt-safe` and
  `pb-safe`. `applyPreset` colours the bars.
- **Keyboard.** Every text field sets `enterkeyhint`, and `followEnterKeyHint` makes Enter do that.
  `aboveKeyboard` keeps sheets above the on-screen keyboard, and `fitAboveKeyboard` the app itself.
- **Message box.** `floatOverChat`, on the element around it, keeps the last lines in view when the keyboard or a
  growing box takes room. With the "Floating message box" setting (`settingsState.floatingComposer`, off by default)
  it floats over the end of the chat, which then reaches the bottom of the screen behind it, and `floatOverChat`
  leaves that much space after the newest message. Style that state with the `floating:` variant. The strip below the
  box is solid (`pb-composer`), the element around it lets taps through, and whatever is shown above the box needs
  its own background then.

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

## Mobile drawers

Three phone drawers slide in over the chat: the left navigation drawer (`AppShell.svelte`), and
the right-hand member list and pinned/media panel (`MessageArea.svelte`). All three follow the same
pattern:

- **Drag is DOM-only.** A recognised drag reports each translate to a `drawerFrame`
  (`utils/drawerFrame.ts`). It writes `transform` on the drawer and `opacity` on the backdrop and
  the edge shadow straight to the DOM, at most once per animation frame. No `$state` is written per
  touchmove; `$state` changes only when the drag is recognised and when the settle starts.
- **Settle starts from the finger.** On release the last position is written without a transition,
  the layout is flushed, and then the target is written with the transition. The drawer, backdrop and
  shadow share one duration and easing. The left drawer's duration is momentum-scaled
  (`decideDrawerSnap`); the right-hand drawers use 0.3s.
- **Rest values stay in the template.** The drawer's `style:transform` is driven by its rest
  `$state` (so a remount starts correctly). Because `$state` only changes at a settle boundary,
  Svelte never rewrites the transform mid-drag. Drawers use `style:` directives, never one
  `style=` string, so a re-render cannot overwrite a frame write.
- **Motion attribute.** `data-drawer-motion` is `"dragging"` while the finger moves a drawer and
  `"settling"` while it animates, and is absent at rest. It also covers programmatic opens such as
  the menu button. Plugins use it to hold video still.
- **Inert.** A closed drawer is `inert` and `aria-hidden` (A11Y-02). Opening clears `inert` at once,
  so a tap during the settle cannot fall through to the backdrop. Closing sets it only when the
  settle ends, on `transitionend` for `transform`, with a timer fallback for reduced motion, a hidden
  page or an interrupted transition.
- **Backdrop and shadow.** The backdrop is solid black and fades from 0 to 0.5 opacity. It has no
  pointer events while closed. The edge shadow is a static strip inside the drawer's layer, so
  box-shadow never toggles on the moving element.

The pure pieces live in `utils/drawerFrame.ts` (tested in `drawerFrame.test.ts`). The closed-state
polarity is pinned by `drawerInert.wiring.test.ts`, which reads the markup.

## Settings

`AppSettings.svelte` is a thin router over the panels in `components/settings/`. The pure
`settingsNavView()` decides between three shapes — desktop (sidebar + panel), mobile list, and
mobile detail (which owns the `subPage` slot). `utils/roomSettingsNav.ts` is the same pattern with a
permission-dependent tab list.

The settings search (`utils/settingsSearch.ts`) covers Zam's own settings, the settings pages of plugins, and
every field in an enabled plugin's `settings` schema. Such a hit opens the plugin's form at that field.

A panel that waits for the server starts from what it showed last time (`utils/pageSnapshot.ts`, per
account in localStorage), so its sections do not move while it loads. A snapshot may be out of date:
buttons that act on it stay disabled until the fresh answer arrives.

## Home and Direct messages

Home lists the rooms outside the spaces, and the DMs. With "Separate Direct Messages from Home" the DMs get a button of
their own. "Hide Home when it is empty" (`settingsState.hideEmptyHome`, off by default) then hides Home's while it has
nothing in it (`isHomeHidden`), unless it is on screen, and going to Home opens the DMs.

## Unread DMs and invites

Every unread message of a DM counts, as a mention does in a room (`utils/dmAttention.ts`, applied in
`getShownUnreadInfo`), unless the DM is muted or set to mentions only. The count comes from the server or the
room's own state, so a DM that arrived while Zam was closed counts too. Up to five unread DMs also get their
avatar on the rail, under Home (`railUnreadDms`), until they are opened. Home and the
Direct messages button leave out rooms that have their own avatar on the rail (unread DMs and pinned rooms), so
nothing is badged twice; DMs past the five still count there. On phones the rail is behind the menu
button, so that button has a red dot in every main view (`MenuAttentionDot`) while there is a mention, an unread
DM or an invite (`stores/attention.svelte.ts`). The app icon badge counts mentions and unread DMs.

## Toasts

`ErrorToasts.svelte` shows them just above the composer, whatever its height. The element holding a composer (or
what replaces it, like the selection bar) marks itself with `use:toastDock` (`actions/toastDock.svelte.ts`).

## Choosing a chat

`ui/ChatPicker.svelte` is the shared list for forwarding a message and for the system share sheet. Desktop shows
direct messages and rooms in two columns, phones one list with a filter. The order is most recent activity first, or
best match while searching (`utils/chatTargets.ts`). Rooms the user can't post in are left out.

## Custom emoji and sticker packs

Packs follow the spec (v1.19 image packs). The pickers list the user's own pack (an extension), then the packs enabled
for all rooms, the room's, and those of the joined spaces above it. New names must fit the spec's shortcode grammar
(`utils/imageShortcode.ts`); others are still shown and can be renamed. When two listed packs have different images
under one shortcode, the first keeps `:cat:` and the others are typed `:cat/my_pack:`. Edits write
`m.room.image_pack`, and the old `im.ponies` event too while it holds content (`packWriteTypes`). Per-image `usage` is
an extension, so the pack-level list is kept wide enough to cover it (`coverImageUsage`). Packs hold images only: the
upload form turns a short video into an animated image (`packImageFile`).

Emoji of every other joined room's packs are not in the pickers, but the composer's `:name` suggestions and a typed
`:shortcode:` find them (`getCustomEmojis`). As a shortcode is resolved by name, they never take one that a
listed pack or a standard emoji has (`utils/otherPacks.ts`). Sending one, or adding it in an edit, enables its
pack for all rooms, with a toast that can undo it (`stores/packAutoEnable.ts`). Building that list walks every
joined room, so what runs per key or per message reads `getCustomEmojiIndex`, which keeps it until `roomsTick` moves.

Recently used emoji are the spec's `m.recent_emoji` (`stores/recentEmoji.svelte.ts`), shared with other clients:
custom emoji are entries with their mxc URL, and entries we don't understand are kept. Zam's older
`moe.crafty.matrix.recent_emoji` list is moved over and emptied.

The composer draws a custom emoji next to its `:shortcode:`. With the "Hide emoji codes" setting
(`settingsState.hideEmojiCodes`, off by default) it is one image that stands for the shortcode: the model text still
has the shortcode, read from the image's `alt` (`utils/composerDom.ts`).

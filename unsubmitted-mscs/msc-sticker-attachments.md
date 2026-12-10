# MSCXXXX: Stickers placed on messages

Reactions let people respond to a message without writing a new one, but a
reaction is a small chip under the message, grouped by key. Some chat apps
also let people drag a sticker out of the picker and drop it onto a message,
where it stays at the spot they dropped it, at the size and angle they chose.
Matrix has no way to say "this sticker sits here on that message", so every
client that wants it has to invent its own event.

This proposal defines a sticker attachment: an event that relates to a
message and carries a sticker image together with where it sits on that
message. A client that understands it draws the sticker over the message. A
client that does not shows nothing, because the event is not a message.

## Proposal

### Overview

A sticker attachment is a room event of type `m.sticker_attachment` with an
`m.relates_to` of `rel_type` `m.sticker_attachment` that points at the message
it is stuck to (the *target*).

- The event is encrypted whenever the room is. The relation stays in the
  clear, as every relation does, so the server can still serve it through
  `/relations` and push rules can still match it.
- It is not a message. It does not render in the timeline, count as unread,
  notify, or appear as a room preview.
- It is removed by redacting it. It is moved by sending a new attachment and
  redacting the old one.

### `m.sticker_attachment` event content

- `url`: **Required, String**. The sticker image, an `mxc://` URI. An event
  whose `url` is missing or is not a valid `mxc://` URI is ignored.
- `body`: **Required, String**. A text description of the sticker, used as its
  alternative text, 1 to 100 characters. A sender uses the sticker's own
  `body` from its image pack, or its shortcode, or `sticker` when it has
  neither. A receiver cuts a longer value to 100 characters and uses
  `sticker` for an empty one.
- `info`: **Optional, Object**. The same as
  [`ImageInfo`](https://spec.matrix.org/latest/client-server-api/#msticker),
  limited to `mimetype`, `w`, `h` and `size`. A sender drops any other key.
- `placement`: **Required, Object**. Where the sticker sits; see below.
- `m.mentions`: **Required, Object**. Always `{}`, so that no push rule treats
  the attachment as mentioning anyone.
- `m.relates_to`: **Required, Object**.
  - `rel_type`: `m.sticker_attachment`.
  - `event_id`: the target.

For example:

```json
{
  "type": "m.sticker_attachment",
  "content": {
    "body": "party parrot",
    "url": "mxc://example.org/AbCdEf",
    "info": { "mimetype": "image/webp", "w": 256, "h": 256, "size": 31415 },
    "placement": {
      "v": 2,
      "x": 10000,
      "y": 2500,
      "ox": 40,
      "oy": 0,
      "scale": 150,
      "rotation": -15,
      "align": "start"
    },
    "m.mentions": {},
    "m.relates_to": {
      "rel_type": "m.sticker_attachment",
      "event_id": "$target"
    }
  }
}
```

### `placement`

All numbers are integers, so the content survives canonical JSON and does not
depend on how a client prints a float.

- `v`: **Required, Integer**. `2`. See *Placement version 1* below.
- `x`: **Required, Integer**. Where the sticker's centre sits across the
  target's anchor box, from `0` (the box's start edge) to `10000` (its end
  edge). Start and end follow the reading direction, so in a right-to-left
  layout `0` is the right edge.
- `y`: **Required, Integer**. Where the sticker's centre sits down the anchor
  box, from `0` (the top edge) to `10000` (the bottom edge).
- `ox`: **Optional, Integer**. How far the centre sits past the start edge
  (negative) or past the end edge (positive), in CSS pixels, from `-160` to
  `160`. Default `0`. Only meaningful when `x` is `0` (with a negative `ox`)
  or `10000` (with a positive `ox`); a sender sets it to `0` otherwise.
- `oy`: **Optional, Integer**. The same for the top edge (negative) and bottom
  edge (positive), from `-24` to `24`. Default `0`.
- `scale`: **Optional, Integer**. The sticker's size, in percent of the base
  size, from `50` to `1600`. Default `100`.
- `rotation`: **Optional, Integer**. Clockwise rotation in degrees, from `-45`
  to `45`. Default `0`.
- `align`: **Optional, String**. `start` or `end`: which side of the room the
  target sat on in the sender's layout when they placed the sticker. Default
  `start`. In a layout with every message against one side this is always
  `start`; in a bubble layout a user's own messages usually sit at the `end`.

A receiver MUST ignore the event if `x` or `y` is missing or is not a finite
number. It clamps every other value into its range and falls back to the
default for a missing or non-numeric one. It treats an unknown `align` as
`start`.

The ranges keep a sticker on or close to its message. The overhang limits let
a sticker hang off the side of a short message into the empty space beside
it, but not drift down over the next message.

#### Placement version 1

An earlier version of this format, sent by released clients before integers
were adopted, has no `v` key. In it `x` and `y` are fractions from `0` to `1`
and `scale` is a multiplier from `0.5` to `16` (default `1`). A receiver reads
a `placement` whose `v` is not `2` this way. A sender MUST NOT send version 1.

### The anchor box

`x` and `y` are fractions of the target's *anchor box*: the smallest rectangle
around everything the client draws for the message's own content. That is the
bubble in a bubble layout; otherwise the text itself (not the full width of
the line it sits in) together with any image, video, file card or link preview
under it. It leaves out the sender's name and avatar, the timestamp, read
receipts, reactions, and the stickers themselves.

Clients draw messages differently, so the anchor box is not the same size
everywhere. A fraction of it keeps a sticker on the same part of the message
(near the end of the text, on the corner of an image) as the box grows and
shrinks, which is closer to what the sender meant than a fixed pixel offset.
A client SHOULD measure the anchor box again when the message's content
changes size, for example when an image or a link preview loads.

### Drawing a sticker

The sticker is drawn as a square of side `base × scale / 100`, centred on the
point from `placement`, rotated by `rotation`, above the message and above
other stickers placed earlier. The base size is 64 CSS pixels; a client MAY
use 56 when the message list is narrower than 420 CSS pixels. The image keeps
its own aspect ratio inside the square.

The centre point is:

- across: the anchor box's start edge, plus `x / 10000` of its width, plus
  `ox`, measured in the reading direction.
- down: the anchor box's top edge, plus `y / 10000` of its height, plus `oy`.

A client then clamps the square so it stays inside the row the message is
drawn in, horizontally, and clamps the centre so it stays within the row
vertically. A sticker never covers a different message's row.

**Mirroring.** When the viewer's layout puts the target on the other side of
the room from the sender's (`align` differs from the side the viewer draws
it on), and the sticker hangs off the edge facing the open side of the room
(`ox > 0` with `align` `start`, or `ox < 0` with `align` `end`), the client
mirrors the placement: it uses `10000 - x`, `-ox` and `-rotation`. This keeps
a sticker hung off a short message in the empty space beside it, instead of
pushing it into the edge of the window, where clamping would pile it onto the
message. A placement that does not overhang the open side is not mirrored.

**Order and limit.** A client draws a target's attachments ordered by
`origin_server_ts`, then by event ID, oldest first, so newer stickers sit on
top. It SHOULD draw at most the 20 newest and ignore the rest.

**Hiding.** A client SHOULD let the viewer hide the stickers on a message,
since they can cover its text.

**Inspecting.** A client SHOULD show who placed a sticker when the viewer
selects it, and offer removal there when the viewer is allowed to remove it.

### Which events can carry stickers

A sender SHOULD only attach stickers to events the client draws as messages:
`m.room.message`, `m.sticker` and similar. A receiver draws attachments only on
events it draws as messages, and ignores attachments whose target it does not
draw, is redacted, or has failed to decrypt. A client does not offer a pending
or failed local echo as a target, because it has no event ID yet.

### Removing and moving

An attachment is removed by redacting it. The usual redaction rules apply: a
user may redact their own attachments, and a user with the room's `redact`
power level may redact anyone's. A client hides a redacted attachment.

To move a sticker, the client sends a new attachment with the new target and
placement, then redacts the old one once the new one is sent. The two are
separate events, so a viewer may briefly see both; the sending client hides
the old one from the moment the move starts. A client SHOULD offer moving only
for the user's own attachments, since moving someone else's would make the
user its sender.

There is no edit (`m.replace`) of an attachment. A replace would leave other
clients to decide which placement is current, and redact-and-resend needs no
new rules.

### Notifications and unread counts

An attachment is not a message and MUST NOT notify. A sender's client is not
the only one that matters: in an encrypted room a server sees only
`m.room.encrypted`, which `.m.rule.encrypted` makes notify. This proposal adds
a server-default override rule, placed after `.m.rule.master` and before
`.m.rule.suppress_notices`:

```json
{
  "rule_id": ".m.rule.sticker_attachment",
  "default": true,
  "enabled": true,
  "conditions": [
    {
      "kind": "event_property_is",
      "key": "content.m\\.relates_to.rel_type",
      "value": "m.sticker_attachment"
    }
  ],
  "actions": []
}
```

It matches by the relation, which stays in the clear, so it covers encrypted
attachments too. A client also never counts an attachment as unread, shows it
as a room preview, or notifies for it locally (for example from a push
gateway's payload).

### Loading attachments

Attachments arrive in sync with everything else, and a client aggregates them
by `m.relates_to.event_id`. An attachment can reach the client before its
target (sliding sync, a gap, a jump into history), so a client keeps it until
the target turns up.

For a target the client loaded on its own (a permalink, a search result, a
thread, a page of history after a gap) the client cannot know it has every
attachment, and fetches them:

```
GET /_matrix/client/v1/rooms/{roomId}/relations/{eventId}/m.sticker_attachment
```

In an encrypted room the server cannot filter by event type, so the client
uses the `rel_type` form above and not the `{relType}/{eventType}` form. A
client SHOULD limit how many of these it runs at once and remember which
targets it has fetched.

## Potential issues

- **Pixel units.** `ox` and `oy` are CSS pixels and the base size is fixed,
  so a sticker placed on a phone and seen on a wide desktop window sits a
  little differently. The anchor-box fractions carry most of the meaning; the
  pixel parts are small and bounded.
- **Clients draw messages differently.** Two clients with different fonts or
  layouts give the same message different anchor boxes, so a sticker placed
  on a word may not sit on that word elsewhere. It stays on the same part of
  the message.
- **Clutter and abuse.** Anyone who can send events can cover a message in
  stickers. The 20-sticker limit, clamping to the message's row, per-message
  hiding and moderator redaction bound this. A room that does not want them
  can raise the power level for `m.sticker_attachment` in `events`.
- **Unencrypted images.** `url` is a plain `mxc://` URI, like an image pack
  sticker, so the image itself is not encrypted even in an encrypted room. The
  attachment event, including which sticker it is, is.
- **Clients without support** see nothing, so a user may not know why others
  are reacting. This is the same as for any new event type.

## Alternatives

### `m.sticker` with a relation

An `m.sticker` event carrying the relation and a placement would let existing
clients show something. They would show it as a separate sticker message in
the timeline, though, out of context and often far from its target, which is
worse than nothing and would notify like a message.

### A reaction

An `m.annotation` reaction with an image key (as in custom-image reaction
proposals) plus a placement degrades to an ordinary reaction in clients that
do not support placement. But annotations are grouped by key: two stickers
of the same image on one message would merge, and the server's aggregation
would count them as one reaction. Users also see placed stickers and
reactions as different things, and a client that supports both would have to
keep them apart anyway.

### Editing the target

The placement could live in the target message's content, but only its sender
can edit it, and every new sticker would rewrite the message.

### A single event type without a relation type

The event type alone would be hidden by encryption, so neither push rules nor
`/relations` could pick attachments out of an encrypted room. The relation
type is the part the server can see.

## Security considerations

- Everything in the event is chosen by the sender. Receivers clamp every
  placement value, accept only `mxc://` URIs, and treat `body` as plain text.
- A sticker is clamped to its message's row, so it cannot be used to cover a
  different message, the composer, or other parts of the client.
- `url` is fetched through the normal media repository, so a viewer's client
  reveals that it drew the sticker in the same way it does for any image.
- Redacting the target does not redact its attachments. A client hides them
  with the target; a moderator cleaning up should redact them too.

## Unstable prefix

Until this proposal is accepted, implementations use:

| Stable                       | Unstable                                |
| ---------------------------- | --------------------------------------- |
| `m.sticker_attachment` type  | `moe.crafty.matrix.sticker_attachment`  |
| `m.sticker_attachment` rel   | `moe.crafty.matrix.sticker_attachment`  |
| `.m.rule.sticker_attachment` | `moe.crafty.rule.sticker_attachment`    |

The unstable push rule is not a server default; each client adds it to the
user's rules as an ordinary override rule with the same conditions and empty
actions.

## Dependencies

None. The proposal uses the existing relations, redactions and
`event_property_is` push condition. Stickers usually come from image packs
([MSC2545](https://github.com/matrix-org/matrix-spec-proposals/pull/2545)),
but any `mxc://` image works.

## Reference implementation

Zam (<https://github.com/az4521/Zam>) implements this proposal under the
unstable prefix. The content format, validation and layout maths are in
`src/lib/utils/stickerAttachment.ts`, the anchor box in
`src/lib/utils/stickerAnchor.ts`, relation fetching in
`src/lib/utils/stickerRelationHydration.ts`, sending, removing, loading and
the push rule in `src/lib/matrix/client.ts`, dragging, moving and touch
gestures in `src/lib/stores/stickerDrag.svelte.ts` and
`src/lib/utils/stickerGesture.ts`, and drawing in
`src/lib/components/messages/MessageStickerLayer.svelte`.

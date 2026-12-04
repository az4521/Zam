# MSCXXXX: Bundle widgets

Draft, written from Zam's implementation. Not submitted.

A room widget today is a URL. Whoever adds it needs somewhere to host the page, every member's
client loads it from that host, and the host can change what it serves at any time, for everyone,
without the room noticing. Small widgets (a dice roller, a daily word game, a poll, a scoreboard)
end up depending on a web server that the room does not control and that may disappear.

This proposal lets a widget be a single self-contained HTML file stored in the media repository,
the same way an attachment is. The widget's state event points at the file and carries its key and
hash. A client that supports this downloads the file, checks it, and runs it in an isolated frame
it controls. It talks to the client over the ordinary widget API, so nothing about capabilities or
the widget API itself changes. Clients that do not support it see an ordinary widget whose `url` is
a loader page that does the same work through the widget API.

The key words MUST, SHOULD and MAY are used as in RFC 2119. Names below are the stable ones; see
[Unstable prefix](#unstable-prefix).

## Proposal

### Overview

1. The sender encrypts the HTML file as an attachment (the `EncryptedFile` scheme from
   [Sending encrypted attachments](https://spec.matrix.org/v1.16/client-server-api/#sending-encrypted-attachments))
   and uploads it to the media repository.
2. The sender adds a room widget whose `data` holds a [bundle pointer](#the-bundle-pointer): the
   file's `mxc://` URI, key, IV and SHA-256.
3. A supporting client, when it opens the widget, ignores `url`. It downloads the file, checks its
   hash, decrypts it, and runs it in a frame with an [opaque origin](#running-a-bundle).
4. The bundle uses the normal widget API. The client asks the user to approve its capabilities as
   it would for any widget, keyed by the bundle's hash.
5. A client that does not support bundles loads `url`, which SHOULD be a
   [fallback loader](#fallback-url).

### The bundle pointer

A widget state event (`im.vector.modular.widgets`, or `m.widget` once that exists) is a bundle
widget when its `data` object has an `m.bundle` key whose value is an object with these keys:

| Key | Type | Rule |
|---|---|---|
| `v` | Integer | **Required.** `1`. A client that doesn't support the version treats the widget as an ordinary URL widget. |
| `file` | `EncryptedFile` | **Required.** The encrypted HTML file. `url` MUST be an `mxc://` URI; `key.k`, `iv` and `hashes.sha256` MUST be present. |
| `source` | Object | Optional. Where the bundle came from; see [Provenance](#provenance). |

Example:

```json
{
  "type": "im.vector.modular.widgets",
  "state_key": "zam_1764790000000_a1b2c3",
  "content": {
    "id": "zam_1764790000000_a1b2c3",
    "type": "m.custom",
    "name": "Daily Word",
    "url": "https://example.org/widget.html?roomId=$matrix_room_id&userId=$matrix_user_id&theme=$org.matrix.msc2873.client_theme&lang=$org.matrix.msc2873.client_language",
    "data": {
      "m.bundle": {
        "v": 1,
        "file": {
          "url": "mxc://example.org/AbCdEf",
          "key": { "kty": "oct", "alg": "A256CTR", "ext": true, "key_ops": ["encrypt", "decrypt"], "k": "..." },
          "iv": "...",
          "hashes": { "sha256": "..." },
          "v": "v2"
        },
        "source": {
          "repo": "example/widgets",
          "id": "daily-word",
          "version": "1.2.0",
          "sha": "0f65a2f..."
        }
      }
    }
  }
}
```

A pointer that is malformed in any way (missing keys, wrong types, a non-`mxc` URI) MUST be
ignored as a whole, and the widget treated as an ordinary URL widget.

The file:

- MUST be one HTML document, UTF-8. Anything else it needs (scripts, styles, images, fonts) is
  inlined. It MAY still fetch remote resources at run time.
- MUST NOT be larger than 10 MiB of plaintext. Clients MUST refuse larger files and SHOULD stop
  downloading once the limit is passed.
- MAY declare a display name in a manifest: a `<script type="application/json" id="m.widget">`
  element whose JSON has a string `name`. A client adding the bundle MAY use it as the widget's
  `name`. Nothing else reads the manifest.

### Adding and updating

Any member who may send the widget state event may add a bundle widget. Adding one is sending the
state event; the file is uploaded first, or an `EncryptedFile` already in the room (an HTML file
someone sent as an `m.file` message) is reused in place.

To update a bundle, a member sends the same state key with a new `file`. The widget's `id` and
`state_key` stay the same, so per-widget data the client keeps (see [Storage](#storage)) carries
over. Clients MUST treat the new file as new content for approval purposes.

Removing a bundle widget is removing the widget, as today (an empty state event).

### Running a bundle

A supporting client MUST NOT load the widget's `url` for a bundle widget. Instead it:

1. downloads `file.url` through the authenticated media endpoints;
2. checks the ciphertext against `file.hashes.sha256`, and refuses the bundle on mismatch;
3. decrypts it;
4. renders the HTML in a frame whose document has an **opaque origin**: a sandboxed iframe without
   `allow-same-origin`. The bundle MUST NOT run in the client's origin, in a `srcdoc` or `blob:`
   document that inherits the client's origin, or in any origin shared with other bundles that
   have storage.

The frame's sandbox SHOULD allow scripts, forms, popups, modals, downloads and presentation, and
MUST NOT allow `allow-same-origin` or `allow-top-navigation`.

The bundle then speaks the widget API to the client exactly as a URL widget does. Because the
bundle's origin is opaque, the client posts to it with target origin `*`; this is safe because the
client posts to the frame's own `contentWindow`, not to a named origin. The client MUST still
check that incoming messages come from that `contentWindow`.

The client passes the bundle the same parameters a URL widget gets through template variables, in
the bundle document's query string: `widgetId`, `parentUrl`, `roomId`, `userId`, `theme` and
`lang`. These are built by the client, not taken from `url`.

The client SHOULD show the user, somewhere in the widget's chrome, that the widget's content is
stored in the room rather than served from a website.

#### Implementation note (non-normative)

Zam renders the bundle by framing a small runner page from its own origin with the sandbox above.
The runner's document is opaque because of the sandbox, and has its own permissive CSP so the
bundle is not bound by the client's. The runner announces itself to the parent, receives the HTML
by `postMessage`, and replaces itself with `document.open()`/`write()`. The iframe therefore fires
two `load` events (runner, then bundle); the client swallows the first so the widget API's
capability handshake starts only on the second. The runner's announcement can arrive before its
own `load` event, so the client waits for both.

### Approval

Clients that remember a user's approval of a widget (to load it, or of its capabilities) usually
key that approval on the widget URL. For a bundle widget the client MUST key it on the bundle's
`file.hashes.sha256` instead. Every bundle has the same fallback `url`, so keying on `url` would
carry one approval over to any other bundle, and an update would silently inherit the approval of
the content it replaced.

### Storage

An opaque origin has no `localStorage`, `IndexedDB` or cookies. Most small widgets need somewhere
to keep a little state (a streak, settings), so a client SHOULD give each bundle a
`localStorage`-shaped store that it persists itself, scoped to the account, room and widget id. It
SHOULD cap the size (Zam uses 2 MiB of key and value characters per widget). `sessionStorage` MAY
be provided in memory only.

This store is local to the client and device. It is not synced and is not part of this proposal's
wire format; a widget that needs shared or cross-device state uses room events through the widget
API.

### Fallback URL

The `url` of a bundle widget is shown by clients that don't support bundles. It SHOULD point at a
loader page that runs the bundle through the widget API, so the widget works there too. Senders
SHOULD include the template variables `$matrix_room_id`, `$matrix_user_id`,
`$org.matrix.msc2873.client_theme` and `$org.matrix.msc2873.client_language`, which the loader
passes on to the bundle.

The loader, running as an ordinary widget:

1. asks for `org.matrix.msc2762.receive.state_event:<state type>#<widget id>` and
   `org.matrix.msc4039.download_file`;
2. reads its own widget state event with `org.matrix.msc2876.read_events` (`type` and
   `state_key`), takes the pointer, downloads the file with
   [MSC4039](https://github.com/matrix-org/matrix-spec-proposals/pull/4039), checks the hash and
   decrypts it with WebCrypto;
3. runs the bundle in an opaque-origin frame of its own, as above;
4. relays the widget API between the bundle and the client. It answers the bundle's capability
   handshake itself, then asks the real client for the bundle's capabilities with
   [MSC2974](https://github.com/matrix-org/matrix-spec-proposals/pull/2974), and forwards
   `notify_capabilities` showing the bundle only the capabilities it asked for.

The loader SHOULD NOT advertise `org.matrix.msc2762_update_state`: matrix-widget-api clients that
see it answer state `read_events` from the timeline window rather than from room state, and the
widget's own state event is usually outside that window.

If the client lacks any of these, the loader SHOULD say that the widget needs a client that
supports bundle widgets.

The loader page SHOULD be served with `Cache-Control: no-cache`; a stale cached copy keeps showing
an old loader long after it has been fixed.

### Provenance

`source` is optional and informational. When the bundle was installed from a published collection,
it records where from:

| Key | Type | Meaning |
|---|---|---|
| `repo` | String | The collection, e.g. a repository `owner/name`. |
| `id` | String | The widget's id in that collection. |
| `version` | String | The version installed. |
| `sha` | String | The commit the file was taken from. |

A client MAY use it to offer an update when the collection has a newer version. It proves nothing
about the file: the sender chose it. Clients MUST NOT treat a bundle as more trusted because of
`source`, and MUST ignore a malformed `source` without ignoring the pointer.

## Potential issues

- **The key is in room state, and room state is not encrypted.** The homeserver, and anyone who
  can read the room's state, can fetch and decrypt the bundle. The encryption hides the file from
  the media repository's other users and gives integrity through the hash, but not confidentiality
  from the server. Encrypted state (e.g. [MSC3414](https://github.com/matrix-org/matrix-spec-proposals/pull/3414))
  would fix this without changing the pointer.
- **Storage doesn't follow the user.** Progress in a widget on one device is not on another. This
  is deliberate (a shared store would need a sync design of its own) but surprises users.
- **Media retention.** If the server deletes the file, the widget stops working. That is the same
  as any attachment, and better than a URL widget whose host disappears, but it is a new failure
  mode for widgets.
- **One file.** Larger widgets would want several files. A later version could point at an archive;
  single HTML files cover the small widgets this is aimed at.

## Alternatives

- **The HTML inline in the state event.** Simple, but state events are limited to 64 KiB, are
  never encrypted, and every member's client would sync the whole widget whether or not it opens
  it.
- **A `data:` or `blob:` URL in `url`.** Inherits the embedding document's origin or is blocked by
  CSP in most clients, and puts the code in a field clients treat as a location.
- **An unencrypted `mxc` URL.** Works, but loses integrity checking unless a hash is added anyway,
  and exposes the file to anyone with the URI. Reusing `EncryptedFile` gets both from a scheme
  clients already implement.
- **A dedicated widget origin** (a second domain the client controls) instead of an opaque origin.
  It gives bundles real `localStorage`, but all bundles would share it unless each gets a
  subdomain, and it requires every client to run extra infrastructure.

## Security considerations

- A bundle is arbitrary code chosen by whoever sent the state event. It gets nothing beyond what an
  ordinary widget gets: the capabilities the user approves. Clients MUST apply the same approval
  flow as for URL widgets, keyed on the hash.
- The opaque origin is the isolation boundary. A client that runs a bundle in its own origin gives
  it the user's access token and keys. Runner pages that host bundles SHOULD refuse to run unless
  their own origin is opaque (`self.origin === "null"`), so that opening the runner directly does
  nothing.
- The client MUST check incoming widget API messages by `source` (the frame's `contentWindow`),
  since the origin of every bundle is `"null"`. matrix-widget-api's transport does not check
  `source` today; this is a pre-existing gap for all widgets that matters more here.
- A bundle may still load remote resources and send data anywhere. The opaque origin isolates it
  from the client, not from the network.
- The size limit and the hash check MUST happen before the HTML is handed to the frame.
- The fallback loader runs on a third-party origin chosen by the sender. A client that does not
  support bundles trusts that origin as it trusts any widget URL.

## Unstable prefix

| Stable | Unstable |
|---|---|
| `m.bundle` (in widget `data`) | `moe.crafty.bundle` |
| manifest `id="m.widget"` | `id="zam-widget"` |

The runner messages in the implementation note (`zam-widget-runner-ready`,
`zam-widget-runner-load`, `zam-widget-storage`) are internal to one client and are not part of the
proposal.

## Dependencies

None for supporting clients. The fallback loader needs
[MSC2762](https://github.com/matrix-org/matrix-spec-proposals/pull/2762),
[MSC2876](https://github.com/matrix-org/matrix-spec-proposals/pull/2876),
[MSC2974](https://github.com/matrix-org/matrix-spec-proposals/pull/2974) and
[MSC4039](https://github.com/matrix-org/matrix-spec-proposals/pull/4039) in the client it runs in.

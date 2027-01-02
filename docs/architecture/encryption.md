# Encryption

## End-to-end encryption (`src/lib/matrix/crypto.ts`)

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

**A picked file is prepared off the page's thread.** Stripping metadata and making the thumbnail read
or draw the whole photo, so they run in `workers/uploadPrep.worker.ts` (`utils/uploadPrep.ts`); the
progressive JPEG rewrite has a worker of its own.

**A received photo is shown as a small copy** (`utils/tileImage.ts`), in the timeline and among the pins, as the
server can't make a thumbnail of an encrypted file. Making the copy decodes the whole photo: about 50 MB for
12 MP. With the debug setting `lowMemoryDecoding` (on by default on iPhones and iPads, off elsewhere) only one
is decoded at a time, because iOS kills a page that uses too much memory, and kills it again when the reloaded
page opens the same room. Device limits like this check `onIosDevice()`; `isIos()` is only true in the native
app, not in the Home Screen web app.

**A large encrypted image shows while it downloads** (`matrix/progressiveImage.ts`, `utils/frameRelay.ts`).
Partial pictures go to a canvas over the tile and over an open viewer. In the timeline they are decoded for
the tile's size, in the viewer for the screen's. The canvas stays until the real image behind it can be painted,
and a kept tile or a sharp sender thumbnail is covered only once every part of the picture has arrived in a first
version. These pixels are not checked yet: when the hash does not match, `FrameRelay.discard()` blanks them all.

**DM invite previews** (`matrix/invitePreview.ts`, `utils/invitePreview.ts`). An invitee can't read the
room until they join, so the first message of a draft DM is also sent to their sessions as an
Olm-encrypted `moe.crafty.zam.invite_preview` to-device message. The receiving Zam shows it on the invite
only when its sender is the inviter, and drops it once the invite is answered. It carries the message's
event id: while the invite is pending, deleting or editing that message (here, or in another client, seen
over sync) sends a second one that withdraws or replaces the copy. A deletion is stored as a tombstone, so
it wins over a copy that arrives later. Previews live in IndexedDB because the push decryptor can be the
one to receive them.

**Lost room keys** (`matrix/keyBackfill.ts`). A session that never got a room key asks the sender's
sessions for it over Olm. The answer starts at the key's first message, so it only goes to someone the key
was for from the start: `utils/roomKeyRecipients.ts` records the room's members when a new key's first
message is encrypted (from `installEncryptGuard`, read before the key is shared), in IndexedDB, for 60 days
and at most 500 keys per account. A recipient's device must have been known then, or be signed by its owner.
Without a record only our own verified sessions get an answer.

**History for new members** (spec v1.19, `matrix/keyBundleGuard.ts`). When the history setting is `shared` or
`world_readable`, matrix-js-sdk's `invite()` sends the invitee's signed sessions the keys to earlier messages,
and `joinRoom()` imports them. It only does so for an invite the client knows, from a session that is verified,
and only with keys whose sender marked them shareable. The guard keeps a slow or failed transfer from holding up
or failing the invite or the join, and retries a failed import. We have only the inviter's word for who wrote
those messages, so their shield names the inviter (`utils/eventShield.ts`). The invite panel and the room's
history setting say that earlier messages are shared.

**Rooms that have not loaded** (`matrix/unknownRoomGuard.ts`). matrix-js-sdk sends an event for a room it
does not know in plain text, without an error, and for a moment after a start that is every room. The
guard wraps the client's `encryptEventIfNeeded`, which every event passes through: it waits for the room,
and without one it refuses to send unless the server says the room is not encrypted.

## Native vault (`nativeVault.ts`, `idbMirror.ts`)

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

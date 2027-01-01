# Local message index

Search for encrypted rooms runs on a per-device IndexedDB index of decrypted messages. The
server can't read them, so `searchLocalIndex` / `searchLocalIndexRooms` scan blocks off the main
thread in `searchIndex.worker.ts` (`utils/searchIndexWorker.ts`, falling back in-process where
Workers are unavailable). Background crawling and automatic peer sync pause on metered connections
(`utils/networkMetered.ts`) unless the user turns `pauseIndexOnMetered` off, which also lets the
Android prefetch worker run on metered networks.

- **Format 2 / Format 3 blocks** (`fmt: 2 | 3` rows, `utils/indexBlock.ts`): columnar metadata
  (senders, msgtypes, timestamps, hashes, flags, plus `FLAG_L` in Format 3 for plain/HTML links)
  and message bodies, both PPMd-compressed by the WASM codec in `native/ppmd-wasm`. Format 3 blocks
  also carry a per-block normalized trigram Bloom filter (`utils/trigramBloom.ts`) and `editMinTs`
  on the IndexedDB row. `scanBlocksForSearch` (`utils/indexSearchScan.ts`) prunes blocks outside
  `before:`/`after:`, skips non-matching Bloom filters, and checks `meta` alone for `from:`/`has:`
  before touching `body`, with a second pass checking edit targets in skipped newer blocks.
  Entries carry `h`, a 32-bit FNV-1a hash of the event id, never the full id. Tombstones (REDACTED)
  keep full ids. Legacy rows (deflated JSON, no `fmt`) are read until migrated.
- **Migration**: once per DB, on the write chain (`migrateLegacyIndex`). Each room with legacy
  rows is rewritten in one transaction: duplicates dropped, tombstoned messages dropped,
  blocks re-cut. A META flag records completion, and an interrupted room is redone.
- **Dedup**: a message's key is `h:t`. `writeRoom` skips keys already stored (per-room
  in-memory `Set`, built lazily by `roomCache`), so restarts and re-crawls don't store twice.
- **Compaction**: after a write, when a room has 8 or more blocks whose bodies are under
  512 KiB, adjacent blocks are merged up to 1 MiB of body (`maybeCompact`, `planCompaction`).
  Keys don't change, so the cache stays valid.
- **Matching**: a message is identified by (hash, timestamp), never by the 32-bit hash alone.
  Redactions store the redacted event's timestamp; an edit stores its original's timestamp (`ot`), found
  from the loaded event or `GET /event`. An edit without `ot` links to nothing and stands alone.
  A redaction whose lookup failed is stored `pending` and retried (live tick, and once at start,
  backing off to 6 h); until then it matches nothing by hash. An edit whose original lookup failed
  is listed in the room's pending origins (META `origins:<room>`) and retried the same way.
  A server answer of not-found clears either entry for good (full-id checks still apply).
- **Search hits** carry placeholder ids `$zamidx_<hash>_<ts>`. `jumpTo` in
  `MessageSearchPanel` calls `resolveIndexedEventId`: the server's `timestamp_to_event`,
  then `/context` around it, picking the event whose hash and timestamp match.
- **Peer sync** (`utils/eventIndexSync.ts`): when multiple verified devices are eligible, a
  `probe` / `info` round elects the single best non-busy peer (falling back to broadcast for older
  devices). Requests carry `fmt: [2, 3]` plus per-room redaction digests (`redacted`); peers answer
  in the highest mutually supported format (`fmt: 2` or `fmt: 3`), send missing redaction tombstones
  (`moe.crafty.zam.index_sync.redactions`) so receivers scrub offline-missed redactions, and stream
  missing/audited time windows.
- **Searching on another device** (`matrix/peerSearch.ts`): a device without an index, or with an
  incomplete one, sends the query to all its verified sessions over to-device messages. The first answer
  from a complete index ends the search; after an incomplete one it waits for the others. Over Tor an
  answer can take many seconds, so the limits are long and the panel shows the server's results meanwhile.

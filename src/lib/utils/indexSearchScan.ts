/**
 * Block-pruning search scanner for Format 2/3 and legacy room index blocks.
 *
 * Shared by the search Web Worker and the in-process fallback so both run the
 * exact same pruning and cross-block edit reconciliation logic.
 */
import {
    decodeLegacyBlock,
    entryKey,
    legacyToCompact,
    redactionKeyOf,
    resolveEntries,
    searchEntries,
} from "./eventIndex";
import {
    decodeBlockMetaSummary,
    decodeIndexBlock,
    ppmdBlockCodec,
    type BlockCodec,
    type BlockMetaSummary,
    type CompactEntry,
} from "./indexBlock";
import { isFullMxid, type ParsedSearchQuery } from "./messageSearch";
import { bloomMayMatch } from "./trigramBloom";

export type ScanBlockInput =
    | {
          fmt: 2 | 3;
          minTs: number;
          maxTs: number;
          meta: Uint8Array;
          body: Uint8Array;
          bloom?: Uint8Array;
          /** Minimum `ot` among edits in this block, or null if none exist. */
          editMinTs?: number | null;
      }
    | {
          fmt?: undefined;
          minTs: number;
          maxTs: number;
          z: boolean;
          data: Uint8Array;
      };

export interface ScanBlocksInput {
    blocks: ScanBlockInput[];
    tail: CompactEntry[];
    redacted: readonly string[];
    parsed: ParsedSearchQuery;
    limit?: number;
    codec?: BlockCodec;
    onPartial?: (entries: CompactEntry[]) => void;
    isCancelled?: () => boolean;
}

const PARTIAL_AFTER = 8;

function isV2OrV3(
    b: ScanBlockInput,
): b is Extract<ScanBlockInput, { fmt: 2 | 3 }> {
    return b.fmt === 2 || b.fmt === 3;
}

function metaMatchesQuery(
    meta: BlockMetaSummary,
    parsed: ParsedSearchQuery,
): boolean {
    if (parsed.senders.length > 0) {
        const anySender = parsed.senders.some((s) =>
            isFullMxid(s)
                ? meta.senders.includes(s)
                : meta.senders.some((ms) =>
                      ms.toLowerCase().includes(s.toLowerCase()),
                  ),
        );
        if (!anySender) return false;
    }
    if (parsed.has.length > 0) {
        const anyHas = parsed.has.some((h) => {
            switch (h) {
                case "image":
                    return meta.msgtypes.includes("m.image");
                case "video":
                    return meta.msgtypes.includes("m.video");
                case "file":
                    return meta.msgtypes.includes("m.file");
                case "audio":
                    return meta.msgtypes.includes("m.audio");
                case "voice":
                    return meta.hasVoice;
                case "link":
                    // Format 2 did not store FLAG_L, so stay conservative on v2.
                    return meta.version >= 3 ? meta.hasLink : true;
            }
        });
        if (!anyHas) return false;
    }
    return true;
}

function metaTouchesBefore(meta: BlockMetaSummary, beforeTs: number): boolean {
    for (let i = 0; i < meta.targetTs.length; i++) {
        if (meta.targetTs[i] < beforeTs) return true;
    }
    return false;
}

function metaTargetsCandidate(
    meta: BlockMetaSummary,
    candidateKeys: ReadonlySet<string>,
): boolean {
    for (let i = 0; i < meta.targets.length; i++) {
        if (
            candidateKeys.has(redactionKeyOf(meta.targets[i], meta.targetTs[i]))
        ) {
            return true;
        }
    }
    return false;
}

export async function scanBlocksForSearch(
    input: ScanBlocksInput,
): Promise<CompactEntry[]> {
    const {
        blocks,
        tail,
        redacted,
        parsed,
        limit = 500,
        codec = ppmdBlockCodec,
        onPartial,
        isCancelled,
    } = input;
    if (isCancelled?.()) return [];

    const redactedSet = new Set(redacted);
    const sorted = blocks.slice().sort((a, b) => b.maxTs - a.maxTs);
    const all: CompactEntry[] = [...tail];
    const skippedNewer: {
        block: Extract<ScanBlockInput, { fmt: 2 | 3 }>;
        meta?: BlockMetaSummary;
    }[] = [];

    const needsMetaCheck = parsed.senders.length > 0 || parsed.has.length > 0;

    for (let i = 0; i < sorted.length; i++) {
        if (isCancelled?.()) return [];
        const b = sorted[i];

        if (!isV2OrV3(b)) {
            const entries = (await decodeLegacyBlock(b)).map((e) =>
                legacyToCompact(e),
            );
            all.push(...entries);
        } else {
            let decodedMeta: BlockMetaSummary | undefined;
            const getMeta = () => {
                if (!decodedMeta) {
                    decodedMeta = decodeBlockMetaSummary(
                        { meta: b.meta, body: b.body },
                        codec,
                    );
                }
                return decodedMeta;
            };

            let skip = false;
            // 1. Date pruning (zero decode when editMinTs is known).
            if (parsed.afterTs !== undefined && b.maxTs < parsed.afterTs) {
                skip = true;
            } else if (
                parsed.beforeTs !== undefined &&
                b.minTs >= parsed.beforeTs
            ) {
                if (
                    b.editMinTs === null ||
                    (b.editMinTs !== undefined &&
                        b.editMinTs >= parsed.beforeTs)
                ) {
                    skip = true;
                } else if (b.editMinTs === undefined) {
                    if (!metaTouchesBefore(getMeta(), parsed.beforeTs)) {
                        skip = true;
                    }
                }
            }

            // 2. Per-block trigram Bloom filter (zero PPMd decode).
            if (!skip && b.bloom && !bloomMayMatch(b.bloom, parsed)) {
                skip = true;
                if (b.editMinTs !== null) {
                    skippedNewer.push({ block: b });
                }
            }

            // 3. Meta-only pruning (decodes meta, skips order-8 body PPMd).
            if (!skip && needsMetaCheck) {
                const meta = getMeta();
                if (!metaMatchesQuery(meta, parsed)) {
                    skip = true;
                    if (meta.hasEdits) {
                        skippedNewer.push({ block: b, meta });
                    }
                }
            }

            if (!skip) {
                all.push(
                    ...decodeIndexBlock({ meta: b.meta, body: b.body }, codec),
                );
            }
        }

        if (
            onPartial &&
            i === PARTIAL_AFTER - 1 &&
            sorted.length > PARTIAL_AFTER
        ) {
            onPartial(
                searchEntries(resolveEntries(all, redactedSet), parsed, limit),
            );
        }
    }

    if (isCancelled?.()) return [];

    let resolved = resolveEntries(all, redactedSet);
    let hits = searchEntries(resolved, parsed, limit);

    // Pass 2: if newer blocks were skipped (by Bloom or meta pruning) while older
    // blocks yielded candidate hits, check whether any skipped newer block holds
    // an edit whose original is one of those candidates (so an edit that removed
    // a search term or changed sender/link status hides the stale original).
    if (skippedNewer.length > 0 && hits.length > 0) {
        const candidateKeys = new Set(hits.map((e) => entryKey(e)));
        let minCandidateTs = Infinity;
        let maxCandidateTs = -Infinity;
        for (const h of hits) {
            if (h.t < minCandidateTs) minCandidateTs = h.t;
            if (h.t > maxCandidateTs) maxCandidateTs = h.t;
        }
        let addedAny = false;
        for (const item of skippedNewer) {
            if (isCancelled?.()) return [];
            const { block } = item;
            if (block.maxTs < minCandidateTs) continue;
            if (
                block.editMinTs !== undefined &&
                (block.editMinTs === null || block.editMinTs > maxCandidateTs)
            ) {
                continue;
            }
            const meta =
                item.meta ??
                decodeBlockMetaSummary(
                    { meta: block.meta, body: block.body },
                    codec,
                );
            if (!metaTargetsCandidate(meta, candidateKeys)) continue;
            all.push(
                ...decodeIndexBlock(
                    { meta: block.meta, body: block.body },
                    codec,
                ),
            );
            addedAny = true;
        }
        if (addedAny) {
            resolved = resolveEntries(all, redactedSet);
            hits = searchEntries(resolved, parsed, limit);
        }
    }

    return hits;
}

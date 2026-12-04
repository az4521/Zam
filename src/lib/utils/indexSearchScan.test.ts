import { beforeAll, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { initPpmd } from "./ppmd";
import {
    decodeIndexBlock,
    encodeIndexBlock,
    eventIdHash,
    ppmdBlockCodec,
    storedBlockCodec,
    type BlockCodec,
    type CompactEntry,
} from "./indexBlock";
import { parseSearchQuery } from "./messageSearch";
import { buildBlockBloom } from "./trigramBloom";
import { scanBlocksForSearch, type ScanBlockInput } from "./indexSearchScan";

beforeAll(async () => {
    await initPpmd(readFileSync("src/lib/utils/ppmd.wasm"));
});

const entry = (
    id: string,
    t: number,
    b: string,
    extra: Partial<CompactEntry> = {},
): CompactEntry => ({
    h: eventIdHash(id),
    s: "@alice:x",
    t,
    m: "m.text",
    b,
    ...extra,
});

function makeV3Block(
    entries: CompactEntry[],
    opts: { withBloom?: boolean; codec?: BlockCodec } = {},
): ScanBlockInput {
    const codec = opts.codec ?? ppmdBlockCodec;
    const enc = encodeIndexBlock(entries, codec, 3);
    const minTs = Math.min(...entries.map((e) => e.t));
    const maxTs = Math.max(...entries.map((e) => e.t));
    let editMinTs: number | null = null;
    for (const e of entries) {
        if (e.ot !== undefined) {
            editMinTs = editMinTs === null ? e.ot : Math.min(editMinTs, e.ot);
        }
    }
    return {
        fmt: 3,
        minTs,
        maxTs,
        meta: enc.meta,
        body: enc.body,
        ...(opts.withBloom !== false
            ? { bloom: buildBlockBloom(entries) }
            : {}),
        editMinTs,
    };
}

describe("scanBlocksForSearch", () => {
    it("skips blocks outside before:/after: without decoding", async () => {
        let bodyDecodes = 0;
        const trackingCodec: BlockCodec = {
            encode: (raw, kind) => storedBlockCodec.encode(raw, kind),
            decode(data, rawSize, codec, p1, p2) {
                // body calls in storedBlockCodec can be spotted by wrapping:
                return storedBlockCodec.decode(data, rawSize, codec, p1, p2);
            },
        };
        const b1 = makeV3Block([entry("$1", 1_000_000, "january message")], {
            codec: trackingCodec,
        });
        const b2 = makeV3Block([entry("$2", 5_000_000, "may message")], {
            codec: trackingCodec,
        });
        const b3 = makeV3Block([entry("$3", 9_000_000, "september message")], {
            codec: trackingCodec,
        });

        const spyCodec: BlockCodec = {
            encode: trackingCodec.encode,
            decode(data, rawSize, codec, p1, p2) {
                bodyDecodes++;
                return storedBlockCodec.decode(data, rawSize, codec, p1, p2);
            },
        };

        const hits = await scanBlocksForSearch({
            blocks: [b1, b2, b3],
            tail: [],
            redacted: [],
            parsed: parseSearchQuery("after:1969-12-31"),
            codec: spyCodec,
        });
        expect(hits).toHaveLength(3);
        bodyDecodes = 0;

        // Only b2 is in (2_000_000, 6_000_000).
        const parsed = parseSearchQuery("message");
        parsed.afterTs = 2_000_000;
        parsed.beforeTs = 6_000_000;
        const ranged = await scanBlocksForSearch({
            blocks: [b1, b2, b3],
            tail: [],
            redacted: [],
            parsed,
            codec: spyCodec,
        });
        expect(ranged.map((e) => e.b)).toEqual(["may message"]);
        // Only b2 decoded (meta + body = 2 decode calls); b1 and b3 had 0 decodes.
        expect(bodyDecodes).toBe(2);
    });

    it("prunes non-matching blocks via Bloom filter without decoding", async () => {
        let decodeCalls = 0;
        const spyCodec: BlockCodec = {
            encode: ppmdBlockCodec.encode,
            decode(data, rawSize, codec, p1, p2) {
                decodeCalls++;
                return ppmdBlockCodec.decode(data, rawSize, codec, p1, p2);
            },
        };
        const blocks = [
            makeV3Block(
                Array.from({ length: 50 }, (_, i) =>
                    entry(`$a${i}`, 1000 + i, `boring chat ${i}`),
                ),
            ),
            makeV3Block(
                Array.from({ length: 50 }, (_, i) =>
                    entry(
                        `$b${i}`,
                        2000 + i,
                        i === 10
                            ? "secret xylophonequartz token"
                            : `other chat ${i}`,
                    ),
                ),
            ),
            makeV3Block(
                Array.from({ length: 50 }, (_, i) =>
                    entry(`$c${i}`, 3000 + i, `newest chat ${i}`),
                ),
            ),
        ];

        const hits = await scanBlocksForSearch({
            blocks,
            tail: [],
            redacted: [],
            parsed: parseSearchQuery("xylophonequartz"),
            codec: spyCodec,
        });
        expect(hits.map((e) => e.b)).toEqual(["secret xylophonequartz token"]);
        // Only the middle block decoded (meta + body = 2 decode calls).
        expect(decodeCalls).toBe(2);
    });

    it("prunes via meta only on from:/has: queries without decoding bodies", async () => {
        const b1 = makeV3Block([entry("$1", 100, "plain text")], {
            withBloom: false,
            codec: storedBlockCodec,
        });
        const b2 = makeV3Block(
            [
                entry("$2", 200, "linked text", {
                    s: "@bob:x",
                    l: 1,
                }),
            ],
            { withBloom: false, codec: storedBlockCodec },
        );
        const bodySet = new Set([
            (b1 as { body: Uint8Array }).body,
            (b2 as { body: Uint8Array }).body,
        ]);
        let bodyDecodes = 0;
        const spyCodec: BlockCodec = {
            encode: storedBlockCodec.encode,
            decode(data, rawSize, codec, p1, p2) {
                if (bodySet.has(data)) bodyDecodes++;
                return storedBlockCodec.decode(data, rawSize, codec, p1, p2);
            },
        };

        const hits = await scanBlocksForSearch({
            blocks: [b1, b2],
            tail: [],
            redacted: [],
            parsed: parseSearchQuery("from:@bob:x has:link"),
            codec: spyCodec,
        });
        expect(hits.map((e) => e.b)).toEqual(["linked text"]);
        // b1 meta failed sender check, so only b2's body was decoded.
        expect(bodyDecodes).toBe(1);
    });

    it("reconciles cross-block edits when a newer block was Bloom-skipped", async () => {
        // Older block has original message matching "needle".
        const older = makeV3Block([
            entry("$orig", 1000, "original needle text"),
            entry("$keep", 1100, "second needle message"),
        ]);
        // Newer block edits $orig so it no longer contains "needle" — its Bloom
        // does not match "needle", yet Pass 2 must still apply the edit!
        const newer = makeV3Block([
            entry("$edit", 5000, "rewritten completely", {
                o: eventIdHash("$orig"),
                ot: 1000,
            }),
        ]);

        const hits = await scanBlocksForSearch({
            blocks: [older, newer],
            tail: [],
            redacted: [],
            parsed: parseSearchQuery("needle"),
        });
        expect(hits.map((e) => e.b)).toEqual(["second needle message"]);
    });

    it("stays conservative for has:link on Format 2 blocks (which lack FLAG_L)", async () => {
        const encV2 = encodeIndexBlock(
            [entry("$1", 100, "see https://example.com", { l: 1 })],
            ppmdBlockCodec,
            2,
        );
        const v2Block: ScanBlockInput = {
            fmt: 2,
            minTs: 100,
            maxTs: 100,
            meta: encV2.meta,
            body: encV2.body,
            editMinTs: null,
        };
        const hits = await scanBlocksForSearch({
            blocks: [v2Block],
            tail: [],
            redacted: [],
            parsed: parseSearchQuery("has:link"),
        });
        expect(hits).toHaveLength(1);
        // Double-check decoded v2 does not carry l: 1.
        expect(decodeIndexBlock(encV2)[0].l).toBeUndefined();
    });

    it("streams partial results after 8 blocks and honors cancellation", async () => {
        const blocks = Array.from({ length: 10 }, (_, i) =>
            makeV3Block([entry(`$m${i}`, (i + 1) * 1000, `hello world ${i}`)]),
        );
        let partials = 0;
        const hits = await scanBlocksForSearch({
            blocks,
            tail: [],
            redacted: [],
            parsed: parseSearchQuery("hello"),
            onPartial: () => {
                partials++;
            },
        });
        expect(partials).toBe(1);
        expect(hits).toHaveLength(10);

        const cancelled = await scanBlocksForSearch({
            blocks,
            tail: [],
            redacted: [],
            parsed: parseSearchQuery("hello"),
            isCancelled: () => true,
        });
        expect(cancelled).toEqual([]);
    });
});

import { describe, it, expect } from "vitest";
import {
    capPresets,
    mergeThemePresets,
    presetStamp,
    EMPTY_PRESET_COLLECTION,
    PRESET_LIMIT,
    TOMBSTONE_TTL_MS,
    type PresetCollection,
} from "./themePresetMerge";
import type { CustomPreset } from "./themePreset";

const DAY = 24 * 60 * 60 * 1000;
const NOW = 10_000_000_000_000;
// Stamps in these tests are offsets from a recent base, so every tombstone is
// inside the 90-day window and survives pruning unless a test says otherwise.
const BASE = NOW - 30 * DAY;
const at = (n: number): number => BASE + n;

/** A preset saved at offset `n` (or a legacy entry with no stamp). */
function preset(n?: number, base: CustomPreset["base"] = "dark"): CustomPreset {
    const p: CustomPreset = { base, colors: {} };
    if (n !== undefined) p.updatedAt = at(n);
    return p;
}

function coll(
    presets: Record<string, CustomPreset> = {},
    tombstones: Record<string, number> = {},
): PresetCollection {
    return { presets, tombstones };
}

function merge(local: PresetCollection, remote: PresetCollection) {
    return mergeThemePresets(local, remote, NOW);
}

describe("mergeThemePresets: union", () => {
    it("keeps presets that exist only on this device", () => {
        const out = merge(coll({ A: preset(1) }), coll({ B: preset(2) }));
        expect(Object.keys(out.presets).sort()).toEqual(["A", "B"]);
    });

    it("keeps presets that exist only on the remote", () => {
        const out = merge(coll(), coll({ B: preset(2, "light") }));
        expect(out.presets.B).toEqual(preset(2, "light"));
    });

    it("merging two empty collections gives an empty collection", () => {
        expect(merge(EMPTY_PRESET_COLLECTION, EMPTY_PRESET_COLLECTION)).toEqual(
            EMPTY_PRESET_COLLECTION,
        );
    });
});

describe("mergeThemePresets: newer updatedAt wins", () => {
    it("keeps the local copy when it is newer", () => {
        const out = merge(
            coll({ A: preset(200, "amoled") }),
            coll({ A: preset(100, "light") }),
        );
        expect(out.presets.A.base).toBe("amoled");
    });

    it("keeps the remote copy when it is newer", () => {
        const out = merge(
            coll({ A: preset(100, "amoled") }),
            coll({ A: preset(200, "light") }),
        );
        expect(out.presets.A.base).toBe("light");
    });

    it("on a tie, prefers the remote copy", () => {
        const out = merge(
            coll({ A: preset(100, "amoled") }),
            coll({ A: preset(100, "light") }),
        );
        expect(out.presets.A.base).toBe("light");
    });

    it("treats a legacy entry without updatedAt as 0", () => {
        const out = merge(
            coll({ A: preset(undefined, "amoled") }),
            coll({ A: preset(1, "light") }),
        );
        expect(out.presets.A.base).toBe("light");
    });

    it("two legacy entries tie and prefer the remote copy", () => {
        const out = merge(
            coll({ A: preset(undefined, "amoled") }),
            coll({ A: preset(undefined, "light") }),
        );
        expect(out.presets.A.base).toBe("light");
    });

    it("presetStamp reads updatedAt and defaults legacy entries to 0", () => {
        expect(presetStamp(preset(undefined))).toBe(0);
        expect(presetStamp(preset(42))).toBe(at(42));
    });
});

describe("mergeThemePresets: tombstones", () => {
    it("a tombstone removes an entry that is not newer than it (remote delete)", () => {
        const out = merge(coll({ A: preset(100) }), coll({}, { A: at(200) }));
        expect(out.presets.A).toBeUndefined();
    });

    it("a tombstone removes an entry with an identical timestamp", () => {
        const out = merge(coll({ A: preset(200) }), coll({}, { A: at(200) }));
        expect(out.presets.A).toBeUndefined();
    });

    it("a tombstone from the local side also removes a stale remote entry", () => {
        const out = merge(coll({}, { A: at(200) }), coll({ A: preset(100) }));
        expect(out.presets.A).toBeUndefined();
        expect(out.tombstones.A).toBe(at(200));
    });

    it("a later save beats an older tombstone and clears it", () => {
        const out = merge(coll({ A: preset(300) }), coll({}, { A: at(200) }));
        expect(out.presets.A).toEqual(preset(300));
        expect(out.tombstones.A).toBeUndefined();
    });

    it("keeps the newer of two tombstones", () => {
        const out = merge(coll({}, { A: at(100) }), coll({}, { A: at(250) }));
        expect(out.tombstones.A).toBe(at(250));
    });

    it("keeps a tombstone that has no surviving preset", () => {
        const out = merge(coll({}, { A: NOW - DAY }), EMPTY_PRESET_COLLECTION);
        expect(out.tombstones).toEqual({ A: NOW - DAY });
    });

    it("a legacy (unstamped) entry loses to any tombstone", () => {
        const out = merge(
            coll({ A: preset(undefined) }),
            coll({}, { A: at(0) }),
        );
        expect(out.presets.A).toBeUndefined();
        expect(out.tombstones.A).toBe(at(0));
    });

    it("a tombstone for a name with no preset anywhere is kept", () => {
        const out = merge(coll({}, { Gone: at(5) }), coll({}, {}));
        expect(out.tombstones).toEqual({ Gone: at(5) });
        expect(out.presets).toEqual({});
    });

    it("prunes tombstones older than 90 days", () => {
        const old = NOW - TOMBSTONE_TTL_MS - 1;
        const fresh = NOW - TOMBSTONE_TTL_MS + DAY;
        const out = merge(
            coll({}, { OLD: old, FRESH: fresh }),
            EMPTY_PRESET_COLLECTION,
        );
        expect(out.tombstones).toEqual({ FRESH: fresh });
    });

    it("keeps a tombstone exactly at the 90 day boundary", () => {
        const edge = NOW - TOMBSTONE_TTL_MS;
        const out = merge(coll({}, { A: edge }), EMPTY_PRESET_COLLECTION);
        expect(out.tombstones.A).toBe(edge);
    });

    it("pruning does not drop a preset that a newer save revived", () => {
        const old = NOW - TOMBSTONE_TTL_MS - DAY;
        const out = merge(
            coll({ A: preset(undefined) }, { A: old }),
            coll(
                { A: { base: "light", colors: {}, updatedAt: NOW - DAY } },
                {},
            ),
        );
        expect(out.presets.A.base).toBe("light");
        expect(out.tombstones).toEqual({});
    });
});

describe("mergeThemePresets: cap", () => {
    it("merges never exceed PRESET_LIMIT", () => {
        const local: Record<string, CustomPreset> = {};
        const remote: Record<string, CustomPreset> = {};
        for (let i = 0; i < PRESET_LIMIT; i++) local[`L${i}`] = preset(i + 1);
        for (let i = 0; i < PRESET_LIMIT; i++)
            remote[`R${i}`] = preset(i + 1000);
        const out = merge(coll(local), coll(remote));
        expect(Object.keys(out.presets).length).toBe(PRESET_LIMIT);
    });

    it("drops the oldest by updatedAt, never the newest", () => {
        const presets: Record<string, CustomPreset> = {};
        for (let i = 1; i <= PRESET_LIMIT + 2; i++)
            presets[`P${i}`] = preset(i);
        const out = capPresets(presets, PRESET_LIMIT);
        expect(out.P1).toBeUndefined();
        expect(out.P2).toBeUndefined();
        expect(out[`P${PRESET_LIMIT + 2}`]).toBeDefined();
        expect(Object.keys(out).length).toBe(PRESET_LIMIT);
    });

    it("drops legacy (unstamped) entries before any stamped one", () => {
        const presets: Record<string, CustomPreset> = {
            LEGACY: preset(undefined),
            NEW: preset(5),
        };
        const out = capPresets(presets, 1);
        expect(Object.keys(out)).toEqual(["NEW"]);
    });

    it("breaks ties by name so the result is deterministic", () => {
        const presets: Record<string, CustomPreset> = {
            b: preset(1),
            a: preset(1),
        };
        expect(Object.keys(capPresets(presets, 1))).toEqual(["b"]);
    });

    it("returns the input unchanged when within the limit", () => {
        const presets = { A: preset(1) };
        expect(capPresets(presets, 5)).toBe(presets);
    });
});

describe("mergeThemePresets: purity and convergence", () => {
    it("does not mutate its inputs", () => {
        const local = coll({ A: preset(1) }, { B: at(5) });
        const remote = coll({ C: preset(2) });
        const snapshot = JSON.stringify([local, remote]);
        merge(local, remote);
        expect(JSON.stringify([local, remote])).toBe(snapshot);
    });

    it("gives the same result regardless of argument order when stamps differ", () => {
        const a = coll({ A: preset(1, "amoled") }, { X: at(4) });
        const b = coll({ A: preset(9, "light") }, {});
        expect(merge(a, b)).toEqual(merge(b, a));
    });

    it("merging with the result again is a no-op", () => {
        const once = merge(coll({ A: preset(10) }), coll({}, { B: at(3) }));
        expect(merge(once, once)).toEqual(once);
    });
});

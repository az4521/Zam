// Merge rules for the synced custom theme presets (see stores/customizationSync).
//
// Each device edits its own copy of the preset collection, so a pull must
// combine two collections rather than replace one. The rules:
//   - Union by name. When both sides hold a name, the entry with the newer
//     `updatedAt` wins; a legacy entry without one counts as 0, and a tie goes
//     to the remote copy.
//   - A deletion is a tombstone: `name -> deletedAt`. A tombstone removes any
//     entry whose `updatedAt` is not newer than it. A save later than the
//     tombstone beats it, and the tombstone is dropped.
//   - Tombstones older than TOMBSTONE_TTL_MS are pruned.
//   - The collection holds at most PRESET_LIMIT presets. Over the limit the
//     oldest by `updatedAt` are dropped, never the newest.

import type { CustomPreset } from "./themePreset";

/** Most custom presets kept. Over this, the oldest by `updatedAt` are dropped. */
export const PRESET_LIMIT = 200;

/** How long a deletion is remembered. Past this, a stale copy can resurrect it. */
export const TOMBSTONE_TTL_MS = 90 * 24 * 60 * 60 * 1000;

export interface PresetCollection {
    presets: Record<string, CustomPreset>;
    tombstones: Record<string, number>;
}

export const EMPTY_PRESET_COLLECTION: PresetCollection = {
    presets: {},
    tombstones: {},
};

/** When a preset was last saved. Legacy entries (no stamp) count as 0. */
export function presetStamp(preset: CustomPreset): number {
    return preset.updatedAt ?? 0;
}

function maxDefined(a: number | undefined, b: number | undefined) {
    if (a === undefined) return b;
    if (b === undefined) return a;
    return Math.max(a, b);
}

/**
 * Drop the oldest presets (by `updatedAt`, then name) until at most `limit`
 * remain. Returns the input unchanged when it is already within the limit.
 */
export function capPresets(
    presets: Record<string, CustomPreset>,
    limit: number = PRESET_LIMIT,
): Record<string, CustomPreset> {
    const names = Object.keys(presets);
    if (names.length <= limit) return presets;
    const oldestFirst = [...names].sort(
        (a, b) =>
            presetStamp(presets[a]) - presetStamp(presets[b]) ||
            (a < b ? -1 : a > b ? 1 : 0),
    );
    const dropped = new Set(oldestFirst.slice(0, names.length - limit));
    const kept: Record<string, CustomPreset> = {};
    for (const name of names) {
        if (!dropped.has(name)) kept[name] = presets[name];
    }
    return kept;
}

/**
 * Combine this device's preset collection with the remote one. Pure: no
 * storage, no store access. `now` is injected so pruning is testable.
 */
export function mergeThemePresets(
    local: PresetCollection,
    remote: PresetCollection,
    now: number = Date.now(),
): PresetCollection {
    const names = new Set([
        ...Object.keys(local.presets),
        ...Object.keys(remote.presets),
        ...Object.keys(local.tombstones),
        ...Object.keys(remote.tombstones),
    ]);
    const cutoff = now - TOMBSTONE_TTL_MS;
    const presets: Record<string, CustomPreset> = {};
    const tombstones: Record<string, number> = {};

    for (const name of names) {
        const l = local.presets[name];
        const r = remote.presets[name];
        const winner =
            l && r ? (presetStamp(l) > presetStamp(r) ? l : r) : (l ?? r);
        const tomb = maxDefined(
            local.tombstones[name],
            remote.tombstones[name],
        );

        // No deletion, or a save newer than it: the entry survives and the
        // tombstone (if any) is cleared.
        if (winner && (tomb === undefined || presetStamp(winner) > tomb)) {
            presets[name] = winner;
            continue;
        }
        // Deleted (or nothing left to keep): remember the deletion while fresh.
        if (tomb !== undefined && tomb >= cutoff) tombstones[name] = tomb;
    }

    return { presets: capPresets(presets), tombstones };
}

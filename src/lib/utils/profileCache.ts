// Pure rules for the persisted extended-profile cache: what may be stored, how
// many users are kept, which records go first, and whether a refresh changed
// anything. The IndexedDB side is matrix/profileCacheStore.ts, and the
// in-memory side is stores/profileFields.svelte.ts.
//
// Cached profiles are untrusted exactly like fresh ones: they are read through
// the same accessors (readField, parsePronouns, ...) and rendered through the
// same sanitising paths. Nothing here treats a stored value as trusted.
import type { ExtendedProfile } from "$lib/utils/extendedProfile";

/** Users kept per account. The least recently opened go first. */
export const PROFILE_CACHE_MAX_USERS = 300;

/** Largest serialised profile written to disk (characters, roughly bytes). */
export const PROFILE_CACHE_MAX_ENTRY_SIZE = 32 * 1024;

/** A stored `used` stamp is only rewritten once it is this old (cheap LRU). */
export const PROFILE_CACHE_TOUCH_MS = 6 * 60 * 60 * 1000;

/**
 * JSON with object keys sorted at every depth, so two equal profiles compare
 * equal however the server ordered them.
 */
export function canonicalJson(value: unknown): string {
    return JSON.stringify(value, (_key, v: unknown) =>
        v && typeof v === "object" && !Array.isArray(v)
            ? Object.fromEntries(
                  Object.keys(v as object)
                      .sort()
                      .map((k) => [k, (v as Record<string, unknown>)[k]]),
              )
            : v,
    );
}

/** Whether two profiles hold the same fields with the same values. */
export function sameProfile(
    a: ExtendedProfile | null | undefined,
    b: ExtendedProfile | null | undefined,
): boolean {
    return canonicalJson(a ?? {}) === canonicalJson(b ?? {});
}

/**
 * The outcome of a successful refresh. The server's answer is the whole
 * profile, so a field it no longer has is gone from `profile` (that is how a
 * deleted field disappears), and `changed` says whether anything differs and
 * the disk copy needs rewriting.
 */
export function refreshedProfile(
    previous: ExtendedProfile | null | undefined,
    fresh: ExtendedProfile,
): { profile: ExtendedProfile; changed: boolean } {
    const profile = { ...fresh };
    return { profile, changed: !sameProfile(previous, profile) };
}

/** A value read back from storage, kept only when it is a plain object. */
export function asStoredProfile(value: unknown): ExtendedProfile | null {
    return value && typeof value === "object" && !Array.isArray(value)
        ? (value as ExtendedProfile)
        : null;
}

/** Whether a profile is small enough to keep on disk. */
export function fitsCache(profile: ExtendedProfile): boolean {
    return canonicalJson(profile).length <= PROFILE_CACHE_MAX_ENTRY_SIZE;
}

/**
 * The keys to delete so that at most `max` records remain, least recently
 * used first. Empty while the count is within the cap.
 */
export function evictionOrder(
    records: readonly { key: string; used: number }[],
    max: number = PROFILE_CACHE_MAX_USERS,
): string[] {
    const excess = records.length - max;
    if (excess <= 0) return [];
    return [...records]
        .sort((a, b) => a.used - b.used)
        .slice(0, excess)
        .map((r) => r.key);
}

/** Whether a record's `used` stamp is old enough to be rewritten. */
export function needsTouch(used: number, now: number): boolean {
    return now - used >= PROFILE_CACHE_TOUCH_MS;
}

import { fetchExtendedProfile } from "$lib/matrix/client";
import { auth } from "$lib/stores/auth.svelte";
import {
    activeBase,
    getPresetColors,
    settingsState,
} from "$lib/stores/settings.svelte";
import {
    PROFILE_FIELDS,
    parseColourPreference,
    readField,
    type ExtendedProfile,
} from "$lib/utils/extendedProfile";
import { setBounded } from "$lib/utils/boundedCollections";
import { pickNameColour } from "$lib/utils/nameColour";
import { onSessionTeardown } from "$lib/utils/sessionCleanup";
import { resolveEffectiveColors } from "$lib/utils/themePalette";

// Other users' extended profiles (pronouns, bio, name colour...), fetched
// lazily and cached. The timeline asks for every sender it draws, so requests
// are de-duplicated and capped rather than fired all at once.

const TTL_MS = 10 * 60 * 1000;
const FAILURE_TTL_MS = 60 * 1000;
const MAX_CONCURRENT = 4;

interface Entry {
    profile: ExtendedProfile;
    expires: number;
    fetched: number;
}

class ProfileFieldsState {
    /** Bumped whenever an entry lands, so readers re-derive. */
    tick = $state(0);
}

export const profileFieldsState = new ProfileFieldsState();

const cache = new Map<string, Entry>();
const queued: string[] = [];
const inFlight = new Set<string>();

/** Generous: a normal session never reaches it, so no profile is refetched. */
const PROFILE_CACHE_MAX = 3000;

/** Insert, evicting the oldest entries past the cap. */
function putCache(key: string, entry: Entry): void {
    setBounded(cache, key, entry, PROFILE_CACHE_MAX);
}

onSessionTeardown(() => {
    cache.clear();
    queued.length = 0;
    profileFieldsState.tick++;
});

// Scoped to the signed-in account: another account may see different fields.
const cacheKey = (userId: string) => `${auth.userId ?? ""}|${userId}`;

/**
 * A user's cached extended profile, empty when none is loaded (yet). Reactive:
 * call it inside a `$derived` and it re-runs when the profile arrives.
 */
export function getCachedProfile(userId: string): ExtendedProfile | undefined {
    void profileFieldsState.tick;
    return cache.get(cacheKey(userId))?.profile;
}

/**
 * The colour to draw `userId`'s name in on the current theme, or undefined for
 * the default. Also asks for the profile if it is not loaded. Reactive.
 */
export function nameColourFor(userId: string): string | undefined {
    if (!userId || !settingsState.showNameColours) return undefined;
    requestProfile(userId);
    return resolveNameColour(userId);
}

/**
 * Like `nameColourFor`, but only from profiles some other view already
 * loaded: never fetches. For long lists (the member list) where asking for
 * every row would flood the homeserver. Reactive.
 */
export function cachedNameColourFor(userId: string): string | undefined {
    if (!userId || !settingsState.showNameColours) return undefined;
    return resolveNameColour(userId);
}

function resolveNameColour(userId: string): string | undefined {
    const preference = parseColourPreference(
        readField(getCachedProfile(userId), PROFILE_FIELDS.usernameColour),
    );
    return colourForPreference(preference);
}

/**
 * The name colour a preference shows in the current theme, or undefined when
 * name colours are off. For previews of an unsaved preference. Reactive.
 */
export function colourForPreference(
    preference: ReturnType<typeof parseColourPreference>,
): string | undefined {
    if (!preference || !settingsState.showNameColours) return undefined;
    const { background } = resolveEffectiveColors(
        activeBase(),
        getPresetColors(settingsState.activePreset),
    );
    return pickNameColour(preference, background) ?? undefined;
}

/**
 * Ask for a profile to be (re)loaded if it is missing or stale. With
 * `maxAgeMs`, also if it was fetched longer ago than that: for fields that
 * go stale in minutes, like rich presence.
 */
export function requestProfile(userId: string, maxAgeMs?: number): void {
    if (!userId) return;
    const key = cacheKey(userId);
    const hit = cache.get(key);
    const fresh =
        hit &&
        hit.expires > Date.now() &&
        (maxAgeMs === undefined || Date.now() - hit.fetched < maxAgeMs);
    if (fresh) return;
    if (inFlight.has(key) || queued.includes(userId)) return;
    queued.push(userId);
    pump();
}

/** Store a profile we already know, e.g. right after saving our own. */
export function setCachedProfile(
    userId: string,
    profile: ExtendedProfile | null,
): void {
    putCache(cacheKey(userId), {
        profile: profile ?? {},
        expires: Date.now() + TTL_MS,
        fetched: Date.now(),
    });
    profileFieldsState.tick++;
}

function pump(): void {
    while (inFlight.size < MAX_CONCURRENT && queued.length > 0) {
        const userId = queued.shift()!;
        const key = cacheKey(userId);
        inFlight.add(key);
        fetchExtendedProfile(userId)
            .then((profile) => {
                putCache(key, {
                    profile: profile ?? {},
                    expires: Date.now() + TTL_MS,
                    fetched: Date.now(),
                });
            })
            .catch(() => {
                // Not found, forbidden or offline: preserve any previously
                // loaded profile so transient errors do not wipe presence or
                // fields to empty, and retry after FAILURE_TTL_MS.
                const prev = cache.get(key);
                putCache(key, {
                    profile: prev?.profile ?? {},
                    expires: Date.now() + FAILURE_TTL_MS,
                    fetched: Date.now(),
                });
            })
            .finally(() => {
                inFlight.delete(key);
                profileFieldsState.tick++;
                pump();
            });
    }
}

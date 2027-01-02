import { fetchExtendedProfile } from "$lib/matrix/client";
import {
    deleteProfileRecord,
    readProfileRecord,
    touchProfileRecord,
    writeProfileRecord,
} from "$lib/matrix/profileCacheStore";
import { captureClient, ownedClient } from "$lib/matrix/runtime";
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
import {
    fitsCache,
    needsTouch,
    refreshedProfile,
} from "$lib/utils/profileCache";
import { pickNameColour } from "$lib/utils/nameColour";
import {
    createProfileQueue,
    higherLane,
    type ProfileLane,
} from "$lib/utils/profileQueue";
import { onSessionTeardown } from "$lib/utils/sessionCleanup";
import { resolveEffectiveColors } from "$lib/utils/themePalette";

// Other users' extended profiles (pronouns, bio, name colour...), fetched
// lazily and cached. The timeline asks for every sender it draws, so requests
// are de-duplicated and capped rather than fired all at once. An opened card
// goes first and may use one request more; member list rows go last and are
// dropped once scrolled away.

const TTL_MS = 10 * 60 * 1000;
const FAILURE_TTL_MS = 60 * 1000;
const MAX_CONCURRENT = 4;
const MAX_CONCURRENT_CARD = MAX_CONCURRENT + 1;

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
const queue = createProfileQueue();
const inFlight = new Set<string>();
/** Users whose disk copy is still being read before their refresh queues. */
const loading = new Map<string, { lane: ProfileLane }>();
/** Users the member list shows now. */
let visibleRows: ReadonlySet<string> = new Set();

/** Generous: a normal session never reaches it, so no profile is refetched. */
const PROFILE_CACHE_MAX = 3000;

/** Insert, evicting the oldest entries past the cap. */
function putCache(key: string, entry: Entry): void {
    setBounded(cache, key, entry, PROFILE_CACHE_MAX);
}

type ProfileListener = (userId: string) => void;
const listeners = new Set<ProfileListener>();

/**
 * Hear about each user whose profile arrives (from disk or the server) or
 * changes. For code outside Svelte, like plugins; components read
 * `getCachedProfile`. Returns an unsubscribe.
 */
export function onProfileChange(listener: ProfileListener): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

function notifyChange(userId: string): void {
    for (const listener of [...listeners]) {
        try {
            listener(userId);
        } catch (err) {
            console.warn("[profiles] change listener failed", err);
        }
    }
}

onSessionTeardown(() => {
    cache.clear();
    queue.clear();
    loading.clear();
    visibleRows = new Set();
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
 * go stale in minutes, like rich presence. Asking again in a more urgent
 * `lane` moves a waiting request up. A `"row"` request lasts only while
 * `requestVisibleProfiles` lists the user.
 */
export function requestProfile(
    userId: string,
    maxAgeMs?: number,
    lane: ProfileLane = "normal",
): void {
    if (!userId) return;
    const key = cacheKey(userId);
    const hit = cache.get(key);
    const fresh =
        hit &&
        hit.expires > Date.now() &&
        (maxAgeMs === undefined || Date.now() - hit.fetched < maxAgeMs);
    if (fresh) return;
    if (inFlight.has(key)) return;
    const read = loading.get(key);
    if (read) {
        read.lane = higherLane(read.lane, lane);
        return;
    }
    if (!hit && !queue.has(userId)) {
        loadThenQueue(userId, key, lane);
        return;
    }
    queue.add(userId, lane);
    pump();
}

/**
 * Ask for the profiles of the rows the member list shows now, and forget the
 * waiting rows it no longer shows. Pass `[]` when the list goes away.
 */
export function requestVisibleProfiles(ids: string[], maxAgeMs: number): void {
    visibleRows = new Set(ids);
    queue.keepRows(visibleRows);
    for (const id of ids) requestProfile(id, maxAgeMs, "row");
}

/** Whether the member list shows this user now. Not reactive. */
export function isVisibleRow(userId: string): boolean {
    return visibleRows.has(userId);
}

/** The runtime owner now, or null when no client is signed in. */
function currentOwner(): ReturnType<typeof captureClient> | null {
    try {
        return captureClient();
    } catch {
        return null;
    }
}

/**
 * For a user with nothing in memory: put the disk copy in first, so it shows
 * at once and is there if the refresh then fails, and only then queue the
 * refresh. The copy is marked stale, so the refresh still runs. A copy read
 * after the account changed is dropped.
 */
function loadThenQueue(userId: string, key: string, lane: ProfileLane): void {
    const owner = currentOwner();
    const account = auth.userId;
    if (!owner || !account) return;
    const read = { lane };
    loading.set(key, read);
    void readProfileRecord(account, userId)
        .then((record) => {
            if (!ownedClient(owner) || cacheKey(userId) !== key) return;
            if (!record || cache.has(key)) return;
            putCache(key, {
                profile: record.profile,
                expires: 0,
                fetched: record.fetched,
            });
            profileFieldsState.tick++;
            notifyChange(userId);
            if (needsTouch(record.used, Date.now()))
                void touchProfileRecord(account, userId, Date.now());
        })
        .finally(() => {
            // A later session may be reading the same user by now.
            if (loading.get(key) === read) loading.delete(key);
            if (!ownedClient(owner)) return;
            // Scrolled away meanwhile.
            if (read.lane === "row" && !visibleRows.has(userId)) return;
            queue.add(userId, read.lane);
            pump();
        });
}

/** Write one profile to the disk cache, or drop its record when too large. */
function persist(account: string, userId: string, profile: ExtendedProfile) {
    if (fitsCache(profile))
        void writeProfileRecord(account, userId, profile, Date.now());
    else void deleteProfileRecord(account, userId);
}

/**
 * Store a profile we already know, e.g. right after saving our own. Kept on
 * disk too, so the next start shows the edit at once.
 */
export function setCachedProfile(
    userId: string,
    profile: ExtendedProfile | null,
): void {
    const next = profile ?? {};
    putCache(cacheKey(userId), {
        profile: next,
        expires: Date.now() + TTL_MS,
        fetched: Date.now(),
    });
    if (auth.userId) persist(auth.userId, userId, next);
    profileFieldsState.tick++;
    notifyChange(userId);
}

function pump(): void {
    for (;;) {
        const limit =
            queue.nextLane() === "card" ? MAX_CONCURRENT_CARD : MAX_CONCURRENT;
        if (inFlight.size >= limit) return;
        const userId = queue.next();
        if (userId === undefined) return;
        const key = cacheKey(userId);
        const owner = currentOwner();
        // Signed out: nothing to fetch for.
        if (!owner) continue;
        const account = auth.userId ?? "";
        inFlight.add(key);
        fetchExtendedProfile(userId)
            .then((profile) => {
                // The account may have changed while the request was in flight.
                if (!ownedClient(owner)) return;
                const fresh = profile ?? {};
                const prev = cache.get(key)?.profile;
                const refreshed = refreshedProfile(prev, fresh);
                putCache(key, {
                    profile: refreshed.profile,
                    expires: Date.now() + TTL_MS,
                    fetched: Date.now(),
                });
                // A deleted field is already gone (the answer is the whole
                // profile). Only a change or a first sight is written to disk.
                if (profile !== null && account && (refreshed.changed || !prev))
                    persist(account, userId, refreshed.profile);
                if (refreshed.changed || !prev) notifyChange(userId);
            })
            .catch(() => {
                if (!ownedClient(owner)) return;
                // Not found, forbidden or offline: preserve any previously
                // loaded profile (memory or disk) so transient errors do not
                // wipe presence or fields to empty, and retry after
                // FAILURE_TTL_MS.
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

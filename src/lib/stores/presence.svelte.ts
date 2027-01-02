import { createSubscriber } from "svelte/reactivity";
import { auth } from "$lib/stores/auth.svelte";
import {
    fetchOwnExtendedProfile,
    getPresence,
    getUserPresence,
    isUsingSlidingSync,
    onPresenceEvent,
    onSlidingSyncActiveChange,
    prepareOwnProfileFieldDeleteOnUnload,
    refreshUserPresence,
    setAccountNotificationsDisabled,
    setOwnPresence,
    setOwnProfileField,
    supportsBusyPresence,
} from "$lib/matrix/client";
import {
    getCachedProfile,
    isVisibleRow,
    requestProfile,
} from "$lib/stores/profileFields.svelte";
import { syncRichPresenceVisibility } from "$lib/stores/richPresence.svelte";
import {
    PROFILE_PRESENCE_HEARTBEAT_MS,
    PROFILE_PRESENCE_KEY,
    buildProfilePresence,
    extractRetryAfterMs,
    homeserverOf,
    isPermanentProfilePresenceError,
    parseProfilePresence,
} from "$lib/utils/profilePresence";
import {
    PROFILE_FIELDS,
    formatStatusMessage,
    parseStatus,
    readField,
} from "$lib/utils/extendedProfile";
import {
    advertisedPresence,
    chosenPresence as presenceToSend,
    dndInEffect,
    normalizePresence,
    ownIndicatorPresence as indicatorFor,
    presenceProbeVerdict,
    type PresenceState,
    type SeenPresence,
} from "$lib/utils/presence";
import {
    settingsState,
    setDoNotDisturbSetting,
    setOwnPresenceSetting,
    setOwnStatusMessageSetting,
    setShareProfilePresenceSetting,
} from "$lib/stores/settings.svelte";

export interface UserPresenceView {
    state: SeenPresence;
    currentlyActive: boolean;
    statusMsg?: string;
}

// Presence is watched per user. Presence data itself lives in the SDK's user
// model (live objects that mutate in place), so each user gets a
// createSubscriber: a reactive read via presenceFor() subscribes to that user
// alone, and a presence event for anyone else re-renders nothing. The
// subscription ends when the last reader unmounts. Users no rendered reader
// is watching cause no work. Watching also drives the sliding-sync poll in
// initPresence (see watchedPresenceUsers).
interface PresenceWatcher {
    subscribe: () => void;
    update: (() => void) | null;
}
const watchers = new Map<string, PresenceWatcher>();
const watched = new Set<string>();

/** Users whose presence a rendered reader currently watches. */
export function watchedPresenceUsers(): string[] {
    return [...watched];
}

const PRESENCE_SETTLE_MS = 300;

function watcherFor(userId: string): PresenceWatcher {
    let entry = watchers.get(userId);
    if (entry) return entry;
    const created: PresenceWatcher = {
        update: null,
        subscribe: createSubscriber((update) => {
            created.update = update;
            watched.add(userId);
            // Only fetch for someone who stays on screen: scrolling a big
            // member list flashes hundreds of rows past, and each would
            // otherwise cost a request.
            const settle = setTimeout(() => {
                if (!settingsState.presenceUnsupported)
                    refreshUserPresence(userId);
                requestProfilePresence(userId);
            }, PRESENCE_SETTLE_MS);
            return () => {
                clearTimeout(settle);
                created.update = null;
                watched.delete(userId);
                if (watchers.get(userId) === created) watchers.delete(userId);
            };
        }),
    };
    entry = created;
    watchers.set(userId, entry);
    return entry;
}

/**
 * Presence for a user, normalized for rendering. Null when nothing is known —
 * the server may have presence disabled entirely; callers typically render
 * that the same as offline. Inside a reactive context it makes the caller
 * re-render when this user's presence changes; outside one it is a plain read.
 */
export function presenceFor(userId: string): UserPresenceView | null {
    // Outside a reactive context there is nothing to subscribe, and making a
    // watcher entry would leave one behind per user read.
    if ($effect.tracking()) watcherFor(userId).subscribe();
    const raw = getUserPresence(userId);
    // A server with presence off sends nothing or offline for everyone; a
    // client that publishes its presence in the profile fills that gap.
    if (!raw || normalizePresence(raw.presence) === "offline") {
        const published = parseProfilePresence(
            getCachedProfile(userId),
            Date.now(),
        );
        if (published) {
            return {
                state: published.state,
                currentlyActive: published.state === "online",
                statusMsg: raw?.statusMsg,
            };
        }
    }
    if (!raw) return null;
    return {
        state: normalizePresence(raw.presence),
        currentlyActive: raw.currentlyActive,
        statusMsg: raw.statusMsg,
    };
}

/** Load a user's profile to look for published presence when our server has
 *  none, hasn't finished probing yet, has nothing for this user, or shows
 *  offline for a user on another homeserver (e.g. a remote matrix.org user
 *  seen from a presence-enabled homeserver). */
function requestProfilePresence(userId: string): void {
    const raw = getUserPresence(userId);
    if (
        settingsState.presenceUnsupported ||
        !presenceProbed ||
        raw === null ||
        (normalizePresence(raw.presence) === "offline" &&
            homeserverOf(userId) !== homeserverOf(auth.userId))
    ) {
        // A member list row also asks here, through its dot. That must not
        // keep the request waiting after the row has scrolled away. If another
        // dot still shows the user then, refreshWatched asks again.
        requestProfile(
            userId,
            PROFILE_PRESENCE_HEARTBEAT_MS / 2,
            isVisibleRow(userId) ? "row" : "normal",
        );
    }
}

// Our own presence in the profile field. Writes are chained so a slow one
// never lands after a newer one; `profileFieldLive` says whether the field
// currently holds something we wrote.
let profileWrites: Promise<void> = Promise.resolve();
let profileFieldLive = false;
let profileFieldSent: SeenPresence | null = null;
let profileFieldSentAt = 0;
let profilePresenceBroken = false;
let profileRetryAfter = 0;
let presenceProbed = false;
let pendingProbe: (() => void) | null = null;
let profileUnloadDelete: (() => void) | null = null;
let profileUnloadJob: Promise<void> | null = null;

function prepareProfileUnloadDelete(): void {
    if (profileUnloadDelete || profileUnloadJob) return;
    profileUnloadJob = prepareOwnProfileFieldDeleteOnUnload(
        PROFILE_PRESENCE_KEY,
    )
        .then((send) => {
            profileUnloadDelete = send;
        })
        .catch(() => {})
        .finally(() => {
            profileUnloadJob = null;
        });
}

function desiredProfileState(): SeenPresence {
    const active =
        settingsState.presenceUnsupported && settingsState.shareProfilePresence;
    if (!active) return "offline";
    // Extended profile presence always supports "busy", even on servers like
    // matrix.org that advertise org.matrix.msc3026.busy_presence = false.
    if (dndInEffect(settingsState.ownPresence, settingsState.doNotDisturb))
        return "busy";
    return advertised;
}

/** Bring the profile field in line with what we advertise: publish it while
 *  sharing is on and the server has no presence, delete it otherwise. Called
 *  on every change and on a heartbeat, so a repeat of what was last written
 *  is skipped until it is due for a refresh. */
function syncProfilePresence(): void {
    if (profilePresenceBroken) return;
    const now = Date.now();
    if (now < profileRetryAfter) return;
    const value = buildProfilePresence(desiredProfileState(), now);
    if (value === null && !profileFieldLive) return;
    if (
        value !== null &&
        profileFieldSent === value.presence &&
        now - profileFieldSentAt < PROFILE_PRESENCE_HEARTBEAT_MS - 5_000
    )
        return;
    profileWrites = profileWrites
        .then(async () => {
            if (profilePresenceBroken) return;
            const writeNow = Date.now();
            if (writeNow < profileRetryAfter) return;
            const nextValue = buildProfilePresence(
                desiredProfileState(),
                writeNow,
            );
            if (nextValue === null && !profileFieldLive) return;
            if (
                nextValue !== null &&
                profileFieldSent === nextValue.presence &&
                writeNow - profileFieldSentAt <
                    PROFILE_PRESENCE_HEARTBEAT_MS - 5_000
            )
                return;
            await setOwnProfileField(PROFILE_PRESENCE_KEY, nextValue);
            profileFieldLive = nextValue !== null;
            profileFieldSent = nextValue?.presence ?? null;
            profileFieldSentAt = writeNow;
            profileRetryAfter = 0;
            if (profileFieldLive) prepareProfileUnloadDelete();
            if (auth.userId) requestProfile(auth.userId, 0);
        })
        .catch((err) => {
            if (isPermanentProfilePresenceError(err)) {
                profilePresenceBroken = true;
                console.warn("[presence] profile presence unsupported", err);
                return;
            }
            const waitMs = Math.max(extractRetryAfterMs(err), 15_000);
            profileRetryAfter = Date.now() + waitMs;
            console.warn(
                "[presence] could not publish profile presence, will retry",
                err,
            );
        });
}

/** Turn publishing presence through the profile on or off (servers without
 *  presence only; the setting waits quietly elsewhere). */
export function changeShareProfilePresence(on: boolean): void {
    setShareProfilePresenceSetting(on);
    profilePresenceBroken = false;
    profileRetryAfter = 0;
    syncProfilePresence();
    syncRichPresenceVisibility();
}

/** The state the user picked, as the server should see it (see
 *  presenceToSend): Do Not Disturb is MSC3026 busy, or idle on a server
 *  without busy. Invisible stays invisible. */
function chosenPresence(): SeenPresence {
    return presenceToSend(
        settingsState.ownPresence,
        settingsState.doNotDisturb,
        busySupported,
    );
}

// Whether the homeserver takes busy; read from /versions in initPresence and
// cleared when a PUT of busy is refused. Until it is known Do Not Disturb
// advertises away, as it did before busy.
let busySupported = false;

/** What this account shows for itself: Do Not Disturb whenever it is in
 *  effect (even on a server without busy), else the chosen presence. */
export function ownIndicatorPresence(): SeenPresence {
    return indicatorFor(settingsState.ownPresence, settingsState.doNotDisturb);
}

/** Send `presence` and learn from the answer. A server that refuses busy
 *  applies idle instead; remember that, so Do Not Disturb stops asking for
 *  busy (chosenPresence then sends idle) instead of failing silently. */
async function sendAdvertised(presence: SeenPresence): Promise<void> {
    if (settingsState.presenceUnsupported) return;
    const applied = await setOwnPresence(
        presence,
        settingsState.ownStatusMessage || undefined,
    );
    if (presence === "busy" && applied !== "busy") {
        busySupported = false;
        advertised = applied;
    }
    if (!presenceProbed && presence !== "offline") pendingProbe?.();
}

/** Advertise what the choice now says (after a change of choice). Rethrows
 *  a server failure. */
async function applyChosenPresence(): Promise<void> {
    advertised = advertisedPresence(chosenPresence(), 0);
    syncProfilePresence();
    syncRichPresenceVisibility();
    await sendAdvertised(advertised);
}

/** Turn Do Not Disturb on or off: the account's master push rule (so the
 *  server stops pushing to every device), local alerts (see
 *  emitNotificationNow) and busy presence. Like Discord's status menu, it is
 *  a status: turning it on makes an away or invisible choice online, which
 *  is what lets it apply. Rethrows a server failure. */
export async function changeDoNotDisturb(on: boolean): Promise<void> {
    await setAccountNotificationsDisabled(on);
    setDoNotDisturbSetting(on);
    if (on && settingsState.ownPresence !== "online")
        setOwnPresenceSetting("online");
    if (on) busySupported = await supportsBusyPresence();
    await applyChosenPresence();
}

/** Change own advertised presence: persist the choice locally and push it to
 *  the homeserver. Picking a status ends Do Not Disturb, as in Discord, so
 *  its master rule is switched back on first. Rethrows so settings UI can
 *  surface the server error. */
export async function changeOwnPresence(value: PresenceState): Promise<void> {
    if (settingsState.doNotDisturb) {
        await setAccountNotificationsDisabled(false);
        setDoNotDisturbSetting(false);
    }
    setOwnPresenceSetting(value);
    // Picking a presence is itself input, so the device is in use.
    await applyChosenPresence();
}

/** Mirror our profile status into the presence status_msg ("" clears it). */
export async function changeOwnStatusMessage(message: string): Promise<void> {
    setOwnStatusMessageSetting(message);
    if (!settingsState.presenceUnsupported)
        await setOwnPresence(advertised, message);
}

// What this device currently tells the server: the chosen presence, except
// that a chosen "online" drops to "unavailable" while the device is idle.
// Without that, every sync long-poll re-marks the account online, and tuwunel
// shows the highest state across devices, so a desktop left open kept the
// user online forever. Plain module state: it only feeds SDK calls.
let advertised: SeenPresence = settingsState.ownPresence;
let lastInputTs = Date.now();

const IDLE_CHECK_MS = 15_000;

/** How long this device has gone without input. The desktop app asks the OS,
 *  so typing in another window still counts as being at the computer and a
 *  locked screen counts as away at once; elsewhere only input to the page
 *  counts. */
export async function readIdleMs(): Promise<number> {
    const system = await window.desktop?.idle?.get().catch(() => null);
    if (system) return system.locked ? Infinity : system.seconds * 1000;
    return Math.max(0, Date.now() - lastInputTs);
}

async function updateAdvertisedPresence(): Promise<void> {
    const idleMs = await readIdleMs();
    const next = advertisedPresence(chosenPresence(), idleMs);
    if (next === advertised) return;
    advertised = next;
    syncProfilePresence();
    await sendAdvertised(next);
}

/**
 * A status cleared from another device leaves this device's presence message
 * behind, and a server that keeps one message per device (Tuwunel) then shows
 * whichever is newest. So when this device remembers a message, bring it in
 * line with the profile status, which is the source of truth.
 */
async function reconcileStatusMessage(): Promise<void> {
    const local = settingsState.ownStatusMessage;
    if (!local) return;
    const profile = await fetchOwnExtendedProfile();
    if (!profile) return;
    const desired = formatStatusMessage(
        parseStatus(readField(profile, PROFILE_FIELDS.status)),
    );
    if (desired !== local) await changeOwnStatusMessage(desired);
}

const SLIDING_PRESENCE_HEARTBEAT_MS = 25_000;
const PRESENCE_PROBE_MS = 4_000;
const PRESENCE_PROBE_BACKOFF_MS = [10_000, 30_000, 60_000, 60_000] as const;
const PROFILE_HEARTBEAT_CHECK_MS = 30_000;

/** Call once on app mount (after login). Returns a cleanup function. */
export function initPresence(): () => void {
    // Re-apply the persisted choice — the sync loop advertises "online" by
    // default, so away/invisible must be pushed again each session.
    busySupported = false;
    // Do Not Disturb is a status, so while it is on it wins over a leftover
    // away or invisible choice (which it replaced in the UI).
    if (settingsState.doNotDisturb && settingsState.ownPresence !== "online")
        setOwnPresenceSetting("online");
    advertised = chosenPresence();
    lastInputTs = Date.now();
    profilePresenceBroken = false;
    profileFieldLive = false;
    profileFieldSent = null;
    profileFieldSentAt = 0;
    profileRetryAfter = 0;
    presenceProbed = false;
    profileUnloadDelete = null;
    profileUnloadJob = null;
    syncRichPresenceVisibility();
    if (advertised !== "online" && !settingsState.presenceUnsupported) {
        setOwnPresence(
            advertised,
            settingsState.ownStatusMessage || undefined,
        ).catch((err) => {
            console.warn("[presence] could not apply own presence", err);
        });
    }
    // Do Not Disturb went out as away above; upgrade it to busy once the
    // server says it has busy.
    let disposed = false;
    supportsBusyPresence().then((ok) => {
        if (disposed || !ok) return;
        busySupported = true;
        const next = chosenPresence();
        if (next === advertised) return;
        advertised = next;
        syncProfilePresence();
        sendAdvertised(next).catch((err) => {
            console.warn("[presence] could not apply busy presence", err);
        });
    });

    reconcileStatusMessage().catch((err) => {
        console.warn("[presence] could not reconcile status message", err);
    });

    // Sliding sync never marks us as syncing, so the server times an online or
    // away presence out to offline about 30s after the last PUT (Synapse's
    // sync_online_timeout). Keep re-asserting it while sliding sync is on,
    // and only then: classic /sync needs no timer at all, and servers without
    // presence skip it too.
    let heartbeat: ReturnType<typeof setInterval> | undefined;
    const armHeartbeat = () => {
        const want = isUsingSlidingSync() && !settingsState.presenceUnsupported;
        if (want === (heartbeat !== undefined)) return;
        clearInterval(heartbeat);
        heartbeat = want
            ? setInterval(() => {
                  if (
                      advertised === "offline" ||
                      settingsState.presenceUnsupported
                  )
                      return;
                  setOwnPresence(
                      advertised,
                      settingsState.ownStatusMessage || undefined,
                  ).catch(() => {});
              }, SLIDING_PRESENCE_HEARTBEAT_MS)
            : undefined;
    };
    armHeartbeat();
    const unsubSliding = onSlidingSyncActiveChange(armHeartbeat);

    // Find out whether the server has presence at all (matrix.org turns it
    // off), so the options that would do nothing can hide. Re-assert our state
    // first: over sliding sync nothing has marked us online yet, and a plain
    // offline answer would then read as "unsupported". Retries on transient
    // failures and defers cleanly if the session starts invisible.
    let probeTimer: ReturnType<typeof setTimeout> | undefined;
    const scheduleProbe = (delayMs: number, retry = 0) => {
        if (disposed || presenceProbed) return;
        clearTimeout(probeTimer);
        probeTimer = setTimeout(() => {
            if (disposed || presenceProbed) return;
            const ownId = auth.userId;
            if (!ownId || advertised === "offline") return;
            const sent = advertised;
            setOwnPresence(sent, settingsState.ownStatusMessage || undefined)
                .then(() => getPresence(ownId))
                .then((seen) => {
                    if (disposed || presenceProbed) return;
                    const supported = presenceProbeVerdict(
                        sent,
                        seen?.presence ?? null,
                    );
                    if (supported !== null) {
                        presenceProbed = true;
                        settingsState.presenceUnsupported = !supported;
                        armHeartbeat();
                        syncProfilePresence();
                        syncRichPresenceVisibility();
                    } else if (retry < PRESENCE_PROBE_BACKOFF_MS.length) {
                        scheduleProbe(
                            PRESENCE_PROBE_BACKOFF_MS[retry],
                            retry + 1,
                        );
                    }
                })
                .catch((err) => {
                    if (disposed || presenceProbed) return;
                    if (isPermanentProfilePresenceError(err)) {
                        presenceProbed = true;
                        settingsState.presenceUnsupported = true;
                        armHeartbeat();
                        syncProfilePresence();
                        syncRichPresenceVisibility();
                        return;
                    }
                    if (retry < PRESENCE_PROBE_BACKOFF_MS.length) {
                        scheduleProbe(
                            PRESENCE_PROBE_BACKOFF_MS[retry],
                            retry + 1,
                        );
                    }
                });
        }, delayMs);
    };
    pendingProbe = () => scheduleProbe(0);
    scheduleProbe(PRESENCE_PROBE_MS);

    const idleCheck = setInterval(() => {
        updateAdvertisedPresence().catch(() => {});
    }, IDLE_CHECK_MS);
    // Check often enough that a write just after startup never causes the 2-min
    // check interval to skip a full cycle and let the field approach 6-min expiry.
    const profileHeartbeat = setInterval(
        syncProfilePresence,
        PROFILE_HEARTBEAT_CHECK_MS,
    );
    // Passive: they only stamp a number. Coming back from away should not
    // wait for the next check, so input while away re-checks at once.
    const onUserInput = () => {
        lastInputTs = Date.now();
        if (advertised === "unavailable" && chosenPresence() === "online")
            updateAdvertisedPresence().catch(() => {});
    };
    const inputEvents = ["pointerdown", "keydown", "wheel", "touchstart"];
    for (const type of inputEvents)
        window.addEventListener(type, onUserInput, { passive: true });

    const onPageHide = () => {
        if (profileFieldLive) profileUnloadDelete?.();
    };
    window.addEventListener("pagehide", onPageHide);

    const unsubPresence = onPresenceEvent((userId) => {
        watchers.get(userId)?.update?.();
    });

    // Sliding sync never pushes presence, so the watched users are re-fetched
    // here, once a poll (refreshUserPresence's TTL keeps it to one fetch per
    // user per minute). Hidden tabs skip it; becoming visible catches up at
    // once. On classic sync this is a no-op: the server pushes presence.
    const refreshWatched = () => {
        if (document.visibilityState !== "visible") return;
        for (const id of watched) {
            if (!settingsState.presenceUnsupported) refreshUserPresence(id);
            requestProfilePresence(id);
        }
    };
    const onVisibilityChange = () => {
        if (document.visibilityState !== "visible") return;
        syncProfilePresence();
        refreshWatched();
    };
    const presencePoll = setInterval(refreshWatched, 30_000);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
        disposed = true;
        pendingProbe = null;
        clearTimeout(probeTimer);
        unsubSliding();
        clearInterval(heartbeat);
        clearInterval(idleCheck);
        clearInterval(profileHeartbeat);
        clearInterval(presencePoll);
        window.removeEventListener("pagehide", onPageHide);
        document.removeEventListener("visibilitychange", onVisibilityChange);
        for (const type of inputEvents)
            window.removeEventListener(type, onUserInput);
        unsubPresence();
    };
}

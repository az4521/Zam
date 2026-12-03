/**
 * Rejoining a call after an update restarts the app mid-call. Right before an
 * update reloads the page or restarts the app, a short-lived record names the
 * call, the account and the mute/deafen state. The next start consumes it once,
 * after the session is restored, and rejoins that call with the same state.
 *
 * Unlike the crash/close record (utils/callRejoin), which only ever offers a
 * rejoin, this one joins by itself, so it is strict: it lives for a short while
 * (a crash or a later launch never joins a call), it only applies to the same
 * account, and it is removed once the decision is made.
 *
 * The decision is made after boot, not at once: with sliding sync the room and
 * its call membership state arrive after the first sync, so the caller keeps
 * polling until the call is visible or the wait runs out. Age is always
 * measured from the save to the boot, never to the end of the wait.
 * Pure: no SDK, no storage, no clock.
 */

/** Global (not per-account) localStorage key: the record names its account. */
export const UPDATE_REJOIN_KEY = "zam.updateRejoin";

/** How long after the update started a rejoin is still taken. Long enough for
 *  a reload or an installer restart, short enough that a later launch never
 *  joins a call by itself. */
export const UPDATE_REJOIN_MAX_AGE_MS = 90_000;

/** The Android APK path hands off to the system installer, and the user may
 *  only reopen the app minutes later. */
export const UPDATE_REJOIN_APK_MAX_AGE_MS = 10 * 60_000;

/** How long after boot the rejoin waits for the room and its call members to
 *  load before it gives up and falls back to the crash-rejoin offer. */
export const UPDATE_REJOIN_WAIT_MS = 20_000;

/** How often the waiting caller re-checks the room. */
export const UPDATE_REJOIN_POLL_MS = 500;

export interface UpdateRejoinRecord {
    /** The account that was in the call. */
    userId: string;
    roomId: string;
    micMuted: boolean;
    deafened: boolean;
    /** The mic was muted by the deafen (undeafen unmutes it again). */
    mutedByDeafen: boolean;
    /** When the update started applying. */
    at: number;
    /** How long after `at` a rejoin is still taken. Absent means the default
     *  UPDATE_REJOIN_MAX_AGE_MS (records written before this field existed). */
    maxAgeMs?: number;
}

/** The call as the store sees it when an update is about to apply. */
export interface UpdateRejoinSnapshot {
    userId: string | null;
    roomId: string | null;
    /** In the call: connected or reconnecting (not merely joining). */
    inCall: boolean;
    micMuted: boolean;
    deafened: boolean;
    mutedByDeafen: boolean;
}

/** The record to write before an update applies, or null when there is no
 *  call to come back to. */
export function buildUpdateRejoinRecord(
    snapshot: UpdateRejoinSnapshot,
    now: number,
    maxAgeMs?: number,
): UpdateRejoinRecord | null {
    if (!snapshot.inCall || !snapshot.userId || !snapshot.roomId) return null;
    const record: UpdateRejoinRecord = {
        userId: snapshot.userId,
        roomId: snapshot.roomId,
        micMuted: snapshot.micMuted,
        deafened: snapshot.deafened,
        mutedByDeafen: snapshot.mutedByDeafen,
        at: now,
    };
    if (maxAgeMs !== undefined) record.maxAgeMs = maxAgeMs;
    return record;
}

/** The stored record, or null when absent or malformed. */
export function parseUpdateRejoinRecord(
    raw: string | null,
): UpdateRejoinRecord | null {
    if (!raw) return null;
    try {
        const value: unknown = JSON.parse(raw);
        if (!value || typeof value !== "object") return null;
        const v = value as Record<string, unknown>;
        if (typeof v.userId !== "string" || v.userId === "") return null;
        if (typeof v.roomId !== "string" || v.roomId === "") return null;
        if (typeof v.at !== "number" || !Number.isFinite(v.at)) return null;
        if (
            typeof v.micMuted !== "boolean" ||
            typeof v.deafened !== "boolean" ||
            typeof v.mutedByDeafen !== "boolean"
        )
            return null;
        const record: UpdateRejoinRecord = {
            userId: v.userId,
            roomId: v.roomId,
            micMuted: v.micMuted,
            deafened: v.deafened,
            mutedByDeafen: v.mutedByDeafen,
            at: v.at,
        };
        // An unusable per-record age is ignored, not fatal: the default applies.
        if (
            typeof v.maxAgeMs === "number" &&
            Number.isFinite(v.maxAgeMs) &&
            v.maxAgeMs > 0
        )
            record.maxAgeMs = v.maxAgeMs;
        return record;
    } catch {
        return null;
    }
}

/** The age limit that applies to this record. */
export function updateRejoinMaxAge(record: UpdateRejoinRecord): number {
    return record.maxAgeMs ?? UPDATE_REJOIN_MAX_AGE_MS;
}

/** Whether the record was saved recently enough, as of `now` (the boot time). */
export function isUpdateRejoinFresh(
    record: UpdateRejoinRecord,
    now: number,
): boolean {
    const age = now - record.at;
    // A record from the future means the clock moved: do not trust it.
    return age >= 0 && age <= updateRejoinMaxAge(record);
}

export interface UpdateRejoinStepInput {
    /** The record read at boot, or null when there is none. */
    record: UpdateRejoinRecord | null;
    /** When the app booted (the first sync): the age is measured to this. */
    bootAt: number;
    /** The current time, for the wait deadline. */
    now: number;
    /** The account the restored session is signed in as. */
    userId: string | null;
    /** We are still a member of the record's room. False while the room is
     *  not loaded yet. */
    roomJoined: boolean;
    /** The call still has someone other than this device in it. */
    othersInCall: boolean;
    /** This session is already in or joining a call. */
    alreadyInCall: boolean;
}

/**
 * What to do with the record now:
 * - "rejoin": the call is there with others in it, so join it.
 * - "wait": the room or its call members have not loaded yet; check again.
 * - "none": nothing to rejoin (no record, the wrong account, stale, the
 *   session is already in a call, or the wait ran out). The caller clears the
 *   record and falls back to the crash-rejoin offer.
 */
export type UpdateRejoinStep = "rejoin" | "wait" | "none";

export function nextUpdateRejoinStep(
    input: UpdateRejoinStepInput,
): UpdateRejoinStep {
    const { record } = input;
    if (!record || input.alreadyInCall) return "none";
    if (!input.userId || record.userId !== input.userId) return "none";
    if (!isUpdateRejoinFresh(record, input.bootAt)) return "none";
    if (input.roomJoined && input.othersInCall) return "rejoin";
    if (input.now - input.bootAt < UPDATE_REJOIN_WAIT_MS) return "wait";
    return "none";
}

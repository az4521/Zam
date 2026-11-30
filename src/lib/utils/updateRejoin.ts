/**
 * Rejoining a call after an update restarts the app mid-call. Right before an
 * update reloads the page or restarts the app, a short-lived record names the
 * call, the account and the mute/deafen state. The next start consumes it once,
 * after the session is restored, and rejoins that call with the same state.
 *
 * Unlike the crash/close record (utils/callRejoin), which only ever offers a
 * rejoin, this one joins by itself, so it is strict: it lives for about a
 * minute (a crash or a later launch never joins a call), it is read once and
 * removed whatever the outcome, and it only applies to the same account.
 * Pure: no SDK, no storage, no clock.
 */

/** Global (not per-account) localStorage key: the record names its account. */
export const UPDATE_REJOIN_KEY = "zam.updateRejoin";

/** How long after the update started a rejoin is still taken. Long enough for
 *  a reload or an installer restart, short enough that a later launch never
 *  joins a call by itself. */
export const UPDATE_REJOIN_MAX_AGE_MS = 90_000;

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
): UpdateRejoinRecord | null {
    if (!snapshot.inCall || !snapshot.userId || !snapshot.roomId) return null;
    return {
        userId: snapshot.userId,
        roomId: snapshot.roomId,
        micMuted: snapshot.micMuted,
        deafened: snapshot.deafened,
        mutedByDeafen: snapshot.mutedByDeafen,
        at: now,
    };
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
        return {
            userId: v.userId,
            roomId: v.roomId,
            micMuted: v.micMuted,
            deafened: v.deafened,
            mutedByDeafen: v.mutedByDeafen,
            at: v.at,
        };
    } catch {
        return null;
    }
}

export interface UpdateRejoinInput {
    record: UpdateRejoinRecord | null;
    now: number;
    /** The account the restored session is signed in as. */
    userId: string | null;
    /** We are still a member of the record's room. */
    roomJoined: boolean;
    /** The call still has someone other than this device in it. Joining an
     *  empty call would start a new one (and ring a DM), not rejoin. */
    othersInCall: boolean;
    /** This session is already in or joining a call. */
    alreadyInCall: boolean;
}

/** Whether to rejoin the recorded call now. The caller removes the record
 *  whatever this says: it is consumed once. */
export function shouldRejoinAfterUpdate(input: UpdateRejoinInput): boolean {
    const { record, now } = input;
    if (!record || input.alreadyInCall) return false;
    if (!input.userId || record.userId !== input.userId) return false;
    const age = now - record.at;
    // A record from the future means the clock moved: do not trust it.
    if (age < 0 || age > UPDATE_REJOIN_MAX_AGE_MS) return false;
    return input.roomJoined && input.othersInCall;
}

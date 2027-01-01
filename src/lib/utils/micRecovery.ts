/**
 * Whether the call's mic needs putting back after the OS took it (iOS ends
 * the mic track while the app is in the background, and LiveKit then mutes
 * it without retrying once the app is visible again).
 *
 * Pure so the rule can be tested without a LiveKit room.
 */
export interface MicRecoveryState {
    /** The user wants the mic sending: not muted on purpose. The push-to-talk
     *  gate is deliberately not part of this (a shut gate is not a loss). */
    wantSending: boolean;
    /** LiveKit's own mute state for the track. */
    lkMuted: boolean;
    /** readyState of the raw MediaStreamTrack. */
    readyState: string;
    /** The raw MediaStreamTrack's `muted` flag (the OS holding the mic). */
    trackMuted: boolean;
    /** Whether the page is in the foreground. Recovery cannot capture audio
     *  from the background, so nothing is attempted there. */
    visible: boolean;
}

export function micNeedsRecovery(s: MicRecoveryState): boolean {
    return (
        s.visible &&
        s.wantSending &&
        (s.lkMuted || s.readyState !== "live" || s.trackMuted)
    );
}

/** Waits before each recovery attempt. The first lets LiveKit's own
 *  visibility restart run before Zam steps in. */
export const MIC_RECOVERY_DELAYS_MS = [1000, 2000, 4000, 8000];

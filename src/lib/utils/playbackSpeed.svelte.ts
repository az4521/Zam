// Playback speed of voice messages: device-local, and shared by every player
// so changing it on one message changes it on all of them.

export const PLAYBACK_SPEEDS = [1, 1.5, 2] as const;

const KEY = "settings:voicePlaybackSpeed";

/** The speed after `current`, wrapping back to the first. */
export function nextPlaybackSpeed(current: number): number {
    const i = (PLAYBACK_SPEEDS as readonly number[]).indexOf(current);
    return PLAYBACK_SPEEDS[(i + 1) % PLAYBACK_SPEEDS.length];
}

export function readPlaybackSpeed(): number {
    try {
        const saved = Number(localStorage.getItem(KEY));
        return (PLAYBACK_SPEEDS as readonly number[]).includes(saved)
            ? saved
            : 1;
    } catch {
        return 1;
    }
}

/** The current speed; read by every voice message player. */
export const voicePlayback = $state({ speed: readPlaybackSpeed() });

export function setPlaybackSpeed(speed: number): void {
    voicePlayback.speed = speed;
    try {
        localStorage.setItem(KEY, String(speed));
    } catch {
        // ignore (private mode / storage full)
    }
}

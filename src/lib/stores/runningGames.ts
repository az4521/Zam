/**
 * Whether a game is running on this computer, for giving the GPU up to it.
 * Fed by the rich presence events (richPresence.svelte.ts), so it only knows
 * on the desktop app with game detection, Steam or Discord presence on.
 */

/** A game gone for less than this still counts: a launcher handing over to
 *  the game, or a report moving from the scanner to the game itself. */
export const GAME_GONE_GRACE_MS = 20_000;

const games = new Set<string>();
const listeners = new Set<() => void>();
let running = false;
let goneTimer: ReturnType<typeof setTimeout> | null = null;

function set(next: boolean): void {
    if (next === running) return;
    running = next;
    for (const fn of [...listeners]) fn();
}

function sync(): void {
    if (games.size > 0) {
        if (goneTimer !== null) clearTimeout(goneTimer);
        goneTimer = null;
        set(true);
    } else if (running && goneTimer === null) {
        goneTimer = setTimeout(() => {
            goneTimer = null;
            set(false);
        }, GAME_GONE_GRACE_MS);
    }
}

/** A presence event: a game that runs, or anything that went away. */
export function noteGame(ev: {
    presenceId: string;
    game?: boolean;
    presence: unknown;
}): void {
    if (ev.presence === null || ev.presence === undefined)
        games.delete(ev.presenceId);
    else if (ev.game) games.add(ev.presenceId);
    else return;
    sync();
}

/** Drop games whose source was switched off, by presence id. */
export function forgetGames(match: (presenceId: string) => boolean): void {
    for (const id of [...games]) if (match(id)) games.delete(id);
    sync();
}

export function gameRunning(): boolean {
    return running;
}

/** Called when a game starts or the last one ends. Returns the unsubscribe. */
export function onGameRunningChange(fn: () => void): () => void {
    listeners.add(fn);
    return () => {
        listeners.delete(fn);
    };
}

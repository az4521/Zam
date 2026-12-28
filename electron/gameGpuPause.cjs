// Switch hardware acceleration off while a game is running and the GPU keeps
// dying, and back on once the game is gone.
//
// A game holding nearly all of the video memory makes Chromium's GPU process
// fail its allocations and exit over and over (NVIDIA's drivers don't spill
// into system RAM, so there is nothing to wait out). Chromium only reads the
// hardware acceleration setting at startup, so both switches are a relaunch,
// which is why they wait for the end of a call: the window and the call's
// connections go with it.
//
// A game that brought the GPU down is remembered (`gameGpuCrashers`, by app
// id), and from then on the pause starts as soon as that game does. The
// crashes count when they come just before the game is noticed too: the
// scanner is up to 15 s behind, and loading is when a game takes its memory.
//
// The pause is remembered in gpu-prefs.json (`gamePausedAt`), read before the
// app is ready; this module decides when to set and clear it and when to
// relaunch. Game state comes from the rich presence game sources, which only
// report once "game detection" is on in Settings.

// This many GPU exits this close together while a game runs start a pause. One
// exit is Chromium restarting the process on its own, which it does fine.
const PAUSE_AFTER_EXITS = 2;
const PAUSE_WINDOW_MS = 60_000;
// A paused run that sees no game for this long ends the pause: the game
// closed while Zam restarted, or detection is off. The scanner passes every
// 15 s (gameScanner.cjs), so a game that is running shows up well before this.
const NO_GAME_RESUME_MS = 2 * 60_000;
// A game that drops out of the scanner for a moment (a launcher handing over
// to the game's own process) doesn't end the pause.
const GAME_GONE_GRACE_MS = 20_000;
/** Games remembered, newest last. */
const MAX_CRASHERS = 50;

/**
 * A presence event from the rich presence sources, as the page gets it: a
 * game running (richPresence.cjs marks those; an editor also reports itself
 * as "Playing"), or anything that went away.
 */
function isGamePresence(event) {
    if (event?.source !== "arrpc") return false;
    return !event.presence || event.game === true;
}

/**
 * @param {object} deps
 * @param {() => boolean} deps.enabled the saved option
 * @param {() => boolean} deps.pausedAtLaunch this run started with the GPU off for a pause
 * @param {() => boolean} deps.hardwareAccelerationOn this run has the GPU on
 * @param {() => boolean} deps.callActive
 * @param {() => string[]} deps.crashers app ids of the games remembered
 * @param {(patch: object) => void} deps.writePrefs
 * @param {() => void} deps.relaunch
 * @param {(msg: string) => void} [deps.log]
 * @param {() => number} [deps.now]
 * @param {(fn: () => void, ms: number) => any} [deps.setTimer]
 * @param {(t: any) => void} [deps.clearTimer]
 */
function createGameGpuPause(deps) {
    const {
        enabled,
        pausedAtLaunch,
        hardwareAccelerationOn,
        callActive,
        crashers,
        writePrefs,
        relaunch,
        log = () => {},
        now = Date.now,
        setTimer = setTimeout,
        clearTimer = clearTimeout,
    } = deps;

    const games = new Map(); // presence id -> app id, of the games running
    const exits = [];
    let wantPause = false;
    let wantResume = false;
    let goneTimer = null;
    let noGameTimer = null;
    let acted = false;

    const gameRunning = () => games.size > 0;

    function doRelaunch() {
        if (acted) return;
        acted = true;
        relaunch();
    }

    function pause() {
        log("a game that crashes the GPU is running: restarting without it");
        writePrefs({ gamePausedAt: now() });
        doRelaunch();
    }

    function resume() {
        log("game is gone: restarting with hardware acceleration");
        writePrefs({ gamePausedAt: undefined });
        doRelaunch();
    }

    function flush() {
        if (callActive()) return;
        if (wantPause && gameRunning() && enabled()) pause();
        else if (wantResume && !gameRunning()) resume();
    }

    function gameGone() {
        clearTimer(goneTimer);
        goneTimer = setTimer(() => {
            goneTimer = null;
            if (gameRunning()) return;
            // A pause held back by a call is for a game that is over.
            wantPause = false;
            if (!pausedAtLaunch()) return;
            wantResume = true;
            flush();
        }, GAME_GONE_GRACE_MS);
    }

    const canPause = () =>
        enabled() && hardwareAccelerationOn() && !pausedAtLaunch();

    /** Start a pause if the games running call for one. */
    function check() {
        if (!canPause() || !gameRunning() || wantPause) return;
        const since = now() - PAUSE_WINDOW_MS;
        const crashed =
            exits.filter((t) => t >= since).length >= PAUSE_AFTER_EXITS;
        const known = crashers();
        const running = [...new Set(games.values())];
        if (crashed) {
            const list = [
                ...known.filter((id) => !running.includes(id)),
                ...running,
            ];
            writePrefs({ gameGpuCrashers: list.slice(-MAX_CRASHERS) });
        } else if (!running.some((id) => known.includes(id))) return;
        wantPause = true;
        if (callActive()) log("GPU pause waits for the end of the call");
        flush();
    }

    return {
        /** A presence event from the rich presence sources. */
        onPresence(event) {
            if (!isGamePresence(event)) return;
            const id = String(event.presenceId ?? event.app?.id ?? "");
            if (event.presence) {
                games.set(id, String(event.app?.id ?? id));
                clearTimer(goneTimer);
                goneTimer = null;
                clearTimer(noGameTimer);
                noGameTimer = null;
                wantResume = false;
                check();
            } else if (games.delete(id) && !gameRunning()) {
                gameGone();
            }
        },

        /** A GPU process exit that wasn't a clean close or a deliberate kill. */
        onGpuExit() {
            if (!canPause()) return;
            const t = now();
            exits.push(t);
            while (exits.length && exits[0] < t - PAUSE_WINDOW_MS)
                exits.shift();
            log(
                `GPU exit ${exits.length} within a minute, games running: ${games.size}`,
            );
            check();
        },

        /** The page says a call started or ended. */
        onCallChange() {
            flush();
        },

        /** Once at startup of a paused run. */
        start() {
            if (!pausedAtLaunch()) return;
            // The option was turned off while paused: nothing keeps the pause.
            if (!enabled()) {
                wantResume = true;
                flush();
                return;
            }
            noGameTimer = setTimer(() => {
                noGameTimer = null;
                if (gameRunning()) return;
                wantResume = true;
                flush();
            }, NO_GAME_RESUME_MS);
        },

        stop() {
            clearTimer(goneTimer);
            clearTimer(noGameTimer);
        },
    };
}

module.exports = {
    createGameGpuPause,
    isGamePresence,
    PAUSE_AFTER_EXITS,
    PAUSE_WINDOW_MS,
    NO_GAME_RESUME_MS,
    GAME_GONE_GRACE_MS,
};

/**
 * Stop decorative motion while a game runs and Zam isn't the focused window
 * (left open on a second monitor, say), so drawing it doesn't take GPU time
 * from the game: CSS animations (app.css, data-game-quiet), silent looping
 * videos, and animated images. Calls, and videos someone started, carry on.
 */
import { gameRunning, onGameRunningChange } from "$lib/stores/runningGames";

/** Focus moving from an embedded frame to another program fires no event. */
const FOCUS_CHECK_MS = 2000;

const isLoop = (el: EventTarget | null): el is HTMLVideoElement =>
    el instanceof HTMLVideoElement && el.loop && el.muted;

function inViewport(el: Element): boolean {
    const r = el.getBoundingClientRect();
    return (
        r.width > 0 &&
        r.bottom > 0 &&
        r.right > 0 &&
        r.top < innerHeight &&
        r.left < innerWidth
    );
}

/** Set an image's own URL again, so Chromium applies the animation policy to
 *  it. It comes from memory, without a request. */
async function reapply(img: HTMLImageElement): Promise<void> {
    const src = img.src;
    if (!src || src.startsWith("data:") || img.srcset || !img.naturalWidth)
        return;
    // A blob URL may have been revoked since: setting it again would leave a
    // broken image.
    if (src.startsWith("blob:")) {
        const ok = await fetch(src).then(
            (r) => r.ok,
            () => false,
        );
        if (!ok || !img.isConnected || img.src !== src) return;
    }
    img.src = src;
}

/** Watch for games. Returns the stop function. Does nothing off the desktop
 *  app, where no game is ever reported. */
export function startGameQuiet(): () => void {
    const setAnimated = window.desktop?.gpu?.setImagesAnimated;
    let quiet = false;
    let timer: ReturnType<typeof setInterval> | null = null;
    const videos = new Set<HTMLVideoElement>();
    const images = new Set<HTMLImageElement>();

    const onPlay = (e: Event) => {
        if (!isLoop(e.target)) return;
        videos.add(e.target);
        e.target.pause();
    };
    // Loaded while quiet, so it is still: it has to be set again afterwards.
    const onLoad = (e: Event) => {
        if (e.target instanceof HTMLImageElement) images.add(e.target);
    };

    function enter(): void {
        document.documentElement.dataset.gameQuiet = "true";
        document.addEventListener("play", onPlay, true);
        for (const v of document.querySelectorAll("video")) {
            if (v.paused || !isLoop(v)) continue;
            videos.add(v);
            v.pause();
        }
        if (!setAnimated) return;
        document.addEventListener("load", onLoad, true);
        void setAnimated(false)
            .then(() => {
                if (!quiet) return;
                for (const img of document.images) {
                    if (!img.complete || !inViewport(img)) continue;
                    images.add(img);
                    void reapply(img);
                }
            })
            .catch(() => {});
    }

    function leave(): void {
        delete document.documentElement.dataset.gameQuiet;
        document.removeEventListener("play", onPlay, true);
        for (const v of videos)
            if (v.isConnected && v.paused) void v.play()?.catch(() => {});
        videos.clear();
        if (!setAnimated) return;
        document.removeEventListener("load", onLoad, true);
        const still = [...images];
        images.clear();
        void setAnimated(true)
            .then(() => {
                // Quiet again already: these are still, and stay listed.
                if (quiet) for (const img of still) images.add(img);
                else
                    for (const img of still)
                        if (img.isConnected) void reapply(img);
            })
            .catch(() => {});
    }

    function sync(): void {
        const next = gameRunning() && !document.hasFocus();
        if (next === quiet) return;
        quiet = next;
        if (quiet) enter();
        else leave();
    }

    function follow(): void {
        if (timer !== null) clearInterval(timer);
        timer = gameRunning() ? setInterval(sync, FOCUS_CHECK_MS) : null;
        sync();
    }

    const stopListening = onGameRunningChange(follow);
    window.addEventListener("focus", sync);
    window.addEventListener("blur", sync);
    follow();
    return () => {
        stopListening();
        window.removeEventListener("focus", sync);
        window.removeEventListener("blur", sync);
        if (timer !== null) clearInterval(timer);
        if (quiet) {
            quiet = false;
            leave();
        }
    };
}

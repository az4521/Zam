/** The browser functions afterPaint uses; tests pass their own. */
export interface PaintEnv {
    hidden: boolean;
    raf: (fn: () => void) => number;
    caf: (frame: number) => void;
    setTimer: (fn: () => void, ms: number) => number;
    clearTimer: (timer: number) => void;
    /** Runs `fn` in a task of its own, without the delay of a timer. */
    post: (fn: () => void) => void;
}

/** Longest wait for a frame: a window that is covered may draw none. */
const FRAME_WAIT_MS = 100;

const browserEnv = (): PaintEnv => ({
    hidden: document.hidden,
    raf: (fn) => requestAnimationFrame(fn),
    caf: (frame) => cancelAnimationFrame(frame),
    setTimer: (fn, ms) => window.setTimeout(fn, ms),
    clearTimer: (timer) => window.clearTimeout(timer),
    post: (fn) => {
        const { port1, port2 } = new MessageChannel();
        port1.onmessage = () => {
            port1.close();
            fn();
        };
        port2.postMessage(null);
    },
});

/**
 * Resolves once the browser has painted what is in the page now. A frame
 * callback runs before its paint, so the promise resolves in the task after it.
 * A hidden page paints nothing and does not wait for it.
 */
export function afterPaint(env: PaintEnv = browserEnv()): Promise<void> {
    return new Promise((resolve) => {
        if (env.hidden) {
            env.setTimer(resolve, 0);
            return;
        }
        const frame = env.raf(() =>
            env.post(() => {
                env.clearTimer(timer);
                resolve();
            }),
        );
        // Counted from the end of this task: the update that asked for the
        // paint can itself take longer than the limit on a slow processor.
        let timer = env.setTimer(() => {
            timer = env.setTimer(() => {
                env.caf(frame);
                resolve();
            }, FRAME_WAIT_MS);
        }, 0);
    });
}

import { describe, expect, it } from "vitest";
import { afterPaint, type PaintEnv } from "./afterPaint";

/** Frames, timers and posted messages that run only when a test says so. */
function fakePage(hidden = false) {
    const frames = new Map<number, () => void>();
    const timers = new Map<number, { fn: () => void; ms: number }>();
    const posted: (() => void)[] = [];
    let id = 0;
    let rafCalls = 0;
    const env: PaintEnv = {
        hidden,
        raf: (fn) => {
            rafCalls++;
            frames.set(++id, fn);
            return id;
        },
        caf: (frame) => void frames.delete(frame),
        setTimer: (fn, ms) => {
            timers.set(++id, { fn, ms });
            return id;
        },
        clearTimer: (timer) => void timers.delete(timer),
        post: (fn) => void posted.push(fn),
    };
    return {
        env,
        frames,
        timers,
        posted,
        rafCalls: () => rafCalls,
        frame() {
            const due = [...frames.values()];
            frames.clear();
            for (const fn of due) fn();
        },
        timer(ms: number) {
            for (const [key, t] of timers)
                if (t.ms === ms) {
                    timers.delete(key);
                    t.fn();
                }
        },
        message() {
            for (const fn of posted.splice(0)) fn();
        },
    };
}

async function settled(p: Promise<void>): Promise<boolean> {
    let done = false;
    void p.then(() => (done = true));
    await Promise.resolve();
    await Promise.resolve();
    return done;
}

describe("afterPaint", () => {
    it("waits for the message after the frame, not the frame alone", async () => {
        const page = fakePage();
        const p = afterPaint(page.env);
        expect(await settled(p)).toBe(false);
        page.frame();
        expect(await settled(p)).toBe(false);
        page.message();
        expect(await settled(p)).toBe(true);
        expect(page.timers.size).toBe(0);
    });

    it("does not count a long update before the frame against it", async () => {
        const page = fakePage();
        const p = afterPaint(page.env);
        // Only the zero timer is due after the update, whatever it took.
        expect([...page.timers.values()].map((t) => t.ms)).toEqual([0]);
        page.timer(0);
        page.frame();
        page.message();
        expect(await settled(p)).toBe(true);
        expect(page.timers.size).toBe(0);
    });

    it("uses a zero timer in a hidden page, which draws no frames", async () => {
        const page = fakePage(true);
        const p = afterPaint(page.env);
        expect(page.rafCalls()).toBe(0);
        expect(await settled(p)).toBe(false);
        page.timer(0);
        expect(await settled(p)).toBe(true);
        expect(page.timers.size).toBe(0);
    });

    it("gives up on a frame that never comes, and cancels it", async () => {
        const page = fakePage();
        const p = afterPaint(page.env);
        page.timer(0);
        expect(await settled(p)).toBe(false);
        page.timer(100);
        expect(await settled(p)).toBe(true);
        expect(page.frames.size).toBe(0);
        expect(page.posted).toHaveLength(0);
    });

    it("still gives up when the frame came but its message did not", async () => {
        const page = fakePage();
        const p = afterPaint(page.env);
        page.timer(0);
        page.frame();
        expect(await settled(p)).toBe(false);
        page.timer(100);
        expect(await settled(p)).toBe(true);
        // The late message finds nothing left to do.
        page.message();
        expect(page.timers.size).toBe(0);
    });
});

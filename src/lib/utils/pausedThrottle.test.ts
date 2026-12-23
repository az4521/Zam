import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
    bufferedAhead,
    MAX_THROTTLED,
    PAUSED_BUFFER_SECONDS,
    PAUSED_BYTES_PER_SECOND,
    throttleWhilePaused,
} from "./pausedThrottle";

class FakeMedia extends EventTarget {
    paused = true;
    currentTime = 0;
    ranges: Array<[number, number]> = [[0, PAUSED_BUFFER_SECONDS + 10]];
    get buffered() {
        const r = this.ranges;
        return {
            length: r.length,
            start: (i: number) => r[i][0],
            end: (i: number) => r[i][1],
        };
    }
}

/** An endless reader of one-second-at-the-slow-rate chunks. */
function source() {
    const read = vi.fn(async () => ({
        done: false as const,
        value: new Uint8Array(PAUSED_BYTES_PER_SECOND),
    }));
    return { read };
}

const aborts: AbortController[] = [];
function setup(media = new FakeMedia()) {
    const abort = new AbortController();
    aborts.push(abort);
    const src = source();
    const reader = throttleWhilePaused(
        src,
        media as unknown as HTMLMediaElement,
        abort.signal,
    );
    return { abort, src, reader, media };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
    for (const a of aborts.splice(0)) a.abort();
    vi.useRealTimers();
});

/** Read once now, start a second read, and say how many reached the source. */
async function secondRead(s: ReturnType<typeof setup>) {
    await s.reader.read();
    const next = s.reader.read();
    await vi.advanceTimersByTimeAsync(0);
    return { next, calls: s.src.read.mock.calls.length };
}

describe("bufferedAhead", () => {
    it("counts only the range holding the playhead", () => {
        const m = new FakeMedia();
        m.ranges = [
            [0, 5],
            [8, 100],
        ];
        m.currentTime = 2;
        expect(bufferedAhead(m)).toBe(3);
        m.currentTime = 6;
        expect(bufferedAhead(m)).toBe(0);
    });
});

describe("throttleWhilePaused", () => {
    it("trickles while paused with enough buffered", async () => {
        const s = setup();
        expect((await secondRead(s)).calls).toBe(1);
        await vi.advanceTimersByTimeAsync(900);
        expect(s.src.read).toHaveBeenCalledTimes(1);
        await vi.advanceTimersByTimeAsync(200);
        expect(s.src.read).toHaveBeenCalledTimes(2);
    });

    it("runs at full speed while playing", async () => {
        const s = setup();
        s.media.paused = false;
        expect((await secondRead(s)).calls).toBe(2);
    });

    it("runs at full speed while paused with little buffered", async () => {
        const s = setup();
        s.media.ranges = [[0, PAUSED_BUFFER_SECONDS - 1]];
        expect((await secondRead(s)).calls).toBe(2);
        s.media.ranges = [];
        await s.reader.read();
        expect(s.src.read).toHaveBeenCalledTimes(3);
    });

    it("resumes at once on play", async () => {
        const s = setup();
        await secondRead(s);
        s.media.paused = false;
        s.media.dispatchEvent(new Event("play"));
        await vi.advanceTimersByTimeAsync(0);
        expect(s.src.read).toHaveBeenCalledTimes(2);
    });

    it("resumes at once on a seek past what is buffered", async () => {
        const s = setup();
        await secondRead(s);
        s.media.currentTime = 500;
        s.media.dispatchEvent(new Event("seeking"));
        await vi.advanceTimersByTimeAsync(0);
        expect(s.src.read).toHaveBeenCalledTimes(2);
    });

    it("keeps waiting after a seek inside the buffer", async () => {
        const s = setup();
        await secondRead(s);
        s.media.currentTime = 1;
        s.media.dispatchEvent(new Event("seeking"));
        await vi.advanceTimersByTimeAsync(0);
        expect(s.src.read).toHaveBeenCalledTimes(1);
    });

    it("limits how many are slowed, and an abort frees a place", async () => {
        const held = Array.from({ length: MAX_THROTTLED }, () => setup());
        for (const s of held) expect((await secondRead(s)).calls).toBe(1);
        expect((await secondRead(setup())).calls).toBe(2);
        held[0].abort.abort();
        await vi.advanceTimersByTimeAsync(0);
        expect((await secondRead(setup())).calls).toBe(1);
    });

    it("frees its place when the source fails", async () => {
        const s = setup();
        const { next } = await secondRead(s);
        s.src.read.mockRejectedValueOnce(new Error("network"));
        const failed = expect(next).rejects.toThrow("network");
        await vi.advanceTimersByTimeAsync(3000);
        await failed;
        const rest = Array.from({ length: MAX_THROTTLED }, () => setup());
        for (const r of rest) expect((await secondRead(r)).calls).toBe(1);
    });
});

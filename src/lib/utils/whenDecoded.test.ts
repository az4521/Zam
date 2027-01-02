import { afterEach, describe, expect, it, vi } from "vitest";
import { whenDecoded } from "./whenDecoded";

const img = (decode?: () => Promise<void>) =>
    ({ decode }) as unknown as HTMLImageElement;

afterEach(() => {
    vi.useRealTimers();
});

describe("whenDecoded", () => {
    it("waits for the decode", async () => {
        let finish!: () => void;
        let done = false;
        const waiting = whenDecoded(
            img(() => new Promise<void>((r) => (finish = r))),
        ).then(() => (done = true));
        await new Promise((r) => setTimeout(r, 0));
        expect(done).toBe(false);
        finish();
        await waiting;
        expect(done).toBe(true);
    });

    it("resolves at once without decode()", async () => {
        vi.useFakeTimers();
        await whenDecoded(img());
        expect(vi.getTimerCount()).toBe(0);
    });

    it("resolves when the decode fails, and leaves no timer", async () => {
        vi.useFakeTimers();
        await whenDecoded(img(() => Promise.reject(new Error("broken"))));
        expect(vi.getTimerCount()).toBe(0);
    });

    it("gives up waiting after the cap", async () => {
        vi.useFakeTimers();
        let done = false;
        const waiting = whenDecoded(
            img(() => new Promise<void>(() => {})),
            1000,
        ).then(() => (done = true));
        await vi.advanceTimersByTimeAsync(999);
        expect(done).toBe(false);
        await vi.advanceTimersByTimeAsync(1);
        await waiting;
        expect(done).toBe(true);
    });
});

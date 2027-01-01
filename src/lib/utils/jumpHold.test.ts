import { describe, expect, it, vi } from "vitest";
import {
    JUMP_HOLD_MAX_MS,
    JUMP_HOLD_MS,
    JUMP_QUIET_MS,
    centreError,
    jumpHoldOver,
    targetThenRest,
    regrowShift,
} from "./jumpHold";

describe("jumpHoldOver", () => {
    it("does not end before the minimum hold", () => {
        expect(jumpHoldOver(JUMP_HOLD_MS - 1, 0, 0)).toBe(false);
    });

    it("ends after the minimum hold once the target is quiet", () => {
        expect(
            jumpHoldOver(JUMP_HOLD_MS, 0, JUMP_HOLD_MS - JUMP_QUIET_MS),
        ).toBe(true);
    });

    it("keeps holding while the target still moves", () => {
        expect(jumpHoldOver(JUMP_HOLD_MS + 100, 0, JUMP_HOLD_MS)).toBe(false);
    });

    it("ends at the hard cap even while moving", () => {
        expect(JUMP_HOLD_MAX_MS).toBeGreaterThan(JUMP_HOLD_MS);
        expect(jumpHoldOver(JUMP_HOLD_MAX_MS, 0, JUMP_HOLD_MAX_MS)).toBe(true);
    });
});

describe("centreError", () => {
    const base = {
        targetHeight: 40,
        clientHeight: 400,
        scrollHeight: 2000,
    };

    it("is zero when the target is centred", () => {
        // wanted = 500 + 20 - 200 = 320
        const at320 = centreError({ ...base, targetTop: 500, scrollTop: 320 });
        expect(at320).toBe(0);
    });

    it("measures the distance from the centred offset", () => {
        const at300 = centreError({ ...base, targetTop: 500, scrollTop: 300 });
        expect(at300).toBe(20);
    });

    it("clamps the wanted offset to the top of the content", () => {
        // wanted would be -180, clamped to 0
        expect(centreError({ ...base, targetTop: 0, scrollTop: 0 })).toBe(0);
    });

    it("clamps the wanted offset to the bottom of the content", () => {
        // max = 1600; wanted would be 1900, clamped to 1600
        const atBottom = centreError({
            ...base,
            targetTop: 1880,
            scrollTop: 1600,
        });
        expect(atBottom).toBe(0);
    });
});

describe("targetThenRest", () => {
    it("resolves after the target without waiting for a slow rest", async () => {
        vi.useFakeTimers();
        try {
            const target = Promise.resolve();
            const rest = new Promise<void>(() => {});
            const done = vi.fn();
            const run = targetThenRest(target, rest, 250).then(done);
            await vi.advanceTimersByTimeAsync(250);
            await run;
            expect(done).toHaveBeenCalledTimes(1);
        } finally {
            vi.useRealTimers();
        }
    });

    it("waits for the rest when it finishes within the limit", async () => {
        let restDone = false;
        const rest = Promise.resolve().then(() => {
            restDone = true;
        });
        await targetThenRest(Promise.resolve(), rest, 250);
        expect(restDone).toBe(true);
    });

    it("does not start the rest timer before the target resolves", async () => {
        vi.useFakeTimers();
        try {
            let resolveTarget!: () => void;
            const target = new Promise<void>((r) => {
                resolveTarget = r;
            });
            const rest = new Promise<void>(() => {});
            let finished = false;
            const run = targetThenRest(target, rest, 250).then(() => {
                finished = true;
            });
            await vi.advanceTimersByTimeAsync(1000);
            expect(finished).toBe(false);
            resolveTarget();
            await vi.advanceTimersByTimeAsync(250);
            await run;
            expect(finished).toBe(true);
        } finally {
            vi.useRealTimers();
        }
    });
});

describe("regrowShift", () => {
    const o = { top: 336, previousHeight: 128, height: 416, viewCentre: 400 };

    it("follows a centred target that grew", () => {
        expect(regrowShift(o)).toBe(144);
    });

    it("leaves a view scrolled elsewhere alone", () => {
        expect(regrowShift({ ...o, top: 100 })).toBe(0);
    });
});

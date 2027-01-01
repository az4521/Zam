import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let ios = true;
const impact = vi.fn(async (_: { style: string }) => {});
vi.mock("$lib/utils/mobileNative", () => ({ isIos: () => ios }));
vi.mock("@capacitor/core", () => ({ registerPlugin: () => ({ impact }) }));

import { installIosHaptics } from "./iosHaptics";

const styles = () => impact.mock.calls.map(([o]) => o.style);

describe("installIosHaptics", () => {
    beforeEach(() => {
        ios = true;
        impact.mockClear();
        vi.useFakeTimers();
        Reflect.deleteProperty(navigator, "vibrate");
    });
    afterEach(() => {
        vi.useRealTimers();
        Reflect.deleteProperty(navigator, "vibrate");
    });

    it("does nothing outside the iOS app", () => {
        ios = false;
        installIosHaptics();
        expect(navigator.vibrate).toBeUndefined();
    });

    it("keeps an existing implementation", () => {
        const own = () => true;
        Object.defineProperty(navigator, "vibrate", {
            configurable: true,
            value: own,
        });
        installIosHaptics();
        expect(navigator.vibrate).toBe(own);
    });

    it("turns the duration into a strength", () => {
        installIosHaptics();
        for (const ms of [10, 15, 30, 50]) navigator.vibrate(ms);
        expect(styles()).toEqual(["light", "light", "medium", "heavy"]);
    });

    it("plays a pattern in time", () => {
        installIosHaptics();
        expect(navigator.vibrate([10, 90, 50])).toBe(true);
        expect(styles()).toEqual(["light"]);
        vi.advanceTimersByTime(99);
        expect(styles()).toEqual(["light"]);
        vi.advanceTimersByTime(1);
        expect(styles()).toEqual(["light", "heavy"]);
    });

    it("stops a running pattern with 0", () => {
        installIosHaptics();
        navigator.vibrate([10, 90, 50]);
        navigator.vibrate(0);
        vi.runAllTimers();
        expect(styles()).toEqual(["light"]);
    });

    it("refuses an invalid pattern", () => {
        installIosHaptics();
        expect(navigator.vibrate([10, -1])).toBe(false);
        expect(impact).not.toHaveBeenCalled();
    });
});

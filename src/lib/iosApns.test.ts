import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const listeners = new Map<string, () => void>();
const register = vi.fn<() => Promise<void>>();

vi.mock("@capacitor/push-notifications", () => ({
    PushNotifications: {
        addListener: vi.fn((name: string, fn: () => void) => {
            listeners.set(name, fn);
            return Promise.resolve({ remove: vi.fn() });
        }),
        register: () => register(),
    },
}));

let ios = true;
vi.mock("$lib/utils/mobileNative", () => ({ isIos: () => ios }));

import { forgetIosApns, iosApnsAvailable, probeIosApns } from "./iosApns";

beforeEach(() => {
    ios = true;
    listeners.clear();
    register.mockReset();
    localStorage.clear();
});

afterEach(() => {
    vi.useRealTimers();
});

describe("iosApns", () => {
    it("is available once iOS hands out a token, and remembers it", async () => {
        register.mockImplementation(async () => {
            listeners.get("registration")?.();
        });
        expect(iosApnsAvailable()).toBe(false);
        const found = vi.fn();
        window.addEventListener("zam-ios-apns", found);
        await expect(probeIosApns()).resolves.toBe(true);
        window.removeEventListener("zam-ios-apns", found);
        expect(found).toHaveBeenCalledOnce();
        expect(iosApnsAvailable()).toBe(true);
        register.mockClear();
        await expect(probeIosApns()).resolves.toBe(true);
        expect(register).not.toHaveBeenCalled();
    });

    it("is not available when iOS refuses (no aps-environment)", async () => {
        register.mockImplementation(async () => {
            listeners.get("registrationError")?.();
        });
        await expect(probeIosApns()).resolves.toBe(false);
        expect(iosApnsAvailable()).toBe(false);
    });

    it("gives up when iOS never answers", async () => {
        vi.useFakeTimers();
        register.mockResolvedValue(undefined);
        const probe = probeIosApns();
        await vi.advanceTimersByTimeAsync(15_000);
        await expect(probe).resolves.toBe(false);
    });

    it("can be forgotten", async () => {
        register.mockImplementation(async () => {
            listeners.get("registration")?.();
        });
        await probeIosApns();
        forgetIosApns();
        expect(iosApnsAvailable()).toBe(false);
    });

    it("is never available off iOS", async () => {
        ios = false;
        await expect(probeIosApns()).resolves.toBe(false);
        expect(register).not.toHaveBeenCalled();
    });
});

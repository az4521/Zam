import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
    KEY_BUNDLE_RETRY_MS,
    KEY_BUNDLE_WAIT_MS,
    installKeyBundleGuard,
} from "./keyBundleGuard";

function make() {
    const share = vi.fn(async (_room: string, _user: string) => {});
    const accept = vi.fn(async (_room: string, _user: string) => true);
    const backend = {
        shareRoomHistoryWithUser: share as (
            r: string,
            u: string,
        ) => Promise<void>,
        maybeAcceptKeyBundle: accept as (
            r: string,
            u: string,
        ) => Promise<boolean>,
    };
    return { share, accept, backend };
}

describe("installKeyBundleGuard", () => {
    beforeEach(() => {
        vi.useFakeTimers();
        vi.spyOn(console, "warn").mockImplementation(() => {});
    });
    afterEach(() => {
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    it("passes a working share and import through", async () => {
        const { share, accept, backend } = make();
        installKeyBundleGuard(backend, () => true);
        await backend.shareRoomHistoryWithUser("!r", "@a:x");
        expect(share).toHaveBeenCalledWith("!r", "@a:x");
        expect(await backend.maybeAcceptKeyBundle("!r", "@a:x")).toBe(true);
        expect(accept).toHaveBeenCalledWith("!r", "@a:x");
    });

    it("doesn't fail an invite when sharing fails", async () => {
        const { share, backend } = make();
        share.mockRejectedValue(new Error("upload"));
        installKeyBundleGuard(backend, () => true);
        await expect(
            backend.shareRoomHistoryWithUser("!r", "@a:x"),
        ).resolves.toBeUndefined();
    });

    it("stops waiting for a share or import that hangs", async () => {
        const { share, accept, backend } = make();
        share.mockReturnValue(new Promise(() => {}));
        accept.mockReturnValue(new Promise(() => {}));
        installKeyBundleGuard(backend, () => true);
        const both = Promise.all([
            backend.shareRoomHistoryWithUser("!r", "@a:x"),
            backend.maybeAcceptKeyBundle("!r", "@a:x"),
        ]);
        await vi.advanceTimersByTimeAsync(KEY_BUNDLE_WAIT_MS);
        expect(await both).toEqual([undefined, false]);
    });

    it("doesn't fail a join, and tries the download again", async () => {
        const { accept, backend } = make();
        accept.mockRejectedValueOnce(new Error("offline"));
        installKeyBundleGuard(backend, () => true);
        expect(await backend.maybeAcceptKeyBundle("!r", "@a:x")).toBe(false);
        await vi.advanceTimersByTimeAsync(KEY_BUNDLE_RETRY_MS[0]);
        expect(accept).toHaveBeenCalledTimes(2);
        await vi.advanceTimersByTimeAsync(KEY_BUNDLE_RETRY_MS[1]);
        expect(accept).toHaveBeenCalledTimes(2);
    });

    it("gives up after the last retry, or once signed out", async () => {
        const { accept, backend } = make();
        accept.mockRejectedValue(new Error("gone"));
        let current = true;
        installKeyBundleGuard(backend, () => current);
        await backend.maybeAcceptKeyBundle("!r", "@a:x");
        await vi.advanceTimersByTimeAsync(3_600_000);
        expect(accept).toHaveBeenCalledTimes(1 + KEY_BUNDLE_RETRY_MS.length);
        accept.mockClear();
        await backend.maybeAcceptKeyBundle("!r", "@a:x");
        current = false;
        await vi.advanceTimersByTimeAsync(3_600_000);
        expect(accept).toHaveBeenCalledTimes(1);
    });

    it("wraps a backend once", () => {
        const { backend } = make();
        installKeyBundleGuard(backend, () => true);
        const wrapped = backend.shareRoomHistoryWithUser;
        installKeyBundleGuard(backend, () => true);
        expect(backend.shareRoomHistoryWithUser).toBe(wrapped);
    });
});

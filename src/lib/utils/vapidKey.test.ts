import { describe, expect, it } from "vitest";
import { subscriptionUsesKey, vapidKeyBytes } from "./vapidKey";

const KEY =
    "BHDunEhVBbl-lVD3ICUfxPlIavtUGZtlMQ5fGCgkstZ-bzyINux5N_SNpoO5apHAaPNf5NSBzBIcTBWdZY1trwI";

describe("vapidKey", () => {
    it("decodes a base64url key to 65 raw bytes", () => {
        const bytes = vapidKeyBytes(KEY);
        expect(bytes.length).toBe(65);
        expect(bytes[0]).toBe(4);
    });

    it("matches a subscription made with the same key", () => {
        expect(
            subscriptionUsesKey(vapidKeyBytes(KEY).buffer as ArrayBuffer, KEY),
        ).toBe(true);
    });

    it("rejects a subscription made with another key", () => {
        const other = vapidKeyBytes(KEY);
        other[10] ^= 1;
        expect(subscriptionUsesKey(other.buffer as ArrayBuffer, KEY)).toBe(
            false,
        );
        expect(subscriptionUsesKey(new ArrayBuffer(3), KEY)).toBe(false);
    });

    it("treats an unknown subscription key as a match", () => {
        expect(subscriptionUsesKey(null, KEY)).toBe(true);
        expect(subscriptionUsesKey(undefined, KEY)).toBe(true);
    });
});

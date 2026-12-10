import { describe, it, expect } from "vitest";
import { plainOauth, plainExpiresAt } from "./swAuthMessage";

describe("plainOauth", () => {
    it("returns null for a missing record", () => {
        expect(plainOauth(undefined)).toBeNull();
        expect(plainOauth(null)).toBeNull();
    });

    it("makes a Proxy-wrapped record structured-cloneable", () => {
        const proxied = new Proxy({ clientId: "a", issuer: "b" }, {});
        // The raw proxy is what postMessage choked on; the test proves it.
        expect(() => structuredClone(proxied)).toThrow();
        const copy = plainOauth(proxied);
        expect(copy).toEqual({ clientId: "a", issuer: "b" });
        expect(() => structuredClone(copy)).not.toThrow();
        expect(structuredClone(copy)).toEqual({ clientId: "a", issuer: "b" });
    });

    it("returns a new object, not the input", () => {
        const input = { clientId: "a", issuer: "b" };
        const copy = plainOauth(input);
        expect(copy).not.toBe(input);
    });
});

describe("plainExpiresAt", () => {
    it("keeps finite numbers and nulls everything else", () => {
        expect(plainExpiresAt(1_000)).toBe(1_000);
        expect(plainExpiresAt(undefined)).toBeNull();
        expect(plainExpiresAt(null)).toBeNull();
        expect(plainExpiresAt("soon")).toBeNull();
    });
});

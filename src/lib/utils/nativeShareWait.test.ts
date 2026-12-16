import { describe, expect, it } from "vitest";
import { nativeShareStartWaitMs } from "./nativeShareWait";

describe("nativeShareStartWaitMs", () => {
    it("outlasts main's start timeout in every mode", () => {
        expect(nativeShareStartWaitMs({ obs: false, gdi: false })).toBe(3500);
        expect(nativeShareStartWaitMs({ obs: true, gdi: false })).toBe(9500);
        expect(nativeShareStartWaitMs({ obs: false, gdi: true })).toBe(8000);
        expect(nativeShareStartWaitMs({ obs: true, gdi: true })).toBe(14000);
    });
});

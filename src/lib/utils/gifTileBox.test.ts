import { describe, it, expect } from "vitest";
import { tileAspectRatio, tileHeightRatio } from "./gifTileBox";

describe("tileHeightRatio", () => {
    it("is height over width when both are known", () => {
        expect(tileHeightRatio(200, 100)).toBe(0.5);
    });
    it("is square when a dimension is missing", () => {
        expect(tileHeightRatio(0, 0)).toBe(1);
        expect(tileHeightRatio(200, 0)).toBe(1);
    });
});

describe("tileAspectRatio", () => {
    it("uses the reported dimensions first", () => {
        expect(tileAspectRatio(320, 240, "9 / 16")).toBe("320 / 240");
    });
    it("falls back to the learned ratio, then square", () => {
        expect(tileAspectRatio(0, 0, "4 / 3")).toBe("4 / 3");
        expect(tileAspectRatio(0, 0, undefined)).toBe("1 / 1");
    });
    it("ignores untrusted dimensions", () => {
        expect(tileAspectRatio("<x>", -4, undefined)).toBe("1 / 1");
    });
});

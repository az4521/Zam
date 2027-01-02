import { describe, it, expect } from "vitest";
import { fadesIn, previewViewerProps } from "./linkPreviewImage";

const FULL = "https://hs/x";

describe("previewViewerProps", () => {
    it("the loaded thumbnail stands in for the full picture", () => {
        expect(
            previewViewerProps({ shown: "blob:a", full: FULL, kept: null })
                .placeholders,
        ).toEqual(["blob:a"]);
    });

    it("no stand-in when the tile already shows the full picture", () => {
        expect(
            previewViewerProps({ shown: FULL, full: FULL, kept: null })
                .placeholders,
        ).toEqual([]);
    });

    it("kept copy comes last", () => {
        const kept = "data:image/bmp;base64,Qk0=";
        expect(
            previewViewerProps({ shown: "blob:a", full: FULL, kept })
                .placeholders,
        ).toEqual(["blob:a", kept]);
        expect(
            previewViewerProps({ shown: null, full: FULL, kept }).placeholders,
        ).toEqual([kept]);
    });

    it("dims only when both sides are usable", () => {
        const dims = (width?: number, height?: number) =>
            previewViewerProps({
                shown: null,
                full: FULL,
                kept: null,
                width,
                height,
            }).dims;
        expect(dims(1200, 630)).toEqual({ w: 1200, h: 630 });
        expect(dims(1200, undefined)).toBeNull();
        expect(dims(0, 630)).toBeNull();
        expect(dims(1200, NaN)).toBeNull();
    });
});

describe("fadesIn", () => {
    it("hides a local picture until it has loaded", () => {
        expect(fadesIn("blob:a", false)).toBe(true);
        expect(fadesIn(null, false)).toBe(true);
        expect(fadesIn("blob:a", true)).toBe(false);
    });

    it("shows a network picture from its first bytes", () => {
        expect(fadesIn("https://site.example/a.jpg", false)).toBe(false);
    });
});

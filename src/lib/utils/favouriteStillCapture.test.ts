import { describe, it, expect } from "vitest";
import { canCaptureSource } from "./favouriteStillCapture";

describe("canCaptureSource", () => {
    it("reads blob and data sources", () => {
        expect(canCaptureSource("blob:https://app.example/1234")).toBe(true);
        expect(canCaptureSource("data:image/png;base64,AAAA")).toBe(true);
    });

    it("reads same-origin media, but not other origins", () => {
        expect(canCaptureSource(`${location.origin}/gif.webp`)).toBe(true);
        expect(canCaptureSource("https://static2.klipy.com/a.webp")).toBe(true);
        expect(canCaptureSource("https://other.example/a.webp")).toBe(false);
        expect(canCaptureSource("https://app.example.evil/a.webp")).toBe(false);
    });
});

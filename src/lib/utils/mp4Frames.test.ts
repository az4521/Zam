import { describe, expect, it } from "vitest";
import { frameStep } from "./mp4Frames";

describe("frameStep", () => {
    it("keeps every frame of a short clip", () => {
        expect(frameStep(90, 3, 120)).toBe(1);
    });
    it("drops frames above 30 a second", () => {
        expect(frameStep(180, 3, 120)).toBe(2);
    });
    it("stays within the frame limit", () => {
        const step = frameStep(600, 20, 120);
        expect(Math.ceil(600 / step)).toBeLessThanOrEqual(120);
    });
    it("handles a clip with no length", () => {
        expect(frameStep(1, 0, 120)).toBe(1);
    });
});

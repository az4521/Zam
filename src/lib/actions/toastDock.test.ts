import { describe, expect, it } from "vitest";
import { dockedHeight } from "./toastDock.svelte";

const win = { width: 400, height: 800 };
const box = (top: number, left = 0, width = 400, height = 800 - top) => ({
    top,
    left,
    right: left + width,
    width,
    height,
});

describe("dockedHeight", () => {
    it("is 0 without a composer", () => {
        expect(dockedHeight([], win)).toBe(0);
    });
    it("reaches from the bottom to the composer's top", () => {
        expect(dockedHeight([box(720)], win)).toBe(80);
    });
    it("clears the tallest of several", () => {
        expect(dockedHeight([box(720), box(640)], win)).toBe(160);
    });
    it("leaves out hidden and off-screen ones", () => {
        expect(
            dockedHeight([box(0, 0, 0, 0), box(600, 400), box(600, -400)], win),
        ).toBe(0);
    });
    it("stops before a huge draft pushes toasts off the top", () => {
        expect(dockedHeight([box(20)], win)).toBe(480);
    });
});

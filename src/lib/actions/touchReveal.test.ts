import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { touchReveal } from "./touchReveal";

function tap(node: HTMLElement, pointerType: string): void {
    const e = new Event("pointerdown", { bubbles: true }) as PointerEvent;
    Object.defineProperty(e, "pointerType", { value: pointerType });
    node.dispatchEvent(e);
}

describe("touchReveal", () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it("marks the element for a while after a tap", () => {
        const node = document.createElement("div");
        const child = document.createElement("video");
        node.appendChild(child);
        const action = touchReveal(node, 1000);
        tap(child, "touch");
        expect(node.hasAttribute("data-touched")).toBe(true);
        vi.advanceTimersByTime(999);
        expect(node.hasAttribute("data-touched")).toBe(true);
        vi.advanceTimersByTime(1);
        expect(node.hasAttribute("data-touched")).toBe(false);
        action.destroy();
    });

    it("restarts the time on another tap", () => {
        const node = document.createElement("div");
        touchReveal(node, 1000);
        tap(node, "touch");
        vi.advanceTimersByTime(800);
        tap(node, "touch");
        vi.advanceTimersByTime(800);
        expect(node.hasAttribute("data-touched")).toBe(true);
        vi.advanceTimersByTime(200);
        expect(node.hasAttribute("data-touched")).toBe(false);
    });

    it("ignores mouse and pen", () => {
        const node = document.createElement("div");
        touchReveal(node);
        tap(node, "mouse");
        tap(node, "pen");
        expect(node.hasAttribute("data-touched")).toBe(false);
    });

    it("stops listening once destroyed", () => {
        const node = document.createElement("div");
        touchReveal(node).destroy();
        tap(node, "touch");
        expect(node.hasAttribute("data-touched")).toBe(false);
    });
});

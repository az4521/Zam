import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { jumpIntent } from "./jumpIntent";

function pointer(type: string, pointerType: string): Event {
    const ev = new Event(type);
    Object.defineProperty(ev, "pointerType", { value: pointerType });
    return ev;
}

describe("jumpIntent", () => {
    let node: HTMLButtonElement;

    beforeEach(() => {
        vi.useFakeTimers();
        node = document.createElement("button");
        document.body.appendChild(node);
    });

    afterEach(() => {
        vi.useRealTimers();
        node.remove();
    });

    it("starts after 120 ms of mouse hover", () => {
        const start = vi.fn();
        jumpIntent(node, start);
        node.dispatchEvent(pointer("pointerenter", "mouse"));
        vi.advanceTimersByTime(119);
        expect(start).not.toHaveBeenCalled();
        vi.advanceTimersByTime(1);
        expect(start).toHaveBeenCalledTimes(1);
        expect(start).toHaveBeenCalledWith("hover");
    });

    it("cancels the pending start when the pointer leaves", () => {
        const start = vi.fn();
        jumpIntent(node, start);
        node.dispatchEvent(pointer("pointerenter", "mouse"));
        node.dispatchEvent(pointer("pointerleave", "mouse"));
        vi.advanceTimersByTime(500);
        expect(start).not.toHaveBeenCalled();
    });

    it("cancels the pending start on pointercancel", () => {
        const start = vi.fn();
        jumpIntent(node, start);
        node.dispatchEvent(pointer("pointerenter", "pen"));
        node.dispatchEvent(pointer("pointercancel", "pen"));
        vi.advanceTimersByTime(500);
        expect(start).not.toHaveBeenCalled();
    });

    it("starts at once on a mouse press and clears the hover timer", () => {
        const start = vi.fn();
        jumpIntent(node, start);
        node.dispatchEvent(pointer("pointerenter", "mouse"));
        node.dispatchEvent(pointer("pointerdown", "mouse"));
        expect(start).toHaveBeenCalledTimes(1);
        expect(start).toHaveBeenCalledWith("press");
        vi.advanceTimersByTime(500);
        expect(start).toHaveBeenCalledTimes(1);
    });

    it("ignores a right click", () => {
        const start = vi.fn();
        jumpIntent(node, start);
        const ev = pointer("pointerdown", "mouse");
        Object.defineProperty(ev, "button", { value: 2 });
        node.dispatchEvent(ev);
        expect(start).not.toHaveBeenCalled();
    });

    it("ignores touch", () => {
        const start = vi.fn();
        jumpIntent(node, start);
        node.dispatchEvent(pointer("pointerenter", "touch"));
        node.dispatchEvent(pointer("pointerdown", "touch"));
        vi.advanceTimersByTime(500);
        expect(start).not.toHaveBeenCalled();
    });

    it("uses the latest callback after update", () => {
        const first = vi.fn();
        const second = vi.fn();
        const action = jumpIntent(node, first);
        action.update(second);
        node.dispatchEvent(pointer("pointerdown", "mouse"));
        expect(first).not.toHaveBeenCalled();
        expect(second).toHaveBeenCalledTimes(1);
    });

    it("removes listeners and clears the timer on destroy", () => {
        const start = vi.fn();
        const action = jumpIntent(node, start);
        node.dispatchEvent(pointer("pointerenter", "mouse"));
        action.destroy();
        vi.advanceTimersByTime(500);
        expect(start).not.toHaveBeenCalled();
        node.dispatchEvent(pointer("pointerdown", "mouse"));
        expect(start).not.toHaveBeenCalled();
    });
});

import { describe, it, expect, vi } from "vitest";
import { swipePan } from "./swipePan";
import { SWIPE_SHORT_PX, SWIPE_FAR_PX } from "$lib/utils/swipeGesture";

function touchEvent(type: string, x: number, y: number): Event {
    const e = new Event(type, { bubbles: true, cancelable: true });
    const t = [{ clientX: x, clientY: y }];
    Object.defineProperty(e, "touches", { value: t });
    Object.defineProperty(e, "changedTouches", { value: t });
    return e;
}

function setup(overrides: Partial<Parameters<typeof swipePan>[1]> = {}) {
    const node = document.createElement("div");
    document.body.appendChild(node);
    const calls = {
        engage: vi.fn(),
        move: vi.fn(),
        release: vi.fn(),
        cancel: vi.fn(),
    };
    const handle = swipePan(node, {
        enabled: true,
        onEngage: calls.engage,
        onMove: calls.move,
        onRelease: calls.release,
        onCancel: calls.cancel,
        ...overrides,
    });
    return { node, calls, handle };
}

describe("swipePan", () => {
    it("engages once and moves on a leftward drag, releases with the stage", () => {
        const { node, calls } = setup();
        node.dispatchEvent(touchEvent("touchstart", 200, 100));
        node.dispatchEvent(
            touchEvent("touchmove", 200 - (SWIPE_SHORT_PX + 5), 102),
        );
        expect(calls.engage).toHaveBeenCalledTimes(1);
        expect(calls.move).toHaveBeenCalled();
        const [, stage] = calls.move.mock.calls.at(-1)!;
        expect(stage).toBe("short");
        node.dispatchEvent(
            touchEvent("touchend", 200 - (SWIPE_SHORT_PX + 5), 102),
        );
        expect(calls.release).toHaveBeenCalledWith("short");
    });

    it("does not engage on a vertical drag (scroll wins)", () => {
        const { node, calls } = setup();
        node.dispatchEvent(touchEvent("touchstart", 200, 100));
        node.dispatchEvent(touchEvent("touchmove", 196, 260));
        node.dispatchEvent(touchEvent("touchend", 196, 260));
        expect(calls.engage).not.toHaveBeenCalled();
        expect(calls.release).not.toHaveBeenCalled();
    });

    it("does nothing when disabled", () => {
        const { node, calls } = setup({ enabled: false });
        node.dispatchEvent(touchEvent("touchstart", 200, 100));
        node.dispatchEvent(touchEvent("touchmove", 40, 100));
        expect(calls.engage).not.toHaveBeenCalled();
    });

    it("registers touchstart and touchmove as passive (never blocks scroll)", () => {
        const node = document.createElement("div");
        const spy = vi.spyOn(node, "addEventListener");
        const handle = swipePan(node, { enabled: true });
        const opts = (type: string) =>
            spy.mock.calls.find(([t]) => t === type)?.[2];
        expect(opts("touchstart")).toEqual({ passive: true });
        expect(opts("touchmove")).toEqual({ passive: true });
        // touchend stays cancelable: it swallows the post-swipe compat click.
        expect(opts("touchend")).toEqual({ passive: false });
        handle.destroy();
    });

    it("leaves vertical panning to the browser via touch-action while enabled", () => {
        const { node, handle } = setup();
        expect(node.style.touchAction).toBe("pan-y pinch-zoom");
        handle.update({ enabled: false });
        expect(node.style.touchAction).toBe("");
        handle.update({ enabled: true });
        expect(node.style.touchAction).toBe("pan-y pinch-zoom");
        handle.destroy();
        expect(node.style.touchAction).toBe("");
    });

    it("does not set touch-action when created disabled", () => {
        const { node } = setup({ enabled: false });
        expect(node.style.touchAction).toBe("");
    });

    it("preventDefaults the touchend of an engaged swipe (no tap after swipe)", () => {
        const { node } = setup();
        node.dispatchEvent(touchEvent("touchstart", 200, 100));
        node.dispatchEvent(
            touchEvent("touchmove", 200 - (SWIPE_FAR_PX + 5), 101),
        );
        const end = touchEvent("touchend", 200 - (SWIPE_FAR_PX + 5), 101);
        node.dispatchEvent(end);
        expect(end.defaultPrevented).toBe(true);
    });

    it("reports far stage past the far threshold", () => {
        const { node, calls } = setup();
        node.dispatchEvent(touchEvent("touchstart", 300, 100));
        node.dispatchEvent(
            touchEvent("touchmove", 300 - (SWIPE_FAR_PX + 10), 100),
        );
        const [, stage] = calls.move.mock.calls.at(-1)!;
        expect(stage).toBe("far");
    });

    it("fires onCancel on touchcancel", () => {
        const { node, calls } = setup();
        node.dispatchEvent(touchEvent("touchstart", 200, 100));
        node.dispatchEvent(touchEvent("touchmove", 120, 100));
        node.dispatchEvent(touchEvent("touchcancel", 120, 100));
        expect(calls.cancel).toHaveBeenCalled();
    });

    it("update() swaps params and destroy() removes listeners", () => {
        const { node, calls, handle } = setup();
        handle.update({ enabled: false });
        node.dispatchEvent(touchEvent("touchstart", 200, 100));
        node.dispatchEvent(touchEvent("touchmove", 40, 100));
        expect(calls.engage).not.toHaveBeenCalled();
        handle.destroy();
    });

    it("lets touchstart reach ancestor drawer handlers when enabled (no touchstart claim)", () => {
        const parent = document.createElement("div");
        const node = document.createElement("div");
        parent.appendChild(node);
        document.body.appendChild(parent);
        const ancestorStart = vi.fn();
        parent.addEventListener("touchstart", ancestorStart);
        const handle = swipePan(node, { enabled: true });
        node.dispatchEvent(touchEvent("touchstart", 200, 100));
        expect(ancestorStart).toHaveBeenCalledTimes(1); // arms ancestor drawers
        handle.destroy();
        parent.remove();
    });

    it("stops a LEFTWARD move reaching ancestor move handlers (members drawer blocked)", () => {
        const parent = document.createElement("div");
        const node = document.createElement("div");
        parent.appendChild(node);
        document.body.appendChild(parent);
        const ancestorMove = vi.fn();
        parent.addEventListener("touchmove", ancestorMove);
        const handle = swipePan(node, { enabled: true });
        node.dispatchEvent(touchEvent("touchstart", 200, 100));
        node.dispatchEvent(touchEvent("touchmove", 200 - 8, 101)); // leftward past 6px
        expect(ancestorMove).not.toHaveBeenCalled();
        handle.destroy();
        parent.remove();
    });

    it("lets a RIGHTWARD move reach ancestor move handlers (channel drawer survives)", () => {
        const parent = document.createElement("div");
        const node = document.createElement("div");
        parent.appendChild(node);
        document.body.appendChild(parent);
        const ancestorMove = vi.fn();
        parent.addEventListener("touchmove", ancestorMove);
        const handle = swipePan(node, { enabled: true });
        node.dispatchEvent(touchEvent("touchstart", 200, 100));
        node.dispatchEvent(touchEvent("touchmove", 200 + 30, 101)); // rightward
        expect(ancestorMove).toHaveBeenCalledTimes(1);
        handle.destroy();
        parent.remove();
    });

    it("claims nothing when disabled (both directions reach ancestor)", () => {
        const parent = document.createElement("div");
        const node = document.createElement("div");
        parent.appendChild(node);
        document.body.appendChild(parent);
        const ancestorMove = vi.fn();
        parent.addEventListener("touchmove", ancestorMove);
        const handle = swipePan(node, { enabled: false });
        node.dispatchEvent(touchEvent("touchstart", 200, 100));
        node.dispatchEvent(touchEvent("touchmove", 200 - 30, 101)); // leftward
        node.dispatchEvent(touchEvent("touchmove", 200 + 30, 101)); // rightward
        expect(ancestorMove).toHaveBeenCalledTimes(2);
        handle.destroy();
        parent.remove();
    });

    it("does not engage on leftward drag inside scrollable-to-the-right element (UX-04)", () => {
        const parent = document.createElement("div");
        const scrollable = document.createElement("div");
        scrollable.style.overflowX = "auto";
        Object.defineProperty(scrollable, "scrollWidth", {
            value: 500,
            configurable: true,
        });
        Object.defineProperty(scrollable, "clientWidth", {
            value: 200,
            configurable: true,
        });
        Object.defineProperty(scrollable, "scrollLeft", {
            value: 100,
            configurable: true,
        });

        const node = document.createElement("div");
        scrollable.appendChild(node);
        parent.appendChild(scrollable);
        document.body.appendChild(parent);

        const ancestorMove = vi.fn();
        parent.addEventListener("touchmove", ancestorMove);
        const calls = {
            engage: vi.fn(),
            move: vi.fn(),
        };

        const handle = swipePan(node, {
            enabled: true,
            onEngage: calls.engage,
            onMove: calls.move,
        });
        node.dispatchEvent(touchEvent("touchstart", 200, 100));
        node.dispatchEvent(touchEvent("touchmove", 200 - 30, 101)); // leftward, can scroll right

        expect(calls.engage).not.toHaveBeenCalled();
        // Should not stop propagation since we're not claiming it
        expect(ancestorMove).toHaveBeenCalled();

        handle.destroy();
        parent.remove();
    });

    it("still engages when scrollable element is already at max scroll", () => {
        const scrollable = document.createElement("div");
        scrollable.style.overflowX = "auto";
        Object.defineProperty(scrollable, "scrollWidth", {
            value: 500,
            configurable: true,
        });
        Object.defineProperty(scrollable, "clientWidth", {
            value: 200,
            configurable: true,
        });
        Object.defineProperty(scrollable, "scrollLeft", {
            value: 300,
            configurable: true,
        }); // at max

        const node = document.createElement("div");
        scrollable.appendChild(node);
        document.body.appendChild(scrollable);

        const calls = {
            engage: vi.fn(),
        };
        const handle = swipePan(node, {
            enabled: true,
            onEngage: calls.engage,
        });
        node.dispatchEvent(touchEvent("touchstart", 200, 100));
        node.dispatchEvent(touchEvent("touchmove", 200 - 30, 101)); // leftward, can't scroll more

        expect(calls.engage).toHaveBeenCalled();

        handle.destroy();
        scrollable.remove();
    });

    it("uses the edit threshold read at touch start for the far stage", () => {
        let threshold = 120;
        const editThresholdPx = vi.fn(() => threshold);
        const { node, calls } = setup({ editThresholdPx });
        node.dispatchEvent(touchEvent("touchstart", 300, 100));
        expect(editThresholdPx).toHaveBeenCalledTimes(1);
        // 130px is past a 120px edit threshold, short of the default 200px.
        node.dispatchEvent(touchEvent("touchmove", 300 - 130, 100));
        expect(calls.move.mock.calls.at(-1)![1]).toBe("far");
        node.dispatchEvent(touchEvent("touchend", 300 - 130, 100));
        expect(calls.release).toHaveBeenCalledWith("far");
    });

    it("keeps the far threshold for a gesture already in progress", () => {
        let threshold = 120;
        const { node, calls } = setup({ editThresholdPx: () => threshold });
        node.dispatchEvent(touchEvent("touchstart", 300, 100));
        threshold = 80;
        node.dispatchEvent(touchEvent("touchmove", 300 - 100, 100));
        expect(calls.move.mock.calls.at(-1)![1]).toBe("short");
    });

    it("falls back to SWIPE_FAR_PX when no edit threshold is supplied", () => {
        const { node, calls } = setup();
        node.dispatchEvent(touchEvent("touchstart", 300, 100));
        node.dispatchEvent(touchEvent("touchmove", 300 - 130, 100));
        expect(calls.move.mock.calls.at(-1)![1]).toBe("short");
    });
});

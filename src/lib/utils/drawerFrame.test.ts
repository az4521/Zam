import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
    backdropOpacityAt,
    blurEditableFocus,
    createDrawerFrame,
    shadowOpacityAt,
    translateXFromComputed,
} from "./drawerFrame";

/** A rAF stand-in: callbacks queue up until the test runs the frame. */
function frameQueue() {
    let nextId = 1;
    const pending = new Map<number, () => void>();
    return {
        request: (cb: () => void) => {
            const id = nextId++;
            pending.set(id, cb);
            return id;
        },
        cancel: (id: number) => {
            pending.delete(id);
        },
        run() {
            const cbs = [...pending.values()];
            pending.clear();
            for (const cb of cbs) cb();
        },
        get size() {
            return pending.size;
        },
    };
}

function makeDrawer() {
    const drawer = document.createElement("div");
    const backdrop = document.createElement("div");
    const shadow = document.createElement("div");
    document.body.append(drawer, backdrop, shadow);
    return { drawer, backdrop, shadow };
}

describe("opacity curves", () => {
    it("backdrop runs 0 to 0.5 across the drawer width", () => {
        expect(backdropOpacityAt(0, 300)).toBe(0.5);
        expect(backdropOpacityAt(-300, 300)).toBe(0);
        expect(backdropOpacityAt(-150, 300)).toBeCloseTo(0.25, 10);
        // Right-hand drawers travel the other way, so the magnitude is used.
        expect(backdropOpacityAt(150, 300)).toBeCloseTo(0.25, 10);
    });

    it("clamps and handles a zero width", () => {
        expect(backdropOpacityAt(-900, 300)).toBe(0);
        expect(backdropOpacityAt(20, 300)).toBe(0.5 * (1 - 20 / 300));
        expect(backdropOpacityAt(0, 0)).toBe(0);
        expect(shadowOpacityAt(0, 0)).toBe(0);
    });

    it("shadow is invisible at the closed position and full when open", () => {
        expect(shadowOpacityAt(-300, 300)).toBe(0);
        expect(shadowOpacityAt(0, 300)).toBe(1);
        expect(shadowOpacityAt(300, 300)).toBe(0);
    });
});

describe("createDrawerFrame", () => {
    let queue: ReturnType<typeof frameQueue>;
    let els: ReturnType<typeof makeDrawer>;

    beforeEach(() => {
        vi.useFakeTimers();
        queue = frameQueue();
        els = makeDrawer();
    });

    afterEach(() => {
        els.drawer.remove();
        els.backdrop.remove();
        els.shadow.remove();
        vi.useRealTimers();
    });

    function frame(initial = -300) {
        return createDrawerFrame({
            drawer: els.drawer,
            backdrop: els.backdrop,
            shadow: els.shadow,
            width: () => 300,
            initial,
            requestFrame: queue.request,
            cancelFrame: queue.cancel,
        });
    }

    it("coalesces many moves into one write per frame, with the latest value", () => {
        const f = frame();
        f.move(-200);
        f.move(-180);
        f.move(-170);
        expect(queue.size).toBe(1);
        expect(els.drawer.style.transform).toBe("translateX(-300px)");
        // latest is readable before the frame has run.
        expect(f.latest).toBe(-170);
        queue.run();
        expect(els.drawer.style.transform).toBe("translateX(-170px)");
        expect(els.backdrop.style.opacity).toBe(
            String(backdropOpacityAt(-170, 300)),
        );
        expect(els.shadow.style.opacity).toBe(
            String(shadowOpacityAt(-170, 300)),
        );
    });

    it("cancelFrame drops the pending write but keeps latest", () => {
        const f = frame();
        f.move(-100);
        f.cancelFrame();
        queue.run();
        expect(els.drawer.style.transform).toBe("translateX(-300px)");
        expect(f.latest).toBe(-100);
    });

    it("settle starts from the last position, flushes, then animates to the target", () => {
        const f = frame();
        f.move(-120);
        queue.run();
        // Record what the layout sees at each flush.
        const seen: string[] = [];
        Object.defineProperty(els.drawer, "offsetHeight", {
            configurable: true,
            get() {
                seen.push(
                    `${els.drawer.style.transform}|${els.drawer.style.transition}`,
                );
                return 0;
            },
        });
        f.move(-100);
        f.cancelFrame();
        f.settle(0, { durationMs: 300, easing: "ease", onDone: () => {} });
        expect(seen).toEqual(["translateX(-100px)|none"]);
        expect(els.drawer.style.transform).toBe("translateX(0px)");
        expect(els.drawer.style.transition).toBe("transform 300ms ease");
        expect(els.backdrop.style.transition).toBe("opacity 300ms ease");
        expect(els.backdrop.style.opacity).toBe("0.5");
        expect(f.settling).toBe(true);
    });

    it("settle ends on transitionend for transform only", () => {
        const onDone = vi.fn();
        const f = frame(0);
        f.settle(-300, { durationMs: 200, easing: "ease", onDone });
        const other = new Event("transitionend");
        Object.defineProperty(other, "propertyName", { value: "opacity" });
        els.drawer.dispatchEvent(other);
        expect(onDone).not.toHaveBeenCalled();
        const ev = new Event("transitionend");
        Object.defineProperty(ev, "propertyName", { value: "transform" });
        els.drawer.dispatchEvent(ev);
        expect(onDone).toHaveBeenCalledTimes(1);
        expect(f.settling).toBe(false);
    });

    it("falls back to a timer when transitionend never fires", () => {
        const onDone = vi.fn();
        const f = frame(0);
        f.settle(-300, { durationMs: 200, easing: "ease", onDone });
        vi.advanceTimersByTime(299);
        expect(onDone).not.toHaveBeenCalled();
        vi.advanceTimersByTime(1);
        expect(onDone).toHaveBeenCalledTimes(1);
        expect(f.settling).toBe(false);
    });

    it("a zero-length settle finishes at once", () => {
        const onDone = vi.fn();
        const f = frame(0);
        f.settle(-300, { durationMs: 0, easing: "ease", onDone });
        expect(onDone).toHaveBeenCalledTimes(1);
        expect(els.drawer.style.transform).toBe("translateX(-300px)");
    });

    it("ignores a repeat settle to the same target while it runs", () => {
        const onDone = vi.fn();
        const f = frame(0);
        f.settle(-300, { durationMs: 200, easing: "ease", onDone });
        const before = els.drawer.style.transition;
        f.settle(-300, { durationMs: 200, easing: "ease", onDone: () => {} });
        expect(els.drawer.style.transition).toBe(before);
        vi.advanceTimersByTime(300);
        expect(onDone).toHaveBeenCalledTimes(1);
    });

    it("beginDrag cancels a running settle and its callback", () => {
        const onDone = vi.fn();
        const f = frame(0);
        f.settle(-300, { durationMs: 200, easing: "ease", onDone });
        f.beginDrag();
        expect(f.settling).toBe(false);
        expect(els.drawer.style.transition).toBe("none");
        vi.advanceTimersByTime(1000);
        expect(onDone).not.toHaveBeenCalled();
    });

    it("destroy removes the transitionend listener and pending frame", () => {
        const onDone = vi.fn();
        const f = frame(0);
        f.move(-10);
        f.settle(-300, { durationMs: 200, easing: "ease", onDone });
        f.destroy();
        expect(queue.size).toBe(0);
        const ev = new Event("transitionend");
        Object.defineProperty(ev, "propertyName", { value: "transform" });
        els.drawer.dispatchEvent(ev);
        vi.advanceTimersByTime(1000);
        expect(onDone).not.toHaveBeenCalled();
    });
});

describe("blurEditableFocus", () => {
    afterEach(() => {
        document.body.innerHTML = "";
    });

    it("blurs a focused text input", () => {
        const input = document.createElement("input");
        document.body.append(input);
        input.focus();
        blurEditableFocus();
        expect(document.activeElement).not.toBe(input);
    });

    it("leaves a focused button alone", () => {
        const button = document.createElement("button");
        document.body.append(button);
        button.focus();
        blurEditableFocus();
        expect(document.activeElement).toBe(button);
    });
});

describe("settle and drag continue from the running position", () => {
    it("a reversal mid-settle leaves from the computed position, not the target", () => {
        vi.useFakeTimers();
        const els = makeDrawer();
        let computed = "matrix(1, 0, 0, 1, -150, 0)";
        const f = createDrawerFrame({
            drawer: els.drawer,
            width: () => 300,
            initial: 0,
            readTransform: () => computed,
        });
        f.settle(-300, { durationMs: 200, easing: "ease" });
        const seen: string[] = [];
        Object.defineProperty(els.drawer, "offsetHeight", {
            configurable: true,
            get() {
                seen.push(els.drawer.style.transform);
                return 0;
            },
        });
        f.settle(0, { durationMs: 200, easing: "ease" });
        expect(seen).toEqual(["translateX(-150px)"]);
        expect(els.drawer.style.transform).toBe("translateX(0px)");
        vi.useRealTimers();
        els.drawer.remove();
        els.backdrop.remove();
        els.shadow.remove();
    });

    it("beginDrag freezes a running settle and returns where it stopped", () => {
        vi.useFakeTimers();
        const els = makeDrawer();
        const onDone = vi.fn();
        const f = createDrawerFrame({
            drawer: els.drawer,
            width: () => 300,
            initial: 0,
            readTransform: () => "matrix(1, 0, 0, 1, -80, 0)",
        });
        f.settle(-300, { durationMs: 200, easing: "ease", onDone });
        expect(f.beginDrag()).toBe(-80);
        expect(els.drawer.style.transform).toBe("translateX(-80px)");
        expect(els.drawer.style.transition).toBe("none");
        expect(f.settling).toBe(false);
        vi.advanceTimersByTime(1000);
        expect(onDone).not.toHaveBeenCalled();
        vi.useRealTimers();
        els.drawer.remove();
        els.backdrop.remove();
        els.shadow.remove();
    });

    it("beginDrag at rest returns the rest translate", () => {
        const els = makeDrawer();
        const f = createDrawerFrame({
            drawer: els.drawer,
            width: () => 300,
            initial: -300,
        });
        expect(f.beginDrag()).toBe(-300);
        els.drawer.remove();
        els.backdrop.remove();
        els.shadow.remove();
    });
});

describe("translateXFromComputed", () => {
    it("reads the x offset from a 2d matrix", () => {
        expect(translateXFromComputed("matrix(1, 0, 0, 1, -120, 0)")).toBe(
            -120,
        );
    });

    it("reads the x offset from a matrix3d", () => {
        const values = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 42, 0, 0, 1];
        expect(translateXFromComputed(`matrix3d(${values.join(", ")})`)).toBe(
            42,
        );
    });

    it("returns null when there is no transform to read", () => {
        expect(translateXFromComputed("none")).toBeNull();
        expect(translateXFromComputed("")).toBeNull();
    });
});

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { holdBottomEdge } from "./holdBottomEdge";

const CONTENT_HEIGHT = 2000;

let scroller: HTMLElement;
let size: { width: number; height: number };
let position: number;
let resized: () => void;
let paused: boolean;
let action: ReturnType<typeof holdBottomEdge>;

/** What the browser does: keep the top edge, as far as the content allows. */
function resizeTo(height: number, width = size.width) {
    size = { width, height };
    const before = position;
    scroller.scrollTop = position;
    if (position !== before) scroller.dispatchEvent(new Event("scroll"));
    resized();
}

function scrollTo(top: number) {
    scroller.scrollTop = top;
    scroller.dispatchEvent(new Event("scroll"));
}

beforeEach(() => {
    size = { width: 400, height: 500 };
    position = 0;
    paused = false;
    vi.stubGlobal(
        "ResizeObserver",
        class {
            constructor(callback: () => void) {
                resized = callback;
            }
            observe() {}
            disconnect() {
                resized = () => {};
            }
        },
    );
    scroller = document.createElement("div");
    Object.defineProperties(scroller, {
        clientHeight: { get: () => size.height },
        clientWidth: { get: () => size.width },
        scrollHeight: { get: () => CONTENT_HEIGHT },
        scrollTop: {
            get: () => position,
            set: (top: number) => {
                const end = CONTENT_HEIGHT - size.height;
                position = Math.max(0, Math.min(top, end));
            },
        },
    });
    action = holdBottomEdge(scroller, () => paused);
});

afterEach(() => vi.unstubAllGlobals());

describe("holdBottomEdge", () => {
    it.each([
        ["scrolled up", 700],
        ["a little above the end", 1470],
        ["at the end", 1500],
    ])("holds it while the message box grows and shrinks, %s", (_, top) => {
        scrollTo(top);
        resizeTo(474);
        expect(position).toBe(top + 26);
        resizeTo(400);
        expect(position).toBe(top + 100);
        resizeTo(500);
        expect(position).toBe(top);
    });

    it("leaves the view to a jump", () => {
        scrollTo(700);
        paused = true;
        resizeTo(400);
        expect(position).toBe(700);
        paused = false;
        resizeTo(380);
        expect(position).toBe(720);
    });

    it("does nothing when hidden, shown again or made wider", () => {
        scrollTo(700);
        resizeTo(0);
        resizeTo(400);
        resizeTo(300, 800);
        expect(position).toBe(700);
    });

    it("stops with its element", () => {
        scrollTo(700);
        action?.destroy();
        resizeTo(400);
        expect(position).toBe(700);
    });
});

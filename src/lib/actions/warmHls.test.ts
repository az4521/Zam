import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const hls = vi.hoisted(() => ({
    native: false,
    primePlaylist: vi.fn(),
    warmPlayer: vi.fn(),
    dropWarmPlayer: vi.fn(),
}));

vi.mock("$lib/utils/hlsPlayer", () => ({
    prefersNativeHls: () => hls.native,
    primePlaylist: hls.primePlaylist,
    warmPlayer: hls.warmPlayer,
    dropWarmPlayer: hls.dropWarmPlayer,
}));

import { warmHls } from "./warmHls";

const A = "https://video.example/a.m3u8";
const B = "https://video.example/b.m3u8";

/** Reports the watched element as near its scroller. */
let comeNear: () => void = () => {};

class FakeObserver {
    constructor(private cb: IntersectionObserverCallback) {}
    observe(target: Element) {
        comeNear = () =>
            this.cb(
                [{ isIntersecting: true, target } as IntersectionObserverEntry],
                this as unknown as IntersectionObserver,
            );
    }
    unobserve() {}
    disconnect() {
        comeNear = () => {};
    }
}

let node: HTMLButtonElement;
let action: ReturnType<typeof warmHls> | null = null;

function mount(url: string | null) {
    action = warmHls(node, url);
    // The action starts to watch the card in the next frame.
    vi.advanceTimersByTime(20);
}

function pointer(type: string, pointerType: string) {
    node.dispatchEvent(new PointerEvent(type, { pointerType }));
}

function setMetered(saveData: boolean) {
    Object.defineProperty(navigator, "connection", {
        value: { saveData },
        configurable: true,
    });
}

beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("IntersectionObserver", FakeObserver);
    node = document.body.appendChild(document.createElement("button"));
});

afterEach(() => {
    action?.destroy();
    action = null;
    node.remove();
    hls.native = false;
    Reflect.deleteProperty(navigator, "connection");
    vi.clearAllMocks();
    vi.unstubAllGlobals();
    vi.useRealTimers();
});

describe("warmHls", () => {
    it("fetches the playlist 300 ms after the card came near", () => {
        mount(A);
        vi.advanceTimersByTime(1000);
        expect(hls.primePlaylist).not.toHaveBeenCalled();
        comeNear();
        vi.advanceTimersByTime(299);
        expect(hls.primePlaylist).not.toHaveBeenCalled();
        vi.advanceTimersByTime(1);
        expect(hls.primePlaylist).toHaveBeenCalledExactlyOnceWith(A);
        expect(hls.warmPlayer).not.toHaveBeenCalled();
    });

    it("fetches nothing for a card that is gone again at once", () => {
        mount(A);
        comeNear();
        vi.advanceTimersByTime(100);
        action!.destroy();
        vi.advanceTimersByTime(1000);
        expect(hls.primePlaylist).not.toHaveBeenCalled();
    });

    it("warms the player for a mouse or pen that rests on the card", () => {
        mount(A);
        pointer("pointerenter", "mouse");
        vi.advanceTimersByTime(200);
        expect(hls.warmPlayer).toHaveBeenCalledExactlyOnceWith(A);
        pointer("pointerenter", "pen");
        vi.advanceTimersByTime(200);
        expect(hls.warmPlayer).toHaveBeenCalledTimes(2);
    });

    it("ignores a card that scrolls past below the mouse", () => {
        mount(A);
        pointer("pointerenter", "mouse");
        vi.advanceTimersByTime(50);
        pointer("pointerleave", "mouse");
        vi.advanceTimersByTime(1000);
        expect(hls.warmPlayer).not.toHaveBeenCalled();
    });

    it("warms at once on a press and on keyboard focus", () => {
        mount(A);
        pointer("pointerdown", "mouse");
        expect(hls.warmPlayer).toHaveBeenCalledTimes(1);
        node.dispatchEvent(new FocusEvent("focus"));
        expect(hls.warmPlayer).toHaveBeenCalledTimes(2);
    });

    it("warms a touch only once it presses, and drops it when it scrolls", () => {
        mount(A);
        pointer("pointerenter", "touch");
        vi.advanceTimersByTime(1000);
        expect(hls.warmPlayer).not.toHaveBeenCalled();
        pointer("pointerdown", "touch");
        expect(hls.warmPlayer).toHaveBeenCalledExactlyOnceWith(A);
        expect(hls.dropWarmPlayer).not.toHaveBeenCalled();
        pointer("pointercancel", "touch");
        expect(hls.dropWarmPlayer).toHaveBeenCalledExactlyOnceWith(A);
    });

    it("loads nothing on a metered connection", () => {
        setMetered(true);
        mount(A);
        comeNear();
        pointer("pointerenter", "mouse");
        node.dispatchEvent(new FocusEvent("focus"));
        pointer("pointerdown", "touch");
        vi.advanceTimersByTime(1000);
        expect(hls.primePlaylist).not.toHaveBeenCalled();
        expect(hls.warmPlayer).not.toHaveBeenCalled();
    });

    it("keeps the warm player when the press replaces the button", () => {
        mount(A);
        pointer("pointerdown", "mouse");
        action!.destroy();
        vi.advanceTimersByTime(1000);
        expect(hls.dropWarmPlayer).not.toHaveBeenCalled();
    });

    it("does nothing where the browser plays HLS itself, or without HLS", () => {
        for (const url of [A, null]) {
            hls.native = url !== null;
            mount(url);
            comeNear();
            pointer("pointerenter", "mouse");
            pointer("pointerdown", "touch");
            pointer("pointercancel", "touch");
            vi.advanceTimersByTime(1000);
            action!.destroy();
        }
        expect(hls.primePlaylist).not.toHaveBeenCalled();
        expect(hls.warmPlayer).not.toHaveBeenCalled();
        expect(hls.dropWarmPlayer).not.toHaveBeenCalled();
    });

    it("starts over for a new address", () => {
        mount(A);
        comeNear();
        vi.advanceTimersByTime(200);
        action!.update(B);
        vi.advanceTimersByTime(1000);
        expect(hls.primePlaylist).not.toHaveBeenCalled();
        comeNear();
        vi.advanceTimersByTime(300);
        expect(hls.primePlaylist).toHaveBeenCalledExactlyOnceWith(B);
        pointer("pointerdown", "touch");
        expect(hls.warmPlayer).toHaveBeenCalledExactlyOnceWith(B);
    });
});

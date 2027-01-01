import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const {
    sendStickerAttachmentMock,
    removeStickerAttachmentMock,
    bumpReactionTickMock,
    showErrorToastMock,
} = vi.hoisted(() => ({
    sendStickerAttachmentMock: vi.fn(),
    removeStickerAttachmentMock: vi.fn(),
    bumpReactionTickMock: vi.fn(),
    showErrorToastMock: vi.fn(),
}));

vi.mock("$lib/matrix/client", () => ({
    sendStickerAttachment: sendStickerAttachmentMock,
    removeStickerAttachment: removeStickerAttachmentMock,
}));

vi.mock("$lib/stores/messages.svelte", () => ({
    bumpReactionTick: bumpReactionTickMock,
}));

vi.mock("$lib/stores/toasts.svelte", () => ({
    showErrorToast: showErrorToastMock,
}));

import { longPress } from "$lib/actions/longPress";
import {
    cancelStickerDrag,
    isStickerHiddenForMove,
    startStickerDrag,
    stickerDragState,
} from "./stickerDrag.svelte";

function makeRect(
    left: number,
    top: number,
    width: number,
    height: number,
): DOMRect {
    return {
        left,
        top,
        width,
        height,
        right: left + width,
        bottom: top + height,
        x: left,
        y: top,
        toJSON: () => ({}),
    } as DOMRect;
}

function makePointerEvent(
    type: string,
    opts: {
        pointerId?: number;
        pointerType?: string;
        button?: number;
        clientX?: number;
        clientY?: number;
    } = {},
): PointerEvent {
    const ev = new MouseEvent(type, {
        bubbles: true,
        cancelable: true,
        button: opts.button ?? 0,
        clientX: opts.clientX ?? 0,
        clientY: opts.clientY ?? 0,
    });
    Object.assign(ev, {
        pointerId: opts.pointerId ?? 1,
        pointerType: opts.pointerType ?? "mouse",
    });
    return ev as unknown as PointerEvent;
}

function flushPromises(): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, 0));
}

describe("stickerDrag move / pick mode", () => {
    const sticker = {
        shortcode: "cat",
        mxcUrl: "mxc://example.org/cat",
        url: "https://example.org/cat",
        body: "cat",
    };

    let surfaceEl: HTMLDivElement;

    beforeEach(() => {
        vi.clearAllMocks();
        cancelStickerDrag();
        stickerDragState.justLandedIds = [];
        stickerDragState.pendingMoves = [];

        document.body.innerHTML = "";
        const row = document.createElement("div");
        row.dataset.eventId = "$msg1";
        row.getBoundingClientRect = () => makeRect(80, 190, 400, 60);

        surfaceEl = document.createElement("div");
        surfaceEl.dataset.stickerSurface = "$msg1";
        surfaceEl.dataset.stickerEligible = "true";
        surfaceEl.dataset.stickerRoomId = "!room:example.org";
        surfaceEl.dataset.stickerAlign = "start";
        surfaceEl.getBoundingClientRect = () => makeRect(90, 195, 220, 50);

        const bubble = document.createElement("div");
        bubble.className = "other-bubble";
        bubble.getBoundingClientRect = () => makeRect(100, 200, 180, 40);

        surfaceEl.appendChild(bubble);
        row.appendChild(surfaceEl);
        document.body.appendChild(row);

        document.elementsFromPoint = vi.fn(() => []);
        globalThis.requestAnimationFrame = vi.fn(() => 1);
        globalThis.cancelAnimationFrame = vi.fn();
    });

    afterEach(() => {
        cancelStickerDrag();
        document.body.innerHTML = "";
    });

    it("hides replacing sticker, preserves rotation/scale, commits in pick mode, swallows click, and redacts old sticker", async () => {
        sendStickerAttachmentMock.mockResolvedValue("$new-stk");
        removeStickerAttachmentMock.mockResolvedValue(undefined);
        document.elementsFromPoint = vi.fn(() => [surfaceEl]);

        startStickerDrag({
            roomId: "!room:example.org",
            sticker,
            pointerId: -1,
            pointerType: "mouse",
            clientX: 120,
            clientY: 210,
            mode: "pick",
            initialRotation: -20,
            initialScale: 2.5,
            replacingEventId: "$old-stk",
        });

        expect(stickerDragState.active?.mode).toBe("pick");
        expect(stickerDragState.active?.rotation).toBe(-20);
        expect(stickerDragState.active?.scale).toBe(2.5);
        expect(isStickerHiddenForMove("$old-stk")).toBe(true);

        // Follows cursor movement before pointerdown even with a different pointerId
        window.dispatchEvent(
            makePointerEvent("pointermove", {
                pointerId: 7,
                clientX: 150,
                clientY: 220,
            }),
        );
        expect(stickerDragState.active?.clientX).toBe(150);
        expect(stickerDragState.active?.clientY).toBe(220);

        // Clicking an eligible target places the sticker
        window.dispatchEvent(
            makePointerEvent("pointerdown", {
                pointerId: 7,
                button: 0,
                clientX: 150,
                clientY: 220,
            }),
        );
        window.dispatchEvent(
            makePointerEvent("pointerup", {
                pointerId: 7,
                button: 0,
                clientX: 150,
                clientY: 220,
            }),
        );

        const underlyingClick = new MouseEvent("click", {
            bubbles: true,
            cancelable: true,
        });
        const childListener = vi.fn();
        surfaceEl.addEventListener("click", childListener);
        surfaceEl.dispatchEvent(underlyingClick);
        expect(underlyingClick.defaultPrevented).toBe(true);
        expect(childListener).not.toHaveBeenCalled();

        expect(stickerDragState.active).toBeNull();
        expect(isStickerHiddenForMove("$old-stk")).toBe(true);
        expect(sendStickerAttachmentMock).toHaveBeenCalledWith(
            "!room:example.org",
            "$msg1",
            sticker,
            expect.objectContaining({
                rotation: -20,
                scale: 2.5,
            }),
        );

        await flushPromises();
        expect(removeStickerAttachmentMock).toHaveBeenCalledWith(
            "!room:example.org",
            "$old-stk",
        );
    });

    it("restores hidden sticker without sending when cancelled via Escape, right-click, or off-surface drop", () => {
        // 1. Escape
        startStickerDrag({
            roomId: "!room:example.org",
            sticker,
            pointerId: -1,
            pointerType: "mouse",
            clientX: 120,
            clientY: 210,
            mode: "pick",
            replacingEventId: "$old-esc",
        });
        expect(isStickerHiddenForMove("$old-esc")).toBe(true);
        const esc = new KeyboardEvent("keydown", {
            key: "Escape",
            bubbles: true,
            cancelable: true,
        });
        window.dispatchEvent(esc);
        expect(esc.defaultPrevented).toBe(true);
        expect(stickerDragState.active).toBeNull();
        expect(isStickerHiddenForMove("$old-esc")).toBe(false);

        // 2. Right-click contextmenu in pick mode
        startStickerDrag({
            roomId: "!room:example.org",
            sticker,
            pointerId: -1,
            pointerType: "mouse",
            clientX: 120,
            clientY: 210,
            mode: "pick",
            replacingEventId: "$old-ctx",
        });
        const ctx = new MouseEvent("contextmenu", {
            bubbles: true,
            cancelable: true,
        });
        window.dispatchEvent(ctx);
        expect(ctx.defaultPrevented).toBe(true);
        expect(stickerDragState.active).toBeNull();
        expect(isStickerHiddenForMove("$old-ctx")).toBe(false);

        // 3. Off-surface click in pick mode
        document.elementsFromPoint = vi.fn(() => []);
        startStickerDrag({
            roomId: "!room:example.org",
            sticker,
            pointerId: -1,
            pointerType: "mouse",
            clientX: 10,
            clientY: 10,
            mode: "pick",
            replacingEventId: "$old-off",
        });
        window.dispatchEvent(
            makePointerEvent("pointerdown", {
                pointerId: 3,
                button: 0,
                clientX: 10,
                clientY: 10,
            }),
        );
        window.dispatchEvent(
            makePointerEvent("pointerup", {
                pointerId: 3,
                button: 0,
                clientX: 10,
                clientY: 10,
            }),
        );
        expect(stickerDragState.active).toBeNull();
        expect(isStickerHiddenForMove("$old-off")).toBe(false);
        expect(sendStickerAttachmentMock).not.toHaveBeenCalled();
        expect(removeStickerAttachmentMock).not.toHaveBeenCalled();
    });

    it("rolls back pending move and shows an error toast if sending the moved sticker fails", async () => {
        sendStickerAttachmentMock.mockRejectedValue(new Error("network down"));
        document.elementsFromPoint = vi.fn(() => [surfaceEl]);

        startStickerDrag({
            roomId: "!room:example.org",
            sticker,
            pointerId: -1,
            pointerType: "mouse",
            clientX: 140,
            clientY: 215,
            mode: "pick",
            replacingEventId: "$old-fail",
        });

        window.dispatchEvent(
            makePointerEvent("pointerdown", {
                pointerId: 4,
                button: 0,
                clientX: 140,
                clientY: 215,
            }),
        );
        window.dispatchEvent(
            makePointerEvent("pointerup", {
                pointerId: 4,
                button: 0,
                clientX: 140,
                clientY: 215,
            }),
        );

        expect(isStickerHiddenForMove("$old-fail")).toBe(true);
        await flushPromises();

        expect(removeStickerAttachmentMock).not.toHaveBeenCalled();
        expect(isStickerHiddenForMove("$old-fail")).toBe(false);
        expect(showErrorToastMock).toHaveBeenCalled();
    });

    function touchEvent(type: string, id: number, down: number[]): TouchEvent {
        const touch = (identifier: number) => ({
            identifier,
            clientX: 150,
            clientY: 220,
        });
        const ev = new Event(type, { bubbles: true, cancelable: true });
        Object.assign(ev, {
            touches: down.map(touch),
            changedTouches: [touch(id)],
        });
        return ev as TouchEvent;
    }

    function startTouchDrag(mode: "drag" | "pick"): void {
        startStickerDrag({
            roomId: "!room:example.org",
            sticker,
            pointerId: mode === "pick" ? -1 : 1,
            pointerType: "touch",
            clientX: 150,
            clientY: 220,
            mode,
        });
    }

    it.each(["drag", "pick"] as const)(
        "keeps a finger held on a message from long-pressing it (%s mode)",
        (mode) => {
            vi.useFakeTimers();
            const onTrigger = vi.fn();
            const action = longPress(surfaceEl, { onTrigger });
            try {
                startTouchDrag(mode);
                surfaceEl.dispatchEvent(touchEvent("touchstart", 5, [5]));
                vi.advanceTimersByTime(1000);
                expect(onTrigger).not.toHaveBeenCalled();

                // The drag ends on pointerup, before this touch's touchend.
                cancelStickerDrag();
                const onEnd = vi.fn();
                surfaceEl.addEventListener("touchend", onEnd);
                const end = touchEvent("touchend", 5, []);
                surfaceEl.dispatchEvent(end);
                expect(end.defaultPrevented).toBe(true);
                expect(onEnd).not.toHaveBeenCalled();

                // The next touch is an ordinary one again.
                surfaceEl.dispatchEvent(touchEvent("touchstart", 5, [5]));
                vi.advanceTimersByTime(1000);
                expect(onTrigger).toHaveBeenCalledOnce();
            } finally {
                action.destroy();
                vi.useRealTimers();
            }
        },
    );

    it("does not swallow a later touch when an earlier one never ended", () => {
        startTouchDrag("pick");
        surfaceEl.dispatchEvent(touchEvent("touchstart", 0, [0]));
        cancelStickerDrag();

        surfaceEl.dispatchEvent(touchEvent("touchstart", 0, [0]));
        const end = touchEvent("touchend", 0, []);
        surfaceEl.dispatchEvent(end);
        expect(end.defaultPrevented).toBe(false);
    });

    it.each(["drag", "pick"] as const)(
        "suppresses the native touch long-press menu without cancelling (%s mode)",
        (mode) => {
            startTouchDrag(mode);
            const onMenu = vi.fn();
            surfaceEl.addEventListener("contextmenu", onMenu);
            const ctx = new MouseEvent("contextmenu", {
                bubbles: true,
                cancelable: true,
            });
            surfaceEl.dispatchEvent(ctx);
            expect(ctx.defaultPrevented).toBe(true);
            expect(onMenu).not.toHaveBeenCalled();
            expect(stickerDragState.active).not.toBeNull();
        },
    );
});

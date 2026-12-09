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
});

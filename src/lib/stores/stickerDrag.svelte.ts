import { t } from "$lib/i18n";
import {
    removeStickerAttachment,
    sendStickerAttachment,
    type CustomSticker,
    type StickerPlacement,
} from "$lib/matrix/client";
import { bumpReactionTick } from "$lib/stores/messages.svelte";
import { showErrorToast } from "$lib/stores/toasts.svelte";
import { matrixErrorMessage } from "$lib/utils/knock";
import { getMessageAnchorRect } from "$lib/utils/stickerAnchor";
import { createPinchTracker } from "$lib/utils/stickerGesture";
import {
    MAX_OVERHANG_Y,
    MAX_STICKER_ROTATION,
    MAX_STICKER_SCALE,
    MIN_STICKER_SCALE,
    computeStickerPlacement,
    resolveStickerLayout,
    stickerDisplaySize,
} from "$lib/utils/stickerAttachment";

export interface StickerDragSession {
    roomId: string;
    sticker: CustomSticker;
    mode: "drag" | "pick";
    replacingEventId: string | null;
    pointerId: number;
    pointerType: string;
    clientX: number;
    clientY: number;
    rotation: number;
    scale: number;
    hoveredEventId: string | null;
    previewPlacement: StickerPlacement | null;
    previewViewportX: number;
    previewViewportY: number;
    previewSize: number;
}

export const stickerDragState = $state({
    active: null as StickerDragSession | null,
    justLandedIds: [] as string[],
    pendingMoves: [] as string[],
});

export function isStickerHiddenForMove(eventId: string): boolean {
    if (!eventId) return false;
    return (
        stickerDragState.active?.replacingEventId === eventId ||
        stickerDragState.pendingMoves.includes(eventId)
    );
}

const pendingMoveTimers = new Map<string, ReturnType<typeof setTimeout>>();

function addPendingMove(eventId: string): void {
    if (!eventId) return;
    const prevTimer = pendingMoveTimers.get(eventId);
    if (prevTimer) {
        clearTimeout(prevTimer);
        pendingMoveTimers.delete(eventId);
    }
    if (!stickerDragState.pendingMoves.includes(eventId)) {
        stickerDragState.pendingMoves = [
            ...stickerDragState.pendingMoves,
            eventId,
        ];
    }
}

function removePendingMove(eventId: string): void {
    const prevTimer = pendingMoveTimers.get(eventId);
    if (prevTimer) {
        clearTimeout(prevTimer);
        pendingMoveTimers.delete(eventId);
    }
    if (stickerDragState.pendingMoves.includes(eventId)) {
        stickerDragState.pendingMoves = stickerDragState.pendingMoves.filter(
            (id) => id !== eventId,
        );
    }
}

function scheduleRemovePendingMove(eventId: string): void {
    const prevTimer = pendingMoveTimers.get(eventId);
    if (prevTimer) clearTimeout(prevTimer);
    pendingMoveTimers.set(
        eventId,
        setTimeout(() => removePendingMove(eventId), 5000),
    );
}

export function isRecentlyLandedSticker(eventId: string): boolean {
    return stickerDragState.justLandedIds.includes(eventId);
}

function markJustLanded(eventId: string): void {
    if (!eventId) return;
    if (!stickerDragState.justLandedIds.includes(eventId)) {
        stickerDragState.justLandedIds = [
            ...stickerDragState.justLandedIds,
            eventId,
        ];
    }
    setTimeout(() => {
        stickerDragState.justLandedIds = stickerDragState.justLandedIds.filter(
            (id) => id !== eventId,
        );
    }, 650);
}

let cleanupListeners: (() => void) | null = null;
let autoScrollRaf = 0;

function stopAutoScroll(): void {
    if (autoScrollRaf) {
        cancelAnimationFrame(autoScrollRaf);
        autoScrollRaf = 0;
    }
}

function findScrollContainer(x: number, y: number): HTMLElement | null {
    const stack = document.elementsFromPoint(x, y);
    for (const el of stack) {
        if (!(el instanceof Element)) continue;
        const timeline = el.closest<HTMLElement>(
            '[data-zam-region="timeline"], [data-thread-scroll="true"]',
        );
        if (timeline) return timeline;
    }
    return null;
}

function findEligibleSurface(
    x: number,
    y: number,
    roomId: string,
): HTMLElement | null {
    const stack = document.elementsFromPoint(x, y);
    for (const el of stack) {
        if (!(el instanceof Element)) continue;
        const direct = el.closest<HTMLElement>(
            '[data-sticker-surface][data-sticker-eligible="true"]',
        );
        if (direct && direct.dataset.stickerRoomId === roomId) return direct;

        const row = el.closest<HTMLElement>("[data-event-id]");
        if (row) {
            const inside = row.querySelector<HTMLElement>(
                '[data-sticker-surface][data-sticker-eligible="true"]',
            );
            if (inside && inside.dataset.stickerRoomId === roomId)
                return inside;
        }
    }
    return null;
}

function updateHoveredTarget(): void {
    const active = stickerDragState.active;
    if (!active) return;

    const surfaceEl = findEligibleSurface(
        active.clientX,
        active.clientY,
        active.roomId,
    );
    if (!surfaceEl) {
        active.hoveredEventId = null;
        active.previewPlacement = null;
        active.previewViewportX = active.clientX;
        active.previewViewportY = active.clientY;
        active.previewSize = stickerDisplaySize(
            active.scale,
            window.innerWidth,
        );
        return;
    }

    const eventId = surfaceEl.dataset.stickerSurface;
    if (!eventId) return;

    const surfaceRect = surfaceEl.getBoundingClientRect();
    const rowEl =
        surfaceEl.closest<HTMLElement>("[data-event-id]") ?? surfaceEl;
    const rowRect = rowEl.getBoundingClientRect();
    const anchorViewport = getMessageAnchorRect(surfaceEl);
    const align = surfaceEl.dataset.stickerAlign === "end" ? "end" : "start";
    const isRtl = getComputedStyle(surfaceEl).direction === "rtl";

    const placement = computeStickerPlacement({
        pointerX: active.clientX,
        pointerY: active.clientY,
        anchorRect: anchorViewport,
        align,
        scale: active.scale,
        rotation: active.rotation,
        isRtl,
    });

    const anchorLocal = {
        left: anchorViewport.left - surfaceRect.left,
        top: anchorViewport.top - surfaceRect.top,
        width: anchorViewport.width,
        height: anchorViewport.height,
    };
    const containerLocal = {
        minX: rowRect.left - surfaceRect.left + 4,
        maxX: rowRect.right - surfaceRect.left - 4,
        minY: -MAX_OVERHANG_Y,
        maxY: surfaceRect.height + MAX_OVERHANG_Y,
        width: rowRect.width,
    };
    const resolved = resolveStickerLayout(placement, {
        anchor: anchorLocal,
        container: containerLocal,
        viewerAlign: align,
        isRtl,
    });

    active.hoveredEventId = eventId;
    active.previewPlacement = placement;
    active.previewViewportX = surfaceRect.left + resolved.left;
    active.previewViewportY = surfaceRect.top + resolved.top;
    active.previewSize = resolved.size;
}

function tickAutoScroll(): void {
    autoScrollRaf = 0;
    const active = stickerDragState.active;
    if (!active) return;

    const container = findScrollContainer(active.clientX, active.clientY);
    if (container) {
        const rect = container.getBoundingClientRect();
        const edge = 48;
        let delta = 0;
        if (active.clientY < rect.top + edge) {
            const ratio = Math.max(
                0,
                (rect.top + edge - active.clientY) / edge,
            );
            delta = -Math.ceil(ratio * 8);
        } else if (active.clientY > rect.bottom - edge) {
            const ratio = Math.max(
                0,
                (active.clientY - (rect.bottom - edge)) / edge,
            );
            delta = Math.ceil(ratio * 8);
        }
        if (delta !== 0) {
            container.scrollTop += delta;
            updateHoveredTarget();
        }
    }
    autoScrollRaf = requestAnimationFrame(tickAutoScroll);
}

function clampRotation(deg: number): number {
    return Math.max(-MAX_STICKER_ROTATION, Math.min(MAX_STICKER_ROTATION, deg));
}

function clampScale(s: number): number {
    return (
        Math.round(
            Math.max(MIN_STICKER_SCALE, Math.min(MAX_STICKER_SCALE, s)) * 100,
        ) / 100
    );
}

function stepScale(current: number, direction: 1 | -1): number {
    const next =
        direction > 0
            ? Math.max(current + 0.1, current * 1.15)
            : Math.min(current - 0.1, current / 1.15);
    return clampScale(next);
}

export function cancelStickerDrag(): void {
    stopAutoScroll();
    cleanupListeners?.();
    cleanupListeners = null;
    stickerDragState.active = null;
}

function suppressNextWindowClick(): void {
    const cleanup = () => {
        clearTimeout(timer);
        window.removeEventListener("click", swallow, true);
    };
    const swallow = (ev: MouseEvent) => {
        ev.preventDefault();
        ev.stopPropagation();
        cleanup();
    };
    const timer = setTimeout(cleanup, 0);
    window.addEventListener("click", swallow, true);
}

/**
 * Keeps touches that begin during a sticker drag away from whatever lies under
 * the finger, so no long press, double tap or swipe starts there. A swallowed
 * touch stays swallowed until it lifts: `pointerup` ends the drag before
 * `touchend` arrives. Returns a function that ends the guard.
 */
function guardDragTouches(onLift: (e: TouchEvent) => void): () => void {
    const owned = new Set<number>();
    let dragging = true;

    const retireIfDone = () => {
        if (dragging || owned.size > 0) return;
        window.removeEventListener("touchstart", onStart, true);
        window.removeEventListener("touchend", onEnd, true);
        window.removeEventListener("touchcancel", onEnd, true);
    };
    const onStart = (e: TouchEvent) => {
        // Identifiers are reused, and a touch whose target left the DOM never
        // reports its end here, so forget any that are no longer down.
        const down = new Set(Array.from(e.touches, (t) => t.identifier));
        for (const t of Array.from(e.changedTouches)) down.delete(t.identifier);
        for (const id of [...owned]) if (!down.has(id)) owned.delete(id);
        if (!dragging) {
            retireIfDone();
            return;
        }
        if (
            (e.target as Element | null)?.closest?.(
                "[data-sticker-drag-cancel]",
            )
        ) {
            return;
        }
        for (const t of Array.from(e.changedTouches)) owned.add(t.identifier);
        e.stopPropagation();
    };
    const onEnd = (e: TouchEvent) => {
        if (dragging) onLift(e);
        let swallowed = false;
        for (const t of Array.from(e.changedTouches)) {
            if (owned.delete(t.identifier)) swallowed = true;
        }
        if (swallowed) {
            // Also stops the click a still press would produce.
            if (e.cancelable) e.preventDefault();
            e.stopPropagation();
        }
        retireIfDone();
    };

    window.addEventListener("touchstart", onStart, {
        capture: true,
        passive: true,
    });
    window.addEventListener("touchend", onEnd, {
        capture: true,
        passive: false,
    });
    window.addEventListener("touchcancel", onEnd, true);
    return () => {
        dragging = false;
        retireIfDone();
    };
}

function commitActiveDrop(): void {
    const active = stickerDragState.active;
    if (!active) return;
    const {
        roomId,
        sticker,
        hoveredEventId,
        previewPlacement,
        replacingEventId,
    } = active;
    cancelStickerDrag();

    if (!hoveredEventId || !previewPlacement) return;
    if (replacingEventId) addPendingMove(replacingEventId);

    void sendStickerAttachment(
        roomId,
        hoveredEventId,
        sticker,
        previewPlacement,
    )
        .then(async (eventId) => {
            markJustLanded(eventId);
            bumpReactionTick();
            if (replacingEventId) {
                try {
                    await removeStickerAttachment(roomId, replacingEventId);
                    scheduleRemovePendingMove(replacingEventId);
                } catch (err) {
                    removePendingMove(replacingEventId);
                    console.error(
                        "[StickerDrag] failed to redact moved sticker",
                        err,
                    );
                    showErrorToast(
                        matrixErrorMessage(
                            err,
                            t("stickerAttachment.couldNotRemove"),
                        ),
                    );
                }
                bumpReactionTick();
            }
        })
        .catch((err) => {
            if (replacingEventId) {
                removePendingMove(replacingEventId);
                bumpReactionTick();
            }
            console.error("[StickerDrag] failed to attach sticker", err);
            showErrorToast(
                matrixErrorMessage(
                    err,
                    t(
                        replacingEventId
                            ? "stickerAttachment.couldNotMove"
                            : "stickerAttachment.couldNotStick",
                    ),
                ),
            );
        });
    queueMicrotask(() => bumpReactionTick());
}

export function startStickerDrag(input: {
    roomId: string;
    sticker: CustomSticker;
    pointerId: number;
    pointerType: string;
    clientX: number;
    clientY: number;
    mode?: "drag" | "pick";
    initialRotation?: number;
    initialScale?: number;
    replacingEventId?: string | null;
    /** The element the starting touch landed on. Touch events keep going to
     *  it even after it leaves the DOM (the picker closes as the drag starts),
     *  and then they no longer bubble to window, so the scroll block must sit
     *  on the target itself or the browser pans and cancels the pointer. */
    touchTarget?: EventTarget | null;
}): void {
    cancelStickerDrag();

    const mode = input.mode ?? "drag";
    const initialRotation = clampRotation(input.initialRotation ?? 0);
    const initialScale = clampScale(input.initialScale ?? 1);
    const replacingEventId = input.replacingEventId ?? null;
    let pickPressed = false;
    const pinch = createPinchTracker();

    stickerDragState.active = {
        roomId: input.roomId,
        sticker: input.sticker,
        mode,
        replacingEventId,
        pointerId: input.pointerId,
        pointerType: input.pointerType,
        clientX: input.clientX,
        clientY: input.clientY,
        rotation: initialRotation,
        scale: initialScale,
        hoveredEventId: null,
        previewPlacement: null,
        previewViewportX: input.clientX,
        previewViewportY: input.clientY,
        previewSize: stickerDisplaySize(initialScale, window.innerWidth),
    };
    updateHoveredTarget();
    autoScrollRaf = requestAnimationFrame(tickAutoScroll);

    const onPointerMove = (e: PointerEvent) => {
        const active = stickerDragState.active;
        if (!active) return;
        if (active.mode === "drag" || pickPressed) {
            if (e.pointerId !== active.pointerId) return;
        }
        active.clientX = e.clientX;
        active.clientY = e.clientY;
        updateHoveredTarget();
    };

    const onPointerDown = (e: PointerEvent) => {
        const active = stickerDragState.active;
        if (!active || active.mode !== "pick") return;
        if (
            (e.target as Element | null)?.closest?.(
                "[data-sticker-drag-cancel]",
            )
        ) {
            return;
        }
        // A second finger while the first is already pressed is a gesture
        // (pinch/twist), not a new pick. Swallow it and keep the original
        // pointer; its move/up events are already ignored by pointerId.
        if (
            pickPressed &&
            e.pointerType === "touch" &&
            e.pointerId !== active.pointerId
        ) {
            e.preventDefault();
            e.stopPropagation();
            return;
        }
        if (e.pointerType === "mouse" && e.button !== 0) {
            e.preventDefault();
            e.stopPropagation();
            cancelStickerDrag();
            return;
        }
        e.preventDefault();
        e.stopPropagation();
        active.pointerId = e.pointerId;
        active.pointerType = e.pointerType;
        active.clientX = e.clientX;
        active.clientY = e.clientY;
        pickPressed = true;
        updateHoveredTarget();
    };

    const onContextMenu = (e: MouseEvent) => {
        const active = stickerDragState.active;
        if (!active) return;
        // Android raises this for a finger held still, which is part of
        // placing the sticker: no menu, and the drag goes on.
        if (active.pointerType === "touch") {
            e.preventDefault();
            e.stopPropagation();
            return;
        }
        if (active.mode !== "pick") return;
        e.preventDefault();
        cancelStickerDrag();
    };

    // A held finger would otherwise select the message text under it.
    const onSelectStart = (e: Event) => {
        if (stickerDragState.active?.pointerType === "touch")
            e.preventDefault();
    };

    const onTouchMove = (e: TouchEvent) => {
        const active = stickerDragState.active;
        if (!active) return;
        e.preventDefault();
        if (e.touches.length < 2) {
            pinch.reset();
            return;
        }
        const a = e.touches[0];
        const b = e.touches[1];
        // Absolute-from-baseline, so this running twice for one event (window
        // and touchTarget both receive it) is harmless.
        const next = pinch.update(
            { x: a.clientX, y: a.clientY },
            { x: b.clientX, y: b.clientY },
            active.scale,
            active.rotation,
        );
        if (!next) return;
        active.scale = clampScale(next.scale);
        active.rotation = clampRotation(next.rotation);
        updateHoveredTarget();
    };

    const onTouchEnd = (e: TouchEvent) => {
        if (e.touches.length < 2) pinch.reset();
    };

    const onWheel = (e: WheelEvent) => {
        const active = stickerDragState.active;
        if (!active) return;
        e.preventDefault();
        const dir = e.deltaY > 0 ? 1 : -1;
        if (e.shiftKey) {
            active.scale = stepScale(active.scale, e.deltaY > 0 ? -1 : 1);
        } else {
            active.rotation = clampRotation(active.rotation + dir * 10);
        }
        updateHoveredTarget();
    };

    const onKeyDown = (e: KeyboardEvent) => {
        const active = stickerDragState.active;
        if (!active) return;
        if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            cancelStickerDrag();
        } else if (e.key === "[") {
            e.preventDefault();
            active.rotation = clampRotation(active.rotation - 10);
            updateHoveredTarget();
        } else if (e.key === "]") {
            e.preventDefault();
            active.rotation = clampRotation(active.rotation + 10);
            updateHoveredTarget();
        } else if (e.key === "-" || e.key === "_") {
            e.preventDefault();
            active.scale = stepScale(active.scale, -1);
            updateHoveredTarget();
        } else if (e.key === "=" || e.key === "+") {
            e.preventDefault();
            active.scale = stepScale(active.scale, 1);
            updateHoveredTarget();
        }
    };

    const onPointerUp = (e: PointerEvent) => {
        const active = stickerDragState.active;
        if (!active) return;
        if (active.mode === "pick") {
            if (!pickPressed || e.pointerId !== active.pointerId) return;
            e.preventDefault();
            e.stopPropagation();
            suppressNextWindowClick();
        } else if (e.pointerId !== active.pointerId) {
            return;
        }
        active.clientX = e.clientX;
        active.clientY = e.clientY;
        updateHoveredTarget();
        commitActiveDrop();
    };

    const onPointerCancel = (e: PointerEvent) => {
        const active = stickerDragState.active;
        if (!active || e.pointerId !== active.pointerId) return;
        cancelStickerDrag();
    };

    const pickCapture = mode === "pick";
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp, pickCapture);
    window.addEventListener("pointercancel", onPointerCancel);
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    const releaseTouchGuard = guardDragTouches(onTouchEnd);
    window.addEventListener("contextmenu", onContextMenu, true);
    window.addEventListener("selectstart", onSelectStart, true);
    const touchTarget = input.touchTarget ?? null;
    touchTarget?.addEventListener("touchmove", onTouchMove as EventListener, {
        passive: false,
    });
    touchTarget?.addEventListener("touchend", onTouchEnd as EventListener);
    touchTarget?.addEventListener("touchcancel", onTouchEnd as EventListener);
    if (pickCapture) {
        window.addEventListener("pointerdown", onPointerDown, true);
    }

    cleanupListeners = () => {
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerup", onPointerUp, pickCapture);
        window.removeEventListener("pointercancel", onPointerCancel);
        window.removeEventListener("wheel", onWheel);
        window.removeEventListener("keydown", onKeyDown, true);
        window.removeEventListener("touchmove", onTouchMove);
        releaseTouchGuard();
        window.removeEventListener("contextmenu", onContextMenu, true);
        window.removeEventListener("selectstart", onSelectStart, true);
        touchTarget?.removeEventListener(
            "touchmove",
            onTouchMove as EventListener,
        );
        touchTarget?.removeEventListener(
            "touchend",
            onTouchEnd as EventListener,
        );
        touchTarget?.removeEventListener(
            "touchcancel",
            onTouchEnd as EventListener,
        );
        if (pickCapture) {
            window.removeEventListener("pointerdown", onPointerDown, true);
        }
    };
}

import { t } from "$lib/i18n";
import {
    sendStickerAttachment,
    type CustomSticker,
    type StickerPlacement,
} from "$lib/matrix/client";
import { bumpReactionTick } from "$lib/stores/messages.svelte";
import { showErrorToast } from "$lib/stores/toasts.svelte";
import { matrixErrorMessage } from "$lib/utils/knock";
import { getMessageAnchorRect } from "$lib/utils/stickerAnchor";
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
});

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

export function startStickerDrag(input: {
    roomId: string;
    sticker: CustomSticker;
    pointerId: number;
    pointerType: string;
    clientX: number;
    clientY: number;
}): void {
    cancelStickerDrag();

    stickerDragState.active = {
        roomId: input.roomId,
        sticker: input.sticker,
        pointerId: input.pointerId,
        pointerType: input.pointerType,
        clientX: input.clientX,
        clientY: input.clientY,
        rotation: 0,
        scale: 1,
        hoveredEventId: null,
        previewPlacement: null,
        previewViewportX: input.clientX,
        previewViewportY: input.clientY,
        previewSize: stickerDisplaySize(1, window.innerWidth),
    };
    updateHoveredTarget();
    autoScrollRaf = requestAnimationFrame(tickAutoScroll);

    const onPointerMove = (e: PointerEvent) => {
        const active = stickerDragState.active;
        if (!active || e.pointerId !== active.pointerId) return;
        active.clientX = e.clientX;
        active.clientY = e.clientY;
        updateHoveredTarget();
    };

    const onTouchMove = (e: TouchEvent) => {
        if (stickerDragState.active) {
            e.preventDefault();
        }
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
        if (!active || e.pointerId !== active.pointerId) return;
        active.clientX = e.clientX;
        active.clientY = e.clientY;
        updateHoveredTarget();

        const { roomId, sticker, hoveredEventId, previewPlacement } = active;
        cancelStickerDrag();

        if (!hoveredEventId || !previewPlacement) return;
        void sendStickerAttachment(
            roomId,
            hoveredEventId,
            sticker,
            previewPlacement,
        )
            .then((eventId) => {
                markJustLanded(eventId);
                bumpReactionTick();
            })
            .catch((err) => {
                console.error("[StickerDrag] failed to attach sticker", err);
                showErrorToast(
                    matrixErrorMessage(
                        err,
                        t("stickerAttachment.couldNotStick"),
                    ),
                );
            });
        queueMicrotask(() => bumpReactionTick());
    };

    const onPointerCancel = (e: PointerEvent) => {
        const active = stickerDragState.active;
        if (!active || e.pointerId !== active.pointerId) return;
        cancelStickerDrag();
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerCancel);
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("touchmove", onTouchMove, { passive: false });

    cleanupListeners = () => {
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerup", onPointerUp);
        window.removeEventListener("pointercancel", onPointerCancel);
        window.removeEventListener("wheel", onWheel);
        window.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("touchmove", onTouchMove);
    };
}

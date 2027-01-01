/**
 * Pure protocol, validation, mirroring, and responsive layout math for
 * drag-and-drop sticker attachments on messages.
 *
 * Events use type & relation `moe.crafty.matrix.sticker_attachment` so they
 * stay encrypted in E2EE rooms while `m.relates_to` stays in the clear on the
 * wire (same pattern as MSC4558 thread names in `threadName.ts`).
 */

import { parseMxc } from "./mxcUri";
import { normaliseAngleDelta } from "./stickerGesture";

export const STICKER_ATTACHMENT_EVENT_TYPE =
    "moe.crafty.matrix.sticker_attachment";
export const STICKER_ATTACHMENT_REL_TYPE =
    "moe.crafty.matrix.sticker_attachment";
export const STICKER_ATTACHMENT_PUSH_RULE_ID =
    "moe.crafty.rule.sticker_attachment";

export const BASE_STICKER_SIZE_PX = 64;
export const COMPACT_STICKER_SIZE_PX = 56;
export const COMPACT_CONTAINER_BREAKPOINT = 420;

export const MIN_STICKER_SCALE = 0.5;
export const MAX_STICKER_SCALE = 16;
export const MAX_OVERHANG_X = 160;
export const MAX_OVERHANG_Y = 24;
export const MAX_STICKERS_PER_MESSAGE = 20;
export const MAX_STICKER_BODY_LENGTH = 100;

export const PLACEMENT_WIRE_VERSION = 2;
export const PLACEMENT_COORD_SCALE = 10000;
export const PLACEMENT_SCALE_UNIT = 100;

export type StickerAlign = "start" | "end";

export interface StickerPlacement {
    x: number;
    y: number;
    ox: number;
    oy: number;
    scale: number;
    rotation: number;
    align: StickerAlign;
}

export interface StickerAttachment {
    eventId: string;
    sender: string;
    ts: number;
    url: string;
    body: string;
    info?: Record<string, unknown>;
    placement: StickerPlacement;
    isPending: boolean;
}

export interface StickerBox {
    left: number;
    top: number;
    width: number;
    height: number;
}

export interface StickerContainerBounds {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    width: number;
}

export interface ResolvedStickerLayout {
    left: number;
    top: number;
    size: number;
    rotation: number;
    mirrored: boolean;
}

function clamp(value: number, min: number, max: number): number {
    if (value < min) return min;
    if (value > max) return max;
    return value;
}

function roundTo(value: number, decimals: number): number {
    const factor = 10 ** decimals;
    const rounded = Math.round(value * factor) / factor;
    return Object.is(rounded, -0) ? 0 : rounded;
}

/** Whole degrees in (-180, 180], so turning past a half circle carries on. */
export function wrapStickerRotation(deg: number): number {
    return normaliseAngleDelta(Math.round(deg)) || 0;
}

function normalizePlacement(raw: StickerPlacement): StickerPlacement {
    return {
        x: roundTo(clamp(raw.x, 0, 1), 4),
        y: roundTo(clamp(raw.y, 0, 1), 4),
        ox: Math.round(clamp(raw.ox, -MAX_OVERHANG_X, MAX_OVERHANG_X)) || 0,
        oy: Math.round(clamp(raw.oy, -MAX_OVERHANG_Y, MAX_OVERHANG_Y)) || 0,
        scale: roundTo(
            clamp(raw.scale, MIN_STICKER_SCALE, MAX_STICKER_SCALE),
            2,
        ),
        rotation: wrapStickerRotation(raw.rotation),
        align: raw.align === "end" ? "end" : "start",
    };
}

function sanitiseStickerInfo(
    raw: Record<string, unknown> | undefined,
): Record<string, unknown> | undefined {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
    const out: Record<string, unknown> = {};
    if (typeof raw.mimetype === "string" && raw.mimetype) {
        out.mimetype = raw.mimetype;
    }
    for (const key of ["w", "h", "size"] as const) {
        const val = raw[key];
        if (typeof val === "number" && Number.isFinite(val) && val > 0) {
            out[key] = Math.round(val);
        }
    }
    return Object.keys(out).length > 0 ? out : undefined;
}

/**
 * Target event id from `wireContent["m.relates_to"]` when it carries the
 * sticker attachment relation, or null otherwise. Reads wire content so
 * still-encrypted events are still recognized by relation.
 */
export function stickerAttachmentTarget(wireContent: unknown): string | null {
    if (!wireContent || typeof wireContent !== "object") return null;
    const rel = (wireContent as Record<string, unknown>)["m.relates_to"] as
        Record<string, unknown> | undefined;
    if (!rel || rel.rel_type !== STICKER_ATTACHMENT_REL_TYPE) return null;
    return typeof rel.event_id === "string" && rel.event_id.length > 0
        ? rel.event_id
        : null;
}

/** Build the Matrix event content for attaching a sticker to `targetEventId`. */
export function buildStickerAttachmentContent(
    targetEventId: string,
    sticker: {
        mxcUrl: string;
        body?: string;
        shortcode?: string;
        info?: Record<string, unknown>;
    },
    placement: StickerPlacement,
): Record<string, unknown> {
    const rawBody = (sticker.body || sticker.shortcode || "sticker").trim();
    const body = (rawBody || "sticker").slice(0, MAX_STICKER_BODY_LENGTH);
    const normalized = normalizePlacement(placement);
    const content: Record<string, unknown> = {
        body,
        url: sticker.mxcUrl,
        placement: {
            v: PLACEMENT_WIRE_VERSION,
            x: Math.round(normalized.x * PLACEMENT_COORD_SCALE) || 0,
            y: Math.round(normalized.y * PLACEMENT_COORD_SCALE) || 0,
            ox: Math.round(normalized.ox) || 0,
            oy: Math.round(normalized.oy) || 0,
            scale: Math.round(normalized.scale * PLACEMENT_SCALE_UNIT) || 0,
            rotation: Math.round(normalized.rotation) || 0,
            align: normalized.align,
        },
        "m.mentions": {},
        "m.relates_to": {
            rel_type: STICKER_ATTACHMENT_REL_TYPE,
            event_id: targetEventId,
        },
    };
    const info = sanitiseStickerInfo(sticker.info);
    if (info) {
        content.info = info;
    }
    return content;
}

/**
 * Parse and validate an incoming or local-echo sticker attachment event.
 * Returns null if the event lacks a valid `mxc://` url or finite x/y placement.
 */
export function parseStickerAttachment(input: {
    eventId: string;
    sender: string;
    ts: number;
    content: unknown;
    wireContent?: unknown;
    isPending?: boolean;
}): StickerAttachment | null {
    if (!input.eventId || !input.content || typeof input.content !== "object") {
        return null;
    }
    const content = input.content as Record<string, unknown>;
    const targetId =
        stickerAttachmentTarget(content) ??
        stickerAttachmentTarget(input.wireContent);
    if (!targetId) return null;

    const url = content.url;
    if (typeof url !== "string" || !parseMxc(url)) return null;

    const rawPlacement = content.placement;
    if (!rawPlacement || typeof rawPlacement !== "object") return null;
    const p = rawPlacement as Record<string, unknown>;
    if (typeof p.x !== "number" || !Number.isFinite(p.x)) return null;
    if (typeof p.y !== "number" || !Number.isFinite(p.y)) return null;

    const ox = typeof p.ox === "number" && Number.isFinite(p.ox) ? p.ox : 0;
    const oy = typeof p.oy === "number" && Number.isFinite(p.oy) ? p.oy : 0;
    const isV2 = p.v === PLACEMENT_WIRE_VERSION;
    const x = isV2 ? p.x / PLACEMENT_COORD_SCALE : p.x;
    const y = isV2 ? p.y / PLACEMENT_COORD_SCALE : p.y;
    const rawScale =
        typeof p.scale === "number" && Number.isFinite(p.scale)
            ? p.scale
            : isV2
              ? PLACEMENT_SCALE_UNIT
              : 1;
    const scale = isV2 ? rawScale / PLACEMENT_SCALE_UNIT : rawScale;
    const rotation =
        typeof p.rotation === "number" && Number.isFinite(p.rotation)
            ? p.rotation
            : 0;
    const align: StickerAlign = p.align === "end" ? "end" : "start";

    const rawBody =
        typeof content.body === "string" ? content.body.trim() : "sticker";
    const body = (rawBody || "sticker").slice(0, MAX_STICKER_BODY_LENGTH);

    const info =
        content.info &&
        typeof content.info === "object" &&
        !Array.isArray(content.info)
            ? (content.info as Record<string, unknown>)
            : undefined;

    return {
        eventId: input.eventId,
        sender: input.sender,
        ts: Number.isFinite(input.ts) ? input.ts : 0,
        url,
        body,
        info,
        placement: normalizePlacement({
            x,
            y,
            ox,
            oy,
            scale,
            rotation,
            align,
        }),
        isPending: !!input.isPending,
    };
}

/**
 * Silent override push rule matching `m.relates_to.rel_type` so encrypted
 * sticker attachment events do not trigger `.m.rule.encrypted` notifications.
 */
export function buildStickerAttachmentPushRule() {
    return {
        ruleId: STICKER_ATTACHMENT_PUSH_RULE_ID,
        kind: "override" as const,
        body: {
            conditions: [
                {
                    kind: "event_property_is",
                    key: "content.m\\.relates_to.rel_type",
                    value: STICKER_ATTACHMENT_REL_TYPE,
                },
            ],
            actions: [],
        },
    };
}

/**
 * Convert viewport pointer coordinates and a target anchor box into normalized
 * `[0, 1]` coordinates with bounded pixel overhang `(ox, oy)`.
 */
export function computeStickerPlacement(input: {
    pointerX: number;
    pointerY: number;
    anchorRect: StickerBox;
    align: StickerAlign;
    scale?: number;
    rotation?: number;
    isRtl?: boolean;
}): StickerPlacement {
    const { pointerX, pointerY, anchorRect, align, isRtl = false } = input;
    let x = 0.5;
    let ox = 0;

    if (anchorRect.width > 0) {
        if (!isRtl) {
            const distFromStart = pointerX - anchorRect.left;
            const rx = distFromStart / anchorRect.width;
            if (rx < 0) {
                x = 0;
                ox = clamp(distFromStart, -MAX_OVERHANG_X, 0);
            } else if (rx > 1) {
                x = 1;
                ox = clamp(distFromStart - anchorRect.width, 0, MAX_OVERHANG_X);
            } else {
                x = rx;
                ox = 0;
            }
        } else {
            const startEdge = anchorRect.left + anchorRect.width;
            const distFromStart = startEdge - pointerX;
            const rx = distFromStart / anchorRect.width;
            if (rx < 0) {
                x = 0;
                ox = clamp(distFromStart, -MAX_OVERHANG_X, 0);
            } else if (rx > 1) {
                x = 1;
                ox = clamp(distFromStart - anchorRect.width, 0, MAX_OVERHANG_X);
            } else {
                x = rx;
                ox = 0;
            }
        }
    }

    let y = 0.5;
    let oy = 0;
    if (anchorRect.height > 0) {
        const dy = pointerY - anchorRect.top;
        const ry = dy / anchorRect.height;
        if (ry < 0) {
            y = 0;
            oy = clamp(dy, -MAX_OVERHANG_Y, 0);
        } else if (ry > 1) {
            y = 1;
            oy = clamp(dy - anchorRect.height, 0, MAX_OVERHANG_Y);
        } else {
            y = ry;
            oy = 0;
        }
    }

    return normalizePlacement({
        x,
        y,
        ox,
        oy,
        scale: input.scale ?? 1,
        rotation: input.rotation ?? 0,
        align,
    });
}

/** Pixel size of a sticker given its scale and the host container width. */
export function stickerDisplaySize(
    scale: number,
    containerWidth: number,
): number {
    const clampedScale = clamp(
        Number.isFinite(scale) ? scale : 1,
        MIN_STICKER_SCALE,
        MAX_STICKER_SCALE,
    );
    const base =
        containerWidth > 0 && containerWidth < COMPACT_CONTAINER_BREAKPOINT
            ? COMPACT_STICKER_SIZE_PX
            : BASE_STICKER_SIZE_PX;
    return Math.round(base * clampedScale);
}

/**
 * Resolve surface-local coordinates `(left, top)` and rendered `size` / `rotation`
 * for a sticker attachment, handling left/right layout mirroring (for free-side
 * overhang only) and clamping within the visible message row container.
 */
export function resolveStickerLayout(
    placement: StickerPlacement,
    opts: {
        anchor: StickerBox;
        container: StickerContainerBounds;
        viewerAlign: StickerAlign;
        isRtl?: boolean;
    },
): ResolvedStickerLayout {
    const { anchor, container, viewerAlign, isRtl = false } = opts;
    const mirrored =
        placement.align !== viewerAlign &&
        ((placement.align === "end" && placement.ox < 0) ||
            (placement.align === "start" && placement.ox > 0));

    const x = mirrored ? 1 - placement.x : placement.x;
    const ox = mirrored ? -placement.ox : placement.ox;
    const rotation = mirrored ? -placement.rotation : placement.rotation;

    const rawLeft = isRtl
        ? anchor.left + (1 - x) * anchor.width - ox
        : anchor.left + x * anchor.width + ox;
    const rawTop = anchor.top + placement.y * anchor.height + placement.oy;

    const size = stickerDisplaySize(placement.scale, container.width);
    const half = size / 2;
    const minLeft = container.minX + half;
    const maxLeft = container.maxX - half;
    const left =
        minLeft > maxLeft
            ? (container.minX + container.maxX) / 2
            : clamp(rawLeft, minLeft, maxLeft);

    const top =
        container.minY > container.maxY
            ? (container.minY + container.maxY) / 2
            : clamp(rawTop, container.minY, container.maxY);

    return {
        left,
        top,
        size,
        rotation,
        mirrored,
    };
}

/**
 * Deduplicate by `eventId`, sort chronologically (`ts` asc, `eventId` asc), and
 * keep at most the newest `MAX_STICKERS_PER_MESSAGE` attachments.
 */
export function orderAndCapStickers(
    items: StickerAttachment[],
): StickerAttachment[] {
    const byId = new Map<string, StickerAttachment>();
    for (const item of items) {
        if (!item.eventId) continue;
        byId.set(item.eventId, item);
    }
    const sorted = [...byId.values()].sort((a, b) => {
        if (a.ts !== b.ts) return a.ts - b.ts;
        return a.eventId.localeCompare(b.eventId);
    });
    if (sorted.length <= MAX_STICKERS_PER_MESSAGE) return sorted;
    return sorted.slice(sorted.length - MAX_STICKERS_PER_MESSAGE);
}

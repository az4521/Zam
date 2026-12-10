/**
 * Pure helpers behind `matrix.getEventImages`: find the custom images on a
 * message (inline emoticons, custom reaction keys, m.sticker bodies and
 * stickers attached to the message) without touching the DOM or the SDK.
 * `pluginHost.ts` feeds these with the SDK's data.
 */

import type { PluginEventImage } from "../plugins/types";
import { parseMxc } from "./mxcUri";
import type { StickerAttachment } from "./stickerAttachment";

export interface EmoticonRef {
    mxc: string;
    shortcode: string | null;
}

/** An mxc:// URI, or null for anything else (including malformed mxc). */
export function mxcOrNull(value: unknown): string | null {
    if (typeof value !== "string") return null;
    return parseMxc(value) ? value : null;
}

/** Strip the colons from a `:shortcode:` label; null when nothing is left. */
export function shortcodeFromLabel(label: string | null): string | null {
    if (label === null) return null;
    const trimmed = label.trim().replace(/^:+/, "").replace(/:+$/, "").trim();
    return trimmed === "" ? null : trimmed;
}

function plainObject(value: unknown): Record<string, unknown> | null {
    return value !== null && typeof value === "object" && !Array.isArray(value)
        ? (value as Record<string, unknown>)
        : null;
}

/**
 * Inline custom emoji in a formatted_body: every `<img>` whose src is an mxc
 * URI (with or without `data-mx-emoticon`). The shortcode comes from `title`
 * or `alt`. Deduplicated by mxc, keeping the first occurrence and filling its
 * shortcode from a later duplicate when it has none.
 */
export function emoticonsFromHtml(html: string): EmoticonRef[] {
    if (typeof html !== "string" || html === "") return [];
    if (typeof DOMParser === "undefined") return [];
    const doc = new DOMParser().parseFromString(html, "text/html");
    const byMxc = new Map<string, EmoticonRef>();
    for (const img of Array.from(doc.querySelectorAll("img"))) {
        const mxc = mxcOrNull(img.getAttribute("src"));
        if (!mxc) continue;
        const shortcode = shortcodeFromLabel(
            img.getAttribute("title") ?? img.getAttribute("alt"),
        );
        const existing = byMxc.get(mxc);
        if (!existing) {
            byMxc.set(mxc, { mxc, shortcode });
        } else if (existing.shortcode === null && shortcode !== null) {
            existing.shortcode = shortcode;
        }
    }
    return [...byMxc.values()];
}

/** Custom emoji images inside a message's formatted_body. */
export function emoticonEventImages(
    eventId: string,
    formattedBody: unknown,
): PluginEventImage[] {
    if (typeof formattedBody !== "string") return [];
    return emoticonsFromHtml(formattedBody).map((e) => ({
        kind: "emoticon",
        mxc: e.mxc,
        shortcode: e.shortcode,
        body: null,
        info: null,
        sourceEventId: eventId,
    }));
}

/**
 * The image an m.sticker event carries. Encrypted stickers (content.file
 * instead of content.url) report mxc null.
 */
export function stickerEventImage(
    eventId: string,
    type: string,
    content: Record<string, unknown>,
): PluginEventImage | null {
    if (type !== "m.sticker") return null;
    return {
        kind: "sticker",
        mxc: mxcOrNull(content.url),
        shortcode: null,
        body: typeof content.body === "string" ? content.body : null,
        info: plainObject(content.info),
        sourceEventId: eventId,
    };
}

export interface ReactionKeyRef {
    key: string;
    shortcode: string | null;
    /** The reaction event id to use as the source, when known. */
    myEventId: string | null;
}

/**
 * Custom (mxc) reaction keys, deduplicated by mxc. Unicode keys are skipped.
 */
export function reactionEventImages(
    groups: readonly ReactionKeyRef[],
): PluginEventImage[] {
    const seen = new Set<string>();
    const out: PluginEventImage[] = [];
    for (const g of groups) {
        const mxc = mxcOrNull(g.key);
        if (!mxc || seen.has(mxc)) continue;
        seen.add(mxc);
        out.push({
            kind: "reaction",
            mxc,
            shortcode: shortcodeFromLabel(g.shortcode),
            body: null,
            info: null,
            sourceEventId: g.myEventId,
        });
    }
    return out;
}

/** Stickers dropped onto a message; pending local echoes are skipped. */
export function attachedStickerImages(
    attachments: readonly StickerAttachment[],
): PluginEventImage[] {
    const out: PluginEventImage[] = [];
    for (const a of attachments) {
        if (a.isPending) continue;
        out.push({
            kind: "attachedSticker",
            mxc: mxcOrNull(a.url),
            shortcode: null,
            body: a.body || null,
            info: a.info ?? null,
            sourceEventId: a.eventId,
        });
    }
    return out;
}

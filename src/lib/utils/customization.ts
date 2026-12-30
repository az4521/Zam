// The wire format for the customization settings we sync to the homeserver
// as account data (see stores/customizationSync.svelte).
//
// Every field is optional and typed as a bare primitive rather than as the
// app's union types (Theme, GifTab, …). This content is remote data: it comes
// from whatever this account's other devices — possibly an older or newer
// build — last wrote, so it is untrusted at the type level. The settings store
// runs each field through its usual normalize* helper on the way in, which is
// where the unions and the defaults are enforced.

import { sanitizeThemeColors } from "./themePalette";
import { sanitizeCustomPreset, type CustomPreset } from "./themePreset";
import { isUnsafeKey } from "./unsafeKeys";

export interface ClientCustomization {
    theme?: string;
    timeClock?: string;
    dateStyle?: string;
    customDatePattern?: string;
    alwaysAbsolute?: boolean;
    gifDefaultTab?: string;
    keepSidebarOpen?: boolean;
    showMatrixIds?: boolean;
    rightAlignOwnBubbles?: boolean;
    bubbleAllMessages?: boolean;
    floatingComposer?: boolean;
    hideEmojiCodes?: boolean;
    highlightMentions?: boolean;
    showNameColours?: boolean;
    showJoinEvents?: boolean;
    hideReadOnlyJoins?: boolean;
    showLeaveEvents?: boolean;
    shareCallStatus?: boolean;
    themePresets?: Record<string, CustomPreset>;
    /** Deleted preset name -> deletion time (ms). See themePresetMerge. */
    themePresetTombstones?: Record<string, number>;
    activePreset?: string;
}

/** Every top-level key this build writes. On the write path these are
 *  replaced; any other key in the event belongs to a newer build and is kept. */
export const OWNED_CUSTOMIZATION_KEYS: readonly (keyof ClientCustomization)[] =
    [
        "theme",
        "timeClock",
        "dateStyle",
        "customDatePattern",
        "alwaysAbsolute",
        "gifDefaultTab",
        "keepSidebarOpen",
        "showMatrixIds",
        "rightAlignOwnBubbles",
        "bubbleAllMessages",
        "floatingComposer",
        "hideEmojiCodes",
        "highlightMentions",
        "showNameColours",
        "showJoinEvents",
        "hideReadOnlyJoins",
        "showLeaveEvents",
        "shareCallStatus",
        "themePresets",
        "themePresetTombstones",
        "activePreset",
    ];

/** Safety bound on what one event may carry. The merge caps presets at 200
 *  (oldest dropped first); this only stops an absurdly large event. */
const SANITIZE_PRESET_CEILING = 1000;

function str(v: unknown): string | undefined {
    return typeof v === "string" ? v : undefined;
}

function bool(v: unknown): boolean | undefined {
    return typeof v === "boolean" ? v : undefined;
}

function themePresetsMap(v: unknown): Record<string, CustomPreset> | undefined {
    if (!v || typeof v !== "object" || Array.isArray(v)) return undefined;

    const result: Record<string, CustomPreset> = {};
    let count = 0;

    for (const [key, value] of Object.entries(v)) {
        if (count >= SANITIZE_PRESET_CEILING) break;
        if (isUnsafeKey(key)) continue;
        const sanitized = sanitizeCustomPreset(value);
        if (sanitized !== null) {
            result[key] = sanitized;
            count++;
        }
    }

    return result;
}

function tombstonesMap(v: unknown): Record<string, number> | undefined {
    if (!v || typeof v !== "object" || Array.isArray(v)) return undefined;

    const result: Record<string, number> = {};
    let count = 0;

    for (const [key, value] of Object.entries(v)) {
        if (count >= SANITIZE_PRESET_CEILING) break;
        if (isUnsafeKey(key)) continue;
        if (typeof value === "number" && Number.isFinite(value) && value >= 0) {
            result[key] = value;
            count++;
        }
    }

    return result;
}

/**
 * Keep only known keys holding the right primitive type, dropping everything
 * else. Used on the read path, where unknown fields are not needed. The write
 * path uses buildCustomizationContent, which keeps them.
 */
export function sanitizeCustomization(raw: unknown): ClientCustomization {
    if (!raw || typeof raw !== "object") return {};
    const r = raw as Record<string, unknown>;
    const out: ClientCustomization = {
        theme: str(r.theme),
        timeClock: str(r.timeClock),
        dateStyle: str(r.dateStyle),
        customDatePattern: str(r.customDatePattern),
        alwaysAbsolute: bool(r.alwaysAbsolute),
        gifDefaultTab: str(r.gifDefaultTab),
        keepSidebarOpen: bool(r.keepSidebarOpen),
        showMatrixIds: bool(r.showMatrixIds),
        rightAlignOwnBubbles: bool(r.rightAlignOwnBubbles),
        bubbleAllMessages: bool(r.bubbleAllMessages),
        floatingComposer: bool(r.floatingComposer),
        hideEmojiCodes: bool(r.hideEmojiCodes),
        highlightMentions: bool(r.highlightMentions),
        showNameColours: bool(r.showNameColours),
        showJoinEvents: bool(r.showJoinEvents),
        hideReadOnlyJoins: bool(r.hideReadOnlyJoins),
        showLeaveEvents: bool(r.showLeaveEvents),
        shareCallStatus: bool(r.shareCallStatus),
        themePresets: themePresetsMap(r.themePresets),
        themePresetTombstones: tombstonesMap(r.themePresetTombstones),
        activePreset: str(r.activePreset),
    };
    // Drop absent keys so an empty payload serializes as {} rather than a
    // wall of undefined, keeping the equality check in the sync layer honest.
    for (const k of Object.keys(out) as Array<keyof ClientCustomization>) {
        if (out[k] === undefined) delete out[k];
    }
    return out;
}

/**
 * The event content to write: the latest remote content (so keys this build
 * does not know survive), with only the keys this build owns replaced by
 * `owned`. An owned key that is undefined in `owned` is removed.
 */
export function buildCustomizationContent(
    remote: Record<string, unknown> | null,
    owned: ClientCustomization,
): Record<string, unknown> {
    const out: Record<string, unknown> = { ...(remote ?? {}) };
    for (const k of OWNED_CUSTOMIZATION_KEYS) delete out[k];
    for (const k of OWNED_CUSTOMIZATION_KEYS) {
        if (owned[k] !== undefined) out[k] = owned[k];
    }
    return out;
}

/** JSON with object keys sorted at every level, so two payloads with the same
 *  content compare equal whatever order their keys were built in. */
export function canonicalJson(value: unknown): string {
    if (Array.isArray(value)) {
        return `[${value.map((v) => canonicalJson(v)).join(",")}]`;
    }
    if (value && typeof value === "object") {
        const entries = Object.keys(value as object)
            .filter((k) => (value as Record<string, unknown>)[k] !== undefined)
            .sort()
            .map(
                (k) =>
                    `${JSON.stringify(k)}:${canonicalJson((value as Record<string, unknown>)[k])}`,
            );
        return `{${entries.join(",")}}`;
    }
    return JSON.stringify(value) ?? "null";
}

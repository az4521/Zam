// Default appearance a deployment can set in config.json ("appearance"). These
// are only defaults: a value the user has chosen, on this device or synced
// from another, always wins. See SELF_HOSTING.md for the key reference.
//
// Loaded before the UI language is, so nothing here may import a module that
// calls t() at module level.

export interface AppearanceDefaults {
    /** "dark", "light", "amoled", or a zam-theme code. */
    theme?: string;
    /** Used when the user has not picked a language. */
    language?: string;
    rightAlignOwnBubbles?: boolean;
    bubbleAllMessages?: boolean;
    floatingComposer?: boolean;
    highlightMentions?: boolean;
    showNameColours?: boolean;
    keepSidebarOpen?: boolean;
    roomListStyle?: "channels" | "classic" | "classic-names";
    roomPictureSize?: "large" | "medium" | "small";
    splitHomeDms?: boolean;
    hideEmptyHome?: boolean;
    homeShowsAllRooms?: boolean;
    spaceClickOverview?: boolean;
    interfaceScale?: number;
    messageTextScale?: number;
    messageFont?: "system" | "inter" | "atkinson";
    timeClock?: "12h" | "24h";
    dateStyle?: "default" | "iso" | "dmy" | "mdy" | "custom";
    customDatePattern?: string;
    alwaysAbsolute?: boolean;
    reduceMotion?: boolean;
}

/** config.json key -> setting, for the on/off settings. */
const BOOLEAN_KEYS = {
    right_align_own_messages: "rightAlignOwnBubbles",
    bubble_all_messages: "bubbleAllMessages",
    floating_message_box: "floatingComposer",
    highlight_mentions: "highlightMentions",
    show_name_colors: "showNameColours",
    keep_room_list_open: "keepSidebarOpen",
    split_home_dms: "splitHomeDms",
    hide_empty_home: "hideEmptyHome",
    home_shows_all_rooms: "homeShowsAllRooms",
    open_overview_on_click: "spaceClickOverview",
    always_absolute_dates: "alwaysAbsolute",
    reduce_motion: "reduceMotion",
} as const;

const MAX_THEME_CHARS = 100_000;

function oneOf<const T extends string>(
    value: unknown,
    allowed: readonly T[],
): T | undefined {
    return allowed.find((a) => a === value);
}

function text(value: unknown, max: number): string | undefined {
    if (typeof value !== "string") return undefined;
    const trimmed = value.trim();
    return trimmed && trimmed.length <= max ? trimmed : undefined;
}

function percent(value: unknown): number | undefined {
    return typeof value === "number" && Number.isFinite(value)
        ? value
        : undefined;
}

/** Validates the "appearance" object, dropping anything malformed. Scales are
 *  clamped, and the theme code and date pattern checked, where they are used. */
export function parseAppearanceDefaults(raw: unknown): AppearanceDefaults {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
    const r = raw as Record<string, unknown>;
    const out: AppearanceDefaults = {
        theme: text(r.theme, MAX_THEME_CHARS),
        language: text(r.language, 35),
        roomListStyle: oneOf(r.room_list_style, [
            "channels",
            "classic",
            "classic-names",
        ]),
        roomPictureSize: oneOf(r.room_picture_size, [
            "large",
            "medium",
            "small",
        ]),
        interfaceScale: percent(r.interface_scale),
        messageTextScale: percent(r.message_text_scale),
        messageFont: oneOf(r.message_font, ["system", "inter", "atkinson"]),
        timeClock: oneOf(r.time_format, ["12h", "24h"]),
        dateStyle: oneOf(r.date_format, [
            "default",
            "iso",
            "dmy",
            "mdy",
            "custom",
        ]),
        customDatePattern: text(r.custom_date_pattern, 100),
    };
    for (const [key, setting] of Object.entries(BOOLEAN_KEYS)) {
        const value = r[key];
        if (typeof value === "boolean") out[setting] = value;
    }
    for (const k of Object.keys(out) as (keyof AppearanceDefaults)[]) {
        if (out[k] === undefined) delete out[k];
    }
    return out;
}

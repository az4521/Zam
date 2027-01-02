// Client settings, persisted to localStorage so they survive reloads.
//
// Most are local-only (debug/dev toggles, voice device picks). The settings
// behind the Customization panel are additionally mirrored to the homeserver
// as account data so they follow the account across devices — localStorage
// stays the synchronous boot cache, the server is the source of truth once a
// sync lands. See stores/customizationSync.svelte for the transport.
import { t } from "$lib/i18n";
import { setCaptureProtection } from "$lib/desktopCapture";
import { onIosDevice } from "$lib/utils/mobileNative";
import { MIN_SOUND_INTERVAL_MS } from "$lib/utils/soundboard";
import {
    parseReceiptOverrides,
    type ReceiptOverride,
} from "$lib/utils/receiptPrivacy";

import { isPresenceState, type PresenceState } from "$lib/utils/presence";
import {
    defaultRoomSortOrder,
    isDmSortOrder,
    isRoomSortOrder,
    scopeHasManualOrder,
    type DmSortOrder,
    type RoomListView,
    type RoomSortOrder,
} from "$lib/utils/roomOrdering";
import {
    applyPreset,
    applyReduceMotion,
    applyStreamerMode,
    themeColorsToCssText,
    type Theme,
} from "$lib/utils/theme";
import { customCssBlockedByUrl, setStyleSheet } from "$lib/utils/customCss";
import { sanitizeThemeCss } from "$lib/utils/themeCss";
import { planThemeCssMigration } from "$lib/utils/themeCssMigration";
import {
    normalizeTimeClock,
    normalizeDateStyle,
    previewDatePattern,
    type TimeClock,
    type DateStyle,
} from "$lib/utils/timeFormat";
import {
    normalizeGifSite,
    normalizeGifTab,
    type GifSite,
    type GifTab,
} from "$lib/utils/klipy";
import {
    normalizeMidiSoundBank,
    type MidiSoundBankChoice,
} from "$lib/utils/midiSoundBankChoice";
import {
    parseAudioMap,
    serializeAudioMap,
    type ParticipantAudio,
} from "$lib/utils/participantAudio";
import { runtimeConfig } from "$lib/runtimeConfig";
import { parseDeploymentTheme } from "$lib/utils/deploymentTheme";
import { auth } from "$lib/stores/auth.svelte";
import { accountsState, getActiveAccount } from "$lib/stores/accounts.svelte";
import { showToast } from "$lib/stores/toasts.svelte";
import {
    ACTIVE_PRESET_KEY,
    LEGACY_THEME_KEY,
    THEME_BASE_KEY,
    THEME_PRESETS_KEY,
    THEME_TOMBSTONES_KEY,
    THEME_VARS_KEY,
} from "$lib/utils/themeStorage";
import {
    readScoped,
    removeScoped,
    scopedKey,
    writeScoped,
} from "$lib/utils/scopedStorage";
import {
    capPresets,
    mergeThemePresets,
    presetStamp,
    type PresetCollection,
} from "$lib/utils/themePresetMerge";
import { DEFAULT_ENCRYPT_DMS } from "$lib/utils/roomEncryption";
import {
    normalizeLinkPreviewMedia,
    type LinkPreviewMedia,
} from "$lib/utils/linkPreviewPolicy";
import {
    normalizeGifPickerMedia,
    type GifPickerMedia,
} from "$lib/utils/gifPickerMedia";
import { normalizeGraceMs } from "$lib/utils/activeSession";
import {
    parseEditHistoryMode,
    type EditHistoryMode,
} from "$lib/utils/editRedaction";
import { normalizeMicGainMode, type MicGainMode } from "$lib/utils/micGainMode";
import { normalizeAttenuationDb } from "$lib/utils/micProcessing";
import {
    normalizeNoiseSuppressionGpu,
    normalizeNoiseSuppressionMode,
    type NoiseSuppressionMode,
} from "$lib/utils/noiseSuppressionMode";
import {
    normalizeDesktopAlertMode,
    type DesktopAlertMode,
} from "$lib/utils/desktopAlert";
import {
    canonicalJson,
    type ClientCustomization,
} from "$lib/utils/customization";
import { sanitizeThemeColors, type ThemeColors } from "$lib/utils/themePalette";
import {
    sanitizeCustomPreset,
    isBuiltinPreset,
    setDefaultPreset,
    defaultActivePresetName,
    resolveActivePreset,
    forkFromEdit,
    migrateThemeToPresetName,
    type CustomPreset,
    type ThemeBase,
    type ThemePresetSource,
} from "$lib/utils/themePreset";
import {
    resolveMessageFont,
    resolveStoredInterfaceScale,
    resolveInterfaceScale,
    resolveMessageTextScale,
    applyInterfaceScale,
    applyMessageTextScale,
    applyMessageFont,
    type MessageFontKey,
} from "$lib/utils/messageDisplay";
import {
    validateCustomFontFile,
    getStoredFont,
    putStoredFont,
    deleteStoredFont,
    registerCustomFontFace,
    unregisterCustomFontFace,
} from "$lib/utils/customFont";
import {
    droppedThemeFonts,
    evictThemeFonts,
    presetFontMxcs,
    sanitizeThemeFont,
    syncThemeFont,
    type ThemeFont,
} from "$lib/utils/themeFont";

import {
    DEFAULT_VIDEO_CODEC_CHOICE,
    isVideoCodec,
    isVideoCodecChoice,
    type VideoCodec,
    type VideoCodecChoice,
} from "$lib/utils/videoCodecs";
import {
    AUTO_SCREEN_SHARE_BITRATE,
    DEFAULT_SCREEN_SHARE_BITRATE,
    MIN_SCREEN_SHARE_BITRATE,
    isAutoBitrate,
} from "$lib/utils/screenShareBitrate";

import {
    DEFAULT_IMAGE_MAX_MEGABYTES,
    DEFAULT_IMAGE_MAX_MEGAPIXELS,
    imageLimits,
    type ImageLimits,
} from "$lib/utils/oversizedImage";
import {
    normalizeQuickReactionCount,
    normalizeRecentEmojiCount,
} from "$lib/utils/recentEmoji";

const STORAGE_PREFIX = "settings:";

/** The deployment's default appearance (config.json), loaded before this
 *  module is. Each is used only while nothing is stored for that setting. */
const appearance = runtimeConfig().appearance ?? {};
const deploymentTheme = parseDeploymentTheme(appearance.theme);
if (appearance.theme && !deploymentTheme) {
    console.warn("config.json: appearance.theme is not a theme, ignoring it");
}
setDefaultPreset(deploymentTheme);
/** Its defaults for on/off settings outside "appearance". */
const deploymentSettings: Partial<Record<string, boolean>> =
    runtimeConfig().settings ?? {};

/** A non-negative number setting (local-only), or `fallback`. */
function readNonNegative(key: string, fallback: number): number {
    try {
        const v = localStorage.getItem(STORAGE_PREFIX + key);
        if (v === null) return fallback;
        const n = Number(v);
        return Number.isFinite(n) && n >= 0 ? n : fallback;
    } catch {
        return fallback;
    }
}

function readBool(key: string, builtIn: boolean): boolean {
    const fallback = deploymentSettings[key] ?? builtIn;
    try {
        const v = localStorage.getItem(STORAGE_PREFIX + key);
        return v === null ? fallback : v === "true";
    } catch {
        return fallback;
    }
}

function writeBool(key: string, value: boolean): void {
    try {
        localStorage.setItem(STORAGE_PREFIX + key, String(value));
    } catch {
        // ignore (private mode / storage full)
    }
}

function readString(key: string): string | null {
    try {
        return localStorage.getItem(STORAGE_PREFIX + key);
    } catch {
        return null;
    }
}

function writeString(key: string, value: string): void {
    try {
        localStorage.setItem(STORAGE_PREFIX + key, value);
    } catch {
        // ignore (private mode / storage full)
    }
}

function readAccountString(key: string): string | null {
    return readScoped(STORAGE_PREFIX + key, auth.userId);
}

function writeAccountString(key: string, value: string): void {
    writeScoped(STORAGE_PREFIX + key, auth.userId, value);
}

/** Edit history mode for the current account, with the legacy
 *  "hideEditHistory" boolean migrated (see parseEditHistoryMode). */
function readEditHistoryModeForAccount(): EditHistoryMode {
    return parseEditHistoryMode(
        readAccountString("editHistoryMode"),
        readAccountString("hideEditHistory"),
    );
}

/** Whether Home is split for an account, read from its own storage (the
 *  settings state only holds the signed-in account's value). */
export function readSplitHomeDmsFor(userId: string | null): boolean {
    return readScoped(STORAGE_PREFIX + "splitHomeDms", userId) === "true";
}

function readAccountBool(key: string, builtIn: boolean): boolean {
    const value = readAccountString(key);
    return value === null
        ? (deploymentSettings[key] ?? builtIn)
        : value === "true";
}

function writeAccountBool(key: string, value: boolean): void {
    writeAccountString(key, String(value));
}

function writeAccountNumber(key: string, value: number): void {
    writeAccountString(key, String(value));
}

/** Device ids are stored as "" for "system default" → exposed as null. */
function readAccountDeviceId(key: string): string | null {
    const v = readAccountString(key);
    return v ? v : null;
}

/** Volumes only: the value is CLAMPED to 0..1. A number setting with any
 *  other range (e.g. a duration in ms) must not use this. */
function readAccountNumber(key: string, fallback: number): number {
    const v = readAccountString(key);
    if (v === null) return fallback;
    const n = Number(v);
    return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : fallback;
}

/** About ten frames at 60 fps: enough to ride out a 60 ms jitter spike and a
 *  retransmit round trip without a noticeable lag on a share. */
const DEFAULT_SHARE_SMOOTHING_MS = 170;

function clampShareSmoothing(n: number): number {
    return Number.isFinite(n) ? Math.min(1000, Math.max(0, Math.round(n))) : 0;
}

function readShareSmoothing(): number {
    const v = readAccountString("shareSmoothingMs");
    return v === null
        ? DEFAULT_SHARE_SMOOTHING_MS
        : clampShareSmoothing(Number(v));
}

function clampSoundInterval(n: number): number {
    return Number.isFinite(n)
        ? Math.min(10000, Math.max(0, Math.round(n)))
        : MIN_SOUND_INTERVAL_MS;
}

function readSoundInterval(): number {
    const v = readAccountString("soundIntervalMs");
    return v === null ? MIN_SOUND_INTERVAL_MS : clampSoundInterval(Number(v));
}

/** How the room list draws rooms: "channels" (Discord-style channel rows,
 *  in the order the space or tags give), "classic" (one list ordered by
 *  latest activity, each row with its avatar and newest message) or
 *  "classic-names" (the same without the message). */
export type RoomListStyle = "channels" | "classic" | "classic-names";

/** Whether the room list is one of the classic ones, with room pictures. */
export function isClassicRoomList(): boolean {
    return settingsState.roomListStyle !== "channels";
}

/** Size of the pictures in the classic room lists, in px. */
export const ROOM_PICTURE_SIZES = { large: 32, medium: 24, small: 20 };
export type RoomPictureSize = keyof typeof ROOM_PICTURE_SIZES;

/** A pattern date-fns rejects would blank every timestamp in the app. */
function defaultDatePattern(): string {
    const p = appearance.customDatePattern;
    return p && previewDatePattern(p) !== null ? p : "yyyy-MM-dd";
}

function readRoomListStyle(): RoomListStyle {
    const style =
        readAccountString("roomListStyle") ?? appearance.roomListStyle;
    return style === "classic" || style === "classic-names"
        ? style
        : "channels";
}

function readRoomPictureSize(): RoomPictureSize {
    const size =
        readAccountString("roomPictureSize") ?? appearance.roomPictureSize;
    return size === "medium" || size === "small" ? size : "large";
}

function readDmSortOrder(): DmSortOrder {
    const v = readAccountString("dmSortOrder");
    return isDmSortOrder(v) ? v : "recent";
}

/** Room sort orders saved per list layout, keyed by scope: a space room id,
 *  or "home" for Home. Only orders that differ from the view default are kept. */
export type RoomSortOrders = {
    classic: Record<string, RoomSortOrder>;
    channels: Record<string, RoomSortOrder>;
};

function readRoomSortOrders(): RoomSortOrders {
    const out: RoomSortOrders = { classic: {}, channels: {} };
    const raw = readAccountString("roomSortOrders");
    if (!raw) return out;
    try {
        const parsed: unknown = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object") return out;
        for (const view of ["classic", "channels"] as const) {
            const map = (parsed as Record<string, unknown>)[view];
            if (!map || typeof map !== "object") continue;
            for (const [scope, order] of Object.entries(map)) {
                if (isRoomSortOrder(order)) out[view][scope] = order;
            }
        }
    } catch {
        // corrupt value: start from the defaults
    }
    return out;
}

function readPresence(key: string, fallback: PresenceState): PresenceState {
    const v = readAccountString(key);
    return isPresenceState(v) ? v : fallback;
}

/** Root-level spellcheck switch. Editable elements inherit it unless they set
 *  the attribute themselves (the message editors do, so they follow the
 *  setting explicitly). Enabled is the browser default, so removing the
 *  attribute is enough and avoids a dead `spellcheck="true"` on <html>. */
function applySpellCheck(enabled: boolean): void {
    if (typeof document === "undefined") return;
    if (enabled) document.documentElement.removeAttribute("spellcheck");
    else document.documentElement.setAttribute("spellcheck", "false");
}

// The preset cache and active theme are per account (scopedStorage). The
// account is the one the registry marks active, because the boot read runs
// before auth is restored. readScoped adopts any pre-multi-account bare key
// once, for whichever account reads first; sync then merges with the server.

function currentUserIdOrActive(): string | null {
    return auth.userId ?? getActiveAccount()?.userId ?? null;
}

function readActivePreset(userId: string | null): string {
    const stored = readScoped(ACTIVE_PRESET_KEY, userId);
    const legacy = readScoped(LEGACY_THEME_KEY, userId);
    if (userId && legacy !== null) {
        removeScoped(LEGACY_THEME_KEY, userId);
    }
    if (stored) return stored;
    if (legacy) {
        const migrated = migrateThemeToPresetName(legacy);
        if (userId) writeScoped(ACTIVE_PRESET_KEY, userId, migrated);
        return migrated;
    }
    return "";
}

function readPresetTombstones(userId: string | null): Record<string, number> {
    try {
        const parsed = JSON.parse(
            readScoped(THEME_TOMBSTONES_KEY, userId) ?? "{}",
        );
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
            return {};
        const result: Record<string, number> = {};
        for (const [name, at] of Object.entries(parsed)) {
            if (typeof at === "number" && Number.isFinite(at) && at >= 0)
                result[name] = at;
        }
        return result;
    } catch {
        return {};
    }
}

/** The cached preset collection for `userId`, or empty for no account. */
function readPresetCollection(userId: string | null): PresetCollection {
    return {
        presets: readThemePresets(userId),
        tombstones: readPresetTombstones(userId),
    };
}

function readThemePresets(userId: string | null): Record<string, CustomPreset> {
    try {
        const parsed = JSON.parse(
            readScoped(THEME_PRESETS_KEY, userId) ?? "{}",
        );
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
            return {};
        const result: Record<string, CustomPreset> = {};
        for (const [key, value] of Object.entries(parsed)) {
            // Try new {base, colors} shape first
            let sanitized = sanitizeCustomPreset(value);
            // Back-compat: if it looks like old colors-only shape, wrap it
            if (
                sanitized === null &&
                value &&
                typeof value === "object" &&
                !Array.isArray(value) &&
                !(value as any).base
            ) {
                const colors = sanitizeThemeColors(value);
                if (Object.keys(colors).length > 0) {
                    sanitized = { base: "dark", colors };
                }
            }
            if (sanitized !== null) {
                result[key] = sanitized;
            }
        }
        return result;
    } catch {
        return {};
    }
}

// Read active preset (migrating legacy theme setting) and presets for the boot account
const bootUserId = currentUserIdOrActive();
const initialActivePreset = readActivePreset(bootUserId);
const bootPresets = readPresetCollection(bootUserId);

// The sticky-membership toggle used to be device-global. Drop that bare key
// before anything reads it: readScoped() would otherwise hand it to whichever
// account reads first, and the old value would reach every other account.
try {
    localStorage.removeItem(STORAGE_PREFIX + "stickyCallMembership");
} catch {
    // ignore (private mode)
}

export const settingsState = $state({
    /** COMPAT SHIM: Legacy local interface color theme. Now derived from activePreset's base.
     * Use activeBase for the actual base; this exists for back-compat only. */
    get theme(): Theme {
        const resolved = resolveActivePreset(
            this.activePreset,
            this.themePresets,
        );
        return resolved.base as Theme;
    },
    /** Timestamp display (device-global, like theme). See utils/timeFormat. */
    timeClock: normalizeTimeClock(
        readString("timeClock") ?? appearance.timeClock ?? null,
    ),
    dateStyle: normalizeDateStyle(
        readString("dateStyle") ?? appearance.dateStyle ?? null,
    ),
    /** Which tab the GIF picker opens on (device-global, like theme). */
    gifDefaultTab: normalizeGifTab(readString("gifDefaultTab")),
    /** The site the GIFs tab searches, as last picked there (device-global). */
    gifSite: normalizeGifSite(readString("gifSite")),
    /** Base URL of the user's own Discord link refresh service
     *  (services/discord-refresh-proxy), used by the Discord favourites
     *  import for GIFs uploaded to Discord. Device-global; "" when unset. */
    discordRefreshServiceUrl: readString("discordRefreshServiceUrl") ?? "",
    customDatePattern: readString("customDatePattern") || defaultDatePattern(),
    alwaysAbsolute: readBool(
        "alwaysAbsolute",
        appearance.alwaysAbsolute ?? false,
    ),
    /** Show full Matrix ids (@user:server) instead of display names across
     *  the UI. Default OFF (display names). Rides customization sync so it
     *  follows the account across devices, like alwaysAbsolute. */
    showMatrixIds: readBool("showMatrixIds", false),
    /** Right-align own message bubbles in a distinct coloured bubble (Discord/
     *  iMessage convention). Default OFF (Discord uniform-left). Rides
     *  customization sync so it follows the account across devices. */
    rightAlignOwnBubbles: readBool(
        "rightAlignOwnBubbles",
        appearance.rightAlignOwnBubbles ?? false,
    ),
    /** Render everyone's messages in bubbles, not only own right-aligned ones. */
    bubbleAllMessages: readBool(
        "bubbleAllMessages",
        appearance.bubbleAllMessages ?? false,
    ),
    /** Float the message box over the end of the chat instead of below it.
     *  Default OFF. Rides customization sync. */
    floatingComposer: readBool(
        "floatingComposer",
        appearance.floatingComposer ?? false,
    ),
    /** Draw a custom emoji in the message box without its `:shortcode:`.
     *  Default OFF. Rides customization sync. */
    hideEmojiCodes: readBool("hideEmojiCodes", false),
    /** Yellow highlight on mentions, replies and highlight-rule matches in the
     *  timeline. Default ON. Rides customization sync. */
    highlightMentions: readBool(
        "highlightMentions",
        appearance.highlightMentions ?? true,
    ),
    /** Draw senders' names in the colour they chose in their profile
     *  (MSC4522). Default ON. Rides customization sync. */
    showNameColours: readBool(
        "showNameColours",
        appearance.showNameColours ?? true,
    ),
    /** Show a compact line in the timeline when someone joins the room (a real
     *  join, not a name or avatar change). Default ON. Rides customization sync. */
    showJoinEvents: readBool("showJoinEvents", true),
    /** Leave out the join lines of people who may not post in the room (most
     *  of an announcement room). Default ON. Rides customization sync. */
    hideReadOnlyJoins: readBool("hideReadOnlyJoins", true),
    /** Show a compact line when someone leaves, is kicked or is banned. Default
     *  OFF. Rides customization sync. */
    showLeaveEvents: readBool("showLeaveEvents", false),
    /** Publish "in a call" (MSC4426 m.call) on the profile while connected to
     *  a voice call. Default ON. Rides customization sync. */
    shareCallStatus: readBool("shareCallStatus", true),
    /** Debug: render every Matrix timeline event (state events, edits, redacted,
     *  etc) in the chat log, not just messages/stickers. */
    showAllEvents: readBool("showAllEvents", false),
    /** Debug: send and obey the order hint (matrix/orderHint). Default ON; off
     *  shows messages in the server's order, as Element does. */
    orderHints: readBool("orderHints", true),
    /** Debug: announce our call membership as a sticky m.rtc.member (MSC4354)
     *  instead of an m.call.member state event. Default OFF: clients that
     *  only read state events won't see us in the call. Account-scoped: each
     *  homeserver differs in whether it supports sticky events. */
    stickyCallMembership: readAccountBool("stickyCallMembership", false),
    /** Device-global: whether the packaged desktop/Android build auto-downloads
     *  updates. Default ON; the escape hatch is this toggle. */
    autoUpdateEnabled: readBool("autoUpdateEnabled", true),
    /** Device-global: with autoUpdateEnabled, also auto-download updates on a
     *  metered connection or mobile data. Default OFF: the update prompt
     *  offers a Download button there instead. */
    autoUpdateOnMetered: readBool("autoUpdateOnMetered", false),
    /** Debug: hide the update banner and toast. The checker still runs, and
     *  automatic updates still apply. Default OFF (prompts shown). */
    updateNagDisabled: readBool("updateNagDisabled", false),
    /** Device-global (desktop/Electron only): when the window close (X) button
     *  is pressed, keep Zam running in the system tray instead of quitting.
     *  Default ON (today's hardcoded behaviour). Pushed to the Electron main
     *  process over the preload/IPC bridge at boot and on change; a no-op on
     *  web/mobile (no bridge). Device-local like reduceMotion/autoUpdateEnabled:
     *  readBool/writeBool, never customization sync. */
    minimizeToTrayOnClose: readBool("minimizeToTrayOnClose", true),
    /** Device-global (desktop/Electron only): listen for local apps that report
     *  what they are doing (MSC4544) and publish it to our profile. Default
     *  OFF, as the MSC requires; nothing is listened for until it is on. */
    richPresenceEnabled: readBool("richPresenceEnabled", false),
    /** Device-global (desktop only): also accept Discord Rich Presence from
     *  apps, through arRPC. Needs richPresenceEnabled. Default OFF. */
    richPresenceArrpc: readBool("richPresenceArrpc", false),
    /** Device-global (desktop only): run a stand-in process named Discord,
     *  for apps that refuse to send Rich Presence without one. Needs
     *  richPresenceArrpc. Default OFF. */
    richPresenceFakeDiscord: readBool("richPresenceFakeDiscord", false),
    /** Device-global (desktop only): when Zam starts and Discord already
     *  holds the first Rich Presence socket, close and reopen Discord. Needs
     *  richPresenceArrpc. Default OFF. */
    richPresenceAutoRestartDiscord: readBool(
        "richPresenceAutoRestartDiscord",
        false,
    ),
    /** Device-global (desktop only): also notice games by their executable.
     *  Needs richPresenceEnabled. Default OFF. */
    richPresenceScan: readBool("richPresenceScan", false),
    /** Device-global (desktop only): also report what media players on this
     *  computer are playing, from the system's now-playing info (SMTC/MPRIS).
     *  Needs richPresenceEnabled. Default OFF. */
    richPresenceMedia: readBool("richPresenceMedia", false),
    /** Device-global (desktop only): report the Steam game being played and
     *  its rich presence line, read through Steam's local debugging port.
     *  Needs richPresenceEnabled. Default OFF. */
    richPresenceSteam: readBool("richPresenceSteam", false),
    /** Matrix widgets: show the name of an open room widget in rich presence.
     *  Default ON. Needs no desktop app; the room is never shared. */
    richPresenceWidgets: readBool("richPresenceWidgets", true),
    /** Device-global: render the read-receipt avatars under messages. Default
     *  ON (existing behaviour). Display only — it does not change whether we
     *  SEND receipts; that is `privateReadReceipts`. */
    showReadReceiptAvatars: readBool("showReadReceiptAvatars", true),
    /** Device-global: keep a local index of encrypted rooms' messages so
     *  search and the media drawer work there (the server can't read them).
     *  Default ON. Turning it off deletes the index. Local-only. */
    indexEncryptedRooms: readBool("indexEncryptedRooms", true),
    /** Device-global: pause background index crawling, automatic peer index
     *  sync and (Android) native history prefetch on metered connections.
     *  Default ON. Local-only. */
    pauseIndexOnMetered: readBool("pauseIndexOnMetered", true),
    /** Device-global (Android/iOS): prefetch encrypted room history in the
     *  background while the app is closed. Default ON. Local-only. Turning
     *  off leaves foreground indexing active while the app is open. */
    backgroundHistoryPrefetch: readBool("backgroundHistoryPrefetch", true),
    /** Device-global: pause a playing inline/embed video when it scrolls out
     *  of the viewport (saves CPU/battery). Resume stays user-driven — we never
     *  auto-play a video. Default ON (least surprising). Local-only, like
     *  showReadReceiptAvatars — it does not ride customization sync. */
    pauseVideoOnScrollOff: readBool("pauseVideoOnScrollOff", true),
    /** Device-global: GIF-like videos (fi.mau.gif) start playing by themselves
     *  when they come near the viewport. Off: they show the poster and a click
     *  starts them, as under reduced motion. Default ON. Local-only. */
    autoplayGifVideos: readBool("autoplayGifVideos", true),
    /** Device-global: before sending an MP4/MOV video, move its index (the
     *  moov box) to the front of the file so receivers can start playing while
     *  it downloads (see utils/mp4Faststart). Nothing is re-encoded. Default ON;
     *  turn off to upload files byte-for-byte as picked. Local-only. */
    faststartVideos: readBool("faststartVideos", true),
    /** Device-global: before sending a baseline JPEG, rewrite it as a
     *  progressive JPEG so receivers see the whole picture early and it
     *  sharpens as it downloads (see utils/jpegProgressive). Lossless: same
     *  pixels and metadata. Default ON; turn off to upload files byte-for-byte
     *  as picked. Local-only. */
    progressiveJpegs: readBool("progressiveJpegs", true),
    /** Debug: stop sending MSC4274 galleries. Two or more attachments picked
     *  together normally go as ONE gallery message (one caption, several
     *  items); on, each goes as its own message as before. Galleries from
     *  others are shown either way. Default OFF. Local-only. */
    disableGallerySend: readBool("disableGallerySend", false),
    /** Debug: start uploading an attachment as soon as it is queued, so Send
     *  only posts the event (see media.ts startPreUpload). Files removed before
     *  sending still count toward the server's upload limit. Default ON. Local-only. */
    preUploadAttachments: readBool("preUploadAttachments", true),
    // Debug: full-size photos are decoded one at a time for their small copies
    // (utils/tileImage). On by default where the system kills a page that uses
    // too much memory.
    lowMemoryDecoding: readBool("lowMemoryDecoding", onIosDevice()),
    /** Debug: room links from the # autocomplete use matrix: URIs instead of
     *  matrix.to links. */
    matrixUriRoomLinks: readBool("matrixUriRoomLinks", false),
    /** Debug (desktop): right-clicking a message opens the native menu
     *  instead of Zam's (the default, as on the web, where a second
     *  right-click while it is open shows the native menu). */
    nativeMessageMenuOnDesktop: readBool("nativeMessageMenuOnDesktop", false),
    /** Debug: images whose file is bigger than this many MB show a download
     *  card instead of loading (utils/oversizedImage). 0 = no limit.
     *  Local-only. */
    imageMaxMegabytes: readNonNegative(
        "imageMaxMegabytes",
        DEFAULT_IMAGE_MAX_MEGABYTES,
    ),
    /** Debug: likewise for images of more than this many megapixels.
     *  0 = no limit. Local-only. */
    imageMaxMegapixels: readNonNegative(
        "imageMaxMegapixels",
        DEFAULT_IMAGE_MAX_MEGAPIXELS,
    ),
    /** Device-global: strip location and other identifying metadata (Exif GPS,
     *  XMP, IPTC, video location atoms; see utils/stripMetadata) from files
     *  before upload, keeping only the Exif orientation. Default ON; turning
     *  it off can leak where a photo or video was taken. Local-only. */
    stripMetadata: readBool("stripMetadata", true),
    /** Device-global: upload files under a random alphanumeric name, keeping
     *  the extension (including compound ones like .tar.gz), so the original
     *  file name is not revealed. Default OFF. Local-only. */
    randomizeFileNames: readBool("randomizeFileNames", false),
    /** Device-global: before sending an animated GIF, re-encode it as a
     *  looping, silent WebM video (see utils/gifToGifv) that plays as a GIF.
     *  Much smaller, and keeps transparency. Only used when the result is
     *  smaller. Default OFF, since the file type changes. Local-only. */
    gifsAsGifv: readBool("gifsAsGifv", false),
    /** Device-global: hide the "Recently Used" section and tab at the top of
     *  the emoji picker. Recording keeps going, so turning it back off shows an
     *  up-to-date list. Default OFF (section shown). Local-only. */
    hideRecentEmoji: readBool("hideRecentEmoji", false),
    // How many recent emoji the picker shows (the account keeps 50).
    recentEmojiCount: normalizeRecentEmojiCount(readString("recentEmojiCount")),
    // Recent emoji as one-click reactions in the desktop hover bar; 0 = off.
    quickReactionCount: normalizeQuickReactionCount(
        readString("quickReactionCount"),
    ),
    /** Device-global: the image viewer opens with images smaller than the
     *  screen enlarged to fill it, instead of at their own size. The viewer's
     *  fit button flips it for the image being viewed. Default ON. */
    lightboxFitToScreen: readBool("lightboxFitToScreen", true),
    /** Device-global: an image shows a blurred version of itself while it
     *  loads, when the sender's app put a blurhash into the event (see
     *  utils/blurhash). Default ON: it costs no request and only fills a box
     *  that would be empty. */
    decodeBlurhash: readBool("decodeBlurhash", true),
    /** Device-global: whether a new reply pings the author of the message
     *  it answers (adds them to `m.mentions`). The reply bar's toggle
     *  overrides it per reply. Default ON, like Discord. */
    replyPingDefault: readBool("replyPingDefault", true),
    /** Device-global: which sound bank plays MIDI attachments (see
     *  utils/midiSoundBank). Default "bundled", the SoundFont Zam ships, so
     *  MIDI sounds the same everywhere. Local-only: a custom bank lives in
     *  this device's IndexedDB. */
    midiSoundBank: normalizeMidiSoundBank(readString("midiSoundBank")),
    /** Device-global: minimise animations and transitions (battery-saver /
     *  accessibility). Default OFF (motion on). Additive to the OS
     *  `prefers-reduced-motion` query — the OS preference is still honoured
     *  regardless of this toggle (see utils/motionPreference resolveReducedMotion).
     *  Deliberately device-local (readBool/writeBool, no customization sync):
     *  motion/battery is a per-device call, like the OS setting it augments. */
    reduceMotion: readBool("reduceMotion", appearance.reduceMotion ?? false),
    /** Device-local whole-UI scale in percent (75-150, step 5, default 100).
     *  Drives the root font-size. Falls back to migrating the legacy
     *  `messageFontSize` px key when `interfaceScale` was never written. NOT synced. */
    interfaceScale: resolveStoredInterfaceScale(
        readString("interfaceScale"),
        readString("messageFontSize"),
        appearance.interfaceScale,
    ),
    /** Device-local chat message + composer text scale in percent (80-200,
     *  step 10, default 100). Drives --message-text-scale. NOT synced. */
    messageTextScale: resolveMessageTextScale(
        readString("messageTextScale") ?? appearance.messageTextScale,
    ),
    /** Device-local message font family key ("system" | "inter" | "atkinson").
     *  NOT synced: a bundled font binary cannot ride the JSON theme sync. */
    messageFont: resolveMessageFont(
        readString("messageFont") ?? appearance.messageFont,
    ),
    /** Device-local display name of the uploaded custom message font, or null.
     *  The font BINARY lives in IndexedDB (never synced — a font file cannot
     *  ride the JSON theme). Registered as a FontFace at boot (initCustomFont).
     *  "" is coerced to null so a cleared slot renders no picker option. */
    customFontName: readString("customFontName") || null,
    /** Device-global: open the mobile message actions bar on HOLD instead of
     *  TAP (Tap XOR Hold). Default OFF (tap opens the menu — today's behaviour).
     *  Deliberately device-local (readBool/writeBool, no customization sync):
     *  a touch-interaction preference is a per-device call, like reduceMotion.
     *  Item 6 (swipe-to-reply) coexists with this on touch devices. */
    holdToOpenMessageMenu: readBool("holdToOpenMessageMenu", false),
    /** Device-global: check spelling (and autocorrect) in the message editors.
     *  Default ON. Deliberately device-local (readBool/writeBool, no
     *  customization sync): keyboards differ per device, so this is a
     *  per-machine call like reduceMotion. */
    spellCheckEnabled: readBool("spellCheckEnabled", true),
    /** Device-global: master switch for link previews. When OFF, no preview is
     *  requested at all — not even the homeserver's own URL-preview call — so the
     *  homeserver never server-side-fetches the linked URL on your behalf
     *  (SEC-L2). Default ON. Same device-global storage rule as linkPreviewMedia:
     *  must stay readBool/writeBool, never the scoped reader. */
    linkPreviewsEnabled: readBool("linkPreviewsEnabled", true),
    sendLinkPreviews: readBool("sendLinkPreviews", true),
    /** Device-global: which link-preview media may load automatically.
     *  "proxied" (default) loads only the copies our own homeserver serves, so
     *  third-party hosts never learn the reader's IP or when they read a message;
     *  "all" is opt-in and loads from any host; "none" fetches the homeserver
     *  card but no media. Each preview keeps a per-message button to load its
     *  media on demand.
     *
     *  ⚠ Must stay readString/writeString (device-global), for the same reason
     *  spelled out on hideNotificationBody: switching a bare key to the scoped
     *  reader would make readScoped() adopt it into the ACTIVE account's scope
     *  and delete the bare key, silently resetting it for every other account
     *  on this device. It is deliberately NOT part of ClientCustomization
     *  either — this is a per-device trust decision, not a look-and-feel one. */
    linkPreviewMedia: normalizeLinkPreviewMedia(readString("linkPreviewMedia")),
    /** Device-global: where the GIF picker loads Tenor/GIPHY/KLIPY favourite
     *  tiles from. "direct" (default) asks the site itself, falling back to
     *  the stored copy; "homeserver" only loads the stored copy (usually the
     *  homeserver's). Same device-global storage rule as linkPreviewMedia. */
    gifPickerMedia: normalizeGifPickerMedia(readString("gifPickerMedia")),
    /** Device-global: keep message text out of OS notifications — they say
     *  "<sender> sent a message" instead of the body. Default OFF. Applies to
     *  in-app popups, web push (service worker) and Android FCM on THIS
     *  device; the in-app notification inbox still shows real text.
     *
     *  ⚠ Must stay readBool/writeBool (device-global). Converting it to
     *  readAccountBool/writeAccountBool would make readScoped() adopt the bare
     *  key into the ACTIVE account's scope and DELETE it, silently dropping the
     *  toggle for every other account on this device — with no error anywhere. */
    hideNotificationBody: readBool("hideNotificationBody", false),
    /** Device-global: streamer mode. Blurs account identifiers and secrets
     *  (`.streamer-hide`) and forces notification text off, so nothing private
     *  lands on a live stream. Default OFF.
     *
     *  ⚠ Must stay readBool/writeBool (device-global), for the same reason as
     *  hideNotificationBody. */
    streamerMode: readBool("streamerMode", false),
    /** Device-global, desktop only: hide every Zam window from screenshots and
     *  screen recordings (Electron setContentProtection). Default OFF. */
    hideFromCapture: readBool("hideFromCapture", false),
    /** Device-local master switch for notifications on THIS device: popups,
     *  sound and push delivery. Off unregisters this device's pusher; other
     *  devices and the account's push rules are untouched. */
    deviceNotifications: readBool("deviceNotifications", true),
    /** Device-global: which notifications raise the OS pop-up: "loud" (sound tweak only), "all" (loud + silent, the default) or
     *  "none". Device-local by design (readString/writeString, never scoped):
     *  it is a per-machine call, like hideNotificationBody. */
    desktopAlertMode: normalizeDesktopAlertMode(readString("desktopAlertMode")),
    /** The same choice for the taskbar flash. One setting used to cover both,
     *  so until this one is chosen it follows what was stored there. */
    taskbarFlashMode: normalizeDesktopAlertMode(
        readString("taskbarFlashMode") ?? readString("desktopAlertMode"),
    ),
    /** Keep the mobile room-list drawer open after navigating (Home, spaces,
     *  rooms) instead of auto-closing it. */
    keepSidebarOpen: readBool(
        "keepSidebarOpen",
        appearance.keepSidebarOpen ?? false,
    ),
    /** Hide widget launch messages (game and widget invites) from the room
     *  media browser. Device-local: readBool/writeBool, never customization sync. */
    hideWidgetLaunchesInMedia: readBool("hideWidgetLaunchesInMedia", false),
    /** Send private read receipts (m.read.private): the server still tracks
     *  what you've read, but other users can't see it. Default is public. */
    privateReadReceipts: readAccountBool("privateReadReceipts", false),
    /** Per-room / per-space overrides of `privateReadReceipts`, keyed by room
     *  or space id (see utils/receiptPrivacy.ts). Absent = use the default. */
    receiptOverrides: parseReceiptOverrides(
        readAccountString("receiptOverrides"),
    ),
    /** Tell other room members when you are typing. Default ON. Turning it
     *  off means no typing notification is ever sent (see sendTyping). */
    sendTypingIndicators: readAccountBool("sendTypingIndicators", true),
    /** How much edit history is kept (see utils/editRedaction.ts). Default
     *  "full". Per account. "hidden" also sends a placeholder first. */
    editHistoryMode: readEditHistoryModeForAccount(),
    /** Whether new direct messages are created encrypted. Default ON (see
     *  DEFAULT_ENCRYPT_DMS, user decision 2026-07-30). Account-scoped and only
     *  a fallback: an account that turned the toggle off stays off, because
     *  readAccountBool falls back only when nothing is stored. Existing DMs are
     *  never retro-encrypted, and the surfaces that create DMs still ask
     *  shouldEncryptNewDm(), which refuses when crypto didn't start. */
    encryptNewDms: readAccountBool("encryptNewDms", DEFAULT_ENCRYPT_DMS),
    /** How long (ms) this device stays quiet after ANOTHER device of this
     *  account was last focused. 0 = off (always notify). Defaults to
     *  DEFAULT_GRACE_MS via normalizeGraceMs. Account-scoped; localStorage is
     *  only the boot cache — the authoritative copy rides in the
     *  moe.crafty.matrix.active_session account-data blob, and a change made
     *  on another device is adopted here when that blob syncs. */
    activeSessionGraceMs: normalizeGraceMs(
        readAccountString("activeSessionGraceMs"),
    ),
    /** Refuse to send to unverified devices (globalBlacklistUnverifiedDevices).
     *  Default OFF: turning it on means messages silently fail to reach any
     *  device the user hasn't verified. */
    sendToVerifiedOnly: readAccountBool("sendToVerifiedOnly", false),
    /** MSC4153: only share keys with / decrypt from cross-signed devices.
     *  Default OFF (as in Element): many senders still have devices that
     *  aren't cross-signed, and ON makes their messages undecryptable. */
    excludeInsecureDevices: readAccountBool("excludeInsecureDevices", false),
    /** Presence advertised to the homeserver (Settings → Account). */
    ownPresence: readPresence("ownPresence", "online"),
    /** The homeserver has presence off (matrix.org), found by probing after
     *  login. Not persisted: the presence options hide and invisible stops
     *  hiding receipts and typing. False until the probe says otherwise. */
    presenceUnsupported: false,
    /** On a server without presence, publish ours in an extended profile field
     *  instead (see utils/profilePresence.ts). Opt-in: the field is readable by
     *  anyone who can see the profile. */
    shareProfilePresence: readAccountBool("shareProfilePresence", false),
    /** Do Not Disturb: silences notifications and ringing on every device
     *  (the account's master push rule) and shows as idle to others. */
    doNotDisturb: readAccountBool("doNotDisturb", false),
    /** How untagged DMs are ordered (the DM list's header menu). */
    dmSortOrder: readDmSortOrder(),
    /** Room sort order per list layout and scope (see roomSortOrderFor). */
    roomSortOrders: readRoomSortOrders(),
    /** Room list layout (Appearance); per account. */
    roomListStyle: readRoomListStyle(),
    /** Per-account: see ROOM_PICTURE_SIZES. */
    roomPictureSize: readRoomPictureSize(),
    /** Home's DMs get their own space-bar button (Appearance); per account. */
    splitHomeDms: readAccountBool(
        "splitHomeDms",
        appearance.splitHomeDms ?? false,
    ),
    /** Per-account: no Home button while Home, split from the DMs, has nothing in
     *  it. Default OFF. */
    hideEmptyHome: readAccountBool(
        "hideEmptyHome",
        appearance.hideEmptyHome ?? false,
    ),
    /** Home lists every chat, and a # button the rooms in no space
     *  (Appearance); per account. */
    homeShowsAllRooms: readAccountBool(
        "homeShowsAllRooms",
        appearance.homeShowsAllRooms ?? false,
    ),
    /** Muted rooms show no unread dot (Appearance); per account. */
    hideMutedUnread: readAccountBool("hideMutedUnread", false),
    /** Single-clicking a space or Home in the space bar shows its overview
     *  instead of opening a room (Appearance); per account. */
    spaceClickOverview: readAccountBool(
        "spaceClickOverview",
        appearance.spaceClickOverview ?? false,
    ),
    /** The presence status_msg we last mirrored our profile status into. A
     *  presence update without a status_msg clears it on some servers, so it
     *  is re-sent with every presence change. */
    ownStatusMessage: readAccountString("ownStatusMessage") ?? "",
    /** Voice: preferred devices (null = system default). Preferences, not
     *  bindings — resolved against the live device list at each use. */
    audioInputDeviceId: readAccountDeviceId("audioInputDeviceId"),
    audioOutputDeviceId: readAccountDeviceId("audioOutputDeviceId"),
    videoInputDeviceId: readAccountDeviceId("videoInputDeviceId"),
    /** Master volume for remote call audio (0..1). */
    callOutputVolume: readAccountNumber("callOutputVolume", 1),
    /** Which suppressor cleans up the user's own mic; see
     *  $lib/utils/noiseSuppressionMode. Falls back to the legacy boolean. */
    noiseSuppressionMode: normalizeNoiseSuppressionMode(
        readAccountString("noiseSuppressionMode"),
        readAccountBool("noiseSuppression", true),
    ),
    echoCancellation: readAccountBool("echoCancellation", true),
    /** GPU acceleration, per noise suppression mode the user has set it for
     *  (others use noiseSuppressionGpuDefault); read it through
     *  noiseSuppressionUsesGpu. */
    noiseSuppressionGpu: normalizeNoiseSuppressionGpu(
        readAccountString("noiseSuppressionGpuByMode"),
    ),
    /** Which AGC levels the user's own mic; see $lib/utils/micGainMode.
     *  Falls back to the legacy autoGainControl boolean. */
    micGainMode: normalizeMicGainMode(
        readAccountString("micGainMode"),
        readAccountBool("autoGainControl", true),
    ),
    /** Debug: run the pause gate after the noise model (off by default; see
     *  $lib/audio/pauseGate). */
    micPauseGate: readAccountBool("micPauseGate", false),
    /** Debug: most DeepFilterNet3 may take off any part of the signal, in dB
     *  ($lib/utils/micProcessing normalizes the stored value). */
    dfAttenuationDb: normalizeAttenuationDb(
        readAccountString("dfAttenuationDb"),
    ),
    /** Debug: shortest gap, in ms, between one sender's soundboard sounds. */
    soundIntervalMs: readSoundInterval(),
    /** Even out how loud each remote speaker plays (receive side). */
    normalizeCallAudio: readAccountBool("normalizeCallAudio", false),
    /** Even out how loud soundboard clips play in calls (receive side). */
    normalizeSoundboard: readAccountBool("normalizeSoundboard", true),
    /** Cut the speech band out of screen-share sound so voices stay clear
     *  over it (receive side, utils/shareVocalCut). */
    shareVocalCut: readAccountBool("shareVocalCut", false),
    /** ...only while someone in the call is talking. */
    shareVocalCutOnlyTalking: readAccountBool("shareVocalCutOnlyTalking", true),
    /** Mirror the local camera self-view (horizontal flip). Local display
     *  only — remote participants always see you un-mirrored. */
    mirrorCamera: readAccountBool("mirrorCamera", true),
    cameraDisabled: readAccountBool("cameraDisabled", false),
    ignoreCodecSupport: readAccountBool("ignoreCodecSupport", false),
    /** Get GPU H.264 encoding from servers that answer with Constrained
     *  Baseline (utils/h264Profile); Settings > Debug turns it off. */
    h264ProfileFix: readAccountBool("h264ProfileFix", true),
    /** Push to talk on/off. It only takes effect while a key is bound. */
    pushToTalk: readAccountBool("pushToTalk", true),
    /** Include system/tab audio when screen sharing. */
    shareSystemAudio: readAccountBool("shareSystemAudio", true),
    /** Windows desktop: capture and encode a shared window or screen in the
     *  native helper, not in Chromium (matrix/call/nativeShare). Only the
     *  Windows desktop app offers it. */
    nativeScreenShare: readAccountBool("nativeScreenShare", true),
    /** Windows desktop: window shares also use OBS Studio's game-capture hook
     *  files (electron/obsHook.cjs), downloaded when this is turned on. Off by
     *  default. */
    obsGameCapture: readAccountBool("obsGameCapture", false),
    /** Device-global (Windows 10 desktop): window shares capture with GDI, which
     *  draws no capture border, instead of Windows Graphics Capture. Uses more
     *  CPU and adds a little delay. Off by default. Deliberately device-global
     *  (readBool/writeBool): it follows this PC's OS, not the account. */
    borderlessWindowCapture: readBool("borderlessWindowCapture", false),
    /** Screen-share capture target, applied when a share starts (a mid-share
     *  change would re-prompt the OS picker). Stored as strings for the
     *  <select>s; fps is parsed to a number at the call site. */
    screenShareResolution: readAccountString("screenShareResolution") ?? "1080",
    /** Extra playout delay for screens shared TO us, in ms (0 = the
     *  browser's own low-latency choice). Trades latency for smoothness
     *  when the connection's jitter would otherwise show as rubber-banding. */
    shareSmoothingMs: readShareSmoothing(),
    screenShareFps: readAccountString("screenShareFps") ?? "30",
    /** Screen-share bitrate cap (bits/sec), picked apart from resolution and
     *  fps; 0 is automatic, no cap (utils/screenShareBitrate). */
    screenShareBitrate: readScreenShareBitrate(),
    /** Video codecs this device lists but can't show (set by the user, or by
     *  a stream that arrived and never decoded). Left out of what it tells
     *  the call it can watch (utils/videoCodecs). */
    blockedDecodeCodecs: readBlockedDecodeCodecs(),
    /** Upload speed typed in by the user (bits/sec; 0 = measure it), which
     *  stands in for the estimate when capping the bitrate slider. */
    uploadSpeedOverride: readUploadSpeedOverride(),
    /** Codec for the camera and screen share we send. Anyone in the call who
     *  can't decode it gets an H.264 backup stream (utils/videoCodecs). */
    callVideoCodec: normalizeCallVideoCodec(
        readAccountString("callVideoCodec"),
    ),
    /** Ask the SFU for video sized to the tile showing it, and pause video
     *  that isn't on screen (LiveKit adaptiveStream). Read at join. */
    adaptiveStream: readAccountBool("adaptiveStream", true),
    /** Peer-to-peer calls (MSC4575) only through the homeserver's TURN
     *  server, so the others see its address instead of ours. Read when a
     *  connection is made. */
    meshRelayOnly: readAccountBool("meshRelayOnly", false),
    /** When the homeserver offers no TURN/STUN server: let peer-to-peer
     *  calls ask a public STUN server (meshPolicy PUBLIC_STUN_URL) for our
     *  public address. Off until the user says yes. */
    meshPublicStun: readAccountBool("meshPublicStun", false),
    callSoundsEnabled: readAccountBool("callSoundsEnabled", true),
    callSoundsVolume: readAccountNumber("callSoundsVolume", 0.5),
    /** Play the join sound others chose (on their call membership) instead
     *  of the default blip. */
    customJoinSounds: readAccountBool("customJoinSounds", true),
    /** Ring for incoming DM calls. Deliberately independent of
     *  callSoundsEnabled: "no join/leave blips" and "never ring me" are
     *  different wishes. */
    ringEnabled: readAccountBool("ringEnabled", true),
    ringVolume: readAccountNumber("ringVolume", 1),
    /** The ringtone: "" for the built-in tone, or a plugin's `plugin:<id>:<ringtone>`
     *  (see audio/ringtoneChoice.ts). */
    ringtone: readAccountString("ringtone") ?? "",
    /** Per-user call volume/mute, keyed by user id. */
    participantAudio: parseAudioMap(readAccountString("participantAudio")),
    /** Theme color presets (synced; see adoptPresetCollection). */
    themePresets: bootPresets.presets,
    /** Deleted preset name -> deletion time (ms). Synced with the presets. */
    themePresetTombstones: bootPresets.tombstones,
    /** Active theme preset name. */
    activePreset: initialActivePreset,
});

/** The active base theme (dark/light/amoled), derived from activePreset. */
export function activeBase(): ThemeBase {
    return resolveActivePreset(
        settingsState.activePreset,
        settingsState.themePresets,
    ).base;
}

/** COMPAT SHIM: Get just the colors from a preset by name. A name that is not
 * a preset gets the default preset's (none, unless the deployment set one).
 * Use this in components that were written for the old colors-only themePresets. */
export function getPresetColors(name: string): ThemeColors {
    return resolveActivePreset(name, settingsState.themePresets).colors;
}

// Boot apply: reflect the stored reduce-motion preference onto the root
// element so CSS suppression is live before first paint, not only after a
// toggle. The OS media query works independently of this attribute.
applyReduceMotion(settingsState.reduceMotion);
applyStreamerMode(settingsState.streamerMode);
if (settingsState.hideFromCapture) setCaptureProtection(true);

// Boot apply: turn spellcheck off globally for text fields that don't set
// their own attribute. The message editors set theirs explicitly.
applySpellCheck(settingsState.spellCheckEnabled);

// Boot apply: reflect the stored interface + message text scales and font onto
// the root so the UI is sized/styled before first paint, mirroring applyReduceMotion.
applyInterfaceScale(settingsState.interfaceScale);
applyMessageTextScale(settingsState.messageTextScale);
applyMessageFont(settingsState.messageFont);
// Apply the active preset (base + colors) and layer its theme font over the
// message font set above.
reapplyActivePreset();

// Boot apply: register the uploaded custom font (if any) from IndexedDB, then
// re-apply the font var so a "custom" selection paints with real glyphs once
// the FontFace is live. A missing/corrupt blob deselects to the system default
// — a dangling "custom" selection must never stick. Fire-and-forget: async
// registration cannot block first paint (the var is already set synchronously
// above; the browser swaps glyphs in when the FontFace resolves).
export async function initCustomFont(): Promise<void> {
    if (typeof document === "undefined") return;
    if (!settingsState.customFontName) {
        // No custom slot: a stale "custom" selection (e.g. hand-edited or
        // partially restored localStorage) must not stick with no matching
        // picker option — deselect to the system default.
        if (settingsState.messageFont === "custom") {
            settingsState.messageFont = "system";
            writeString("messageFont", "system");
            applyMessageFont("system");
        }
        return;
    }
    const rec = await getStoredFont();
    const registered = rec ? await registerCustomFontFace(rec.data) : false;
    if (registered) {
        if (settingsState.messageFont === "custom") applyMessageFont("custom");
        return;
    }
    // Missing or corrupt: clear the slot and deselect any "custom" choice.
    unregisterCustomFontFace();
    settingsState.customFontName = null;
    writeString("customFontName", "");
    if (settingsState.messageFont === "custom") {
        settingsState.messageFont = "system";
        writeString("messageFont", "system");
        applyMessageFont("system");
    }
}
void initCustomFont();

/** Apply the active preset's theme font (or remove it). The bytes are fetched
 *  by the loader registered from the app shell; until then nothing is applied. */
function syncActiveThemeFont(): void {
    const resolved = resolveActivePreset(
        settingsState.activePreset,
        settingsState.themePresets,
    );
    syncThemeFont(resolved.font ?? null);
}

/** Returns the colors for the active preset, or null if none is active or it has no overrides. */
export function activePresetColors(): ThemeColors | null {
    const resolved = resolveActivePreset(
        settingsState.activePreset,
        settingsState.themePresets,
    );
    if (!resolved.colors || Object.keys(resolved.colors).length === 0)
        return null;
    return resolved.colors;
}

// ── Customization sync ──────────────────────────────────────────────────
// The transport registers a listener here at app mount. Inverting the
// dependency this way is deliberate: matrix/client already imports this
// store, so importing the client from here would close a module cycle.
// Until a listener is registered (e.g. before login) changes stay local.

let customizationListener: (() => void) | null = null;

export function setCustomizationListener(cb: (() => void) | null): void {
    customizationListener = cb;
}

function customizationChanged(): void {
    customizationListener?.();
}

/** Whether a setting is showing the deployment's default rather than the
 *  user's choice. A synced value is stored too, so nothing stored means that
 *  neither this device nor the account has one. */
function isDeploymentDefault(key: keyof ClientCustomization): boolean {
    if (key === "theme")
        return !!deploymentTheme && !settingsState.activePreset;
    return (
        (key in appearance || key in deploymentSettings) &&
        readString(key) === null
    );
}

/** The Customization panel's settings, in account-data wire form. The
 *  deployment's defaults are left out: they are not the user's choices, so
 *  they must not follow the account to other clients. */
export function customizationSnapshot(): ClientCustomization {
    const snapshot: ClientCustomization = {
        theme: settingsState.theme,
        timeClock: settingsState.timeClock,
        dateStyle: settingsState.dateStyle,
        customDatePattern: settingsState.customDatePattern,
        alwaysAbsolute: settingsState.alwaysAbsolute,
        gifDefaultTab: settingsState.gifDefaultTab,
        keepSidebarOpen: settingsState.keepSidebarOpen,
        showMatrixIds: settingsState.showMatrixIds,
        rightAlignOwnBubbles: settingsState.rightAlignOwnBubbles,
        bubbleAllMessages: settingsState.bubbleAllMessages,
        floatingComposer: settingsState.floatingComposer,
        hideEmojiCodes: settingsState.hideEmojiCodes,
        highlightMentions: settingsState.highlightMentions,
        showNameColours: settingsState.showNameColours,
        showJoinEvents: settingsState.showJoinEvents,
        hideReadOnlyJoins: settingsState.hideReadOnlyJoins,
        showLeaveEvents: settingsState.showLeaveEvents,
        shareCallStatus: settingsState.shareCallStatus,
        themePresets: Object.fromEntries(
            Object.entries(settingsState.themePresets).map(([k, v]) => [
                k,
                { ...v },
            ]),
        ),
        themePresetTombstones: { ...settingsState.themePresetTombstones },
        activePreset: settingsState.activePreset,
    };
    for (const key of Object.keys(snapshot) as (keyof ClientCustomization)[]) {
        if (isDeploymentDefault(key)) delete snapshot[key];
    }
    return snapshot;
}

/** This device's preset collection (presets and tombstones), as merged. */
export function presetCollection(): PresetCollection {
    return {
        presets: settingsState.themePresets,
        tombstones: settingsState.themePresetTombstones,
    };
}

/**
 * Combine the remote preset collection into this device's, never replacing
 * either side. Presets only this device has survive; a preset deleted
 * elsewhere is removed here unless it was saved after the deletion.
 */
export function mergeRemotePresets(remote: PresetCollection): void {
    adoptPresetCollection(mergeThemePresets(presetCollection(), remote));
}

/** Store a collection as this device's, and cache it for the account. Applies
 *  the active preset again only if its resolved look changed. Warns once when
 *  a remote deletion removed the active preset. Does not notify the transport. */
function adoptPresetCollection(next: PresetCollection): void {
    const active = settingsState.activePreset;
    const before = canonicalJson(
        resolveActivePreset(active, settingsState.themePresets),
    );
    const removedActive =
        active !== "" &&
        settingsState.themePresets[active] !== undefined &&
        next.presets[active] === undefined &&
        next.tombstones[active] !== undefined;

    commitPresetCollection(next);

    if (
        canonicalJson(
            resolveActivePreset(active, settingsState.themePresets),
        ) !== before
    ) {
        reapplyActivePreset();
    }
    if (removedActive) {
        showToast(t("settings.themePresetRemovedRemotely", { name: active }), {
            tone: "accent",
        });
    }
}

/** Set the in-memory collection (capped) and write it to the account cache.
 *  Does not notify the transport: callers decide whether to sync. */
function commitPresetCollection(next: PresetCollection): void {
    const fontsBefore = presetFontMxcs(
        Object.values(settingsState.themePresets),
    );
    settingsState.themePresets = capPresets(next.presets);
    settingsState.themePresetTombstones = next.tombstones;
    persistPresetCache();
    evictUnusedThemeFonts(fontsBefore);
}

/** Drop the cached bytes of fonts the presets no longer use: a preset that
 *  carried one was deleted (here or on another device) or its font replaced.
 *  A font still used by another signed-in account's presets on this device
 *  is kept, since the cache is shared by every account. */
function evictUnusedThemeFonts(fontsBefore: Set<string>): void {
    if (fontsBefore.size === 0) return;
    const fontsAfter = presetFontMxcs(
        Object.values(settingsState.themePresets),
    );
    const current = currentUserIdOrActive();
    const keep = new Set<string>();
    for (const { userId } of accountsState.registry.accounts) {
        if (userId === current) continue;
        for (const mxc of cachedPresetFontMxcs(userId)) keep.add(mxc);
    }
    void evictThemeFonts(droppedThemeFonts(fontsBefore, fontsAfter, keep));
}

/** The font mxcs in another account's cached presets. Reads the scoped key
 *  directly: readScoped would adopt the legacy bare key for that account. */
function cachedPresetFontMxcs(userId: string): Set<string> {
    try {
        const raw = localStorage.getItem(scopedKey(THEME_PRESETS_KEY, userId));
        const parsed: unknown = JSON.parse(raw ?? "{}");
        if (!parsed || typeof parsed !== "object") return new Set();
        return presetFontMxcs(
            Object.values(parsed as Record<string, unknown>).map((p) => ({
                font:
                    p && typeof p === "object"
                        ? sanitizeThemeFont((p as { font?: unknown }).font)
                        : undefined,
            })),
        );
    } catch {
        return new Set();
    }
}

function persistPresetCache(): void {
    const userId = auth.userId;
    if (!userId) return;
    writeScoped(
        THEME_PRESETS_KEY,
        userId,
        JSON.stringify(settingsState.themePresets),
    );
    writeScoped(
        THEME_TOMBSTONES_KEY,
        userId,
        JSON.stringify(settingsState.themePresetTombstones),
    );
}

/** Re-resolve the active preset and apply it, using the stored presets. */
function reapplyActivePreset(): void {
    const resolved = resolveActivePreset(
        settingsState.activePreset,
        settingsState.themePresets,
    );
    const userId = currentUserIdOrActive();
    const colors =
        Object.keys(resolved.colors).length === 0 ? null : resolved.colors;
    writeScoped(THEME_BASE_KEY, userId, resolved.base);
    writeScoped(THEME_VARS_KEY, userId, themeColorsToCssText(colors));
    if (userId) {
        try {
            localStorage.removeItem(THEME_BASE_KEY);
            localStorage.removeItem(THEME_VARS_KEY);
        } catch {
            // ignore (private mode)
        }
    }
    applyPreset(resolved.base as Theme, colors);
    applyThemePresetCss(resolved.css);
    syncActiveThemeFont();
}

/**
 * Apply the active preset's CSS, or remove it. Sanitised again here (the
 * stored copy was already, but a preset may come from anywhere). Off under
 * ?nocustomcss, the escape hatch for a rule that locks the app.
 */
function applyThemePresetCss(css: string | undefined): void {
    const safe = customCssBlockedByUrl() ? "" : sanitizeThemeCss(css);
    setStyleSheet("zam-theme", safe);
}

/** Device-wide custom CSS the settings box used to write. Kept in localStorage
 *  as a backup; read only by the one-time move below. */
const LEGACY_CUSTOM_CSS_KEY = "customCss";
const LEGACY_CUSTOM_CSS_ENABLED_KEY = "customCssEnabled";
const CUSTOM_CSS_MIGRATED_KEY = "customCssMigrated";

/**
 * Move the retired global custom CSS into this account's theme CSS, once per
 * account. Runs after the account's presets are loaded. The old key is never
 * deleted, so it stays as a backup.
 */
function migrateLegacyCustomCss(): void {
    if (!auth.userId) return;
    if (readAccountString(CUSTOM_CSS_MIGRATED_KEY) !== null) return;
    writeAccountString(CUSTOM_CSS_MIGRATED_KEY, "1");

    let oldCss: string | null = null;
    try {
        oldCss = localStorage.getItem(STORAGE_PREFIX + LEGACY_CUSTOM_CSS_KEY);
    } catch {
        oldCss = null;
    }
    const plan = planThemeCssMigration({
        oldCss,
        enabled: readBool(LEGACY_CUSTOM_CSS_ENABLED_KEY, true),
        activePreset: settingsState.activePreset,
        presets: settingsState.themePresets,
        newThemeName: t("themeCss.migratedName"),
    });

    if (plan.kind === "none") return;
    if (plan.kind === "dropped") {
        showToast(t("themeCss.migrateDropped"));
        return;
    }
    if (plan.kind === "tooLarge") {
        showToast(t("themeCss.migrateTooLarge"));
        return;
    }

    const name = plan.name;
    if (plan.kind === "update") {
        const preset = settingsState.themePresets[name];
        saveCustomPreset(name, preset.base, preset.colors, undefined, plan.css);
    } else if (!plan.reuse) {
        saveCustomPreset(name, plan.base, {}, undefined, plan.css);
    }
    if (plan.kind === "create") setActivePreset(name);

    showToast(
        t(plan.partly ? "themeCss.migratedPartly" : "themeCss.migrated", {
            name,
        }),
        { tone: "accent" },
    );
}

/**
 * A stamp for a save or delete of `name` that is newer than the preset as it
 * stands and than any tombstone, so the change wins the merge even if this
 * device's clock is behind.
 */
function nextPresetStamp(name: string): number {
    let floor = settingsState.themePresetTombstones[name] ?? 0;
    const existing = settingsState.themePresets[name];
    if (existing) floor = Math.max(floor, presetStamp(existing));
    return Math.max(Date.now(), floor + 1);
}

/** Remove a preset locally and tombstone it so the deletion syncs. */
function removePresetLocally(name: string): void {
    const presets = { ...settingsState.themePresets };
    delete presets[name];
    commitPresetCollection({
        presets,
        tombstones: {
            ...settingsState.themePresetTombstones,
            [name]: nextPresetStamp(name),
        },
    });
}

/** Store a preset locally with a fresh stamp, clearing any tombstone for it. */
function savePresetLocally(name: string, preset: CustomPreset): void {
    const tombstones = { ...settingsState.themePresetTombstones };
    delete tombstones[name];
    commitPresetCollection({
        presets: {
            ...settingsState.themePresets,
            [name]: { ...preset, updatedAt: nextPresetStamp(name) },
        },
        tombstones,
    });
}

/** Load the cached preset collection and active preset for the current account, as the boot read does. */
export function reloadPresetCache(): void {
    const userId = currentUserIdOrActive();
    const next = readPresetCollection(userId);
    settingsState.themePresets = next.presets;
    settingsState.themePresetTombstones = next.tombstones;
    settingsState.activePreset = readActivePreset(userId);
    reapplyActivePreset();
}

/**
 * Adopt customization settings from account data, normalizing each field the
 * same way a local read would. Writes state and the localStorage cache
 * directly rather than calling the setters, so applying a remote update does
 * not notify the transport and bounce straight back to the server. Omitted
 * fields keep their current value.
 */
export function applyCustomization(c: ClientCustomization): void {
    // Legacy theme field, from a build without presets. A build with them
    // writes activePreset too, empty when the user has not picked a theme.
    if (
        c.theme !== undefined &&
        c.activePreset === undefined &&
        !settingsState.activePreset
    ) {
        const migrated = migrateThemeToPresetName(c.theme);
        settingsState.activePreset = migrated;
        writeScoped(ACTIVE_PRESET_KEY, currentUserIdOrActive(), migrated);
        reapplyActivePreset();
    }
    if (c.timeClock !== undefined) {
        settingsState.timeClock = normalizeTimeClock(c.timeClock);
        writeString("timeClock", settingsState.timeClock);
    }
    if (c.dateStyle !== undefined) {
        settingsState.dateStyle = normalizeDateStyle(c.dateStyle);
        writeString("dateStyle", settingsState.dateStyle);
    }
    // Mirrors the guard in the settings UI: a pattern date-fns rejects would
    // blank every timestamp in the app, so never adopt one off the wire.
    if (
        c.customDatePattern &&
        previewDatePattern(c.customDatePattern) !== null
    ) {
        settingsState.customDatePattern = c.customDatePattern;
        writeString("customDatePattern", c.customDatePattern);
    }
    if (c.alwaysAbsolute !== undefined) {
        settingsState.alwaysAbsolute = c.alwaysAbsolute;
        writeBool("alwaysAbsolute", c.alwaysAbsolute);
    }
    if (c.showMatrixIds !== undefined) {
        settingsState.showMatrixIds = c.showMatrixIds;
        writeBool("showMatrixIds", c.showMatrixIds);
    }
    if (c.shareCallStatus !== undefined) {
        settingsState.shareCallStatus = c.shareCallStatus;
        writeBool("shareCallStatus", c.shareCallStatus);
    }
    if (c.showNameColours !== undefined) {
        settingsState.showNameColours = c.showNameColours;
        writeBool("showNameColours", c.showNameColours);
    }
    if (c.showJoinEvents !== undefined) {
        settingsState.showJoinEvents = c.showJoinEvents;
        writeBool("showJoinEvents", c.showJoinEvents);
    }
    if (c.hideReadOnlyJoins !== undefined) {
        settingsState.hideReadOnlyJoins = c.hideReadOnlyJoins;
        writeBool("hideReadOnlyJoins", c.hideReadOnlyJoins);
    }
    if (c.showLeaveEvents !== undefined) {
        settingsState.showLeaveEvents = c.showLeaveEvents;
        writeBool("showLeaveEvents", c.showLeaveEvents);
    }
    if (c.rightAlignOwnBubbles !== undefined) {
        settingsState.rightAlignOwnBubbles = c.rightAlignOwnBubbles;
        writeBool("rightAlignOwnBubbles", c.rightAlignOwnBubbles);
    }
    if (c.bubbleAllMessages !== undefined) {
        settingsState.bubbleAllMessages = c.bubbleAllMessages;
        writeBool("bubbleAllMessages", c.bubbleAllMessages);
    }
    if (c.floatingComposer !== undefined) {
        settingsState.floatingComposer = c.floatingComposer;
        writeBool("floatingComposer", c.floatingComposer);
    }
    if (c.hideEmojiCodes !== undefined) {
        settingsState.hideEmojiCodes = c.hideEmojiCodes;
        writeBool("hideEmojiCodes", c.hideEmojiCodes);
    }
    if (c.highlightMentions !== undefined) {
        settingsState.highlightMentions = c.highlightMentions;
        writeBool("highlightMentions", c.highlightMentions);
    }
    if (c.gifDefaultTab !== undefined) {
        settingsState.gifDefaultTab = normalizeGifTab(c.gifDefaultTab);
        writeString("gifDefaultTab", settingsState.gifDefaultTab);
    }
    if (c.keepSidebarOpen !== undefined) {
        settingsState.keepSidebarOpen = c.keepSidebarOpen;
        writeBool("keepSidebarOpen", c.keepSidebarOpen);
    }
    // Presets are not taken here: mergeRemotePresets combines them with this
    // device's copy, so a pull never discards a preset only this device has.
    if (c.activePreset !== undefined) {
        settingsState.activePreset = c.activePreset;
        writeScoped(ACTIVE_PRESET_KEY, currentUserIdOrActive(), c.activePreset);
        reapplyActivePreset();
    }
}

/** Reload settings whose meaning belongs to the active Matrix account. */
export function reloadAccountSettings(): void {
    reloadPresetCache();
    migrateLegacyCustomCss();
    settingsState.privateReadReceipts = readAccountBool(
        "privateReadReceipts",
        false,
    );
    settingsState.receiptOverrides = parseReceiptOverrides(
        readAccountString("receiptOverrides"),
    );
    settingsState.sendTypingIndicators = readAccountBool(
        "sendTypingIndicators",
        true,
    );
    settingsState.editHistoryMode = readEditHistoryModeForAccount();
    settingsState.encryptNewDms = readAccountBool(
        "encryptNewDms",
        DEFAULT_ENCRYPT_DMS,
    );
    settingsState.activeSessionGraceMs = normalizeGraceMs(
        readAccountString("activeSessionGraceMs"),
    );
    settingsState.sendToVerifiedOnly = readAccountBool(
        "sendToVerifiedOnly",
        false,
    );
    settingsState.excludeInsecureDevices = readAccountBool(
        "excludeInsecureDevices",
        false,
    );
    settingsState.ownPresence = readPresence("ownPresence", "online");
    settingsState.presenceUnsupported = false;
    settingsState.shareProfilePresence = readAccountBool(
        "shareProfilePresence",
        false,
    );
    settingsState.doNotDisturb = readAccountBool("doNotDisturb", false);
    settingsState.dmSortOrder = readDmSortOrder();
    settingsState.roomSortOrders = readRoomSortOrders();
    settingsState.roomListStyle = readRoomListStyle();
    settingsState.roomPictureSize = readRoomPictureSize();
    settingsState.splitHomeDms = readAccountBool(
        "splitHomeDms",
        appearance.splitHomeDms ?? false,
    );
    ((settingsState.hideEmptyHome = readAccountBool(
        "hideEmptyHome",
        appearance.hideEmptyHome ?? false,
    )),
        (settingsState.homeShowsAllRooms = readAccountBool(
            "homeShowsAllRooms",
            appearance.homeShowsAllRooms ?? false,
        )));
    settingsState.hideMutedUnread = readAccountBool("hideMutedUnread", false);
    settingsState.spaceClickOverview = readAccountBool(
        "spaceClickOverview",
        appearance.spaceClickOverview ?? false,
    );
    settingsState.ownStatusMessage =
        readAccountString("ownStatusMessage") ?? "";
    settingsState.audioInputDeviceId =
        readAccountDeviceId("audioInputDeviceId");
    settingsState.audioOutputDeviceId = readAccountDeviceId(
        "audioOutputDeviceId",
    );
    settingsState.videoInputDeviceId =
        readAccountDeviceId("videoInputDeviceId");
    settingsState.callOutputVolume = readAccountNumber("callOutputVolume", 1);
    settingsState.noiseSuppressionMode = normalizeNoiseSuppressionMode(
        readAccountString("noiseSuppressionMode"),
        readAccountBool("noiseSuppression", true),
    );
    settingsState.echoCancellation = readAccountBool("echoCancellation", true);
    settingsState.micGainMode = normalizeMicGainMode(
        readAccountString("micGainMode"),
        readAccountBool("autoGainControl", true),
    );
    settingsState.micPauseGate = readAccountBool("micPauseGate", false);
    settingsState.soundIntervalMs = readSoundInterval();
    settingsState.noiseSuppressionGpu = normalizeNoiseSuppressionGpu(
        readAccountString("noiseSuppressionGpuByMode"),
    );
    settingsState.dfAttenuationDb = normalizeAttenuationDb(
        readAccountString("dfAttenuationDb"),
    );
    settingsState.normalizeCallAudio = readAccountBool(
        "normalizeCallAudio",
        false,
    );
    settingsState.normalizeSoundboard = readAccountBool(
        "normalizeSoundboard",
        true,
    );
    settingsState.shareVocalCut = readAccountBool("shareVocalCut", false);
    settingsState.shareVocalCutOnlyTalking = readAccountBool(
        "shareVocalCutOnlyTalking",
        true,
    );
    settingsState.mirrorCamera = readAccountBool("mirrorCamera", true);
    settingsState.cameraDisabled = readAccountBool("cameraDisabled", false);
    settingsState.ignoreCodecSupport = readAccountBool(
        "ignoreCodecSupport",
        false,
    );
    settingsState.h264ProfileFix = readAccountBool("h264ProfileFix", true);
    settingsState.pushToTalk = readAccountBool("pushToTalk", true);
    settingsState.shareSystemAudio = readAccountBool("shareSystemAudio", true);
    settingsState.nativeScreenShare = readAccountBool(
        "nativeScreenShare",
        true,
    );
    settingsState.obsGameCapture = readAccountBool("obsGameCapture", false);
    settingsState.shareSmoothingMs = readShareSmoothing();
    settingsState.screenShareResolution =
        readAccountString("screenShareResolution") ?? "1080";
    settingsState.screenShareFps = readAccountString("screenShareFps") ?? "30";
    settingsState.screenShareBitrate = readScreenShareBitrate();
    settingsState.uploadSpeedOverride = readUploadSpeedOverride();
    settingsState.blockedDecodeCodecs = readBlockedDecodeCodecs();
    settingsState.callVideoCodec = normalizeCallVideoCodec(
        readAccountString("callVideoCodec"),
    );
    settingsState.adaptiveStream = readAccountBool("adaptiveStream", true);
    settingsState.meshRelayOnly = readAccountBool("meshRelayOnly", false);
    settingsState.meshPublicStun = readAccountBool("meshPublicStun", false);
    settingsState.callSoundsEnabled = readAccountBool(
        "callSoundsEnabled",
        true,
    );
    settingsState.callSoundsVolume = readAccountNumber("callSoundsVolume", 0.5);
    settingsState.customJoinSounds = readAccountBool("customJoinSounds", true);
    settingsState.ringEnabled = readAccountBool("ringEnabled", true);
    settingsState.stickyCallMembership = readAccountBool(
        "stickyCallMembership",
        false,
    );
    settingsState.ringVolume = readAccountNumber("ringVolume", 1);
    settingsState.ringtone = readAccountString("ringtone") ?? "";
    settingsState.participantAudio = parseAudioMap(
        readAccountString("participantAudio"),
    );
}

/** COMPAT SHIM: Legacy theme setter. Now switches to the matching built-in preset.
 * setTheme("dark") → activate "Default Dark", etc. */
export function setTheme(value: Theme): void {
    const presetName = migrateThemeToPresetName(value);
    setActivePreset(presetName);
}

export function setTimeClock(value: TimeClock): void {
    settingsState.timeClock = value;
    writeString("timeClock", value);
    customizationChanged();
}

export function setDateStyle(value: DateStyle): void {
    settingsState.dateStyle = value;
    writeString("dateStyle", value);
    customizationChanged();
}

export function setDiscordRefreshServiceUrl(value: string): void {
    settingsState.discordRefreshServiceUrl = value.trim();
    writeString(
        "discordRefreshServiceUrl",
        settingsState.discordRefreshServiceUrl,
    );
}

export function setGifSite(value: GifSite): void {
    settingsState.gifSite = value;
    writeString("gifSite", value);
}

export function setGifDefaultTab(value: GifTab): void {
    settingsState.gifDefaultTab = value;
    writeString("gifDefaultTab", value);
    customizationChanged();
}

export function setCustomDatePattern(value: string): void {
    settingsState.customDatePattern = value;
    writeString("customDatePattern", value);
    customizationChanged();
}

export function setAlwaysAbsolute(value: boolean): void {
    settingsState.alwaysAbsolute = value;
    writeBool("alwaysAbsolute", value);
    customizationChanged();
}

export function setShowMatrixIds(value: boolean): void {
    settingsState.showMatrixIds = value;
    writeBool("showMatrixIds", value);
    customizationChanged();
}

export function setShareCallStatus(value: boolean): void {
    settingsState.shareCallStatus = value;
    writeBool("shareCallStatus", value);
    customizationChanged();
}

export function setShowNameColours(value: boolean): void {
    settingsState.showNameColours = value;
    writeBool("showNameColours", value);
    customizationChanged();
}

export function setBubbleAllMessages(value: boolean): void {
    settingsState.bubbleAllMessages = value;
    writeBool("bubbleAllMessages", value);
    customizationChanged();
}

export function setFloatingComposer(value: boolean): void {
    settingsState.floatingComposer = value;
    writeBool("floatingComposer", value);
    customizationChanged();
}

export function setHideEmojiCodes(value: boolean): void {
    settingsState.hideEmojiCodes = value;
    writeBool("hideEmojiCodes", value);
    customizationChanged();
}

export function setHighlightMentions(value: boolean): void {
    settingsState.highlightMentions = value;
    writeBool("highlightMentions", value);
    customizationChanged();
}

export function setRightAlignOwnBubbles(value: boolean): void {
    settingsState.rightAlignOwnBubbles = value;
    writeBool("rightAlignOwnBubbles", value);
    customizationChanged();
}

export function setShowJoinEvents(value: boolean): void {
    settingsState.showJoinEvents = value;
    writeBool("showJoinEvents", value);
}

export function setHideReadOnlyJoins(value: boolean): void {
    settingsState.hideReadOnlyJoins = value;
    writeBool("hideReadOnlyJoins", value);
}

export function setShowLeaveEvents(value: boolean): void {
    settingsState.showLeaveEvents = value;
    writeBool("showLeaveEvents", value);
}

export function setShowAllEvents(value: boolean): void {
    settingsState.showAllEvents = value;
    writeBool("showAllEvents", value);
}

export function setOrderHints(value: boolean): void {
    settingsState.orderHints = value;
    writeBool("orderHints", value);
}

export function setStickyCallMembership(value: boolean): void {
    settingsState.stickyCallMembership = value;
    writeAccountBool("stickyCallMembership", value);
}

export function setAutoUpdateEnabled(value: boolean): void {
    settingsState.autoUpdateEnabled = value;
    writeBool("autoUpdateEnabled", value);
}

export function setAutoUpdateOnMetered(value: boolean): void {
    settingsState.autoUpdateOnMetered = value;
    writeBool("autoUpdateOnMetered", value);
}

export function setUpdateNagDisabled(value: boolean): void {
    settingsState.updateNagDisabled = value;
    writeBool("updateNagDisabled", value);
}

export function setMinimizeToTrayOnClose(value: boolean): void {
    settingsState.minimizeToTrayOnClose = value;
    writeBool("minimizeToTrayOnClose", value);
}

export function setRichPresenceEnabled(value: boolean): void {
    settingsState.richPresenceEnabled = value;
    writeBool("richPresenceEnabled", value);
}

export function setRichPresenceArrpc(value: boolean): void {
    settingsState.richPresenceArrpc = value;
    writeBool("richPresenceArrpc", value);
}

export function setRichPresenceFakeDiscord(value: boolean): void {
    settingsState.richPresenceFakeDiscord = value;
    writeBool("richPresenceFakeDiscord", value);
}

export function setRichPresenceAutoRestartDiscord(value: boolean): void {
    settingsState.richPresenceAutoRestartDiscord = value;
    writeBool("richPresenceAutoRestartDiscord", value);
}

export function setRichPresenceScan(value: boolean): void {
    settingsState.richPresenceScan = value;
    writeBool("richPresenceScan", value);
}

export function setRichPresenceMedia(value: boolean): void {
    settingsState.richPresenceMedia = value;
    writeBool("richPresenceMedia", value);
}

export function setRichPresenceWidgets(value: boolean): void {
    settingsState.richPresenceWidgets = value;
    writeBool("richPresenceWidgets", value);
}

export function setRichPresenceSteam(value: boolean): void {
    settingsState.richPresenceSteam = value;
    writeBool("richPresenceSteam", value);
}

/** Device-local: pictures already uploaded for rich presence, by source
 *  (JSON {key: mxc}), so each is uploaded once. */
export function readRichPresenceImages(): string | null {
    return readString("richPresenceImages");
}

export function writeRichPresenceImages(json: string): void {
    writeString("richPresenceImages", json);
}

/** Device-local: apps seen sending rich presence and whether each may be
 *  shown (JSON; see stores/richPresence.svelte). */
export function readRichPresenceApps(): string | null {
    return readString("richPresenceApps");
}

/** Games the user added by hand (JSON; see stores/richPresence.svelte). */
export function readRichPresenceGames(): string | null {
    return readString("richPresenceGames");
}

export function writeRichPresenceGames(json: string): void {
    writeString("richPresenceGames", json);
}

export function writeRichPresenceApps(json: string): void {
    writeString("richPresenceApps", json);
}

/** Device-local: the app version whose "What's New" the user has already seen.
 *  Bare key via readString/writeString — a per-device acknowledgement, never
 *  synced (a new device gets its own first-run treatment). */
export function getLastSeenVersion(): string | null {
    return readString("lastSeenVersion");
}

export function setLastSeenVersion(version: string): void {
    writeString("lastSeenVersion", version);
}

export function setShowReadReceiptAvatars(value: boolean): void {
    settingsState.showReadReceiptAvatars = value;
    writeBool("showReadReceiptAvatars", value);
}

export function setIndexEncryptedRooms(value: boolean): void {
    settingsState.indexEncryptedRooms = value;
    writeBool("indexEncryptedRooms", value);
}

export function setPauseIndexOnMetered(value: boolean): void {
    settingsState.pauseIndexOnMetered = value;
    writeBool("pauseIndexOnMetered", value);
}

export function setBackgroundHistoryPrefetch(value: boolean): void {
    settingsState.backgroundHistoryPrefetch = value;
    writeBool("backgroundHistoryPrefetch", value);
}

export function setPauseVideoOnScrollOff(value: boolean): void {
    settingsState.pauseVideoOnScrollOff = value;
    writeBool("pauseVideoOnScrollOff", value);
}

export function setAutoplayGifVideos(value: boolean): void {
    settingsState.autoplayGifVideos = value;
    writeBool("autoplayGifVideos", value);
}

export function setFaststartVideos(value: boolean): void {
    settingsState.faststartVideos = value;
    writeBool("faststartVideos", value);
}

export function setProgressiveJpegs(value: boolean): void {
    settingsState.progressiveJpegs = value;
    writeBool("progressiveJpegs", value);
}

export function setDisableGallerySend(value: boolean): void {
    settingsState.disableGallerySend = value;
    writeBool("disableGallerySend", value);
}

/** Set the inline image size limit in MB (0 = none); see oversizedImage. */
export function setImageMaxMegabytes(value: number): void {
    const v = Number.isFinite(value) && value >= 0 ? value : 0;
    settingsState.imageMaxMegabytes = v;
    writeString("imageMaxMegabytes", String(v));
}

/** Set the inline image pixel limit in megapixels (0 = none). */
export function setImageMaxMegapixels(value: number): void {
    const v = Number.isFinite(value) && value >= 0 ? value : 0;
    settingsState.imageMaxMegapixels = v;
    writeString("imageMaxMegapixels", String(v));
}

/** The image limits currently set. Reactive: read inside a $derived. */
export function currentImageLimits(): ImageLimits {
    return imageLimits(
        settingsState.imageMaxMegabytes,
        settingsState.imageMaxMegapixels,
    );
}

export function setNativeMessageMenuOnDesktop(value: boolean): void {
    settingsState.nativeMessageMenuOnDesktop = value;
    writeBool("nativeMessageMenuOnDesktop", value);
}

export function setMatrixUriRoomLinks(value: boolean): void {
    settingsState.matrixUriRoomLinks = value;
    writeBool("matrixUriRoomLinks", value);
}

export function setLowMemoryDecoding(value: boolean): void {
    settingsState.lowMemoryDecoding = value;
    writeBool("lowMemoryDecoding", value);
}

export function setPreUploadAttachments(value: boolean): void {
    settingsState.preUploadAttachments = value;
    writeBool("preUploadAttachments", value);
}

export function setStripMetadata(value: boolean): void {
    settingsState.stripMetadata = value;
    writeBool("stripMetadata", value);
}

export function setRandomizeFileNames(value: boolean): void {
    settingsState.randomizeFileNames = value;
    writeBool("randomizeFileNames", value);
}

export function setGifsAsGifv(value: boolean): void {
    settingsState.gifsAsGifv = value;
    writeBool("gifsAsGifv", value);
}

export function setRecentEmojiCount(value: number): void {
    const n = normalizeRecentEmojiCount(String(value));
    settingsState.recentEmojiCount = n;
    writeString("recentEmojiCount", String(n));
}

export function setQuickReactionCount(value: number): void {
    const n = normalizeQuickReactionCount(String(value));
    settingsState.quickReactionCount = n;
    writeString("quickReactionCount", String(n));
}

export function setHideRecentEmoji(value: boolean): void {
    settingsState.hideRecentEmoji = value;
    writeBool("hideRecentEmoji", value);
}

export function setLightboxFitToScreen(value: boolean): void {
    settingsState.lightboxFitToScreen = value;
    writeBool("lightboxFitToScreen", value);
}

export function setDecodeBlurhash(value: boolean): void {
    settingsState.decodeBlurhash = value;
    writeBool("decodeBlurhash", value);
}

export function setReplyPingDefault(value: boolean): void {
    settingsState.replyPingDefault = value;
    writeBool("replyPingDefault", value);
}

export function setMidiSoundBank(value: MidiSoundBankChoice): void {
    settingsState.midiSoundBank = value;
    writeString("midiSoundBank", value);
}

export function setReduceMotion(value: boolean): void {
    settingsState.reduceMotion = value;
    writeBool("reduceMotion", value);
    applyReduceMotion(value);
}

export function setInterfaceScale(percent: number): void {
    const size = resolveInterfaceScale(percent);
    settingsState.interfaceScale = size;
    writeString("interfaceScale", String(size));
    applyInterfaceScale(size);
}

export function setMessageTextScale(percent: number): void {
    const size = resolveMessageTextScale(percent);
    settingsState.messageTextScale = size;
    writeString("messageTextScale", String(size));
    applyMessageTextScale(size);
}

export function setMessageFont(key: MessageFontKey): void {
    const font = resolveMessageFont(key);
    settingsState.messageFont = font;
    writeString("messageFont", font);
    applyMessageFont(font);
}

/** Upload + register a custom font (single slot). Validates, reads the bytes,
 *  registers the FontFace (rejecting a corrupt file), persists the blob to
 *  IndexedDB, records the display name, and auto-selects the new font. Purely
 *  device-local — never touches the synced customization snapshot. */
export async function uploadCustomFont(
    file: File,
): Promise<{ ok: true } | { ok: false; reason: string }> {
    const v = validateCustomFontFile({ name: file.name, size: file.size });
    if (!v.ok) return { ok: false, reason: v.reason };
    let data: ArrayBuffer;
    try {
        data = await file.arrayBuffer();
    } catch {
        return { ok: false, reason: t("settings.couldNotReadThatFile") };
    }
    const registered = await registerCustomFontFace(data);
    if (!registered)
        return { ok: false, reason: t("settings.thatFileIsnTAValid") };
    const saved = await putStoredFont({
        id: "custom",
        name: v.displayName,
        ext: v.ext,
        data,
        storedAt: Date.now(),
    });
    if (!saved) {
        // registerCustomFontFace replaced the previous face: drop the unsaved
        // one and re-register whatever is still stored. Leave the saved name
        // and selection alone even if the read fails too — IndexedDB may be
        // only briefly unavailable, and the next boot's initCustomFont decides.
        unregisterCustomFontFace();
        const prev = await getStoredFont();
        if (prev && (await registerCustomFontFace(prev.data))) {
            if (settingsState.messageFont === "custom")
                applyMessageFont("custom");
        }
        return { ok: false, reason: t("settings.fontCouldnTBeSavedOn") };
    }
    settingsState.customFontName = v.displayName;
    writeString("customFontName", v.displayName);
    settingsState.messageFont = "custom";
    writeString("messageFont", "custom");
    applyMessageFont("custom");
    return { ok: true };
}

/** Remove the custom font: delete the blob, unregister the FontFace, clear the
 *  name, and deselect if it was the active font. */
export async function removeCustomFont(): Promise<void> {
    await deleteStoredFont();
    unregisterCustomFontFace();
    settingsState.customFontName = null;
    writeString("customFontName", "");
    if (settingsState.messageFont === "custom") {
        settingsState.messageFont = "system";
        writeString("messageFont", "system");
        applyMessageFont("system");
    }
}

export function setHoldToOpenMessageMenu(value: boolean): void {
    settingsState.holdToOpenMessageMenu = value;
    writeBool("holdToOpenMessageMenu", value);
}

export function setBorderlessWindowCapture(value: boolean): void {
    settingsState.borderlessWindowCapture = value;
    writeBool("borderlessWindowCapture", value);
}

export function setSpellCheckEnabled(value: boolean): void {
    settingsState.spellCheckEnabled = value;
    writeBool("spellCheckEnabled", value);
    applySpellCheck(value);
}

export function setLinkPreviewsEnabled(value: boolean): void {
    settingsState.linkPreviewsEnabled = value;
    writeBool("linkPreviewsEnabled", value);
}

export function setSendLinkPreviews(value: boolean): void {
    settingsState.sendLinkPreviews = value;
    writeBool("sendLinkPreviews", value);
}

export function setLinkPreviewMedia(value: LinkPreviewMedia): void {
    const next = normalizeLinkPreviewMedia(value);
    settingsState.linkPreviewMedia = next;
    writeString("linkPreviewMedia", next);
}

export function setGifPickerMedia(value: GifPickerMedia): void {
    const next = normalizeGifPickerMedia(value);
    settingsState.gifPickerMedia = next;
    writeString("gifPickerMedia", next);
}

export function setHideNotificationBody(value: boolean): void {
    settingsState.hideNotificationBody = value;
    writeBool("hideNotificationBody", value);
}

export function setStreamerMode(value: boolean): void {
    settingsState.streamerMode = value;
    writeBool("streamerMode", value);
    applyStreamerMode(value);
}

export function setHideFromCapture(value: boolean): void {
    settingsState.hideFromCapture = value;
    writeBool("hideFromCapture", value);
    setCaptureProtection(value);
}

/** Whether notification text must be withheld: the explicit setting, or
 *  streamer mode. Every notification producer reads this, never the raw flag. */
export function notificationBodyHidden(): boolean {
    return settingsState.hideNotificationBody || settingsState.streamerMode;
}

export function setDeviceNotifications(value: boolean): void {
    settingsState.deviceNotifications = value;
    writeBool("deviceNotifications", value);
}

export function setTaskbarFlashMode(value: DesktopAlertMode): void {
    const next = normalizeDesktopAlertMode(value);
    settingsState.taskbarFlashMode = next;
    writeString("taskbarFlashMode", next);
}

export function setDesktopAlertMode(value: DesktopAlertMode): void {
    // Or a taskbar setting never chosen would change with it at the next start.
    setTaskbarFlashMode(settingsState.taskbarFlashMode);
    const next = normalizeDesktopAlertMode(value);
    settingsState.desktopAlertMode = next;
    writeString("desktopAlertMode", next);
}

export function setKeepSidebarOpen(value: boolean): void {
    settingsState.keepSidebarOpen = value;
    writeBool("keepSidebarOpen", value);
    customizationChanged();
}

export function setHideWidgetLaunchesInMedia(value: boolean): void {
    settingsState.hideWidgetLaunchesInMedia = value;
    writeBool("hideWidgetLaunchesInMedia", value);
}

export function setPrivateReadReceipts(value: boolean): void {
    settingsState.privateReadReceipts = value;
    writeAccountBool("privateReadReceipts", value);
}

/** Set (or, with null, clear) a room's or space's read-receipt override. */
export function setReceiptOverride(
    id: string,
    value: ReceiptOverride | null,
): void {
    const next = { ...settingsState.receiptOverrides };
    if (value) next[id] = value;
    else delete next[id];
    settingsState.receiptOverrides = next;
    writeAccountString("receiptOverrides", JSON.stringify(next));
}

export function setSendTypingIndicators(value: boolean): void {
    settingsState.sendTypingIndicators = value;
    writeAccountBool("sendTypingIndicators", value);
}

/** Per-account edit history mode. See utils/editRedaction.ts. */
export function setEditHistoryMode(value: EditHistoryMode): void {
    settingsState.editHistoryMode = value;
    writeAccountString("editHistoryMode", value);
}

export function setEncryptNewDms(value: boolean): void {
    settingsState.encryptNewDms = value;
    writeAccountBool("encryptNewDms", value);
}

/** Persist the grace locally. Publishing it to account data (so other
 *  devices and the SW/Android readers see it) is the caller's job — this
 *  store deliberately holds no SDK dependency. */
export function setActiveSessionGraceMs(value: number): void {
    const grace = normalizeGraceMs(value);
    settingsState.activeSessionGraceMs = grace;
    writeAccountNumber("activeSessionGraceMs", grace);
}

export function setSendToVerifiedOnly(value: boolean): void {
    settingsState.sendToVerifiedOnly = value;
    writeAccountBool("sendToVerifiedOnly", value);
}

export function setExcludeInsecureDevices(value: boolean): void {
    settingsState.excludeInsecureDevices = value;
    writeAccountBool("excludeInsecureDevices", value);
}

export function setOwnStatusMessageSetting(value: string): void {
    settingsState.ownStatusMessage = value;
    writeAccountString("ownStatusMessage", value);
}

export function setShareProfilePresenceSetting(value: boolean): void {
    settingsState.shareProfilePresence = value;
    writeAccountBool("shareProfilePresence", value);
}

export function setDoNotDisturbSetting(value: boolean): void {
    settingsState.doNotDisturb = value;
    writeAccountBool("doNotDisturb", value);
}

export function setDmSortOrder(value: DmSortOrder): void {
    settingsState.dmSortOrder = value;
    writeAccountString("dmSortOrder", value);
}

/** The room sort for a list layout in a scope (a space room id, or "home"). */
export function roomSortOrderFor(
    view: RoomListView,
    scope: string,
): RoomSortOrder {
    const saved = settingsState.roomSortOrders[view];
    const order = Object.prototype.hasOwnProperty.call(saved, scope)
        ? saved[scope]
        : defaultRoomSortOrder(view, scope);
    // Home (and its DMs) has no manual order; a value saved as manual reads as
    // recent.
    return !scopeHasManualOrder(scope) && order === "manual" ? "recent" : order;
}

/** Save the room sort for a list layout in a scope. Choosing the view's
 *  default drops the saved entry. The object is replaced so runes react. */
export function setRoomSortOrder(
    view: RoomListView,
    scope: string,
    order: RoomSortOrder,
): void {
    const next: RoomSortOrders = {
        classic: { ...settingsState.roomSortOrders.classic },
        channels: { ...settingsState.roomSortOrders.channels },
    };
    if (order === defaultRoomSortOrder(view, scope)) delete next[view][scope];
    else next[view][scope] = order;
    settingsState.roomSortOrders = next;
    writeAccountString("roomSortOrders", JSON.stringify(next));
}

export function setHomeShowsAllRooms(value: boolean): void {
    settingsState.homeShowsAllRooms = value;
    writeAccountBool("homeShowsAllRooms", value);
}

export function setSplitHomeDms(value: boolean): void {
    settingsState.splitHomeDms = value;
    writeAccountBool("splitHomeDms", value);
}

export function setHideEmptyHome(value: boolean): void {
    settingsState.hideEmptyHome = value;
    writeAccountBool("hideEmptyHome", value);
}

export function setHideMutedUnread(value: boolean): void {
    settingsState.hideMutedUnread = value;
    writeAccountBool("hideMutedUnread", value);
}

export function setSpaceClickOverview(value: boolean): void {
    settingsState.spaceClickOverview = value;
    writeAccountBool("spaceClickOverview", value);
}

export function setRoomListStyle(value: RoomListStyle): void {
    settingsState.roomListStyle = value;
    writeAccountString("roomListStyle", value);
}

export function setRoomPictureSize(value: RoomPictureSize): void {
    settingsState.roomPictureSize = value;
    writeAccountString("roomPictureSize", value);
}

export function setOwnPresenceSetting(value: PresenceState): void {
    settingsState.ownPresence = value;
    writeAccountString("ownPresence", value);
}

export function setAudioInputDeviceId(value: string | null): void {
    settingsState.audioInputDeviceId = value;
    writeAccountString("audioInputDeviceId", value ?? "");
}

export function setAudioOutputDeviceId(value: string | null): void {
    settingsState.audioOutputDeviceId = value;
    writeAccountString("audioOutputDeviceId", value ?? "");
}

export function setVideoInputDeviceId(value: string | null): void {
    settingsState.videoInputDeviceId = value;
    writeAccountString("videoInputDeviceId", value ?? "");
}

export function setCameraDisabled(value: boolean): void {
    settingsState.cameraDisabled = value;
    writeAccountBool("cameraDisabled", value);
}

export function setCallOutputVolume(value: number): void {
    settingsState.callOutputVolume = Math.min(1, Math.max(0, value));
    writeAccountString(
        "callOutputVolume",
        String(settingsState.callOutputVolume),
    );
}

export function setNoiseSuppressionMode(value: NoiseSuppressionMode): void {
    settingsState.noiseSuppressionMode = value;
    writeAccountString("noiseSuppressionMode", value);
}

export function setEchoCancellation(value: boolean): void {
    settingsState.echoCancellation = value;
    writeAccountBool("echoCancellation", value);
}

export function setMicPauseGate(value: boolean): void {
    settingsState.micPauseGate = value;
    writeAccountBool("micPauseGate", value);
}

export function setNoiseSuppressionGpu(
    mode: NoiseSuppressionMode,
    value: boolean,
): void {
    settingsState.noiseSuppressionGpu = {
        ...settingsState.noiseSuppressionGpu,
        [mode]: value,
    };
    writeAccountString(
        "noiseSuppressionGpuByMode",
        JSON.stringify(settingsState.noiseSuppressionGpu),
    );
}

export function setSoundIntervalMs(value: number): void {
    const ms = clampSoundInterval(value);
    settingsState.soundIntervalMs = ms;
    writeAccountNumber("soundIntervalMs", ms);
}

export function setDfAttenuationDb(value: number): void {
    const db = normalizeAttenuationDb(String(value));
    settingsState.dfAttenuationDb = db;
    writeAccountNumber("dfAttenuationDb", db);
}

export function setMicGainMode(value: MicGainMode): void {
    settingsState.micGainMode = value;
    writeAccountString("micGainMode", value);
}

export function setNormalizeCallAudio(value: boolean): void {
    settingsState.normalizeCallAudio = value;
    writeAccountBool("normalizeCallAudio", value);
}

export function setNormalizeSoundboard(value: boolean): void {
    settingsState.normalizeSoundboard = value;
    writeAccountBool("normalizeSoundboard", value);
}

export function setShareVocalCutEnabled(value: boolean): void {
    settingsState.shareVocalCut = value;
    writeAccountBool("shareVocalCut", value);
}

export function setShareVocalCutOnlyTalking(value: boolean): void {
    settingsState.shareVocalCutOnlyTalking = value;
    writeAccountBool("shareVocalCutOnlyTalking", value);
}

export function setIgnoreCodecSupport(value: boolean): void {
    settingsState.ignoreCodecSupport = value;
    writeAccountBool("ignoreCodecSupport", value);
}

export function setH264ProfileFix(value: boolean): void {
    settingsState.h264ProfileFix = value;
    writeAccountBool("h264ProfileFix", value);
}

export function setMirrorCamera(value: boolean): void {
    settingsState.mirrorCamera = value;
    writeAccountBool("mirrorCamera", value);
}

export function setPushToTalk(value: boolean): void {
    settingsState.pushToTalk = value;
    writeAccountBool("pushToTalk", value);
}

export function setShareSystemAudio(value: boolean): void {
    settingsState.shareSystemAudio = value;
    writeAccountBool("shareSystemAudio", value);
}

export function setNativeScreenShare(value: boolean): void {
    settingsState.nativeScreenShare = value;
    writeAccountBool("nativeScreenShare", value);
}

export function setObsGameCapture(value: boolean): void {
    settingsState.obsGameCapture = value;
    writeAccountBool("obsGameCapture", value);
}

export function setShareSmoothingMs(value: number): void {
    const ms = clampShareSmoothing(value);
    settingsState.shareSmoothingMs = ms;
    writeAccountNumber("shareSmoothingMs", ms);
}

export function setScreenShareResolution(value: string): void {
    settingsState.screenShareResolution = value;
    writeAccountString("screenShareResolution", value);
}

export function setScreenShareFps(value: string): void {
    settingsState.screenShareFps = value;
    writeAccountString("screenShareFps", value);
}

function readScreenShareBitrate(): number {
    const n = Number(readAccountString("screenShareBitrate"));
    if (!Number.isFinite(n) || isAutoBitrate(n))
        return DEFAULT_SCREEN_SHARE_BITRATE;
    // Older builds had no automatic mode: 8 Mbps was both the default and a
    // limit every pick at or under it was held to, and an earlier migration
    // brought every higher pick down to it. So a stored 8 Mbps is almost
    // never a deliberate cap: make it automatic once per account. Picks made
    // after this stand. Only once signed in: a flag written before that
    // lands in the unscoped key, which the account would later adopt as
    // already done. (The key is a literal: this runs while settingsState is
    // initialised.)
    if (auth.userId && readAccountString("screenShareBitrateAuto") === null) {
        writeAccountString("screenShareBitrateAuto", "true");
        // (A literal too: older builds' default and "safe" limit.)
        if (n === 8_000_000) {
            writeAccountString(
                "screenShareBitrate",
                String(AUTO_SCREEN_SHARE_BITRATE),
            );
            return AUTO_SCREEN_SHARE_BITRATE;
        }
    }
    return Math.max(MIN_SCREEN_SHARE_BITRATE, n);
}

function readUploadSpeedOverride(): number {
    const n = Number(readAccountString("uploadSpeedOverride"));
    return Number.isFinite(n) && n > 0 ? n : 0;
}

/** The upload speed the user typed in (bits/sec), or null for "follow the
 *  connection" (stores/uploadEstimate). */
export function uploadOverride(): number | null {
    const n = settingsState.uploadSpeedOverride;
    return Number.isFinite(n) && n > 0 ? n : null;
}

/** 0 (or anything not a positive number) goes back to following the
 *  connection. */
export function setUploadSpeedOverride(bps: number): void {
    settingsState.uploadSpeedOverride =
        Number.isFinite(bps) && bps > 0 ? Math.round(bps) : 0;
    writeAccountString(
        "uploadSpeedOverride",
        String(settingsState.uploadSpeedOverride),
    );
}

/** 0 (or less) is automatic: no cap (utils/screenShareBitrate). */
export function setScreenShareBitrate(bps: number): void {
    if (!Number.isFinite(bps)) return;
    settingsState.screenShareBitrate = isAutoBitrate(bps)
        ? AUTO_SCREEN_SHARE_BITRATE
        : Math.max(MIN_SCREEN_SHARE_BITRATE, Math.round(bps));
    writeAccountString(
        "screenShareBitrate",
        String(settingsState.screenShareBitrate),
    );
}

export type CallVideoCodec = VideoCodecChoice;

/** Automatic unless a codec was chosen. */
export function normalizeCallVideoCodec(
    value: string | null | undefined,
): CallVideoCodec {
    return isVideoCodecChoice(value) ? value : DEFAULT_VIDEO_CODEC_CHOICE;
}

function readBlockedDecodeCodecs(): VideoCodec[] {
    return (readAccountString("blockedDecodeCodecs") ?? "")
        .split(",")
        .map((c) => c.trim())
        .filter(isVideoCodec);
}

export function setBlockedDecodeCodecs(codecs: readonly VideoCodec[]): void {
    settingsState.blockedDecodeCodecs = [...new Set(codecs)].filter(
        isVideoCodec,
    );
    writeAccountString(
        "blockedDecodeCodecs",
        settingsState.blockedDecodeCodecs.join(","),
    );
}

export function setCallVideoCodec(value: string): void {
    settingsState.callVideoCodec = normalizeCallVideoCodec(value);
    writeAccountString("callVideoCodec", settingsState.callVideoCodec);
}

export function setMeshRelayOnly(value: boolean): void {
    settingsState.meshRelayOnly = value;
    writeAccountBool("meshRelayOnly", value);
}

export function setMeshPublicStun(value: boolean): void {
    settingsState.meshPublicStun = value;
    writeAccountBool("meshPublicStun", value);
}

export function setAdaptiveStream(value: boolean): void {
    settingsState.adaptiveStream = value;
    writeAccountBool("adaptiveStream", value);
}

export function setCallSoundsEnabled(value: boolean): void {
    settingsState.callSoundsEnabled = value;
    writeAccountBool("callSoundsEnabled", value);
}

export function setCustomJoinSounds(value: boolean): void {
    settingsState.customJoinSounds = value;
    writeAccountBool("customJoinSounds", value);
}

export function setCallSoundsVolume(value: number): void {
    settingsState.callSoundsVolume = Math.min(1, Math.max(0, value));
    writeAccountString(
        "callSoundsVolume",
        String(settingsState.callSoundsVolume),
    );
}

export function setRingEnabled(value: boolean): void {
    settingsState.ringEnabled = value;
    writeAccountBool("ringEnabled", value);
}

export function setRingVolume(value: number): void {
    settingsState.ringVolume = Math.min(1, Math.max(0, value));
    writeAccountString("ringVolume", String(settingsState.ringVolume));
}

/** "" for the built-in ringtone, or a plugin ringtone's stable key. */
export function setRingtone(key: string): void {
    settingsState.ringtone = key;
    writeAccountString("ringtone", key);
}

/** Per-user call volume/mute. Stored as one account-scoped JSON blob. */
export function setParticipantAudioSetting(
    userId: string,
    next: ParticipantAudio,
): void {
    // Reassigning the Map rather than mutating it is deliberate: $state tracks
    // the reference, so an in-place map.set would not retrigger derivations.
    const map = new Map(settingsState.participantAudio);
    map.set(userId, next);
    settingsState.participantAudio = map;
    writeAccountString("participantAudio", serializeAudioMap(map));
}

/** LEGACY: Save a theme preset (colors-only). Now wraps as {base:"dark", colors}.
 * Use saveCustomPreset for the new base+colors API. */
export function saveThemePreset(name: string, colors: ThemeColors): void {
    if (!name) return;
    const clean = sanitizeThemeColors(colors);
    savePresetLocally(name, { base: "dark", colors: clean });
    if (settingsState.activePreset === name) reapplyActivePreset();
    customizationChanged();
}

export function deleteThemePreset(name: string): void {
    removePresetLocally(name);
    if (settingsState.activePreset === name) {
        setActivePreset("");
        return; // setActivePreset already notifies + applies
    }
    customizationChanged();
}

export function setActivePreset(name: string): void {
    settingsState.activePreset = name;
    writeScoped(ACTIVE_PRESET_KEY, currentUserIdOrActive(), name);
    reapplyActivePreset();
    customizationChanged();
}

/** Save a custom preset with base and color overrides. Refuses to shadow a built-in name.
 *  `font`: a font to set, `null` to remove it, or omitted to keep the preset's
 *  current font (the live colour editor saves without one).
 *  `css`: theme CSS to set (sanitised), `null` or "" to remove it, or omitted to
 *  keep the current CSS.
 *  `options.source`: the repo theme it came from, `null` to clear it, or omitted
 *  to keep the current source (a local edit keeps it). */
export function saveCustomPreset(
    name: string,
    base: ThemeBase,
    colors: Partial<Record<string, string>>,
    font?: ThemeFont | null,
    css?: string | null,
    options: { source?: ThemePresetSource | null } = {},
): void {
    if (!name) return;
    if (isBuiltinPreset(name)) {
        throw new Error(t("settings.cannotSaveAPresetWithBuilt", { name }));
    }
    const clean = sanitizeThemeColors(colors);
    const kept =
        font === undefined
            ? settingsState.themePresets[name]?.font
            : font === null
              ? undefined
              : sanitizeThemeFont(font, { allowSource: true });
    const keptCss =
        css === undefined
            ? settingsState.themePresets[name]?.css
            : css === null
              ? undefined
              : sanitizeThemeCss(css) || undefined;
    const keptSource =
        options.source === undefined
            ? settingsState.themePresets[name]?.source
            : (options.source ?? undefined);
    savePresetLocally(name, {
        base,
        colors: clean,
        ...(kept ? { font: kept } : {}),
        ...(keptCss ? { css: keptCss } : {}),
        ...(keptSource ? { source: keptSource } : {}),
    });
    if (settingsState.activePreset === name) {
        reapplyActivePreset();
    }
    customizationChanged();
}

/** Delete a custom preset. Refuses to delete a built-in. Falls back to Default Dark if deleting the active preset. */
export function deleteCustomPreset(name: string): void {
    if (isBuiltinPreset(name)) return; // No-op for built-ins
    removePresetLocally(name);
    if (settingsState.activePreset === name) {
        setActivePreset(defaultActivePresetName());
        return; // setActivePreset already notifies + applies
    }
    customizationChanged();
}

/** Fork the active preset with edited colors. Used for edit-a-builtin → fork workflow.
 * Inherits the active base, dedupes the name if it shadows a built-in, and saves the new preset. */
export function forkActivePreset(
    newName: string,
    editedColors: Partial<Record<string, string>>,
): void {
    const source = resolveActivePreset(
        settingsState.activePreset,
        settingsState.themePresets,
    );
    const forked = forkFromEdit(source.base, editedColors, newName);
    saveCustomPreset(
        forked.name,
        forked.preset.base,
        forked.preset.colors,
        source.font,
        source.css,
    );
}

/** Rename a custom preset. Returns true on success, false if the rename was rejected.
 * Refuses built-in presets, empty names, and colliding names (built-in or existing custom).
 * When renaming the active preset, updates activePreset to the new name. */
export function renameCustomPreset(oldName: string, newName: string): boolean {
    // Refuse built-ins
    if (isBuiltinPreset(oldName)) return false;

    // Refuse if oldName doesn't exist
    if (!settingsState.themePresets[oldName]) return false;

    // Trim and reject empty
    const trimmedNew = newName.trim();
    if (!trimmedNew) return false;

    // No-op if same name
    if (trimmedNew === oldName) return true;

    // Reject collision with built-in
    if (isBuiltinPreset(trimmedNew)) return false;

    // Reject collision with existing custom (other than oldName)
    if (settingsState.themePresets[trimmedNew]) return false;

    // Move the preset. The old name is tombstoned so other devices drop it
    // rather than bring it back; the new name is stamped as a fresh save.
    const preset = settingsState.themePresets[oldName];
    const oldStamp = nextPresetStamp(oldName);
    const presets = { ...settingsState.themePresets };
    delete presets[oldName];
    const tombstones = { ...settingsState.themePresetTombstones };
    delete tombstones[trimmedNew];
    tombstones[oldName] = oldStamp;
    commitPresetCollection({
        presets: {
            ...presets,
            [trimmedNew]: { ...preset, updatedAt: nextPresetStamp(trimmedNew) },
        },
        tombstones,
    });

    // Update activePreset if renaming the active one
    if (settingsState.activePreset === oldName) {
        settingsState.activePreset = trimmedNew;
        writeScoped(ACTIVE_PRESET_KEY, currentUserIdOrActive(), trimmedNew);
        // No need to re-apply: base and colors haven't changed
    }

    customizationChanged();
    return true;
}

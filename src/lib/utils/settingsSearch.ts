// Pure, data-driven index of searchable settings, plus a ranker. No Svelte,
// no SDK imports — so it is unit-testable and the later settings overhaul can
// extend the index without touching the search algorithm.
//
// Choosing a result opens its page and scrolls to the row that shows the same
// label. `anchor` narrows where to look, or names the target when no row has that
// label: it is the id in a panel's `data-setting-anchor="<id>"` attribute.
import { t } from "$lib/i18n";

import type {
    SettingsField,
    SettingsSchema,
} from "$lib/plugins/settingsSchema";
import type { SettingsPlatform, SettingsTab } from "$lib/utils/settingsNav";

export interface SettingsSearchEntry {
    /** The tab that owns this setting — navigation target. */
    tab: SettingsTab;
    /** User-facing label, matched against the query. */
    label: string;
    /** Extra synonyms a user might type (matched, never displayed). */
    keywords?: readonly string[];
    /** Optional `data-setting-anchor` id to scroll to within the panel. */
    anchor?: string;
    /** Omit for settings shown everywhere; false hides the entry on that
     *  platform, matching the panel hiding the control. */
    available?: (platform: SettingsPlatform) => boolean;
    /** The plugin whose settings form holds this setting. */
    pluginId?: string;
    /** Where the setting is, when the tab's name doesn't say it. */
    place?: string;
    /** The entry stands for the whole page, so no row is looked for. */
    wholePage?: boolean;
}

/** What the search needs to know of an enabled plugin. */
export interface SearchablePlugin {
    id: string;
    name: string;
    settings?: SettingsSchema;
}

/** Entries for the settings of plugins: one per setting, after one per plugin
 *  that opens its form. */
export function pluginSearchEntries(
    plugins: readonly SearchablePlugin[],
): SettingsSearchEntry[] {
    return plugins.flatMap(({ id, name, settings = [] }) => {
        if (settings.length === 0) return [];
        const form = { tab: "plugins", pluginId: id } as const;
        return [
            { ...form, label: name, wholePage: true },
            ...settings.map((field) => ({
                ...form,
                label: field.label,
                keywords: fieldKeywords(field, name),
                place: name,
            })),
        ];
    });
}

function fieldKeywords(field: SettingsField, pluginName: string): string[] {
    const words = [pluginName];
    if (field.description) words.push(field.description);
    if (field.type === "select")
        words.push(...field.options.map((o) => o.label));
    if (field.type === "list") words.push(...field.fields.map((f) => f.label));
    // A manifest is only checked for the parts Zam depends on.
    return words.filter((word) => typeof word === "string");
}

/**
 * The searchable settings. Order is display + tie-break order (stable). Add
 * entries here as new settings ship — this is the single extension point.
 * Anchor ids MUST match the `data-setting-anchor` attributes in the corresponding
 * components.
 */
export const SETTINGS_SEARCH_INDEX: readonly SettingsSearchEntry[] = [
    // account
    {
        tab: "account",
        label: t("settingsSearch.displayName"),
        keywords: ["name", "nickname", "username"],
        anchor: "account-profile",
    },
    {
        tab: "account",
        label: t("settingsSearch.avatar"),
        keywords: ["photo", "picture", "profile pic", "image"],
        anchor: "account-profile",
    },
    {
        tab: "account",
        label: t("settingsSearch.presence"),
        keywords: ["online", "away", "busy", "status", "availability"],
    },
    {
        tab: "account",
        label: t("settingsSearch.changePassword"),
        keywords: ["password", "credentials"],
    },
    {
        tab: "account",
        label: t("settingsSearch.logOut"),
        keywords: ["sign out", "logout"],
    },
    {
        tab: "account",
        label: t("settingsSearch.deactivateAccount"),
        keywords: ["delete account", "close account", "remove account"],
    },
    // security (sessions subsection)
    {
        tab: "security",
        label: t("settingsSearch.sessions"),
        keywords: ["devices", "logins", "sign out other"],
        anchor: "security-sessions",
    },
    {
        tab: "security",
        label: t("settingsSearch.encryptNewDirectMessages"),
        keywords: ["encryption", "e2e", "dm", "private"],
    },
    {
        tab: "security",
        label: t("settingsSearch.onlySendToVerifiedDevices"),
        keywords: ["verified", "trust", "cross-signing"],
    },
    // security
    {
        tab: "security",
        label: t("settingsSearch.setUpRecovery"),
        keywords: ["backup", "recovery key", "cross-signing", "4s"],
    },
    {
        tab: "security",
        label: t("settingsSearch.restoreMessageHistory"),
        keywords: ["key backup", "unlock", "passphrase", "recovery"],
        anchor: "security-backup",
    },
    {
        tab: "security",
        label: t("settingsSearch.verifyThisSession"),
        keywords: ["verification", "verify device"],
        anchor: "security-status",
    },
    // appearance
    {
        tab: "appearance",
        label: t("settingsSearch.rightAlignMyMessages"),
        keywords: ["bubble", "layout", "alignment", "imessage"],
        anchor: "theme-rightalign",
    },
    {
        tab: "account",
        label: t("settingsSearch.showWhenIAmInA"),
        keywords: ["call status", "in a call", "presence", "profile"],
    },
    {
        tab: "appearance",
        label: t("settingsSearch.floatingComposer"),
        keywords: ["composer", "input", "text box", "layout"],
        anchor: "appearance-floatingcomposer",
    },
    {
        tab: "appearance",
        label: t("settingsSearch.highlightMentions"),
        keywords: ["mention", "highlight", "yellow", "ping", "notification"],
        anchor: "appearance-mentionhighlights",
    },
    {
        tab: "appearance",
        label: t("settingsSearch.showNameColours"),
        keywords: ["username colour", "name color", "profile colour"],
        anchor: "appearance-namecolours",
    },
    {
        tab: "appearance",
        label: t("settingsSearch.textSize"),
        keywords: ["font size", "zoom", "bigger text", "message size"],
        anchor: "appearance-text",
    },
    {
        tab: "appearance",
        label: t("settingsSearch.font"),
        keywords: ["typeface", "font family"],
    },
    {
        tab: "appearance",
        label: t("settingsSearch.themePresets"),
        keywords: ["dark mode", "light mode", "amoled", "colors", "preset"],
        anchor: "theme-presets",
    },
    {
        tab: "appearance",
        label: t("settingsSearch.importExportTheme"),
        keywords: ["theme code", "share theme", "copy theme", "paste"],
        anchor: "theme-import",
    },
    // appearance (timestamps)
    {
        tab: "appearance",
        label: t("settingsSearch.timeFormat"),
        keywords: ["clock", "12 hour", "24 hour", "timestamp"],
        anchor: "cust-timestamps",
    },
    {
        tab: "appearance",
        label: t("settingsSearch.dateFormat"),
        keywords: ["date", "calendar"],
        anchor: "cust-timestamps",
    },
    {
        tab: "appearance",
        label: t("appearanceSettings.alwaysShowAbsoluteDates"),
        keywords: ["relative", "today", "yesterday"],
        anchor: "cust-timestamps",
    },
    // messages-media (messages)
    {
        tab: "messages-media",
        label: t("settingsSearch.showMatrixIds"),
        keywords: ["mxid", "username", "server name"],
        anchor: "cust-messages",
    },
    {
        tab: "messages-media",
        label: t("settingsSearch.readReceiptAvatars"),
        keywords: ["seen by", "read receipts"],
        anchor: "cust-messages",
    },
    {
        tab: "messages-media",
        label: t("settingsSearch.showJoinEvents"),
        keywords: ["joined", "join", "arrived", "member"],
        anchor: "cust-messages",
    },
    {
        tab: "messages-media",
        label: t("settingsSearch.hideReadOnlyJoins"),
        keywords: ["joined", "join", "announcement", "read-only", "member"],
        anchor: "cust-messages",
    },
    {
        tab: "messages-media",
        label: t("settingsSearch.showLeaveEvents"),
        keywords: ["left", "leave", "kicked", "banned", "member"],
        anchor: "cust-messages",
    },
    {
        tab: "messages-media",
        label: t("settingsSearch.linkPreviews"),
        keywords: ["preview", "embed", "unfurl", "url"],
        anchor: "cust-previews",
    },
    {
        tab: "privacy",
        label: t("settingsSearch.linkPreviewMedia"),
        keywords: ["preview", "media", "ip", "tracking", "proxied", "embed"],
        anchor: "notif-privacy",
    },
    {
        tab: "privacy",
        label: t("settingsSearch.gifPickerMedia"),
        keywords: ["gif", "tenor", "giphy", "klipy", "favourites", "ip"],
        anchor: "notif-privacy",
    },
    {
        tab: "messages-media",
        label: t("settingsSearch.pauseVideosOffScreen"),
        keywords: ["autoplay", "battery", "video"],
        anchor: "cust-viewing",
    },
    {
        tab: "messages-media",
        label: t("settingsSearch.autoplayGifVideos"),
        keywords: ["autoplay", "gif", "video", "loop", "animation"],
        anchor: "cust-viewing",
    },
    {
        tab: "messages-media",
        label: t("settingsSearch.mediaPreviews"),
        keywords: [
            "preview",
            "media",
            "image",
            "video",
            "link",
            "private",
            "hide",
        ],
        anchor: "cust-previews",
    },
    {
        tab: "messages-media",
        label: t("settingsSearch.inviteAvatars"),
        keywords: ["invite", "avatar", "room", "preview"],
        anchor: "cust-previews",
    },
    {
        tab: "messages-media",
        label: t("settingsSearch.sendVideosThatStreamFaster"),
        keywords: ["faststart", "moov", "mp4", "upload", "optimize", "video"],
        anchor: "cust-sending",
    },
    {
        tab: "messages-media",
        label: t("settingsSearch.sendPhotosThatAppearSooner"),
        keywords: ["jpeg", "jpg", "progressive", "photo", "upload", "optimize"],
        anchor: "cust-sending",
    },
    {
        tab: "messages-media",
        label: t("settingsSearch.removeLocationAndMetadata"),
        keywords: ["exif", "gps", "location", "privacy", "strip", "upload"],
        anchor: "cust-sending",
    },
    {
        tab: "messages-media",
        label: t("settingsSearch.sendGifsAsGifv"),
        keywords: [
            "gif",
            "gifv",
            "webm",
            "video",
            "animated",
            "convert",
            "upload",
            "optimize",
        ],
        anchor: "cust-sending",
    },
    {
        tab: "messages-media",
        label: t("settingsSearch.hideRecentEmoji"),
        keywords: ["emoji", "picker", "recent", "recently", "used", "hide"],
        anchor: "cust-emoji",
    },
    {
        tab: "messages-media",
        label: t("settingsSearch.recentEmojiCount"),
        keywords: [
            "emoji",
            "picker",
            "recent",
            "recently",
            "used",
            "length",
            "count",
            "more",
        ],
        anchor: "cust-emoji",
    },
    {
        tab: "messages-media",
        label: t("settingsSearch.quickReactions"),
        keywords: [
            "emoji",
            "reaction",
            "react",
            "quick",
            "hover",
            "recent",
            "right-click",
            "context menu",
        ],
        anchor: "cust-emoji",
    },
    {
        tab: "messages-media",
        label: t("messagesMediaSettings.pingOnReply"),
        keywords: ["reply", "mention", "ping", "notify", "@"],
        anchor: "cust-writing",
    },
    {
        tab: "messages-media",
        label: t("messagesMediaSettings.fitImagesToScreen"),
        keywords: ["lightbox", "viewer", "zoom", "fit", "image", "enlarge"],
        anchor: "cust-viewing",
    },
    {
        tab: "messages-media",
        label: t("messagesMediaSettings.blurredPreviews"),
        keywords: ["blur", "blurhash", "placeholder", "image", "loading"],
        anchor: "cust-viewing",
    },
    {
        tab: "messages-media",
        label: t("settingsSearch.midiSoundBank"),
        keywords: ["midi", "soundfont", "sf2", "dls", "instruments", "music"],
        anchor: "cust-midi",
    },
    {
        tab: "messages-media",
        label: t("settingsSearch.holdToOpenMessageMenu"),
        keywords: ["touch", "long press", "tap"],
        anchor: "cust-messages",
    },
    {
        tab: "messages-media",
        label: t("settingsSearch.checkSpelling"),
        keywords: [
            "spellcheck",
            "spelling",
            "autocorrect",
            "suggestions",
            "keyboard",
        ],
        anchor: "cust-writing",
    },
    {
        tab: "messages-media",
        label: t("messagesMediaSettings.hideEmojiCodes"),
        keywords: ["emoji", "emote", "shortcode", "composer", "input"],
        anchor: "cust-writing",
    },
    // messages-media (gifs)
    {
        tab: "messages-media",
        label: t("settingsSearch.gifDefaultTab"),
        keywords: ["gif", "picker", "tenor", "klipy"],
        anchor: "cust-gifs",
    },
    {
        tab: "messages-media",
        label: t("settingsSearch.encryptFavouriteGifs"),
        keywords: [
            "encrypt",
            "encryption",
            "private",
            "privacy",
            "favourites",
            "favorites",
            "homeserver",
            "gif",
        ],
        anchor: "cust-gifs",
    },
    // general (behavior)
    {
        tab: "general",
        label: t("settingsSearch.runAtStartup"),
        keywords: ["autostart", "login", "boot", "launch", "desktop"],
        anchor: "cust-behavior",
        available: (p) => p.desktopTray,
    },
    {
        tab: "general",
        label: t("settingsSearch.startMinimized"),
        keywords: ["autostart", "login", "hidden", "system tray", "desktop"],
        anchor: "cust-behavior",
        available: (p) => p.desktopTray,
    },
    {
        tab: "general",
        label: t("settingsSearch.minimiseToTrayOnClose"),
        keywords: ["system tray", "background", "desktop"],
        anchor: "cust-behavior",
    },
    {
        tab: "rich-presence",
        label: t("settingsSearch.richPresence"),
        keywords: [
            "activity",
            "game",
            "playing",
            "music",
            "discord",
            "arrpc",
            "status",
            "msc4544",
            "media",
            "now playing",
            "steam",
        ],
        anchor: "cust-rich-presence",
        available: (p) => p.richPresence,
    },
    {
        tab: "rich-presence",
        label: t("richPresence.widgetsToggle"),
        keywords: ["matrix widget", "widget", "whiteboard", "game", "activity"],
        anchor: "cust-rich-presence-widgets",
        available: (p) => p.richPresence,
    },
    {
        tab: "general",
        label: t("settingsSearch.proxy"),
        keywords: [
            "proxy",
            "socks",
            "tor",
            "circuit",
            "pac",
            "bypass",
            "network",
        ],
        anchor: "cust-network",
        available: (p) => p.desktopTray || p.nativeApp,
    },
    // appearance (language)
    {
        tab: "appearance",
        label: t("settingsSearch.language"),
        keywords: [
            "language",
            "translation",
            "locale",
            "english",
            "assyrian",
            "aramaic",
            "suret",
            "sureth",
            "ܣܘܪܝܬ",
            "ܠܫܢܐ",
        ],
        anchor: "appearance-language",
    },
    // appearance (reduce motion)
    {
        tab: "appearance",
        label: t("settingsSearch.reduceMotion"),
        keywords: ["animations", "accessibility", "battery"],
        anchor: "appearance-reducemotion",
    },
    // appearance (sidebar)
    {
        tab: "appearance",
        label: t("settingsSearch.keepRoomListOpen"),
        keywords: ["sidebar", "drawer"],
        anchor: "appearance-keepsidebar",
    },
    {
        tab: "appearance",
        label: t("settingsSearch.roomListStyle"),
        keywords: [
            "classic",
            "channels",
            "sort",
            "recent",
            "avatars",
            "picture size",
            "preview",
            "lightning",
        ],
        anchor: "appearance-roomliststyle",
    },
    {
        tab: "appearance",
        label: t("settingsSearch.splitHomeDms"),
        keywords: [
            "dm",
            "direct",
            "messages",
            "home",
            "space bar",
            "split",
            "hide empty home",
        ],
        anchor: "appearance-splithomedms",
    },
    {
        tab: "appearance",
        label: t("settingsSearch.homeAllRooms"),
        keywords: ["home", "all", "rooms", "chats", "spaces", "#"],
        anchor: "appearance-homeallrooms",
    },
    {
        tab: "appearance",
        label: t("settingsSearch.hideMutedUnread"),
        keywords: ["mute", "muted", "unread", "dot", "badge", "room"],
        anchor: "appearance-hidemutedunread",
    },
    {
        tab: "appearance",
        label: t("settingsSearch.spaceClickOverview"),
        keywords: [
            "space",
            "home",
            "dm",
            "click",
            "overview",
            "landing",
            "room",
        ],
        anchor: "appearance-spaceclickoverview",
    },
    // emotes
    {
        tab: "emotes",
        label: t("settingsSearch.customEmotes"),
        keywords: ["emoji", "sticker", "emoticon", "upload"],
    },
    // notifications
    {
        tab: "notifications",
        label: t("settingsSearch.pushNotificationsPermission"),
        keywords: ["enable notifications", "allow", "system"],
        anchor: "notif-system",
    },
    {
        tab: "notifications",
        label: t("settingsSearch.desktopPush"),
        keywords: ["push", "unifiedpush", "kunifiedpush", "kde", "wns", "quit"],
        anchor: "notif-desktop-push",
        available: (p) => p.desktopPush,
    },
    {
        tab: "notifications",
        label: t("settingsSearch.pushService"),
        keywords: [
            "unifiedpush",
            "ntfy",
            "fcm",
            "firebase",
            "google",
            "distributor",
        ],
        anchor: "notif-push-service",
        available: (p) => p.nativeApp,
    },
    {
        tab: "notifications",
        label: t("settingsSearch.pushRoute"),
        keywords: [
            "push",
            "privacy",
            "metadata",
            "gateway",
            "relay",
            "sygnal",
            "encrypted",
            "msc4174",
            "unifiedpush",
        ],
        anchor: "notif-push-route",
        available: (p) => p.nativeApp || p.desktopPush || !!p.browser,
    },
    {
        tab: "notifications",
        label: t("settingsSearch.notificationSound"),
        keywords: ["sound", "audio", "mute"],
        anchor: "notif-sound",
    },
    {
        tab: "notifications",
        label: t("settingsSearch.taskbarFlash"),
        keywords: ["taskbar", "flash", "dock", "bounce", "desktop alerts"],
        anchor: "notif-desktop",
        available: (p) => p.desktopTray,
    },
    {
        tab: "notifications",
        label: t("settingsSearch.popUpNotifications"),
        keywords: ["popup", "desktop notification", "toast"],
        anchor: "notif-desktop",
        available: (p) => !p.nativeApp,
    },
    {
        tab: "notifications",
        label: t("settingsSearch.quietOnMyOtherDevices"),
        keywords: ["active session", "grace", "suppress", "multi-device"],
        anchor: "notif-devices",
    },
    // privacy (notification privacy)
    {
        tab: "privacy",
        label: t("inviteBlocking.blockAllInvites"),
        keywords: ["invite", "invites", "block", "spam", "privacy"],
        anchor: "block-invites",
    },
    {
        tab: "privacy",
        label: t("settingsSearch.privateReadReceipts"),
        keywords: ["hide read status", "privacy"],
        anchor: "notif-privacy",
    },
    {
        tab: "privacy",
        label: t("privacySafetySettings.sendTypingIndicators"),
        keywords: ["typing", "is typing", "indicator", "privacy"],
        anchor: "notif-privacy",
    },
    {
        tab: "privacy",
        label: t("privacySafetySettings.editHistory"),
        keywords: [
            "edit history",
            "edited",
            "edits",
            "edit",
            "history",
            "redact",
            "hide edits",
            "privacy",
        ],
        anchor: "edit-history",
    },
    {
        tab: "privacy",
        label: t("privacySafetySettings.streamerMode"),
        keywords: ["streaming", "obs", "twitch", "hide", "blur", "privacy"],
        anchor: "notif-privacy",
    },
    {
        tab: "privacy",
        label: t("privacySafetySettings.hideFromCapture"),
        keywords: [
            "screenshot",
            "screen recording",
            "capture",
            "streaming",
            "obs",
            "hide",
            "privacy",
        ],
        anchor: "notif-privacy",
    },
    {
        tab: "privacy",
        label: t("settingsSearch.hideMessageTextInNotifications"),
        keywords: ["notification content", "preview", "privacy"],
        anchor: "notif-privacy",
    },
    {
        tab: "privacy",
        label: t("privacySafetySettings.backgroundHistoryPrefetch"),
        keywords: [
            "background",
            "sync",
            "prefetch",
            "battery",
            "index",
            "history",
            "encrypted",
            "search",
        ],
        anchor: "notif-privacy",
        available: (p) => p.nativeApp,
    },
    {
        tab: "notifications",
        label: t("settingsSearch.notificationRules"),
        keywords: ["mentions", "dms", "invites", "loud", "silent"],
        anchor: "notif-rules",
    },
    {
        tab: "notifications",
        label: t("settingsSearch.keywordHighlights"),
        keywords: ["highlight", "alerts", "keywords", "patterns"],
        anchor: "notif-keywords",
    },
    // voice
    {
        tab: "voice",
        label: t("settingsSearch.inputDevice"),
        keywords: ["microphone", "mic"],
    },
    {
        tab: "voice",
        label: t("settingsSearch.outputDevice"),
        keywords: ["speaker", "audio output"],
    },
    {
        tab: "voice",
        label: t("settingsSearch.camera"),
        keywords: ["webcam", "video"],
    },
    {
        tab: "voice",
        label: t("settingsSearch.noiseSuppression"),
        keywords: [
            "denoise",
            "filter",
            "deepfilternet",
            "rnnoise",
            "fastenhancer",
            "tiny",
            "denoise",
            "background noise",
        ],
    },
    {
        tab: "voice",
        label: t("settingsSearch.noiseSuppressionGpu"),
        keywords: ["gpu", "webgpu", "cpu", "fastenhancer", "performance"],
    },
    {
        tab: "voice",
        label: t("settingsSearch.echoCancellation"),
        keywords: ["echo", "feedback"],
    },
    {
        tab: "voice",
        label: t("settingsSearch.meshRelayOnly"),
        keywords: [
            "ip",
            "address",
            "privacy",
            "turn",
            "relay",
            "peer",
            "p2p",
            "mesh",
        ],
    },
    {
        tab: "voice",
        label: t("settingsSearch.meshPublicStun"),
        keywords: [
            "stun",
            "nat",
            "router",
            "peer",
            "p2p",
            "mesh",
            "cloudflare",
        ],
    },
    {
        tab: "voice",
        label: t("settingsSearch.autoGainControl"),
        keywords: ["agc", "gain", "leveller", "agc2", "webrtc", "mic volume"],
    },
    {
        tab: "keybinds",
        label: t("settingsSearch.keyboardShortcuts"),
        keywords: ["keybind", "hotkey", "shortcut", "keyboard", "discord"],
    },
    {
        tab: "keybinds",
        label: t("keybinds.action.pushToTalk"),
        keywords: ["ptt", "push to talk", "push to mute", "voice activation"],
        anchor: "keybinds-voice",
    },
    {
        tab: "keybinds",
        label: t("keybinds.action.toggleMute"),
        keywords: ["mute", "deafen", "hotkey"],
        anchor: "keybinds-voice",
    },
    {
        tab: "voice",
        label: t("settingsSearch.mirrorMyCamera"),
        keywords: ["flip", "mirror video"],
    },
    {
        tab: "voice",
        label: t("settingsSearch.videoCodec"),
        keywords: ["h264", "h.264", "vp8", "encoder", "hardware encoding"],
    },
    {
        tab: "voice",
        label: t("settingsSearch.adaptiveStream"),
        keywords: ["bandwidth", "video quality", "simulcast", "data"],
    },
    {
        tab: "voice",
        label: t("settingsSearch.callVolume"),
        keywords: ["volume", "loudness"],
    },
    {
        tab: "voice",
        label: t("settingsSearch.normalizeVoices"),
        keywords: ["normalization", "normalize", "loudness", "volume", "quiet"],
    },
    {
        tab: "voice",
        label: t("settingsSearch.normalizeSoundboard"),
        keywords: [
            "soundboard",
            "sounds",
            "normalization",
            "normalize",
            "loudness",
            "volume",
        ],
    },
    {
        tab: "voice",
        label: t("settingsSearch.shareVocalCut"),
        keywords: [
            "screen share",
            "share audio",
            "vocal",
            "voice",
            "music",
            "equalizer",
            "duck",
            "soundboard",
            "sounds",
        ],
    },
    {
        tab: "voice",
        label: t("settingsSearch.playCallSounds"),
        keywords: ["ringtone", "sound effects", "blips"],
    },
    {
        tab: "voice",
        label: t("settingsSearch.customJoinSounds"),
        keywords: ["join sound", "entrance sound", "soundboard"],
    },
    {
        tab: "voice",
        label: t("settingsSearch.yourJoinSound"),
        keywords: ["join sound", "entrance sound", "join noise", "soundboard"],
    },
    {
        tab: "voice",
        label: t("settingsSearch.ringForIncomingDmCalls"),
        keywords: ["ringtone", "incoming call"],
    },
    // privacy (blocked users)
    {
        tab: "privacy",
        label: t("ignoredUsers.title"),
        keywords: ["ignore", "soft ignore", "hide messages", "unignore"],
    },
    {
        tab: "privacy",
        label: t("settingsSearch.blockedUsers"),
        keywords: ["ignore", "unblock", "block a user"],
    },
    {
        tab: "privacy",
        label: t("settingsSearch.hiddenStickerSenders"),
        keywords: ["sticker", "hide", "unhide", "show stickers"],
    },
    // server
    {
        tab: "server",
        label: t("settingsSearch.serverCapabilities"),
        keywords: ["homeserver", "features", "support"],
    },
    // plugins
    {
        tab: "plugins",
        label: t("settingsSearch.plugins"),
        keywords: ["extensions", "add-ons", "install plugin"],
    },
    {
        tab: "plugins",
        label: t("settingsSearch.pluginRepositories"),
        keywords: ["repo", "third-party", "add repo"],
        anchor: "plugins-repos",
    },
    {
        tab: "plugins",
        label: t("settingsSearch.syncPlugins"),
        keywords: ["sync settings", "push", "pull"],
    },
    // about
    {
        tab: "about",
        label: t("settingsSearch.checkForUpdates"),
        keywords: ["update", "version", "upgrade"],
    },
    {
        tab: "about",
        label: t("settingsSearch.clearCache"),
        keywords: ["resync", "fix rooms", "reload", "troubleshoot"],
    },
    // debug
    {
        tab: "debug",
        label: t("settingsSearch.orderHints"),
        keywords: ["message order", "ordering", "element", "timeline"],
    },
    {
        tab: "debug",
        label: t("settingsSearch.disableGallerySend"),
        keywords: ["gallery", "album", "attachments", "msc4274", "m.gallery"],
    },
    {
        tab: "debug",
        label: t("settingsSearch.preUploadAttachments"),
        keywords: [
            "upload",
            "attachments",
            "pre-upload",
            "send",
            "speed",
            "data",
        ],
    },
    {
        tab: "debug",
        label: t("settingsSearch.lowMemoryDecoding"),
        keywords: ["memory", "ram", "image", "photo", "crash", "ios"],
    },
    {
        tab: "debug",
        label: t("settingsSearch.stickyCallMembership"),
        keywords: ["msc4354", "m.rtc.member", "call", "matrixrtc"],
    },
    {
        tab: "debug",
        label: t("settingsSearch.showAllEvents"),
        keywords: ["timeline events", "raw events", "developer"],
    },
    {
        tab: "debug",
        label: t("settingsSearch.pushDiagnostics"),
        keywords: ["push status", "fcm", "gateway", "troubleshoot"],
        anchor: "debug-push",
    },
];

function scoreEntry(entry: SettingsSearchEntry, q: string): number | null {
    const label = entry.label.toLowerCase();
    if (label.startsWith(q)) return 0;
    if (label.includes(q)) return 1;
    if (entry.tab.toLowerCase().includes(q)) return 2;
    if (entry.keywords?.some((k) => k.toLowerCase().includes(q))) return 2;
    return null;
}

/**
 * Rank the index against a query. Empty/whitespace → []. Stable within a score
 * band (declaration order breaks ties). Capped at 20.
 */
export function searchSettings(
    query: string,
    index: readonly SettingsSearchEntry[] = SETTINGS_SEARCH_INDEX,
): SettingsSearchEntry[] {
    const q = query.trim().toLowerCase();
    if (q === "") return [];
    const scored: { entry: SettingsSearchEntry; score: number; i: number }[] =
        [];
    index.forEach((entry, i) => {
        const score = scoreEntry(entry, q);
        if (score !== null) scored.push({ entry, score, i });
    });
    scored.sort((a, b) => a.score - b.score || a.i - b.i);
    return scored.slice(0, 20).map((s) => s.entry);
}

export type SettingsSearchKeyAction = "clear" | "open-first";

/**
 * What a keypress in the settings search box should do. Escape clears a
 * non-empty query (a second Escape then closes the dialog as usual); Enter
 * opens the top result. Keys pressed mid-IME-composition belong to the IME.
 */
export function settingsSearchKeyAction(
    e: { key: string; isComposing?: boolean; keyCode?: number },
    query: string,
    resultCount: number,
): SettingsSearchKeyAction | null {
    // Safari reports the composition-committing Enter with isComposing false
    // but keyCode 229 (same guard as MessageInput).
    if (e.isComposing || e.keyCode === 229) return null;
    const hasQuery = query.trim() !== "";
    if (e.key === "Escape" && hasQuery) return "clear";
    if (e.key === "Enter" && hasQuery && resultCount > 0) return "open-first";
    return null;
}

// Defaults for on/off settings a deployment can set in config.json
// ("default_settings"). As with "appearance" (appearanceDefaults.ts), they only
// count while nothing is stored for the setting. See SELF_HOSTING.md for the key
// reference.
//
// Settings that are on to protect people (encrypting new DMs, removing metadata
// from uploads) are left out on purpose, as nobody would notice them being off.

/** config.json key -> setting. */
const KEYS = {
    show_matrix_ids: "showMatrixIds",
    show_read_receipt_avatars: "showReadReceiptAvatars",
    show_join_events: "showJoinEvents",
    hide_read_only_joins: "hideReadOnlyJoins",
    show_leave_events: "showLeaveEvents",
    hold_to_open_message_menu: "holdToOpenMessageMenu",
    ping_on_reply: "replyPingDefault",
    check_spelling: "spellCheckEnabled",
    hide_emoji_codes: "hideEmojiCodes",
    hide_recent_emoji: "hideRecentEmoji",
    link_previews: "linkPreviewsEnabled",
    send_link_previews: "sendLinkPreviews",
    autoplay_gif_videos: "autoplayGifVideos",
    pause_videos_off_screen: "pauseVideoOnScrollOff",
    fit_images_to_screen: "lightboxFitToScreen",
    send_gifs_as_videos: "gifsAsGifv",
    randomize_file_names: "randomizeFileNames",
    hide_muted_unread: "hideMutedUnread",
    private_read_receipts: "privateReadReceipts",
    send_typing_indicators: "sendTypingIndicators",
    hide_notification_text: "hideNotificationBody",
    call_sounds: "callSoundsEnabled",
    others_join_sounds: "customJoinSounds",
    ring_for_dm_calls: "ringEnabled",
} as const;

export type SettingDefaults = Partial<
    Record<(typeof KEYS)[keyof typeof KEYS], boolean>
>;

/** Validates the "default_settings" object, dropping anything malformed. */
export function parseSettingDefaults(raw: unknown): SettingDefaults {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
    const r = raw as Record<string, unknown>;
    const out: SettingDefaults = {};
    for (const [key, setting] of Object.entries(KEYS)) {
        const value = r[key];
        if (typeof value === "boolean") out[setting] = value;
    }
    return out;
}

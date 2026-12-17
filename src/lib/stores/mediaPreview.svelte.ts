// Media preview configuration (MSC4278, `m.media_preview_config`) plus the
// per-item reveal memory for media hidden by it. The config is global account
// data with an optional per-room override; invites use the global value only.
// Reveals are local, per account, and capped to the most recent keys.

import { t } from "$lib/i18n";
import { auth } from "$lib/stores/auth.svelte";
import { showErrorToast } from "$lib/stores/toasts.svelte";
import {
    getGlobalMediaPreviewConfig,
    getRoomJoinRuleForMediaPreview,
    getRoomMediaPreviewConfig,
    isInvitedRoom,
    onMediaPreviewConfigChange,
    setGlobalMediaPreviewConfig,
    setRoomMediaPreviewConfig,
    type MediaPreviewConfigContent,
} from "$lib/matrix/client";
import {
    mediaPreviewAllowed,
    parseMediaPreviews,
    resolveMediaPreviewConfig,
    withMediaPreviewOverride,
    type InviteAvatarsValue,
    type MediaPreviewsValue,
} from "$lib/utils/mediaPreviewConfig";
import { readScoped, writeScoped } from "$lib/utils/scopedStorage";

/** Bumped whenever the config changes; read it inside `$derived` to re-run. */
export const mediaPreviewState = $state({ tick: 0 });

const REVEAL_STORAGE_KEY = "zam_media_reveals";
const MAX_REVEALS = 500;

const revealState = $state({ tick: 0 });

interface RevealCache {
    userId: string | null;
    keys: string[];
    set: ReadonlySet<string>;
}

let revealCache: RevealCache | null = null;

function parseReveals(raw: string | null): string[] {
    if (!raw) return [];
    try {
        const parsed: unknown = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        return parsed
            .filter((k): k is string => typeof k === "string")
            .slice(-MAX_REVEALS);
    } catch {
        return [];
    }
}

function revealEntry(userId: string | null): RevealCache {
    if (!revealCache || revealCache.userId !== userId) {
        const keys = parseReveals(readScoped(REVEAL_STORAGE_KEY, userId));
        revealCache = { userId, keys, set: new Set(keys) };
    }
    return revealCache;
}

/** Whether the user chose to show this hidden item. Reads a tick, so a
 *  `$derived` calling this re-runs after a reveal. */
export function isMediaRevealed(key: string): boolean {
    void revealState.tick;
    return revealEntry(auth.userId ?? null).set.has(key);
}

/** Remembers that the user revealed this hidden item, for this account. */
export function revealMedia(key: string): void {
    const owner = auth.userId ?? null;
    const current = revealEntry(owner).keys.filter((k) => k !== key);
    const keys = [...current, key].slice(-MAX_REVEALS);
    writeScoped(REVEAL_STORAGE_KEY, owner, JSON.stringify(keys));
    revealCache = { userId: owner, keys, set: new Set(keys) };
    revealState.tick++;
}

function globalContent(): unknown {
    void mediaPreviewState.tick;
    return getGlobalMediaPreviewConfig();
}

/** The global media previews value, for the settings UI. */
export function globalMediaPreviews(): MediaPreviewsValue {
    return resolveMediaPreviewConfig(globalContent(), null).mediaPreviews;
}

/** The global invite avatars value, for the settings UI. */
export function globalInviteAvatars(): InviteAvatarsValue {
    return resolveMediaPreviewConfig(globalContent(), null).inviteAvatars;
}

/** The room's own media previews override, or null when it follows global. */
export function roomMediaPreviewsOverride(
    roomId: string,
): MediaPreviewsValue | null {
    void mediaPreviewState.tick;
    const content = getRoomMediaPreviewConfig(roomId);
    const raw = (content as { media_previews?: unknown } | null)
        ?.media_previews;
    return parseMediaPreviews(raw) ?? null;
}

/** Whether media in this room should be shown. Invites use the global value
 *  only. A missing room id uses the global value with an unknown join rule. */
export function shouldShowMediaInRoom(
    roomId: string | null | undefined,
): boolean {
    void mediaPreviewState.tick;
    if (!roomId) {
        return mediaPreviewAllowed(globalMediaPreviews(), null);
    }
    const roomContent = isInvitedRoom(roomId)
        ? null
        : getRoomMediaPreviewConfig(roomId);
    const { mediaPreviews } = resolveMediaPreviewConfig(
        globalContent(),
        roomContent,
    );
    return mediaPreviewAllowed(
        mediaPreviews,
        getRoomJoinRuleForMediaPreview(roomId),
    );
}

/** Whether invitation avatars should be shown (global value only). */
export function shouldShowInviteAvatars(): boolean {
    return globalInviteAvatars() === "on";
}

/** Keeps the config reactive and loads this account's reveal memory. Returns
 *  the unsubscribe for teardown. */
export function registerMediaPreviewSubscribers(): () => void {
    revealEntry(auth.userId ?? null);
    return onMediaPreviewConfigChange(() => {
        mediaPreviewState.tick++;
    });
}

async function writeGlobal(
    key: "media_previews" | "invite_avatars",
    value: string,
): Promise<void> {
    try {
        const next = withMediaPreviewOverride(
            getGlobalMediaPreviewConfig(),
            key,
            value,
        );
        await setGlobalMediaPreviewConfig(next as MediaPreviewConfigContent);
    } catch (err) {
        showErrorToast(
            err instanceof Error ? err.message : t("mediaPreview.saveFailed"),
        );
    } finally {
        mediaPreviewState.tick++;
    }
}

export async function setGlobalMediaPreviews(
    value: MediaPreviewsValue,
): Promise<void> {
    await writeGlobal("media_previews", value);
}

export async function setGlobalInviteAvatars(
    value: InviteAvatarsValue,
): Promise<void> {
    await writeGlobal("invite_avatars", value);
}

/** Sets this room's media previews override; null removes it so the room
 *  follows the global value. */
export async function setRoomMediaPreviews(
    roomId: string,
    value: MediaPreviewsValue | null,
): Promise<void> {
    try {
        const next = withMediaPreviewOverride(
            getRoomMediaPreviewConfig(roomId),
            "media_previews",
            value,
        );
        await setRoomMediaPreviewConfig(
            roomId,
            next as MediaPreviewConfigContent,
        );
    } catch (err) {
        showErrorToast(
            err instanceof Error ? err.message : t("mediaPreview.saveFailed"),
        );
    } finally {
        mediaPreviewState.tick++;
    }
}

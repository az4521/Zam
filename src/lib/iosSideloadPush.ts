/**
 * iOS sideload push configuration storage (localStorage via scopedStorage).
 * Strictly no em dashes anywhere.
 */

import type { MatrixClient } from "matrix-js-sdk";
import {
    parseIosSideloadPushConfig,
    type IosSideloadPushConfig,
    DEFAULT_IOS_SIDELOAD_PUSH_CONFIG,
    zamPushPwaTags,
} from "$lib/utils/iosSideloadPush";
import { isValidPushTag } from "$lib/utils/pushTag";
import {
    readScoped,
    removeScoped,
    writeScoped,
} from "$lib/utils/scopedStorage";

export const IOS_SIDELOAD_PUSH_STORAGE_KEY = "zam_ios_sideload_push";

export function getIosSideloadPushConfig(): IosSideloadPushConfig {
    try {
        const raw = localStorage.getItem(IOS_SIDELOAD_PUSH_STORAGE_KEY);
        if (!raw) return { ...DEFAULT_IOS_SIDELOAD_PUSH_CONFIG };
        const parsed = JSON.parse(raw);
        return parseIosSideloadPushConfig(parsed);
    } catch {
        return { ...DEFAULT_IOS_SIDELOAD_PUSH_CONFIG };
    }
}

export function setIosSideloadPushConfig(
    config: IosSideloadPushConfig,
): IosSideloadPushConfig {
    const normalized = parseIosSideloadPushConfig(config);
    try {
        localStorage.setItem(
            IOS_SIDELOAD_PUSH_STORAGE_KEY,
            JSON.stringify(normalized),
        );
    } catch {
        // ignore storage errors
    }
    return normalized;
}

// Per account; goes with the account's other data (utils/accountStorage).
const PWA_PUSH_TAGS_KEY = "zam_pwa_push_tags";

/** The push tags of the account's push PWAs, as last seen on the server. */
export function getPwaPushTags(userId: string): string[] {
    try {
        const parsed: unknown = JSON.parse(
            readScoped(PWA_PUSH_TAGS_KEY, userId) ?? "[]",
        );
        return Array.isArray(parsed) ? parsed.filter(isValidPushTag) : [];
    } catch {
        return [];
    }
}

/** Remember the PWA tags in a fresh pusher list of the account. */
export function savePwaPushTags(userId: string, pushers: unknown[]): void {
    const tags = zamPushPwaTags(pushers);
    if (tags.length > 0)
        writeScoped(PWA_PUSH_TAGS_KEY, userId, JSON.stringify(tags));
    else removeScoped(PWA_PUSH_TAGS_KEY, userId);
}

/** Read the PWA tags from the server. Keeps the old ones when that fails. */
export async function refreshPwaPushTags(
    client: MatrixClient | null,
): Promise<void> {
    const userId = client?.getUserId();
    if (!client || !userId) return;
    try {
        const { pushers } = await client.getPushers();
        if (Array.isArray(pushers)) savePwaPushTags(userId, pushers);
    } catch (err) {
        console.warn("[push] couldn't read the push PWA's tag", err);
    }
}

/**
 * iOS sideload push configuration storage (localStorage via scopedStorage).
 * Strictly no em dashes anywhere.
 */

import {
    parseIosSideloadPushConfig,
    type IosSideloadPushConfig,
    DEFAULT_IOS_SIDELOAD_PUSH_CONFIG,
} from "$lib/utils/iosSideloadPush";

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

// What a page showed last time, kept on this device per account. The page draws
// it right away and replaces it once the server has answered, so its sections
// do not move while it loads.
//
// A snapshot is only a stand-in: never base a destructive action on one.

import {
    readScoped,
    removeScoped,
    writeScoped,
} from "$lib/utils/scopedStorage";

const PAGES = ["security", "account", "profile"] as const;
export type SnapshotPage = (typeof PAGES)[number];

const storageKey = (page: SnapshotPage) => `page-snapshot:${page}`;

// Another version of the app may expect other fields, so its snapshot is ignored.
const APP_VERSION =
    typeof __APP_VERSION__ === "string" ? __APP_VERSION__ : "0.0.0";

export function readPageSnapshot<T>(
    page: SnapshotPage,
    userId: string | null,
): T | null {
    const stored = readScoped(storageKey(page), userId);
    if (stored === null) return null;
    try {
        const { version, data } = JSON.parse(stored);
        return version === APP_VERSION ? (data as T) : null;
    } catch {
        return null;
    }
}

export function writePageSnapshot<T>(
    page: SnapshotPage,
    userId: string | null,
    data: T,
): void {
    writeScoped(
        storageKey(page),
        userId,
        JSON.stringify({ version: APP_VERSION, data }),
    );
}

/** Forget every page of an account that is removed from this device. */
export function clearPageSnapshots(userId: string): void {
    for (const page of PAGES) removeScoped(storageKey(page), userId);
}

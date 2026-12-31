/**
 * Loads and validates a plugin repo's index.json from the branch head. Shared
 * by the plugin browser (PluginsSettings) and the widget picker (AddWidgetDialog).
 * Install paths do not use this: they re-fetch the index at a pinned commit.
 */
import { t } from "$lib/i18n";
import {
    normalizeRepoRef,
    parseIndex,
    rawUrl,
    repoKey,
    type ParsedIndex,
} from "./repo";

const storageKey = (ref: string) => `plugin-repo-index:${repoKey(ref)}`;

/**
 * The index of `ref` as it was fetched last time on this device, to show while
 * the current one loads. Null when there is none.
 */
export function readStoredRepoIndex(ref: string): ParsedIndex | null {
    try {
        const stored = localStorage.getItem(storageKey(ref));
        return stored === null ? null : parseIndex(JSON.parse(stored));
    } catch {
        return null;
    }
}

function storeRepoIndex(ref: string, json: unknown): void {
    try {
        localStorage.setItem(storageKey(ref), JSON.stringify(json));
    } catch {
        // storage is full or blocked: the next visit loads without it
    }
}

export function forgetStoredRepoIndex(ref: string): void {
    try {
        localStorage.removeItem(storageKey(ref));
    } catch {
        // ignore
    }
}

/** Fetches and parses `ref`'s index.json. Throws an Error with a user-facing message. */
export async function fetchRepoIndex(ref: string): Promise<ParsedIndex> {
    const parsed = normalizeRepoRef(ref);
    let res: Response;
    try {
        res = await fetch(rawUrl(parsed, "index.json"));
    } catch (e) {
        // A Forgejo or Gitea server that doesn't allow cross-origin requests
        // fails here with no status, like one that is down.
        if (parsed.host) {
            throw new Error(
                t("pluginsSettings.customRepoUnreachable", {
                    host: parsed.host,
                }),
            );
        }
        throw e;
    }
    if (!res.ok) {
        throw new Error(
            t("pluginsSettings.noIndexJson", { status: res.status }),
        );
    }
    const json: unknown = await res.json();
    const index = parseIndex(json);
    storeRepoIndex(ref, json);
    return index;
}

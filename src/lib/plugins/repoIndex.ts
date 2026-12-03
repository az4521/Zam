/**
 * Loads and validates a plugin repo's index.json from the branch head. Shared
 * by the plugin browser (PluginsSettings) and the widget picker (AddWidgetDialog).
 * Install paths do not use this: they re-fetch the index at a pinned commit.
 */
import { t } from "$lib/i18n";
import { normalizeRepoRef, parseIndex, rawUrl, type ParsedIndex } from "./repo";

/** Fetches and parses `ref`'s index.json. Throws an Error with a user-facing message. */
export async function fetchRepoIndex(ref: string): Promise<ParsedIndex> {
    const parsed = normalizeRepoRef(ref);
    const res = await fetch(rawUrl(parsed, "index.json"));
    if (!res.ok) {
        throw new Error(
            t("pluginsSettings.noIndexJson", { status: res.status }),
        );
    }
    return parseIndex(await res.json());
}

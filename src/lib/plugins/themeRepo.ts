/**
 * Installs and updates colour themes published in a plugin repo's index.json
 * `themes` list. A theme is data, not code: its file is fetched at one pinned
 * commit, verified against the index's size and SHA-256, sanitised with the
 * share-code rules, and saved as a custom preset that remembers the repo, id,
 * version and commit it came from.
 */
import { t } from "$lib/i18n";
import { settingsState, saveCustomPreset } from "$lib/stores/settings.svelte";
import {
    activateSharedPreset,
    type ActivatedPreset,
} from "$lib/utils/themeCodeApply";
import {
    sanitizeSharedPresetObject,
    type SharedPreset,
} from "$lib/utils/themeShare";
import type { CustomPreset, ThemePresetSource } from "$lib/utils/themePreset";
import { resolveCommitSha } from "./commitSha";
import {
    normalizeRepoRef,
    pinnedFileUrl,
    repoKey,
    THEME_MAX_BYTES,
    type ThemeIndexEntry,
} from "./repo";
import { readVerifiedFile } from "./widgetRepo";

/** A theme file, sanitised, with the provenance its preset will carry. */
export interface FetchedTheme {
    preset: SharedPreset;
    source: ThemePresetSource;
}

/**
 * The name of the custom preset installed from theme `id` of `repo`, or null.
 * Repos are compared by their canonical key, so case does not matter.
 */
export function findRepoThemePreset(
    presets: Readonly<Record<string, CustomPreset>>,
    repo: string,
    id: string,
): string | null {
    const key = repoKey(repo);
    for (const [name, preset] of Object.entries(presets)) {
        if (
            preset.source &&
            preset.source.id === id &&
            repoKey(preset.source.repo) === key
        ) {
            return name;
        }
    }
    return null;
}

/**
 * Downloads theme `entry` from `repo` at its current branch head, pinned to
 * the commit it resolves to, verifies size and SHA-256 against the index
 * entry, and sanitises the file. Throws an Error with a user-facing message
 * on any failure, including a file that is not a theme.
 */
export async function fetchRepoTheme(
    repo: string,
    entry: ThemeIndexEntry,
): Promise<FetchedTheme> {
    if (entry.size > THEME_MAX_BYTES) {
        throw new Error(t("themeRepo.invalidTheme"));
    }
    const ref = normalizeRepoRef(repo);
    const sha = await resolveCommitSha(ref);
    const res = await fetch(pinnedFileUrl(ref, sha, ...entry.path.split("/")));
    if (!res.ok) {
        throw new Error(t("themeRepo.fetchFailed", { status: res.status }));
    }
    const bytes = await readVerifiedFile(res, entry);
    let parsed: unknown;
    try {
        parsed = JSON.parse(new TextDecoder().decode(bytes));
    } catch {
        throw new Error(t("themeRepo.invalidTheme"));
    }
    const sanitized = sanitizeSharedPresetObject(parsed);
    if (!sanitized) throw new Error(t("themeRepo.invalidTheme"));
    return {
        // The index name is the one shown in the list and used for the preset.
        preset: { ...sanitized, name: entry.name },
        source: {
            repo: repoKey(ref),
            id: entry.id,
            version: entry.version,
            sha,
        },
    };
}

/**
 * Installs theme `entry` from `repo` as a new custom preset (or reuses the
 * identical one already installed) and makes it active. The name is deduped
 * the same way as a share code. Returns the same undo info as a share code.
 */
export async function installRepoTheme(
    repo: string,
    entry: ThemeIndexEntry,
): Promise<ActivatedPreset> {
    const { preset, source } = await fetchRepoTheme(repo, entry);
    return activateSharedPreset(preset, { source });
}

/**
 * Overwrites the preset `presetName` with the current version of theme
 * `entry` from `repo`: base, colours, CSS and source. The name is kept, and
 * the font is kept too (repo themes carry none). The preset stays active if
 * it was. Local edits to the preset are lost.
 */
export async function updateRepoTheme(
    presetName: string,
    repo: string,
    entry: ThemeIndexEntry,
): Promise<void> {
    if (!settingsState.themePresets[presetName]) {
        throw new Error(t("themeRepo.notInstalled"));
    }
    const { preset, source } = await fetchRepoTheme(repo, entry);
    // The download takes time: the preset may have been deleted meanwhile.
    if (!settingsState.themePresets[presetName]) {
        throw new Error(t("themeRepo.notInstalled"));
    }
    saveCustomPreset(
        presetName,
        preset.base,
        preset.colors,
        undefined,
        preset.css ?? null,
        { source },
    );
}

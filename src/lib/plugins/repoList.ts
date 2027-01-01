/**
 * Pure helpers for the Plugin Manager (item 4): the non-removable official repo
 * merged with user-added repos (deduped), add-repo validation, and a stable
 * installed-list sort. No DOM/SDK/localStorage/fetch — unit-testable.
 */
import { t } from "$lib/i18n";
import { formatRepoRef, normalizeRepoRef, repoKey, type RepoRef } from "./repo";

/** The built-in official plugin source (spec §4). Non-removable in the UI. */
export const OFFICIAL_REPO = "az4521/zam-plugins";

export interface RepoRecord {
    /** The repo ref as entered (or the official constant). */
    ref: string;
    /** True for the built-in official repo — cannot be removed. */
    official: boolean;
}

/** Canonical dedupe identity (repoKey): lowercased owner/repo (GitHub, Forgejo
 *  and Gitea are case-insensitive) plus the case-sensitive branch, prefixed by
 *  the server for repos not on GitHub. `null` when the ref does not parse. */
export function repoIdentity(ref: string): string | null {
    try {
        return repoKey(normalizeRepoRef(ref));
    } catch {
        return null;
    }
}

/** Merge the official repo (always first, `official:true`) with user repos,
 *  dropping invalid refs and any duplicate of the official repo or an earlier
 *  user entry. */
export function mergeRepoList(userRepos: readonly string[]): RepoRecord[] {
    const seen = new Set<string>();
    const officialId = repoIdentity(OFFICIAL_REPO);
    if (officialId) seen.add(officialId);
    const out: RepoRecord[] = [{ ref: OFFICIAL_REPO, official: true }];
    for (const ref of userRepos) {
        const id = repoIdentity(ref);
        if (!id || seen.has(id)) continue;
        seen.add(id);
        out.push({ ref, official: false });
    }
    return out;
}

/** Where a repo being added lives: GitHub, or a Forgejo or Gitea server. */
export type RepoHostKind = "github" | "custom";

export interface AddRepoResult {
    ok: boolean;
    /** Normalized ref to persist (on success): `owner/repo[@branch]`, or
     *  `https://host/owner/repo[@branch]` for a custom server. */
    normalized?: string;
    /** Human message for the UI (on failure). */
    reason?: string;
}

/** Validate a candidate repo for adding: must parse, must be on the kind of
 *  server chosen, must not be the official repo, must not duplicate an
 *  existing user repo. Returns the normalized ref to persist (`@branch`
 *  omitted when it is the default `main`). For a custom server, `https://`
 *  may be left out.
 *  @param allowOfficial — skip the official-repo check (DEV only). */
export function canAddRepo(
    userRepos: readonly string[],
    candidate: string,
    allowOfficial = false,
    kind: RepoHostKind = "github",
): AddRepoResult {
    let trimmed = (candidate ?? "").trim();
    if (!trimmed) {
        return {
            ok: false,
            reason:
                kind === "custom"
                    ? t("repoList.enterACustomRepoUrl")
                    : t("repoList.enterARepoOwnerRepoOr"),
        };
    }
    if (kind === "custom" && !/^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)) {
        trimmed = `https://${trimmed}`;
    }
    let ref: RepoRef;
    try {
        ref = normalizeRepoRef(trimmed);
    } catch (e) {
        return { ok: false, reason: (e as Error).message };
    }
    if (kind === "github" && ref.host) {
        return { ok: false, reason: t("repoList.notAGithubRepo") };
    }
    if (kind === "custom" && !ref.host) {
        return { ok: false, reason: t("repoList.enterACustomRepoUrl") };
    }
    const id = repoKey(ref);
    if (!allowOfficial && id === repoIdentity(OFFICIAL_REPO)) {
        return {
            ok: false,
            reason: t("repoList.thatIsTheOfficialRepoAlready"),
        };
    }
    for (const existing of userRepos) {
        if (repoIdentity(existing) === id) {
            return { ok: false, reason: t("repoList.thatRepoIsAlreadyAdded") };
        }
    }
    return { ok: true, normalized: formatRepoRef(ref) };
}

/** Stable display order for the Installed list: built-ins first, then repo
 *  plugins, then local-folder ones (the server's own come before the repo ones), each group alphabetized by name
 *  (case-insensitive), id as tiebreak. Returns a new array (does not mutate
 *  the input). */
export function sortInstalledPlugins<
    T extends {
        source: "builtin" | "repo" | "local" | "hosted";
        name: string;
        id: string;
    },
>(items: readonly T[]): T[] {
    const rank = { builtin: 0, hosted: 1, repo: 2, local: 3 } as const;
    return [...items].sort((a, b) => {
        if (a.source !== b.source) return rank[a.source] - rank[b.source];
        const byName = a.name.localeCompare(b.name, undefined, {
            sensitivity: "base",
        });
        return byName !== 0 ? byName : a.id.localeCompare(b.id);
    });
}

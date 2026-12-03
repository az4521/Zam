import { commitShaApiUrl, isCommitSha, type normalizeRepoRef } from "./repo";

/**
 * Resolve a branch to a commit SHA via the GitHub API. Called ONLY at install,
 * update, and the boot migration for unpinned plugins. Throws on failure.
 * Shared by plugin installs (pluginBoot.ts) and widget installs (widgetRepo.ts).
 */
export async function resolveCommitSha(
    ref: ReturnType<typeof normalizeRepoRef>,
): Promise<string> {
    const url = commitShaApiUrl(ref);
    const res = await fetch(url, {
        headers: { Accept: "application/vnd.github.sha" },
    });
    if (!res.ok) {
        throw new Error(
            `Couldn't resolve ${ref.owner}/${ref.repo}@${ref.branch} to a commit (HTTP ${res.status})`,
        );
    }
    const sha = await res.text();
    if (!isCommitSha(sha.trim())) {
        throw new Error(
            `GitHub API returned invalid SHA for ${ref.owner}/${ref.repo}@${ref.branch}`,
        );
    }
    return sha.trim();
}

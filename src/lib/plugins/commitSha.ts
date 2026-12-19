import { Capacitor, registerPlugin } from "@capacitor/core";
import { isMobileNative } from "../utils/mobileNative";
import {
    commitShaApiUrl,
    hasDevPluginApiBase,
    isCommitSha,
    type normalizeRepoRef,
} from "./repo";
import { parseRefAdvertisement, shaForBranch } from "./gitRefs";

type Ref = ReturnType<typeof normalizeRepoRef>;

/** How long one repo's ref advertisement is reused (one update check). */
const ADVERT_TTL_MS = 60_000;

/**
 * Where the lookups come from. Production wires the native git ref fetch
 * (desktop shell, Android, iOS) and the GitHub API; tests inject fakes.
 */
export interface CommitShaDeps {
    /** True when this device can fetch git ref advertisements itself. */
    nativeAvailable: () => boolean;
    /** The advertisement text for owner/repo, or null on failure. */
    nativeRefsText: (owner: string, repo: string) => Promise<string | null>;
    /** The GitHub REST API (unauthenticated, rate limited). */
    api: (url: string, init: RequestInit) => Promise<Response>;
    /** True when a dev build points lookups at a local stand-in. */
    devApiOverride: () => boolean;
    now: () => number;
}

async function resolveViaApi(
    ref: Ref,
    api: CommitShaDeps["api"],
): Promise<string> {
    const url = commitShaApiUrl(ref);
    const res = await api(url, {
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

/**
 * A resolver with its own advertisement cache. The cache is per lowercase
 * owner/repo for ADVERT_TTL_MS, and concurrent lookups share one in-flight
 * request, so an update check over many plugins from one repo fetches once.
 */
export function createCommitShaResolver(
    deps: CommitShaDeps,
): (ref: Ref) => Promise<string> {
    const cache = new Map<
        string,
        { at: number; refs: Promise<Map<string, string> | null> }
    >();

    function advertisement(owner: string, repo: string) {
        const key = `${owner}/${repo}`.toLowerCase();
        const now = deps.now();
        const hit = cache.get(key);
        if (hit && now - hit.at < ADVERT_TTL_MS) return hit.refs;
        const refs = (async () => {
            try {
                const text = await deps.nativeRefsText(owner, repo);
                return text === null ? null : parseRefAdvertisement(text);
            } catch {
                return null;
            }
        })();
        cache.set(key, { at: now, refs });
        return refs;
    }

    return async (ref: Ref): Promise<string> => {
        // A SHA as the branch, or a dev API override: keep the API path.
        if (
            !isCommitSha(ref.branch) &&
            !deps.devApiOverride() &&
            deps.nativeAvailable()
        ) {
            const refs = await advertisement(ref.owner, ref.repo);
            const sha = refs ? shaForBranch(refs, ref.branch) : null;
            if (sha) return sha;
        }
        return resolveViaApi(ref, deps.api);
    };
}

let mobilePlugin: {
    fetch(o: {
        owner: string;
        repo: string;
    }): Promise<{ text: string | null } | null | undefined>;
} | null = null;

function isMobileNativePlatform(): boolean {
    try {
        return Capacitor.isNativePlatform() && isMobileNative();
    } catch {
        return false;
    }
}

function desktopGitRefs() {
    return typeof window !== "undefined" ? window.desktop?.gitRefs : undefined;
}

const productionDeps: CommitShaDeps = {
    nativeAvailable: () =>
        desktopGitRefs() !== undefined || isMobileNativePlatform(),
    nativeRefsText: async (owner, repo) => {
        const desktop = desktopGitRefs();
        if (desktop) return desktop.fetch(owner, repo);
        if (!mobilePlugin) {
            mobilePlugin =
                registerPlugin<NonNullable<typeof mobilePlugin>>("GitRefs");
        }
        const r = await mobilePlugin.fetch({ owner, repo });
        return r && typeof r.text === "string" ? r.text : null;
    },
    api: (url, init) => fetch(url, init),
    devApiOverride: hasDevPluginApiBase,
    now: () => Date.now(),
};

const resolver = createCommitShaResolver(productionDeps);

/**
 * Resolve a branch to a commit SHA. Called ONLY at install, update, and the
 * boot migration for unpinned plugins. Tries the git ref advertisement on
 * desktop, Android, and iOS (not rate limited), then the GitHub API. Throws on failure.
 * Shared by plugin installs (pluginBoot.ts) and widget installs (widgetRepo.ts).
 */
export function resolveCommitSha(ref: Ref): Promise<string> {
    return resolver(ref);
}

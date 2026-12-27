import type { Manifest } from "./manifest";
import { isCommitSha, isSafeRelPath } from "./repo";

export interface PersistedPluginEntry {
    enabled: boolean;
    source: "builtin" | "repo" | "local" | "hosted";
    repoRef?: string;
    manifest?: Manifest;
    autoUpdate?: boolean;
    sha?: string;
    path?: string;
    /** Hosted plugins: where in the server's plugins folder it came from, and
     *  the version of the zip (hostedPlugins.ts). An entry with no manifest only
     *  remembers `enabled` for a plugin the server no longer has. */
    location?: string;
    stamp?: string;
}

export interface PersistedPluginState {
    version: 1;
    plugins: Record<string, PersistedPluginEntry>;
    repos: string[];
    autoUpdate: boolean;
}

export function emptyPersistedState(): PersistedPluginState {
    return { version: 1, plugins: {}, repos: [], autoUpdate: false };
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
    return typeof v === "object" && v !== null && !Array.isArray(v);
}

export function parsePersistedState(raw: string | null): PersistedPluginState {
    if (!raw) return emptyPersistedState();
    let data: unknown;
    try {
        data = JSON.parse(raw);
    } catch {
        return emptyPersistedState();
    }
    if (!isPlainObject(data) || data.version !== 1)
        return emptyPersistedState();
    if (!isPlainObject(data.plugins)) return emptyPersistedState();

    const out = emptyPersistedState();
    if (typeof data.autoUpdate === "boolean") out.autoUpdate = data.autoUpdate;
    for (const [id, rawEntry] of Object.entries(data.plugins)) {
        if (!isPlainObject(rawEntry)) continue;
        const enabled = rawEntry.enabled;
        const source = rawEntry.source;
        if (typeof enabled !== "boolean") continue;
        if (
            source !== "builtin" &&
            source !== "repo" &&
            source !== "local" &&
            source !== "hosted"
        )
            continue;
        const entry: PersistedPluginEntry = { enabled, source };
        if (typeof rawEntry.repoRef === "string")
            entry.repoRef = rawEntry.repoRef;
        if (isPlainObject(rawEntry.manifest))
            entry.manifest = rawEntry.manifest as unknown as Manifest;
        if (typeof rawEntry.autoUpdate === "boolean")
            entry.autoUpdate = rawEntry.autoUpdate;
        // Keep sha only if it's a valid commit sha
        if (typeof rawEntry.sha === "string" && isCommitSha(rawEntry.sha))
            entry.sha = rawEntry.sha;
        // Keep path only if it's a safe relative path
        if (typeof rawEntry.path === "string" && isSafeRelPath(rawEntry.path))
            entry.path = rawEntry.path;
        if (typeof rawEntry.location === "string")
            entry.location = rawEntry.location;
        if (typeof rawEntry.stamp === "string") entry.stamp = rawEntry.stamp;
        out.plugins[id] = entry;
    }
    if (Array.isArray(data.repos)) {
        out.repos = data.repos.filter(
            (r): r is string => typeof r === "string",
        );
    }
    return out;
}

export function serializePersistedState(state: PersistedPluginState): string {
    return JSON.stringify(state);
}

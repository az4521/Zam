/**
 * Pure repo-ref normalization and plugin-index parsing. Turns GitHub slugs/URLs,
 * and https URLs of repos on a Forgejo or Gitea server, into a canonical
 * {host?,owner,repo,branch} ref, builds the URLs for fetching plugin files
 * (raw.githubusercontent.com, or the server's /api/v1), and validates the repo's
 * index.json schema. No imports except semver — kept pure for unit-testability.
 */

import { t } from "$lib/i18n";
import { BUNDLE_MAX_BYTES } from "$lib/utils/widgetBundle";
import { MAX_ICON_BYTES } from "$lib/utils/widgetPresence";
import { sanitizeThemeColors, type ThemeColors } from "$lib/utils/themePalette";
import type { ThemeBase } from "$lib/utils/themePreset";
import { isValidSemver } from "./semver";

const VALID_NAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

const RAW_BASE = "https://raw.githubusercontent.com/";
const API_BASE = "https://api.github.com/";

/** Dev builds only: a plugin repo served locally stands in for GitHub
 *  (localStorage "zam.dev.pluginRawBase" / "zam.dev.pluginApiBase", each an
 *  absolute URL ending in "/"). Production builds always use GitHub. */
function devBase(key: string): string | null {
    if (!import.meta.env?.DEV) return null;
    try {
        const v = globalThis.localStorage?.getItem(key) ?? null;
        return v && /^https?:\/\/[^\s]+\/$/.test(v) ? v : null;
    } catch {
        return null;
    }
}

export interface RepoRef {
    /**
     * The Forgejo or Gitea server the repo is on (lowercase host, optional
     * port), or absent for GitHub. Files come from its /api/v1, which serves
     * cross-origin requests when the server enables CORS.
     */
    host?: string;
    owner: string;
    repo: string;
    branch: string;
}

const GITHUB_HOSTS = new Set(["github.com", "www.github.com"]);

/** A DNS host name or IPv4 address, lowercase, with an optional port. Shared
 *  with the theme preset source check (utils/themePreset.ts), which accepts
 *  the keys repoKey() makes from it. */
export const HOST_SOURCE =
    "[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*(?::\\d{1,5})?";
const HOST_PATTERN = new RegExp(`^${HOST_SOURCE}$`);

export interface PluginIndexEntry {
    id: string;
    name: string;
    version: string;
    description: string;
    author: string;
    path: string;
}

/** Largest theme file accepted, in bytes (also the index's size cap). */
export const THEME_MAX_BYTES = 65536;

/** A colour theme published in a repo's index.json `themes` list. */
export interface ThemeIndexEntry {
    id: string;
    name: string;
    version: string;
    description: string;
    author: string;
    /** Repo-relative path, always "themes/<id>/theme.json". */
    path: string;
    /** Lowercase hex SHA-256 of the file bytes at the pinned commit. */
    sha256: string;
    /** Exact byte length of the file, at most THEME_MAX_BYTES. */
    size: number;
    /** The base the colours are laid over. */
    base: ThemeBase;
    /** Colour overrides, sanitised. Drawn as swatches before install. */
    colors: ThemeColors;
}

/** A single-file room widget published in a repo's index.json `widgets` list. */
export interface WidgetIndexEntry {
    id: string;
    name: string;
    version: string;
    description: string;
    author: string;
    /** Repo-relative path, always ending in ".html". */
    path: string;
    /** Lowercase hex SHA-256 of the file bytes at the pinned commit. */
    sha256: string;
    /** Exact byte length of the file. */
    size: number;
    /** Optional PNG icon at the same pinned commit, used as the widget's avatar. */
    icon?: WidgetIconEntry;
}

/** The icon of a widget index entry: a PNG file, verified like the widget. */
export interface WidgetIconEntry {
    /** Repo-relative path, always ending in ".png". */
    path: string;
    /** Lowercase hex SHA-256 of the icon bytes at the pinned commit. */
    sha256: string;
    /** Exact byte length of the icon, at most MAX_ICON_BYTES. */
    size: number;
}

/** The validated contents of a repo's index.json. */
export interface ParsedIndex {
    plugins: PluginIndexEntry[];
    widgets: WidgetIndexEntry[];
    themes: ThemeIndexEntry[];
}

/**
 * Normalize a repo reference (slug or URL) into a canonical RepoRef.
 * GitHub: owner/repo, owner/repo@branch, https://github.com/owner/repo,
 * https://github.com/owner/repo/tree/branch (and http://, www., trailing .git, trailing /).
 * Any other server (Forgejo, Gitea): https://host/owner/repo, with @branch,
 * /src/branch/<branch>, trailing .git or trailing / allowed; https only.
 * Throws Error on invalid input.
 */
export function normalizeRepoRef(slugOrUrl: string): RepoRef {
    if (typeof slugOrUrl !== "string") {
        throw new Error(t("repo.repoReferenceMustBeAString"));
    }

    if (!slugOrUrl || slugOrUrl.trim() === "") {
        throw new Error(t("repo.repoReferenceCannotBeEmpty"));
    }

    let input = slugOrUrl.trim();
    let host: string | undefined;

    const url = input.match(/^(https?):\/\/([^/?#]*)([^?#]*)/i);
    if (url) {
        const urlHost = url[2].toLowerCase();
        input = url[3].replace(/^\//, "");
        if (!GITHUB_HOSTS.has(urlHost)) {
            if (url[1].toLowerCase() !== "https") {
                throw new Error(t("repo.customRepoNeedsHttps"));
            }
            if (!HOST_PATTERN.test(urlHost)) {
                throw new Error(t("repo.invalidRepoHost"));
            }
            host = urlHost;
        }
    } else if (input.toLowerCase().startsWith("github.com/")) {
        // Strip github.com/ prefix if present (case-insensitive)
        input = input.slice("github.com/".length);
    }

    // Strip trailing slash
    if (input.endsWith("/")) {
        input = input.slice(0, -1);
    }

    // Strip trailing .git
    if (input.endsWith(".git")) {
        input = input.slice(0, -4);
    }

    // Parse branch from @branch suffix, /tree/branch (GitHub) or
    // /src/branch/branch (Forgejo and Gitea)
    let branch = "main";
    let ownerRepoPart = input;

    // Check for /tree/<branch> (or /src/branch/<branch>) first
    const treeMatch = input.match(
        host
            ? /^([^/]+\/[^/]+)\/src\/branch\/(.+)$/
            : /^([^/]+\/[^/]+)\/tree\/(.+)$/,
    );
    if (treeMatch) {
        ownerRepoPart = treeMatch[1];
        branch = treeMatch[2];
    } else {
        // Check for @branch suffix
        const atIndex = input.indexOf("@");
        if (atIndex !== -1) {
            ownerRepoPart = input.slice(0, atIndex);
            branch = input.slice(atIndex + 1);
        }
    }

    // Validate branch
    if (!branch) {
        throw new Error(t("repo.branchCannotBeEmpty"));
    }
    if (/\s/.test(branch)) {
        throw new Error("Branch cannot contain whitespace");
    }
    if (branch.includes("..")) {
        throw new Error(t("repo.branchCannotContain"));
    }

    // Parse owner/repo
    const parts = ownerRepoPart.split("/");

    // Reject extra path segments (anything beyond owner/repo)
    if (parts.length > 2) {
        throw new Error(t("repo.invalidRepoReferenceExtraPathSegments"));
    }

    if (parts.length !== 2) {
        throw new Error(t("repo.invalidRepoReferenceMustBeOwner"));
    }

    const [owner, repo] = parts;

    // Validate owner
    if (!owner || owner.trim() === "") {
        throw new Error(t("repo.ownerCannotBeEmpty"));
    }
    if (!VALID_NAME_PATTERN.test(owner)) {
        throw new Error(t("repo.invalidOwnerMustMatchAZa"));
    }

    // Validate repo
    if (!repo || repo.trim() === "") {
        throw new Error(t("repo.repoCannotBeEmpty"));
    }
    if (!VALID_NAME_PATTERN.test(repo)) {
        throw new Error(t("repo.invalidRepoMustMatchAZa"));
    }

    return host ? { host, owner, repo, branch } : { owner, repo, branch };
}

/**
 * The ref as it is saved and shown: `owner/repo` on GitHub, or
 * `https://host/owner/repo` on another server, plus `@branch` unless the
 * branch is `main`. normalizeRepoRef reads it back unchanged.
 */
export function formatRepoRef(ref: RepoRef): string {
    const base = ref.host
        ? `https://${ref.host}/${ref.owner}/${ref.repo}`
        : `${ref.owner}/${ref.repo}`;
    return ref.branch === "main" ? base : `${base}@${ref.branch}`;
}

/** The Forgejo/Gitea API root of a repo on another server. */
function forgeApiRepo(ref: RepoRef): string {
    return `https://${ref.host}/api/v1/repos/${ref.owner}/${ref.repo}/`;
}

/**
 * Build the URL for fetching a file from a repo ref at its branch head
 * (raw.githubusercontent.com, or the server's raw-file API).
 * Strips one leading slash from path to avoid double slashes.
 */
export function rawUrl(ref: RepoRef, path: string): string {
    // Strip one leading slash from path
    const cleanPath = path.startsWith("/") ? path.slice(1) : path;
    if (ref.host) {
        const encoded = cleanPath.split("/").map(encodeURIComponent).join("/");
        return `${forgeApiRepo(ref)}raw/${encoded}?ref=${encodeURIComponent(ref.branch)}`;
    }
    return `${devBase("zam.dev.pluginRawBase") ?? RAW_BASE}${ref.owner}/${ref.repo}/${ref.branch}/${cleanPath}`;
}

/**
 * Check whether a relative path is safe (no .., /, \, :, and each segment
 * matches [A-Za-z0-9._-]+). Used to validate plugin paths, manifest entry, and
 * index paths before building URLs.
 */
export function isSafeRelPath(p: string): boolean {
    if (typeof p !== "string" || p === "") return false;
    if (p.includes("\\") || p.includes(":")) return false;
    const segments = p.split("/");
    if (segments.length === 0) return false;
    // No empty segments (leading/trailing/double slash), no . or ..
    for (const seg of segments) {
        if (seg === "" || seg === "." || seg === "..") return false;
        if (!/^[A-Za-z0-9._-]+$/.test(seg)) return false;
    }
    return true;
}

/**
 * Check whether a string is a valid Git commit SHA (40 lowercase hex characters).
 */
export function isCommitSha(s: string): boolean {
    return typeof s === "string" && /^[0-9a-f]{40}$/.test(s);
}

/**
 * Build a pinned raw.githubusercontent.com URL using a commit SHA. The ONLY
 * URL builder for plugin files (manifest, bundle). Throws unless the SHA is
 * a valid commit SHA and all path parts are safe relative paths.
 */
export function pinnedFileUrl(
    ref: RepoRef,
    sha: string,
    ...parts: string[]
): string {
    if (!isCommitSha(sha)) {
        throw new Error(`Invalid commit SHA: ${sha}`);
    }
    for (const part of parts) {
        if (!isSafeRelPath(part)) {
            throw new Error(`Unsafe path component: ${part}`);
        }
    }
    const path = parts.join("/");
    if (ref.host) return `${forgeApiRepo(ref)}raw/${path}?ref=${sha}`;
    return `${devBase("zam.dev.pluginRawBase") ?? RAW_BASE}${ref.owner}/${ref.repo}/${sha}/${path}`;
}

/** True when a dev build points plugin lookups at a local stand-in for GitHub. */
export function hasDevPluginApiBase(): boolean {
    return devBase("zam.dev.pluginApiBase") !== null;
}

/**
 * Build the API URL for resolving a branch to a commit SHA: GitHub's commits
 * API (answers with the bare SHA), or the server's branch API (JSON whose
 * `commit.id` is the SHA).
 */
export function commitShaApiUrl(ref: RepoRef): string {
    if (ref.host) {
        return `${forgeApiRepo(ref)}branches/${encodeURIComponent(ref.branch)}`;
    }
    return `${devBase("zam.dev.pluginApiBase") ?? API_BASE}repos/${ref.owner}/${ref.repo}/commits/${encodeURIComponent(ref.branch)}`;
}

/**
 * Build a canonical repo key (owner/repo@branch, with owner and repo lowercased;
 * https://host/owner/repo@branch for another server, host lowercased too).
 * If the input is a RepoRef, use it directly; if it's a string, try to parse it
 * first, falling back to the raw string if parsing fails.
 */
export function repoKey(refOrString: RepoRef | string): string {
    let ref: RepoRef;
    if (typeof refOrString === "string") {
        try {
            ref = normalizeRepoRef(refOrString);
        } catch {
            return refOrString;
        }
    } else {
        ref = refOrString;
    }
    const ownerRepo = `${ref.owner.toLowerCase()}/${ref.repo.toLowerCase()}@${ref.branch}`;
    return ref.host ? `https://${ref.host}/${ownerRepo}` : ownerRepo;
}

/**
 * Parse a repo index.json (schema 1) into its plugins, widgets and themes.
 * Throws on bad top-level structure (not object, missing/wrong schema, plugins not array,
 * widgets or themes present but not an array). Missing `widgets` or `themes` yield [].
 * Drops individual invalid entries (missing fields, invalid semver, unsafe paths,
 * bad hashes or sizes) rather than throwing.
 */
export function parseIndex(input: unknown): ParsedIndex {
    // Top-level validation: must be object
    if (typeof input !== "object" || input === null || Array.isArray(input)) {
        throw new Error("Index must be an object");
    }

    const obj = input as Record<string, unknown>;

    // Validate schema
    if (!("schema" in obj)) {
        throw new Error("Index missing required 'schema' field");
    }
    if (obj.schema !== 1) {
        throw new Error("Unsupported schema version (expected 1)");
    }

    // Validate plugins is an array
    if (!("plugins" in obj)) {
        throw new Error("Index missing required 'plugins' field");
    }
    if (!Array.isArray(obj.plugins)) {
        throw new Error("Index 'plugins' must be an array");
    }

    // Widgets and themes are optional; when present they must be arrays.
    if (
        "widgets" in obj &&
        obj.widgets !== undefined &&
        !Array.isArray(obj.widgets)
    ) {
        throw new Error("Index 'widgets' must be an array");
    }
    if (
        "themes" in obj &&
        obj.themes !== undefined &&
        !Array.isArray(obj.themes)
    ) {
        throw new Error("Index 'themes' must be an array");
    }

    // Filter and validate individual entries
    const result: PluginIndexEntry[] = [];

    for (const entry of obj.plugins) {
        // Entry must be an object
        if (
            typeof entry !== "object" ||
            entry === null ||
            Array.isArray(entry)
        ) {
            continue; // drop non-object entries
        }

        const e = entry as Record<string, unknown>;

        // All required fields must be non-empty strings
        const id = e.id;
        const name = e.name;
        const version = e.version;
        const description = e.description;
        const author = e.author;
        const path = e.path;

        if (
            typeof id !== "string" ||
            id.trim() === "" ||
            typeof name !== "string" ||
            name.trim() === "" ||
            typeof version !== "string" ||
            version.trim() === "" ||
            typeof description !== "string" ||
            description.trim() === "" ||
            typeof author !== "string" ||
            author.trim() === "" ||
            typeof path !== "string" ||
            path.trim() === ""
        ) {
            continue; // drop entries missing required fields
        }

        // Version must be valid semver
        if (!isValidSemver(version)) {
            continue; // drop entries with invalid version
        }

        // Path must be safe
        if (!isSafeRelPath(path)) {
            continue; // drop entries with unsafe path
        }

        // Entry is valid
        result.push({ id, name, version, description, author, path });
    }

    return {
        plugins: result,
        widgets: Array.isArray(obj.widgets)
            ? parseWidgetEntries(obj.widgets)
            : [],
        themes: Array.isArray(obj.themes) ? parseThemeEntries(obj.themes) : [],
    };
}

/**
 * Validate the `themes` array of a repo index. Invalid entries are dropped.
 * Same id/semver rules as plugins, plus: path is exactly
 * "themes/<id>/theme.json", sha256 is 64 lowercase hex, size is an integer in
 * 1..THEME_MAX_BYTES, and base is dark, light or amoled. Colours are sanitised.
 */
function parseThemeEntries(list: unknown[]): ThemeIndexEntry[] {
    const out: ThemeIndexEntry[] = [];
    for (const entry of list) {
        if (
            typeof entry !== "object" ||
            entry === null ||
            Array.isArray(entry)
        ) {
            continue;
        }
        const e = entry as Record<string, unknown>;
        const strs = [
            e.id,
            e.name,
            e.version,
            e.description,
            e.author,
            e.path,
            e.sha256,
        ];
        if (strs.some((v) => typeof v !== "string" || v.trim() === "")) {
            continue;
        }
        const id = e.id as string;
        const version = e.version as string;
        const path = e.path as string;
        const sha256 = e.sha256 as string;
        const size = e.size;
        const base = e.base;

        if (!isValidSemver(version)) continue;
        if (!isSafeRelPath(path) || path !== `themes/${id}/theme.json`) {
            continue;
        }
        if (!SHA256_HEX.test(sha256)) continue;
        if (
            typeof size !== "number" ||
            !Number.isInteger(size) ||
            size <= 0 ||
            size > THEME_MAX_BYTES
        ) {
            continue;
        }
        if (base !== "dark" && base !== "light" && base !== "amoled") continue;

        out.push({
            id,
            name: e.name as string,
            version,
            description: e.description as string,
            author: e.author as string,
            path,
            sha256,
            size,
            base,
            colors: sanitizeThemeColors(e.colors),
        });
    }
    return out;
}

const SHA256_HEX = /^[0-9a-f]{64}$/;

/**
 * Validate the `widgets` array of a repo index. Invalid entries are dropped.
 * Same id/semver/path rules as plugins, plus: path ends in ".html", sha256 is
 * 64 lowercase hex, and size is a positive integer within BUNDLE_MAX_BYTES.
 */
function parseWidgetEntries(list: unknown[]): WidgetIndexEntry[] {
    const out: WidgetIndexEntry[] = [];
    for (const entry of list) {
        if (
            typeof entry !== "object" ||
            entry === null ||
            Array.isArray(entry)
        ) {
            continue;
        }
        const e = entry as Record<string, unknown>;
        const strs = [
            e.id,
            e.name,
            e.version,
            e.description,
            e.author,
            e.path,
            e.sha256,
        ];
        if (strs.some((v) => typeof v !== "string" || v.trim() === "")) {
            continue;
        }
        const id = e.id as string;
        const name = e.name as string;
        const version = e.version as string;
        const description = e.description as string;
        const author = e.author as string;
        const path = e.path as string;
        const sha256 = e.sha256 as string;
        const size = e.size;

        if (!isValidSemver(version)) continue;
        if (!isSafeRelPath(path) || !path.endsWith(".html")) continue;
        if (!SHA256_HEX.test(sha256)) continue;
        if (
            typeof size !== "number" ||
            !Number.isInteger(size) ||
            size <= 0 ||
            size > BUNDLE_MAX_BYTES
        ) {
            continue;
        }

        const widget: WidgetIndexEntry = {
            id,
            name,
            version,
            description,
            author,
            path,
            sha256,
            size,
        };
        const icon = parseWidgetIcon(e.icon);
        if (icon) widget.icon = icon;
        out.push(widget);
    }
    return out;
}

/**
 * Validate a widget's optional `icon`. Returns null when it is absent or
 * invalid: a bad icon only drops the icon, never the widget.
 */
function parseWidgetIcon(raw: unknown): WidgetIconEntry | null {
    if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
        return null;
    }
    const i = raw as Record<string, unknown>;
    const { path, sha256, size } = i;
    if (typeof path !== "string" || !isSafeRelPath(path)) return null;
    if (!path.endsWith(".png")) return null;
    if (typeof sha256 !== "string" || !SHA256_HEX.test(sha256)) return null;
    if (
        typeof size !== "number" ||
        !Number.isInteger(size) ||
        size <= 0 ||
        size > MAX_ICON_BYTES
    ) {
        return null;
    }
    return { path, sha256, size };
}

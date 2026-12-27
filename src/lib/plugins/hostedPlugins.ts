/**
 * Plugins the server's owner installs for everyone: whatever sits in the
 * `plugins/` folder next to index.html, as folders or .zip files
 * (SELF_HOSTING.md). This module finds and reads them; pluginBoot installs the
 * result. No storage, SDK or store access.
 *
 * A static server can't be asked "what is in this folder" in one standard way,
 * so the names come from its directory listing (nginx JSON, Caddy JSON, or any
 * HTML listing) or, without one, from a hand-written `plugins/index.json`.
 */
import { filesUnder, findPluginDirs, readLocalPlugin } from "./localPlugin";
import { parseManifest, type Manifest } from "./manifest";
import { satisfiesMinAppVersion } from "./semver";

export const HOSTED_PLUGINS_PATH = "/plugins/";
/** A folder in the plugins folder may hold plugins one level down (a zip
 *  extracted into a folder of its own name, or a folder grouping several). */
const MAX_DEPTH = 2;
const TIMEOUT_MS = 60_000;

export interface HostedPlugin {
    /** Where it lives, relative to the plugins folder and URL-encoded:
     *  "dice/" for a folder, "dice.zip" for a zip. */
    location: string;
    manifest: Manifest;
    code: string;
    /** Asset bytes from a zip. Null for a folder: its assets are fetched from
     *  the server when the plugin asks for them. */
    assets: Map<string, ArrayBuffer> | null;
    /** Identifies this version of the zip, to skip reading it next time. */
    stamp?: string;
}

export interface HostedScan {
    plugins: HostedPlugin[];
    /** Zips that are still the version in `knownStamps`; not read. */
    unchanged: string[];
    /** Folders and zips that are there but could not be read. */
    errors: { location: string; error: string }[];
}

export interface HostedScanOptions {
    /** Absolute URL of the plugins folder, with a trailing slash. */
    base: string;
    appVersion: string;
    fetchFn?: typeof fetch;
    /** Zip location -> stamp of the copy this device already has. */
    knownStamps?: Record<string, string>;
}

/** One name in a folder as a safe, encoded URL segment ("dice/", "a%20b.zip"),
 *  or null when it is neither a folder nor a zip we should look at. */
function toEntry(name: string, isDir: boolean): string | null {
    const bare = name.replace(/^\.\//, "").replace(/\/+$/, "");
    if (!bare || bare.startsWith(".") || /[/\\]/.test(bare)) return null;
    if (bare === "node_modules" || bare === "__MACOSX") return null;
    if (isDir) return encodeURIComponent(bare) + "/";
    return /\.zip$/i.test(bare) ? encodeURIComponent(bare) : null;
}

function unique(entries: (string | null)[]): string[] {
    return [...new Set(entries.filter((e): e is string => e !== null))].sort();
}

/** `plugins/index.json`: an array of folder and .zip names. Null when it is
 *  anything else. */
export function parseHostedIndex(raw: unknown): string[] | null {
    if (!Array.isArray(raw)) return null;
    return unique(
        raw.map((n) =>
            typeof n === "string" ? toEntry(n, !/\.zip$/i.test(n)) : null,
        ),
    );
}

/** Folders and zips named in a server's directory listing. A page that is not
 *  a listing (the app itself, from an SPA fallback) gives none. */
export function parseListing(body: string, url: string): string[] {
    try {
        const json: unknown = JSON.parse(body);
        if (!Array.isArray(json)) return [];
        return unique(
            json.map((e) => {
                if (typeof e?.name !== "string") return null;
                // nginx: type "directory"; Caddy: is_dir.
                return toEntry(
                    e.name,
                    e.type === "directory" || e.is_dir === true,
                );
            }),
        );
    } catch {
        // Not JSON: an HTML listing.
    }
    const doc = new DOMParser().parseFromString(body, "text/html");
    return unique(
        [...doc.querySelectorAll("a[href]")].map((a) => {
            try {
                const target = new URL(a.getAttribute("href") ?? "", url);
                // Column sorting links and the parent folder are not entries.
                if (target.search || !target.href.startsWith(url)) return null;
                const rel = target.href.slice(url.length);
                return toEntry(decodeURIComponent(rel), rel.endsWith("/"));
            } catch {
                return null;
            }
        }),
    );
}

/** A zip's files by path, folders and junk left out. */
export async function unzipFiles(
    bytes: Uint8Array,
): Promise<Map<string, Blob>> {
    const { unzipSync } = await import("fflate");
    const entries = unzipSync(bytes, {
        filter: (f) =>
            !/[/\\]$/.test(f.name) &&
            !/(^|[/\\])(node_modules|\.git|__MACOSX)[/\\]/.test(f.name),
    });
    const out = new Map<string, Blob>();
    // Older Windows tools write backslashes into zips.
    for (const [name, data] of Object.entries(entries))
        out.set(name.replace(/\\/g, "/"), new Blob([data as BlobPart]));
    return out;
}

function stampOf(res: Response): string | undefined {
    const tag = res.headers.get("etag");
    const modified = res.headers.get("last-modified");
    if (!tag && !modified) return undefined;
    return [tag, modified, res.headers.get("content-length")].join("|");
}

class ServerError extends Error {}

/** Reads the server's plugins folder. Null when the server could not be asked
 *  (offline, 5xx), which says nothing about what is installed; an empty result
 *  means it has none. */
export async function scanHostedPlugins(
    opts: HostedScanOptions,
): Promise<HostedScan | null> {
    const { base, appVersion, knownStamps = {} } = opts;
    const fetchFn =
        opts.fetchFn ?? ((...a: Parameters<typeof fetch>) => fetch(...a));
    const scan: HostedScan = { plugins: [], unchanged: [], errors: [] };

    /** Runs `read` on the response, or gives null when there is no such file.
     *  The timeout covers the body too. */
    async function get<T>(
        rel: string,
        read: (res: Response) => Promise<T>,
        headers?: Record<string, string>,
    ): Promise<T | null> {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
        try {
            const res = await fetchFn(base + rel, {
                cache: "no-cache",
                headers,
                signal: controller.signal,
            });
            if (res.status >= 500 || res.status === 429)
                throw new ServerError(`HTTP ${res.status}`);
            return res.ok ? await read(res) : null;
        } finally {
            clearTimeout(timer);
        }
    }

    const list = async (rel: string) =>
        parseListing(
            (await get(rel, (r) => r.text(), {
                Accept: "application/json, text/html;q=0.9",
            })) ?? "",
            base + rel,
        );

    function add(plugin: HostedPlugin) {
        const { manifest, location } = plugin;
        if (
            manifest.minAppVersion &&
            !satisfiesMinAppVersion(appVersion, manifest.minAppVersion)
        )
            throw new Error(`requires app ${manifest.minAppVersion}+`);
        if (scan.plugins.some((p) => p.manifest.id === manifest.id))
            throw new Error(`"${manifest.id}" is in the plugins folder twice`);
        scan.plugins.push({ ...plugin, location });
    }

    async function readZip(location: string) {
        const result = await get(location, async (res) => {
            const stamp = stampOf(res);
            if (stamp && knownStamps[location] === stamp) {
                void res.body?.cancel().catch(() => {});
                return "unchanged" as const;
            }
            return { stamp, bytes: new Uint8Array(await res.arrayBuffer()) };
        });
        if (!result) return;
        if (result === "unchanged") {
            scan.unchanged.push(location);
            return;
        }
        const files = await unzipFiles(result.bytes);
        const dirs = findPluginDirs(files);
        if (!dirs.length) throw new Error("no manifest.json in the zip");
        const failed: string[] = [];
        const first = scan.plugins.length;
        for (const dir of dirs) {
            try {
                add({
                    location,
                    stamp: result.stamp,
                    ...(await readLocalPlugin(filesUnder(files, dir))),
                });
            } catch (e) {
                failed.push(`${dir}${dir && ": "}${(e as Error).message}`);
            }
        }
        if (failed.length) {
            // Read it again next time: the cause may be gone by then.
            for (const p of scan.plugins.slice(first)) delete p.stamp;
            throw new Error(failed.join("; "));
        }
    }

    async function readFolder(location: string, depth: number) {
        const text = await get(location + "manifest.json", (r) => r.text());
        // An SPA fallback answers a missing file with the app's own page.
        if (text === null || text.trimStart().startsWith("<")) {
            if (depth >= MAX_DEPTH) return;
            for (const entry of await list(location))
                await read(location + entry, depth + 1);
            return;
        }
        let raw: unknown;
        try {
            raw = JSON.parse(text);
        } catch {
            throw new Error("manifest.json isn't valid JSON");
        }
        const manifest = parseManifest(raw);
        const code = await get(location + manifest.entry, (r) => r.text());
        if (!code?.trim() || code.trimStart().startsWith("<"))
            throw new Error(`Entry file "${manifest.entry}" not found`);
        add({ location, manifest, code, assets: null });
    }

    async function read(location: string, depth: number) {
        try {
            if (location.endsWith("/")) await readFolder(location, depth);
            else await readZip(location);
        } catch (e) {
            scan.errors.push({ location, error: (e as Error).message });
        }
    }

    let entries: string[];
    try {
        entries = await list("");
        if (!entries.length) {
            const index = await get("index.json", (r) => r.text());
            try {
                entries = parseHostedIndex(JSON.parse(index ?? "")) ?? [];
            } catch {
                // No index.json either: no plugins.
            }
        }
    } catch {
        return null;
    }
    for (const entry of entries) await read(entry, 1);
    return scan;
}

/** Whether a plugin installed from `location` stays although the scan did not
 *  return it: its zip is unchanged, or its files could not be read just now. */
export function keepsHostedPlugin(scan: HostedScan, location: string): boolean {
    return (
        scan.unchanged.includes(location) ||
        scan.errors.some((e) => location.startsWith(e.location))
    );
}

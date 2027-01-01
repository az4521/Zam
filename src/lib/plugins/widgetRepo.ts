/**
 * Installs and updates single-file widgets published in a plugin repo's
 * index.json `widgets` list. Everything is pinned to one commit SHA: the index
 * and the file both come from that commit, and the file must match the index's
 * size and SHA-256 before it is uploaded as a bundle widget.
 */
import { t } from "$lib/i18n";
import {
    addBundleWidget,
    prepareBundleFromBytes,
    updateBundleWidget,
    uploadWidgetIcon,
} from "$lib/matrix/widgetHost";
import type { WidgetBundleSource } from "$lib/utils/widgetBundle";
import type { RoomWidget } from "$lib/utils/widgets";
import { resolveCommitSha } from "./commitSha";
import { fetchRepoIndex } from "./repoIndex";
import {
    formatRepoRef,
    normalizeRepoRef,
    parseIndex,
    pinnedFileUrl,
    type ParsedIndex,
    type RepoRef,
    type WidgetIconEntry,
    type WidgetIndexEntry,
} from "./repo";
import { compareVersions } from "./semver";

/** The widget entry with this id, or null. */
export function findWidgetEntry(
    widgets: WidgetIndexEntry[],
    id: string,
): WidgetIndexEntry | null {
    return widgets.find((w) => w.id === id) ?? null;
}

/** Lowercase hex SHA-256 of `bytes`. */
export async function sha256Hex(bytes: ArrayBuffer): Promise<string> {
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest), (b) =>
        b.toString(16).padStart(2, "0"),
    ).join("");
}

/**
 * Throws unless `bytes` has exactly the index's size and SHA-256. Used before
 * any upload, so a file that changed after the index was written is refused.
 */
export async function verifyWidgetBytes(
    bytes: ArrayBuffer,
    entry: Pick<WidgetIndexEntry, "size" | "sha256">,
): Promise<void> {
    if (bytes.byteLength !== entry.size) {
        throw new Error(t("widgetRepo.sizeMismatch"));
    }
    if ((await sha256Hex(bytes)) !== entry.sha256) {
        throw new Error(t("widgetRepo.checksumMismatch"));
    }
}

/**
 * Reads a response body, stopping as soon as more than `max` bytes arrive, so a
 * huge response is never fully buffered. Throws sizeMismatch when over the cap.
 */
export async function readCapped(
    res: Response,
    max: number,
): Promise<ArrayBuffer> {
    const tooBig = () => new Error(t("widgetRepo.sizeMismatch"));
    if (!res.body) {
        const buf = await res.arrayBuffer();
        if (buf.byteLength > max) throw tooBig();
        return buf;
    }
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.byteLength;
        if (total > max) {
            await reader.cancel().catch(() => {});
            throw tooBig();
        }
        chunks.push(value);
    }
    const out = new Uint8Array(total);
    let offset = 0;
    for (const c of chunks) {
        out.set(c, offset);
        offset += c.byteLength;
    }
    return out.buffer;
}

/** The widget entry `entryId` in the index at commit `sha`. Throws on failure. */
async function fetchPinnedWidgetEntry(
    ref: RepoRef,
    sha: string,
    entryId: string,
): Promise<WidgetIndexEntry> {
    const indexRes = await fetch(pinnedFileUrl(ref, sha, "index.json"));
    if (!indexRes.ok) {
        throw new Error(
            t("widgetRepo.indexFetchFailed", { status: indexRes.status }),
        );
    }
    const entry = findWidgetEntry(
        parseIndex(await indexRes.json()).widgets,
        entryId,
    );
    if (!entry) throw new Error(t("widgetRepo.notFound"));
    return entry;
}

/**
 * Downloads the widget file for `entry` at commit `sha` and verifies its size
 * and SHA-256 against the index. Throws on any mismatch.
 */
async function downloadPinnedWidget(
    ref: RepoRef,
    sha: string,
    entry: WidgetIndexEntry,
): Promise<ArrayBuffer> {
    const res = await fetch(pinnedFileUrl(ref, sha, ...entry.path.split("/")));
    if (!res.ok) {
        throw new Error(t("widgetRepo.fetchFailed", { status: res.status }));
    }
    return readVerifiedFile(res, entry);
}

/**
 * Reads a pinned file's response and verifies it against the index entry's
 * size and SHA-256. Shared by widget and theme installs. Throws on any
 * mismatch, or when the body is over the declared size.
 */
export async function readVerifiedFile(
    res: Response,
    entry: Pick<WidgetIndexEntry, "size" | "sha256">,
): Promise<ArrayBuffer> {
    // Content-Length is the compressed size when the response is encoded (for
    // example gzip on raw.githubusercontent.com), so only use it to reject early
    // for an identity-encoded body. The streaming read below is the real cap.
    const encoding = (res.headers.get("content-encoding") ?? "identity")
        .trim()
        .toLowerCase();
    const declared = res.headers.get("content-length");
    if (
        declared !== null &&
        (encoding === "identity" || encoding === "") &&
        Number(declared) > entry.size
    ) {
        throw new Error(t("widgetRepo.sizeMismatch"));
    }
    const bytes = await readCapped(res, entry.size);
    await verifyWidgetBytes(bytes, entry);
    return bytes;
}

/**
 * Uploads a widget's icon from the pinned commit and returns its mxc URI, or
 * undefined when the entry has no icon. The icon is verified like the widget file.
 * Any failure is only logged: the widget installs or updates without an avatar.
 */
async function uploadRepoWidgetIcon(
    ref: RepoRef,
    sha: string,
    icon: WidgetIconEntry | undefined,
): Promise<string | undefined> {
    if (!icon) return undefined;
    try {
        const res = await fetch(
            pinnedFileUrl(ref, sha, ...icon.path.split("/")),
        );
        if (!res.ok) {
            throw new Error(
                t("widgetRepo.fetchFailed", { status: res.status }),
            );
        }
        const bytes = await readCapped(res, icon.size);
        await verifyWidgetBytes(bytes, icon);
        return await uploadWidgetIcon(bytes);
    } catch (err) {
        console.warn("[zam] widget icon skipped", err);
        return undefined;
    }
}

/** The provenance stored with a widget installed from `entry` at `sha`. */
function bundleSource(
    ref: RepoRef,
    entry: WidgetIndexEntry,
    sha: string,
): WidgetBundleSource {
    return {
        // Keeps the server and branch: updates are looked up from this.
        repo: formatRepoRef(ref),
        id: entry.id,
        version: entry.version,
        sha,
    };
}

/**
 * Downloads the widget `entryId` from the repo at its current branch head,
 * verifies it, and adds it to `roomId`. Returns the new widget id. Throws an
 * Error with a short user-facing message on any failure.
 */
export async function installRepoWidget(
    repoRef: string,
    entryId: string,
    roomId: string,
): Promise<string> {
    const ref = normalizeRepoRef(repoRef);
    const sha = await resolveCommitSha(ref);
    const entry = await fetchPinnedWidgetEntry(ref, sha, entryId);
    const bytes = await downloadPinnedWidget(ref, sha, entry);
    const { file } = await prepareBundleFromBytes(bytes);
    const avatarUrl = await uploadRepoWidgetIcon(ref, sha, entry.icon);
    return addBundleWidget(roomId, {
        name: entry.name,
        file,
        source: bundleSource(ref, entry, sha),
        avatarUrl,
    });
}

// ---------------------------------------------------------------------------
// Updates: checking the branch head for a newer version, and replacing a
// bundle widget with it.
// ---------------------------------------------------------------------------

/** How long a repo's branch-head index is reused by update checks. */
const UPDATE_INDEX_TTL_MS = 10 * 60 * 1000;

/** Branch-head index per repo (formatRepoRef), with the time it was requested. */
const updateIndexCache = new Map<
    string,
    { at: number; index: Promise<ParsedIndex> }
>();

/**
 * The repo's branch-head index, reused for UPDATE_INDEX_TTL_MS. Concurrent
 * callers share one in-flight request. A failed request is not kept, so the
 * next check asks again.
 */
function branchHeadIndex(repo: string): Promise<ParsedIndex> {
    const now = Date.now();
    const hit = updateIndexCache.get(repo);
    if (hit && now - hit.at < UPDATE_INDEX_TTL_MS) return hit.index;
    const index = fetchRepoIndex(repo);
    updateIndexCache.set(repo, { at: now, index });
    index.catch(() => {
        if (updateIndexCache.get(repo)?.index === index) {
            updateIndexCache.delete(repo);
        }
    });
    return index;
}

/**
 * The newer entry for an installed widget, or null when the widget is current
 * or the check fails for any reason (network, invalid index, unknown version).
 * Never throws. Only GitHub repos are checked: the source is room state anyone
 * who manages widgets can write, and the check runs without a click, so another
 * server named there would learn the IP address of whoever opens the panel.
 */
export async function findRepoWidgetUpdate(
    source: WidgetBundleSource,
): Promise<WidgetIndexEntry | null> {
    try {
        if (normalizeRepoRef(source.repo).host) return null;
        const index = await branchHeadIndex(source.repo);
        const entry = findWidgetEntry(index.widgets, source.id);
        if (!entry) return null;
        return compareVersions(entry.version, source.version) > 0
            ? entry
            : null;
    } catch {
        return null;
    }
}

/**
 * Replaces a bundle widget with the current branch-head version of its source
 * entry. Uses the same pinned, verified download as an install, and records
 * the new commit as its source. Refuses a version that is not newer than the
 * installed one. Throws an Error with a user-facing message on failure.
 */
export async function updateRepoWidget(
    roomId: string,
    widget: RoomWidget,
): Promise<void> {
    const source = widget.bundle?.source;
    if (!source) throw new Error(t("widgets.bundle.updateFailed"));
    const ref = normalizeRepoRef(source.repo);
    const sha = await resolveCommitSha(ref);
    const entry = await fetchPinnedWidgetEntry(ref, sha, source.id);
    if (compareVersions(entry.version, source.version) <= 0) {
        throw new Error(t("widgets.bundle.upToDate"));
    }
    const bytes = await downloadPinnedWidget(ref, sha, entry);
    const { file } = await prepareBundleFromBytes(bytes);
    // A null avatar keeps the widget's current one (see updateBundleWidget).
    const avatarUrl = await uploadRepoWidgetIcon(ref, sha, entry.icon);
    await updateBundleWidget(roomId, widget, {
        name: entry.name,
        file,
        source: bundleSource(ref, entry, sha),
        avatarUrl,
    });
}

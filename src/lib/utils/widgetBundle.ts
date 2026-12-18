/**
 * Pure helpers for "bundle widgets": a room widget whose content is one
 * self-contained HTML file, uploaded encrypted to the media repo. The room
 * state event only carries a pointer (the mxc url and the decryption key),
 * and the `url` field is a fallback page for clients that do not know bundles.
 * No SDK or DOM runtime imports, so everything here is unit-testable.
 */
import type { EncryptedFileInfo } from "$lib/utils/decryptAttachment";
import { widgetUrlWithDataVariables } from "$lib/utils/widgetVariables";

/** `content.data` key holding the bundle pointer. */
export const BUNDLE_DATA_KEY = "moe.crafty.bundle";

/**
 * The `url` written into bundle widget state for other clients. That page is a
 * loader: through the widget API it reads this state, downloads and decrypts
 * the bundle, and runs it. The template variables give it the room, user,
 * theme and language a Zam-run bundle gets in its query string.
 */
export const BUNDLE_FALLBACK_URL =
    "https://zam.crafty.moe/widget.html?roomId=$matrix_room_id&userId=$matrix_user_id&theme=$org.matrix.msc2873.client_theme&lang=$org.matrix.msc2873.client_language";

/** Largest bundle accepted, in plaintext bytes. */
export const BUNDLE_MAX_BYTES = 10 * 1024 * 1024;

/** App-origin path of the runner page that hosts a bundle frame. */
export const BUNDLE_RUNNER_PATH = "/widget-runner.html";

/** Where a bundle widget was installed from (a plugin repo's widgets list). */
export interface WidgetBundleSource {
    repo: string;
    id: string;
    version: string;
    sha: string;
}

/** Pointer to an encrypted bundle file stored in the media repo. */
export interface WidgetBundleRef {
    file: EncryptedFileInfo & { url: string };
    /** Optional provenance; absent for widgets added from a file. */
    source?: WidgetBundleSource;
}

/** Reads optional provenance. Malformed values are ignored (undefined). */
function parseBundleSource(value: unknown): WidgetBundleSource | undefined {
    if (!isPlainObject(value)) return undefined;
    const { repo, id, version, sha } = value;
    if (
        typeof repo !== "string" ||
        typeof id !== "string" ||
        typeof version !== "string" ||
        typeof sha !== "string"
    ) {
        return undefined;
    }
    return { repo, id, version, sha };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Reads the bundle pointer from a widget's `content.data`. Returns null for
 * anything that is not a complete, version 1 pointer. Never throws.
 */
export function parseWidgetBundle(data: unknown): WidgetBundleRef | null {
    try {
        if (!isPlainObject(data)) return null;
        const bundle = data[BUNDLE_DATA_KEY];
        if (!isPlainObject(bundle) || bundle.v !== 1) return null;
        const file = bundle.file;
        if (!isPlainObject(file)) return null;
        if (typeof file.url !== "string" || !file.url.startsWith("mxc://")) {
            return null;
        }
        const key = file.key;
        if (!isPlainObject(key) || typeof key.k !== "string") return null;
        if (typeof file.iv !== "string") return null;
        const hashes = file.hashes;
        if (!isPlainObject(hashes) || typeof hashes.sha256 !== "string") {
            return null;
        }
        const source = parseBundleSource(bundle.source);
        return {
            file: file as unknown as WidgetBundleRef["file"],
            ...(source ? { source } : {}),
        };
    } catch {
        return null;
    }
}

/** The parameters the runner page reads, the same ones a normal widget gets. */
export interface BundleRunnerParams {
    widgetId: string;
    parentUrl: string;
    roomId: string;
    userId: string | null;
    /** The signed-in device id, passed as `deviceId`. Omitted when null. */
    deviceId: string | null;
    theme: "light" | "dark";
    lang: string;
    /**
     * Launch data from a widget launch message, as JSON. Added as `launch`
     * when set, so a freshly loaded widget opens straight to it.
     */
    launch?: string;
}

/**
 * The runner page url for a bundle widget. It is built only from `params`, never
 * from the widget's state url, so a bundle works whatever that url says. The
 * user id is omitted when null.
 */
export function bundleRunnerUrl(
    appOrigin: string,
    params: BundleRunnerParams,
): string {
    const query = new URLSearchParams();
    query.set("widgetId", params.widgetId);
    query.set("parentUrl", params.parentUrl);
    query.set("roomId", params.roomId);
    if (params.userId !== null) query.set("userId", params.userId);
    if (params.deviceId !== null) query.set("deviceId", params.deviceId);
    query.set("theme", params.theme);
    query.set("lang", params.lang);
    if (params.launch !== undefined) query.set("launch", params.launch);
    return appOrigin + BUNDLE_RUNNER_PATH + "?" + query.toString();
}

/**
 * The key an approval is stored under. A bundle is identified by its content
 * hash, so a changed bundle prompts again even though its fallback url is the
 * same for every bundle.
 */
export function widgetApprovalUrl(w: {
    url: string;
    data?: Record<string, unknown>;
    bundle?: WidgetBundleRef | null;
}): string {
    if (w.bundle) return "bundle:" + w.bundle.file.hashes.sha256;
    // The url with its data variables filled in: a data edit that changes the
    // host the frame loads must change the key too. Without variables this is
    // the raw url, so existing approvals keep their key.
    return widgetUrlWithDataVariables(w.url, w.data ?? {});
}

const MANIFEST_NAME_MAX = 80;

/**
 * Reads the optional `<script type="application/json" id="zam-widget">`
 * manifest from a bundle's HTML. Attribute order, quoting and case are
 * flexible. Returns `{ name }` only when the name is a non-empty string.
 */
export function readBundleManifest(html: string): { name?: string } {
    const open = /<script\b[^>]*>/i;
    let rest = html;
    for (let guard = 0; guard < 64; guard++) {
        const m = open.exec(rest);
        if (!m) return {};
        const tag = m[0];
        const isManifest =
            /\btype\s*=\s*["']?application\/json["']?/i.test(tag) &&
            /\bid\s*=\s*["']?zam-widget["']?/i.test(tag);
        const bodyStart = m.index + tag.length;
        const close = rest.toLowerCase().indexOf("</script", bodyStart);
        if (close < 0) return {};
        if (isManifest) {
            try {
                const parsed: unknown = JSON.parse(
                    rest.slice(bodyStart, close),
                );
                if (isPlainObject(parsed) && typeof parsed.name === "string") {
                    const name = parsed.name.trim().slice(0, MANIFEST_NAME_MAX);
                    if (name) return { name };
                }
            } catch {
                // Malformed manifest: treated as absent.
            }
            return {};
        }
        rest = rest.slice(close + "</script".length);
    }
    return {};
}

/** True for a file that should be offered as a bundle widget. */
export function isWidgetHtmlFile(
    name: string | undefined,
    mimetype: string | undefined,
): boolean {
    if (mimetype === "text/html") return true;
    const lower = (name ?? "").toLowerCase();
    return lower.endsWith(".html") || lower.endsWith(".htm");
}

/** A display name from a file name: extension removed, "Widget" if empty. */
export function bundleNameFromFilename(name: string): string {
    const base = name
        .trim()
        .replace(/\.html?$/i, "")
        .trim();
    return base || "Widget";
}

/** The `data` object for bundle widget state. */
export function buildBundleStateData(
    file: EncryptedFileInfo & { url: string },
    source?: WidgetBundleSource,
): Record<string, unknown> {
    return {
        [BUNDLE_DATA_KEY]: source ? { v: 1, file, source } : { v: 1, file },
    };
}

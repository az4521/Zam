// Update checking against the GitHub Releases of this repo.
//
// Compares the current build version (injected from package.json at build time)
// against the latest published GitHub release and reports whether a newer
// version is available. "Updating" opens the release page in the browser /
// system browser (on Electron the window-open handler routes external URLs to
// the OS browser), where the user can grab the new installer/APK.
import { t } from "$lib/i18n";

import { Capacitor } from "@capacitor/core";
// GitHub repo to check for releases — shared with the APK download allowlist
// (`isTrustedApkUrl`) so the release API URL and the allowlist can't drift.
import {
    GITHUB_OWNER,
    GITHUB_REPO,
    type ReleaseAsset,
} from "$lib/utils/androidUpdate";
import {
    normalizeRelease,
    stripDownloadTable,
    type ChangelogRelease,
} from "$lib/utils/changelog";
import { stopAskingBeforeLeaving } from "$lib/utils/leaveQuestion";
import { isIos } from "$lib/utils/mobileNative";
import { rememberCallForUpdate } from "$lib/updateRejoin";
import { runtimeConfig } from "$lib/runtimeConfig";

/** Current build version (from package.json via the Vite `define`). */
export const APP_VERSION: string =
    typeof __APP_VERSION__ === "string" ? __APP_VERSION__ : "0.0.0";

/**
 * Whether this build can actually install an update by downloading a new
 * build (packaged desktop/Android/Electron apps). False on the web build, which
 * always serves the latest version on reload, so there's nothing to download
 * (the Update button reloads instead). False on iOS too: the app updates only
 * through the App Store or AltStore, so the app neither offers an update nor
 * polls GitHub releases there. Callers hide the update controls when this is
 * false on iOS, and never use it as a promise that a GitHub download exists.
 */
export const CAN_INSTALL_UPDATE: boolean =
    (Capacitor.isNativePlatform() && !isIos()) ||
    (typeof navigator !== "undefined" && /electron/i.test(navigator.userAgent));

const LATEST_RELEASE_API = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`;

export interface UpdateInfo {
    current: string;
    latest: string;
    updateAvailable: boolean;
    /** GitHub release page URL. */
    url: string;
    /** Downloadable files attached to the release, for Android APK selection.
     *  `[]` on releases with no attachments; web/electron callers ignore it. */
    assets?: ReleaseAsset[];
}

/** Parse "v1.2.3" / "1.2.3-beta" → [1, 2, 3]; missing parts default to 0. */
function parseVersion(v: string): number[] {
    const m = v
        .trim()
        .replace(/^v/i, "")
        .match(/^(\d+)(?:\.(\d+))?(?:\.(\d+))?/);
    if (!m) return [0, 0, 0];
    return [Number(m[1] || 0), Number(m[2] || 0), Number(m[3] || 0)];
}

/** Returns >0 if a > b, <0 if a < b, 0 if equal (compares major.minor.patch). */
export function compareVersions(a: string, b: string): number {
    const pa = parseVersion(a);
    const pb = parseVersion(b);
    for (let i = 0; i < 3; i++) {
        if (pa[i] !== pb[i]) return pa[i] - pb[i];
    }
    return 0;
}

/**
 * Normalize the raw `assets` array from a GitHub release payload into our
 * `ReleaseAsset` shape, dropping anything malformed. Pure so it can be tested
 * without a network round-trip.
 */
export function parseReleaseAssets(raw: unknown): ReleaseAsset[] {
    if (!Array.isArray(raw)) return [];
    const out: ReleaseAsset[] = [];
    for (const a of raw) {
        if (
            a &&
            typeof a.name === "string" &&
            typeof a.browser_download_url === "string"
        ) {
            out.push({
                name: a.name,
                browser_download_url: a.browser_download_url,
                content_type:
                    typeof a.content_type === "string"
                        ? a.content_type
                        : undefined,
                size: typeof a.size === "number" ? a.size : undefined,
            });
        }
    }
    return out;
}

// Web/PWA only. The version the last check offered, so a reload knows what it is
// aiming for, and the version a reload was last tried for in this tab. The
// latter is per tab (sessionStorage): it stops a reload loop when the server
// keeps serving an older build than the release.
let offeredVersion: string | null = null;
const RELOAD_TARGET_KEY = "zam:pwa-reload-target";

function readReloadTarget(): string | null {
    try {
        return sessionStorage.getItem(RELOAD_TARGET_KEY);
    } catch {
        return null;
    }
}

function writeReloadTarget(version: string | null): void {
    try {
        if (version === null) sessionStorage.removeItem(RELOAD_TARGET_KEY);
        else sessionStorage.setItem(RELOAD_TARGET_KEY, version);
    } catch {
        // No storage: the loop guard is lost, the reload itself still works.
    }
}

// How long a reload waits for a newly found service worker to take control.
const SW_ACTIVATION_WAIT_MS = 5000;

/**
 * Resolves once a newly found service worker has activated (or is redundant), or
 * after `ms`. A reload while the new worker is still installing would be served
 * by the old one, so the page would come back on the old build.
 */
function waitForWorkerActivation(
    reg: ServiceWorkerRegistration,
    ms: number,
): Promise<void> {
    return new Promise((resolve) => {
        const worker = reg.installing ?? reg.waiting;
        if (!worker) {
            resolve();
            return;
        }
        const done = () => {
            clearTimeout(timer);
            worker.removeEventListener("statechange", onState);
            resolve();
        };
        const onState = () => {
            if (worker.state === "activated" || worker.state === "redundant")
                done();
        };
        const timer = setTimeout(done, ms);
        worker.addEventListener("statechange", onState);
        onState();
    });
}

/**
 * Fetch the latest GitHub release and compare it to the current build.
 * Throws on network / API errors (e.g. no releases yet → 404).
 */
export async function checkForUpdate(): Promise<UpdateInfo> {
    // A self-hosted web build updates when its operator redeploys, not when
    // GitHub has a release, so config.json can turn the check off there.
    if (!CAN_INSTALL_UPDATE && runtimeConfig().updateCheck === false) {
        return {
            current: APP_VERSION,
            latest: APP_VERSION,
            updateAvailable: false,
            url: `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`,
            assets: [],
        };
    }
    const res = await fetch(LATEST_RELEASE_API, {
        headers: { Accept: "application/vnd.github+json" },
    });
    if (!res.ok) {
        throw new Error(
            res.status === 404
                ? t("update.noReleasesFoundYet")
                : t("update.githubApiError", { status: res.status }),
        );
    }
    const data = await res.json();
    const latest: string = (data.tag_name ?? data.name ?? "").toString();
    if (!latest) throw new Error(t("update.couldNotReadTheLatestVersion"));
    const latestVersion = latest.replace(/^v/i, "");
    offeredVersion = latestVersion;

    if (!CAN_INSTALL_UPDATE) {
        // A reload for this version was already tried in this tab. If this
        // build is still older, the server has not caught up: say so, rather
        // than offering the same reload again.
        const tried = readReloadTarget();
        if (tried && compareVersions(APP_VERSION, tried) >= 0) {
            writeReloadTarget(null);
        } else if (tried && compareVersions(latestVersion, APP_VERSION) > 0) {
            throw new Error(
                t("update.staleBuild", {
                    current: APP_VERSION,
                    latest: latestVersion,
                }),
            );
        }
    }

    return {
        current: APP_VERSION,
        latest: latestVersion,
        updateAvailable: compareVersions(latest, APP_VERSION) > 0,
        url:
            data.html_url ??
            `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`,
        assets: parseReleaseAssets(data.assets),
    };
}

const RELEASES_API = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases`;
const CHANGELOG_CACHE_PREFIX = "whatsnew:";

function changelogCacheGet(key: string): string | null {
    try {
        return localStorage.getItem(CHANGELOG_CACHE_PREFIX + key);
    } catch {
        return null;
    }
}

function changelogCacheSet(key: string, value: string): void {
    try {
        localStorage.setItem(CHANGELOG_CACHE_PREFIX + key, value);
    } catch {
        // ignore (private mode / quota)
    }
}

/**
 * Recent releases (newest first) for the Settings "What's New" section. Caches
 * the parsed list device-locally; on a network / rate-limit / API failure
 * returns the cached copy if present, else rethrows so the caller shows the
 * "unavailable" fallback.
 */
export async function fetchReleaseList(
    perPage = 10,
): Promise<ChangelogRelease[]> {
    try {
        const res = await fetch(`${RELEASES_API}?per_page=${perPage}`, {
            headers: { Accept: "application/vnd.github+json" },
        });
        if (!res.ok)
            throw new Error(t("update.githubApiError", { status: res.status }));
        const data = await res.json();
        const list = Array.isArray(data)
            ? data
                  .map(normalizeRelease)
                  .filter((r): r is ChangelogRelease => r !== null)
            : [];
        changelogCacheSet("list", JSON.stringify(list));
        return list;
    } catch (e) {
        const cached = changelogCacheGet("list");
        if (cached) {
            try {
                const list = JSON.parse(cached);
                if (Array.isArray(list)) return list as ChangelogRelease[];
            } catch {
                // fall through to rethrow
            }
        }
        throw e;
    }
}

/**
 * The markdown body of one version's release notes. Tries the exact tag
 * `v{version}`, falls back to `/latest` on a 404 (an unreleased dev build).
 * Caches by version; returns the cached body on a network failure, else
 * rethrows so the caller shows the "unavailable" fallback.
 */
export async function fetchReleaseNotes(version: string): Promise<string> {
    const key = `notes:${version}`;
    try {
        let res = await fetch(
            `${RELEASES_API}/tags/v${encodeURIComponent(version)}`,
            { headers: { Accept: "application/vnd.github+json" } },
        );
        if (res.status === 404) {
            res = await fetch(`${RELEASES_API}/latest`, {
                headers: { Accept: "application/vnd.github+json" },
            });
        }
        if (!res.ok)
            throw new Error(t("update.githubApiError", { status: res.status }));
        const data = await res.json();
        const body =
            typeof data.body === "string" ? stripDownloadTable(data.body) : "";
        changelogCacheSet(key, body);
        return body;
    } catch (e) {
        const cached = changelogCacheGet(key);
        if (cached !== null) return stripDownloadTable(cached);
        throw e;
    }
}

/** Open the release page so the user can download the new build. */
export function openReleasePage(url: string): void {
    window.open(url, "_blank", "noopener");
}

/**
 * Unregister the service worker and delete its caches, so the reload that
 * follows cannot be answered from an old precached shell (or old hashed
 * chunks). Only called once the network has just answered, so offline support
 * comes back when the page registers a fresh worker on boot.
 */
async function dropServiceWorkerCaches(): Promise<void> {
    try {
        if ("serviceWorker" in navigator) {
            const regs = await navigator.serviceWorker.getRegistrations();
            await Promise.all(regs.map((r) => r.unregister()));
        }
    } catch {
        // ignore
    }
    try {
        if (typeof caches !== "undefined") {
            const keys = await caches.keys();
            await Promise.all(keys.map((k) => caches.delete(k)));
        }
    } catch {
        // ignore
    }
}

/**
 * Force this tab/PWA to pick up a newly deployed build. Web/PWA installs have
 * no installer to run — "updating" means making sure a stale service worker
 * or HTTP-cached HTML/JS bundle isn't still being served, then reloading.
 *
 * A plain `location.reload()` isn't reliable here: an installed PWA has no
 * address bar to hard-refresh from, and a normal reload still respects the
 * HTTP cache, which can keep serving the old `index.html` (and therefore the
 * old hashed JS bundle) indefinitely depending on how the static build is
 * hosted.
 */
export async function reloadToLatest(): Promise<void> {
    // Already reloaded for this version in this tab and still on the old build:
    // another reload would only bring the same prompt back. Refuse, and say why.
    const target = offeredVersion;
    if (!CAN_INSTALL_UPDATE && target) {
        if (
            readReloadTarget() === target &&
            compareVersions(APP_VERSION, target) < 0
        ) {
            throw new Error(
                t("update.staleBuild", {
                    current: APP_VERSION,
                    latest: target,
                }),
            );
        }
        writeReloadTarget(target);
    }
    if ("serviceWorker" in navigator) {
        try {
            const reg = await navigator.serviceWorker.getRegistration();
            if (reg) {
                await reg.update();
                await waitForWorkerActivation(reg, SW_ACTIVATION_WAIT_MS);
            }
        } catch {
            // Ignore — still attempt the reload below regardless.
        }
    }
    // Bypass the HTTP cache so a stale cached document doesn't just get handed
    // straight back to us by the reload() below. Right after iOS resumes a
    // PWA the network is often not up yet and this fetch fails; reloading then
    // would be answered by the OLD cached shell and show the same error again,
    // so retry a few times first.
    let fresh = false;
    for (let attempt = 0; attempt < 4 && !fresh; attempt++) {
        if (attempt > 0) await new Promise((r) => setTimeout(r, 1500));
        try {
            const res = await fetch(location.href, { cache: "reload" });
            fresh = res.ok;
        } catch {
            // Offline or blocked — retry, then reload anyway.
        }
    }
    if (fresh) await dropServiceWorkerCaches();
    // Mid-call, the reloaded page rejoins the call (utils/updateRejoin).
    rememberCallForUpdate();
    stopAskingBeforeLeaving();
    location.reload();
}

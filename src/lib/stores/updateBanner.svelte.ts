// App-wide update watch + banner state. Gives the updater a presence OUTSIDE
// Settings → About: the banner is a subtle, dismissible "update ready" prompt,
// and on Android this is also where the launch-time check + download runs
// (desktop already checks from its main process; here we just mirror its
// status app-wide). No-op on web, where neither updater bridge is present.
import { t } from "$lib/i18n";

import {
    updateStatusView,
    type UpdateStatusInput,
    type UpdateStatusView,
} from "$lib/utils/updateStatus";
import { shouldShowUpdateBanner } from "$lib/utils/updateBanner";
import {
    isDesktopUpdater,
    desktopDownload,
    desktopRestartToInstall,
    onDesktopUpdateStatus,
} from "$lib/desktopUpdater";
import { canApplyUpdateNow } from "$lib/utils/updateApplyGate";
import { readIdleMs } from "$lib/stores/presence.svelte";
import { voiceCallState } from "$lib/stores/voiceCall.svelte";
import { incomingCallsState } from "$lib/stores/incomingCalls.svelte";
import {
    isAndroidUpdater,
    downloadApk,
    installApk,
    installedBy,
    downloadedApk,
    isMeteredNetwork,
} from "$lib/androidUpdater";
import {
    isAndroidWebBundle,
    webBundleApply,
    webBundleCheck,
    webBundleDownload,
} from "$lib/androidWebBundle";
import { pickApkAsset, versionCodeFromSemver } from "$lib/utils/androidUpdate";
import { updateAssetSize } from "$lib/utils/updateSize";
import { checkForUpdate, openReleasePage } from "$lib/update";
import { settingsState } from "$lib/stores/settings.svelte";

const RELEASES_URL = "https://github.com/az4521/Zam/releases/latest";

interface UpdateBannerState {
    status: UpdateStatusInput;
    dismissed: boolean;
    /** Path of a downloaded Android APK, for the Install action. */
    apkPath: string | null;
    /** Release page URL, for the "open release" fallback. */
    releaseUrl: string;
}

export const updateBannerState = $state<UpdateBannerState>({
    status: { phase: "idle", autoEnabled: settingsState.autoUpdateEnabled },
    dismissed: false,
    apkPath: null,
    releaseUrl: RELEASES_URL,
});

/** Live view model (label/action/actionLabel) for the current status. */
export function bannerView(): UpdateStatusView {
    return updateStatusView({
        ...updateBannerState.status,
        autoEnabled: settingsState.autoUpdateEnabled,
    });
}

/** Whether the banner should currently be shown. */
export function bannerVisible(): boolean {
    // Debug > "Hide update prompts": the checker and auto-apply carry on.
    if (settingsState.updateNagDisabled) return false;
    return shouldShowUpdateBanner(
        updateBannerState.status.phase,
        updateBannerState.dismissed,
    );
}

function setStatus(patch: Partial<UpdateStatusInput>): void {
    const prevPhase = updateBannerState.status.phase;
    updateBannerState.status = {
        ...updateBannerState.status,
        ...patch,
        autoEnabled: settingsState.autoUpdateEnabled,
    };
    // A freshly-actionable phase re-shows a previously dismissed banner (a new
    // update earns a new prompt); transient phases don't un-dismiss.
    if (
        updateBannerState.status.phase !== prevPhase &&
        shouldShowUpdateBanner(updateBannerState.status.phase, false)
    ) {
        updateBannerState.dismissed = false;
    }
}

export function dismissUpdateBanner(): void {
    updateBannerState.dismissed = true;
}

// Download sizes by "kind version", so repeated checks ask GitHub once.
const knownSizes = new Map<string, number>();
const SIZE_WAIT_MS = 4000;

/**
 * Bytes the offered update downloads, or undefined when the release list
 * doesn't answer in time: the offer must not wait for a detail.
 */
async function offeredUpdateSize(
    kind: "shell" | "bundle",
    version: string | undefined,
): Promise<number | undefined> {
    if (!version) return undefined;
    const key = `${kind} ${version}`;
    const known = knownSizes.get(key);
    if (known) return known;
    const platform = isAndroidUpdater()
        ? "android"
        : (window.desktop?.pluginNative?.platform ?? "");
    const lookup = checkForUpdate()
        .then((info) => {
            if (info.latest !== version) return undefined;
            const size = updateAssetSize(info.assets ?? [], kind, platform);
            if (size) knownSizes.set(key, size);
            return size;
        })
        .catch(() => undefined);
    const timeout = new Promise<undefined>((resolve) =>
        setTimeout(() => resolve(undefined), SIZE_WAIT_MS),
    );
    return Promise.race([lookup, timeout]);
}

/** Desktop: add the size to an update the main process just offered. */
async function addOfferedSize(): Promise<void> {
    const { phase, kind, version } = updateBannerState.status;
    if (phase !== "available") return;
    const size = await offeredUpdateSize(kind ?? "shell", version);
    const now = updateBannerState.status;
    if (size && now.phase === "available" && now.version === version)
        setStatus({ size });
}

/**
 * Android: whether a background check may download what it finds. On a metered
 * connection only with "Update on metered networks" on; otherwise the update
 * is offered with a Download button.
 */
export async function mayAutoDownloadUpdate(): Promise<boolean> {
    if (!settingsState.autoUpdateEnabled) return false;
    return settingsState.autoUpdateOnMetered || !(await isMeteredNetwork());
}

/**
 * Android: a release that only changes the web UI updates through a signed
 * bundle (WebBundlePlugin), not the APK. "offer" only reports it,
 * "download" also downloads it. Native
 * applies a staged bundle itself, at launch or the moment the app goes to the
 * background (the app is frozen about 30 seconds after that, so JS cannot
 * wait for a quiet moment); the banner's Reload applies it on request.
 * Returns true when the bundle path owns this release, so the APK flow must
 * not also offer it; false for anything else, including any trouble.
 */
export async function androidBundleStep(
    mode: "offer" | "download",
): Promise<boolean> {
    if (!isAndroidWebBundle()) return false;
    try {
        const found = await webBundleCheck();
        if (found.kind !== "bundle") return false;
        const base = {
            platform: "android" as const,
            kind: "bundle" as const,
            version: found.version,
        };
        if (found.staged) {
            setStatus({ phase: "downloaded", ...base });
            return true;
        }
        if (mode === "offer") {
            // Before the offer, not after: the phone's toast shows it once.
            const size = await offeredUpdateSize("bundle", found.version);
            setStatus({ phase: "available", size, ...base });
            return true;
        }
        setStatus({ phase: "downloading", percent: 0, ...base });
        await webBundleDownload((percent) =>
            setStatus({ phase: "downloading", percent }),
        );
        setStatus({ phase: "downloaded", ...base });
        return true;
    } catch {
        return false;
    }
}

// The last time the Android launch-style check ran, so coming back to the app
// can re-check without doing it on every switch.
let lastAndroidCheckAt = 0;
const ANDROID_RECHECK_MS = 4 * 60 * 60 * 1000;
// The last check found the connection metered and left the download to the
// user; it resumes by itself once the phone is on an unmetered network.
let heldForMetered = false;

// Android has no background process, so the "auto" check runs here at boot.
// `force` downloads even with the toggle off (the banner's manual Download).
async function androidFlow(force: boolean): Promise<void> {
    lastAndroidCheckAt = Date.now();
    try {
        setStatus({ phase: "checking", platform: "android", kind: "shell" });
        // Asked before anything is announced, so an update that downloads by
        // itself never flashes a Download prompt first.
        const download = force || (await mayAutoDownloadUpdate());
        heldForMetered = !download && settingsState.autoUpdateEnabled;
        if (await androidBundleStep(download ? "download" : "offer")) return;
        const info = await checkForUpdate();
        updateBannerState.releaseUrl = info.url || RELEASES_URL;
        if (!info.updateAvailable) {
            setStatus({ phase: "up-to-date", version: info.latest });
            return;
        }
        // A store or package manager updates its own installs.
        const manager = await installedBy();
        if (manager) {
            setStatus({
                phase: "unsupported",
                version: info.latest,
                manual: "package-manager",
                manager,
            });
            return;
        }
        // Floor = the version the user was shown, so native also refuses a
        // rolled-back-but-still-signed archive.
        const minVersionCode = versionCodeFromSemver(info.latest ?? "");
        // Downloaded before the app was last closed: ready to install.
        const ready = await downloadedApk(minVersionCode);
        if (ready) {
            updateBannerState.apkPath = ready;
            setStatus({ phase: "downloaded", version: info.latest });
            return;
        }
        setStatus({
            phase: "available",
            version: info.latest,
            size: updateAssetSize(info.assets ?? [], "shell", "android"),
        });
        if (!download) return;
        const url = pickApkAsset(info.assets ?? []);
        if (!url) {
            setStatus({ phase: "unsupported", version: info.latest });
            return;
        }
        setStatus({ phase: "downloading", version: info.latest, percent: 0 });
        const path = await downloadApk(url, minVersionCode, (percent) =>
            setStatus({ phase: "downloading", percent }),
        );
        updateBannerState.apkPath = path;
        setStatus({ phase: "downloaded", version: info.latest });
    } catch (e) {
        setStatus({ phase: "error", message: (e as Error)?.message });
    }
}

/**
 * Wire the app-wide update watch once, from the app shell's onMount.
 *  - Desktop: subscribe to the main process's status stream so the banner
 *    reflects the ~10s launch check wherever the user is.
 *  - Android: run the launch check now (+ auto-download when the toggle is on).
 * No-op on web. Returns a teardown.
 */
export function initUpdateWatch(): () => void {
    if (isDesktopUpdater()) {
        const unsub = onDesktopUpdateStatus((s) => {
            setStatus({ size: undefined, ...s });
            void addOfferedSize();
            void applyDownloadedUpdateWhenIdle();
        });
        // A download that finished while the user was busy applies at the first
        // quiet moment, so keep looking; the page being hidden is one too.
        const timer = setInterval(
            () => void applyDownloadedUpdateWhenIdle(),
            APPLY_CHECK_MS,
        );
        const onVisibility = () => void applyDownloadedUpdateWhenIdle();
        document.addEventListener("visibilitychange", onVisibility);
        return () => {
            unsub();
            clearInterval(timer);
            document.removeEventListener("visibilitychange", onVisibility);
        };
    }
    if (isAndroidUpdater()) {
        void androidFlow(false);
        // The app is frozen in the background, so a long-open session never
        // re-checks by itself; coming back after a while does.
        const resumeHeld = async () => {
            const held = () =>
                heldForMetered &&
                updateBannerState.status.phase === "available";
            if (!held() || !(await mayAutoDownloadUpdate()) || !held()) return;
            heldForMetered = false;
            void androidFlow(false);
        };
        const onNetworkChange = () => void resumeHeld();
        const connection = (navigator as { connection?: EventTarget })
            .connection;
        connection?.addEventListener("change", onNetworkChange);
        const onVisible = () => {
            const phase = updateBannerState.status.phase;
            if (
                document.visibilityState !== "visible" ||
                phase === "downloading" ||
                phase === "downloaded" ||
                Date.now() - lastAndroidCheckAt < ANDROID_RECHECK_MS
            ) {
                if (document.visibilityState === "visible") void resumeHeld();
                return;
            }
            void androidFlow(false);
        };
        document.addEventListener("visibilitychange", onVisible);
        return () => {
            document.removeEventListener("visibilitychange", onVisible);
            connection?.removeEventListener("change", onNetworkChange);
        };
    }
    return () => {};
}

const APPLY_CHECK_MS = 30_000;
// A restart or reload that did not take effect (say the main process refused)
// must not leave the watch stuck thinking it is applying.
const APPLY_RETRY_MS = 60_000;
let applyingSince = 0;

/**
 * Desktop, automatic updates on: once an update has downloaded, apply it (a
 * reload for a web bundle, a restart for an installer) at a moment nobody is
 * using the app, never in a call. Reads idleness first and decides on fresh
 * state afterwards, so a click during the read still wins.
 */
async function applyDownloadedUpdateWhenIdle(): Promise<void> {
    if (
        updateBannerState.status.phase !== "downloaded" ||
        !settingsState.autoUpdateEnabled ||
        // An installer that failed before, or was already started for this
        // version, is applied only by a click, never again on its own: a broken
        // installer would otherwise restart the app in a loop. The main process
        // decides this (electron/updateGuard.cjs) and re-sends it after a start.
        (updateBannerState.status.kind !== "bundle" &&
            updateBannerState.status.autoApplyBlocked === true) ||
        Date.now() - applyingSince < APPLY_RETRY_MS
    )
        return;
    const idleMs = await readIdleMs();
    if (
        updateBannerState.status.phase !== "downloaded" ||
        !canApplyUpdateNow({
            inCall: voiceCallState.connState !== null,
            ringing: incomingCallsState.ringing.length > 0,
            windowVisible: document.visibilityState === "visible",
            idleMs,
        })
    )
        return;
    applyingSince = Date.now();
    desktopRestartToInstall();
}

/** The banner's primary button, dispatched off the current view's action. */
export async function runBannerAction(): Promise<void> {
    switch (bannerView().action) {
        case "restart":
            if (isAndroidWebBundle()) {
                // Only ever offered for a downloaded web bundle.
                try {
                    await webBundleApply();
                } catch (e) {
                    setStatus({
                        phase: "error",
                        message: (e as Error)?.message,
                    });
                }
            } else desktopRestartToInstall();
            break;
        case "install":
            // `apkPath` stays the "a download completed" marker; it is no
            // longer passed — native installs its own private download.
            if (updateBannerState.apkPath) {
                try {
                    await installApk();
                } catch (e) {
                    // Native rejects for real reasons now (signer mismatch,
                    // version floor, nothing staged), so this branch fires.
                    // Route it through the same error phase androidFlow uses
                    // rather than leaving an unhandled rejection.
                    setStatus({
                        phase: "error",
                        message:
                            (e as Error)?.message ??
                            t("updateBanner.installFailed"),
                    });
                }
            }
            break;
        case "download":
            if (isDesktopUpdater()) desktopDownload();
            else await androidFlow(true);
            break;
        case "open-release":
            openReleasePage(updateBannerState.releaseUrl);
            break;
    }
}

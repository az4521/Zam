<script lang="ts">
    import DisclosureArrow from "$lib/components/ui/DisclosureArrow.svelte";
    import { t } from "$lib/i18n";
    import { onMount } from "svelte";
    import {
        APP_VERSION,
        CAN_INSTALL_UPDATE,
        checkForUpdate,
        openReleasePage,
        reloadToLatest,
        type UpdateInfo,
    } from "$lib/update";
    import { DOWNLOAD_URL, GITHUB_URL, WEBSITE_URL } from "$lib/links";
    import { clearCacheAndReload } from "$lib/matrix/client";
    import ToggleSwitch from "$lib/components/ui/ToggleSwitch.svelte";
    import WhatsNew from "./WhatsNew.svelte";
    import {
        updateStatusView,
        type UpdateStatusInput,
        type UpdateStatusView,
    } from "$lib/utils/updateStatus";
    import {
        isDesktopUpdater,
        desktopCheck,
        desktopDownload,
        desktopRestartToInstall,
        desktopSetAutoDownload,
        onDesktopUpdateStatus,
    } from "$lib/desktopUpdater";
    import {
        pickApkAsset,
        versionCodeFromSemver,
    } from "$lib/utils/androidUpdate";
    import {
        isAndroidUpdater,
        downloadApk,
        apkDownloadInFlight,
        installApk,
        installedBy,
        downloadedApk,
        canInstall,
        openUnknownSourcesSettings,
    } from "$lib/androidUpdater";
    import {
        settingsState,
        setAutoUpdateEnabled,
        setAutoUpdateOnMetered,
    } from "$lib/stores/settings.svelte";
    import {
        androidBundleStep,
        mayAutoDownloadUpdate,
        updateBannerState,
    } from "$lib/stores/updateBanner.svelte";
    import { webBundleApply, webBundleSetAuto } from "$lib/androidWebBundle";
    import {
        installPrompt,
        promptInstall,
    } from "$lib/stores/installPrompt.svelte";
    import { isIos, isMobileNative } from "$lib/utils/mobileNative";

    // iOS updates only through the App Store / AltStore, so this surface shows
    // the version and no update check, status or button at all.
    const iosApp = isIos();

    let installing = $state(false);

    let checking = $state(false);
    let info = $state<UpdateInfo | null>(null);
    let error = $state("");
    let reloading = $state(false);
    let clearingCache = $state(false);

    // Packaged-desktop auto-updater. The main process streams status objects
    // WITHOUT `autoEnabled`, so the view model merges the device toggle in on
    // every render below. On web/Android `isDesktopUpdater()` is false, the
    // onMount below never subscribes, and none of this renders.
    let desktopStatus = $state<UpdateStatusInput>({
        phase: "idle",
        autoEnabled: settingsState.autoUpdateEnabled,
    });
    const view = $derived(
        updateStatusView({
            ...desktopStatus,
            autoEnabled: settingsState.autoUpdateEnabled,
        }),
    );

    // Android updater: unlike desktop (pushed from the main process), the
    // renderer drives this state machine itself. `info` (shared with the web
    // path) holds the checked release incl. its downloadable `assets`.
    let androidStatus = $state<UpdateStatusInput>({
        phase: "idle",
        autoEnabled: settingsState.autoUpdateEnabled,
    });
    let androidApkPath = $state<string | null>(null);
    // A web-bundle update (no new APK) lives in the app-wide update state, which
    // also carries its download progress; everything else is this tab's own APK
    // state machine above.
    const androidBundle = $derived(updateBannerState.status.kind === "bundle");
    const androidView = $derived(
        updateStatusView({
            ...(androidBundle ? updateBannerState.status : androidStatus),
            platform: "android",
            autoEnabled: settingsState.autoUpdateEnabled,
        }),
    );

    onMount(() => {
        if (isAndroidUpdater()) {
            // Refresh the passive About surface with real status on open,
            // mirroring the desktop branch; androidCheck auto-downloads when
            // the toggle is on. No subscription to tear down.
            void androidCheck();
            return;
        }
        if (!isDesktopUpdater()) return;
        // ONE-TIME wiring (not a reactive $effect): seed the main process with
        // the current toggle, kick a check so opening About refreshes the
        // passive surface to real status (it dropped the background launch
        // check's events while unsubscribed), then subscribe. The callback only
        // assigns `desktopStatus` (which this body never reads), so there is no
        // reactive loop; the returned unsub is the cleanup.
        desktopSetAutoDownload(
            settingsState.autoUpdateEnabled,
            settingsState.autoUpdateOnMetered,
        );
        desktopCheck();
        // Merge, don't replace: the main process omits `version` on the
        // `downloading` event, so carrying the prior status forward keeps the
        // target version visible through the whole flow (matches the banner).
        const unsub = onDesktopUpdateStatus(
            (s) => (desktopStatus = { ...desktopStatus, ...s }),
        );
        return unsub;
    });

    function releaseUrl(): string {
        return info?.url ?? "https://github.com/az4521/Zam/releases/latest";
    }

    function runDesktopAction(): void {
        switch (view.action) {
            case "check":
                desktopCheck();
                break;
            case "download":
                desktopDownload();
                break;
            case "restart":
                desktopRestartToInstall();
                break;
            case "open-release":
                openReleasePage(releaseUrl());
                break;
        }
    }

    async function androidCheck(manual = false): Promise<void> {
        androidStatus = { ...androidStatus, phase: "checking", kind: "shell" };
        try {
            // A release that only changes the web UI updates as a bundle; the
            // APK flow below must not also offer it.
            const auto = !manual && (await mayAutoDownloadUpdate());
            if (await androidBundleStep(auto ? "download" : "offer")) return;
            const result = await checkForUpdate();
            info = result;
            if (!result.updateAvailable) {
                androidStatus = {
                    ...androidStatus,
                    phase: "up-to-date",
                    version: result.latest,
                };
                return;
            }
            // A store or package manager updates its own installs.
            const manager = await installedBy();
            if (manager) {
                androidStatus = {
                    ...androidStatus,
                    phase: "unsupported",
                    version: result.latest,
                    manual: "package-manager",
                    manager,
                };
                return;
            }
            // Downloaded before the app was last closed: ready to install.
            const ready = await downloadedApk(
                versionCodeFromSemver(result.latest ?? ""),
            );
            if (ready) {
                androidApkPath = ready;
                androidStatus = {
                    ...androidStatus,
                    phase: "downloaded",
                    version: result.latest,
                };
                return;
            }
            androidStatus = {
                ...androidStatus,
                phase: "available",
                version: result.latest,
            };
            // Auto-download only on a background (app-open) check when the
            // toggles allow it on this connection. A manual "Check for updates" tap stays confirm-
            // gated: it just shows the "Download" choice. (Android still ends in
            // a manual Install tap; it can't self-install a sideloaded APK.)
            if (auto) {
                await androidDownload();
            }
        } catch (checkError) {
            androidStatus = {
                ...androidStatus,
                phase: "error",
                message:
                    (checkError as Error)?.message ??
                    t("aboutSettings.updateCheckFailed"),
            };
        }
    }

    async function androidDownload(): Promise<void> {
        const url = info ? pickApkAsset(info.assets ?? []) : null;
        if (!url) {
            // No .apk attached to the release → fall back to the release page.
            androidStatus = { ...androidStatus, phase: "unsupported" };
            return;
        }
        androidStatus = {
            ...androidStatus,
            phase: "downloading",
            percent: apkDownloadInFlight() ?? 0,
        };
        try {
            // Floor = the version the user was shown, so native also refuses a
            // rolled-back-but-still-signed archive.
            const minVersionCode = versionCodeFromSemver(info?.latest ?? "");
            const path = await downloadApk(url, minVersionCode, (percent) => {
                androidStatus = {
                    ...androidStatus,
                    phase: "downloading",
                    percent,
                };
            });
            androidApkPath = path;
            androidStatus = { ...androidStatus, phase: "downloaded" };
        } catch (downloadError) {
            androidStatus = {
                ...androidStatus,
                phase: "error",
                message:
                    (downloadError as Error)?.message ??
                    t("aboutSettings.downloadFailed"),
            };
        }
    }

    async function androidInstall(): Promise<void> {
        if (!androidApkPath) return;
        try {
            const granted = await canInstall();
            if (!granted) {
                // Route to the OS "install unknown apps" screen; the user
                // grants, returns, and taps Install again.
                await openUnknownSourcesSettings();
                return;
            }
            // No path argument: native installs its own private download, so a
            // compromised renderer cannot steer what gets installed.
            await installApk();
        } catch (installError) {
            androidStatus = {
                ...androidStatus,
                phase: "error",
                message:
                    (installError as Error)?.message ??
                    t("aboutSettings.installFailed"),
            };
        }
    }

    function runAndroidAction(): void {
        switch (androidView.action) {
            case "check":
                void androidCheck(true);
                break;
            case "download":
                if (androidBundle) void androidBundleStep("download");
                else void androidDownload();
                break;
            case "restart":
                // Only offered for a downloaded web bundle.
                void webBundleApply().catch(() => {});
                break;
            case "install":
                void androidInstall();
                break;
            case "open-release":
                openReleasePage(releaseUrl());
                break;
        }
    }

    function onToggleAuto(next: boolean): void {
        // The toggle governs only whether a BACKGROUND check auto-downloads;
        // it never kicks off a download for an already-found update. A pending
        // "available" keeps its explicit "Download & install" choice, so
        // flipping this setting never starts an unconfirmed download.
        setAutoUpdateEnabled(next);
        desktopSetAutoDownload(next, settingsState.autoUpdateOnMetered);
        webBundleSetAuto(next);
    }

    function onToggleMetered(next: boolean): void {
        setAutoUpdateOnMetered(next);
        desktopSetAutoDownload(settingsState.autoUpdateEnabled, next);
    }

    function clearCache() {
        clearingCache = true;
        void clearCacheAndReload();
    }

    async function check() {
        checking = true;
        error = "";
        info = null;
        try {
            info = await checkForUpdate();
        } catch (checkError) {
            error =
                (checkError as Error)?.message ??
                t("aboutSettings.failedToCheckForUpdates");
        } finally {
            checking = false;
        }
    }

    async function installApp() {
        installing = true;
        try {
            await promptInstall();
        } finally {
            installing = false;
        }
    }

    async function apply(update: UpdateInfo) {
        if (CAN_INSTALL_UPDATE) {
            openReleasePage(update.url);
            return;
        }
        reloading = true;
        try {
            await reloadToLatest();
        } catch {
            reloading = false;
        }
    }
</script>

{#snippet actionButton(v: UpdateStatusView, run: () => void)}
    {#if v.action !== "none"}
        <button
            onclick={run}
            disabled={v.busy}
            class="px-3 py-1.5 rounded text-sm font-medium bg-zam-backgroundTertiary hover:bg-zam-messageHover text-zam-textPrimary transition-colors disabled:opacity-50 flex-shrink-0"
        >
            {v.actionLabel}
        </button>
    {/if}
{/snippet}

{#snippet updaterStatus(v: UpdateStatusView, autoDesc: string)}
    <div class="py-2 border-b border-zam-divider space-y-2">
        <p class="text-sm text-zam-textMuted">{v.label}</p>
        {#if v.percent !== null}
            <div
                class="h-1.5 w-full overflow-hidden rounded-full bg-zam-backgroundTertiary"
            >
                <div
                    class="h-full rounded-full bg-zam-accent transition-all"
                    style="width: {v.percent}%"
                ></div>
            </div>
        {/if}
    </div>
    <div class="flex items-center gap-3 py-2">
        <div class="flex-1 min-w-0">
            <p class="text-sm text-zam-textPrimary">
                {t("aboutSettings.automaticUpdates")}
            </p>
            <p class="text-xs text-zam-textMuted">{autoDesc}</p>
        </div>
        <ToggleSwitch
            checked={settingsState.autoUpdateEnabled}
            onChange={onToggleAuto}
            label={t("aboutSettings.automaticUpdates")}
        />
    </div>
    {#if settingsState.autoUpdateEnabled}
        <div class="flex items-center gap-3 py-2">
            <div class="flex-1 min-w-0">
                <p class="text-sm text-zam-textPrimary">
                    {t("aboutSettings.updateOnMetered")}
                </p>
                <p class="text-xs text-zam-textMuted">
                    {t("aboutSettings.updateOnMeteredHint")}
                </p>
            </div>
            <ToggleSwitch
                checked={settingsState.autoUpdateOnMetered}
                onChange={onToggleMetered}
                label={t("aboutSettings.updateOnMetered")}
            />
        </div>
    {/if}
{/snippet}

<div class="space-y-6">
    <section>
        <p
            class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-2"
        >
            {t("aboutSettings.version")}
        </p>
        <div class="flex items-center gap-3 py-2 border-b border-zam-divider">
            <div class="flex-1 min-w-0">
                <p class="text-sm text-zam-textPrimary">Zam</p>
                <p class="text-xs text-zam-textMuted">
                    {t("aboutSettings.currentVersionV", { APP_VERSION })}
                </p>
                <div class="flex flex-wrap gap-x-3 gap-y-1">
                    <a
                        href={GITHUB_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        class="text-xs text-zam-accent hover:underline"
                        >{t("aboutSettings.sourceCodeOnGitHub")}</a
                    >
                    {#if !CAN_INSTALL_UPDATE && !isMobileNative()}
                        <a
                            href={WEBSITE_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            class="text-xs text-zam-accent hover:underline"
                            >{t("links.website")}</a
                        >
                        <a
                            href={DOWNLOAD_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            class="text-xs text-zam-accent hover:underline"
                            >{t("links.downloadApps")}</a
                        >
                    {/if}
                </div>
            </div>
            {#if isDesktopUpdater()}
                {@render actionButton(view, runDesktopAction)}
            {:else if isAndroidUpdater()}
                {@render actionButton(androidView, runAndroidAction)}
            {:else if !iosApp}
                <button
                    onclick={check}
                    disabled={checking}
                    class="px-3 py-1.5 rounded text-sm font-medium bg-zam-backgroundTertiary hover:bg-zam-messageHover text-zam-textPrimary transition-colors disabled:opacity-50 flex-shrink-0"
                >
                    {checking
                        ? t("common.checking")
                        : t("aboutSettings.checkForUpdates")}
                </button>
            {/if}
        </div>

        {#if isDesktopUpdater()}
            {@render updaterStatus(
                view,
                "Download and install updates automatically.",
            )}
        {:else if isAndroidUpdater()}
            {@render updaterStatus(
                androidView,
                "Download updates automatically. Installing still needs one tap.",
            )}
        {/if}
    </section>

    {#if installPrompt.canPrompt || installPrompt.iosManualHint}
        <section>
            <div
                class="flex items-center gap-3 py-2 border-b border-zam-divider"
            >
                <div class="flex-1 min-w-0">
                    <p class="text-sm text-zam-textPrimary">
                        {t("aboutSettings.installApp")}
                    </p>
                    <p class="text-xs text-zam-textMuted">
                        {installPrompt.iosManualHint
                            ? t("aboutSettings.installIosHint")
                            : t("aboutSettings.installAppDesc")}
                    </p>
                </div>
                {#if installPrompt.canPrompt}
                    <button
                        onclick={installApp}
                        disabled={installing}
                        class="px-3 py-1.5 rounded text-sm font-medium bg-zam-accent hover:bg-zam-accentHover text-white transition-colors disabled:opacity-50 flex-shrink-0"
                    >
                        {t("aboutSettings.install")}
                    </button>
                {/if}
            </div>
        </section>
    {/if}

    {#if !isDesktopUpdater() && !isAndroidUpdater() && !iosApp}
        {#if error}
            <p class="text-sm text-zam-textMuted">{error}</p>
        {:else if info?.updateAvailable}
            <div
                class="rounded-lg border border-zam-accent bg-zam-accent/10 p-4 flex items-center gap-4"
            >
                <div class="flex-1 min-w-0">
                    <p class="text-sm font-semibold text-zam-textPrimary">
                        {t("aboutSettings.updateAvailable")}
                    </p>
                    <p class="text-xs text-zam-textMuted">
                        v{info.current} → v{info.latest}
                    </p>
                </div>
                <button
                    onclick={() => apply(info!)}
                    disabled={reloading}
                    class="px-4 py-2 rounded text-sm font-semibold bg-zam-accent hover:bg-zam-accentHover text-white transition-colors flex-shrink-0 disabled:opacity-50"
                >
                    {reloading
                        ? t("aboutSettings.reloading")
                        : CAN_INSTALL_UPDATE
                          ? t("aboutSettings.update")
                          : t("aboutSettings.reloadToUpdate")}
                </button>
            </div>
        {:else if info}
            <p class="text-sm text-zam-textMuted">
                {t("aboutSettings.youReOnTheLatestVersion")}
            </p>
        {/if}
    {/if}

    <WhatsNew />

    <section>
        <p
            class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-2"
        >
            {t("aboutSettings.troubleshooting")}
        </p>
        <div class="flex items-center gap-3 py-2 border-b border-zam-divider">
            <div class="flex-1 min-w-0">
                <p class="text-sm text-zam-textPrimary">
                    {t("aboutSettings.clearCacheAndResync")}
                </p>
                <p class="text-xs text-zam-textMuted">
                    {t("aboutSettings.reDownloadsYourRoomsFromThe")}
                </p>
            </div>
            <button
                onclick={clearCache}
                disabled={clearingCache}
                class="px-3 py-1.5 rounded text-sm font-medium bg-zam-backgroundTertiary hover:bg-zam-messageHover text-zam-textPrimary transition-colors disabled:opacity-50 flex-shrink-0"
            >
                {clearingCache
                    ? t("aboutSettings.resyncing")
                    : t("aboutSettings.clearCache")}
            </button>
        </div>
    </section>

    <!-- Attribution for the bundled sound bank's sources. Collapsed: it's
         for the record, not something anyone needs to see day to day. -->
    <details class="group">
        <summary
            class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide cursor-pointer select-none hover:text-zam-textPrimary"
            ><DisclosureArrow />
            {t("aboutSettings.credits")}
        </summary>
        <div class="py-2 space-y-1">
            <p class="text-sm text-zam-textPrimary">
                {t("aboutSettings.creditsMidiInstruments")}:
                <a
                    href="https://musical-artifacts.com/artifacts/1481"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="text-zam-accent hover:underline">Phoenix MT-32</a
                >
            </p>
            <p class="text-xs text-zam-textMuted">
                {t("aboutSettings.creditsSoundFont", {
                    author: "W.D. Tharinda Perera",
                    original: "Jexu",
                })}
            </p>
            <p class="text-xs text-zam-textMuted">
                {t("aboutSettings.creditsSoundFontGaps", {
                    microgm: "microgm",
                    microgmAuthor: "michael",
                    generalUser: "GeneralUser GS",
                    generalUserAuthor: "S. Christian Collins",
                })}
                <a
                    href="https://github.com/mrbumpy409/GeneralUser-GS"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="text-zam-accent hover:underline"
                    >github.com/mrbumpy409/GeneralUser-GS</a
                >
            </p>
        </div>
    </details>
</div>

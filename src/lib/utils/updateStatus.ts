import { t } from "$lib/i18n";
import { formatUpdateSize } from "$lib/utils/updateSize";

export type UpdatePhase =
    | "idle"
    | "checking"
    | "available"
    | "downloading"
    | "downloaded"
    | "up-to-date"
    | "unsupported"
    | "error";

export interface UpdateStatusInput {
    phase: UpdatePhase;
    autoEnabled: boolean;
    percent?: number;
    version?: string;
    /** With "available": bytes to download, when known. */
    size?: number;
    message?: string;
    /** Which packaged platform is asking. Governs the `downloaded` action:
     *  electron restarts into the new build; android fires the OS installer.
     *  Defaults to the restart (electron/web) mapping when omitted. */
    platform?: "electron" | "android" | "web";
    /** What is being updated: the installer or APK ("shell", the default) or
     *  just the web UI ("bundle"), which applies with a reload, not a restart. */
    kind?: "shell" | "bundle";
    /** A downloaded installer must not be applied on the renderer's say-so: it
     *  failed to install before, or was already started for this version. */
    autoApplyBlocked?: boolean;
    /** With "downloaded": the app could not restart into the update (a
     *  Flatpak whose new version would not start), so the user has to quit
     *  and reopen it. */
    reopenToApply?: boolean;
    /** The offered version already failed to install on an earlier launch. */
    installFailed?: boolean;
    /** With "unsupported": the app cannot install it, the system can (a
     *  Flatpak update that needs new permissions, or no update portal). */
    manual?: "flatpak" | "package-manager";
    /** With manual "flatpak": why the portal could not install it. The
     *  portal refuses any update that adds sandbox permissions, and keeps a
     *  "no" from its "Update Zam?" prompt; an old Flatpak has no portal. */
    manualReason?: "permissions" | "declined" | "no-portal";
    /** With manual "package-manager": which one installed the app. */
    manager?: string;
}

export interface UpdateStatusView {
    label: string;
    action:
        "none" | "check" | "download" | "restart" | "install" | "open-release";
    actionLabel: string;
    busy: boolean;
    percent: number | null;
}

/**
 * Fold an updater's phase plus the auto-update toggle into a declarative view
 * model the About UI can render directly — no Electron, no DOM, data → data.
 * `version` is optional everywhere it appears in a label; an absent version
 * omits the `(v…)` fragment rather than printing `(undefined)`.
 */
export function updateStatusView(input: UpdateStatusInput): UpdateStatusView {
    const {
        phase,
        percent,
        version,
        size,
        message,
        platform,
        kind,
        installFailed,
        reopenToApply,
        manual,
        manualReason,
        manager,
    } = input;

    const versionSuffix = version ? ` (v${version})` : "";
    const clampedPercent = Math.max(0, Math.min(100, Math.round(percent ?? 0)));

    switch (phase) {
        case "checking":
            return {
                label: t("updateStatus.checkingForUpdates"),
                action: "none",
                actionLabel: "",
                busy: true,
                percent: null,
            };

        case "up-to-date":
            return {
                label: t("updateStatus.youReOnTheLatestVersion", {
                    versionSuffix,
                }),
                action: "check",
                actionLabel: t("updateStatus.checkForUpdates"),
                busy: false,
                percent: null,
            };

        case "available": {
            // A found update always offers an explicit download choice — the
            // download only starts once the user confirms. Background
            // auto-download (when the preference is on) is driven solely by the
            // launch check in the main process and surfaces as "downloading",
            // so it never lands here as a stuck "available". A version that
            // failed to install before is still offered, but says so: it is
            // never fetched on its own. The size is there to decide whether
            // to wait for Wi-Fi.
            const details = [
                version && `v${version}`,
                size && formatUpdateSize(size),
            ].filter(Boolean);
            const suffix = details.length ? ` (${details.join(", ")})` : "";
            return {
                label: installFailed
                    ? t("updateStatus.lastInstallFailed", {
                          versionSuffix: suffix,
                      })
                    : t("updateStatus.updateAvailable", {
                          versionSuffix: suffix,
                      }),
                action: "download",
                actionLabel: t("updateStatus.downloadInstall"),
                busy: false,
                percent: null,
            };
        }

        case "downloading": {
            // Name the version being fetched so the target stays visible past
            // the "available" prompt; fall back to a generic label without one.
            const downloading = version
                ? t("updateStatus.downloadingV", { version })
                : t("updateStatus.downloadingUpdate");
            return {
                label: `${downloading}… ${clampedPercent}%`,
                action: "none",
                actionLabel: "",
                busy: true,
                percent: clampedPercent,
            };
        }

        case "downloaded":
            // Android cannot restart-to-apply: a sideloaded APK install is a
            // user tap in the OS package installer. Fire that instead.
            // A web bundle needs a reload on every platform, not the APK installer.
            if (platform === "android" && kind !== "bundle") {
                return {
                    label: t("updateStatus.updateReadyInstall", {
                        versionSuffix,
                    }),
                    action: "install",
                    actionLabel: t("updateStatus.install"),
                    busy: false,
                    percent: null,
                };
            }
            if (kind === "bundle") {
                return {
                    label: t("updateStatus.updateReadyReloadToApply", {
                        versionSuffix,
                    }),
                    action: "restart",
                    actionLabel: t("updateStatus.reloadToApply"),
                    busy: false,
                    percent: null,
                };
            }
            if (reopenToApply) {
                return {
                    label: t("updateStatus.reopenToApply", { versionSuffix }),
                    action: "none",
                    actionLabel: "",
                    busy: false,
                    percent: null,
                };
            }
            return {
                label: t("updateStatus.updateReadyRestartToApply", {
                    versionSuffix,
                }),
                action: "restart",
                actionLabel: t("updateStatus.restartToApply"),
                busy: false,
                percent: null,
            };

        case "unsupported":
            // The release page has nothing a Flatpak can install.
            if (manual === "flatpak")
                return {
                    label: t(
                        manualReason === "permissions"
                            ? "updateStatus.flatpakNeedsPermissions"
                            : manualReason === "declined"
                              ? "updateStatus.flatpakUpdateDeclined"
                              : manualReason === "no-portal"
                                ? "updateStatus.flatpakNoPortal"
                                : "updateStatus.flatpakManualUpdate",
                        { versionSuffix },
                    ),
                    action: "none",
                    actionLabel: "",
                    busy: false,
                    percent: null,
                };
            // A package manager upgrades its own installs; the app must not.
            if (manual === "package-manager")
                return {
                    label: t("updateStatus.packageManagerUpdate", {
                        versionSuffix,
                        manager: manager ?? "",
                    }),
                    action: "none",
                    actionLabel: "",
                    busy: false,
                    percent: null,
                };
            return {
                label: t("updateStatus.aNewVersionIsAvailable", {
                    versionSuffix,
                }),
                action: "open-release",
                actionLabel: t("updateStatus.openReleasePage"),
                busy: false,
                percent: null,
            };

        case "error":
            return {
                label: message ?? t("updateStatus.updateCheckFailed"),
                action: "check",
                actionLabel: t("updateStatus.checkForUpdates"),
                busy: false,
                percent: null,
            };

        case "idle":
        default:
            return {
                label: t("updateStatus.checkForUpdatesToInstallThe"),
                action: "check",
                actionLabel: t("updateStatus.checkForUpdates"),
                busy: false,
                percent: null,
            };
    }
}

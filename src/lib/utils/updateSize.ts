// How big an update's download is, read from the release's file list. The web
// UI does this rather than the native shells: changing those would turn the
// next small web bundle into a full reinstall.
import { t } from "$lib/i18n";
import { pickApkAsset, type ReleaseAsset } from "$lib/utils/androidUpdate";

/**
 * Bytes this install would download, or undefined when it can't be told.
 * `platform` is "android" or Electron's "<os>-<arch>". On Windows the updater
 * may fetch less, as it reuses the blocks of the installer it already has.
 */
export function updateAssetSize(
    assets: readonly ReleaseAsset[],
    kind: "shell" | "bundle",
    platform: string,
): number | undefined {
    if (kind === "bundle")
        return assets.find((a) => /\.zbundle$/i.test(a.name))?.size;
    if (platform === "android") {
        const url = pickApkAsset([...assets]);
        return assets.find((a) => url && a.browser_download_url === url)?.size;
    }
    if (platform.startsWith("win32"))
        return assets.find((a) => /setup.*\.exe$/i.test(a.name))?.size;
    if (platform.startsWith("darwin"))
        return assets.find((a) => /\.dmg$/i.test(a.name))?.size;
    // Linux: the page can't tell an AppImage from a Flatpak, whose update
    // only fetches what changed.
    return undefined;
}

/** "39 MB". */
export function formatUpdateSize(bytes: number): string {
    return t("messageItem.mb", {
        toFixed: Math.max(1, Math.round(bytes / 1048576)).toString(),
    });
}

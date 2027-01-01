import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const native = vi.hoisted(() => ({
    metered: true,
    onDisk: null as string | null,
    downloadApk: vi.fn(async () => "/cache/update.apk"),
}));

vi.mock("$lib/androidUpdater", () => ({
    isAndroidUpdater: () => true,
    isMeteredNetwork: async () => native.metered,
    downloadedApk: async () => native.onDisk,
    downloadApk: native.downloadApk,
    installApk: vi.fn(),
    installedBy: async () => null,
}));
vi.mock("$lib/androidWebBundle", () => ({
    isAndroidWebBundle: () => false,
}));
vi.mock("$lib/update", () => ({
    checkForUpdate: async () => ({
        updateAvailable: true,
        current: "1.0.0",
        latest: "1.0.1",
        url: "https://github.com/az4521/Zam/releases/tag/v1.0.1",
        assets: [
            {
                name: "Zam.apk",
                url: "https://github.com/az4521/Zam/releases/download/v1.0.1/Zam.apk",
            },
        ],
    }),
    openReleasePage: vi.fn(),
}));
vi.mock("$lib/utils/androidUpdate", () => ({
    pickApkAsset: () => "https://github.com/x.apk",
    versionCodeFromSemver: () => 10001,
}));

import {
    bannerView,
    bannerVisible,
    initUpdateWatch,
    runBannerAction,
    updateBannerState,
} from "./updateBanner.svelte";
import { settingsState } from "./settings.svelte";

let stop: () => void = () => {};
const phase = () => updateBannerState.status.phase;

beforeEach(() => {
    native.metered = true;
    native.onDisk = null;
    native.downloadApk.mockClear();
    settingsState.autoUpdateEnabled = true;
    settingsState.autoUpdateOnMetered = false;
    updateBannerState.status = { phase: "idle", autoEnabled: true };
    updateBannerState.dismissed = false;
});
afterEach(() => stop());

describe("Android updates on a metered connection", () => {
    it("offers a download instead of starting one, and the button starts it", async () => {
        stop = initUpdateWatch();
        await vi.waitFor(() => expect(phase()).toBe("available"));
        expect(native.downloadApk).not.toHaveBeenCalled();
        expect(bannerVisible()).toBe(true);
        expect(bannerView().action).toBe("download");

        await runBannerAction();
        expect(native.downloadApk).toHaveBeenCalledTimes(1);
        expect(phase()).toBe("downloaded");
    });

    it("downloads by itself when allowed on metered networks", async () => {
        settingsState.autoUpdateOnMetered = true;
        stop = initUpdateWatch();
        await vi.waitFor(() => expect(phase()).toBe("downloaded"));
        expect(native.downloadApk).toHaveBeenCalledTimes(1);
    });

    it("offers to install what was already downloaded on Wi-Fi", async () => {
        native.onDisk = "/cache/update.apk";
        stop = initUpdateWatch();
        await vi.waitFor(() => expect(phase()).toBe("downloaded"));
        expect(native.downloadApk).not.toHaveBeenCalled();
        expect(updateBannerState.apkPath).toBe("/cache/update.apk");
    });

    it("resumes a held download once the phone is on Wi-Fi", async () => {
        stop = initUpdateWatch();
        await vi.waitFor(() => expect(phase()).toBe("available"));
        native.metered = false;
        document.dispatchEvent(new Event("visibilitychange"));
        await vi.waitFor(() => expect(phase()).toBe("downloaded"));
        expect(native.downloadApk).toHaveBeenCalledTimes(1);
    });

    it("stays off entirely when automatic updates are off", async () => {
        settingsState.autoUpdateEnabled = false;
        settingsState.autoUpdateOnMetered = true;
        native.metered = false;
        stop = initUpdateWatch();
        await vi.waitFor(() => expect(phase()).toBe("available"));
        expect(native.downloadApk).not.toHaveBeenCalled();
    });
});

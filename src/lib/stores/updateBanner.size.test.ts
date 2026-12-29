import { afterEach, beforeEach, expect, it, vi } from "vitest";

const release = vi.hoisted(() => ({ answers: true }));

vi.mock("$lib/androidUpdater", () => ({
    isAndroidUpdater: () => true,
    isMeteredNetwork: async () => true,
}));
vi.mock("$lib/androidWebBundle", () => ({
    isAndroidWebBundle: () => true,
    webBundleCheck: async () => ({ kind: "bundle", version: "1.0.1" }),
}));
vi.mock("$lib/update", () => ({
    checkForUpdate: async () => {
        if (!release.answers) throw new Error("offline");
        return {
            latest: "1.0.1",
            assets: [
                {
                    name: "zam-bundle-1.0.1.zbundle",
                    browser_download_url: "https://github.com/x.zbundle",
                    size: 40908478,
                },
            ],
        };
    },
    openReleasePage: vi.fn(),
}));

import {
    bannerView,
    initUpdateWatch,
    updateBannerState,
} from "./updateBanner.svelte";
import { settingsState } from "./settings.svelte";

let stop: () => void = () => {};

beforeEach(() => {
    settingsState.autoUpdateEnabled = true;
    settingsState.autoUpdateOnMetered = false;
    updateBannerState.status = { phase: "idle", autoEnabled: true };
});
afterEach(() => stop());

const offered = () =>
    vi.waitFor(() => expect(updateBannerState.status.phase).toBe("available"));

// Before the lookup that succeeds: a known size is kept.
it("still offers the update when the size can't be looked up", async () => {
    release.answers = false;
    stop = initUpdateWatch();
    await offered();
    expect(bannerView().label).toBe("Update available (v1.0.1)");
});

it("offers the update with its size from the start", async () => {
    release.answers = true;
    stop = initUpdateWatch();
    await offered();
    expect(bannerView().label).toBe("Update available (v1.0.1, 39 MB)");
});

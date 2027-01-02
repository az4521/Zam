import { beforeEach, describe, expect, it, vi } from "vitest";

const native = vi.hoisted(() => ({
    platform: "android",
    available: true,
    calls: [] as string[],
}));

vi.mock("@capacitor/core", () => ({
    Capacitor: {
        getPlatform: () => native.platform,
        isPluginAvailable: () => native.available,
    },
    registerPlugin: () => ({
        setAllowed: async ({ allowed }: { allowed: boolean }) => {
            native.calls.push(`allowed ${allowed}`);
        },
        pageReady: async () => {
            native.calls.push("ready");
        },
        clear: async () => {
            native.calls.push("clear");
        },
    }),
}));

let picture: typeof import("./launchPicture");

beforeEach(async () => {
    native.platform = "android";
    native.available = true;
    native.calls = [];
    vi.resetModules();
    picture = await import("./launchPicture");
});

describe("launch picture", () => {
    it.each([
        ["in the iOS app", "ios", true],
        ["in an older app without the plugin", "android", false],
    ])("does nothing %s", (_where, platform, available) => {
        native.platform = platform;
        native.available = available;
        picture.startLaunchPicture();
        picture.setLaunchPictureAllowed(true);
        picture.launchPageReady();
        picture.clearLaunchPicture();
        picture.forgetLaunchPicture();
        expect(native.calls).toEqual([]);
    });

    it("sends only changes", () => {
        picture.startLaunchPicture();
        picture.setLaunchPictureAllowed(true);
        picture.setLaunchPictureAllowed(true);
        picture.setLaunchPictureAllowed(false);
        picture.setLaunchPictureAllowed(false);
        expect(native.calls).toEqual(["allowed true", "allowed false"]);
    });

    it("allows none after the session ended, until the app starts again", () => {
        picture.startLaunchPicture();
        picture.setLaunchPictureAllowed(true);
        picture.forgetLaunchPicture();
        picture.setLaunchPictureAllowed(true);
        expect(native.calls).toEqual(["allowed true", "clear"]);
        picture.startLaunchPicture();
        picture.setLaunchPictureAllowed(true);
        expect(native.calls).toEqual(["allowed true", "clear", "allowed true"]);
    });

    it("keeps allowing pictures after a clear, if they were allowed", () => {
        picture.startLaunchPicture();
        picture.setLaunchPictureAllowed(true);
        picture.clearLaunchPicture();
        expect(native.calls).toEqual(["allowed true", "clear", "allowed true"]);
        picture.setLaunchPictureAllowed(false);
        native.calls = [];
        picture.clearLaunchPicture();
        expect(native.calls).toEqual(["clear"]);
    });
});

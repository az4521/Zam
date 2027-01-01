import { describe, expect, it } from "vitest";
import {
    canvasNeedsScratchDraw,
    canvasWebmWanted,
    iosVersion,
    isIpadDesktopUA,
    videoElementLacksWebm,
    isWebKitEngine,
} from "./webmPlayback";

const SAFARI_MAC =
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15";
const IOS_SAFARI =
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";
const IOS_CHROME =
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/126.0 Mobile/15E148 Safari/604.1";
const MAC_CHROME =
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36";
const ANDROID_CHROME =
    "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36";
const FIREFOX =
    "Mozilla/5.0 (X11; Linux x86_64; rv:127.0) Gecko/20100101 Firefox/127.0";

const base = {
    mimetype: "video/webm",
    canPlayVp9: "probably",
    hasVideoDecoder: true,
    forced: false,
};

describe("isWebKitEngine", () => {
    it("is true for Safari and every iOS browser", () => {
        expect(isWebKitEngine(SAFARI_MAC)).toBe(true);
        expect(isWebKitEngine(IOS_SAFARI)).toBe(true);
        expect(isWebKitEngine(IOS_CHROME)).toBe(true);
    });
    it("is false for Chromium, Firefox and Android", () => {
        expect(isWebKitEngine(MAC_CHROME)).toBe(false);
        expect(isWebKitEngine(ANDROID_CHROME)).toBe(false);
        expect(isWebKitEngine(FIREFOX)).toBe(false);
    });
});

describe("canvasWebmWanted", () => {
    it("uses the canvas on WebKit even when canPlayType claims vp9", () => {
        expect(canvasWebmWanted({ ...base, userAgent: SAFARI_MAC })).toBe(true);
        expect(canvasWebmWanted({ ...base, userAgent: IOS_SAFARI })).toBe(true);
    });
    it("keeps the video element on Chromium and Firefox when vp9 plays", () => {
        expect(canvasWebmWanted({ ...base, userAgent: MAC_CHROME })).toBe(
            false,
        );
        expect(canvasWebmWanted({ ...base, userAgent: FIREFOX })).toBe(false);
    });
    it("uses the canvas where the engine refuses vp9 WebM", () => {
        expect(
            canvasWebmWanted({ ...base, userAgent: FIREFOX, canPlayVp9: "" }),
        ).toBe(true);
    });
    it("never applies without VideoDecoder or to other mimetypes", () => {
        expect(
            canvasWebmWanted({
                ...base,
                userAgent: SAFARI_MAC,
                hasVideoDecoder: false,
            }),
        ).toBe(false);
        expect(
            canvasWebmWanted({
                ...base,
                userAgent: SAFARI_MAC,
                mimetype: "video/mp4",
            }),
        ).toBe(false);
        expect(
            canvasWebmWanted({
                ...base,
                userAgent: SAFARI_MAC,
                mimetype: null,
            }),
        ).toBe(false);
    });
    it("accepts matroska and parameterised mimetypes", () => {
        expect(
            canvasWebmWanted({
                ...base,
                userAgent: SAFARI_MAC,
                mimetype: "video/webm; codecs=vp9",
            }),
        ).toBe(true);
        expect(
            canvasWebmWanted({
                ...base,
                userAgent: SAFARI_MAC,
                mimetype: "video/matroska",
            }),
        ).toBe(true);
    });
    it("honours the debug override on any engine", () => {
        expect(
            canvasWebmWanted({ ...base, userAgent: MAC_CHROME, forced: true }),
        ).toBe(true);
    });
});

describe("videoElementLacksWebm", () => {
    const ios164 =
        "Mozilla/5.0 (iPhone; CPU iPhone OS 16_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.4 Mobile/15E148 Safari/604.1";
    const ios174 = ios164.replace("16_4", "17_4");
    const ipadDesktop164 =
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.4 Safari/605.1.15";
    const ipadDesktop174 = ipadDesktop164.replace("16.4", "17.4");
    it("is true on iOS before 17.4 even when canPlayType claims vp9", () => {
        expect(videoElementLacksWebm(ios164, "maybe")).toBe(true);
    });
    it("is false on iOS 17.4+ and desktops that play vp9", () => {
        expect(videoElementLacksWebm(ios174, "probably")).toBe(false);
        expect(
            videoElementLacksWebm("Mozilla/5.0 Chrome/120", "probably"),
        ).toBe(false);
    });
    it("is true wherever canPlayType refuses vp9", () => {
        expect(videoElementLacksWebm("Mozilla/5.0 Safari", "")).toBe(true);
    });
    it("recognises a desktop-mode iPad whose UA says Macintosh", () => {
        expect(isIpadDesktopUA(ipadDesktop164, "MacIntel", 5)).toBe(true);
        expect(isIpadDesktopUA(ipadDesktop164, "MacIntel", 0)).toBe(false);
        expect(isIpadDesktopUA(SAFARI_MAC, "MacIntel", 0)).toBe(false);
        expect(videoElementLacksWebm(ipadDesktop164, "probably", true)).toBe(
            true,
        );
        expect(videoElementLacksWebm(ipadDesktop174, "probably", true)).toBe(
            false,
        );
        expect(videoElementLacksWebm(ipadDesktop164, "probably")).toBe(false);
        expect(iosVersion(ipadDesktop164, true)).toEqual([16, 4]);
        expect(iosVersion(ipadDesktop164)).toBeNull();
    });
});

describe("canvasNeedsScratchDraw", () => {
    const ios164 =
        "Mozilla/5.0 (iPhone; CPU iPhone OS 16_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.4 Mobile/15E148 Safari/604.1";
    const ipadDesktop164 =
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.4 Safari/605.1.15";
    it("is true on Safari and iOS 16.4 through 16.x", () => {
        expect(canvasNeedsScratchDraw(ios164)).toBe(true);
        expect(canvasNeedsScratchDraw(ios164.replace("16_4", "16_7"))).toBe(
            true,
        );
        expect(
            canvasNeedsScratchDraw(
                "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.4 Safari/605.1.15",
            ),
        ).toBe(true);
        expect(canvasNeedsScratchDraw(ipadDesktop164, true)).toBe(true);
    });
    it("is false on Safari 17 and non-WebKit engines", () => {
        expect(
            canvasNeedsScratchDraw(
                ios164
                    .replace("16_4", "17_0")
                    .replace("Version/16.4", "Version/17.0"),
            ),
        ).toBe(false);
        expect(canvasNeedsScratchDraw(SAFARI_MAC)).toBe(false);
        expect(canvasNeedsScratchDraw(MAC_CHROME)).toBe(false);
        expect(canvasNeedsScratchDraw(FIREFOX)).toBe(false);
    });
});

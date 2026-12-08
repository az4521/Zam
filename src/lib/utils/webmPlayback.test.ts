import { describe, expect, it } from "vitest";
import { canvasWebmWanted, isWebKitEngine } from "./webmPlayback";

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

import { describe, it, expect } from "vitest";
import {
    isNetworkImageUrl,
    nextImageCancel,
    type ImageCancelState,
} from "./offscreenImage";

const LIVE: ImageCancelState = { cancelled: false };
const CANCELLED: ImageCancelState = { cancelled: true };
const NET = "https://matrix.example/_matrix/media/v3/thumbnail/x";

describe("isNetworkImageUrl", () => {
    it("accepts http and https only", () => {
        expect(isNetworkImageUrl(NET)).toBe(true);
        expect(isNetworkImageUrl("http://a.test/x.png")).toBe(true);
        expect(isNetworkImageUrl("HTTPS://a.test/x.png")).toBe(true);
    });

    it("rejects local, empty and missing urls", () => {
        expect(isNetworkImageUrl("blob:https://app/1")).toBe(false);
        expect(isNetworkImageUrl("data:image/png;base64,AAAA")).toBe(false);
        expect(isNetworkImageUrl("")).toBe(false);
        expect(isNetworkImageUrl(null)).toBe(false);
        expect(isNetworkImageUrl(undefined)).toBe(false);
    });
});

describe("nextImageCancel", () => {
    it("cancels a loading network image that leaves the margin", () => {
        const r = nextImageCancel(LIVE, {
            near: false,
            wanted: NET,
            loading: true,
            hasSrc: true,
        });
        expect(r.step).toEqual({ type: "cancel" });
        expect(r.state).toEqual(CANCELLED);
    });

    it("keeps a far image that has already loaded", () => {
        const r = nextImageCancel(LIVE, {
            near: false,
            wanted: NET,
            loading: false,
            hasSrc: true,
        });
        expect(r.step).toEqual({ type: "none" });
        expect(r.state).toEqual(LIVE);
    });

    it("never cancels a blob or data url", () => {
        for (const wanted of [
            "blob:https://app/1",
            "data:image/gif;base64,R0lG",
        ]) {
            const r = nextImageCancel(LIVE, {
                near: false,
                wanted,
                loading: true,
                hasSrc: true,
            });
            expect(r.step).toEqual({ type: "none" });
            expect(r.state).toEqual(LIVE);
        }
    });

    it("leaves a near image alone", () => {
        const r = nextImageCancel(LIVE, {
            near: true,
            wanted: NET,
            loading: true,
            hasSrc: true,
        });
        expect(r.step).toEqual({ type: "none" });
        expect(r.state).toEqual(LIVE);
    });

    it("restores the wanted src when it comes back near", () => {
        const r = nextImageCancel(CANCELLED, {
            near: true,
            wanted: NET,
            loading: true,
            hasSrc: false,
        });
        expect(r.step).toEqual({ type: "restore" });
        expect(r.state).toEqual(LIVE);
    });

    it("stays cancelled while far, with no src attribute", () => {
        const r = nextImageCancel(CANCELLED, {
            near: false,
            wanted: NET,
            loading: true,
            hasSrc: false,
        });
        expect(r.step).toEqual({ type: "none" });
        expect(r.state).toEqual(CANCELLED);
    });

    it("cancels again when the owner wrote a new src while far", () => {
        const next = "https://matrix.example/_matrix/media/v3/thumbnail/y";
        const r = nextImageCancel(CANCELLED, {
            near: false,
            wanted: next,
            loading: true,
            hasSrc: true,
        });
        expect(r.step).toEqual({ type: "cancel" });
        expect(r.state).toEqual(CANCELLED);
    });

    it("restores a local src straight away even while far", () => {
        const r = nextImageCancel(CANCELLED, {
            near: false,
            wanted: "blob:https://app/healed",
            loading: false,
            hasSrc: false,
        });
        expect(r.step).toEqual({ type: "restore" });
        expect(r.state).toEqual(LIVE);
    });

    it("does nothing when cancelled with no wanted src", () => {
        const r = nextImageCancel(CANCELLED, {
            near: true,
            wanted: null,
            loading: false,
            hasSrc: false,
        });
        expect(r.step).toEqual({ type: "none" });
        expect(r.state).toEqual(LIVE);
    });

    it("walks out and back in without losing the src", () => {
        let state: ImageCancelState = LIVE;
        const steps: string[] = [];
        const trace = [true, false, false, true];
        for (const near of trace) {
            const r = nextImageCancel(state, {
                near,
                wanted: NET,
                loading: true,
                hasSrc: !state.cancelled,
            });
            state = r.state;
            steps.push(r.step.type);
        }
        expect(steps).toEqual(["none", "cancel", "none", "restore"]);
    });
});

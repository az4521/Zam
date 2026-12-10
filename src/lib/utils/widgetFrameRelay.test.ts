import { describe, expect, it, vi } from "vitest";
import {
    RELAY_FRAME_ATTR,
    RELAY_MESSAGE_TYPE,
    framePoster,
    isRelayMessage,
} from "./widgetFrameRelay";

function frameInOtherWindow(): {
    host: Window;
    frame: HTMLIFrameElement;
} {
    const outer = document.createElement("iframe");
    document.body.append(outer);
    const host = outer.contentWindow!;
    const frame = host.document.createElement("iframe");
    host.document.body.append(frame);
    return { host, frame };
}

describe("framePoster", () => {
    it("is null for a frame in the app window", () => {
        const frame = document.createElement("iframe");
        document.body.append(frame);
        expect(framePoster(frame)).toBeNull();
    });

    it("posts through the frame's window, naming the frame", () => {
        const { host, frame } = frameInOtherWindow();
        const spy = vi.spyOn(host, "postMessage").mockImplementation(() => {});
        const post = framePoster(frame)!;
        expect(post).not.toBeNull();
        post({ api: "toWidget", action: "capabilities" }, "*");
        const name = frame.getAttribute(RELAY_FRAME_ATTR);
        expect(name).toBeTruthy();
        expect(spy).toHaveBeenCalledWith(
            {
                type: RELAY_MESSAGE_TYPE,
                frame: name,
                message: { api: "toWidget", action: "capabilities" },
                targetOrigin: "*",
            },
            expect.any(String),
        );
    });

    it("keeps a frame's name across posters", () => {
        const { frame } = frameInOtherWindow();
        framePoster(frame);
        const first = frame.getAttribute(RELAY_FRAME_ATTR);
        framePoster(frame);
        expect(frame.getAttribute(RELAY_FRAME_ATTR)).toBe(first);
    });
});

describe("isRelayMessage", () => {
    it("matches only relay requests", () => {
        expect(isRelayMessage({ type: RELAY_MESSAGE_TYPE })).toBe(true);
        expect(isRelayMessage({ api: "fromWidget" })).toBe(false);
        expect(isRelayMessage(null)).toBe(false);
    });
});

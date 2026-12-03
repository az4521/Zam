import { afterEach, describe, expect, it, vi } from "vitest";
import type { RoomWidget } from "$lib/utils/widgets";
import { attachBundleFrame } from "./widgetBundleFrame";

vi.mock("$lib/matrix/widgetHost", () => ({
    loadWidgetBundleHtml: vi.fn(async () => "<p>widget</p>"),
}));

vi.mock("$lib/stores/widgetBundleStorage", async (importOriginal) => {
    const real =
        await importOriginal<
            typeof import("$lib/stores/widgetBundleStorage")
        >();
    return {
        ...real,
        readBundleStorage: vi.fn(() => ({ saved: "1" })),
        applyBundleStorageOp: vi.fn(() => true),
    };
});

import { loadWidgetBundleHtml } from "$lib/matrix/widgetHost";
import {
    applyBundleStorageOp,
    readBundleStorage,
} from "$lib/stores/widgetBundleStorage";

const widget = {
    id: "w1",
    bundle: { file: { url: "mxc://x/y" } },
} as unknown as RoomWidget;

function fakeFrame() {
    const iframe = new EventTarget() as EventTarget & {
        contentWindow: { postMessage: ReturnType<typeof vi.fn> };
    };
    iframe.contentWindow = { postMessage: vi.fn() };
    return {
        iframe: iframe as unknown as HTMLIFrameElement,
        frameWindow: iframe.contentWindow,
    };
}

type Opts = Parameters<typeof attachBundleFrame>[0];

/** Attaches, and returns the window "message" handler it registered. */
function attach(opts: Opts): {
    dispose: () => void;
    handler: (ev: MessageEvent) => void;
} {
    const spy = vi.spyOn(window, "addEventListener");
    const dispose = attachBundleFrame(opts);
    const call = spy.mock.calls.find((c) => c[0] === "message");
    spy.mockRestore();
    return { dispose, handler: call?.[1] as (ev: MessageEvent) => void };
}

async function flush() {
    await new Promise((r) => setTimeout(r, 0));
}

afterEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
});

describe("attachBundleFrame handshake", () => {
    function setup() {
        const { iframe, frameWindow } = fakeFrame();
        const { handler, dispose } = attach({
            iframe,
            widget,
            roomId: "!r:x",
            userId: "@me:x",
            onError: vi.fn(),
        });
        // Registered after attachBundleFrame: it must never see the runner's
        // own load, only the widget document's load.
        const widgetApi = vi.fn();
        iframe.addEventListener("load", widgetApi);
        const ready = {
            source: frameWindow,
            data: { type: "zam-widget-runner-ready" },
        } as unknown as MessageEvent;
        return { iframe, frameWindow, handler, dispose, widgetApi, ready };
    }

    it("posts once after ready, when the runner load comes first", async () => {
        const { iframe, frameWindow, handler, dispose, widgetApi, ready } =
            setup();

        iframe.dispatchEvent(new Event("load"));
        expect(widgetApi).not.toHaveBeenCalled();
        handler(ready);
        await flush();
        expect(frameWindow.postMessage).toHaveBeenCalledTimes(1);
        expect(frameWindow.postMessage).toHaveBeenCalledWith(
            {
                type: "zam-widget-runner-load",
                html: "<p>widget</p>",
                storage: { saved: "1" },
            },
            "*",
        );
        expect(readBundleStorage).toHaveBeenCalledWith("@me:x", "!r:x", "w1");

        // The widget document's load passes through.
        iframe.dispatchEvent(new Event("load"));
        expect(widgetApi).toHaveBeenCalledTimes(1);
        dispose();
    });

    it("posts once after the runner load, when ready comes first", async () => {
        const { iframe, frameWindow, handler, dispose, widgetApi, ready } =
            setup();

        handler(ready);
        await flush();
        // Ready alone is not enough: the runner's load has not been seen yet.
        expect(frameWindow.postMessage).not.toHaveBeenCalled();

        iframe.dispatchEvent(new Event("load"));
        expect(widgetApi).not.toHaveBeenCalled();
        expect(frameWindow.postMessage).toHaveBeenCalledTimes(1);

        iframe.dispatchEvent(new Event("load"));
        expect(widgetApi).toHaveBeenCalledTimes(1);
        dispose();
    });

    it("loads the HTML once and posts again for each reload", async () => {
        vi.mocked(loadWidgetBundleHtml).mockClear();
        const { iframe, frameWindow, handler, dispose, widgetApi, ready } =
            setup();

        handler(ready);
        iframe.dispatchEvent(new Event("load"));
        await flush();
        iframe.dispatchEvent(new Event("load"));
        expect(frameWindow.postMessage).toHaveBeenCalledTimes(1);

        // A widget reload: the runner loads again and announces itself again.
        iframe.dispatchEvent(new Event("load"));
        expect(widgetApi).toHaveBeenCalledTimes(1);
        handler(ready);
        await flush();
        expect(frameWindow.postMessage).toHaveBeenCalledTimes(2);
        expect(loadWidgetBundleHtml).toHaveBeenCalledTimes(1);

        dispose();
    });

    it("forwards storage ops from the frame and ignores other sources", () => {
        const { iframe, frameWindow } = fakeFrame();
        const { handler, dispose } = attach({
            iframe,
            widget,
            roomId: "!r:x",
            userId: "@me:x",
            onError: vi.fn(),
        });

        handler({
            source: frameWindow,
            data: {
                type: "zam-widget-storage",
                op: "set",
                key: "a",
                value: "b",
            },
        } as unknown as MessageEvent);
        expect(applyBundleStorageOp).toHaveBeenCalledWith(
            "@me:x",
            "!r:x",
            "w1",
            { op: "set", key: "a", value: "b" },
        );

        handler({
            source: {},
            data: { type: "zam-widget-storage", op: "clear" },
        } as unknown as MessageEvent);
        expect(applyBundleStorageOp).toHaveBeenCalledTimes(1);

        dispose();
    });

    it("reports a load failure once and posts nothing", async () => {
        const { iframe, frameWindow } = fakeFrame();
        const onError = vi.fn();
        vi.mocked(loadWidgetBundleHtml).mockRejectedValueOnce(new Error("bad"));
        const { handler, dispose } = attach({
            iframe,
            widget,
            roomId: "!r:x",
            userId: null,
            onError,
        });
        const ready = {
            source: frameWindow,
            data: { type: "zam-widget-runner-ready" },
        } as unknown as MessageEvent;
        handler(ready);
        handler(ready);
        iframe.dispatchEvent(new Event("load"));
        await flush();
        expect(onError).toHaveBeenCalledTimes(1);
        expect(frameWindow.postMessage).not.toHaveBeenCalled();
        dispose();
    });

    it("removes its listeners on dispose", () => {
        const { iframe, frameWindow } = fakeFrame();
        const removeSpy = vi.spyOn(window, "removeEventListener");
        const { handler, dispose } = attach({
            iframe,
            widget,
            roomId: "!r:x",
            userId: null,
            onError: vi.fn(),
        });
        dispose();
        expect(removeSpy).toHaveBeenCalledWith("message", handler);

        // The load listener is gone too: a later load reaches a new listener.
        const later = vi.fn();
        iframe.addEventListener("load", later);
        iframe.dispatchEvent(new Event("load"));
        expect(later).toHaveBeenCalledTimes(1);
        expect(frameWindow.postMessage).not.toHaveBeenCalled();
    });
});

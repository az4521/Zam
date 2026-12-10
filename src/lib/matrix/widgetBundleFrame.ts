/**
 * Bridge between a bundle widget's iframe and the app. The iframe loads
 * `widget-runner.html` (see static/widget-runner.html), an opaque-origin page
 * that announces itself with `zam-widget-runner-ready`. This module answers
 * each announcement with the decrypted widget HTML and the stored localStorage
 * map, and writes back the storage operations the widget posts. Nothing here
 * touches the SDK beyond the bundle loader in widgetHost.
 */
import { loadWidgetBundleHtml } from "$lib/matrix/widgetHost";
import {
    applyBundleStorageOp,
    parseBundleStorageOp,
    readBundleStorage,
} from "$lib/stores/widgetBundleStorage";
import type { RoomWidget } from "$lib/utils/widgets";
import { framePoster } from "$lib/utils/widgetFrameRelay";

/** Runner handshake: the runner asks for its document. */
const RUNNER_READY = "zam-widget-runner-ready";
/** Runner handshake: the app sends the document to render. */
const RUNNER_LOAD = "zam-widget-runner-load";

export interface BundleFrameOptions {
    iframe: HTMLIFrameElement;
    widget: RoomWidget;
    roomId: string;
    userId: string | null;
    onError: (err: unknown) => void;
}

function isAbortError(err: unknown): boolean {
    return (
        typeof err === "object" &&
        err !== null &&
        (err as { name?: unknown }).name === "AbortError"
    );
}

function messageType(data: unknown): unknown {
    return typeof data === "object" && data !== null
        ? (data as { type?: unknown }).type
        : undefined;
}

/**
 * Starts serving a bundle widget's runner frame. Call it before the iframe's
 * src is set, so the runner's first announcement is heard. Returns a disposer
 * that stops listening and cancels a pending download.
 *
 * The runner's ready message and the iframe's runner load event can arrive in
 * either order. The document is posted only once both have happened and the
 * HTML is loaded, so each runner load (first open or a widget reload) gets
 * exactly one post.
 */
export function attachBundleFrame(opts: BundleFrameOptions): () => void {
    const { iframe, widget, roomId, userId } = opts;
    const controller = new AbortController();
    let disposed = false;
    let failed = false;
    let html: string | null = null;
    let htmlRequested = false;
    // Set when the runner's own load has been swallowed, and cleared by the post.
    let runnerLoaded = false;
    // The runner window waiting for its document, set by its ready message.
    let readySource: Window | null = null;
    // True between posting the document and the widget document's load.
    let expectWidgetLoad = false;

    const reportError = (err: unknown) => {
        if (failed || isAbortError(err)) return;
        failed = true;
        opts.onError(err);
    };

    // The download and decryption run once; every runner load reuses the HTML.
    const startHtmlLoad = () => {
        if (htmlRequested) return;
        htmlRequested = true;
        const bundle = widget.bundle;
        if (!bundle) {
            reportError(new Error("widget has no bundle"));
            return;
        }
        loadWidgetBundleHtml(bundle, controller.signal).then((text) => {
            if (disposed) return;
            html = text;
            maybePost();
        }, reportError);
    };

    const maybePost = () => {
        if (disposed || !runnerLoaded || !readySource || html === null) return;
        const target = readySource;
        runnerLoaded = false;
        readySource = null;
        expectWidgetLoad = true;
        const msg = {
            type: RUNNER_LOAD,
            html,
            storage: readBundleStorage(userId, roomId, widget.id),
        };
        // In a widget window the runner's parent is that window, so post
        // through its relay (Document PiP windows have no opener for the
        // runner to recognise us by).
        const relay = framePoster(iframe);
        if (relay) relay(msg, "*");
        else target.postMessage(msg, "*");
    };

    // The iframe fires two load events for a bundle: one when the runner page
    // loads, and one after the runner has written the widget document. The
    // widget API (waitForIframeLoad) starts its capability handshake on every
    // load, so the runner's own load would send a request nobody answers. This
    // listener is registered in the capture phase on the iframe, before the
    // widget API's listener, and stops the runner's load from reaching it.
    const onLoad = (ev: Event) => {
        if (!expectWidgetLoad) {
            ev.stopImmediatePropagation();
            runnerLoaded = true;
            maybePost();
            return;
        }
        // The widget document's load: it passes through to the widget API.
        expectWidgetLoad = false;
    };
    iframe.addEventListener("load", onLoad, { capture: true });

    const onMessage = (ev: MessageEvent) => {
        const frameWindow = iframe.contentWindow;
        if (!frameWindow || ev.source !== frameWindow) return;

        if (messageType(ev.data) === RUNNER_READY) {
            readySource = ev.source as Window;
            startHtmlLoad();
            maybePost();
            return;
        }

        const op = parseBundleStorageOp(ev.data);
        if (op) applyBundleStorageOp(userId, roomId, widget.id, op);
    };

    window.addEventListener("message", onMessage);
    return () => {
        disposed = true;
        window.removeEventListener("message", onMessage);
        iframe.removeEventListener("load", onLoad, { capture: true });
        controller.abort();
    };
}

/**
 * Posting into a widget frame that lives in another window of the app (a
 * widget pop-out or picture-in-picture window). A message the app window posts
 * straight into such a frame has the app window as its source, but the frame's
 * parent is the widget window, and widgets commonly drop any message whose
 * source is not window.parent. So the app hands each message to a relay script
 * running in the widget window (static/widget-window-relay.js), which posts it
 * on as the frame's parent.
 */

/** Served from static/. Root-absolute, like the bundle runner. */
export const RELAY_SCRIPT_PATH = "/widget-window-relay.js";
/** Message type the relay script acts on. */
export const RELAY_MESSAGE_TYPE = "zam-widget-relay";
/** The attribute naming a frame to the relay script. */
export const RELAY_FRAME_ATTR = "data-zam-relay";

export type FramePost = (message: unknown, targetOrigin: string) => void;

let relaySeq = 0;

/**
 * How to post into `iframe` so the message comes from its parent. Null when
 * the frame is in the app window itself, where a plain postMessage already
 * does that.
 */
export function framePoster(
    iframe: HTMLIFrameElement,
    appWindow: Window = window,
): FramePost | null {
    const host = iframe.ownerDocument?.defaultView;
    if (!host || host === appWindow) return null;
    let frame = iframe.getAttribute(RELAY_FRAME_ATTR);
    if (!frame) {
        relaySeq += 1;
        frame = `f${relaySeq}`;
        iframe.setAttribute(RELAY_FRAME_ATTR, frame);
    }
    const name = frame;
    const origin = appWindow.location.origin;
    return (message, targetOrigin) => {
        host.postMessage(
            { type: RELAY_MESSAGE_TYPE, frame: name, message, targetOrigin },
            origin === "null" ? "*" : origin,
        );
    };
}

/**
 * Copy a message's data into the realm of `realm` (the main window). A message
 * from a popped-out widget was deserialized in the widget window's JS realm, so
 * a File, Blob or ArrayBuffer in it fails instanceof checks made in the main
 * window. structuredClone from the main window rebuilds it there. Falls back to
 * the original when cloning is unavailable or throws (e.g. a function inside).
 */
export function cloneIntoRealm(
    data: unknown,
    realm: typeof globalThis = globalThis,
): unknown {
    try {
        return realm.structuredClone(data);
    } catch {
        return data;
    }
}

/** Whether a message is a relay request (the widget window's forwarder skips these). */
export function isRelayMessage(data: unknown): boolean {
    return (
        typeof data === "object" &&
        data !== null &&
        (data as { type?: unknown }).type === RELAY_MESSAGE_TYPE
    );
}

/**
 * Load the relay script into a widget window. Resolves once it has run, or
 * failed to load (the widget then still loads, as before the relay existed).
 */
export function installFrameRelay(doc: Document): Promise<void> {
    return new Promise((resolve) => {
        const script = doc.createElement("script");
        script.src = new URL(RELAY_SCRIPT_PATH, location.href).href;
        script.onload = () => resolve();
        script.onerror = () => {
            console.warn("[zam] widget window relay did not load");
            resolve();
        };
        doc.head.append(script);
    });
}

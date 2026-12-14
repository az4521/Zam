import { mount, unmount } from "svelte";
import type { Room } from "matrix-js-sdk";
import { t } from "$lib/i18n";
import { showErrorToast } from "$lib/stores/toasts.svelte";
import { adoptAppStyles } from "$lib/stores/callPip.svelte";
import {
    callPopoutSupported,
    documentPipApi,
    isDesktopApp,
    mirrorAttributes,
} from "$lib/stores/callPopout.svelte";
import { onSessionTeardown } from "$lib/utils/sessionCleanup";
import { interfaceState, openSidebar } from "$lib/stores/interface.svelte";
import { navigateToRoom, roomsState } from "$lib/stores/rooms.svelte";
import { setActiveWidget } from "$lib/stores/widgets.svelte";
import { widgetSurfaceSupported } from "$lib/stores/widgetSurfaces.svelte";
import type { RoomWidget } from "$lib/utils/widgets";
import {
    cloneIntoRealm,
    installFrameRelay,
    isRelayMessage,
} from "$lib/utils/widgetFrameRelay";
import {
    WIDGET_WINDOW_SIZE,
    widgetWindowFrameName,
    widgetWindowKey,
    type WidgetWindowKind,
} from "$lib/utils/widgetWindowKeys";

// A room widget shown in a window of its own: a pop-out, or a small
// always-on-top picture-in-picture window. The widget's frame is mounted into
// that window's document, so the panel does not show it while it is out. The
// desktop app opens these windows (electron/main.cjs matches the frame names);
// the browser opens a plain popup, and Document Picture-in-Picture for PiP.
//
// The widget API (matrix-widget-api) listens on the main window, but the frame
// posts to its parent, the widget window. A forwarder on that window re-posts
// each message to the main window with its source kept, so the API and the
// bundle runner handshake (which compare ev.source) work unchanged.
//
// In the desktop app the widget is not loaded again in the window: its
// surface (widgetSurfaces.svelte.ts), a view holding the running widget,
// moves from the panel into the window and back, so it keeps its state. The
// window then only draws the header and the slot the view sits over.

export type { WidgetWindowKind };

class WidgetWindowsState {
    /** Widgets currently in a window, by widgetWindowKey. */
    kinds = $state<Record<string, WidgetWindowKind>>({});
}

export const widgetWindowsState = new WidgetWindowsState();

interface WidgetWindowHost {
    win: Window;
    /** Svelte's handle on the mounted view. */
    app: Record<string, unknown> | null;
    /** Listeners, timers and other teardown this window owns. */
    cleanup: Array<() => void>;
}
const hosts = new Map<string, WidgetWindowHost>();
let frameSeq = 0;

/** Extra rules for a widget window's document, after the app's own style sheets. */
const WINDOW_CSS = `html,body{margin:0;height:100%;overflow:hidden}`;

/** Whether a widget can pop out. Same platforms as the call pop-out. */
export function widgetPopoutSupported(): boolean {
    return callPopoutSupported();
}

/** Whether a widget can float in picture-in-picture: the desktop app's
 *  window, or Document Picture-in-Picture in Chromium. Fixed for the session. */
export function widgetPipSupported(): boolean {
    if (typeof window === "undefined") return false;
    return isDesktopApp() || !!documentPipApi();
}

/** Which window a widget is in, or null while it sits in the panel. */
export function widgetWindowKind(
    roomId: string,
    widgetId: string,
): WidgetWindowKind | null {
    return widgetWindowsState.kinds[widgetWindowKey(roomId, widgetId)] ?? null;
}

/** The window for a kind: the desktop app's named popup, or Document PiP.
 *  Requested in the click, before any await. Null when there is none. */
function requestWindow(
    kind: WidgetWindowKind,
    name: string,
): Window | Promise<Window> | null {
    const size = WIDGET_WINDOW_SIZE[kind];
    if (kind === "pip" && !isDesktopApp()) {
        const pip = documentPipApi();
        return pip ? pip.requestWindow({ ...size }) : null;
    }
    return window.open(
        "about:blank",
        name,
        `popup,width=${size.width},height=${size.height}`,
    );
}

/** Take over a widget window: style it, forward the frame's messages to the
 *  main window and mount the widget view into it. */
async function openHost(
    key: string,
    win: Window,
    room: Room,
    widget: RoomWidget,
    kind: WidgetWindowKind,
    name: string,
): Promise<void> {
    const doc = win.document;
    doc.title = widget.name;
    adoptAppStyles(doc, WINDOW_CSS);

    const h: WidgetWindowHost = { win, app: null, cleanup: [] };
    hosts.set(key, h);
    widgetWindowsState.kinds[key] = kind;

    // Theme, font and language follow the main document.
    h.cleanup.push(
        mirrorAttributes(document.documentElement, doc.documentElement),
    );
    h.cleanup.push(mirrorAttributes(document.body, doc.body));

    // In the desktop app the widget's surface moves into this window. The
    // surface document carries its own forwarder and relay, so this window
    // needs neither.
    const surfaceHost = widgetSurfaceSupported() ? name : null;

    if (surfaceHost === null) {
        // The frame posts to this window. The widget API and the bundle
        // runner listen on the main window, so re-post there with the source
        // kept. Relay requests from the main window are for the relay
        // script, not back.
        const forward = (ev: MessageEvent) => {
            if (ev.source === window && isRelayMessage(ev.data)) return;
            // Re-created in the main window's realm: a File or Blob from the
            // popup fails instanceof checks made here (widgetUpload.ts)
            // otherwise.
            window.dispatchEvent(
                new MessageEvent("message", {
                    data: cloneIntoRealm(ev.data, window),
                    origin: ev.origin,
                    source: ev.source,
                    ports: [...ev.ports],
                }),
            );
        };
        win.addEventListener("message", forward);
        h.cleanup.push(() => win.removeEventListener("message", forward));
    }

    // Closed by the user or by the app. A closed window is noticed on pagehide
    // and, for windows that skip it, by the poll.
    const gone = () => {
        if (hosts.get(key) === h) closeWidgetWindow(key);
    };
    win.addEventListener("pagehide", gone);
    h.cleanup.push(() => win.removeEventListener("pagehide", gone));
    const poll = setInterval(() => {
        if (win.closed) gone();
    }, 1000);
    h.cleanup.push(() => clearInterval(poll));

    // Messages to the widget go through this window (widgetFrameRelay.ts), so
    // the relay must be running before the frame exists.
    if (surfaceHost === null) {
        await installFrameRelay(doc);
        if (hosts.get(key) !== h) return;
    }

    // Loaded on first use, so the store does not pull in the widget UI.
    const { default: WidgetWindowView } =
        await import("$lib/components/layout/WidgetWindowView.svelte");
    if (hosts.get(key) !== h) return;
    h.app = mount(WidgetWindowView, {
        target: doc.body,
        props: {
            room,
            widget,
            onReturn: () => returnToPanel(key, room.roomId, widget.id),
            surfaceHost,
        },
    });
}

/** Open a room widget in its own window. Must run in a click: the window is
 *  requested before the first await. A widget already in a window of the same
 *  kind is brought forward; in the other kind it moves to the new one. */
export function openWidgetWindow(
    room: Room,
    widget: RoomWidget,
    kind: WidgetWindowKind,
): void {
    const key = widgetWindowKey(room.roomId, widget.id);
    const current = hosts.get(key);
    if (current && widgetWindowsState.kinds[key] === kind) {
        current.win.focus();
        return;
    }
    closeWidgetWindow(key);
    if (kind === "pip" ? !widgetPipSupported() : !widgetPopoutSupported())
        return;

    let requested: Window | Promise<Window> | null = null;
    const name = widgetWindowFrameName(kind, ++frameSeq);
    try {
        requested = requestWindow(kind, name);
    } catch {
        requested = null;
    }
    if (!requested) {
        showErrorToast(t("widgets.windowBlocked"));
        return;
    }
    void (async () => {
        let win: Window | null = null;
        try {
            win = requested instanceof Promise ? await requested : requested;
        } catch {
            win = null;
        }
        if (!win) {
            showErrorToast(t("widgets.windowBlocked"));
            return;
        }
        // Another open of the same widget may have finished while this one
        // was waiting on the browser.
        if (hosts.has(key)) {
            win.close();
            return;
        }
        await openHost(key, win, room, widget, kind, name);
    })();
}

/** Close a widget's window (the widget returns to the panel) and unmount it. */
export function closeWidgetWindow(key: string): void {
    const h = hosts.get(key);
    delete widgetWindowsState.kinds[key];
    if (!h) return;
    hosts.delete(key);
    for (const stop of h.cleanup) stop();
    if (h.app) void unmount(h.app);
    if (!h.win.closed) h.win.close();
}

/** "Return to panel" in a widget window: close it and show the widget in its
 *  room's panel, wherever the user has browsed to meanwhile. */
function returnToPanel(key: string, roomId: string, widgetId: string): void {
    closeWidgetWindow(key);
    // Selected first: the panel of the room being left clears the selection
    // only while it still names that room.
    setActiveWidget(roomId, widgetId);
    if (roomsState.activeRoomId !== roomId) navigateToRoom(roomId);
    if (interfaceState.sidebar !== "widgets") openSidebar("widgets", () => {});
    window.focus();
}

/** Close a room widget's window, if it has one. */
export function closeWidgetWindowFor(roomId: string, widgetId: string): void {
    closeWidgetWindow(widgetWindowKey(roomId, widgetId));
}

/** Bring a room widget's window forward. */
export function focusWidgetWindowFor(roomId: string, widgetId: string): void {
    hosts.get(widgetWindowKey(roomId, widgetId))?.win.focus();
}

function closeAllWidgetWindows(): void {
    for (const key of [...hosts.keys()]) closeWidgetWindow(key);
}

// Sign-out and account switch take the widget windows with them.
onSessionTeardown(closeAllWidgetWindows);

// Closing the page closes the widget windows with it.
if (typeof window !== "undefined")
    window.addEventListener("pagehide", closeAllWidgetWindows);

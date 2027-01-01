import { mount, unmount } from "svelte";
import type { Room } from "matrix-js-sdk";
import { adoptAppStyles } from "$lib/stores/callPip.svelte";
import { mirrorAttributes } from "$lib/stores/callPopout.svelte";
import { interfaceState } from "$lib/stores/interface.svelte";
import { onSessionTeardown } from "$lib/utils/sessionCleanup";
import type { RoomWidget } from "$lib/utils/widgets";
import {
    cloneIntoRealm,
    installFrameRelay,
    isRelayMessage,
} from "$lib/utils/widgetFrameRelay";
import { widgetWindowKey } from "$lib/utils/widgetWindowKeys";
import {
    SURFACE_RELEASE_GRACE_MS,
    widgetSurfaceFrameName,
    type SurfaceRect,
} from "$lib/utils/widgetSurfaceKeys";

// A room widget's surface in the desktop app: a blank child window that
// electron/widgetSurfaces.cjs creates as a view, not a window. The widget's
// whole frame (consent cards, the iframe, its dialogs) is mounted into that
// window's document, and the view is laid over a slot (WidgetSurfaceSlot) in
// the panel or in a widget pop-out / PiP window. Moving the view between
// windows keeps the document, so the widget keeps its state when it pops out
// or comes back; an iframe moved into another document would reload.
//
// A surface lives while some slot claims it, plus a short grace so a widget
// that leaves the panel for its window (or back) is still there for the next
// slot. The newest claim places it; the others wait their turn.
//
// The widget API still runs in the main window, as with a pop-out window: the
// surface document forwards the frame's messages to the main window, and the
// relay script posts the app's messages into the frame as its parent.

/** Extra rules for the surface document, after the app's own style sheets. */
const SURFACE_CSS = `html,body{margin:0;height:100%;overflow:hidden}`;

export interface WidgetSurfaceClaim {
    /** Show the surface over `rect` (CSS px of that window's page) in the main
     *  window (hostName null) or in the widget window of that frame name, or
     *  hide it (null rect). `parked`: something of the page covers the
     *  slot, so the view moves out of sight but keeps running (it would stop
     *  drawing if taken away). Ignored unless this is the newest claim. */
    place(
        hostName: string | null,
        rect: SurfaceRect | null,
        parked?: boolean,
    ): void;
    /** A still of the surface while it is shown or parked, or null. */
    capture(): Promise<string | null>;
    /** The widget's room or state was re-delivered, or the slot went in or out
     *  of full screen (exitFullscreen leaves it, null when not in it). */
    update(
        room: Room,
        widget: RoomWidget,
        exitFullscreen: (() => void) | null,
    ): void;
    release(): void;
}

interface ClaimEntry {
    /** Asked to place the surface again: it became the newest claim. */
    onActive: () => void;
}

/** The surface's WidgetFrame props. Raw: the room and widget objects are
 *  passed on as they are, only replacing them notifies. */
class SurfaceProps {
    room = $state.raw<Room>() as Room;
    widget = $state.raw<RoomWidget>() as RoomWidget;
    exitFullscreen = $state.raw<(() => void) | null>(null);
    constructor(room: Room, widget: RoomWidget) {
        this.room = room;
        this.widget = widget;
    }
}

interface Surface {
    name: string;
    win: Window;
    props: SurfaceProps;
    app: Record<string, unknown> | null;
    cleanup: Array<() => void>;
    claims: ClaimEntry[];
    destroyTimer: ReturnType<typeof setTimeout> | null;
    closed: boolean;
}

const surfaces = new Map<string, Surface>();
let surfaceSeq = 0;

function bridge() {
    return typeof window !== "undefined"
        ? window.desktop?.widgetSurface
        : undefined;
}

/** Whether widgets are shown in movable surfaces: the desktop app only. */
export function widgetSurfaceSupported(): boolean {
    return !!bridge();
}

/** Escape while the widget's own iframe has the keyboard never gets here;
 *  electron/widgetSurfaces.cjs catches it to leave full screen.
 *
 *  The app's Escape walk (AppShell) and full screen live in the main window.
 *  Escape pressed in a surface reaches them only for what concerns the
 *  surface: its own widget dialogs, and the panel's full screen. */
function forwardEscape(ev: KeyboardEvent): void {
    if (ev.key !== "Escape" || ev.defaultPrevented) return;
    if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => {});
        return;
    }
    const modal = interfaceState.modal;
    if (modal !== "widget-capabilities" && modal !== "widget-modal") return;
    window.dispatchEvent(
        new KeyboardEvent("keydown", {
            key: "Escape",
            code: "Escape",
            bubbles: true,
            cancelable: true,
        }),
    );
}

function createSurface(room: Room, widget: RoomWidget): Surface | null {
    const name = widgetSurfaceFrameName(++surfaceSeq);
    let win: Window | null = null;
    try {
        win = window.open("about:blank", name);
    } catch {
        win = null;
    }
    if (!win) return null;
    const s: Surface = {
        name,
        win,
        props: new SurfaceProps(room, widget),
        app: null,
        cleanup: [],
        claims: [],
        destroyTimer: null,
        closed: false,
    };
    const doc = win.document;
    doc.title = widget.name;
    adoptAppStyles(doc, SURFACE_CSS);
    // Theme, font and language follow the main document.
    s.cleanup.push(
        mirrorAttributes(document.documentElement, doc.documentElement),
    );
    s.cleanup.push(mirrorAttributes(document.body, doc.body));

    // The frame posts to the surface window; the widget API and the bundle
    // runner listen on the main window (see widgetWindows.svelte.ts).
    const surfaceWin = win;
    const forward = (ev: MessageEvent) => {
        if (ev.source === window && isRelayMessage(ev.data)) return;
        window.dispatchEvent(
            new MessageEvent("message", {
                data: cloneIntoRealm(ev.data, window),
                origin: ev.origin,
                source: ev.source,
                ports: [...ev.ports],
            }),
        );
    };
    surfaceWin.addEventListener("message", forward);
    s.cleanup.push(() => surfaceWin.removeEventListener("message", forward));
    surfaceWin.addEventListener("keydown", forwardEscape);
    s.cleanup.push(() =>
        surfaceWin.removeEventListener("keydown", forwardEscape),
    );

    void (async () => {
        // Messages to the widget go through the relay, so it runs first.
        await installFrameRelay(doc);
        if (s.closed) return;
        const { default: WidgetFrame } =
            await import("$lib/components/layout/WidgetFrame.svelte");
        if (s.closed) return;
        const root = doc.createElement("div");
        root.className =
            "h-full w-full min-h-0 flex flex-col bg-zam-backgroundSecondary text-zam-textPrimary";
        doc.body.append(root);
        // The frame's dialogs portal into this root (see pickPortalTarget):
        // Svelte delegates events to the mount target and the main document
        // only, so a dialog outside root would get no click handlers here.
        s.app = mount(WidgetFrame, { target: root, props: s.props });
    })();
    return s;
}

function destroySurface(key: string, s: Surface): void {
    if (surfaces.get(key) === s) surfaces.delete(key);
    s.closed = true;
    if (s.destroyTimer) clearTimeout(s.destroyTimer);
    s.destroyTimer = null;
    for (const stop of s.cleanup) stop();
    s.cleanup = [];
    if (s.app) void unmount(s.app);
    s.app = null;
    try {
        if (!s.win.closed) s.win.close();
    } catch {
        // Already gone.
    }
}

/** Claim a widget's surface for a slot, creating it if there is none. Null
 *  when the surface could not be opened. */
export function claimWidgetSurface(
    room: Room,
    widget: RoomWidget,
    onActive: () => void,
): WidgetSurfaceClaim | null {
    const api = bridge();
    if (!api) return null;
    const key = widgetWindowKey(room.roomId, widget.id);
    let s = surfaces.get(key);
    if (s && (s.closed || s.win.closed)) {
        destroySurface(key, s);
        s = undefined;
    }
    if (!s) {
        const created = createSurface(room, widget);
        if (!created) return null;
        s = created;
        surfaces.set(key, s);
    }
    const surface = s;
    if (surface.destroyTimer) {
        clearTimeout(surface.destroyTimer);
        surface.destroyTimer = null;
    }
    const entry: ClaimEntry = { onActive };
    surface.claims.push(entry);
    const isActive = () =>
        !surface.closed && surface.claims[surface.claims.length - 1] === entry;
    let released = false;
    return {
        place(hostName, rect, parked = false) {
            if (released || !isActive()) return;
            api.place(surface.name, hostName, rect, parked);
        },
        async capture() {
            if (released || !isActive()) return null;
            try {
                return await api.capture(surface.name);
            } catch {
                return null;
            }
        },
        update(r, w, exitFullscreen) {
            if (released || surface.closed) return;
            if (isActive()) surface.props.exitFullscreen = exitFullscreen;
            if (surface.props.room !== r) surface.props.room = r;
            if (surface.props.widget !== w) surface.props.widget = w;
        },
        release() {
            if (released) return;
            released = true;
            const wasActive = isActive();
            const i = surface.claims.indexOf(entry);
            if (i >= 0) surface.claims.splice(i, 1);
            if (surface.closed) return;
            if (wasActive) surface.props.exitFullscreen = null;
            const next = surface.claims[surface.claims.length - 1];
            if (next) {
                if (wasActive) next.onActive();
                return;
            }
            // Nobody shows it: take it away now, close it unless a slot
            // claims it again soon (the widget moving to or from its window).
            api.place(surface.name, null, null);
            surface.destroyTimer = setTimeout(() => {
                if (surface.claims.length === 0) destroySurface(key, surface);
            }, SURFACE_RELEASE_GRACE_MS);
        },
    };
}

function closeAllSurfaces(): void {
    for (const [key, s] of [...surfaces]) destroySurface(key, s);
}

// Sign-out and account switch take the surfaces with them.
onSessionTeardown(closeAllSurfaces);
if (typeof window !== "undefined")
    window.addEventListener("pagehide", closeAllSurfaces);

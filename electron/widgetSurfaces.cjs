// Room widget surfaces (src/lib/stores/widgetSurfaces.svelte.ts). In the
// desktop app a widget does not sit in an iframe of the app's own page: the
// page opens a blank child window named "zam-widget-surface-N", which is
// created here as a WebContentsView instead of a BrowserWindow, and fills it
// with the widget's frame. The page then places that view over a slot in the
// main window, or in a widget pop-out / picture-in-picture window. Moving the
// view between windows keeps its document, so a popped-out widget keeps its
// state; moving an iframe into another document would reload it.
//
// The view stays the page's child window: the page keeps scripting it through
// the window.open handle, exactly as it scripts a pop-out window. Main only
// decides which window shows it and where.

const { WebContentsView, ipcMain, Menu, clipboard } = require("electron");

const SURFACE_FRAME_RE = /^zam-widget-surface-\d+$/;

/**
 * @param {object} deps
 * @param {() => import("electron").BrowserWindow | null} deps.getMainWindow
 * @param {(name: string) => import("electron").BrowserWindow | null} deps.findWidgetWindow
 *        The widget pop-out / PiP window with this frame name, if open.
 * @param {(url: string) => void} deps.openExternal
 * @param {string} deps.backgroundColor
 */
function createWidgetSurfaces(deps) {
    /** @type {Map<string, { view: import("electron").WebContentsView, host: import("electron").BrowserWindow | null }>} */
    const surfaces = new Map();

    const detach = (entry) => {
        const host = entry.host;
        entry.host = null;
        if (host && !host.isDestroyed()) {
            try {
                host.contentView.removeChildView(entry.view);
            } catch {
                // Already gone with its window.
            }
        }
    };

    // Electron shows no context menu by default. Inside the app's page a
    // widget frame got the app's own; a surface gets the plain part of it:
    // spelling, links, text editing.
    function showContextMenu(wc, params, host) {
        const items = [];
        const section = (group) => {
            if (!group.length) return;
            if (items.length) items.push({ type: "separator" });
            items.push(...group);
        };
        if (params.misspelledWord) {
            section(
                params.dictionarySuggestions.slice(0, 5).map((word) => ({
                    label: word,
                    click: () => wc.replaceMisspelling(word),
                })),
            );
        }
        if (params.linkURL) {
            section([
                ...(/^https?:\/\//i.test(params.linkURL)
                    ? [
                          {
                              label: "Open link",
                              click: () => deps.openExternal(params.linkURL),
                          },
                      ]
                    : []),
                {
                    label: "Copy link",
                    click: () => clipboard.writeText(params.linkURL),
                },
            ]);
        }
        const f = params.editFlags;
        if (params.isEditable) {
            section([
                { label: "Undo", enabled: f.canUndo, click: () => wc.undo() },
                { label: "Redo", enabled: f.canRedo, click: () => wc.redo() },
            ]);
            section([
                { label: "Cut", enabled: f.canCut, click: () => wc.cut() },
                { label: "Copy", enabled: f.canCopy, click: () => wc.copy() },
                {
                    label: "Paste",
                    enabled: f.canPaste,
                    click: () => wc.paste(),
                },
                {
                    label: "Select all",
                    enabled: f.canSelectAll,
                    click: () => wc.selectAll(),
                },
            ]);
        } else if (params.selectionText) {
            section([{ label: "Copy", click: () => wc.copy() }]);
        }
        if (!items.length) return;
        const window = host && !host.isDestroyed() ? host : undefined;
        Menu.buildFromTemplate(items).popup(window ? { window } : {});
    }

    /** The window.open answer for a surface frame. */
    function openHandlerResponse(frameName) {
        return {
            action: "allow",
            // No preload: the page scripts this document itself, and nothing
            // in it may reach the app's IPC bridge.
            overrideBrowserWindowOptions: {
                show: false,
                webPreferences: {
                    contextIsolation: true,
                    nodeIntegration: false,
                    sandbox: true,
                },
            },
            createWindow: (options) => {
                const view = new WebContentsView({
                    webContents: options.webContents,
                });
                view.setBackgroundColor(deps.backgroundColor);
                const entry = { view, host: null };
                surfaces.set(frameName, entry);
                const wc = view.webContents;
                // The surface document never navigates. A link a widget opens
                // goes to the system browser (http and https only).
                wc.on("will-navigate", (e) => e.preventDefault());
                wc.setWindowOpenHandler(({ url }) => {
                    if (/^https?:\/\//i.test(url)) deps.openExternal(url);
                    return { action: "deny" };
                });
                // Full screen belongs to the page the surface lies over, but the
                // keyboard is the widget's, and its iframe keeps Escape from
                // both that page and the surface's document.
                wc.on("before-input-event", (_e, input) => {
                    if (input.type !== "keyDown" || input.key !== "Escape")
                        return;
                    const host = entry.host;
                    if (!host || host.isDestroyed()) return;
                    host.webContents
                        .executeJavaScript(
                            "if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});",
                        )
                        .catch(() => {});
                });
                wc.on("context-menu", (_e, params) =>
                    showContextMenu(wc, params, entry.host),
                );
                // window.close() from the page, or its opener going away.
                wc.once("destroyed", () => {
                    if (surfaces.get(frameName) === entry) {
                        surfaces.delete(frameName);
                    }
                    detach(entry);
                });
                return wc;
            },
        };
    }

    /** Before a widget window closes: take any surface off it, so the view
     *  outlives the window and can go back to the panel. */
    function detachFrom(win) {
        for (const entry of surfaces.values()) {
            if (entry.host === win) detach(entry);
        }
    }

    const finite = (n) => Number.isFinite(n);

    // place(name, hostName, rect, parked): show the surface in the main
    // window (hostName null) or in the widget window with that frame name, at
    // rect (CSS pixels of that window's page). A null rect takes it away.
    //
    // parked: something of the page covers the slot, and the page shows a
    // still there. The view keeps its size but moves so only its top-left
    // pixel stays inside the window, in the bottom-right corner. A view taken
    // out of the window, hidden, or moved wholly outside it gets no frames
    // (measured on Electron 44: 0 fps removed, 1-5 fps hidden or outside), so
    // a game would stop drawing while its audio and timers ran on. One pixel
    // in the window keeps it drawing at the display's rate, and keeps
    // capturePage current for the page's still.
    ipcMain.on("widget-surface:place", (e, name, hostName, rect, parked) => {
        const main = deps.getMainWindow();
        if (!main || main.isDestroyed() || e.sender !== main.webContents) {
            return;
        }
        const entry = surfaces.get(String(name));
        if (!entry || entry.view.webContents.isDestroyed()) return;
        const r = rect && typeof rect === "object" ? rect : null;
        const valid =
            r &&
            finite(r.x) &&
            finite(r.y) &&
            finite(r.width) &&
            finite(r.height) &&
            r.width > 0 &&
            r.height > 0;
        if (!valid) {
            detach(entry);
            return;
        }
        const host =
            hostName == null ? main : deps.findWidgetWindow(String(hostName));
        if (!host || host.isDestroyed()) {
            detach(entry);
            return;
        }
        if (entry.host !== host) {
            detach(entry);
            host.contentView.addChildView(entry.view);
            entry.host = host;
        }
        // The page's CSS pixels are DIPs times its zoom. The widget follows
        // the same zoom, so it looks as it did inside the page.
        const zoom = host.webContents.getZoomFactor() || 1;
        if (entry.view.webContents.getZoomFactor() !== zoom) {
            entry.view.webContents.setZoomFactor(zoom);
        }
        const width = Math.max(1, Math.round(r.width * zoom));
        const height = Math.max(1, Math.round(r.height * zoom));
        if (parked === true) {
            const [cw, ch] = host.getContentSize();
            entry.view.setBounds({
                x: Math.max(0, cw - 1),
                y: Math.max(0, ch - 1),
                width,
                height,
            });
            // Keys would still reach the parked widget; the page covering
            // it (a menu, a dialog) should get them.
            const wc = entry.view.webContents;
            if (wc.isFocused() && !host.webContents.isDestroyed()) {
                host.webContents.focus();
            }
            return;
        }
        entry.view.setBounds({
            x: Math.round(r.x * zoom),
            y: Math.round(r.y * zoom),
            width,
            height,
        });
    });

    // A still of the surface, shown by the page while something of its own
    // (a menu, a dialog) covers the slot and the view is parked. Only while
    // the view is in a window: capturePage on a removed view never settles.
    ipcMain.handle("widget-surface:capture", async (e, name) => {
        const main = deps.getMainWindow();
        if (!main || main.isDestroyed() || e.sender !== main.webContents) {
            return null;
        }
        const entry = surfaces.get(String(name));
        if (!entry || !entry.host || entry.view.webContents.isDestroyed()) {
            return null;
        }
        try {
            const image = await entry.view.webContents.capturePage();
            if (image.isEmpty()) return null;
            return `data:image/jpeg;base64,${image.toJPEG(85).toString("base64")}`;
        } catch {
            return null;
        }
    });

    // Focus the surface, e.g. after it moved into a newly opened window.
    ipcMain.on("widget-surface:focus", (e, name) => {
        const main = deps.getMainWindow();
        if (!main || main.isDestroyed() || e.sender !== main.webContents) {
            return;
        }
        const entry = surfaces.get(String(name));
        if (entry?.host && !entry.view.webContents.isDestroyed()) {
            entry.view.webContents.focus();
        }
    });

    return {
        isSurfaceFrame: (name) => SURFACE_FRAME_RE.test(name ?? ""),
        openHandlerResponse,
        detachFrom,
        /** Whether a webContents is one of the surface views this module made. */
        hasWebContents: (wc) =>
            [...surfaces.values()].some((e) => e.view.webContents === wc),
    };
}

module.exports = { createWidgetSurfaces, SURFACE_FRAME_RE };

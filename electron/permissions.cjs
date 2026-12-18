// Web permission policy for the desktop app's session (GHSA-89q7-hxw8-r9wg).
//
// Electron grants every web permission to every frame when no request or
// check handler is set. The app's page is not the only frame in the window:
// room widgets and embeds are third-party iframes, and so are the pages a
// widget navigates to. Those must not get notifications, geolocation, MIDI,
// HID/USB/serial devices, clipboard reads, pointer lock and the rest.
//
// App origins: the page is always served by the loopback static server in
// main.cjs (startServer), at http://127.0.0.1:<port>, in production and in
// `npm run electron:dev` alike (that script builds, then runs `electron .`).
// Electron never loads a Vite dev server URL, so there is no second origin.
// The port can differ between runs (see the port file), so the caller passes
// the origin that is live now. Child windows and surfaces the page opens with
// about:blank inherit the app origin; those are recognised by the window they
// belong to (see resolveRequestOrigin).

// Asked for by a frame that is not the app: granted here, and the rest denied.
// Widgets get the media ones only when their iframe `allow` attribute already
// lets the frame use the device, which Blink's permissions policy checks
// before the request reaches Electron (the allow attribute is set per widget
// and is conditional on the user's consent). display-capture still goes
// through setDisplayMediaRequestHandler and its share picker.
const OTHER_ORIGIN_ALLOW = new Set([
    "media",
    "display-capture",
    "fullscreen",
    "clipboard-sanitized-write",
    "speaker-selection",
    // Encrypted media (EME) in embeds and widgets; their iframes carry
    // allow="encrypted-media".
    "mediaKeySystem",
]);

// Normalises an origin or URL to its serialised origin, or null when it has
// none to compare (unparseable, or opaque such as about:blank or "null").
function originOf(value) {
    if (typeof value !== "string" || value === "") return null;
    try {
        const origin = new URL(value).origin;
        return origin === "null" ? null : origin;
    } catch {
        return null;
    }
}

function isAppOrigin(origin, appOrigins) {
    const o = originOf(origin);
    return o !== null && appOrigins.includes(o);
}

// The permission decision for a non-device permission.
function decidePermission(permission, requestingOrigin, appOrigins) {
    if (isAppOrigin(requestingOrigin, appOrigins)) return true;
    return OTHER_ORIGIN_ALLOW.has(permission);
}

// Device access (HID, USB, serial): the app itself only.
function decideDevicePermission(origin, appOrigins) {
    return isAppOrigin(origin, appOrigins);
}

// The origin to judge a permission request by. setPermissionRequestHandler
// only gives the frame's last URL, not its origin. An about:blank (or empty)
// URL is a document that inherited its origin from its creator, and a frame
// that does that could have been created by a widget, which would then
// share the app's webContents. So it counts as the app only when it is the
// top frame of one of the app's own windows; any other about:blank is not.
function resolveRequestOrigin(details, isAppWebContents, appOrigins) {
    const url = details && details.requestingUrl;
    if (!url || url === "about:blank") {
        const appFrame = !!(details && details.isMainFrame) && isAppWebContents;
        return appFrame && appOrigins.length ? appOrigins[0] : "about:blank";
    }
    return originOf(url) ?? "null";
}

// The origin a getDisplayMedia() request came from, for the share picker:
// null for the app itself, else the requesting origin. `frameOrigin` is
// WebFrameMain.origin when the frame still exists, else the request's
// securityOrigin.
function displayRequesterOrigin(frameOrigin, appOrigins) {
    if (isAppOrigin(frameOrigin, appOrigins)) return null;
    return originOf(frameOrigin) ?? frameOrigin ?? "null";
}

// Installs the request, check and device handlers on a session. Both
// callbacks read the origins at call time (getAppOrigins), since the handlers
// are installed before the server has started and its port is known.
// isAppWebContents(webContents) says whether a window is one of the app's own
// (the main window, its widget windows and surfaces, the call pop-out/PiP).
function installPermissionHandlers(ses, { getAppOrigins, isAppWebContents }) {
    ses.setPermissionRequestHandler(
        (webContents, permission, callback, details) => {
            const appOrigins = getAppOrigins();
            const origin = resolveRequestOrigin(
                details,
                isAppWebContents(webContents),
                appOrigins,
            );
            callback(decidePermission(permission, origin, appOrigins));
        },
    );
    ses.setPermissionCheckHandler(
        (_webContents, permission, requestingOrigin) =>
            decidePermission(permission, requestingOrigin, getAppOrigins()),
    );
    ses.setDevicePermissionHandler((details) =>
        decideDevicePermission(details.origin, getAppOrigins()),
    );
}

module.exports = {
    OTHER_ORIGIN_ALLOW,
    originOf,
    decidePermission,
    decideDevicePermission,
    resolveRequestOrigin,
    displayRequesterOrigin,
    installPermissionHandlers,
};

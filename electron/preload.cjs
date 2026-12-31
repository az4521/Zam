// Minimal renderer bridge. Two capabilities are exposed: "restore the window
// from the tray", which the incoming-call notification needs (window.focus()
// does not un-hide a hidden BrowserWindow), and the screen-share source
// picker, which Electron requires the main process to arbitrate.

const { contextBridge, ipcRenderer } = require("electron");

// Page visibility for main.cjs's out-of-sight memory trims. Unlike the
// window's own state it is also hidden while other windows fully cover it
// (Chromium's occlusion tracking on Windows and macOS).
const sendPageHidden = () =>
    ipcRenderer.send("window:page-hidden", document.hidden);
document.addEventListener("visibilitychange", sendPageHidden);
window.addEventListener("DOMContentLoaded", sendPageHidden);

// The window is back after main.cjs recycled the GPU process while it was
// out of sight: looping videos reload (src/lib/actions/reviveOnReturn.ts).
ipcRenderer.on("gpu:recycled", () => {
    window.dispatchEvent(new Event("zam:gpu-recycled"));
});

// Plugins' native code (pluginNative.cjs): main answers "plugin-native:open"
// with a MessagePort to the plugin's host. A port can't cross contextBridge,
// so it is posted to the page's window, tagged with the id the page asked
// with; src/lib/plugins/pluginNative.ts picks it up.
ipcRenderer.on("plugin-native:port", (e, id) => {
    if (typeof id !== "string" || !e.ports[0]) return;
    window.postMessage(`zam:plugin-native-port:${id}`, window.location.origin, [
        e.ports[0],
    ]);
});

// Screen-share audio (appAudio.cjs). A Windows capture comes with a
// MessagePort of PCM, which is posted to the window the same way, as
// "zam:share-audio-port:<request id>"; src/lib/desktopScreenShare.ts hands
// it to the page's AudioWorklet.
const shareAudioListeners = new Set();
ipcRenderer.on("share-audio:ready", (e, meta) => {
    if (!meta || typeof meta !== "object") return;
    const id = Number(meta.id);
    if (!Number.isFinite(id)) return;
    if (e.ports[0]) {
        window.postMessage(
            `zam:share-audio-port:${id}`,
            window.location.origin,
            [e.ports[0]],
        );
    }
    const info = {
        id,
        kind: String(meta.kind),
        label: typeof meta.label === "string" ? meta.label : undefined,
    };
    for (const cb of shareAudioListeners) cb(info);
});

// Native window share (nativeShare.cjs). The helper's frames come over a
// MessagePort posted to the page, tagged with the grant's request info;
// src/lib/desktopScreenShare.ts takes it from there.
ipcRenderer.on("native-share:port", (e, meta) => {
    if (!meta || typeof meta !== "object" || !e.ports[0]) return;
    const info = {
        requestId: Number(meta.requestId),
        width: Number(meta.width),
        height: Number(meta.height),
        encoder: typeof meta.encoder === "string" ? meta.encoder : "",
        hardware: meta.hardware === true,
        standIn: meta.standIn === true,
    };
    window.postMessage(
        { tag: "zam:native-share-port", info },
        window.location.origin,
        [e.ports[0]],
    );
});

contextBridge.exposeInMainWorld("desktop", {
    showWindow: () => ipcRenderer.send("show-window"),
    // The system's microphone and camera permission pages.
    permissionSettings: {
        available:
            process.platform === "win32" || process.platform === "darwin",
        open: (permission) =>
            ipcRenderer.send("permission-settings:open", String(permission)),
    },
    // Discord's synced favourite GIFs (discordFavourites.cjs).
    discordFavourites: {
        read: () => ipcRenderer.invoke("discord-favourites:read"),
        refresh: (proxyBase, urls, key) =>
            ipcRenderer.invoke(
                "discord-favourites:refresh",
                proxyBase,
                urls,
                key,
            ),
        download: (url) =>
            ipcRenderer.invoke("discord-favourites:download", url),
    },
    // Link previews fetched in main with a bot-style UA (linkPage.cjs).
    linkPage: {
        fetch: (url, mode) =>
            ipcRenderer.invoke("link-page:fetch", String(url), String(mode)),
    },
    // Plugin branch -> SHA through the git ref advertisement (gitRefs.cjs).
    gitRefs: {
        fetch: (owner, repo) =>
            ipcRenderer.invoke("git-refs:fetch", String(owner), String(repo)),
    },
    // Room widget surfaces (widgetSurfaces.cjs): views the page places over
    // a slot in this window or in a widget pop-out / PiP window.
    widgetSurface: {
        place: (name, hostName, rect, parked) =>
            ipcRenderer.send(
                "widget-surface:place",
                String(name),
                hostName == null ? null : String(hostName),
                rect
                    ? {
                          x: Number(rect.x),
                          y: Number(rect.y),
                          width: Number(rect.width),
                          height: Number(rect.height),
                      }
                    : null,
                parked === true,
            ),
        capture: (name) =>
            ipcRenderer.invoke("widget-surface:capture", String(name)),
        focus: (name) => ipcRenderer.send("widget-surface:focus", String(name)),
    },
    // The call's pop-out window (main.cjs, CALL_PIP_FRAME). Main moves it with
    // the cursor during a drag and reports a drop back over the app's window.
    callPip: {
        spawnSize: (size) => ipcRenderer.send("call-pip:spawn-size", size),
        follow: (grab) => ipcRenderer.send("call-pip:follow", grab),
        onDocked: (cb) => {
            const listener = (_event, centre) => cb(centre);
            ipcRenderer.on("call-pip:docked", listener);
            return () =>
                ipcRenderer.removeListener("call-pip:docked", listener);
        },
    },
    pluginNative: {
        platform: `${process.platform}-${process.arch}`,
        open: (req) => ipcRenderer.invoke("plugin-native:open", req),
        remove: (pluginId) =>
            ipcRenderer.invoke("plugin-native:remove", String(pluginId)),
    },
    // Plugins' raw sockets (pluginSockets.cjs, zam.network).
    pluginSockets: {
        tcp: (req) => ipcRenderer.invoke("plugin-sockets:tcp", req),
        udp: (req) => ipcRenderer.invoke("plugin-sockets:udp", req),
        write: (id, data) =>
            ipcRenderer.invoke("plugin-sockets:write", id, data),
        send: (id, host, port, data) =>
            ipcRenderer.invoke("plugin-sockets:send", id, host, port, data),
        close: (id) => ipcRenderer.invoke("plugin-sockets:close", id),
        closePlugin: (pluginId) =>
            ipcRenderer.invoke("plugin-sockets:close-plugin", String(pluginId)),
        onEvent: (cb) => {
            const h = (_e, msg) => cb(msg);
            ipcRenderer.on("plugin-sockets:event", h);
            return () => ipcRenderer.removeListener("plugin-sockets:event", h);
        },
    },
    // Plugins' HTTP requests (pluginFetch.cjs, zam.network.fetch).
    pluginFetch: {
        open: (req) => ipcRenderer.invoke("plugin-fetch:open", req),
        read: (id) => ipcRenderer.invoke("plugin-fetch:read", id),
        cancel: (id) => ipcRenderer.invoke("plugin-fetch:cancel", id),
    },
    // Plugins' rules for embedded pages (pluginFrames.cjs, zam.frames).
    pluginFrames: {
        add: (rule) => ipcRenderer.invoke("plugin-frames:add", rule),
        remove: (id) => ipcRenderer.invoke("plugin-frames:remove", String(id)),
    },
    sso: {
        // The local server caught an SSO redirect; `url` is its path + query.
        onCallback: (cb) => {
            const h = (_e, url) => cb(url);
            ipcRenderer.on("sso:callback", h);
            return () => ipcRenderer.removeListener("sso:callback", h);
        },
        // Open a sign-in page in the system browser. Main accepts http(s) only.
        openExternal: (url) =>
            ipcRenderer.send("sso:open-external", String(url)),
    },
    // Updates: a web bundle where the shell allows it (bundleUpdater.cjs),
    // else the installer, or in Flatpak the Flatpak portal.
    updates: {
        check: () => ipcRenderer.send("updates:check"),
        download: () => ipcRenderer.send("updates:download"),
        // Applies what was downloaded: a restart into a new installer, or just
        // a reload for a web bundle (the status says which).
        restartToInstall: () => ipcRenderer.send("updates:quit-and-install"),
        // onMetered: also download by itself on a metered connection.
        setAutoDownload: (enabled, onMetered) =>
            ipcRenderer.send("updates:set-auto", !!enabled, !!onMetered),
        // The page loaded, so a web bundle just applied is good.
        bundleReady: () => ipcRenderer.send("updates:bundle-ready"),
        onStatus: (cb) => {
            const h = (_e, s) => cb(s);
            ipcRenderer.on("updates:status", h);
            return () => ipcRenderer.removeListener("updates:status", h);
        },
    },
    screenShare: {
        // Main pushes the enumerated source list when getDisplayMedia() fires.
        onRequest: (cb) => {
            const h = (_e, req) => cb(req);
            ipcRenderer.on("screenshare:request", h);
            return () => ipcRenderer.removeListener("screenshare:request", h);
        },
        // Main gave up waiting (timeout) — close the picker.
        onCancel: (cb) => {
            const h = (_e, requestId) => cb(requestId);
            ipcRenderer.on("screenshare:cancel", h);
            return () => ipcRenderer.removeListener("screenshare:cancel", h);
        },
        // The applications with audio, looked up again while the picker is open.
        onAudioApps: (cb) => {
            const h = (_e, update) => cb(update);
            ipcRenderer.on("screenshare:audio-apps", h);
            return () =>
                ipcRenderer.removeListener("screenshare:audio-apps", h);
        },
        // sourceId null = the user cancelled.
        // audio: the picker's audio choice (electron/shareAudio.cjs).
        respond: (requestId, sourceId, sourceName, audio) =>
            ipcRenderer.send("screenshare:respond", {
                requestId,
                sourceId,
                sourceName,
                audio,
            }),
        // How a share's audio was set up, after a pick (see above).
        onAudio: (cb) => {
            shareAudioListeners.add(cb);
            return () => shareAudioListeners.delete(cb);
        },
        stopAudio: () => ipcRenderer.send("share-audio:stop"),
        // Settings for the native window capture (nativeShare.cjs), sent
        // before a share; main validates and applies them at the next grant.
        configureNative: (cfg) =>
            ipcRenderer.send("native-share:configure", cfg),
        // Restart the running share's helper with the configuration just
        // sent; its new port comes as a grant's does. Resolves a boolean.
        relaunchNative: () => ipcRenderer.invoke("native-share:relaunch"),
        // Main starts the helper before granting a window, so its port is
        // posted before getDisplayMedia resolves (or never comes).
        nativeBeforeGrant: true,
        // Whether the borderless window option is offered (Windows 10, helper present).
        borderlessSupported: () =>
            ipcRenderer.invoke("native-share:borderless-supported"),
    },
    // OBS game-capture hook files for window shares (obsHook.cjs).
    obsHook: {
        status: () => ipcRenderer.invoke("obs-hook:status"),
        install: () => ipcRenderer.invoke("obs-hook:install"),
        remove: () => ipcRenderer.invoke("obs-hook:remove"),
    },
    notify: {
        flash: () => ipcRenderer.send("notify:flash"),
        show: (payload) => ipcRenderer.send("notify:show", payload),
        close: (id) => ipcRenderer.send("notify:close", id),
        onEvent: (cb) => {
            const h = (_e, ev) => cb(ev);
            ipcRenderer.on("notify:event", h);
            return () => ipcRenderer.removeListener("notify:event", h);
        },
    },
    // Notifications while Zam is quit (desktopPush.cjs, windowsPush.cjs).
    push: {
        // A portable build unpacks somewhere else at each start, so Windows
        // could not start it for a push.
        supported:
            process.platform === "linux" ||
            (process.platform === "win32" &&
                !process.env.PORTABLE_EXECUTABLE_FILE),
        service: process.platform === "win32" ? "wns" : "unifiedpush",
        info: () => ipcRenderer.invoke("desktop-push:info"),
        signedIn: () => ipcRenderer.send("desktop-push:signed-in"),
        // A registration for each account: Windows has one for all of Zam.
        ...(process.platform === "linux"
            ? {
                  account: (userId, accounts, vapids) =>
                      ipcRenderer.invoke(
                          "desktop-push:account",
                          userId,
                          accounts,
                          vapids,
                      ),
                  // The homeserver's test push of a new pusher.
                  onAck: (cb) => {
                      const h = (_e, ack) => cb(ack);
                      ipcRenderer.on("desktop-push:ack", h);
                      return () =>
                          ipcRenderer.removeListener("desktop-push:ack", h);
                  },
                  forget: (userId) =>
                      ipcRenderer.send("desktop-push:forget", userId),
              }
            : {}),
        setEnabled: (enabled, distributor) =>
            ipcRenderer.invoke("desktop-push:set", !!enabled, distributor),
        onStatus: (cb) => {
            const h = (_e, status) => cb(status);
            ipcRenderer.on("desktop-push:status", h);
            return () => ipcRenderer.removeListener("desktop-push:status", h);
        },
        // A notification from before the window opened was clicked.
        onOpen: (cb) => {
            const h = (_e, hash) => cb(hash);
            ipcRenderer.on("desktop-push:open", h);
            return () => ipcRenderer.removeListener("desktop-push:open", h);
        },
        // A push that arrived while Zam runs, as JSON.
        onMessage: (cb) => {
            const h = (_e, message) => cb(message);
            ipcRenderer.on("desktop-push:message", h);
            ipcRenderer.send("desktop-push:takes-messages", true);
            return () => {
                ipcRenderer.removeListener("desktop-push:message", h);
                ipcRenderer.send("desktop-push:takes-messages", false);
            };
        },
        // A reply typed into such a notification.
        onReply: (cb) => {
            const h = (_e, reply) => cb(reply);
            ipcRenderer.on("desktop-push:reply", h);
            ipcRenderer.send("desktop-push:takes-replies", true);
            return () => {
                ipcRenderer.removeListener("desktop-push:reply", h);
                ipcRenderer.send("desktop-push:takes-replies", false);
            };
        },
    },
    // Hide every window from screenshots and recordings (main.cjs).
    captureProtection: {
        supported:
            process.platform === "win32" || process.platform === "darwin",
        set: (enabled) =>
            ipcRenderer.send("window:set-capture-protection", !!enabled),
    },
    tray: {
        setUnread: (unread) => ipcRenderer.send("tray:set-unread", !!unread),
        setMinimizeToClose: (enabled) =>
            ipcRenderer.send("tray:set-minimize-to-close", !!enabled),
    },
    // Rich presence sources (richPresence.cjs): MSC4544 apps and arRPC.
    richPresence: {
        configure: (want) =>
            ipcRenderer.invoke("rich-presence:configure", {
                local: !!want?.local,
                arrpc: !!want?.arrpc,
                scan: !!want?.scan,
                fake: !!want?.fake,
                media: !!want?.media,
                steam: !!want?.steam,
                autoRestartDiscord: !!want?.autoRestartDiscord,
                userId: String(want?.userId ?? ""),
                games: Array.isArray(want?.games)
                    ? want.games.map((g) => ({
                          id: String(g?.id ?? ""),
                          name: String(g?.name ?? ""),
                          exe: String(g?.exe ?? ""),
                      }))
                    : [],
            }),
        programs: () => ipcRenderer.invoke("rich-presence:programs"),
        image: (appId, ref) =>
            ipcRenderer.invoke(
                "rich-presence:image",
                String(appId),
                String(ref),
            ),
        status: () => ipcRenderer.invoke("rich-presence:status"),
        restartDiscord: () =>
            ipcRenderer.invoke("rich-presence:restart-discord"),
        setSteamDebugging: (enabled) =>
            ipcRenderer.invoke("rich-presence:steam-debugging", !!enabled),
        restartSteam: () => ipcRenderer.invoke("rich-presence:restart-steam"),
        // Accept a Steam game invite (see richPresence.cjs joinGame). Only the
        // known fields cross over; the main process validates the rest.
        joinGame: (req) =>
            ipcRenderer.invoke("rich-presence:join-game", {
                kind: req?.kind === "steam" ? "steam" : "",
                appId: String(req?.appId ?? ""),
                connect: String(req?.connect ?? ""),
                steamId: String(req?.steamId ?? ""),
                lobbyId: String(req?.lobbyId ?? ""),
            }),
        onEvent: (cb) => {
            const h = (_e, ev) => cb(ev);
            ipcRenderer.on("rich-presence:event", h);
            return () => ipcRenderer.removeListener("rich-presence:event", h);
        },
    },
    // Settings > General > Desktop: run at startup (autostart.cjs).
    autostart: {
        info: () => ipcRenderer.invoke("autostart:info"),
        set: (enabled) => ipcRenderer.invoke("autostart:set", !!enabled),
        setStartMinimized: (on) =>
            ipcRenderer.invoke("autostart:set-start-minimized", !!on),
    },
    // Settings > General > Network: Zam's proxy setting and call routing
    // (proxy.cjs). callTargets names the call servers about to be used so
    // they can bypass the proxy; resolves once the rules are in place.
    proxy: {
        info: () => ipcRenderer.invoke("proxy:info"),
        set: (prefs) => ipcRenderer.invoke("proxy:set", prefs),
        callTargets: (hosts) =>
            ipcRenderer.invoke(
                "proxy:call-targets",
                Array.isArray(hosts) ? hosts.map(String) : [],
            ),
        // Whose traffic follows, for Tor circuit isolation ("" = signing in).
        account: (name) => ipcRenderer.invoke("proxy:account", String(name)),
        // A request for an account that isn't the active one, on its own
        // circuits (accountRequests.cjs).
        accountRequest: (request) =>
            ipcRenderer.invoke("proxy:account-request", request),
        accountCancel: (id) => ipcRenderer.send("proxy:account-cancel", id),
        // How a request to `url` is routed now: "DIRECT", "PROXY h:p", ...
        route: (url) => ipcRenderer.invoke("proxy:route", String(url)),
    },
    // While a call is connected, main raises the OS priority of the
    // processes it runs through (callPriority.cjs). `opts.needsTimers` is only
    // true for legacy timer-driven mic stages that still need unthrottled page
    // timers while occluded/hidden.
    call: {
        setActive: (active, opts) =>
            ipcRenderer.send(
                "call:set-active",
                !!active,
                opts ? { needsTimers: !!opts.needsTimers } : undefined,
            ),
    },
    // Settings > Debug: Chromium's GPU report and the hardware acceleration
    // switch (applied on the next launch, hence relaunch).
    gpu: {
        info: () => ipcRenderer.invoke("gpu:info"),
        memoryReport: () => ipcRenderer.invoke("gpu:memory-report"),
        // Memory reports on an interval, kept in main until the next start.
        memoryRecord: {
            start: (intervalMs) =>
                ipcRenderer.invoke(
                    "gpu:memory-record-start",
                    Number(intervalMs),
                ),
            stop: () => ipcRenderer.invoke("gpu:memory-record-stop"),
            get: (from) =>
                ipcRenderer.invoke("gpu:memory-record-get", Number(from) || 0),
        },
        setHardwareAcceleration: (enabled) =>
            ipcRenderer.invoke("gpu:set-hardware-acceleration", !!enabled),
        setNvidiaEncode: (enabled) =>
            ipcRenderer.invoke("gpu:set-nvidia-encode", !!enabled),
        setVideoEncode: (enabled) =>
            ipcRenderer.invoke("gpu:set-video-encode", !!enabled),
        setH264ProfileFix: (enabled) =>
            ipcRenderer.invoke("gpu:set-h264-profile-fix", !!enabled),
        setGameAuto: (enabled) =>
            ipcRenderer.invoke("gpu:set-game-auto", !!enabled),
        setSkiaGraphite: (enabled) =>
            ipcRenderer.invoke("gpu:set-skia-graphite", !!enabled),
        webnn: {
            active: () => ipcRenderer.invoke("gpu:webnn-active"),
            info: () => ipcRenderer.invoke("gpu:webnn-info"),
            set: (enabled) => ipcRenderer.invoke("gpu:set-webnn", !!enabled),
        },
        setImagesAnimated: (animated) =>
            ipcRenderer.invoke("gpu:set-images-animated", !!animated),
        setNvidiaVideo: (mode) =>
            ipcRenderer.invoke("gpu:set-nvidia-video", String(mode)),
        // GPU experiments (gpuDebug.cjs), on the next start.
        debug: {
            get: () => ipcRenderer.invoke("gpu:debug-get"),
            set: (options) => ipcRenderer.invoke("gpu:debug-set", options),
            readLog: () => ipcRenderer.invoke("gpu:debug-log"),
            clearLog: () => ipcRenderer.invoke("gpu:debug-log-clear"),
        },
        relaunch: () => ipcRenderer.send("app:relaunch"),
        // Restart the GPU process so the window is drawn again from scratch.
        repaint: () => ipcRenderer.invoke("gpu:repaint"),
        // Whether a <video> is playing (src/lib/utils/videoPlaybackWatch.ts).
        setVideoPlaying: (playing) =>
            ipcRenderer.send("gpu:video-playing", !!playing),
        // Whether a call encodes video on the GPU (electron/encodeCrash.cjs).
        setHardwareEncoding: (encoding) =>
            ipcRenderer.send("gpu:hardware-encoding", !!encoding),
        // The GPU process crashed while encoding: video encodes in software
        // from now on.
        onEncodeCrashed: (cb) => {
            const h = () => cb();
            ipcRenderer.on("gpu:encode-crashed", h);
            return () => ipcRenderer.removeListener("gpu:encode-crashed", h);
        },
        // Chromium's GPU process exited (crash or restart); see
        // src/lib/matrix/webrtcRealm.ts for why calls care.
        onProcessGone: (cb) => {
            const h = (_e, reason) => cb(String(reason));
            ipcRenderer.on("gpu:process-gone", h);
            return () => ipcRenderer.removeListener("gpu:process-gone", h);
        },
    },
    // Voice keybinds while Zam isn't focused (globalHotkeys.cjs): the page
    // names the keys / mouse buttons it binds, main forwards only those (or
    // on Wayland binds the shortcuts through the desktop's portal).
    hotkeys: {
        watch: (codes, buttons, shortcuts) =>
            ipcRenderer.invoke("hotkeys:watch", { codes, buttons, shortcuts }),
        configure: () => ipcRenderer.invoke("hotkeys:configure"),
        requestPermission: () =>
            ipcRenderer.invoke("hotkeys:request-permission"),
        onInput: (cb) => {
            const h = (_e, ev) => cb(ev);
            ipcRenderer.on("hotkeys:input", h);
            return () => ipcRenderer.removeListener("hotkeys:input", h);
        },
        onStatus: (cb) => {
            const h = (_e, s) => cb(s);
            ipcRenderer.on("hotkeys:status", h);
            return () => ipcRenderer.removeListener("hotkeys:status", h);
        },
    },
    // Seconds since the last input anywhere on the computer, and whether the
    // screen is locked: auto-away for presence ($lib/stores/presence).
    idle: {
        get: () => ipcRenderer.invoke("idle:get"),
    },
    // The OS's General MIDI sound bank bytes, or null (see main.cjs).
    readSystemSoundBank: () => ipcRenderer.invoke("soundbank:system"),
    hasSystemSoundBank: () => ipcRenderer.invoke("soundbank:has-system"),
    // Shift+click on a download button: save straight to the Downloads folder.
    saveToDownloads: (name, data) =>
        ipcRenderer.invoke("save-to-downloads", name, data),
    // Native vault call (vault.cjs): JSON in, JSON string out; see the contract.
    vaultCall: (method, argsJson) =>
        ipcRenderer.invoke("vault:call", method, argsJson),
    contextMenu: {
        // Right-click "Save image as": main hands over the image's src URL;
        // the renderer fetches it with auth and saves it.
        onSaveImage: (cb) => {
            const h = (_e, url) => cb(url);
            ipcRenderer.on("context-menu:save-image", h);
            return () =>
                ipcRenderer.removeListener("context-menu:save-image", h);
        },
        // Right-click "Copy image": main copies the image as shown, then
        // asks for the original (a tile shows a smaller copy); the page
        // answers with it as PNG, plus its own bytes when it is a JPEG,
        // which replace the clipboard image.
        onCopyImage: (cb) => {
            const h = (_e, id, url) => cb(id, url);
            ipcRenderer.on("context-menu:copy-image", h);
            return () =>
                ipcRenderer.removeListener("context-menu:copy-image", h);
        },
        copyImageData: (id, png, jpeg, name) => {
            ipcRenderer.send(
                "context-menu:copy-image-data",
                id,
                png,
                jpeg,
                name,
            );
        },
        // Zam's own "Copy image": the page's clipboard API refuses JPEG.
        writeImage: (png, jpeg, name) =>
            ipcRenderer.invoke("context-menu:write-image", png, jpeg, name),
        // Message actions (React, Reply, Edit, ...) for the next right-click.
        // sendSync so main has the items stored before Chromium's own
        // context-menu event for the same click fires.
        setMessageActions: (items) => {
            ipcRenderer.sendSync("context-menu:message-actions", items);
        },
        // The key of the message action picked from the native menu.
        onMessageAction: (cb) => {
            const h = (_e, key) => cb(key);
            ipcRenderer.on("context-menu:message-action", h);
            return () =>
                ipcRenderer.removeListener("context-menu:message-action", h);
        },
    },
});

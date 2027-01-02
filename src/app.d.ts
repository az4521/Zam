// See https://svelte.dev/docs/kit/types#app.d.ts
declare global {
    namespace App {
        // interface Error {}
        // interface Locals {}
        // interface PageData {}
        // interface PageState {}
        // interface Platform {}
    }

    /** Settings > General > Network (electron/proxy.cjs). */
    interface MemoryRecording {
        running: boolean;
        intervalMs?: number;
        startedAt?: number;
        /** Oldest samples dropped once the recording hit its cap. */
        dropped?: number;
        /** Index of samples[0] in the whole recording. */
        from?: number;
        samples: import("$lib/utils/memorySeries").MemorySample[];
    }

    interface DesktopProxyPrefs {
        mode: "system" | "direct" | "manual" | "pac";
        /** Manual mode: Chromium proxy rules, e.g. "socks5://127.0.0.1:9050". */
        rules: string;
        /** Manual mode: hosts, IPs or CIDRs that skip the proxy. */
        bypass: string;
        /** Manual mode: the proxy's sign-in. Absent in the info of an older
         *  native app, which can't sign in. */
        username?: string;
        password?: string;
        /** Manual mode, SOCKS5: random credentials per account, so Tor keeps
         *  accounts on separate circuits. */
        isolate?: boolean;
        pacUrl: string;
        /** How calls treat the proxy: Chromium's default (UDP direct, TCP
         *  through it), straight to the call servers, or only through it. */
        calls: "default" | "direct" | "proxy";
    }
    interface DesktopProxyInfo extends DesktopProxyPrefs {
        /** The --proxy-* flags Zam was launched with. */
        launchFlags: string[];
        /** Call server hosts currently sent direct (every IP address goes
         *  direct too while calls are "direct"). */
        callBypassAddresses: string[];
        /** False when calls can't bypass (OS proxy settings in use). */
        callBypassAvailable: boolean;
        error: string | null;
        /** Accounts really are kept apart: `isolate`, on a SOCKS5 proxy. */
        isolated?: boolean;
        /** The app can send other accounts' background requests on circuits
         *  of their own. Absent in native apps older than this page. */
        accountRequests?: boolean;
        /** Android: false when the WebView can't override the proxy. */
        supported?: boolean;
        /** Proxy / call modes this platform offers; all when absent
         *  (desktop). Android has no PAC and no "proxy" call mode. */
        modes?: DesktopProxyPrefs["mode"][];
        callModes?: DesktopProxyPrefs["calls"][];
    }

    interface DesktopAutostartInfo {
        available: boolean;
        enabled: boolean;
        /** Older desktop builds leave it out. */
        startMinimized?: boolean;
    }

    interface DesktopRichPresenceStatus {
        msc4544: {
            listening: boolean;
            port: number | null;
            /** Path of the Unix socket (not on Windows). */
            socket: string | null;
            error: string | null;
        };
        /** Discord Rich Presence servers (electron/discordRpc.cjs). */
        arrpc: {
            running: boolean;
            ipcPath: string | null;
            wsPort: number | null;
            /** Which discord-ipc-N we hold; above 0 means something else
             *  answers apps first. */
            slot: number | null;
            /** Whether Zam can restart Discord for the user. */
            canRestartDiscord: boolean;
            /** In a Flatpak: restarting needs org.freedesktop.Flatpak. */
            needsPermission: boolean;
            error: string | null;
        };
        /** Game detection (electron/gameScanner.cjs). */
        scan: {
            running: boolean;
            error: string | null;
            /** In a Flatpak: scanning is on but the user has not granted
             *  org.freedesktop.Flatpak, so it cannot list host processes. */
            needsPermission: boolean;
        };
        /** Media players, from the system's now-playing info (electron/mediaSession.cjs).
         *  Optional so an older main process without it still works. */
        media?: {
            running: boolean;
            error: string | null;
        };
        /** The game Steam reports as running (electron/steamPresence.cjs), and
         *  Steam's debug setting (electron/steamDebug.cjs). */
        steam: {
            running: boolean;
            /** Steam's local rich presence is being read. */
            connected: boolean;
            /** Steam's local rich presence port answers. */
            portOpen: boolean;
            error: string | null;
            /** Steam's debug setting can be changed on this computer. */
            supported: boolean;
            /** The debug setting is on. */
            enabled: boolean;
            steamRunning: boolean;
            /** In a Flatpak: changing Steam needs org.freedesktop.Flatpak. */
            needsPermission: boolean;
        };
        /** The stand-in Discord process (electron/fakeDiscord.cjs). */
        fake: {
            supported: boolean;
            running: boolean;
            /** In a Flatpak: it needs org.freedesktop.Flatpak. */
            needsPermission: boolean;
            error: string | null;
        };
        /** Discord's list of detectable games, downloaded on first use. */
        games: {
            count: number;
            /** When the saved list was fetched (ms), or null if there is none. */
            updated: number | null;
            downloading: boolean;
            error: string | null;
        };
    }

    /** One add/replace (`presence` set) or removal (null) from a local app. */
    interface DesktopRichPresenceEvent {
        source: "msc4544" | "arrpc";
        app: { id: string; name: string };
        presenceId: string;
        /** The app is a game, as far as the desktop side can tell. */
        game?: boolean;
        presence: unknown;
    }

    /** A Steam game invite the user accepted: the game, its connect string and
     *  the friend's Steam id and lobby (electron/richPresence.cjs joinGame).
     *  The connect string is needed unless a lobby and a Steam id are given. */
    type DesktopGameJoinRequest = {
        kind: "steam";
        appId: string;
        connect?: string;
        /** The friend's SteamID64 (digits); without it the run link is used. */
        steamId?: string;
        /** The lobby the friend is in (digits), when Steam says it is valid. */
        lobbyId?: string;
    };

    /** App version, injected from package.json at build time (see vite.config.ts). */
    const __APP_VERSION__: string;

    interface Window {
        /** Electron renderer bridge (electron/preload.cjs); absent in the
         *  browser and on native. Restores a tray-hidden window (which
         *  `window.focus()` cannot do), drives the desktop auto-updater, and
         *  arbitrates screen-share source selection. */
        desktop?: {
            showWindow?: () => void;
            /** The system's permission pages; not on Linux. */
            permissionSettings?: {
                available: boolean;
                open: (permission: "microphone" | "camera") => void;
            };
            /** Settings > Messages > GIFs: the GIFs favourited in the Discord
             *  desktop app on this machine (electron, read-only). Discord's
             *  links are unverified: the renderer checks each one. */
            discordFavourites?: {
                read: () => Promise<
                    import("$lib/utils/discordFavourites").DiscordFavouritesResult
                >;
                /** Fresh signed links for Discord attachment links, from the
                 *  user's refresh service (electron/discordAttachments.cjs). */
                refresh?: (
                    serviceUrl: string,
                    urls: string[],
                    /** Shared key sent as `k`. Empty means none. */
                    key?: string,
                ) => Promise<
                    | { ok: true; refreshed: Record<string, string> }
                    | {
                          ok: false;
                          error:
                              | "bad-proxy-url"
                              | "unreachable"
                              | "forbidden"
                              | "rate-limited"
                              | "http-error"
                              | "bad-response";
                          status?: number;
                      }
                >;
                /** Downloads one refreshed Discord attachment in main. */
                download?: (url: string) => Promise<
                    | {
                          ok: true;
                          data: Uint8Array;
                          contentType: string;
                          name: string;
                      }
                    | {
                          ok: false;
                          error:
                              | "bad-url"
                              | "unreachable"
                              | "http-error"
                              | "too-large";
                          status?: number;
                      }
                >;
            };
            /** Link previews, fetched in main with a bot-style User-Agent
             *  (electron/linkPage.cjs). Null on any failure or non-public host. */
            linkPage?: {
                fetch(
                    url: string,
                    mode: "page" | "image",
                ): Promise<
                    | { kind: "html"; finalUrl: string; html: string }
                    | {
                          kind: "image";
                          finalUrl: string;
                          contentType: string;
                          base64: string;
                      }
                    | null
                >;
            };
            /** Plugin branch -> SHA: the repo's git ref advertisement, read in
             *  main (electron/gitRefs.cjs). Null on any failure. */
            gitRefs?: {
                fetch(owner: string, repo: string): Promise<string | null>;
            };
            /** Settings > General > Network (electron/proxy.cjs). */
            proxy?: {
                info: () => Promise<DesktopProxyInfo>;
                set: (prefs: DesktopProxyPrefs) => Promise<DesktopProxyInfo>;
                /** Hosts of call servers about to be connected to, so they
                 *  can bypass the proxy; resolves once the rules apply. */
                callTargets: (hosts: string[]) => Promise<void>;
                /** The account whose traffic follows, for `isolate`; ""
                 *  while signing in. Older native apps lack it. */
                account?: (name: string) => Promise<void>;
                /** Make a request as an account that isn't the active one, on
                 *  that account's own circuits. Null when accounts aren't
                 *  kept apart: send it the ordinary way. */
                accountRequest?: (
                    request: import("$lib/utils/hostFetch").HostRequest,
                ) => Promise<import("$lib/utils/hostFetch").HostAnswer>;
                accountCancel?: (id: string) => void;
                /** How a request to `url` is routed right now, in PAC form
                 *  ("DIRECT", "PROXY host:port", "SOCKS5 host:port"); null
                 *  when it can't be told. */
                route?: (url: string) => Promise<string | null>;
            };
            /** Tell main a call is (dis)connected, to raise process
             *  priority during it (electron/callPriority.cjs) and keep timers
             *  unthrottled only when the active call needs them. */
            call?: {
                setActive: (
                    active: boolean,
                    opts?: { needsTimers?: boolean },
                ) => void;
            };
            /** The call's pop-out window (electron/main.cjs, "zam-call-pip"):
             *  its size, following the cursor during a drag, and docking
             *  back when it is dropped over the Zam window. Screen
             *  coordinates in DIPs. */
            /** Room widget surfaces (electron/widgetSurfaces.cjs). */
            widgetSurface?: {
                /** Show the surface over `rect` (CSS px) in the main window
                 *  (hostName null) or the widget window of that frame name.
                 *  A null rect takes it away; `parked` keeps it running in
                 *  the window's corner while a still covers the slot. */
                place: (
                    name: string,
                    hostName: string | null,
                    rect: {
                        x: number;
                        y: number;
                        width: number;
                        height: number;
                    } | null,
                    parked?: boolean,
                ) => void;
                /** A JPEG data URL of the shown surface, or null. */
                capture: (name: string) => Promise<string | null>;
                focus: (name: string) => void;
            };
            callPip?: {
                spawnSize: (size: { width: number; height: number }) => void;
                follow: (grab: { x: number; y: number } | null) => void;
                /** Returns the unsubscribe. */
                onDocked: (
                    cb: (centre: { x: number; y: number }) => void,
                ) => () => void;
            };
            /** Settings > Debug GPU section (electron/main.cjs). */
            gpu?: {
                info: () => Promise<{
                    /** The saved preference (applies on the next launch). */
                    hardwareAcceleration: boolean;
                    /** What this run started with. */
                    hardwareAccelerationAtLaunch: boolean;
                    /** Flatpak only: NVIDIA's Vulkan video decode path (zam.sh). */
                    nvidiaVideo: {
                        /** The saved choice (applies on the next launch). */
                        mode: "auto" | "vulkan" | "off";
                        /** Whether this run uses the Vulkan path. */
                        activeAtLaunch: boolean;
                        /** Chromium reported an NVIDIA GPU (zam.sh missed it). */
                        detected: boolean;
                        /** When automatic mode gave up after GPU crashes. */
                        failedAt: number | null;
                    } | null;
                    /** Flatpak only: NVENC encoding through flatpak/va-nvenc (zam.sh). */
                    nvidiaEncode: {
                        /** The saved choice (applies on the next launch). */
                        enabled: boolean;
                        /** Whether this run has the driver and flags. */
                        activeAtLaunch: boolean;
                    } | null;
                    /** Hardware video encoding (VA-API on Linux, Chromium's
                     *  default elsewhere). */
                    videoEncode: {
                        /** The saved choice (applies on the next launch). */
                        enabled: boolean;
                        /** Whether this run encodes on the GPU. */
                        activeAtLaunch: boolean;
                        /** When it was turned off because the GPU process
                         *  crashed while encoding (electron/encodeCrash.cjs). */
                        crashedAt: number | null;
                    } | null;
                    /** Go without the GPU while a game holds its memory. */
                    gameAuto: {
                        /** The saved choice. */
                        enabled: boolean;
                        /** This run started without the GPU for a game. */
                        pausedAtLaunch: boolean;
                    };
                    /** Skia Graphite renderer (SkiaGraphite feature). */
                    skiaGraphite: {
                        /** The saved choice (applies on the next launch). */
                        enabled: boolean;
                        /** Whether this run has the flag on. */
                        activeAtLaunch: boolean;
                        /** When it was switched off after a failed launch or
                         *  GPU crash. */
                        failedAt: number | null;
                    };
                    featureStatus: Record<string, string>;
                    /** app.getGPUInfo("complete"), or `{ error }`. */
                    info: unknown;
                    switches: Record<string, string>;
                    env: Record<string, string>;
                }>;
                /** Chromium's memory by process and allocator (memory-infra),
                 *  sizes in bytes, largest first. */
                memoryReport?: () => Promise<
                    | {
                          processes: {
                              pid: number;
                              name: string;
                              allocators: [string, number][];
                              workingSetKb: number | null;
                          }[];
                      }
                    | { error: string }
                >;
                /** memoryReport on an interval, kept by the main process so
                 *  it carries on with Settings closed. `get(from)` returns the
                 *  samples from index `from` of the recording on. */
                memoryRecord?: {
                    start: (intervalMs: number) => Promise<MemoryRecording>;
                    stop: () => Promise<MemoryRecording>;
                    get: (from: number) => Promise<MemoryRecording>;
                };
                setHardwareAcceleration: (enabled: boolean) => Promise<void>;
                setVideoEncode: (enabled: boolean) => Promise<void>;
                /** Windows: the PlatformH264CbpEncoding flag, on the next launch. */
                setH264ProfileFix: (enabled: boolean) => Promise<void>;
                setGameAuto: (enabled: boolean) => Promise<void>;
                setSkiaGraphite: (enabled: boolean) => Promise<void>;
                /** WebNN for noise suppression (the NPU), off by default. */
                webnn?: {
                    /** Whether this run uses it. */
                    active: () => Promise<boolean>;
                    info: () => Promise<{
                        /** The NPU's name; null without one WebNN can use. */
                        npu: string | null;
                        /** The saved choice (applies on the next launch). */
                        enabled: boolean;
                        /** Whether this run uses it. */
                        activeAtLaunch: boolean;
                    }>;
                    set: (enabled: boolean) => Promise<void>;
                };
                /** Whether images loaded from now on may animate. */
                setImagesAnimated?: (animated: boolean) => Promise<void>;
                setNvidiaEncode: (enabled: boolean) => Promise<void>;
                setNvidiaVideo: (
                    mode: "auto" | "vulkan" | "off",
                ) => Promise<void>;
                /** GPU experiments (electron/gpuDebug.cjs), on the next
                 *  start. */
                debug?: {
                    get: () => Promise<{
                        /** `values` is null for a text field. */
                        definitions: {
                            id: string;
                            group: string;
                            values: string[] | null;
                        }[];
                        /** The saved choices. */
                        options: Record<string, string>;
                        /** The ones this run started with. */
                        applied: Record<string, string>;
                        /** Left out because a start with them failed. */
                        paused: boolean;
                        /** Whether this run writes the log. */
                        logging: boolean;
                    }>;
                    /** Returns what was accepted. */
                    set: (
                        options: Record<string, string>,
                    ) => Promise<Record<string, string>>;
                    readLog: () => Promise<string>;
                    clearLog: () => Promise<void>;
                };
                relaunch: () => void;
                /** Restart the GPU process so the window is drawn again. */
                repaint?: () => Promise<void>;
                /** Whether a <video> on the page is playing. */
                setVideoPlaying?: (playing: boolean) => void;
                /** Chromium's GPU process exited; `reason` is Electron's. */
                onProcessGone?: (cb: (reason: string) => void) => () => void;
                /** Whether a call encodes video on the GPU right now. */
                setHardwareEncoding?: (encoding: boolean) => void;
                /** The GPU process crashed while a call encoded on the GPU;
                 *  video encodes in software from now on. */
                onEncodeCrashed?: (cb: () => void) => () => void;
            };
            /** System-wide input idleness, for presence auto-away. */
            idle?: {
                get: () => Promise<{ seconds: number; locked: boolean }>;
            };
            /** The OS's General MIDI sound bank (DLS/SF2) bytes, or null. */
            readSystemSoundBank?: () => Promise<Uint8Array | null>;
            /** Whether readSystemSoundBank would find a bank. */
            hasSystemSoundBank?: () => Promise<boolean>;
            sso?: {
                /** SSO redirect caught by the local server (path + query). */
                onCallback: (cb: (url: string) => void) => () => void;
                /** Open a sign-in page in the system browser. Localhost and LAN
                 *  homeservers included; main accepts http(s) URLs only. */
                // Missing on shells older than 1.67.49.
                openExternal?: (url: string) => void;
            };
            updates?: {
                check: () => void;
                download: () => void;
                restartToInstall: () => void;
                setAutoDownload: (enabled: boolean, onMetered: boolean) => void;
                /** The page loaded, so a web bundle just applied is good. */
                bundleReady: () => void;
                onStatus: (
                    cb: (
                        s: import("$lib/utils/updateStatus").UpdateStatusInput,
                    ) => void,
                ) => () => void;
            };
            screenShare?: {
                onRequest: (
                    cb: (
                        req: import("$lib/utils/displaySources").DisplaySourceRequest,
                    ) => void,
                ) => () => void;
                onCancel: (cb: (requestId: number) => void) => () => void;
                /** The open picker's applications, looked up again. Missing
                 *  on older shells. */
                onAudioApps?: (
                    cb: (update: {
                        requestId: number;
                        apps: import("$lib/utils/displaySources").ShareAudioOffer["apps"];
                    }) => void,
                ) => () => void;
                respond: (
                    requestId: number,
                    sourceId: string | null,
                    sourceName?: string,
                    audio?: string,
                ) => void;
                /** How a picked share's audio was set up; a PCM port
                 *  comes separately, posted to the window as
                 *  "zam:share-audio-port:<id>". */
                onAudio?: (
                    cb: (info: {
                        id: number;
                        kind: string;
                        label?: string;
                    }) => void,
                ) => () => void;
                /** Stop the share-audio capture. */
                stopAudio?: () => void;
                /** Native Windows capture helper, set up before each share
                 *  (electron/ native-share). Its port comes separately, posted
                 *  to the window as "zam:native-share-port". */
                configureNative?: (cfg: {
                    enabled: boolean;
                    fps: number;
                    bitrate: number;
                    maxWidth: number;
                    maxHeight: number;
                    simulcast?: boolean;
                    /** The OBS game-capture setting (electron/obsHook.cjs). */
                    obsGameCapture?: boolean;
                    /** Windows 10 borderless window capture (--gdi-capture). */
                    borderlessWindowCapture?: boolean;
                }) => void;
                /** Whether the borderless window option applies here (Windows 10,
                 *  helper present). */
                borderlessSupported?: () => Promise<boolean>;
                /** Restart the running share's helper with the configuration
                 *  just sent; the new port comes as a grant's does. */
                relaunchNative?: () => Promise<boolean>;
                /** Main starts the helper before granting a window: its
                 *  port, if any, is posted before getDisplayMedia resolves. */
                nativeBeforeGrant?: boolean;
            };
            /** OBS Studio game-capture hook files for window shares
             *  (electron/obsHook.cjs). Windows x64 only. */
            obsHook?: {
                status: () => Promise<{
                    supported: boolean;
                    installed: boolean;
                    version: string;
                    busy: boolean;
                    error?: string;
                }>;
                /** Downloads and verifies the files; rejects on failure. */
                install: () => Promise<{
                    supported: boolean;
                    installed: boolean;
                    version: string;
                    busy: boolean;
                    error?: string;
                }>;
                remove: () => Promise<{
                    supported: boolean;
                    installed: boolean;
                    version: string;
                    busy: boolean;
                    error?: string;
                }>;
            };
            notify?: {
                flash: () => void;
                show: (payload: {
                    id: number;
                    title: string;
                    body: string;
                    tag?: string;
                    silent?: boolean;
                }) => void;
                close: (id: number) => void;
                onEvent: (
                    cb: (ev: {
                        id: number;
                        type: "click" | "close" | "failed";
                        error?: string;
                    }) => void,
                ) => () => void;
            };
            /** Notifications while Zam is quit (electron/desktopPush.cjs). */
            push?: {
                supported: boolean;
                service?: "unifiedpush" | "wns";
                signedIn?: () => void;
                /** The open account and all signed-in ones, where each has a
                 *  registration of its own (Linux). */
                account?: (
                    userId: string,
                    accounts: string[],
                    /** The server key to register each one for. */
                    vapids?: Record<string, string | null>,
                ) => Promise<import("$lib/desktopPush").DesktopPushStatus>;
                forget?: (userId: string) => void;
                /** The homeserver's test push of a new pusher arrived. */
                onAck?: (
                    cb: (ack: {
                        userId: string;
                        appId: string;
                        token: string;
                    }) => void,
                ) => () => void;
                info: () => Promise<
                    import("$lib/desktopPush").DesktopPushStatus
                >;
                setEnabled: (
                    enabled: boolean,
                    distributor?: string,
                ) => Promise<import("$lib/desktopPush").DesktopPushStatus>;
                onStatus: (
                    cb: (
                        status: import("$lib/desktopPush").DesktopPushStatus,
                    ) => void,
                ) => () => void;
                onOpen: (cb: (hash: string) => void) => () => void;
                onMessage?: (cb: (message: string) => void) => () => void;
                onReply?: (
                    cb: (
                        reply: import("$lib/desktopPush").DesktopPushReply,
                    ) => void,
                ) => () => void;
            };
            /** Hide every window from screen capture (setContentProtection).
             *  `supported` is false on Linux, where it does nothing. */
            captureProtection?: {
                supported: boolean;
                set: (enabled: boolean) => void;
            };
            tray?: {
                setUnread: (unread: boolean) => void;
                setMinimizeToClose: (enabled: boolean) => void;
            };
            /** Rich presence sources (electron/richPresence.cjs). Idle until
             *  `configure` turns them on. */
            richPresence?: {
                configure: (want: {
                    local: boolean;
                    arrpc: boolean;
                    scan: boolean;
                    /** Report what media players are playing (the system's
                     *  now-playing info), as Discord "listening" entries. */
                    media: boolean;
                    /** Report the game Steam says is running, as a "Playing"
                     *  entry (electron/steamPresence.cjs). */
                    steam: boolean;
                    /** Run a stand-in process named Discord, for apps that
                     *  look for one. */
                    fake: boolean;
                    /** Once per run, restart Discord if it holds the first
                     *  discord-ipc slot. */
                    autoRestartDiscord: boolean;
                    /** Names the Unix socket (as an opaque hash). */
                    userId: string;
                    /** Games the user added by hand (exe is a full path). */
                    games: { id: string; name: string; exe: string }[];
                }) => Promise<DesktopRichPresenceStatus>;
                /** Programs running now, to pick a game from. */
                programs: () => Promise<{ path: string; name: string }[]>;
                /** A picture a presence refers to (an icon, a cover), fetched
                 *  from Discord's or Spotify's hosts only; null if none. */
                image: (
                    appId: string,
                    ref: string,
                ) => Promise<{ type: string; data: Uint8Array } | null>;
                status: () => Promise<DesktopRichPresenceStatus>;
                /** Close Discord, let Zam take the first slot, start Discord
                 *  again. Only after the user confirmed. */
                restartDiscord: () => Promise<{ ok: boolean; error?: string }>;
                /** Turn Steam's debug setting on or off (it asks the user
                 *  first, so `cancelled` is set when they say no). */
                setSteamDebugging: (enabled: boolean) => Promise<{
                    ok: boolean;
                    cancelled?: boolean;
                    error?: string;
                }>;
                /** Restart Steam. Only after the user confirmed. */
                restartSteam: () => Promise<{ ok: boolean; error?: string }>;
                /** Accept a Steam game invite: open Steam's link to the game. */
                joinGame: (req: DesktopGameJoinRequest) => Promise<
                    | { ok: true }
                    | {
                          ok: false;
                          error: "unsupported" | "invalid";
                      }
                >;
                onEvent: (
                    cb: (event: DesktopRichPresenceEvent) => void,
                ) => () => void;
            };
            /** Run at startup (electron/autostart.cjs). `available` is false
             *  in an unpacked build. `set` rejects if the system refuses.
             *  `startMinimized`: a login launch stays in the tray. */
            autostart?: {
                info: () => Promise<DesktopAutostartInfo>;
                set: (enabled: boolean) => Promise<DesktopAutostartInfo>;
                setStartMinimized?: (
                    on: boolean,
                ) => Promise<DesktopAutostartInfo>;
            };
            /** Write bytes into the Downloads folder with no save dialog;
             *  resolves to the path written. */
            saveToDownloads?: (
                name: string,
                data: ArrayBuffer,
            ) => Promise<string>;
            contextMenu?: {
                onSaveImage: (cb: (url: string) => void) => () => void;
                /** Right-click "Copy image": main has copied the image as
                 *  shown; the page may answer with the original's PNG. */
                onCopyImage?: (
                    cb: (id: number, url: string) => void,
                ) => () => void;
                copyImageData?: (
                    id: number,
                    png: ArrayBuffer,
                    jpeg?: ArrayBuffer,
                    name?: string,
                ) => void;
                /** Put an image on the clipboard as PNG, plus the original's
                 *  bytes (and a file called `name`) when it is a JPEG. Missing on older builds. */
                writeImage?: (
                    png: ArrayBuffer,
                    jpeg?: ArrayBuffer,
                    name?: string,
                ) => Promise<void>;
                /** Actions for the message under the next right-click; null clears. */
                setMessageActions: (
                    items:
                        | {
                              key: string;
                              label: string;
                              danger?: boolean;
                              submenu?: { key: string; label: string }[];
                          }[]
                        | null,
                ) => void;
                onMessageAction: (cb: (key: string) => void) => () => void;
            };
            /** Voice keybinds while the window isn't focused
             *  (electron/globalHotkeys.cjs, $lib/keybinds/globalHotkeys). */
            hotkeys?: {
                /** The DOM key codes and mouse buttons to forward, or on
                 *  Wayland the shortcuts to bind through the portal; empty
                 *  lists stop it. Resolves to the hook's status. */
                watch: (
                    codes: string[],
                    buttons: number[],
                    shortcuts: import("$lib/keybinds/globalHotkeys").PortalShortcut[],
                ) => Promise<
                    import("$lib/keybinds/globalHotkeys").GlobalHotkeyStatus
                >;
                /** Wayland, portal v2+: the desktop's shortcut editor. */
                configure: () => Promise<void>;
                /** macOS: ask for the Accessibility permission. */
                requestPermission: () => Promise<
                    import("$lib/keybinds/globalHotkeys").GlobalHotkeyStatus
                >;
                onInput: (
                    cb: (
                        ev: import("$lib/keybinds/globalHotkeys").GlobalInput,
                    ) => void,
                ) => () => void;
                onStatus: (
                    cb: (
                        s: import("$lib/keybinds/globalHotkeys").GlobalHotkeyStatus,
                    ) => void,
                ) => () => void;
            };
            /** Plugins' native code ($lib/plugins/pluginNative): open()
             *  installs (after a system consent dialog) and starts the
             *  plugin's host, whose port arrives as the window message
             *  "zam:plugin-native-port:<id>". */
            pluginNative?: {
                /** `${process.platform}-${process.arch}`, e.g. "win32-x64". */
                platform: string;
                open: (req: {
                    id: string;
                    pluginId: string;
                    owner: string;
                    repo: string;
                    sha: string;
                    path: string;
                }) => Promise<{ ok: boolean; error?: string }>;
                remove: (pluginId: string) => Promise<void>;
            };
            /** zam.frames (electron/pluginFrames.cjs): the Referer main
             *  sends and the script it runs for the window's iframes whose
             *  URL starts with a rule's prefix. */
            pluginFrames?: {
                add: (rule: {
                    id: string;
                    urlPrefixes: string[];
                    script?: string;
                    referrer?: string;
                }) => Promise<boolean>;
                remove: (id: string) => Promise<void>;
            };
            /** zam.network.fetch (electron/pluginFetch.cjs). `redirect` is
             *  where a 3xx points; it was not followed. A read without
             *  `data` is the end of the body. */
            pluginFetch?: {
                open: (req: {
                    id: number;
                    pluginId: string;
                    url: string;
                    method: string;
                    headers: [string, string][];
                    body: Uint8Array | null;
                    cache?: RequestCache;
                    /** Electron's names. An older desktop shell ignores it. */
                    priority?: "lowest" | "low" | "medium" | "highest";
                }) => Promise<{
                    ok: boolean;
                    status?: number;
                    statusText?: string;
                    headers?: [string, string][];
                    redirect?: string;
                    error?: string;
                }>;
                read: (id: number) => Promise<{
                    ok: boolean;
                    data?: Uint8Array<ArrayBuffer>;
                    error?: string;
                }>;
                cancel: (id: number) => Promise<void>;
            };
            /** zam.network (electron/pluginSockets.cjs): raw sockets. */
            pluginSockets?: {
                tcp: (req: {
                    pluginId: string;
                    host: string;
                    port: number;
                }) => Promise<{ ok: boolean; id?: number; error?: string }>;
                udp: (req: {
                    pluginId: string;
                    localHost?: string;
                    localPort?: number;
                }) => Promise<{
                    ok: boolean;
                    id?: number;
                    localPort?: number;
                    error?: string;
                }>;
                write: (
                    id: number,
                    data: Uint8Array,
                ) => Promise<{ ok: boolean; error?: string }>;
                send: (
                    id: number,
                    host: string,
                    port: number,
                    data: Uint8Array,
                ) => Promise<{ ok: boolean; error?: string }>;
                close: (id: number) => Promise<void>;
                closePlugin: (pluginId: string) => Promise<void>;
                onEvent: (
                    cb: (msg: {
                        id: number;
                        type: "data" | "message" | "close";
                        data?: Uint8Array;
                        host?: string;
                        port?: number;
                        error?: string | null;
                    }) => void,
                ) => () => void;
            };
        };
    }
}

export {};

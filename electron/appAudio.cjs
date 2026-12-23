// Per-application screen-share audio (the picker's audio choice, see
// shareAudio.cjs for what each choice means).
//
// Electron alone can only grant full system loopback, on Windows only, and
// that includes Zam's own call playback, so the others hear themselves.
// Instead:
//  - Windows 10 2004+: native/app-audio's helper captures one process tree,
//    or everything except Zam's, with WASAPI process loopback. Its PCM goes
//    over a MessagePort straight to an AudioWorklet in the page
//    (src/lib/audio/pcmStream.worklet.js), which becomes the share's audio
//    track.
//  - Linux with PipeWire: @vencord/venmic (the library Vesktop uses) links
//    the chosen applications into a virtual microphone, "vencord-screen-
//    share", which the page opens with getUserMedia. The Flatpak needs
//    --filesystem=xdg-run/pipewire-0 for it.
//  - Linux otherwise (a real PulseAudio server, or venmic can't load): each
//    playing stream is recorded with `parec --monitor-stream` and mixed here
//    (pulseAudio.cjs); the PCM takes the same way to the page as on Windows.
//    Needs pactl and parec.
//  - Anything else (macOS, older Windows) gets no backend; main.cjs falls
//    back to what Electron offers.
//
// One capture runs at a time. It stops when the page closes its port or
// asks (share-audio:stop), when the page goes away, and on quit.

const path = require("path");
const fs = require("fs");
const os = require("os");
const { spawn, execFile, execFileSync } = require("child_process");
const { MessageChannelMain } = require("electron");
const {
    windowSourceHwnd,
    groupPipewireApps,
    pipewireLinkOptions,
    parseWindowsSessions,
} = require("./shareAudio.cjs");
const {
    RATE,
    parseSinkInputs,
    groupPulseApps,
    wantedInputs,
    PcmMixer,
} = require("./pulseAudio.cjs");

const LIST_TIMEOUT_MS = 3000;
const START_TIMEOUT_MS = 5000;
const FRAME_BYTES = 8; // float32 stereo

function windowsBuild() {
    const parts = os.release().split(".");
    return Number(parts[2]) || 0;
}

function createWindowsBackend(app) {
    const helper = app.isPackaged
        ? path.join(process.resourcesPath, "zam-app-audio.exe")
        : path.join(
              app.getAppPath(),
              "native",
              "app-audio",
              "build",
              "zam-app-audio.exe",
          );
    // AUDIOCLIENT_ACTIVATION_TYPE_PROCESS_LOOPBACK arrived in build 19041.
    if (windowsBuild() < 19041 || !fs.existsSync(helper)) return null;

    let proc = null;
    let port = null;

    function stop() {
        if (port) {
            try {
                port.close();
            } catch {}
            port = null;
        }
        if (proc) {
            try {
                proc.stdin.end();
            } catch {}
            const p = proc;
            proc = null;
            // Closing stdin is the polite stop; make sure it happens.
            setTimeout(() => {
                if (p.exitCode === null) p.kill();
            }, 1000).unref?.();
        }
    }

    return {
        name: "wasapi",
        // Zam's audio comes from its own child processes (the audio
        // service), so excluding the main process's tree drops all of it.
        systemTarget: { mode: "exclude", pid: process.pid },
        windowTarget(sourceId) {
            const hwnd = windowSourceHwnd(sourceId);
            return hwnd ? { mode: "hwnd", hwnd } : null;
        },
        listApps() {
            return new Promise((resolve) => {
                execFile(
                    helper,
                    ["list", "--exclude-tree", String(process.pid)],
                    { timeout: LIST_TIMEOUT_MS, windowsHide: true },
                    (err, stdout) => {
                        if (err) {
                            console.error(
                                "app audio: list failed:",
                                err.message,
                            );
                            resolve([]);
                            return;
                        }
                        resolve(parseWindowsSessions(stdout));
                    },
                );
            });
        },
        start(target, webContents, shareId) {
            stop();
            const args =
                target.mode === "exclude"
                    ? ["capture", "--exclude", String(target.pid)]
                    : target.mode === "include"
                      ? ["capture", "--include", String(target.pid)]
                      : target.mode === "hwnd"
                        ? ["capture", "--hwnd", String(target.hwnd)]
                        : null;
            if (!args) return Promise.resolve(false);
            const child = spawn(helper, args, {
                stdio: ["pipe", "pipe", "pipe"],
                windowsHide: true,
            });
            proc = child;
            return new Promise((resolve) => {
                let settled = false;
                let stderr = "";
                const settle = (ok) => {
                    if (settled) return;
                    settled = true;
                    clearTimeout(timer);
                    if (!ok && proc === child) stop();
                    resolve(ok);
                };
                const timer = setTimeout(() => {
                    console.error("app audio: helper did not start in time");
                    settle(false);
                }, START_TIMEOUT_MS);
                child.on("error", (err) => {
                    console.error("app audio: helper failed:", err.message);
                    settle(false);
                });
                child.on("exit", (code) => {
                    if (proc === child) stop();
                    if (!settled) {
                        console.error(
                            `app audio: helper exited (${code}): ${stderr.trim()}`,
                        );
                    }
                    settle(false);
                });
                child.stdin.on("error", () => {});
                child.stderr.setEncoding("utf8");
                child.stderr.on("data", (text) => {
                    if (settled) return;
                    stderr += text;
                    if (/^ready$/m.test(stderr)) {
                        const { port1, port2 } = new MessageChannelMain();
                        port = port1;
                        // The page closing its end (share stopped, reload)
                        // ends the capture.
                        port1.on("close", () => {
                            if (port === port1) stop();
                        });
                        port1.start();
                        try {
                            webContents.postMessage(
                                "share-audio:ready",
                                { id: shareId, kind: "pcm" },
                                [port2],
                            );
                        } catch (err) {
                            console.error(
                                "app audio: port handoff failed:",
                                err,
                            );
                            settle(false);
                            return;
                        }
                        settle(true);
                    } else if (/^error:/m.test(stderr)) {
                        console.error(`app audio: ${stderr.trim()}`);
                        settle(false);
                    }
                });
                let rest = null;
                child.stdout.on("data", (chunk) => {
                    if (!port || proc !== child) return;
                    let buf = rest ? Buffer.concat([rest, chunk]) : chunk;
                    const usable = buf.length - (buf.length % FRAME_BYTES);
                    rest = usable < buf.length ? buf.subarray(usable) : null;
                    if (!usable) return;
                    // A fresh, 4-aligned ArrayBuffer for the worklet's
                    // Float32Array view.
                    const out = new ArrayBuffer(usable);
                    new Uint8Array(out).set(buf.subarray(0, usable));
                    try {
                        port.postMessage(out);
                    } catch {
                        stop();
                    }
                });
            });
        },
        stop,
    };
}

// What tells Zam's own streams apart. Chromium's PulseAudio streams carry the
// app's name and the pid and binary of the audio service process.
function linuxSelf(app) {
    return {
        pids: new Set([process.pid, ...app.getAppMetrics().map((m) => m.pid)]),
        names: new Set([app.getName()]),
        binary: path.basename(process.execPath),
    };
}

function createPipewireBackend(app) {
    let PatchBay;
    try {
        ({ PatchBay } = require("@vencord/venmic"));
    } catch (err) {
        console.log("app audio: venmic unavailable:", err.message);
        return null;
    }
    try {
        if (!PatchBay.hasPipeWire()) return null;
    } catch (err) {
        console.log("app audio: PipeWire check failed:", err.message);
        return null;
    }
    let patchbay = null;
    let linked = false;
    const bay = () => (patchbay ??= new PatchBay());

    const self = () => linuxSelf(app);

    function stop() {
        if (!linked) return;
        linked = false;
        try {
            bay().unlink();
        } catch (err) {
            console.error("app audio: unlink failed:", err.message);
        }
    }

    return {
        name: "pipewire",
        systemTarget: { mode: "pipewire", include: [] },
        // X11 window ids don't lead to PipeWire nodes, and on Wayland the
        // portal picks the window; the app list covers it.
        windowTarget: () => null,
        async listApps() {
            try {
                return groupPipewireApps(bay().list([]), self());
            } catch (err) {
                console.error("app audio: list failed:", err.message);
                return [];
            }
        },
        async start(target, webContents, shareId) {
            stop();
            if (target.mode !== "pipewire") return false;
            const include = Array.isArray(target.include) ? target.include : [];
            try {
                linked = !!bay().link(pipewireLinkOptions(include, self()));
            } catch (err) {
                console.error("app audio: link failed:", err.message);
                linked = false;
            }
            if (!linked) return false;
            try {
                webContents.send("share-audio:ready", {
                    id: shareId,
                    kind: "device",
                    label: "vencord-screen-share",
                });
            } catch (err) {
                console.error("app audio: notify failed:", err);
                stop();
                return false;
            }
            return true;
        },
        stop,
    };
}

const PULSE_TICK_MS = 10;
const PULSE_RELIST_MS = 100;

function createPulseBackend(app) {
    // pactl's output is translated; the parser reads the English one.
    const env = { ...process.env, LC_ALL: "C" };
    try {
        execFileSync("pactl", ["info"], {
            env,
            timeout: 1500,
            stdio: "ignore",
        });
        execFileSync("parec", ["--version"], {
            env,
            timeout: 1500,
            stdio: "ignore",
        });
    } catch (err) {
        console.log("app audio: PulseAudio unavailable:", err.message);
        return null;
    }

    let session = null;

    function listInputs() {
        return new Promise((resolve, reject) => {
            execFile(
                "pactl",
                ["list", "sink-inputs"],
                { env, timeout: LIST_TIMEOUT_MS, maxBuffer: 8 * 1024 * 1024 },
                (err, stdout) =>
                    err ? reject(err) : resolve(parseSinkInputs(stdout)),
            );
        });
    }

    function stop() {
        const s = session;
        if (!s) return;
        session = null;
        clearInterval(s.ticker);
        clearTimeout(s.relist);
        s.events?.kill();
        for (const p of s.recorders.values()) p.kill();
        try {
            s.port.close();
        } catch {}
    }

    // Record the streams the target covers now, and drop those that ended.
    async function sync(s) {
        const wanted = new Set(
            wantedInputs(await listInputs(), s.target, linuxSelf(app)),
        );
        if (session !== s) return;
        for (const [index, p] of s.recorders) if (!wanted.has(index)) p.kill();
        for (const index of wanted) {
            if (s.recorders.has(index)) continue;
            const p = spawn(
                "parec",
                [
                    "--raw",
                    "--format=float32le",
                    `--rate=${RATE}`,
                    "--channels=2",
                    "--latency-msec=20",
                    `--monitor-stream=${index}`,
                ],
                { env, stdio: ["ignore", "pipe", "ignore"] },
            );
            s.recorders.set(index, p);
            s.mixer.add(index);
            p.stdout.on("data", (chunk) => s.mixer.push(index, chunk));
            const ended = () => {
                if (s.recorders.get(index) !== p) return;
                s.recorders.delete(index);
                s.mixer.remove(index);
            };
            p.on("error", (err) => {
                console.error("app audio: parec failed:", err.message);
                ended();
            });
            p.on("exit", ended);
        }
    }

    function scheduleSync(s) {
        if (session !== s || s.relist) return;
        s.relist = setTimeout(() => {
            s.relist = null;
            sync(s).catch((err) =>
                console.error("app audio: list failed:", err.message),
            );
        }, PULSE_RELIST_MS);
    }

    return {
        name: "pulse",
        systemTarget: { mode: "pulse", app: null },
        windowTarget: () => null,
        async listApps() {
            try {
                return groupPulseApps(await listInputs(), linuxSelf(app));
            } catch (err) {
                console.error("app audio: list failed:", err.message);
                return [];
            }
        },
        async start(target, webContents, shareId) {
            stop();
            if (target.mode !== "pulse") return false;
            const { port1, port2 } = new MessageChannelMain();
            const s = {
                target,
                port: port1,
                mixer: new PcmMixer(),
                recorders: new Map(),
                events: null,
                relist: null,
                ticker: null,
            };
            session = s;
            // Before the first list, so no stream falls in between.
            s.events = spawn("pactl", ["subscribe"], {
                env,
                stdio: ["ignore", "pipe", "ignore"],
            });
            s.events.on("error", (err) =>
                console.error("app audio: subscribe failed:", err.message),
            );
            s.events.stdout.setEncoding("utf8");
            s.events.stdout.on("data", (text) => {
                // "change" too: a stream may get its name, or move to
                // another output (which ends its recording), later.
                if (text.includes("sink-input")) scheduleSync(s);
            });
            try {
                await sync(s);
                if (session !== s) return false;
                // The page closing its end (share stopped, reload) ends it.
                port1.on("close", () => {
                    if (session === s) stop();
                });
                port1.start();
                webContents.postMessage(
                    "share-audio:ready",
                    { id: shareId, kind: "pcm" },
                    [port2],
                );
            } catch (err) {
                console.error("app audio: capture failed:", err.message);
                if (session === s) stop();
                return false;
            }
            // Paced by the clock, not by the ticks, which run late.
            const began = performance.now();
            let sent = 0;
            s.ticker = setInterval(() => {
                const due = Math.floor(
                    ((performance.now() - began) * RATE) / 1000,
                );
                // After a long stall, skip ahead rather than catch up.
                if (due - sent > RATE / 5) sent = due - RATE / 100;
                if (due <= sent) return;
                const pcm = s.mixer.pull(due - sent);
                sent = due;
                try {
                    port1.postMessage(pcm.buffer);
                } catch {
                    if (session === s) stop();
                }
            }, PULSE_TICK_MS);
            return true;
        },
        stop,
    };
}

function createAppAudio(app) {
    let backend;
    const get = () => {
        if (backend === undefined) {
            backend = null;
            try {
                if (process.platform === "win32") {
                    backend = createWindowsBackend(app);
                } else if (process.platform === "linux") {
                    backend =
                        createPipewireBackend(app) ?? createPulseBackend(app);
                }
            } catch (err) {
                console.error("app audio: backend setup failed:", err);
                backend = null;
            }
        }
        // Looked for again at the next share: on Linux the sound server may
        // simply not have been running yet.
        if (!backend && process.platform === "linux") {
            backend = undefined;
            return null;
        }
        return backend;
    };
    return {
        get backend() {
            return get();
        },
        stop() {
            try {
                backend?.stop();
            } catch (err) {
                console.error("app audio: stop failed:", err);
            }
        },
    };
}

module.exports = { createAppAudio };

// Raise the OS scheduling priority of the processes a call runs through while
// one is connected, so heavy system load (a game, a build) takes CPU from
// something else first. Chromium already runs its audio output thread at a
// real-time priority, but capture processing (the mic chain's AudioWorklet in
// the renderer) and WebRTC's encode/network threads run at normal priority.
//
// The GPU process is raised ONLY while hardware video encoding is active
// (`includeGpu: true`): raising it during audio-only voice calls starves
// explorer.exe / DWM on Windows for zero voice-audio benefit (voice uses only
// AudioService, NetworkService, and the renderer's AudioWorklet).
//
// Windows: ABOVE_NORMAL priority class, no rights needed. Linux/macOS: a
// negative nice value, which an unprivileged process isn't allowed (EACCES);
// that is expected, and every thread of those processes is raised one by one
// through the xdg-desktop-portal Realtime portal instead, which works from
// inside the Flatpak (portalRealtime.cjs). (setpriority on a pid only reaches
// that process's main thread on Linux, never the AudioWorklet's.) Processes
// are put back when the call ends.
const fs = require("fs");
const os = require("os");

const RAISED = os.constants.priority.PRIORITY_ABOVE_NORMAL;

// Utility processes worth raising, by Chromium service name.
const SERVICES = new Set([
    "audio.mojom.AudioService",
    "network.mojom.NetworkService",
]);

function collectPidsFromMetrics(
    metrics,
    webContents,
    { includeGpu = false } = {},
) {
    const pids = new Set();
    const renderer = webContents?.getOSProcessId?.();
    if (renderer) pids.add(renderer);
    for (const m of metrics) {
        if (
            (includeGpu && m.type === "GPU") ||
            (m.type === "Utility" && SERVICES.has(m.serviceName))
        ) {
            pids.add(m.pid);
        }
    }
    return pids;
}

function callProcessPids(app, webContents, { includeGpu = false } = {}) {
    return collectPidsFromMetrics(app.getAppMetrics(), webContents, {
        includeGpu,
    });
}

function liveProcessPids(metrics, webContents) {
    const live = new Set();
    const renderer = webContents?.getOSProcessId?.();
    if (renderer) live.add(renderer);
    for (const m of metrics) {
        if (m && m.pid) live.add(m.pid);
    }
    return live;
}

const THREAD_SCAN_MS = 3000;

/** Every thread of `pid` (Linux only). Not picked by name: the one that
 *  matters is the AudioWorklet's (the mic chain's noise suppression), and
 *  Chromium's name for it isn't something to guess at. */
function processThreads(pid, procRoot = "/proc") {
    const found = [];
    let tids = [];
    try {
        tids = fs.readdirSync(`${procRoot}/${pid}/task`);
    } catch {
        return found;
    }
    for (const t of tids) {
        try {
            const name = fs
                .readFileSync(`${procRoot}/${pid}/task/${t}/comm`, "utf8")
                .trim();
            found.push({ pid, tid: Number(t), name });
        } catch {
            /* thread gone */
        }
    }
    return found;
}

function createCallPriority(
    app,
    {
        boostThreads,
        procRoot,
        getPriority = os.getPriority,
        setPriority = os.setPriority,
    } = {},
) {
    // pid -> priority it had before we raised it.
    const raised = new Map();
    let warned = false;
    // A whole process can't be raised (Linux without CAP_SYS_NICE, which is
    // always the case in the Flatpak): raise its threads through the
    // Realtime portal instead.
    let threadsNeeded = false;
    let portalWorks = true;
    const boosted = new Set(); // "pid:tid"
    let scanTimer = null;
    let target = null;
    let currentIncludeGpu = false;

    function pruneDeadPids(live) {
        for (const pid of [...raised.keys()]) {
            if (!live.has(pid)) raised.delete(pid);
        }
    }

    function applyPriorities(webContents, { includeGpu = false } = {}) {
        const metrics = app.getAppMetrics();
        const live = liveProcessPids(metrics, webContents);
        pruneDeadPids(live);

        const desired = collectPidsFromMetrics(metrics, webContents, {
            includeGpu,
        });

        // Lower processes that were previously raised but are no longer
        // desired (e.g. GPU process when hardware encoding turns off).
        for (const [pid, before] of [...raised.entries()]) {
            if (desired.has(pid)) continue;
            raised.delete(pid);
            try {
                setPriority(pid, before);
            } catch {
                /* process gone */
            }
        }

        for (const pid of desired) {
            if (raised.has(pid)) continue;
            try {
                const before = getPriority(pid);
                if (before <= RAISED) continue; // already at least as high
                setPriority(pid, RAISED);
                raised.set(pid, before);
            } catch (err) {
                threadsNeeded = true;
                if (!warned) {
                    warned = true;
                    console.log(
                        `Call priority not raised (${err.code || err.message}); trying its threads`,
                    );
                }
            }
        }
    }

    // The worklet thread only exists once the mic chain has loaded its
    // module, after the call connects, so keep looking for new threads.
    async function scanThreads() {
        if (!threadsNeeded || !portalWorks || !target) return;
        const fresh = [];
        for (const pid of callProcessPids(app, target, {
            includeGpu: currentIncludeGpu,
        }))
            for (const t of processThreads(pid, procRoot))
                if (!boosted.has(`${t.pid}:${t.tid}`)) fresh.push(t);
        if (!fresh.length) return;
        for (const t of fresh) boosted.add(`${t.pid}:${t.tid}`);
        try {
            const res = await (
                boostThreads ||
                require("./portalRealtime.cjs").makeThreadsHighPriority
            )(fresh);
            const names = new Map(fresh.map((t) => [t.tid, t.name]));
            console.log(
                `Call priority: ${res.ok.length} threads at nice ${res.niceLevel}, ${res.failed.length} refused`,
            );
            for (const f of res.failed.slice(0, 5))
                console.log(
                    `Call priority: ${names.get(f.tid)} (${f.tid}) refused: ${f.error}`,
                );
        } catch (err) {
            portalWorks = false;
            console.log(`Call priority: no Realtime portal (${err.message})`);
        }
    }

    function startScanning(webContents) {
        target = webContents;
        if (scanTimer || !threadsNeeded || process.platform !== "linux") return;
        void scanThreads();
        scanTimer = setInterval(() => void scanThreads(), THREAD_SCAN_MS);
        scanTimer.unref?.();
    }

    function restore() {
        clearInterval(scanTimer);
        scanTimer = null;
        let live = null;
        try {
            live = liveProcessPids(app.getAppMetrics(), target);
        } catch {
            /* app shutting down: try restoring everything */
        }
        target = null;
        currentIncludeGpu = false;
        // Threads keep their level: a Realtime portal grant can't be taken
        // back the way a process's can, and they stop with the call anyway.
        boosted.clear();
        threadsNeeded = false;
        portalWorks = true;
        if (live) pruneDeadPids(live);
        for (const [pid, before] of raised) {
            try {
                setPriority(pid, before);
            } catch {
                /* process gone */
            }
        }
        raised.clear();
    }

    return {
        set(active, webContents, { includeGpu = false } = {}) {
            if (active) {
                currentIncludeGpu = !!includeGpu;
                target = webContents;
                applyPriorities(webContents, {
                    includeGpu: currentIncludeGpu,
                });
                startScanning(webContents);
            } else {
                restore();
            }
        },
        restore,
        // Exposed for unit tests.
        _raised: raised,
    };
}

module.exports = { createCallPriority, callProcessPids, processThreads };

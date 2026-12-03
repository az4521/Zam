// Watchdog for runaway Chromium GPU and input-hook utility process memory.
//
// Under heavy GPU contention (e.g. a fullscreen game), Chromium's GPU process
// can leak committed/working-set memory into multi-GB territory; recycling it
// via repaintGpu() reclaims that memory while keeping active voice calls alive.
//
// Independently, uiohook-napi pushes every OS mouse-move event at
// THREAD_PRIORITY_TIME_CRITICAL into an unbounded N-API TSFN queue. With a
// high-polling gaming mouse (1000-8000 Hz), a starved "Zam input hook" utility
// process can accumulate hundreds of MB; recycling the utility child drops the
// backlog and restores normal memory use.

const GPU_HIDDEN_LIMIT_KB = 1536 * 1024; // 1.5 GB while hidden / occluded
const GPU_VISIBLE_LIMIT_KB = 2048 * 1024; // 2.0 GB while visible
const GPU_COOLDOWN_MS = 120_000; // 2 minutes between emergency recycles
const GPU_LOOP_COUNT = 2;
const GPU_LOOP_WINDOW_MS = 10 * 60_000; // 10 minutes

const INPUT_HOOK_SERVICE_NAME = "Zam input hook";
const INPUT_HOOK_LIMIT_KB = 256 * 1024; // 256 MB
const INPUT_HOOK_COOLDOWN_MS = 60_000; // 1 minute

/** Committed memory (privateBytes) in KB, falling back to workingSetSize. */
function processMemoryKb(metric) {
    const mem = metric?.memory;
    if (!mem) return 0;
    if (
        typeof mem.privateBytes === "number" &&
        Number.isFinite(mem.privateBytes) &&
        mem.privateBytes > 0
    ) {
        return mem.privateBytes;
    }
    if (
        typeof mem.workingSetSize === "number" &&
        Number.isFinite(mem.workingSetSize) &&
        mem.workingSetSize > 0
    ) {
        return mem.workingSetSize;
    }
    return 0;
}

/** Compact one-line summary of app.getAppMetrics() memory for main.log. */
function formatMemoryBreakdown(metrics) {
    if (!Array.isArray(metrics) || !metrics.length) return "(no metrics)";
    return metrics
        .filter(Boolean)
        .map((m) => {
            const label = m.serviceName ? `${m.type}:${m.serviceName}` : m.type;
            const priv =
                typeof m.memory?.privateBytes === "number"
                    ? `${Math.round(m.memory.privateBytes / 1024)}MB`
                    : "-";
            const ws =
                typeof m.memory?.workingSetSize === "number"
                    ? `${Math.round(m.memory.workingSetSize / 1024)}MB`
                    : "-";
            return `${label}(pid=${m.pid},priv=${priv},ws=${ws})`;
        })
        .join(" ");
}

function createMemoryGuard({
    gpuHiddenLimitKb = GPU_HIDDEN_LIMIT_KB,
    gpuVisibleLimitKb = GPU_VISIBLE_LIMIT_KB,
    gpuCooldownMs = GPU_COOLDOWN_MS,
    gpuLoopCount = GPU_LOOP_COUNT,
    gpuLoopWindowMs = GPU_LOOP_WINDOW_MS,
    inputHookServiceName = INPUT_HOOK_SERVICE_NAME,
    inputHookLimitKb = INPUT_HOOK_LIMIT_KB,
    inputHookCooldownMs = INPUT_HOOK_COOLDOWN_MS,
} = {}) {
    let lastGpuRecycleAt = -Infinity;
    const gpuRecycleTimes = [];
    let lastInputHookRecycleAt = -Infinity;

    function evaluate({
        metrics,
        now = Date.now(),
        outOfSight = false,
        hardwareEncoding = false,
        hardwareAcceleration = true,
    } = {}) {
        const list = Array.isArray(metrics) ? metrics : [];
        const gpu = list.find((m) => m && m.type === "GPU") ?? null;
        const gpuMemoryKb = processMemoryKb(gpu);
        const gpuLimitKb = outOfSight ? gpuHiddenLimitKb : gpuVisibleLimitKb;

        let recycleGpu = false;
        let notifyCrashLoop = false;
        let disableGpuNextRun = false;

        if (
            hardwareAcceleration &&
            !hardwareEncoding &&
            gpu &&
            gpuMemoryKb >= gpuLimitKb &&
            now - lastGpuRecycleAt >= gpuCooldownMs
        ) {
            recycleGpu = true;
            lastGpuRecycleAt = now;
            while (
                gpuRecycleTimes.length &&
                gpuRecycleTimes[0] < now - gpuLoopWindowMs
            ) {
                gpuRecycleTimes.shift();
            }
            gpuRecycleTimes.push(now);
            if (gpuRecycleTimes.length >= gpuLoopCount) {
                notifyCrashLoop = true;
                disableGpuNextRun = true;
            }
        }

        const hook =
            list.find(
                (m) =>
                    m &&
                    m.type === "Utility" &&
                    m.serviceName === inputHookServiceName,
            ) ?? null;
        const inputHookMemoryKb = processMemoryKb(hook);
        let recycleInputHook = false;

        if (
            hook &&
            inputHookMemoryKb >= inputHookLimitKb &&
            now - lastInputHookRecycleAt >= inputHookCooldownMs
        ) {
            recycleInputHook = true;
            lastInputHookRecycleAt = now;
        }

        return {
            recycleGpu,
            gpuMemoryKb,
            gpuLimitKb,
            gpuPid: gpu?.pid ?? null,
            notifyCrashLoop,
            disableGpuNextRun,
            recycleInputHook,
            inputHookMemoryKb,
            inputHookLimitKb,
            inputHookPid: hook?.pid ?? null,
        };
    }

    function reset() {
        lastGpuRecycleAt = -Infinity;
        gpuRecycleTimes.length = 0;
        lastInputHookRecycleAt = -Infinity;
    }

    return { evaluate, reset };
}

module.exports = {
    GPU_HIDDEN_LIMIT_KB,
    GPU_VISIBLE_LIMIT_KB,
    GPU_COOLDOWN_MS,
    GPU_LOOP_COUNT,
    GPU_LOOP_WINDOW_MS,
    INPUT_HOOK_SERVICE_NAME,
    INPUT_HOOK_LIMIT_KB,
    INPUT_HOOK_COOLDOWN_MS,
    processMemoryKb,
    formatMemoryBreakdown,
    createMemoryGuard,
};

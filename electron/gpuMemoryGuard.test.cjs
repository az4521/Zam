// Run with: node --test electron/gpuMemoryGuard.test.cjs

const test = require("node:test");
const assert = require("node:assert/strict");
const {
    GPU_HIDDEN_LIMIT_KB,
    GPU_VISIBLE_LIMIT_KB,
    GPU_COOLDOWN_MS,
    GPU_LOOP_WINDOW_MS,
    INPUT_HOOK_SERVICE_NAME,
    INPUT_HOOK_LIMIT_KB,
    INPUT_HOOK_COOLDOWN_MS,
    processMemoryKb,
    formatMemoryBreakdown,
    createMemoryGuard,
} = require("./gpuMemoryGuard.cjs");

const MB = 1024;

function gpuMetric(privateBytes, workingSetSize = privateBytes, pid = 100) {
    return { type: "GPU", pid, memory: { privateBytes, workingSetSize } };
}

function hookMetric(privateBytes, workingSetSize = privateBytes, pid = 200) {
    return {
        type: "Utility",
        serviceName: INPUT_HOOK_SERVICE_NAME,
        pid,
        memory: { privateBytes, workingSetSize },
    };
}

test("processMemoryKb prefers privateBytes and falls back to workingSetSize", () => {
    assert.equal(
        processMemoryKb({ memory: { privateBytes: 500, workingSetSize: 900 } }),
        500,
    );
    assert.equal(processMemoryKb({ memory: { workingSetSize: 900 } }), 900);
    assert.equal(
        processMemoryKb({ memory: { privateBytes: 0, workingSetSize: 900 } }),
        900,
    );
    assert.equal(processMemoryKb(null), 0);
    assert.equal(processMemoryKb({}), 0);
});

test("formatMemoryBreakdown formats metrics concisely", () => {
    const out = formatMemoryBreakdown([
        gpuMetric(1600 * MB, 1800 * MB, 42),
        hookMetric(300 * MB, 310 * MB, 99),
    ]);
    assert.match(out, /GPU\(pid=42,priv=1600MB,ws=1800MB\)/);
    assert.match(out, /Utility:Zam input hook\(pid=99,priv=300MB,ws=310MB\)/);
    assert.equal(formatMemoryBreakdown([]), "(no metrics)");
});

test("recycles runaway GPU at 1.5 GB when hidden and 2.0 GB when visible", () => {
    const guard = createMemoryGuard();
    const t0 = 1_000_000;

    // Below hidden limit (1.5 GB) -> no action.
    let res = guard.evaluate({
        metrics: [gpuMetric(GPU_HIDDEN_LIMIT_KB - 1)],
        now: t0,
        outOfSight: true,
    });
    assert.equal(res.recycleGpu, false);

    // At 1.6 GB while visible (below 2.0 GB visible limit) -> no action.
    res = guard.evaluate({
        metrics: [gpuMetric(1600 * MB)],
        now: t0,
        outOfSight: false,
    });
    assert.equal(res.recycleGpu, false);

    // At 1.5 GB while hidden -> recycle.
    res = guard.evaluate({
        metrics: [gpuMetric(GPU_HIDDEN_LIMIT_KB)],
        now: t0,
        outOfSight: true,
    });
    assert.equal(res.recycleGpu, true);
    assert.equal(res.notifyCrashLoop, false);
    assert.equal(res.disableGpuNextRun, false);

    // Visible at 2.0 GB after cooldown -> recycle + escalates (2nd in 10 min).
    res = guard.evaluate({
        metrics: [gpuMetric(GPU_VISIBLE_LIMIT_KB)],
        now: t0 + GPU_COOLDOWN_MS,
        outOfSight: false,
    });
    assert.equal(res.recycleGpu, true);
    assert.equal(res.notifyCrashLoop, true);
    assert.equal(res.disableGpuNextRun, true);
});

test("skips GPU recycle while hardwareEncoding is active or hardwareAcceleration is off", () => {
    const guard = createMemoryGuard();
    const huge = [gpuMetric(3000 * MB), hookMetric(300 * MB)];

    const whileEncoding = guard.evaluate({
        metrics: huge,
        now: 1_000_000,
        outOfSight: true,
        hardwareEncoding: true,
    });
    assert.equal(whileEncoding.recycleGpu, false);
    assert.equal(whileEncoding.recycleInputHook, true);

    const noHwAccel = guard.evaluate({
        metrics: huge,
        now: 1_000_000 + INPUT_HOOK_COOLDOWN_MS,
        outOfSight: true,
        hardwareAcceleration: false,
    });
    assert.equal(noHwAccel.recycleGpu, false);
    assert.equal(noHwAccel.recycleInputHook, true);
});

test("GPU cooldown blocks thrashing and 10-minute window expires old recycles", () => {
    const guard = createMemoryGuard();
    const t0 = 1_000_000;

    const first = guard.evaluate({
        metrics: [gpuMetric(2500 * MB)],
        now: t0,
        outOfSight: true,
    });
    assert.equal(first.recycleGpu, true);
    assert.equal(first.notifyCrashLoop, false);

    // Within cooldown -> blocked.
    const tooSoon = guard.evaluate({
        metrics: [gpuMetric(2500 * MB)],
        now: t0 + GPU_COOLDOWN_MS - 1,
        outOfSight: true,
    });
    assert.equal(tooSoon.recycleGpu, false);

    // After the 10-minute loop window -> recycles without crash-loop escalation.
    const muchLater = guard.evaluate({
        metrics: [gpuMetric(2500 * MB)],
        now: t0 + GPU_LOOP_WINDOW_MS + 1,
        outOfSight: true,
    });
    assert.equal(muchLater.recycleGpu, true);
    assert.equal(muchLater.notifyCrashLoop, false);
    assert.equal(muchLater.disableGpuNextRun, false);
});

test("recycles runaway Zam input hook utility process with 60s cooldown", () => {
    const guard = createMemoryGuard();
    const t0 = 5_000_000;

    // Unrelated utility process above 256 MB is ignored.
    const otherUtil = guard.evaluate({
        metrics: [
            {
                type: "Utility",
                serviceName: "network.mojom.NetworkService",
                pid: 300,
                memory: { privateBytes: 512 * MB },
            },
        ],
        now: t0,
    });
    assert.equal(otherUtil.recycleInputHook, false);

    // Input hook below 256 MB -> ignored.
    const normal = guard.evaluate({
        metrics: [hookMetric(INPUT_HOOK_LIMIT_KB - 1)],
        now: t0,
    });
    assert.equal(normal.recycleInputHook, false);

    // Input hook at 256 MB (using workingSetSize fallback) -> recycled.
    const runaway = guard.evaluate({
        metrics: [
            {
                type: "Utility",
                serviceName: INPUT_HOOK_SERVICE_NAME,
                pid: 201,
                memory: { workingSetSize: INPUT_HOOK_LIMIT_KB },
            },
        ],
        now: t0,
    });
    assert.equal(runaway.recycleInputHook, true);
    assert.equal(runaway.inputHookPid, 201);

    // Within 60s cooldown -> skipped.
    const cooled = guard.evaluate({
        metrics: [hookMetric(400 * MB)],
        now: t0 + INPUT_HOOK_COOLDOWN_MS - 1,
    });
    assert.equal(cooled.recycleInputHook, false);

    // After 60s cooldown -> recycled again.
    const again = guard.evaluate({
        metrics: [hookMetric(400 * MB)],
        now: t0 + INPUT_HOOK_COOLDOWN_MS,
    });
    assert.equal(again.recycleInputHook, true);
});

test("reset clears GPU and input hook cooldowns and history", () => {
    const guard = createMemoryGuard();
    const t0 = 1_000_000;
    const metrics = [gpuMetric(2500 * MB), hookMetric(300 * MB)];

    const first = guard.evaluate({ metrics, now: t0, outOfSight: true });
    assert.equal(first.recycleGpu, true);
    assert.equal(first.recycleInputHook, true);

    guard.reset();

    const afterReset = guard.evaluate({
        metrics,
        now: t0 + 1000,
        outOfSight: true,
    });
    assert.equal(afterReset.recycleGpu, true);
    assert.equal(afterReset.notifyCrashLoop, false);
    assert.equal(afterReset.recycleInputHook, true);
});

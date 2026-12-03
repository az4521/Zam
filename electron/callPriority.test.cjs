// Run with: node --test electron/callPriority.test.cjs

const test = require("node:test");
const assert = require("node:assert/strict");
const os = require("os");
const { createCallPriority, callProcessPids } = require("./callPriority.cjs");

const NORMAL = os.constants.priority.PRIORITY_NORMAL;
const ABOVE = os.constants.priority.PRIORITY_ABOVE_NORMAL;
const HIGH = os.constants.priority.PRIORITY_HIGH;

function makeFixture(initialMetrics, rendererPid = 10) {
    let metrics = [...initialMetrics];
    const priorities = new Map();
    const setCalls = [];
    priorities.set(rendererPid, NORMAL);
    for (const m of metrics) priorities.set(m.pid, NORMAL);

    const app = { getAppMetrics: () => metrics };
    const webContents = { getOSProcessId: () => rendererPid };
    const cp = createCallPriority(app, {
        getPriority: (pid) => {
            if (!priorities.has(pid)) throw new Error(`ESRCH ${pid}`);
            return priorities.get(pid);
        },
        setPriority: (pid, prio) => {
            setCalls.push({ pid, prio });
            if (!priorities.has(pid)) throw new Error(`ESRCH ${pid}`);
            priorities.set(pid, prio);
        },
    });
    return {
        app,
        webContents,
        cp,
        priorities,
        setCalls,
        setMetrics(next) {
            metrics = [...next];
            for (const m of metrics) {
                if (!priorities.has(m.pid)) priorities.set(m.pid, NORMAL);
            }
        },
    };
}

const BASE_METRICS = [
    { type: "GPU", pid: 20 },
    { type: "Utility", serviceName: "audio.mojom.AudioService", pid: 30 },
    { type: "Utility", serviceName: "network.mojom.NetworkService", pid: 40 },
    { type: "Utility", serviceName: "Zam input hook", pid: 50 },
    {
        type: "Utility",
        serviceName: "video_capture.mojom.VideoCaptureService",
        pid: 60,
    },
];

test("callProcessPids omits GPU by default and includes it only with includeGpu: true", () => {
    const app = { getAppMetrics: () => BASE_METRICS };
    const wc = { getOSProcessId: () => 10 };

    const audioOnly = callProcessPids(app, wc);
    assert.deepEqual(
        [...audioOnly].sort((a, b) => a - b),
        [10, 30, 40],
    );

    const withGpu = callProcessPids(app, wc, { includeGpu: true });
    assert.deepEqual(
        [...withGpu].sort((a, b) => a - b),
        [10, 20, 30, 40],
    );
});

test("audio-only call does not raise GPU priority; toggling includeGpu raises and restores GPU", () => {
    const { cp, webContents, priorities } = makeFixture(BASE_METRICS);

    // Start audio-only call.
    cp.set(true, webContents);
    assert.equal(priorities.get(10), ABOVE);
    assert.equal(priorities.get(30), ABOVE);
    assert.equal(priorities.get(40), ABOVE);
    assert.equal(priorities.get(20), NORMAL); // GPU untouched
    assert.equal(priorities.get(50), NORMAL); // input hook untouched

    // Turn on hardware video encoding -> GPU raised.
    cp.set(true, webContents, { includeGpu: true });
    assert.equal(priorities.get(20), ABOVE);
    assert.equal(cp._raised.has(20), true);

    // Turn off hardware video encoding while call stays active -> GPU restored to NORMAL.
    cp.set(true, webContents, { includeGpu: false });
    assert.equal(priorities.get(20), NORMAL);
    assert.equal(cp._raised.has(20), false);
    assert.equal(priorities.get(10), ABOVE);
    assert.equal(priorities.get(30), ABOVE);
    assert.equal(priorities.get(40), ABOVE);

    // End call -> everything restored.
    cp.set(false, webContents);
    assert.equal(priorities.get(10), NORMAL);
    assert.equal(priorities.get(30), NORMAL);
    assert.equal(priorities.get(40), NORMAL);
    assert.equal(cp._raised.size, 0);
});

test("prunes dead PIDs from raised Map when processes crash and restart", () => {
    const { cp, webContents, priorities, setCalls, setMetrics } =
        makeFixture(BASE_METRICS);

    cp.set(true, webContents, { includeGpu: true });
    assert.equal(cp._raised.has(20), true);
    assert.equal(cp._raised.has(30), true);

    // GPU (20) crashed and respawned as pid 21; AudioService (30) respawned as pid 31.
    priorities.delete(20);
    priorities.delete(30);
    setMetrics([
        { type: "GPU", pid: 21 },
        { type: "Utility", serviceName: "audio.mojom.AudioService", pid: 31 },
        {
            type: "Utility",
            serviceName: "network.mojom.NetworkService",
            pid: 40,
        },
    ]);
    setCalls.length = 0;

    // Updating while active prunes dead pids 20 & 30 without calling setPriority on them,
    // and raises the new AudioService (31) while keeping new GPU (21) at NORMAL.
    cp.set(true, webContents, { includeGpu: false });
    assert.equal(cp._raised.has(20), false);
    assert.equal(cp._raised.has(30), false);
    assert.equal(cp._raised.has(31), true);
    assert.equal(priorities.get(31), ABOVE);
    assert.equal(priorities.get(21), NORMAL);
    assert.equal(
        setCalls.some((c) => c.pid === 20 || c.pid === 30),
        false,
    );

    // Also verify restore() skips any newly dead PID.
    priorities.delete(40);
    setMetrics([
        { type: "GPU", pid: 21 },
        { type: "Utility", serviceName: "audio.mojom.AudioService", pid: 31 },
    ]);
    setCalls.length = 0;
    cp.restore();
    assert.equal(
        setCalls.some((c) => c.pid === 40),
        false,
    );
    assert.equal(priorities.get(10), NORMAL);
    assert.equal(priorities.get(31), NORMAL);
    assert.equal(cp._raised.size, 0);
});

test("leaves processes that are already higher than ABOVE_NORMAL untouched", () => {
    const { cp, webContents, priorities } = makeFixture(BASE_METRICS);
    priorities.set(30, HIGH);

    cp.set(true, webContents);
    assert.equal(priorities.get(30), HIGH);
    assert.equal(cp._raised.has(30), false);

    cp.restore();
    assert.equal(priorities.get(30), HIGH);
});

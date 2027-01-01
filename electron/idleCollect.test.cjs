// Run with: node --test electron/idleCollect.test.cjs

const test = require("node:test");
const assert = require("node:assert/strict");
const {
    IDLE_MS,
    MIN_GROWTH_BYTES,
    idleInSight,
    heapBytes,
    worthCollecting,
} = require("./idleCollect.cjs");

const idle = {
    outOfSight: false,
    callActive: false,
    videoPlaying: false,
    systemIdleMs: 0,
    unfocusedMs: IDLE_MS,
};

test("a window left unfocused, or an untouched computer, is idle", () => {
    assert.equal(idleInSight(idle), true);
    assert.equal(
        idleInSight({ ...idle, unfocusedMs: null, systemIdleMs: IDLE_MS }),
        true,
    );
});

test("a focused window in use, or one just left, is not", () => {
    assert.equal(idleInSight({ ...idle, unfocusedMs: null }), false);
    assert.equal(idleInSight({ ...idle, unfocusedMs: IDLE_MS - 1 }), false);
});

test("calls, videos and hidden windows are left alone", () => {
    for (const key of ["outOfSight", "callActive", "videoPlaying"]) {
        assert.equal(idleInSight({ ...idle, [key]: true }), false, key);
    }
});

test("collects at first, then only after enough growth", () => {
    assert.equal(worthCollecting(1, null), true);
    assert.equal(worthCollecting(100 + MIN_GROWTH_BYTES - 1, 100), false);
    assert.equal(worthCollecting(100 + MIN_GROWTH_BYTES, 100), true);
});

test("counts V8's and Blink's heaps", () => {
    assert.equal(heapBytes({ usedSize: 3, embedderHeapUsedSize: 4 }), 7);
    assert.equal(heapBytes(undefined), 0);
});

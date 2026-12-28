const test = require("node:test");
const assert = require("node:assert/strict");
const { webnnReachesNpus, findNpu } = require("./webnn.cjs");

const sys = (platform, arch, release, env = {}) => ({
    platform,
    arch,
    release,
    env,
});
const WIN11 = sys("win32", "x64", "10.0.26100");
const never = () => assert.fail("should not look for devices");

test("knows which systems' WebNN reaches NPUs", () => {
    const on = (...a) => webnnReachesNpus(sys(...a));
    assert.equal(on("win32", "x64", "10.0.26100"), true);
    assert.equal(on("win32", "x64", "10.0.22631"), false);
    assert.equal(on("win32", "x64", "10.0.19044"), false);
    assert.equal(on("darwin", "arm64", "23.4.0"), true);
    assert.equal(on("darwin", "arm64", "23.3.0"), false);
    assert.equal(on("darwin", "x64", "25.0.0"), false);
    assert.equal(on("linux", "x64", "6.12.0"), false);
});

test("Windows needs a working NPU device", async () => {
    const out =
        (stdout, err = null) =>
        (_f, _a, _o, cb) =>
            cb(err, stdout);
    assert.equal(
        await findNpu(WIN11, out("Intel(R) AI Boost\r\n")),
        "Intel(R) AI Boost",
    );
    assert.equal(await findNpu(WIN11, out("\r\n", new Error("exit 1"))), null);
    assert.equal(await findNpu(WIN11, out(undefined, new Error("x"))), null);
});

test("doesn't look for devices where WebNN can't use them", async () => {
    assert.equal(await findNpu(sys("win32", "x64", "10.0.19044"), never), null);
    assert.equal(await findNpu(sys("linux", "x64", "6.12.0"), never), null);
    assert.equal(
        await findNpu(sys("darwin", "arm64", "24.0.0"), never),
        "Apple Neural Engine",
    );
});

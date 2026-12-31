// Run with: node --test electron/gpuDebug.test.cjs

const { afterEach, beforeEach, describe, it, mock } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const {
    DEFINITIONS,
    cleanLog,
    createGpuDebug,
    parseEnv,
    parseSwitches,
    resolveOptions,
    sanitizeOptions,
} = require("./gpuDebug.cjs");

const expect = (actual, message) => ({
    toEqual: (v) => assert.deepEqual(actual, v, message),
    toBe: (v) => assert.equal(actual, v, message),
    toBeGreaterThan: (v) => assert.ok(actual > v, message),
});

describe("options", () => {
    it("resolves every value of every option", () => {
        for (const def of DEFINITIONS) {
            for (const v of def.values ?? []) {
                const r = resolveOptions(
                    { [def.id]: v },
                    def.platform ?? "linux",
                    true,
                );
                expect(
                    Object.keys(r.env).length +
                        r.switches.length +
                        r.enable.length +
                        r.disable.length +
                        Number(r.keepAfterCrash),
                    `${def.id}=${v}`,
                ).toBeGreaterThan(0);
            }
        }
    });

    it("turns on the layer's part of the relabelled 10-bit mode", () => {
        expect(
            resolveOptions({ NVD_10BIT: "relabel" }, "linux", true).env,
        ).toEqual({
            NVD_10BIT: "relabel",
            ZAM_VK_P010_AS_NV12: "1",
            ZAM_VK_LAYER: "1",
        });
    });

    it("drops unknown options, bad values and what the platform lacks", () => {
        expect(
            sanitizeOptions(
                {
                    NVD_10BIT: "p010",
                    Vulkan: "maybe",
                    nope: "on",
                    "use-angle": "gl",
                },
                "win32",
                false,
            ),
        ).toEqual({ "use-angle": "gl" });
        expect(sanitizeOptions(null, "linux", true)).toEqual({});
    });

    it("lets typed variables win over the lists", () => {
        const r = resolveOptions(
            {
                NVD_LINEAR: "on",
                extraEnv: "NVD_LINEAR=0 NVD_GPU=1",
                extraFeatures: "Foo, Bar;rm Baz",
                extraDisabledFeatures: "Qux",
            },
            "linux",
            true,
        );
        expect(r.env).toEqual({ NVD_LINEAR: "0", NVD_GPU: "1" });
        expect(r.enable).toEqual(["Foo", "Baz"]);
        expect(r.disable).toEqual(["Qux"]);
    });
});

describe("free text", () => {
    it("takes no variable that loads code or names a file", () => {
        expect(
            parseEnv(
                "LD_PRELOAD=x LIBVA_DRIVERS_PATH=/tmp VK_ICD_FILENAMES=/x NVD_LOG=/etc/x PATH=. NVD_STATS=1 =3 x",
            ),
        ).toEqual({ NVD_STATS: "1" });
    });

    it("takes only graphics and video switches", () => {
        expect(
            parseSwitches(
                "--no-sandbox --gpu-launcher=sh --renderer-cmd-prefix=sh --remote-debugging-port=1 " +
                    "--disable-web-security --log-file=/x --js-flags=x --enable-zero-copy use-gl=egl --vmodule=*/media/*=2",
            ),
        ).toEqual([
            ["enable-zero-copy", ""],
            ["use-gl", "egl"],
            ["vmodule", "*/media/*=2"],
        ]);
    });
});

describe("cleanLog", () => {
    it("leaves out the page console, tokens and the home folder", () => {
        expect(
            cleanLog(
                "[1:INFO:CONSOLE(1)] secret\n[1:INFO:CONSOLE:5] secret\n/home/me/x ?access_token=abc&y=1",
                "/home/me",
            ),
        ).toBe("~/x ?access_token=***&y=1");
    });
});

describe("createGpuDebug", () => {
    let dir;
    let prefs;
    const make = (over = {}) =>
        createGpuDebug({
            dir,
            platform: "linux",
            flatpak: true,
            env: {},
            home: "",
            readPrefs: () => prefs,
            writePrefs: (patch) => {
                prefs = JSON.parse(JSON.stringify({ ...prefs, ...patch }));
            },
            ...over,
        });
    const file = (name) => path.join(dir, name);

    beforeEach(() => {
        mock.timers.enable({ apis: ["setTimeout", "setInterval"] });
        dir = fs.mkdtempSync(path.join(os.tmpdir(), "zam-gpu-debug-"));
        prefs = {};
    });
    afterEach(() => {
        mock.timers.reset();
        fs.rmSync(dir, { recursive: true, force: true });
    });

    it("saves for the launcher and applies on the next start", () => {
        const first = make();
        expect(first.active).toBe(false);
        first.set({ NVD_10BIT: "p010", Vulkan: "off" });
        expect(fs.readFileSync(file("gpu-debug.env"), "utf8")).toBe(
            "ZAM_GPU_DEBUG=1\nNVD_10BIT=p010\n",
        );
        const second = make();
        expect(second.active).toBe(true);
        expect(second.disable).toEqual(["Vulkan"]);
        second.set({});
        expect(fs.existsSync(file("gpu-debug.env"))).toBe(false);
        expect(prefs).toEqual({});
    });

    it("confirms a start only after a while", () => {
        prefs = { debugOptions: { Vulkan: "on" } };
        fs.writeFileSync(file("gpu-debug.pending"), "");
        make().started();
        expect(fs.existsSync(file("gpu-debug.pending"))).toBe(true);
        mock.timers.tick(15_000);
        expect(fs.existsSync(file("gpu-debug.pending"))).toBe(false);
    });

    it("pauses after a failed start until something is changed", () => {
        prefs = { debugOptions: { Vulkan: "on" } };
        const failed = make({ env: { ZAM_GPU_DEBUG_FAILED: "1" } });
        expect(failed.enable).toEqual([]);
        failed.started();
        const { paused, options, applied } = failed.get();
        expect({ paused, options, applied }).toEqual({
            paused: true,
            options: { Vulkan: "on" },
            applied: {},
        });
        expect(make().active).toBe(false);
        failed.set({ Vulkan: "off" });
        expect(make().disable).toEqual(["Vulkan"]);
    });

    it("notices a failed start without the launcher", () => {
        prefs = { debugOptions: { Vulkan: "on" } };
        const plain = { flatpak: false, platform: "win32" };
        make(plain).started();
        expect(make(plain).active).toBe(false);
    });

    it("reads and clears the log", () => {
        expect(make().readLog()).toBe("");
        fs.writeFileSync(file("gpu-debug.log"), "hello\n");
        expect(make().readLog()).toBe("hello\n");
        make().clearLog();
        expect(make().readLog()).toBe("");
    });
});

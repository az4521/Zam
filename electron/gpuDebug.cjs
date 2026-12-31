// Settings > Debug > GPU experiments: options for the video and GPU path that a
// tester can change without a new release. All of them apply on the next start.
//
// An option ends up either as an environment variable, for the Flatpak's VA-API
// driver and Vulkan layer (flatpak/zam.sh reads them from gpu-debug.env, before
// anything loads), or as a Chromium switch or feature, which main.cjs sets.
//
// A bad combination can leave the window black, with no way back to Settings.
// So a start with options on has to be confirmed (the window stays up for a
// while); after one that wasn't, they are left out until one is changed.
// `zam --reset-gpu-debug` switches them off by hand in the Flatpak.
const fs = require("fs");
const path = require("path");

const ENV_FILE = "gpu-debug.env";
const PENDING_FILE = "gpu-debug.pending";
const LOG_FILE = "gpu-debug.log";
const CONFIRM_MS = 15_000;
const LOG_CHECK_MS = 30_000;
const LOG_MAX_BYTES = 64 * 1024 * 1024;
const LOG_READ_BYTES = 4 * 1024 * 1024;
const TEXT_MAX = 2000;

const ONOFF = ["on", "off"];
const flag = (name) => (v) => ({ env: { [name]: v === "on" ? "1" : "0" } });
const envValue = (name) => (v) => ({ env: { [name]: v } });
const feature = (name) => ({
    id: name,
    group: "chromium",
    values: ONOFF,
    apply: (v) => (v === "on" ? { enable: [name] } : { disable: [name] }),
});
const switchOn = (name) => ({
    id: name,
    group: "chromium",
    values: ["on"],
    apply: () => ({ switches: [[name, ""]] }),
});

// `id` is also the name shown. `flatpak`: needs zam.sh and our drivers.
const DEFINITIONS = [
    {
        id: "NVD_10BIT",
        group: "driver",
        flatpak: true,
        values: ["nv12", "p010", "relabel", "off"],
        apply: (v) => ({
            env: {
                NVD_10BIT: v,
                ...(v === "relabel"
                    ? { ZAM_VK_P010_AS_NV12: "1", ZAM_VK_LAYER: "1" }
                    : {}),
            },
        }),
    },
    {
        id: "NVD_LINEAR",
        group: "driver",
        flatpak: true,
        values: ONOFF,
        apply: flag("NVD_LINEAR"),
    },
    {
        id: "NVD_LINEAR_PITCH",
        group: "driver",
        flatpak: true,
        values: ["64", "128", "256", "512", "1024"],
        apply: envValue("NVD_LINEAR_PITCH"),
    },
    {
        id: "NVD_ASYNC_RESOLVE",
        group: "driver",
        flatpak: true,
        values: ONOFF,
        apply: flag("NVD_ASYNC_RESOLVE"),
    },
    {
        // The driver only checks that it is set.
        id: "NVD_SINGLE_BUFFER",
        group: "driver",
        flatpak: true,
        values: ["on"],
        apply: flag("NVD_SINGLE_BUFFER"),
    },
    {
        id: "NVD_BACKEND",
        group: "driver",
        flatpak: true,
        values: ["direct", "egl"],
        apply: envValue("NVD_BACKEND"),
    },
    {
        id: "LIBVA_DRIVER_NAME",
        group: "driver",
        flatpak: true,
        values: ["nvidia", "iHD", "i965", "radeonsi"],
        apply: envValue("LIBVA_DRIVER_NAME"),
    },
    {
        id: "ZAM_VK_LAYER",
        group: "driver",
        flatpak: true,
        values: ONOFF,
        apply: flag("ZAM_VK_LAYER"),
    },
    {
        id: "ZAM_VK_FIXUP",
        group: "driver",
        flatpak: true,
        values: ONOFF,
        apply: flag("ZAM_VK_FIXUP"),
    },

    {
        id: "use-angle",
        group: "chromium",
        values: [
            "default",
            "gl",
            "gl-egl",
            "gles",
            "vulkan",
            "d3d11",
            "d3d9",
            "metal",
            "swiftshader",
        ],
        apply: (v) => ({ switches: [["use-angle", v]] }),
    },
    {
        id: "force-color-profile",
        group: "chromium",
        values: ["srgb", "display-p3-d65", "scrgb-linear", "hdr10"],
        apply: (v) => ({ switches: [["force-color-profile", v]] }),
    },
    feature("Vulkan"),
    feature("VulkanFromANGLE"),
    feature("DefaultANGLEVulkan"),
    { ...feature("VaapiOnNvidiaGPUs"), platform: "linux" },
    { ...feature("VaapiIgnoreDriverChecks"), platform: "linux" },
    { ...feature("AcceleratedVideoDecodeLinuxGL"), platform: "linux" },
    { ...feature("AcceleratedVideoDecodeLinuxZeroCopyGL"), platform: "linux" },
    { ...feature("AcceleratedVideoEncoder"), platform: "linux" },
    switchOn("disable-accelerated-video-decode"),
    switchOn("disable-gpu-compositing"),
    switchOn("disable-gpu-rasterization"),
    switchOn("disable-gpu-driver-bug-workarounds"),
    switchOn("ignore-gpu-blocklist"),
    switchOn("disable-gpu-sandbox"),
    {
        id: "keepAfterCrash",
        group: "chromium",
        flatpak: true,
        values: ["on"],
        apply: () => ({ keepAfterCrash: true }),
    },
    { id: "extraEnv", group: "chromium", flatpak: true, text: true },
    { id: "extraFeatures", group: "chromium", text: true },
    { id: "extraDisabledFeatures", group: "chromium", text: true },
    { id: "extraSwitches", group: "chromium", text: true },

    {
        id: "ZAM_GPU_LOG",
        group: "logs",
        flatpak: true,
        values: ["on"],
        apply: flag("ZAM_GPU_LOG"),
    },
    {
        id: "NVD_LOG",
        group: "logs",
        flatpak: true,
        values: ["on", "verbose"],
        apply: (v) => ({
            env: {
                NVD_LOG: "1",
                ...(v === "verbose" ? { NVD_LOG_VERBOSE: "1" } : {}),
            },
        }),
    },
    {
        id: "ZAM_VK_DEBUG",
        group: "logs",
        flatpak: true,
        values: ["on"],
        apply: flag("ZAM_VK_DEBUG"),
    },
    {
        id: "chromium-log",
        group: "logs",
        flatpak: true,
        values: ["media", "all"],
        apply: (v) => ({
            switches: [
                ["enable-logging", "stderr"],
                v === "all"
                    ? ["v", "1"]
                    : ["vmodule", "*/media/*=2,*vaapi*=3,*/gpu/*=1,*ozone*=1"],
            ],
        }),
    },
    {
        id: "LIBVA_MESSAGING_LEVEL",
        group: "logs",
        flatpak: true,
        values: ["1", "2"],
        apply: envValue("LIBVA_MESSAGING_LEVEL"),
    },
    {
        id: "VK_LOADER_DEBUG",
        group: "logs",
        flatpak: true,
        values: ["error", "warn", "all"],
        apply: envValue("VK_LOADER_DEBUG"),
    },
];
// The free-text fields come from the page, so they only reach what tunes video
// and graphics: nothing that loads a library, runs a program, opens a debugging
// port or takes a file path.
const ENV_NAME =
    /^(NVD_[A-Z0-9_]+|ZAM_VK_[A-Z0-9_]+|ZAM_NVENC|LIBVA_MESSAGING_LEVEL|LIBVA_DRIVER_NAME|VK_LOADER_DEBUG|GBM_BACKEND|__GL_[A-Za-z0-9_]+|__GLX_VENDOR_LIBRARY_NAME)$/;
const ENV_VALUE = /^[A-Za-z0-9_.,:+-]{0,200}$/;
const FEATURE = /^[A-Za-z][A-Za-z0-9]*$/;
const SWITCH_NAME =
    /^(use-gl|use-angle|use-vulkan|force-color-profile|force-device-scale-factor|ignore-gpu-blocklist|v|vmodule|enable-logging|gpu-[a-z0-9-]+|(enable|disable)-(gpu|zero-copy|accelerated|vulkan|native-gpu|hardware|skia|direct-composition|partial|oop|hdr|vsync|frame-rate|software)[a-z0-9-]*)$/;
const SWITCH_REFUSED = /^gpu-(launcher|startup-dialog)/;
const SWITCH_VALUE = /^[A-Za-z0-9_.,:=*/+-]{0,300}$/;

const words = (text) => String(text ?? "").split(/[\s,]+/);

function parseEnv(text) {
    const env = {};
    for (const word of String(text ?? "").split(/\s+/)) {
        const eq = word.indexOf("=");
        if (eq < 1) continue;
        const name = word.slice(0, eq);
        const value = word.slice(eq + 1);
        if (ENV_NAME.test(name) && ENV_VALUE.test(value)) env[name] = value;
    }
    return env;
}

function parseSwitches(text) {
    const out = [];
    for (const word of String(text ?? "").split(/\s+/)) {
        const [, name, value = ""] =
            /^(?:--)?([a-z0-9-]+)(?:=(.*))?$/.exec(word) ?? [];
        if (!name || !SWITCH_NAME.test(name) || SWITCH_REFUSED.test(name))
            continue;
        if (SWITCH_VALUE.test(value)) out.push([name, value]);
    }
    return out;
}

const definitionsFor = (platform, flatpak) =>
    DEFINITIONS.filter(
        (d) =>
            (!d.flatpak || flatpak) && (!d.platform || d.platform === platform),
    );

/** Only known options with a value they can have. */
function sanitizeOptions(raw, platform, flatpak) {
    const out = {};
    if (!raw || typeof raw !== "object") return out;
    for (const def of definitionsFor(platform, flatpak)) {
        const v = raw[def.id];
        if (typeof v !== "string" || !v.trim()) continue;
        if (def.text) out[def.id] = v.trim().slice(0, TEXT_MAX);
        else if (def.values.includes(v)) out[def.id] = v;
    }
    return out;
}

/** What the options come down to. */
function resolveOptions(options, platform, flatpak) {
    const clean = sanitizeOptions(options, platform, flatpak);
    const result = {
        env: {},
        switches: [],
        enable: [],
        disable: [],
        keepAfterCrash: false,
    };
    for (const def of definitionsFor(platform, flatpak)) {
        const v = clean[def.id];
        if (!v || def.text) continue;
        const r = def.apply(v);
        Object.assign(result.env, r.env);
        result.switches.push(...(r.switches ?? []));
        result.enable.push(...(r.enable ?? []));
        result.disable.push(...(r.disable ?? []));
        if (r.keepAfterCrash) result.keepAfterCrash = true;
    }
    // Typed by hand, so these win.
    Object.assign(result.env, parseEnv(clean.extraEnv));
    result.enable.push(
        ...words(clean.extraFeatures).filter((w) => FEATURE.test(w)),
    );
    result.disable.push(
        ...words(clean.extraDisabledFeatures).filter((w) => FEATURE.test(w)),
    );
    result.switches.push(...parseSwitches(clean.extraSwitches));
    return result;
}

/** gpu-debug.env for zam.sh. Never empty: the file is what says that this start
 *  needs confirming. */
function envFileText(env) {
    return (
        [
            "ZAM_GPU_DEBUG=1",
            ...Object.entries(env).map((e) => e.join("=")),
        ].join("\n") + "\n"
    );
}

/** A log to pass on: no page console (it can hold message text and tokens), no
 *  home folder, no tokens in URLs. */
function cleanLog(text, home) {
    let out = text
        .split("\n")
        .filter((line) => !/:CONSOLE[:(]/.test(line))
        .join("\n")
        .replace(/((?:access|refresh|login)_?token=)[^&\s"']+/gi, "$1***");
    if (home && home.length > 1) out = out.split(home).join("~");
    return out;
}

function createGpuDebug({
    dir,
    platform,
    flatpak,
    env,
    home,
    readPrefs,
    writePrefs,
}) {
    const envPath = path.join(dir, ENV_FILE);
    const pendingPath = path.join(dir, PENDING_FILE);
    const logPath = path.join(dir, LOG_FILE);
    const remove = (file) => fs.rmSync(file, { force: true });

    const saved = readPrefs();
    const savedOptions = sanitizeOptions(saved.debugOptions, platform, flatpak);
    const wanted = Object.keys(savedOptions).length > 0;
    // In the Flatpak zam.sh has looked already, and made its own mark for this
    // start by now.
    const failed =
        wanted &&
        !saved.debugPaused &&
        (flatpak
            ? env.ZAM_GPU_DEBUG_FAILED === "1"
            : fs.existsSync(pendingPath));
    const applied = wanted && !saved.debugPaused && !failed ? savedOptions : {};
    const active = Object.keys(applied).length > 0;
    const logging = flatpak && env.ZAM_GPU_LOG === "1";
    let logTimer = null;

    const trimLog = () => {
        try {
            // The launcher opened it for appending, so it goes on from there.
            if (fs.statSync(logPath).size > LOG_MAX_BYTES)
                fs.truncateSync(logPath, 0);
        } catch {
            // No log.
        }
    };

    return {
        ...resolveOptions(applied, platform, flatpak),
        active,

        /** Once this is the only Zam running. */
        started() {
            if (failed) {
                writePrefs({ debugPaused: true });
                remove(envPath);
                remove(pendingPath);
            }
            if (active) {
                if (!flatpak) fs.writeFileSync(pendingPath, "");
                setTimeout(() => remove(pendingPath), CONFIRM_MS).unref?.();
            }
            if (logging) {
                trimLog();
                logTimer = setInterval(trimLog, LOG_CHECK_MS);
                logTimer.unref?.();
            }
        },

        /** This start is fine, whatever comes next. */
        confirm() {
            remove(pendingPath);
        },

        get() {
            const prefs = readPrefs();
            return {
                definitions: definitionsFor(platform, flatpak).map((d) => ({
                    id: d.id,
                    group: d.group,
                    values: d.text ? null : d.values,
                })),
                options: sanitizeOptions(prefs.debugOptions, platform, flatpak),
                applied,
                paused: prefs.debugPaused === true,
                logging,
            };
        },

        set(raw) {
            const options = sanitizeOptions(raw, platform, flatpak);
            const any = Object.keys(options).length > 0;
            writePrefs({
                debugOptions: any ? options : undefined,
                debugPaused: undefined,
            });
            // The page is up, or it couldn't have asked.
            remove(pendingPath);
            if (flatpak && any) {
                const resolved = resolveOptions(options, platform, flatpak);
                fs.writeFileSync(envPath, envFileText(resolved.env));
            } else {
                remove(envPath);
            }
            return options;
        },

        readLog() {
            let fd;
            try {
                fd = fs.openSync(logPath, "r");
            } catch {
                return "";
            }
            try {
                const { size } = fs.fstatSync(fd);
                const start = Math.max(0, size - LOG_READ_BYTES);
                const buf = Buffer.alloc(size - start);
                const n = fs.readSync(fd, buf, 0, buf.length, start);
                return cleanLog(buf.toString("utf8", 0, n), home);
            } finally {
                fs.closeSync(fd);
            }
        },

        clearLog() {
            try {
                fs.truncateSync(logPath, 0);
            } catch {
                // No log.
            }
        },
    };
}

module.exports = {
    DEFINITIONS,
    cleanLog,
    createGpuDebug,
    envFileText,
    parseEnv,
    parseSwitches,
    resolveOptions,
    sanitizeOptions,
};

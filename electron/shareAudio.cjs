// Screen-share audio choices: what the picker may offer and what a pick
// turns into. Pure (no Electron), so it is unit-tested
// (src/lib/utils/electronShareAudio.test.ts); the capture itself lives in
// appAudio.cjs.
//
// The picker sends one of:
//   "none"      no audio
//   "system"    everything the computer plays except Zam itself
//   "auto"      a window share: that window's application; a screen share:
//               the same as "system"
//   "app:<id>"  one application from the list this request was offered
// and gets back a plan for main.cjs:
//   { kind: "none" }
//   { kind: "loopback" }          Electron's own system loopback (Windows
//                                 before 10 2004, where it includes Zam, and
//                                 macOS, see macSystemAudio)
//   { kind: "capture", target }   per-application capture (appAudio.cjs)

/** The HWND inside a Windows desktopCapturer window id ("window:<hwnd>:0"),
 *  as a decimal string, or null for screens and anything malformed. */
function windowSourceHwnd(sourceId) {
    const m = /^window:(\d{1,20}):\d+$/.exec(String(sourceId || ""));
    if (!m || /^0+$/.test(m[1])) return null;
    return m[1];
}

/**
 * @param {string} choice  the picker's answer (untrusted: from the renderer)
 * @param {string} sourceId  the granted video source
 * @param {{ system: "exclude-self" | "loopback" | null,
 *           systemTarget: object | null,  (null: Electron's loopback does it)
 *           windowTarget: (sourceId: string) => object | null }} caps
 * @param {Map<string, object>} appTargets  id -> target, as offered
 */
function resolveShareAudio(choice, sourceId, caps, appTargets) {
    const system = () => {
        if (caps.system === "exclude-self" && caps.systemTarget) {
            return { kind: "capture", target: caps.systemTarget };
        }
        if (caps.system) return { kind: "loopback" };
        return { kind: "none" };
    };
    if (choice === "system") return system();
    if (choice === "auto") {
        const target = caps.windowTarget?.(sourceId) ?? null;
        return target ? { kind: "capture", target } : system();
    }
    if (typeof choice === "string" && choice.startsWith("app:")) {
        const target = appTargets.get(choice.slice(4));
        return target ? { kind: "capture", target } : { kind: "none" };
    }
    return { kind: "none" };
}

/**
 * What Electron's loopback carries on a macOS, from its Darwin version
 * (os.release()): from 14.2 a Core Audio tap that leaves Zam out when the
 * page asks with restrictOwnAudio, on 13 and 14.0 to 14.1 ScreenCaptureKit
 * with everything, before that nothing.
 */
function macSystemAudio(release) {
    const [major, minor] = String(release).split(".").map(Number);
    if (major > 23 || (major === 23 && minor >= 2)) return "exclude-self";
    return major >= 22 ? "loopback" : null;
}

/** macOS 15 and later have Apple's own picker. */
function macHasSystemPicker(release) {
    return Number(String(release).split(".")[0]) >= 24;
}

/** Streams an application plays, as PipeWire describes them: ordinary
 *  playback streams, and JACK clients (which carry no media.class). */
const PIPEWIRE_PLAYBACK = [
    { "media.class": "Stream/Output/Audio" },
    {
        "media.type": "Audio",
        "media.category": "Duplex",
        "media.role": "DSP",
    },
];

/** Nodes that play other nodes' audio again: loopbacks, filter chains and
 *  EasyEffects. Capturing them as well would double the sound, and would
 *  bring back Zam's own, already mixed in. */
const PIPEWIRE_REPEATERS = [
    { "node.virtual": "true" },
    { "application.id": "com.github.wwmm.easyeffects" },
    { "application.name": "EasyEffects" },
    { "application.name": "easyeffects" },
];

/** venmic's rule: a node matches when every property of any entry is equal. */
function matchesPipewire(entries, node) {
    return entries.some((entry) =>
        Object.entries(entry).every(([key, value]) => node[key] === value),
    );
}

/**
 * What tells Zam's own streams apart. A process id alone does not: every
 * Flatpak has its own pid namespace and reports the pid it has in there, so
 * another sandboxed app often carries the same small number as one of Zam's
 * processes. It only counts together with Zam's own binary name.
 */
function pipewireSelfEntries({ pids, names, binary }) {
    return [
        ...[...names].map((name) => ({ "application.name": name })),
        ...[...pids].map((pid) => ({
            "application.process.id": String(pid),
            "application.process.binary": binary,
        })),
    ];
}

/** The venmic link options for a target: `include` names one application;
 *  empty means everything that plays except Zam. */
function pipewireLinkOptions(include, self) {
    const one = include.length > 0;
    return {
        // Matched by what the streams are, not by the speaker they go to:
        // venmic's speaker rules drop everything when the default output is
        // a virtual one (an equalizer, the Steam Deck's speakers), and any
        // app the user sent to another output.
        include: one ? include : PIPEWIRE_PLAYBACK,
        exclude: [
            ...pipewireSelfEntries(self),
            // Recording streams (someone's microphone input) aren't playback.
            { "media.class": "Stream/Input/Audio" },
            ...(one ? [] : PIPEWIRE_REPEATERS),
        ],
        ignore_devices: true,
        only_speakers: false,
        only_default_speakers: false,
    };
}

/** What an application is listed as, and matched by when captured. */
const PIPEWIRE_NAME_KEYS = [
    "application.name",
    "application.process.binary",
    "node.name",
];

/**
 * The applications the picker lists on Linux, from venmic's PipeWire node
 * list: one entry per application, Zam's own audio, recording streams,
 * devices and repeaters left out.
 */
function groupPipewireApps(nodes, self) {
    const own = pipewireSelfEntries(self);
    const byId = new Map();
    for (const node of nodes || []) {
        if (!node || typeof node !== "object") continue;
        if (!matchesPipewire(PIPEWIRE_PLAYBACK, node)) continue;
        if (node["device.id"]) continue;
        if (matchesPipewire(own, node)) continue;
        if (matchesPipewire(PIPEWIRE_REPEATERS, node)) continue;
        const key = PIPEWIRE_NAME_KEYS.find(
            (k) => typeof node[k] === "string" && node[k].trim(),
        );
        if (!key) continue;
        const name = node[key];
        const id =
            key === "application.name" ? `pw:${name}` : `pw:${key}:${name}`;
        if (byId.has(id)) continue;
        byId.set(id, {
            id,
            name,
            active: false,
            target: { mode: "pipewire", include: [{ [key]: name }] },
        });
    }
    return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/** The JSON `zam-app-audio list` prints, as picker entries. Invalid input
 *  gives an empty list rather than a throw. */
function parseWindowsSessions(json) {
    let parsed;
    try {
        parsed = JSON.parse(json);
    } catch {
        return [];
    }
    if (!parsed?.ok || !Array.isArray(parsed.sessions)) return [];
    const out = [];
    for (const s of parsed.sessions) {
        const pid = Number(s?.pid);
        if (!Number.isInteger(pid) || pid <= 0) continue;
        const name =
            typeof s.name === "string" && s.name.trim()
                ? s.name.trim()
                : typeof s.exe === "string"
                  ? s.exe
                  : `PID ${pid}`;
        out.push({
            id: `pid:${pid}`,
            name: name.slice(0, 128),
            active: s.active === true,
            target: { mode: "include", pid },
        });
    }
    // Playing now first, then by name; equal names keep their pid order.
    return out.sort(
        (a, b) =>
            Number(b.active) - Number(a.active) || a.name.localeCompare(b.name),
    );
}

module.exports = {
    windowSourceHwnd,
    resolveShareAudio,
    groupPipewireApps,
    pipewireLinkOptions,
    macSystemAudio,
    macHasSystemPicker,
    parseWindowsSessions,
};

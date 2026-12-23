import { describe, it, expect } from "vitest";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import { createRequire } from "module";

const __dirname = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const {
    windowSourceHwnd,
    resolveShareAudio,
    groupPipewireApps,
    pipewireLinkOptions,
    macSystemAudio,
    macHasSystemPicker,
    parseWindowsSessions,
} = require(join(__dirname, "../../../electron/shareAudio.cjs"));

describe("windowSourceHwnd", () => {
    it("reads the HWND of a Windows window source", () => {
        expect(windowSourceHwnd("window:132456:0")).toBe("132456");
    });
    it("rejects screens, a zero handle and anything malformed", () => {
        expect(windowSourceHwnd("screen:0:0")).toBeNull();
        expect(windowSourceHwnd("window:0:0")).toBeNull();
        expect(windowSourceHwnd("window:12a:0")).toBeNull();
        expect(windowSourceHwnd("window:1 --include 4:0")).toBeNull();
        expect(windowSourceHwnd(undefined)).toBeNull();
    });
});

describe("resolveShareAudio", () => {
    const wasapi = {
        system: "exclude-self",
        systemTarget: { mode: "exclude", pid: 100 },
        windowTarget: (id: string) => {
            const hwnd = windowSourceHwnd(id);
            return hwnd ? { mode: "hwnd", hwnd } : null;
        },
    };
    const apps = new Map([["pid:42", { mode: "include", pid: 42 }]]);

    it("captures everything but Zam for system audio", () => {
        expect(resolveShareAudio("system", "screen:0:0", wasapi, apps)).toEqual(
            { kind: "capture", target: { mode: "exclude", pid: 100 } },
        );
    });
    it("auto takes a window's app, and all audio for a screen", () => {
        expect(resolveShareAudio("auto", "window:77:0", wasapi, apps)).toEqual({
            kind: "capture",
            target: { mode: "hwnd", hwnd: "77" },
        });
        expect(resolveShareAudio("auto", "screen:0:0", wasapi, apps)).toEqual({
            kind: "capture",
            target: { mode: "exclude", pid: 100 },
        });
    });
    it("only captures an app this request offered", () => {
        expect(
            resolveShareAudio("app:pid:42", "screen:0:0", wasapi, apps),
        ).toEqual({ kind: "capture", target: { mode: "include", pid: 42 } });
        expect(
            resolveShareAudio("app:pid:4", "screen:0:0", wasapi, apps),
        ).toEqual({ kind: "none" });
    });
    it("falls back to Electron's loopback, or nothing", () => {
        const loopback = { system: "loopback", systemTarget: null };
        expect(
            resolveShareAudio("auto", "window:77:0", loopback, apps),
        ).toEqual({ kind: "loopback" });
        const nothing = { system: null, systemTarget: null };
        expect(
            resolveShareAudio("system", "screen:0:0", nothing, apps),
        ).toEqual({ kind: "none" });
    });
    it("treats unknown or missing choices as no audio", () => {
        for (const choice of ["none", "", "everything", undefined, 5]) {
            expect(
                resolveShareAudio(choice, "screen:0:0", wasapi, apps),
            ).toEqual({ kind: "none" });
        }
    });
});

const self = {
    pids: new Set([2, 7]),
    names: new Set(["Zam"]),
    binary: "zam",
};
const play = (props: Record<string, string>) => ({
    "media.class": "Stream/Output/Audio",
    ...props,
});
/** venmic's own matching (patchbay.impl.cpp, should_link in include mode). */
const captured = (
    data: { include: object[]; exclude: object[] },
    node: Record<string, string>,
) => {
    const any = (entries: object[]) =>
        entries.some((e) => Object.entries(e).every(([k, v]) => node[k] === v));
    return any(data.include) && !any(data.exclude) && !node["device.id"];
};
// Both report pid 2: each Flatpak counts its processes from the start.
const waterfox = play({
    "application.name": "Waterfox",
    "application.process.id": "2",
    "application.process.binary": "waterfox",
});
const zam = play({
    "application.name": "Zam",
    "application.process.id": "2",
    "application.process.binary": "zam",
});

describe("groupPipewireApps", () => {
    const names = (nodes: unknown[]) =>
        groupPipewireApps(nodes, self).map((a: { name: string }) => a.name);

    it("lists each application once, without Zam or recording streams", () => {
        const apps = groupPipewireApps(
            [
                play({ "application.name": "Firefox", "node.name": "a" }),
                play({ "application.name": "Firefox", "node.name": "b" }),
                zam,
                play({
                    "application.name": "Chromium",
                    "application.process.id": "7",
                    "application.process.binary": "zam",
                }),
                {
                    "application.name": "OBS",
                    "media.class": "Stream/Input/Audio",
                },
                play({ "application.name": "mpv" }),
                null,
            ],
            self,
        );
        expect(apps.map((a: { name: string }) => a.name)).toEqual([
            "Firefox",
            "mpv",
        ]);
        expect(apps[0]).toEqual({
            id: "pw:Firefox",
            name: "Firefox",
            active: false,
            target: {
                mode: "pipewire",
                include: [{ "application.name": "Firefox" }],
            },
        });
    });
    it("lists a sandboxed app that shares a pid with Zam", () => {
        expect(names([waterfox, zam])).toEqual(["Waterfox"]);
    });
    it("lists apps that give no application name", () => {
        const apps = groupPipewireApps(
            [
                play({ "application.process.binary": "game.x86_64" }),
                play({ "node.name": "ALSA plug-in [doom]" }),
            ],
            self,
        );
        expect(apps.map((a: { target: unknown }) => a.target)).toEqual([
            {
                mode: "pipewire",
                include: [{ "node.name": "ALSA plug-in [doom]" }],
            },
            {
                mode: "pipewire",
                include: [{ "application.process.binary": "game.x86_64" }],
            },
        ]);
    });
    it("leaves out devices, virtual sinks, loopbacks and cameras", () => {
        expect(
            names([
                { "node.name": "alsa_output.x", "media.class": "Audio/Sink" },
                { "node.name": "webcam", "media.class": "Video/Source" },
                play({ "node.name": "surround", "node.virtual": "true" }),
                play({ "node.name": "out", "device.id": "40" }),
            ]),
        ).toEqual([]);
    });
});

describe("pipewireLinkOptions", () => {
    const everything = pipewireLinkOptions([], self);

    it("captures every app but Zam, whatever its pid or speaker", () => {
        expect(captured(everything, waterfox)).toBe(true);
        expect(captured(everything, zam)).toBe(false);
        expect(everything.only_speakers).toBe(false);
        expect(everything.only_default_speakers).toBe(false);
    });
    it("captures JACK clients, which have no media class", () => {
        expect(
            captured(everything, {
                "node.name": "REAPER",
                "media.type": "Audio",
                "media.category": "Duplex",
                "media.role": "DSP",
            }),
        ).toBe(true);
    });
    it("skips what plays other apps' sound again", () => {
        for (const node of [
            play({ "node.virtual": "true" }),
            play({ "application.id": "com.github.wwmm.easyeffects" }),
            { "node.name": "effect_input", "media.class": "Audio/Sink" },
        ]) {
            expect(captured(everything, node)).toBe(false);
        }
    });
    it("captures only the picked app", () => {
        const one = pipewireLinkOptions(
            [{ "application.name": "Waterfox" }],
            self,
        );
        expect(captured(one, waterfox)).toBe(true);
        expect(captured(one, play({ "application.name": "mpv" }))).toBe(false);
    });
});

describe("parseWindowsSessions", () => {
    it("turns the helper's list into picker entries, playing first", () => {
        const apps = parseWindowsSessions(
            JSON.stringify({
                ok: true,
                sessions: [
                    {
                        pid: 5,
                        name: "Spotify",
                        exe: "Spotify.exe",
                        active: false,
                    },
                    { pid: 6, name: "", exe: "game.exe", active: true },
                    { pid: -1, name: "bad" },
                    { pid: "x", name: "bad" },
                ],
            }),
        );
        expect(apps).toEqual([
            {
                id: "pid:6",
                name: "game.exe",
                active: true,
                target: { mode: "include", pid: 6 },
            },
            {
                id: "pid:5",
                name: "Spotify",
                active: false,
                target: { mode: "include", pid: 5 },
            },
        ]);
    });
    it("gives nothing for a failure or garbage", () => {
        expect(
            parseWindowsSessions(JSON.stringify({ ok: false, error: "x" })),
        ).toEqual([]);
        expect(parseWindowsSessions("not json")).toEqual([]);
        expect(parseWindowsSessions("")).toEqual([]);
    });
});

describe("macOS system audio", () => {
    it("leaves Zam out from 14.2, and has none before 13", () => {
        expect(macSystemAudio("25.1.0")).toBe("exclude-self");
        expect(macSystemAudio("23.2.0")).toBe("exclude-self");
        expect(macSystemAudio("23.1.0")).toBe("loopback");
        expect(macSystemAudio("22.6.0")).toBe("loopback");
        expect(macSystemAudio("21.6.0")).toBeNull();
    });
    it("is Electron's loopback, as there is no capture of our own", () => {
        const mac = { system: "exclude-self", systemTarget: null };
        expect(
            resolveShareAudio("system", "screen:0:0", mac, new Map()),
        ).toEqual({ kind: "loopback" });
    });
    it("has Apple's picker from macOS 15", () => {
        expect(macHasSystemPicker("23.6.0")).toBe(false);
        expect(macHasSystemPicker("24.0.0")).toBe(true);
    });
});

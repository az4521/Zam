import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock the SDK boundary so buildHostApi's client imports resolve without
// matrix-js-sdk. Each fn is a spy we assert against.
vi.mock("../matrix/client", () => ({
    sendReaction: vi.fn().mockResolvedValue(undefined),
    getClient: vi.fn().mockReturnValue({ __sentinel: "client" }),
    fetchOpenIdToken: vi.fn().mockResolvedValue({
        access_token: "tok",
        token_type: "Bearer",
        matrix_server_name: "example.org",
        expires_in: 3600,
    }),
}));
vi.mock("../matrix/pluginHost", () => ({
    sendEventContent: vi.fn().mockResolvedValue("$evt"),
    sendPluginMedia: vi.fn().mockResolvedValue(undefined),
    getPluginRoomSummary: vi.fn().mockReturnValue({
        roomId: "!r",
        name: "Room",
        topic: null,
        memberCount: 2,
    }),
    getPluginRoomMembers: vi.fn().mockReturnValue([]),
    sendPluginEvent: vi.fn().mockResolvedValue("$evt"),
    getPluginEvent: vi.fn().mockResolvedValue(null),
    getPluginRooms: vi.fn().mockReturnValue([]),
    getPluginState: vi.fn().mockReturnValue(null),
    listPluginState: vi.fn().mockReturnValue([]),
    canSetPluginState: vi.fn().mockReturnValue(false),
    setPluginState: vi.fn().mockResolvedValue(undefined),
    getPluginAccountData: vi.fn().mockReturnValue(null),
    setPluginAccountData: vi.fn().mockResolvedValue(undefined),
    getPluginProfile: vi.fn().mockResolvedValue(null),
    getPluginPresence: vi.fn().mockReturnValue([]),
}));

import * as client from "../matrix/client";
import * as pluginHost from "../matrix/pluginHost";
import { buildHostApi } from "./hostApi";
import { createRegistryData, countEntries } from "./registry";
import type { Manifest } from "./manifest";
import { hostBridge } from "./hostBridge";
import * as richPresence from "../stores/richPresence.svelte";
import { setCachedProfile } from "../stores/profileFields.svelte";

const manifest = (id: string): Manifest => ({
    id,
    name: id,
    version: "1.0.0",
    description: "x",
    author: "x",
    entry: "main.js",
});

beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
});

describe("buildHostApi — registration + cleanup", () => {
    it("register via zam pushes a keyed entry; dispose removes only it", () => {
        const registry = createRegistryData();
        const host = buildHostApi({
            pluginId: "a",
            manifest: manifest("a"),
            registry,
            appVersion: "1.2.3",
        });
        const d = host.zam.commands.register({
            name: "hi",
            description: "d",
            run() {},
        });
        expect(registry.commands.length).toBe(1);
        expect(registry.commands[0].pluginId).toBe("a");
        d.dispose();
        d.dispose(); // idempotent
        expect(registry.commands.length).toBe(0);
    });

    it("addTweetHosts keeps normalized hosts and drops the rest", () => {
        const registry = createRegistryData();
        const host = buildHostApi({
            pluginId: "a",
            manifest: manifest("a"),
            registry,
            appVersion: "1.2.3",
        });
        const d = host.zam.messages.addTweetHosts([
            "www.Mirror.example",
            "not a host",
        ]);
        expect(registry.tweetHosts[0].value).toEqual(["mirror.example"]);
        d.dispose();
        expect(registry.tweetHosts).toEqual([]);
    });

    it("disposeAll removes ALL of a plugin's entries across kinds, leaves others", () => {
        const registry = createRegistryData();
        const a = buildHostApi({
            pluginId: "a",
            manifest: manifest("a"),
            registry,
            appVersion: "1",
        });
        const b = buildHostApi({
            pluginId: "b",
            manifest: manifest("b"),
            registry,
            appVersion: "1",
        });
        a.zam.commands.register({ name: "c", description: "d", run() {} });
        a.zam.shortcuts.register({
            keys: "ctrl+k",
            description: "d",
            run() {},
        });
        a.zam.messages.transformOutgoing((t) => t);
        a.zam.events.on("message", () => {});
        b.zam.commands.register({ name: "c2", description: "d", run() {} });
        expect(countEntries(registry, "a")).toBe(4);
        a.disposeAll();
        expect(countEntries(registry, "a")).toBe(0);
        expect(countEntries(registry, "b")).toBe(1);
    });

    it("self-disposed registrations are released from tracking; disposeAll still works", () => {
        const registry = createRegistryData();
        const host = buildHostApi({
            pluginId: "a",
            manifest: manifest("a"),
            registry,
            appVersion: "1",
        });
        const d1 = host.zam.commands.register({
            name: "c1",
            description: "d",
            run() {},
        });
        const d2 = host.zam.commands.register({
            name: "c2",
            description: "d",
            run() {},
        });
        expect(registry.commands.length).toBe(2);
        d1.dispose(); // self-dispose one
        expect(registry.commands.length).toBe(1);
        expect(registry.commands[0].value.name).toBe("c2");
        // disposeAll should cleanly remove the remaining one and be a no-op for the already-disposed one
        host.disposeAll();
        expect(registry.commands.length).toBe(0);
    });

    it("app.version is exposed and matrix.react routes to client.sendReaction", async () => {
        const registry = createRegistryData();
        const host = buildHostApi({
            pluginId: "a",
            manifest: manifest("a"),
            registry,
            appVersion: "9.9.9",
        });
        expect(host.zam.app.version).toBe("9.9.9");
        await host.zam.matrix.react("!r", "$e", "👍");
        expect(client.sendReaction).toHaveBeenCalledWith("!r", "$e", "👍");
    });

    it("matrix.sendImage builds a 2-arg m.image content", async () => {
        const registry = createRegistryData();
        const host = buildHostApi({
            pluginId: "a",
            manifest: manifest("a"),
            registry,
            appVersion: "1",
        });
        await host.zam.matrix.sendImage("!r", { url: "mxc://x", body: "cat" });
        expect(pluginHost.sendEventContent).toHaveBeenCalledWith("!r", {
            msgtype: "m.image",
            body: "cat",
            url: "mxc://x",
            info: {},
        });
    });

    it("matrix.sendMedia routes to sendPluginMedia with opts", async () => {
        const registry = createRegistryData();
        const host = buildHostApi({
            pluginId: "a",
            manifest: manifest("a"),
            registry,
            appVersion: "1",
        });
        const blob = new Blob(["test"], { type: "image/png" });
        await host.zam.matrix.sendMedia("!r", blob, {
            name: "test.png",
            type: "image/png",
            body: "A test image",
        });
        expect(pluginHost.sendPluginMedia).toHaveBeenCalledWith("!r", blob, {
            name: "test.png",
            type: "image/png",
            body: "A test image",
        });
    });

    it("matrix.sendMedia defaults to empty opts when none provided", async () => {
        const registry = createRegistryData();
        const host = buildHostApi({
            pluginId: "a",
            manifest: manifest("a"),
            registry,
            appVersion: "1",
        });
        const blob = new Blob(["test"]);
        await host.zam.matrix.sendMedia("!r", blob);
        expect(pluginHost.sendPluginMedia).toHaveBeenCalledWith("!r", blob, {});
    });
});

describe("buildHostApi — storage + settings", () => {
    it("storage is namespaced per plugin and tolerates malformed JSON", () => {
        const registry = createRegistryData();
        const a = buildHostApi({
            pluginId: "a",
            manifest: manifest("a"),
            registry,
            appVersion: "1",
        });
        const b = buildHostApi({
            pluginId: "b",
            manifest: manifest("b"),
            registry,
            appVersion: "1",
        });
        a.zam.storage.set("k", { n: 1 });
        expect(b.zam.storage.get("k", "fallback")).toBe("fallback");
        expect(a.zam.storage.get("k")).toEqual({ n: 1 });
        // corrupt the stored value → get returns fallback, never throws
        localStorage.setItem("zam.plugin.a.storage.k", "{not json");
        expect(a.zam.storage.get("k", "fb")).toBe("fb");
        a.zam.storage.delete("k");
        expect(a.zam.storage.get("k", "gone")).toBe("gone");
    });

    it("settings.define seeds coerced defaults; get returns them", () => {
        const registry = createRegistryData();
        const host = buildHostApi({
            pluginId: "a",
            manifest: manifest("a"),
            registry,
            appVersion: "1",
        });
        host.zam.settings.define([
            { key: "loud", type: "toggle", label: "Loud", default: true },
            { key: "name", type: "text", label: "Name", default: "bob" },
        ]);
        expect(host.zam.settings.get("loud")).toBe(true);
        expect(host.zam.settings.get("name")).toBe("bob");
        expect(host.zam.settings.get("missing", "fb")).toBe("fb");
    });

    it("settings.define throws on an invalid schema", () => {
        const registry = createRegistryData();
        const host = buildHostApi({
            pluginId: "a",
            manifest: manifest("a"),
            registry,
            appVersion: "1",
        });
        expect(() =>
            host.zam.settings.define([
                { key: "", type: "toggle", label: "x" },
            ] as never),
        ).toThrow();
    });

    it("onChange fires on setSettings with coerced values; its Disposable stops it", () => {
        const registry = createRegistryData();
        const host = buildHostApi({
            pluginId: "a",
            manifest: manifest("a"),
            registry,
            appVersion: "1",
        });
        host.zam.settings.define([
            {
                key: "n",
                type: "number",
                label: "N",
                default: 0,
                min: 0,
                max: 10,
            },
        ]);
        const seen: unknown[] = [];
        const sub = host.zam.settings.onChange((v) => seen.push(v.n));
        host.setSettings({ n: 99 }); // coerced/clamped to 10
        expect(seen).toEqual([10]);
        sub.dispose();
        host.setSettings({ n: 5 });
        expect(seen).toEqual([10]); // no further delivery after dispose
    });

    it("disposeAll drops settings onChange subscriptions", () => {
        const registry = createRegistryData();
        const host = buildHostApi({
            pluginId: "a",
            manifest: manifest("a"),
            registry,
            appVersion: "1",
        });
        host.zam.settings.define([
            { key: "t", type: "toggle", label: "T", default: false },
        ]);
        const seen: unknown[] = [];
        host.zam.settings.onChange(() => seen.push(1));
        host.disposeAll();
        host.setSettings({ t: true });
        expect(seen).toEqual([]);
    });

    it("composer.startEdit routes to hostBridge and is a safe no-op when unwired", () => {
        const registry = createRegistryData();
        const host = buildHostApi({
            pluginId: "zam.t",
            manifest: manifest("zam.t"),
            registry,
            appVersion: "1",
        });
        // No-op when hostBridge.startEdit is null
        expect(() =>
            host.zam.composer.startEdit({ roomId: "!r", eventId: "$e" }),
        ).not.toThrow();
        // Routes to the bridge when set
        const calls: unknown[] = [];
        hostBridge.startEdit = (ctx) => calls.push(ctx);
        host.zam.composer.startEdit({ roomId: "!r", eventId: "$e" });
        expect(calls).toEqual([{ roomId: "!r", eventId: "$e" }]);
        // Cleanup
        hostBridge.startEdit = null;
    });

    it("disposeAll leaves the other plugin's entry on a shared extension point", () => {
        const registry = createRegistryData();
        const a = buildHostApi({
            pluginId: "a",
            manifest: manifest("a"),
            registry,
            appVersion: "1",
        });
        const b = buildHostApi({
            pluginId: "b",
            manifest: manifest("b"),
            registry,
            appVersion: "1",
        });
        a.zam.commands.register({ name: "acmd", description: "d", run() {} });
        b.zam.commands.register({ name: "bcmd", description: "d", run() {} });
        a.disposeAll();
        expect(registry.commands.map((e) => e.pluginId)).toEqual(["b"]);
        expect(registry.commands[0].value.name).toBe("bcmd");
    });

    it("zam.unsafe.getClient returns the live SDK client sentinel", () => {
        const registry = createRegistryData();
        const host = buildHostApi({
            pluginId: "zam.t",
            manifest: manifest("zam.t"),
            registry,
            appVersion: "1",
        });
        const result = host.zam.unsafe.getClient();
        // same live client reference on every call — proves the hatch hands the client
        // through unchanged rather than wrapping/copying it
        expect(result).toBe(host.zam.unsafe.getClient());
        expect(result).toStrictEqual({ __sentinel: "client" });
        expect(client.getClient).toHaveBeenCalled();
    });
});

describe("buildHostApi — zam.ringtones", () => {
    const callTone = (id: string) => ({
        id,
        name: id,
        start: () => {},
        stop: () => {},
    });

    it("register adds a ringtone; its Disposable removes only it", () => {
        const registry = createRegistryData();
        const host = buildHostApi({
            pluginId: "p",
            manifest: manifest("p"),
            registry,
            appVersion: "1",
        });
        const d = host.zam.ringtones.register(callTone("bell"));
        expect(registry.ringtones.map((e) => e.value.id)).toEqual(["bell"]);
        d.dispose();
        expect(registry.ringtones.length).toBe(0);
    });

    it("refuses an invalid or duplicate ringtone with a plugin-scoped error", () => {
        const registry = createRegistryData();
        const host = buildHostApi({
            pluginId: "p",
            manifest: manifest("p"),
            registry,
            appVersion: "1",
        });
        host.zam.ringtones.register(callTone("bell"));
        expect(() => host.zam.ringtones.register(callTone("bell"))).toThrow(
            /already registered/,
        );
        expect(() =>
            host.zam.ringtones.register({
                id: "bad:id",
                name: "x",
                start: () => {},
                stop: () => {},
            }),
        ).toThrow(/\[plugin p\]/);
        expect(registry.ringtones.length).toBe(1);
    });

    it("disposeAll removes the plugin's ringtones", () => {
        const registry = createRegistryData();
        const host = buildHostApi({
            pluginId: "p",
            manifest: manifest("p"),
            registry,
            appVersion: "1",
        });
        host.zam.ringtones.register(callTone("a"));
        host.zam.ringtones.register(callTone("b"));
        host.disposeAll();
        expect(registry.ringtones.length).toBe(0);
    });
});

describe("buildHostApi — zam.ui.addStyles", () => {
    const sheets = () =>
        Array.from(document.head.querySelectorAll("style[data-zam-css]")).map(
            (el) => el.textContent,
        );

    it("adds a stylesheet; dispose and disposeAll remove it", () => {
        const host = buildHostApi({
            pluginId: "theme",
            manifest: manifest("theme"),
            registry: createRegistryData(),
            appVersion: "1.0.0",
        });
        const one = host.zam.ui.addStyles("a{color:red}");
        host.zam.ui.addStyles("b{color:blue}");
        expect(sheets()).toEqual(["a{color:red}", "b{color:blue}"]);
        one.dispose();
        expect(sheets()).toEqual(["b{color:blue}"]);
        host.disposeAll();
        expect(sheets()).toEqual([]);
    });
});

describe("buildHostApi — zam.frames", () => {
    const withCaps = (id: string, capabilities: string[]): Manifest => ({
        ...manifest(id),
        capabilities,
    });

    it("hands rules to the desktop bridge; disposeAll removes them", async () => {
        const add = vi.fn().mockResolvedValue(true);
        const remove = vi.fn().mockResolvedValue(undefined);
        (window as any).desktop = { pluginFrames: { add, remove } };
        try {
            const host = buildHostApi({
                pluginId: "p",
                manifest: withCaps("p", ["frames"]),
                registry: createRegistryData(),
                appVersion: "1",
            });
            expect(host.zam.frames.available()).toBe(true);
            host.zam.frames.inject({
                urlPrefixes: ["https://www.youtube.com/"],
                script: "1",
            });
            const sent = add.mock.calls[0][0];
            expect(sent).toMatchObject({
                urlPrefixes: ["https://www.youtube.com/"],
                script: "1",
            });
            expect(sent.id).toMatch(/^p:/);
            host.disposeAll();
            expect(remove).toHaveBeenCalledWith(add.mock.calls[0][0].id);
        } finally {
            delete (window as any).desktop;
        }
    });

    it("does nothing without the capability or the desktop bridge", () => {
        const add = vi.fn().mockResolvedValue(true);
        (window as any).desktop = { pluginFrames: { add, remove: vi.fn() } };
        try {
            const host = buildHostApi({
                pluginId: "p",
                manifest: manifest("p"),
                registry: createRegistryData(),
                appVersion: "1",
            });
            expect(host.zam.frames.available()).toBe(false);
            host.zam.frames
                .inject({ urlPrefixes: ["https://a.example/"], script: "" })
                .dispose();
            expect(add).not.toHaveBeenCalled();
        } finally {
            delete (window as any).desktop;
        }
        const host = buildHostApi({
            pluginId: "p",
            manifest: withCaps("p", ["frames"]),
            registry: createRegistryData(),
            appVersion: "1",
        });
        expect(host.zam.frames.available()).toBe(false);
    });
});

describe("buildHostApi — presence", () => {
    const build = (capabilities?: string[]) =>
        buildHostApi({
            pluginId: "p",
            manifest: { ...manifest("p"), name: "Plug", capabilities },
            registry: createRegistryData(),
            appVersion: "1",
        });
    const activity = {
        kind: "activity" as const,
        id: "a",
        name: "Game",
    };

    it("needs the presence capability to publish", () => {
        expect(() => build().zam.presence.set(activity)).toThrow(/capability/);
    });

    it("refuses a malformed entry", () => {
        expect(() =>
            build(["presence"]).zam.presence.set({
                kind: "activity",
                id: "a",
            } as never),
        ).toThrow(/name/);
    });

    it("publishes under the plugin, and unloading takes it off", () => {
        const set = vi.spyOn(richPresence, "setPluginPresence");
        const clear = vi.spyOn(richPresence, "clearPluginPresence");
        const host = build(["presence"]);
        const d = host.zam.presence.set(activity);
        expect(set).toHaveBeenCalledWith(
            "p",
            "Plug",
            expect.objectContaining({ id: "a", name: "Game" }),
            false,
        );
        d.dispose();
        expect(clear).toHaveBeenLastCalledWith("p", "a");
        host.disposeAll();
        expect(clear).toHaveBeenLastCalledWith("p");
    });
});

describe("buildHostApi — UI and message extension points", () => {
    const kinds = [
        [
            "messageRenderers",
            (h: ReturnType<typeof buildHostApi>) =>
                h.zam.messages.registerRenderer({
                    eventType: "com.example.x",
                    render() {},
                }),
        ],
        [
            "roomSettingsTabs",
            (h: ReturnType<typeof buildHostApi>) =>
                h.zam.room.addSettingsTab({ id: "t", label: "T", render() {} }),
        ],
        [
            "settingsPages",
            (h: ReturnType<typeof buildHostApi>) =>
                h.zam.ui.addSettingsPage({ id: "p", label: "P", render() {} }),
        ],
        [
            "debugSections",
            (h: ReturnType<typeof buildHostApi>) =>
                h.zam.ui.addDebugSection({ id: "d", title: "D", render() {} }),
        ],
        [
            "memberDecorators",
            (h: ReturnType<typeof buildHostApi>) =>
                h.zam.members.decorate(() => null),
        ],
        [
            "userActions",
            (h: ReturnType<typeof buildHostApi>) =>
                h.zam.members.addAction({ id: "a", label: "A", onSelect() {} }),
        ],
        [
            "roomActions",
            (h: ReturnType<typeof buildHostApi>) =>
                h.zam.rooms.addAction({ id: "r", label: "R", onSelect() {} }),
        ],
        [
            "overlays",
            (h: ReturnType<typeof buildHostApi>) =>
                h.zam.ui.addOverlay({ render() {} }),
        ],
        [
            "callControls",
            (h: ReturnType<typeof buildHostApi>) =>
                h.zam.call.addControl({ id: "c", label: "C", onClick() {} }),
        ],
        [
            "callPanels",
            (h: ReturnType<typeof buildHostApi>) =>
                h.zam.call.addPanel({ id: "p", title: "P", render() {} }),
        ],
        [
            "callTileDecorations",
            (h: ReturnType<typeof buildHostApi>) =>
                h.zam.call.addTileDecoration({ id: "d", render() {} }),
        ],
    ] as const;

    for (const [kind, add] of kinds) {
        it(`${kind}: one registration adds one entry, disposeAll removes it`, () => {
            const registry = createRegistryData();
            const host = buildHostApi({
                pluginId: "a",
                manifest: { ...manifest("a"), capabilities: ["call"] },
                registry,
                appVersion: "1",
            });
            add(host);
            expect(registry[kind].length).toBe(1);
            expect(registry[kind][0].pluginId).toBe("a");
            host.disposeAll();
            expect(registry[kind].length).toBe(0);
        });
    }

    it("registerRenderer refuses m.room.message and accepts a custom type", () => {
        const registry = createRegistryData();
        const host = buildHostApi({
            pluginId: "a",
            manifest: manifest("a"),
            registry,
            appVersion: "1",
        });
        expect(() =>
            host.zam.messages.registerRenderer({
                eventType: "m.room.message",
                render() {},
            }),
        ).toThrow(/m\.room\.message/);
        expect(registry.messageRenderers.length).toBe(0);
        host.zam.messages.registerRenderer({
            eventType: "com.example.x",
            render() {},
        });
        expect(registry.messageRenderers.length).toBe(1);
        expect(registry.messageRenderers[0].value.eventType).toBe(
            "com.example.x",
        );
    });

    it("ui.openPanel throws for a panel this plugin did not register", () => {
        const host = buildHostApi({
            pluginId: "a",
            manifest: manifest("a"),
            registry: createRegistryData(),
            appVersion: "1",
        });
        expect(() => host.zam.ui.openPanel("missing")).toThrow(/missing/);
    });
});

describe("buildHostApi — call and midi capabilities", () => {
    const build = (capabilities?: string[]) =>
        buildHostApi({
            pluginId: "p",
            manifest: { ...manifest("p"), name: "Plug", capabilities },
            registry: createRegistryData(),
            appVersion: "1",
        });

    it("call needs the call capability", async () => {
        const { zam } = build();
        await expect(zam.call.sendData("t", new Uint8Array(1))).rejects.toThrow(
            /"call" capability/,
        );
        await expect(zam.call.publishDataTrack("t")).rejects.toThrow(
            /"call" capability/,
        );
        expect(() => zam.call.onData("t", () => {})).toThrow(/capability/);
        expect(() => zam.call.onDataTrack(() => {})).toThrow(/capability/);
    });

    it("midi needs the midi capability", async () => {
        const { zam } = build();
        await expect(zam.midi.openSynth()).rejects.toThrow(/"midi" capability/);
        await expect(zam.midi.play(new ArrayBuffer(1))).rejects.toThrow(
            /"midi" capability/,
        );
    });
});

describe("buildHostApi — matrix.getOpenIdToken", () => {
    const build = (capabilities?: string[]) =>
        buildHostApi({
            pluginId: "p",
            manifest: { ...manifest("p"), capabilities },
            registry: createRegistryData(),
            appVersion: "1",
        });

    it("needs the openid capability, and requests no token without it", async () => {
        await expect(
            build(["messages:read"]).zam.matrix.getOpenIdToken(),
        ).rejects.toThrow(/"openid" capability/);
        expect(client.fetchOpenIdToken).not.toHaveBeenCalled();
    });

    it("returns the homeserver's token with the capability", async () => {
        await expect(
            build(["openid"]).zam.matrix.getOpenIdToken(),
        ).resolves.toEqual({
            access_token: "tok",
            token_type: "Bearer",
            matrix_server_name: "example.org",
            expires_in: 3600,
        });
    });
});

describe("buildHostApi — rooms.addMentionBadge", () => {
    const spec = {
        label: "Pings",
        color: "accent" as const,
        match: () => true,
    };

    it("needs the messages:read capability", () => {
        const host = buildHostApi({
            pluginId: "a",
            manifest: manifest("a"),
            registry: createRegistryData(),
            appVersion: "1.2.3",
        });
        expect(() => host.zam.rooms.addMentionBadge(spec)).toThrow(
            /messages:read/,
        );
    });

    it("registers with the capability, and dispose removes it", () => {
        const registry = createRegistryData();
        const host = buildHostApi({
            pluginId: "a",
            manifest: { ...manifest("a"), capabilities: ["messages:read"] },
            registry,
            appVersion: "1.2.3",
        });
        const d = host.zam.rooms.addMentionBadge(spec);
        expect(registry.mentionBadges.map((e) => e.value.label)).toEqual([
            "Pings",
        ]);
        d.dispose();
        expect(registry.mentionBadges.length).toBe(0);
    });

    it("rejects a bad colour, label or match", () => {
        const host = buildHostApi({
            pluginId: "a",
            manifest: { ...manifest("a"), capabilities: ["messages:read"] },
            registry: createRegistryData(),
            appVersion: "1.2.3",
        });
        expect(() =>
            host.zam.rooms.addMentionBadge({
                ...spec,
                color: "pink" as never,
            }),
        ).toThrow(/color/);
        expect(() =>
            host.zam.rooms.addMentionBadge({ ...spec, label: "" }),
        ).toThrow(/label/);
        expect(() =>
            host.zam.rooms.addMentionBadge({
                ...spec,
                match: undefined as never,
            }),
        ).toThrow(/match/);
    });
});

describe("buildHostApi: shared profile cache", () => {
    it("hands out copies, reports changes, and stops on unload", () => {
        const host = buildHostApi({
            pluginId: "a",
            manifest: manifest("a"),
            registry: createRegistryData(),
            appVersion: "1",
        });
        const user = "@bob:example.org";
        const seen: string[] = [];
        host.zam.matrix.onProfileChange((id) => seen.push(id));

        setCachedProfile(user, { "org.example.field": { a: 1 } });
        expect(seen).toEqual([user]);

        const copy = host.zam.matrix.getCachedProfile(user)!;
        (copy["org.example.field"] as { a: number }).a = 2;
        expect(host.zam.matrix.getCachedProfile(user)).toEqual({
            "org.example.field": { a: 1 },
        });

        host.disposeAll();
        setCachedProfile(user, {});
        expect(seen).toEqual([user]);
    });
});

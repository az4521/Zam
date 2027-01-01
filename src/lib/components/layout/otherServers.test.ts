import { afterEach, describe, expect, it, vi } from "vitest";
import { flushSync, mount, tick, unmount, type Component } from "svelte";
import type { Room } from "matrix-js-sdk";

// `disable_federation` leaves out what is only about other homeservers.

const config = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));
const getPublicRooms = vi.hoisted(() => vi.fn());

vi.mock("$lib/runtimeConfig", async (importOriginal) => ({
    ...(await importOriginal<typeof import("$lib/runtimeConfig")>()),
    runtimeConfig: () => config.value,
}));
vi.mock("$lib/matrix/client", async (importOriginal) => ({
    ...(await importOriginal<typeof import("$lib/matrix/client")>()),
    getPublicRooms,
    getMyPowerLevel: () => 100,
    isUsingSlidingSync: () => false,
    getRoomMembers: () => [],
    getBannedMembers: () => [],
    getKnockingMembers: () => [],
    getDirectRoomIds: () => new Set(),
    getRoomPolicyServer: () => ({ via: "policy.example" }),
    getServerAclContent: () => ({ allow: ["*"], deny: ["evil.example"] }),
}));

import { interfaceState } from "$lib/stores/interface.svelte";
import RoomDirectory from "./RoomDirectory.svelte";
import RoomInfoBody from "./RoomInfoBody.svelte";
import RoomSettings from "./RoomSettings.svelte";

// jsdom has none, and the phone page slides in with it.
Element.prototype.animate ??= () =>
    ({ cancel() {}, finished: Promise.resolve() }) as unknown as Animation;

let instance: Record<string, unknown> | null = null;

async function show(component: Component<any>, props = {}) {
    instance = mount(component, { target: document.body, props });
    for (let i = 0; i < 5; i++) await tick();
    flushSync();
}

const button = (text: string) =>
    [...document.querySelectorAll("button")].find((b) =>
        b.textContent?.includes(text),
    );
const serverField = () =>
    document.querySelector('input[placeholder="Server (optional)"]');

afterEach(() => {
    if (instance) unmount(instance);
    instance = null;
    document.body.replaceChildren();
    config.value = {};
    interfaceState.isMobile = false;
    vi.clearAllMocks();
});

describe.each([
    ["by default", {}, true],
    ["with disable_federation", { disableFederation: true }, false],
])("other servers %s", (_, settings, offered) => {
    const page = { rooms: [], nextBatch: null, totalEstimate: 0 };

    it("in Explore rooms on desktop", async () => {
        config.value = settings;
        getPublicRooms.mockResolvedValue(page);
        await show(RoomDirectory);
        expect(getPublicRooms).toHaveBeenCalledOnce();
        expect(serverField() !== null).toBe(offered);
    });

    it("in Explore rooms on a phone", async () => {
        config.value = settings;
        interfaceState.isMobile = true;
        getPublicRooms.mockResolvedValue(page);
        await show(RoomDirectory);
        expect(getPublicRooms).toHaveBeenCalledOnce();
        expect(button("Change server") !== undefined).toBe(offered);
    });

    it("in the room info popup", async () => {
        config.value = settings;
        await show(RoomInfoBody, {
            room: { roomId: "!r:x" },
            roomName: "Room",
            topic: null,
            iconKind: "text",
        });
        const text = document.body.textContent!;
        expect(text).toContain("Room");
        expect(text.includes("policy.example")).toBe(offered);
        expect(text.includes("evil.example")).toBe(offered);
    });

    it("in room settings", async () => {
        config.value = settings;
        const known: Record<string, unknown> = {
            roomId: "!r:x",
            name: "Room",
            isSpaceRoom: () => false,
            hasEncryptionStateEvent: () => false,
            getVersion: () => "11",
            getJoinRule: () => "invite",
            getLiveTimeline: () => ({
                getState: () => ({
                    getStateEvents: () => null,
                    maySendStateEvent: () => true,
                }),
            }),
        };
        const room = new Proxy(known, {
            get: (target, key) =>
                key in target ? target[key as string] : () => undefined,
        }) as unknown as Room;
        await show(RoomSettings, { room, onClose: () => {} });
        button("Access")!.click();
        flushSync();
        const text = document.body.textContent!;
        expect(text).toContain("Guest");
        expect(text.includes("Server access control")).toBe(offered);
        expect(text.includes("Policy server")).toBe(offered);
    });
});

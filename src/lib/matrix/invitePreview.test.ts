import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({ client: null as unknown }));
vi.mock("./runtime", () => ({
    get matrixClient() {
        return h.client;
    },
}));
vi.mock("./keyBackfill", () => ({ deviceAllowed: () => true }));
vi.mock("$lib/stores/ignoredUsers.svelte", () => ({
    isUserBlocked: () => false,
}));

import { sendInvitePreview, updateInvitePreview } from "./invitePreview";

/** A client in a DM with @them:x, whose sent contents land in `sent`. */
function fakeClient(membership = "invite") {
    const sent: Record<string, unknown>[] = [];
    const members = [
        { userId: "@me:x", membership: "join" },
        { userId: "@them:x", membership },
    ];
    const room = {
        getMember: (id: string) => members.find((m) => m.userId === id),
        getMembersWithMembership: (m: string) =>
            members.filter((x) => x.membership === m),
    };
    const client = {
        getUserId: () => "@me:x",
        getRoom: () => room,
        getCrypto: () => ({
            getUserDeviceInfo: async () =>
                new Map([["@them:x", new Map([["DEV", {}]])]]),
            getDeviceVerificationStatus: async () => ({}),
            encryptToDeviceMessages: async (
                _type: string,
                _devices: unknown,
                content: Record<string, unknown>,
            ) => ({ batch: [content] }),
        }),
        queueToDevice: async (b: { batch: Record<string, unknown>[] }) => {
            sent.push(...b.batch);
        },
    };
    h.client = client;
    return { sent };
}

let n = 0;
let id = "";
beforeEach(() => {
    id = `$event${n++}`;
});

describe("sending invite previews", () => {
    it("names the message, once it is sent", async () => {
        const { sent } = fakeClient();
        await sendInvitePreview("!r:x", "@them:x", "hi", Promise.resolve(id));
        expect(sent).toEqual([
            expect.objectContaining({
                room_id: "!r:x",
                event_id: id,
                body: "hi",
            }),
        ]);
    });

    it("sends nothing for a message that failed", async () => {
        const { sent } = fakeClient();
        await sendInvitePreview(
            "!r:x",
            "@them:x",
            "hi",
            Promise.reject(new Error("no")),
        );
        expect(sent).toEqual([]);
    });

    it("sends edits, and a deletion once, after the preview", async () => {
        const { sent } = fakeClient();
        await Promise.all([
            sendInvitePreview("!r:x", "@them:x", "hi", Promise.resolve(id)),
            Promise.resolve()
                .then(() => {})
                .then(() => updateInvitePreview("!r:x", id, "new"))
                .then(() => updateInvitePreview("!r:x", id, null))
                .then(() => updateInvitePreview("!r:x", id, null)),
        ]);
        expect(sent.map((c) => c.deleted ?? c.body)).toEqual([
            "hi",
            "new",
            true,
        ]);
        expect(sent[2]).not.toHaveProperty("body");
    });

    it("sends nothing once they have joined", async () => {
        const { sent } = fakeClient("join");
        await updateInvitePreview("!r:x", id, null);
        await sendInvitePreview("!r:x", "@them:x", "hi", Promise.resolve(id));
        expect(sent).toEqual([]);
    });
});

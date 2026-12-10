import { describe, expect, it } from "vitest";
import { capabilityGroupId, groupCapabilities } from "./widgetPermissionGroups";

const ROOM = "!room:example.org";

describe("capabilityGroupId", () => {
    it.each([
        ["org.matrix.msc2762.send.event:m.room.message", "sendMessages"],
        ["org.matrix.msc2762.send.event:m.room.message#m.text", "sendMessages"],
        ["org.matrix.msc2762.send.event:com.example.thing", "sendMessages"],
        ["m.sticker", "sendMessages"],
        ["org.matrix.msc2762.send.state_event:m.room.topic", "changeRoom"],
        [
            "org.matrix.msc2762.send.state_event:im.vector.modular.widgets#abc",
            "changeRoom",
        ],
        ["org.matrix.msc2762.timeline:*", "otherRooms"],
        ["org.matrix.msc2762.timeline:!other:example.org", "otherRooms"],
        ["org.matrix.msc2762.timeline:!room:example.org", "readRoom"],
        ["org.matrix.msc3819.send.to_device:com.example.dm", "deviceMessages"],
        [
            "org.matrix.msc3819.receive.to_device:com.example.dm",
            "deviceMessages",
        ],
        ["org.matrix.msc2762.receive.event:m.room.message", "readRoom"],
        ["org.matrix.msc2762.receive.state_event:m.room.member", "readRoom"],
        ["com.beeper.capabilities.receive.room_account_data:m.tag", "readRoom"],
        ["org.matrix.msc4407.receive.sticky_event", "readRoom"],
        ["org.matrix.msc4157.send.delayed_event", "liveSessions"],
        ["org.matrix.msc4157.update_delayed_event", "liveSessions"],
        ["org.matrix.msc4407.send.sticky_event", "liveSessions"],
        ["org.matrix.msc4515.rtc_transports", "liveConnection"],
        ["org.matrix.msc4533.rtc_livekit_get_token", "liveConnection"],
        [
            "org.matrix.msc4533.rtc_livekit_delegate_delayed_leave",
            "liveConnection",
        ],
        ["m.always_on_screen", "stayOpen"],
        ["org.matrix.msc2931.always_on_screen", "stayOpen"],
        ["org.matrix.msc2931.navigate", "stayOpen"],
        ["org.matrix.msc4039.upload_file", "files"],
        ["org.matrix.msc4039.download_file", "files"],
        ["org.matrix.msc3973.user_directory_search", "people"],
        ["m.capability.screenshot", "other"],
        ["io.element.requires_client", "other"],
        ["com.example.unknown", "other"],
    ])("classifies %s as %s", (cap, group) => {
        expect(capabilityGroupId(cap, ROOM)).toBe(group);
    });

    it("depends on the room for timeline capabilities", () => {
        expect(
            capabilityGroupId("org.matrix.msc2762.timeline:!a:x", "!a:x"),
        ).toBe("readRoom");
        expect(
            capabilityGroupId("org.matrix.msc2762.timeline:!a:x", "!b:x"),
        ).toBe("otherRooms");
    });
});

describe("groupCapabilities", () => {
    it("returns nothing for no capabilities", () => {
        expect(groupCapabilities([], ROOM)).toEqual([]);
    });

    it("omits empty groups", () => {
        const groups = groupCapabilities(
            [
                "m.capability.screenshot",
                "org.matrix.msc2762.send.event:m.room.message",
                "org.matrix.msc2762.receive.state_event:m.room.member",
            ],
            ROOM,
        );
        expect(groups).toEqual([
            {
                id: "sendMessages",
                sensitive: true,
                capabilities: ["org.matrix.msc2762.send.event:m.room.message"],
            },
            {
                id: "readRoom",
                sensitive: false,
                capabilities: [
                    "org.matrix.msc2762.receive.state_event:m.room.member",
                ],
            },
            {
                id: "other",
                sensitive: false,
                capabilities: ["m.capability.screenshot"],
            },
        ]);
    });

    it("orders groups by the fixed order, not by input order", () => {
        const groups = groupCapabilities(
            [
                "org.matrix.msc3973.user_directory_search",
                "org.matrix.msc2931.navigate",
                "org.matrix.msc4039.upload_file",
                "org.matrix.msc4515.rtc_transports",
                "org.matrix.msc3819.send.to_device:x",
                "org.matrix.msc2762.timeline:*",
                "org.matrix.msc2762.send.state_event:m.room.topic",
                "org.matrix.msc2762.send.event:m.room.message",
                "org.matrix.msc2762.receive.event:m.room.message",
                "m.capability.screenshot",
            ],
            ROOM,
        ).map((g) => g.id);
        expect(groups).toEqual([
            "sendMessages",
            "changeRoom",
            "otherRooms",
            "deviceMessages",
            "readRoom",
            "liveConnection",
            "stayOpen",
            "files",
            "people",
            "other",
        ]);
    });

    it("keeps capabilities inside a group in input order", () => {
        const groups = groupCapabilities(
            [
                "org.matrix.msc2762.send.state_event:m.room.topic",
                "org.matrix.msc2762.send.state_event:m.room.name",
                "org.matrix.msc2762.send.state_event:m.room.avatar",
            ],
            ROOM,
        );
        expect(groups).toHaveLength(1);
        expect(groups[0]!.capabilities).toEqual([
            "org.matrix.msc2762.send.state_event:m.room.topic",
            "org.matrix.msc2762.send.state_event:m.room.name",
            "org.matrix.msc2762.send.state_event:m.room.avatar",
        ]);
    });

    it("marks only sendMessages, changeRoom, otherRooms and deviceMessages sensitive", () => {
        const groups = groupCapabilities(
            [
                "m.sticker",
                "org.matrix.msc2762.send.state_event:m.room.topic",
                "org.matrix.msc2762.timeline:*",
                "org.matrix.msc3819.receive.to_device:x",
                "org.matrix.msc2762.receive.event:m.room.message",
                "org.matrix.msc4157.send.delayed_event",
                "m.always_on_screen",
                "org.matrix.msc4039.upload_file",
                "org.matrix.msc3973.user_directory_search",
                "m.capability.screenshot",
            ],
            ROOM,
        );
        expect(groups.map((g) => [g.id, g.sensitive])).toEqual([
            ["sendMessages", true],
            ["changeRoom", true],
            ["otherRooms", true],
            ["deviceMessages", true],
            ["readRoom", false],
            ["liveSessions", false],
            ["stayOpen", false],
            ["files", false],
            ["people", false],
            ["other", false],
        ]);
    });
});

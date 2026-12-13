import { describe, it, expect } from "vitest";
import {
    dedupeParticipants,
    connStateLabel,
    toggleMute,
    toggleDeafen,
    sfuJwtUrl,
    pickLivekitTransport,
    isWsSfuUrl,
    pickOwnLivekitTransport,
    livekitServiceUrls,
    isAdvertisedServiceUrl,
    remoteLivekitTargets,
    livekitTargetKey,
    screenShareCaptureResolution,
    callEndedMembershipMessage,
    identityToUserId,
    usersFromIdentities,
    callBannerDecision,
    callControlMode,
    isRecentlyLeftHere,
    mutedIdentities,
    memberPublishTransport,
    audibleSpeakerIds,
    shownSpeakingUserIds,
} from "./voiceCall";

describe("mutedIdentities", () => {
    it("counts a participant with a closed mic or none as muted", () => {
        expect(
            mutedIdentities([
                { identity: "a", micOn: true },
                { identity: "b", micOn: false },
            ]),
        ).toEqual(["b"]);
    });
    it("trusts the connection a device publishes on over those it only listens on", () => {
        expect(
            mutedIdentities([
                { identity: "a", micOn: false },
                { identity: "a", micOn: true },
                { identity: "b", micOn: false },
                { identity: "b", micOn: false },
            ]),
        ).toEqual(["b"]);
    });
});

describe("screenShareCaptureResolution", () => {
    it("maps a known resolution key and frame rate", () => {
        expect(screenShareCaptureResolution("1440", 60)).toEqual({
            width: 2560,
            height: 1440,
            frameRate: 60,
        });
    });
    it("falls back to 1080p for an unknown key", () => {
        expect(screenShareCaptureResolution("bogus", 30)).toEqual({
            width: 1920,
            height: 1080,
            frameRate: 30,
        });
    });
    it("falls back to 30 fps for a non-preset rate", () => {
        expect(screenShareCaptureResolution("720", 24).frameRate).toBe(30);
    });
});

describe("dedupeParticipants", () => {
    it("keeps one entry per user (earliest join wins) sorted by join time", () => {
        const list = [
            { userId: "@b:s", deviceId: "B1", joinedTs: 200 },
            { userId: "@a:s", deviceId: "A2", joinedTs: 300 },
            { userId: "@a:s", deviceId: "A1", joinedTs: 100 },
        ];
        expect(dedupeParticipants(list)).toEqual([
            { userId: "@a:s", deviceId: "A1", joinedTs: 100 },
            { userId: "@b:s", deviceId: "B1", joinedTs: 200 },
        ]);
    });
    it("handles empty input", () => {
        expect(dedupeParticipants([])).toEqual([]);
    });
});

describe("connStateLabel", () => {
    it("labels each state", () => {
        expect(connStateLabel("connecting")).toBe("Connecting…");
        expect(connStateLabel("connected")).toBe("Voice connected");
        expect(connStateLabel("reconnecting")).toBe("Reconnecting…");
        expect(connStateLabel(null)).toBe("");
    });
});

describe("mute/deafen transitions (Discord semantics)", () => {
    const base = { micMuted: false, deafened: false, mutedByDeafen: false };
    it("toggleMute flips the mic", () => {
        expect(toggleMute(base)).toEqual({
            micMuted: true,
            deafened: false,
            mutedByDeafen: false,
        });
    });
    it("deafen forces mute and remembers it did so", () => {
        expect(toggleDeafen(base)).toEqual({
            micMuted: true,
            deafened: true,
            mutedByDeafen: true,
        });
    });
    it("un-deafen restores mic only when the deafen muted it", () => {
        expect(
            toggleDeafen({
                micMuted: true,
                deafened: true,
                mutedByDeafen: true,
            }),
        ).toEqual(base);
    });
    it("un-deafen keeps mic muted when the user muted first", () => {
        const manualThenDeafened = toggleDeafen(toggleMute(base));
        expect(manualThenDeafened).toEqual({
            micMuted: true,
            deafened: true,
            mutedByDeafen: false,
        });
        expect(toggleDeafen(manualThenDeafened)).toEqual({
            micMuted: true,
            deafened: false,
            mutedByDeafen: false,
        });
    });
    it("unmuting while deafened also un-deafens", () => {
        expect(
            toggleMute({ micMuted: true, deafened: true, mutedByDeafen: true }),
        ).toEqual(base);
    });
});

describe("sfuJwtUrl", () => {
    it("appends /sfu/get and tolerates a trailing slash", () => {
        expect(sfuJwtUrl("https://lk.example/jwt")).toBe(
            "https://lk.example/jwt/sfu/get",
        );
        expect(sfuJwtUrl("https://lk.example/jwt/")).toBe(
            "https://lk.example/jwt/sfu/get",
        );
    });
});

describe("pickLivekitTransport", () => {
    const focus = {
        type: "livekit",
        livekit_service_url: "https://lk.example/jwt",
    };
    it("prefers an existing member's transport (their alias wins)", () => {
        const member = { ...focus, livekit_alias: "!other:alias" };
        expect(pickLivekitTransport([member], [focus], "!room:s")).toEqual({
            serviceUrl: "https://lk.example/jwt",
            alias: "!other:alias",
        });
    });
    it("falls back to configured foci with the room id as alias", () => {
        expect(pickLivekitTransport([], [focus], "!room:s")).toEqual({
            serviceUrl: "https://lk.example/jwt",
            alias: "!room:s",
        });
    });
    it("falls back to the room id when a member alias is not a string", () => {
        const member = { ...focus, livekit_alias: 42 };
        expect(pickLivekitTransport([member], [], "!room:s")).toEqual({
            serviceUrl: "https://lk.example/jwt",
            alias: "!room:s",
        });
    });
    it("ignores non-livekit and malformed entries", () => {
        expect(
            pickLivekitTransport(
                [{ type: "other" }, null],
                [{ type: "livekit" }],
                "!r:s",
            ),
        ).toBeNull();
    });
});

describe("callEndedMembershipMessage", () => {
    const me = "@me:server";
    const other = "@mod:server";
    it("names a ban regardless of who acted", () => {
        expect(callEndedMembershipMessage("ban", other, me)).toBe(
            "You were banned from this room - call ended",
        );
    });
    it("names a kick (removed by someone else)", () => {
        expect(callEndedMembershipMessage("leave", other, me)).toBe(
            "You were removed from this room - call ended",
        );
    });
    it("names a self-leave", () => {
        expect(callEndedMembershipMessage("leave", me, me)).toBe(
            "You left this room - call ended",
        );
    });
    it("treats an unknown sender as a self-leave (member already pruned)", () => {
        // Leaving from another device can drop my member object before this
        // fires; an absent sender must read as "You left", not "You were removed".
        expect(callEndedMembershipMessage("leave", undefined, me)).toBe(
            "You left this room - call ended",
        );
    });
    it("returns null for a still-present membership", () => {
        expect(callEndedMembershipMessage("join", other, me)).toBeNull();
        expect(callEndedMembershipMessage("invite", undefined, me)).toBeNull();
        expect(callEndedMembershipMessage("knock", me, me)).toBeNull();
    });
});

describe("identityToUserId / usersFromIdentities", () => {
    it("strips the device suffix from an identity", () => {
        expect(identityToUserId("@alice:example.org:DEVABC")).toBe(
            "@alice:example.org",
        );
    });
    it("collapses multiple devices of one user to a single user id", () => {
        const users = usersFromIdentities([
            "@alice:example.org:DEV1",
            "@alice:example.org:DEV2",
            "@bob:example.org:DEV9",
        ]);
        expect(users).toEqual(
            new Set(["@alice:example.org", "@bob:example.org"]),
        );
    });
    it("is empty for no identities", () => {
        expect(usersFromIdentities([])).toEqual(new Set());
    });
});

describe("callBannerDecision", () => {
    const me = "@me:s";

    it("shows Leave while in a call with others", () => {
        expect(
            callBannerDecision({
                inThisCall: true,
                participantUserIds: [me, "@a:s"],
                selfUserId: me,
                recentlyLeftHere: false,
            }),
        ).toEqual({ visible: true, action: "leave" });
    });

    it("shows Leave while in a call alone (ringing out / solo host)", () => {
        expect(
            callBannerDecision({
                inThisCall: true,
                participantUserIds: [me],
                selfUserId: me,
                recentlyLeftHere: false,
            }),
        ).toEqual({ visible: true, action: "leave" });
    });

    it("shows Join when someone else is in a call we are not in", () => {
        expect(
            callBannerDecision({
                inThisCall: false,
                participantUserIds: [me, "@a:s"],
                selfUserId: me,
                recentlyLeftHere: false,
            }),
        ).toEqual({ visible: true, action: "join" });
    });

    it("shows Join when another user is alone in a call we started watching", () => {
        expect(
            callBannerDecision({
                inThisCall: false,
                participantUserIds: ["@a:s"],
                selfUserId: me,
                recentlyLeftHere: false,
            }),
        ).toEqual({ visible: true, action: "join" });
    });

    it("hides when the roster is empty and we are not in the call", () => {
        expect(
            callBannerDecision({
                inThisCall: false,
                participantUserIds: [],
                selfUserId: me,
                recentlyLeftHere: false,
            }),
        ).toEqual({ visible: false, action: null });
    });

    // The bug this item fixes: leaving a call we were alone in flips
    // inThisCall false a beat before our own stale membership leaves the
    // roster. That transient state must never render a "Join" banner for a
    // call whose only member is us.
    it("never yields a can-join state on a leave-while-alone transition", () => {
        const decision = callBannerDecision({
            inThisCall: false,
            participantUserIds: [me],
            selfUserId: me,
            recentlyLeftHere: true,
        });
        expect(decision).toEqual({ visible: false, action: null });
        expect(decision.visible && decision.action === "join").toBe(false);
    });

    it("treats every participant as another user before self is known", () => {
        expect(
            callBannerDecision({
                inThisCall: false,
                participantUserIds: ["@a:s"],
                selfUserId: null,
                recentlyLeftHere: false,
            }),
        ).toEqual({ visible: true, action: "join" });
    });

    it("shows Join for a self-only roster once the leave window has passed (multi-device / ghost)", () => {
        expect(
            callBannerDecision({
                inThisCall: false,
                participantUserIds: [me],
                selfUserId: me,
                recentlyLeftHere: false,
            }),
        ).toEqual({ visible: true, action: "join" });
    });
    it("stays hidden for a self-only roster inside the leave window (flicker suppression)", () => {
        expect(
            callBannerDecision({
                inThisCall: false,
                participantUserIds: [me],
                selfUserId: me,
                recentlyLeftHere: true,
            }),
        ).toEqual({ visible: false, action: null });
    });
});

describe("callControlMode", () => {
    const self = "@me:s";
    it("in the call → controls, whoever else is in the roster", () => {
        expect(
            callControlMode({
                inThisCall: true,
                participantUserIds: [self],
                selfUserId: self,
                recentlyLeftHere: false,
            }),
        ).toBe("controls");
        expect(
            callControlMode({
                inThisCall: true,
                participantUserIds: [self, "@a:s"],
                selfUserId: self,
                recentlyLeftHere: false,
            }),
        ).toBe("controls");
    });
    it("not in the call, another user present → join", () => {
        expect(
            callControlMode({
                inThisCall: false,
                participantUserIds: ["@a:s"],
                selfUserId: self,
                recentlyLeftHere: false,
            }),
        ).toBe("join");
    });
    it("not in the call, empty roster → join (fresh start stays available)", () => {
        expect(
            callControlMode({
                inThisCall: false,
                participantUserIds: [],
                selfUserId: self,
                recentlyLeftHere: false,
            }),
        ).toBe("join");
    });
    it("solo-leave transient (only our own stale membership) → none", () => {
        expect(
            callControlMode({
                inThisCall: false,
                participantUserIds: [self],
                selfUserId: self,
                recentlyLeftHere: true,
            }),
        ).toBe("none");
    });
    it("not in the call, self plus another → join (someone else is here)", () => {
        expect(
            callControlMode({
                inThisCall: false,
                participantUserIds: [self, "@a:s"],
                selfUserId: self,
                recentlyLeftHere: false,
            }),
        ).toBe("join");
    });
    it("self unknown → falls back to join, never hides (no stale detection)", () => {
        expect(
            callControlMode({
                inThisCall: false,
                participantUserIds: [self],
                selfUserId: null,
                recentlyLeftHere: false,
            }),
        ).toBe("join");
    });
    it("self-only roster, just left here → none (flicker still dead)", () => {
        expect(
            callControlMode({
                inThisCall: false,
                participantUserIds: [self],
                selfUserId: self,
                recentlyLeftHere: true,
            }),
        ).toBe("none");
    });
    it("self-only roster, NOT recently left here → join (multi-device restored)", () => {
        expect(
            callControlMode({
                inThisCall: false,
                participantUserIds: [self],
                selfUserId: self,
                recentlyLeftHere: false,
            }),
        ).toBe("join");
    });
});

describe("isRecentlyLeftHere", () => {
    it("is true within the window for the same room", () => {
        expect(
            isRecentlyLeftHere(
                { roomId: "!a:s", ts: 1000 },
                "!a:s",
                1000 + 9_999,
            ),
        ).toBe(true);
    });
    it("is false once the window has elapsed", () => {
        expect(
            isRecentlyLeftHere(
                { roomId: "!a:s", ts: 1000 },
                "!a:s",
                1000 + 10_000,
            ),
        ).toBe(false);
    });
    it("is false for a different room (per-room isolation)", () => {
        expect(
            isRecentlyLeftHere({ roomId: "!a:s", ts: 1000 }, "!b:s", 1000 + 1),
        ).toBe(false);
    });
    it("is false when nothing was left", () => {
        expect(isRecentlyLeftHere(null, "!a:s", 5000)).toBe(false);
    });
});

describe("multi-SFU transport selection", () => {
    const lk = (url: string, alias?: string) => ({
        type: "livekit",
        livekit_service_url: url,
        ...(alias ? { livekit_alias: alias } : {}),
    });

    it("publishes to our own homeserver's first LiveKit focus", () => {
        expect(
            pickOwnLivekitTransport(
                [{ type: "other" }, lk("https://own.example/")],
                "!r:x",
            ),
        ).toEqual({ serviceUrl: "https://own.example/", alias: "!r:x" });
        expect(pickOwnLivekitTransport([], "!r:x")).toBeNull();
    });

    it("listens on every other SFU once, skipping the one we publish to", () => {
        const own = livekitTargetKey({
            serviceUrl: "https://own.example",
            alias: "!r:x",
        });
        const targets = remoteLivekitTargets(
            [
                lk("https://own.example/", "!r:x"),
                lk("https://matrix.org.example", "!r:x"),
                lk("https://matrix.org.example/", "!r:x"),
                lk("https://third.example"),
                { type: "not-livekit" },
                undefined,
            ],
            own,
            "!r:x",
        );
        expect([...targets.values()]).toEqual([
            { serviceUrl: "https://matrix.org.example", alias: "!r:x" },
            { serviceUrl: "https://third.example", alias: "!r:x" },
        ]);
    });
});

describe("memberPublishTransport", () => {
    const a = { type: "livekit", livekit_service_url: "https://a.example" };
    const b = { type: "livekit", livekit_service_url: "https://b.example" };

    it("reads a multi_sfu or m.rtc.member member's first transport", () => {
        const members = [
            { transports: [a], focusSelection: "multi_sfu" },
            { transports: [b, a], focusSelection: "multi_sfu" },
            { transports: [b], focusSelection: null },
        ];
        expect(memberPublishTransport(members, 1)).toBe(b);
        expect(memberPublishTransport(members, 2)).toBe(b);
    });

    it("puts an oldest_membership member on the oldest member's SFU", () => {
        const members = [
            { transports: [a], focusSelection: "multi_sfu" },
            { transports: [b], focusSelection: "oldest_membership" },
        ];
        expect(memberPublishTransport(members, 1)).toBe(a);
    });

    it("lets the oldest oldest_membership member keep its own preference", () => {
        const members = [
            { transports: [a], focusSelection: "oldest_membership" },
            { transports: [b], focusSelection: "oldest_membership" },
        ];
        expect(memberPublishTransport(members, 0)).toBe(a);
        expect(memberPublishTransport(members, 1)).toBe(a);
    });

    it("has no transport for an unknown focus selection or member", () => {
        const members = [{ transports: [a], focusSelection: "elsewhere" }];
        expect(memberPublishTransport(members, 0)).toBeUndefined();
        expect(memberPublishTransport(members, 1)).toBeUndefined();
    });
});

describe("audibleSpeakerIds", () => {
    const ids = ["@me:x:D1", "@bob:x:B1"];

    it("keeps our own identity while our mic is open", () => {
        expect(audibleSpeakerIds(ids, "@me:x", false)).toEqual(ids);
    });

    it("drops our own identity when our mic is closed", () => {
        expect(audibleSpeakerIds(ids, "@me:x", true)).toEqual(["@bob:x:B1"]);
    });

    it("keeps everything when our user id is unknown", () => {
        expect(audibleSpeakerIds(ids, null, true)).toEqual(ids);
    });
});

describe("shownSpeakingUserIds", () => {
    const base = {
        identities: ["@me:x:D1", "@bob:x:B1", "@bob:x:B2"],
        soundUserIds: [] as string[],
        ownUserId: "@me:x",
        micMuted: false,
        deafened: false,
    };

    it("lights remote speakers and our own voice while listening with an open mic", () => {
        expect([...shownSpeakingUserIds(base)].sort()).toEqual([
            "@bob:x",
            "@me:x",
        ]);
    });

    it("lights nothing while deafened, even with remote voices and soundboard plays", () => {
        expect(
            shownSpeakingUserIds({
                ...base,
                soundUserIds: ["@carol:x"],
                micMuted: true,
                deafened: true,
            }).size,
        ).toBe(0);
    });

    it("drops our own tile while our mic is muted but we can still hear", () => {
        expect([...shownSpeakingUserIds({ ...base, micMuted: true })]).toEqual([
            "@bob:x",
        ]);
    });

    it("keeps soundboard plays while listening with a closed mic", () => {
        const set = shownSpeakingUserIds({
            ...base,
            micMuted: true,
            soundUserIds: ["@carol:x"],
        });
        expect(set.has("@carol:x")).toBe(true);
        expect(set.has("@me:x")).toBe(false);
    });
});

describe("livekitServiceUrls", () => {
    it("keeps only LiveKit foci with a string URL", () => {
        expect(
            livekitServiceUrls([
                { type: "livekit", livekit_service_url: "https://a.example" },
                { type: "other", livekit_service_url: "https://b.example" },
                { type: "livekit", livekit_service_url: 3 },
                null,
            ]),
        ).toEqual(["https://a.example"]);
    });

    it("accepts the MSC4195 m.livekit type as well", () => {
        expect(
            livekitServiceUrls([
                { type: "m.livekit", livekit_service_url: "https://a.example" },
            ]),
        ).toEqual(["https://a.example"]);
    });

    it("reads the MSC4195 WebSocket url form (tuwunel)", () => {
        const foci = [
            { type: "livekit", url: "wss://rtc.example/livekit/sfu" },
            { type: "m.livekit", url: "wss://rtc.example/livekit/sfu" },
            { type: "livekit", url: "https://not-a-websocket.example" },
        ];
        expect(livekitServiceUrls(foci)).toEqual([
            "wss://rtc.example/livekit/sfu",
            "wss://rtc.example/livekit/sfu",
        ]);
        expect(pickLivekitTransport([], foci, "!r:x")).toEqual({
            serviceUrl: "wss://rtc.example/livekit/sfu",
            alias: "!r:x",
            serverName: undefined,
        });
        expect(isWsSfuUrl("wss://rtc.example/livekit/sfu")).toBe(true);
        expect(isWsSfuUrl("https://livekit-jwt.example")).toBe(false);
    });

    it("reads nothing from a non-array", () => {
        expect(livekitServiceUrls({ type: "livekit" })).toEqual([]);
        expect(livekitServiceUrls(undefined)).toEqual([]);
    });
});

describe("isAdvertisedServiceUrl", () => {
    const advertised = ["https://LK.example/jwt/"];

    it("matches ignoring a trailing slash and host case", () => {
        expect(
            isAdvertisedServiceUrl("https://lk.example/jwt", advertised),
        ).toBe(true);
    });

    it("refuses another host, path or port", () => {
        for (const url of [
            "https://evil.example/jwt",
            "https://lk.example/other",
            "https://lk.example:8443/jwt",
            "https://lk.example.evil.example/jwt",
        ])
            expect(isAdvertisedServiceUrl(url, advertised)).toBe(false);
    });

    it("refuses plain http and credentials", () => {
        expect(
            isAdvertisedServiceUrl("http://lk.example/jwt", [
                "http://lk.example/jwt",
            ]),
        ).toBe(false);
        expect(
            isAdvertisedServiceUrl("https://u:p@lk.example/jwt", advertised),
        ).toBe(false);
    });

    it("refuses garbage and an empty list", () => {
        expect(isAdvertisedServiceUrl("not a url", advertised)).toBe(false);
        expect(isAdvertisedServiceUrl("https://lk.example/jwt", [])).toBe(
            false,
        );
    });
});

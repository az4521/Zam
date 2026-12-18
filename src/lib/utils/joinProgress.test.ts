import { describe, it, expect } from "vitest";
import {
    classifyJoinFailure,
    formatElapsed,
    isSummaryEndpointMissing,
    joinSpeedHint,
    parseJoinAddress,
    parseRoomSummary,
    readJoinLookup,
} from "./joinProgress";

/** The shape matrix-js-sdk's ConnectionError has: an Error named so. */
class ConnectionError extends Error {
    get name(): string {
        return "ConnectionError";
    }
}

/** A MatrixError / HTTPError as the SDK throws it. */
function httpError(httpStatus: number, errcode?: string) {
    return Object.assign(new Error(errcode ?? `HTTP ${httpStatus}`), {
        httpStatus,
        errcode,
        data: errcode ? { errcode, error: "server said no" } : {},
    });
}

describe("formatElapsed", () => {
    it("shows m:ss under an hour", () => {
        expect(formatElapsed(0)).toBe("0:00");
        expect(formatElapsed(59_000)).toBe("0:59");
        expect(formatElapsed(180_000)).toBe("3:00");
        expect(formatElapsed(900_000)).toBe("15:00");
        expect(formatElapsed(3_599_999)).toBe("59:59");
    });

    it("shows h:mm:ss from an hour", () => {
        expect(formatElapsed(3_600_000)).toBe("1:00:00");
        expect(formatElapsed(3_723_000)).toBe("1:02:03");
        expect(formatElapsed(36_000_000)).toBe("10:00:00");
    });

    it("floors part seconds and clamps nonsense to zero", () => {
        expect(formatElapsed(1_999)).toBe("0:01");
        expect(formatElapsed(-5_000)).toBe("0:00");
        expect(formatElapsed(NaN)).toBe("0:00");
    });
});

describe("joinSpeedHint", () => {
    it("gives no hint when the own server is in the room, however large", () => {
        expect(
            joinSpeedHint({ memberCount: 50_000, ownServerInRoom: true }),
        ).toBeNull();
    });

    it("warns of a slow join for a large room the own server is not in", () => {
        expect(
            joinSpeedHint({ memberCount: 1000, ownServerInRoom: false }),
        ).toBe("slow");
        expect(
            joinSpeedHint({ memberCount: 8243, ownServerInRoom: false }),
        ).toBe("slow");
    });

    it("hedges for a large room when the server list is unknown", () => {
        expect(
            joinSpeedHint({ memberCount: 1000, ownServerInRoom: null }),
        ).toBe("maybe");
    });

    it("gives no hint below 1000 members or without a count", () => {
        expect(
            joinSpeedHint({ memberCount: 999, ownServerInRoom: false }),
        ).toBeNull();
        expect(
            joinSpeedHint({ memberCount: 999, ownServerInRoom: null }),
        ).toBeNull();
        expect(
            joinSpeedHint({ memberCount: null, ownServerInRoom: false }),
        ).toBeNull();
    });
});

describe("classifyJoinFailure", () => {
    it("treats a ConnectionError as a timeout", () => {
        expect(
            classifyJoinFailure(
                new ConnectionError("fetch failed: Failed to fetch"),
            ),
        ).toBe("timeout");
        // A plain object carrying the name counts too (another realm's class).
        expect(classifyJoinFailure({ name: "ConnectionError" })).toBe(
            "timeout",
        );
    });

    it("treats HTTP 408, 504 and 524 as a timeout", () => {
        expect(classifyJoinFailure(httpError(408))).toBe("timeout");
        expect(classifyJoinFailure(httpError(504))).toBe("timeout");
        expect(classifyJoinFailure(httpError(524))).toBe("timeout");
    });

    it("keeps every other failure as other", () => {
        expect(classifyJoinFailure(httpError(403, "M_FORBIDDEN"))).toBe(
            "other",
        );
        expect(classifyJoinFailure(httpError(404, "M_NOT_FOUND"))).toBe(
            "other",
        );
        expect(classifyJoinFailure(httpError(500))).toBe("other");
        expect(classifyJoinFailure(new Error("boom"))).toBe("other");
        expect(classifyJoinFailure(null)).toBe("other");
        expect(classifyJoinFailure("ConnectionError")).toBe("other");
    });
});

describe("parseJoinAddress", () => {
    it("accepts an alias", () => {
        expect(parseJoinAddress("#matrix:matrix.org")).toEqual({
            kind: "alias",
            address: "#matrix:matrix.org",
        });
        expect(parseJoinAddress("  #room:example.org:8448 ")).toEqual({
            kind: "alias",
            address: "#room:example.org:8448",
        });
    });

    it("accepts a room id with a server part", () => {
        expect(parseJoinAddress("!abc123:matrix.org")).toEqual({
            kind: "roomId",
            address: "!abc123:matrix.org",
        });
    });

    it("accepts a room v12 id with no server part", () => {
        expect(
            parseJoinAddress("!wGNXd7iFbnmlg3zUuAsXbPz_wZb2Jm1DZFz8mHtpaYE"),
        ).toEqual({
            kind: "roomId",
            address: "!wGNXd7iFbnmlg3zUuAsXbPz_wZb2Jm1DZFz8mHtpaYE",
        });
    });

    it("accepts a matrix.to link to an alias", () => {
        expect(
            parseJoinAddress("https://matrix.to/#/%23matrix%3Amatrix.org"),
        ).toEqual({ kind: "alias", address: "#matrix:matrix.org" });
        expect(
            parseJoinAddress(" https://matrix.to/#/#room:example.org "),
        ).toEqual({ kind: "alias", address: "#room:example.org" });
    });

    it("keeps a room link's via servers and drops its event", () => {
        expect(
            parseJoinAddress(
                "https://matrix.to/#/!abc:example.org/$ev?via=example.org&via=matrix.org",
            ),
        ).toEqual({
            kind: "roomId",
            address: "!abc:example.org",
            via: ["example.org", "matrix.org"],
        });
    });

    it("accepts matrix: URIs", () => {
        expect(parseJoinAddress("matrix:r/room:example.org")).toEqual({
            kind: "alias",
            address: "#room:example.org",
        });
        expect(
            parseJoinAddress("matrix:roomid/abc:example.org?via=example.org"),
        ).toEqual({
            kind: "roomId",
            address: "!abc:example.org",
            via: ["example.org"],
        });
    });

    it("rejects anything else", () => {
        for (const input of [
            "",
            "   ",
            "matrix",
            "#",
            "#room",
            "#room:",
            "#:server",
            "#my room:server",
            "!",
            "!:server",
            "!id:",
            "!id with space",
            "@user:server",
            "https://matrix.to/#/@user:server",
            "https://matrix.to/#/",
            "https://example.org/#/#room:server",
            "matrix:u/user:server",
        ]) {
            expect(parseJoinAddress(input), input).toBeNull();
        }
    });
});

describe("parseRoomSummary", () => {
    it("reads the fields the preview shows", () => {
        expect(
            parseRoomSummary({
                room_id: "!hq:matrix.org",
                canonical_alias: "#matrix:matrix.org",
                name: "Matrix HQ",
                topic: "The room",
                avatar_url: "mxc://matrix.org/abc",
                num_joined_members: 8243,
                room_type: "m.space",
                join_rule: "public",
                membership: "leave",
                world_readable: true,
            }),
        ).toEqual({
            roomId: "!hq:matrix.org",
            canonicalAlias: "#matrix:matrix.org",
            name: "Matrix HQ",
            topic: "The room",
            avatarMxc: "mxc://matrix.org/abc",
            memberCount: 8243,
            isSpace: true,
            joinRule: "public",
            membership: "leave",
        });
    });

    it("fills absent or malformed fields with null", () => {
        expect(
            parseRoomSummary({
                room_id: "!r:s",
                name: "",
                topic: 4,
                num_joined_members: "lots",
            }),
        ).toEqual({
            roomId: "!r:s",
            canonicalAlias: null,
            name: null,
            topic: null,
            avatarMxc: null,
            memberCount: null,
            isSpace: false,
            joinRule: null,
            membership: null,
        });
    });

    it("rejects a body without a room id", () => {
        expect(parseRoomSummary({ name: "x" })).toBeNull();
        expect(parseRoomSummary(null)).toBeNull();
        expect(parseRoomSummary("room")).toBeNull();
    });
});

describe("readJoinLookup", () => {
    const summary = {
        roomId: "!hq:matrix.org",
        canonicalAlias: null,
        name: "HQ",
        topic: null,
        avatarMxc: null,
        memberCount: 10,
        isSpace: false,
        joinRule: null,
        membership: null,
    };
    const ok = <T>(value: T): PromiseSettledResult<T> => ({
        status: "fulfilled",
        value,
    });
    const fail = (reason: unknown): PromiseSettledResult<never> => ({
        status: "rejected",
        reason,
    });

    it("shows the preview with the alias's server list", () => {
        expect(
            readJoinLookup(
                ok(summary),
                ok({ roomId: "!hq:matrix.org", servers: ["a.org"] }),
            ),
        ).toEqual({ kind: "preview", preview: summary, servers: ["a.org"] });
    });

    it("leaves the server list unknown for a room id", () => {
        expect(readJoinLookup(ok(summary), ok(null))).toEqual({
            kind: "preview",
            preview: summary,
            servers: null,
        });
    });

    it("shows a summary even when the alias directory disagrees", () => {
        expect(
            readJoinLookup(ok(summary), fail(httpError(404, "M_NOT_FOUND"))),
        ).toEqual({ kind: "preview", preview: summary, servers: null });
    });

    it("reports an alias that does not exist", () => {
        expect(
            readJoinLookup(
                fail(httpError(404, "M_NOT_FOUND")),
                fail(httpError(404, "M_NOT_FOUND")),
            ),
        ).toEqual({ kind: "notFound" });
    });

    it("stays silent when the summary is unavailable", () => {
        expect(
            readJoinLookup(
                fail(httpError(404, "M_UNRECOGNIZED")),
                ok({ roomId: "!hq:matrix.org", servers: [] }),
            ),
        ).toEqual({ kind: "none" });
        expect(
            readJoinLookup(fail(httpError(404, "M_NOT_FOUND")), ok(null)),
        ).toEqual({ kind: "none" });
        expect(
            readJoinLookup(
                fail(new Error("offline")),
                fail(new Error("offline")),
            ),
        ).toEqual({ kind: "none" });
        expect(readJoinLookup(ok(null), ok(null))).toEqual({ kind: "none" });
    });
});

describe("isSummaryEndpointMissing", () => {
    it("recognizes a server without the endpoint", () => {
        expect(isSummaryEndpointMissing(httpError(404, "M_UNRECOGNIZED"))).toBe(
            true,
        );
        expect(isSummaryEndpointMissing(httpError(405))).toBe(true);
        expect(isSummaryEndpointMissing(httpError(501))).toBe(true);
        expect(isSummaryEndpointMissing(httpError(404))).toBe(true);
    });

    it("keeps the server's real answers", () => {
        expect(isSummaryEndpointMissing(httpError(404, "M_NOT_FOUND"))).toBe(
            false,
        );
        expect(isSummaryEndpointMissing(httpError(403, "M_FORBIDDEN"))).toBe(
            false,
        );
        expect(isSummaryEndpointMissing(httpError(429))).toBe(false);
        expect(isSummaryEndpointMissing(new Error("offline"))).toBe(false);
    });
});

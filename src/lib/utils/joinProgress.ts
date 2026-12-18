/**
 * Pure helpers for joining a room by address: which inputs are addresses at
 * all, the preview read from the room summary (MSC3266), the speed hint for
 * large rooms, the elapsed-time label and what a failed join means.
 *
 * `/join` is one blocking request and the server reports no progress, so
 * nothing here estimates one: the phases and the timer are only what the
 * client really knows. SDK-free so it can be unit-tested; `client.ts` makes
 * the requests and `stores/joins.svelte.ts` owns the running joins.
 */

import { getErrcode } from "$lib/utils/knock";
import { parseMatrixLink } from "$lib/utils/matrixLinks";

/** `joining`: the `/join` request is in flight. `loading`: it returned and
 *  the room's state and first messages are being fetched. */
export type JoinPhase = "joining" | "loading";

export interface JoinAddress {
    kind: "alias" | "roomId";
    /** The alias or room id: as typed, trimmed, or read from a link. */
    address: string;
    /** Servers to join through, from a matrix.to or matrix: link. */
    via?: string[];
}

// `!localpart:server` (a port allowed), or a room v12 id: `!` and an opaque
// hash with no server part.
const ROOM_ID_RE = /^![^\s:]+(?::[^\s:]+(?::\d+)?)?$/;

/**
 * The room address in `input`, or null when it isn't one: an alias, a room
 * id, or a matrix.to / matrix: link to a room (its via servers kept, an
 * event in it ignored).
 */
export function parseJoinAddress(input: string): JoinAddress | null {
    const raw = input.trim();
    if (raw.startsWith("#")) {
        const link = parseMatrixLink(raw);
        return link?.kind === "alias"
            ? { kind: "alias", address: link.alias }
            : null;
    }
    if (raw.startsWith("!"))
        return ROOM_ID_RE.test(raw) ? { kind: "roomId", address: raw } : null;
    const link = parseMatrixLink(raw);
    if (link?.kind === "alias")
        return withVia({ kind: "alias", address: link.alias }, link.via);
    if (link?.kind === "room" && ROOM_ID_RE.test(link.roomId))
        return withVia({ kind: "roomId", address: link.roomId }, link.via);
    return null;
}

function withVia(address: JoinAddress, via: string[]): JoinAddress {
    return via.length ? { ...address, via } : address;
}

/** Elapsed time as m:ss, and h:mm:ss from one hour. */
export function formatElapsed(ms: number): string {
    const total = Number.isFinite(ms) ? Math.max(0, Math.floor(ms / 1000)) : 0;
    const seconds = String(total % 60).padStart(2, "0");
    const hours = Math.floor(total / 3600);
    if (hours === 0) return `${Math.floor(total / 60)}:${seconds}`;
    const minutes = String(Math.floor(total / 60) % 60).padStart(2, "0");
    return `${hours}:${minutes}:${seconds}`;
}

/** Rooms this large take minutes to join for a server not yet in them. */
const LARGE_ROOM_MEMBERS = 1000;

/**
 * Whether to warn that a join may be slow. A server joining a large room it
 * isn't in yet fetches the room's whole state over federation; one already
 * in it joins locally. `ownServerInRoom` is null when unknown: a room id has
 * no alias resolution to list the room's servers.
 */
export function joinSpeedHint(input: {
    memberCount: number | null;
    ownServerInRoom: boolean | null;
}): "slow" | "maybe" | null {
    if (input.ownServerInRoom === true) return null;
    if (input.memberCount === null || input.memberCount < LARGE_ROOM_MEMBERS)
        return null;
    return input.ownServerInRoom === false ? "slow" : "maybe";
}

/** HTTP statuses a server or its proxy answers when it gave up waiting. */
const TIMEOUT_STATUSES = new Set([408, 504, 524]);

/**
 * `timeout` when the join was cut off rather than refused: the SDK's
 * ConnectionError (a server that drops the request without CORS headers
 * reaches the browser as a network error) or a 408/504/524. The server may
 * still have finished the join. `other` for everything else.
 */
export function classifyJoinFailure(err: unknown): "timeout" | "other" {
    if (typeof err !== "object" || err === null) return "other";
    if ("name" in err && err.name === "ConnectionError") return "timeout";
    return "httpStatus" in err &&
        typeof err.httpStatus === "number" &&
        TIMEOUT_STATUSES.has(err.httpStatus)
        ? "timeout"
        : "other";
}

/** What the Join dialog shows about a room before joining it. */
export interface JoinRoomPreview {
    roomId: string;
    canonicalAlias: string | null;
    name: string | null;
    topic: string | null;
    avatarMxc: string | null;
    memberCount: number | null;
    isSpace: boolean;
    joinRule: string | null;
    /** The account's membership, when the server says. */
    membership: string | null;
}

function text(value: unknown): string | null {
    return typeof value === "string" && value ? value : null;
}

/** Read a room summary response, or null when it names no room. */
export function parseRoomSummary(raw: unknown): JoinRoomPreview | null {
    if (typeof raw !== "object" || raw === null) return null;
    // Every field is read as unknown and checked below: server data.
    const r = raw as Record<string, unknown>;
    const roomId = text(r.room_id);
    if (!roomId) return null;
    const members = r.num_joined_members;
    return {
        roomId,
        canonicalAlias: text(r.canonical_alias),
        name: text(r.name),
        topic: text(r.topic),
        avatarMxc: text(r.avatar_url),
        memberCount:
            typeof members === "number" && Number.isFinite(members)
                ? members
                : null,
        isSpace: r.room_type === "m.space",
        joinRule: text(r.join_rule),
        membership: text(r.membership),
    };
}

export type JoinLookup =
    | { kind: "preview"; preview: JoinRoomPreview; servers: string[] | null }
    | { kind: "notFound" }
    /** Nothing to show: the summary is unsupported or failed. */
    | { kind: "none" };

/**
 * Combine the room summary with the alias resolution (a null value for a
 * room id, which has none). A summary is shown whenever there is one; only
 * the alias directory saying M_NOT_FOUND means there is no room, since a
 * summary can fail for rooms that exist (a server without the endpoint, or
 * one that can't reach the room).
 */
export function readJoinLookup(
    summary: PromiseSettledResult<JoinRoomPreview | null>,
    alias: PromiseSettledResult<{ roomId: string; servers: string[] } | null>,
): JoinLookup {
    if (summary.status === "fulfilled" && summary.value) {
        return {
            kind: "preview",
            preview: summary.value,
            servers:
                alias.status === "fulfilled"
                    ? (alias.value?.servers ?? null)
                    : null,
        };
    }
    if (
        alias.status === "rejected" &&
        getErrcode(alias.reason) === "M_NOT_FOUND"
    )
        return { kind: "notFound" };
    return { kind: "none" };
}

/**
 * Whether a failed room summary request means the server lacks that endpoint
 * (so the other path is worth a try), rather than a real answer about the
 * room (M_NOT_FOUND, M_FORBIDDEN) or a transient failure.
 */
export function isSummaryEndpointMissing(err: unknown): boolean {
    if (typeof err !== "object" || err === null) return false;
    const errcode = getErrcode(err);
    if (errcode === "M_UNRECOGNIZED") return true;
    const status = "httpStatus" in err ? err.httpStatus : undefined;
    if (status === 405 || status === 501) return true;
    return status === 404 && errcode === undefined;
}

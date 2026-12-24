/**
 * Who a LiveKit participant is. A token from lk-jwt-service's `/sfu/get` names
 * its holder "@user:server:DEVICE", which the whole app reads user and device
 * from. An MSC4195 token (the homeserver's, or `/get_token`) hides that behind
 * a hash of the user and their member id, and one call can hold both kinds:
 * Element Call takes the hashed one whenever the server offers it. Hashes are
 * turned back here, from the memberships of the calls we are in.
 */
import { createSha256 } from "$lib/utils/sha256";

export interface RtcMember {
    userId: string;
    deviceId: string;
    memberId: string;
}

/** Hashed identity -> "@user:server:DEVICE". Only the member's own homeserver
 *  can vouch for a user id, so nobody can claim another user's hash. */
const known = new Map<string, string>();

/** MSC4195: unpadded base64 of the SHA-256 of ["@user:server","member id"]. */
export function hashedRtcIdentity(userId: string, memberId: string): string {
    const hash = createSha256();
    hash.update(new TextEncoder().encode(JSON.stringify([userId, memberId])));
    return btoa(String.fromCharCode(...hash.digest())).replace(/=+$/, "");
}

const hashes = new Map<string, string>();

/** Learn who these members are on LiveKit. True when any was new. */
export function rememberRtcMembers(members: Iterable<RtcMember>): boolean {
    let learned = false;
    for (const { userId, deviceId, memberId } of members) {
        const key = JSON.stringify([userId, memberId]);
        let hash = hashes.get(key);
        if (!hash)
            hashes.set(key, (hash = hashedRtcIdentity(userId, memberId)));
        const identity = `${userId}:${deviceId}`;
        if (known.get(hash) === identity) continue;
        known.set(hash, identity);
        learned = true;
    }
    return learned;
}

/** "@user:server:DEVICE" for a LiveKit identity of either kind; one nobody's
 *  membership explains (yet) comes back unchanged. */
export function memberIdentity(raw: string): string {
    return known.get(raw) ?? raw;
}

/** Names the LiveKit room a token opens on the server at `url`, to tell two
 *  ways into the same room apart from two rooms. Null when it can't be read. */
export function livekitRoomKey(url: string, jwt: string): string | null {
    try {
        const part = jwt.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
        const room = JSON.parse(atob(part))?.video?.room;
        if (typeof room !== "string" || !room) return null;
        const u = new URL(url.replace(/^http/i, "ws"));
        return `${u.host}${u.pathname.replace(/\/+$/, "")}\u0000${room}`;
    } catch {
        return null;
    }
}

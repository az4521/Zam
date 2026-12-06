/**
 * Mention groups: Discord-style role pings. A room or space defines groups as
 * state events of type `moe.crafty.mention_group` (state_key = handle, content
 * `{ name, users }`). Typing `@handle` in a message pings every member of the
 * group. Pure logic only; the SDK reads live in client.ts.
 */

export const MENTION_GROUP_EVENT_TYPE = "moe.crafty.mention_group";

export interface MentionGroup {
    handle: string;
    name: string;
    users: string[];
    sourceRoomId: string;
}

export const MENTION_GROUP_HANDLE_RE = /^[\p{L}\p{N}_-]{1,32}$/u;

/** Handles that would collide with the built-in room-wide mentions. */
const RESERVED_HANDLES = new Set(["room", "here", "everyone"]);

/*
 * The one `@handle` token rule, shared by the ping logic and the render
 * highlight (see findGroupTokenSpans). A token may not follow a letter, digit,
 * "_", "@", ":", ".", "-" or "/", so "a@mods", "x.@mods" and "http://x/@mods"
 * are not mentions. It may not be followed by a letter, digit or "_". The soft
 * characters ":", "." and "-" after a handle only block when a letter, digit or
 * "_" follows them, so "@mods." and "@mods:" at a sentence end still ping.
 */
const TOKEN_PREFIX_BLOCKED_RE = /[\p{L}\p{N}_@:.\-/]/u;
const TOKEN_SUFFIX_BLOCKED_RE = /[\p{L}\p{N}_]/u;
const TOKEN_SUFFIX_SOFT_RE = /[:.-]/;

/** Lowercase, spaces to "-", drop anything outside the handle alphabet, cap at 32 code points. */
export function normalizeHandle(input: string): string {
    const cleaned = input
        .trim()
        .toLowerCase()
        .replace(/\s+/gu, "-")
        .replace(/[^\p{L}\p{N}_-]/gu, "");
    return Array.from(cleaned).slice(0, 32).join("");
}

export function validateHandle(handle: string): "ok" | "invalid" | "reserved" {
    if (RESERVED_HANDLES.has(handle.toLowerCase())) return "reserved";
    if (!MENTION_GROUP_HANDLE_RE.test(handle)) return "invalid";
    return "ok";
}

/**
 * Turn one state event into a group. Null when the content is not an object,
 * the name is not a non-empty string (so `{}`, a deleted group, reads as
 * nothing), or the handle is invalid. `users` keeps only Matrix user IDs,
 * deduplicated in their original order.
 */
export function parseMentionGroup(
    handle: string,
    content: unknown,
    sourceRoomId: string,
): MentionGroup | null {
    if (typeof content !== "object" || content === null) return null;
    if (Array.isArray(content)) return null;
    if (validateHandle(handle) !== "ok") return null;
    const raw = content as { name?: unknown; users?: unknown };
    if (typeof raw.name !== "string") return null;
    const name = raw.name.trim();
    if (name === "") return null;

    const users: string[] = [];
    const seen = new Set<string>();
    if (Array.isArray(raw.users)) {
        for (const entry of raw.users) {
            if (typeof entry !== "string") continue;
            if (!entry.startsWith("@") || !entry.includes(":")) continue;
            if (seen.has(entry)) continue;
            seen.add(entry);
            users.push(entry);
        }
    }

    return { handle, name, users, sourceRoomId };
}

/**
 * Merge layers of groups, nearest first (layers[0] is the room, then its
 * parent spaces in order). The first occurrence of a handle wins, compared
 * case-insensitively. The result is sorted by handle.
 */
export function mergeMentionGroups(layers: MentionGroup[][]): MentionGroup[] {
    const byHandle = new Map<string, MentionGroup>();
    for (const layer of layers) {
        for (const group of layer) {
            const key = group.handle.toLowerCase();
            if (!byHandle.has(key)) byHandle.set(key, group);
        }
    }
    return Array.from(byHandle.values()).sort((a, b) =>
        a.handle.toLowerCase() < b.handle.toLowerCase()
            ? -1
            : a.handle.toLowerCase() > b.handle.toLowerCase()
              ? 1
              : 0,
    );
}

/** The code point ending just before `index`, or "" at the start. */
function charBefore(text: string, index: number): string {
    if (index <= 0) return "";
    const low = text.charCodeAt(index - 1);
    if (low >= 0xdc00 && low <= 0xdfff && index >= 2) {
        return text.slice(index - 2, index);
    }
    return text.charAt(index - 1);
}

/** The code point starting at `index`, or "" at the end. */
function charAt(text: string, index: number): string {
    if (index >= text.length) return "";
    const cp = text.codePointAt(index);
    return cp === undefined ? "" : String.fromCodePoint(cp);
}

/** One `@handle` token found in a text. Offsets index the text the token was found in. */
export interface GroupTokenSpan {
    /** Offset of the "@". */
    start: number;
    /** Offset just past the handle. */
    end: number;
    /** The handle as given in the `handles` list. */
    handle: string;
}

/** Whether a handle ending just before `end` stands alone. */
function suffixAllowed(text: string, end: number): boolean {
    const after = charAt(text, end);
    if (after === "") return true;
    if (TOKEN_SUFFIX_BLOCKED_RE.test(after)) return false;
    if (!TOKEN_SUFFIX_SOFT_RE.test(after)) return true;
    const next = charAt(text, end + after.length);
    return next === "" || !TOKEN_SUFFIX_BLOCKED_RE.test(next);
}

/** The longest handle (from `names`, sorted longest first) that stands at `at`. */
function matchHandleAt(
    text: string,
    at: number,
    names: string[],
): GroupTokenSpan | null {
    const start = at + 1;
    for (const handle of names) {
        const end = start + handle.length;
        if (end > text.length) continue;
        if (text.slice(start, end).toLowerCase() !== handle.toLowerCase()) {
            continue;
        }
        if (!suffixAllowed(text, end)) continue;
        return { start: at, end, handle };
    }
    return null;
}

/**
 * Every standalone `@handle` token in the text, left to right and without
 * overlaps. Matching is case-insensitive, and at one "@" the longest handle
 * wins. Duplicate handles that differ only by case are matched once, under the
 * first spelling given. Offsets index the text as passed, so callers can copy
 * the matched text exactly as it was typed (or as it sits in HTML).
 */
export function findGroupTokenSpans(
    text: string,
    handles: string[],
): GroupTokenSpan[] {
    if (!text.includes("@")) return [];
    const seen = new Set<string>();
    const names: string[] = [];
    for (const handle of handles) {
        const key = handle.toLowerCase();
        if (handle === "" || seen.has(key)) continue;
        seen.add(key);
        names.push(handle);
    }
    if (!names.length) return [];
    names.sort((a, b) => b.length - a.length);

    const spans: GroupTokenSpan[] = [];
    let at = text.indexOf("@");
    while (at !== -1) {
        let resume = at + 1;
        const before = charBefore(text, at);
        if (before === "" || !TOKEN_PREFIX_BLOCKED_RE.test(before)) {
            const span = matchHandleAt(text, at, names);
            if (span) {
                spans.push(span);
                resume = span.end;
            }
        }
        at = text.indexOf("@", resume);
    }
    return spans;
}

/**
 * The groups whose `@handle` appears in the text as a standalone token. Case
 * insensitive, using the same token rule as findGroupTokenSpans. Returned in
 * the order of `groups`.
 */
export function findGroupMentions(
    text: string,
    groups: MentionGroup[],
): MentionGroup[] {
    const hit = new Set(
        findGroupTokenSpans(
            text,
            groups.map((group) => group.handle),
        ).map((span) => span.handle.toLowerCase()),
    );
    return groups.filter((group) => hit.has(group.handle.toLowerCase()));
}

/** The groups that list `userId` as a member, in the order given. */
export function groupsWithUser(
    groups: MentionGroup[],
    userId: string,
): MentionGroup[] {
    if (!userId) return [];
    return groups.filter((group) => group.users.includes(userId));
}

/**
 * The union of the members of every group mentioned in the text, deduplicated.
 * The sender is included when they belong to a mentioned group: the server never
 * pushes a user their own events, so this costs nothing and it lets the sender's
 * own message highlight through the same m.mentions path as everyone else's.
 */
export function expandGroupMentions(
    text: string,
    groups: MentionGroup[],
): string[] {
    const out: string[] = [];
    const seen = new Set<string>();
    for (const group of findGroupMentions(text, groups)) {
        for (const user of group.users) {
            if (seen.has(user)) continue;
            seen.add(user);
            out.push(user);
        }
    }
    return out;
}

/**
 * Whether a message pings `userId` through a group that lists them: its body
 * has a standalone `@handle` of one of `groups` the user belongs to. This also
 * covers the user's own messages, which the SDK never highlights, and it is the
 * fallback for a sender whose client did not expand the group into `m.mentions`
 * (another client, or one that could not see the group).
 */
export function isGroupPingOfUser(
    body: string,
    groups: MentionGroup[],
    userId: string,
): boolean {
    const memberOf = groupsWithUser(groups, userId);
    if (!memberOf.length) return false;
    return findGroupMentions(body, memberOf).length > 0;
}

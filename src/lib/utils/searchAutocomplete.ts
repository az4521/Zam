import type { HasFilter } from "./messageSearch";

export interface ActiveSearchToken {
    kind: "operator" | "from" | "has" | "before" | "after" | "in";
    query: string;
    start: number;
    end: number;
}

const HAS_VALUES: readonly HasFilter[] = [
    "image",
    "video",
    "file",
    "audio",
    "voice",
    "link",
];

export const SEARCH_OPERATORS: readonly string[] = [
    "from:",
    "has:",
    "before:",
    "after:",
    "in:",
];

/** The whitespace-delimited token under the caret, classified as an operator
 *  the dropdown can complete, or null if the caret isn't inside a completable
 *  token (whitespace, a plain word, a URL, or an unowned `key:`). */
export function activeSearchToken(
    input: string,
    caret: number,
): ActiveSearchToken | null {
    const c = Math.max(0, Math.min(caret, input.length));
    // Expand to the token bounds around the caret.
    let start = c;
    while (start > 0 && !/\s/.test(input[start - 1])) start--;
    let end = c;
    while (end < input.length && !/\s/.test(input[end])) end++;
    if (start === end) return null; // caret sits in whitespace / empty input
    const token = input.slice(start, end);
    const op = /^(from|has|before|after|in):(.*)$/i.exec(token);
    if (op) {
        return {
            kind: op[1].toLowerCase() as ActiveSearchToken["kind"],
            query: op[2].toLowerCase(),
            start,
            end,
        };
    }
    if (!token.includes(":")) {
        const low = token.toLowerCase();
        if (SEARCH_OPERATORS.some((o) => o.slice(0, -1).startsWith(low))) {
            return { kind: "operator", query: low, start, end };
        }
    }
    return null;
}

export interface MemberLite {
    userId: string;
    displayName: string;
}

export interface RoomLite {
    roomId: string;
    name: string;
    alias?: string | null;
}

export type DatePreset =
    "today" | "yesterday" | "weekAgo" | "monthAgo" | "thisMonth" | "thisYear";

export interface DateSuggestion {
    preset: DatePreset;
    label: string;
    value: string;
}

function formatYmd(dt: Date): string {
    const y = String(dt.getFullYear()).padStart(4, "0");
    const m = String(dt.getMonth() + 1).padStart(2, "0");
    const d = String(dt.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

export function dateSuggestions(
    query: string,
    now: Date = new Date(),
): DateSuggestion[] {
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const weekAgo = new Date(today);
    weekAgo.setDate(weekAgo.getDate() - 7);
    const monthAgo = new Date(today);
    monthAgo.setDate(monthAgo.getDate() - 30);
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    const yearStart = new Date(today.getFullYear(), 0, 1);

    const all: DateSuggestion[] = [
        { preset: "today", label: "today", value: formatYmd(today) },
        {
            preset: "yesterday",
            label: "yesterday",
            value: formatYmd(yesterday),
        },
        { preset: "weekAgo", label: "7 days ago", value: formatYmd(weekAgo) },
        {
            preset: "monthAgo",
            label: "30 days ago",
            value: formatYmd(monthAgo),
        },
        {
            preset: "thisMonth",
            label: "this month",
            value: formatYmd(monthStart),
        },
        { preset: "thisYear", label: "this year", value: formatYmd(yearStart) },
    ];
    const q = query.trim().toLowerCase();
    if (!q) return all;
    return all.filter(
        (d) =>
            d.value.startsWith(q) ||
            d.label.toLowerCase().includes(q) ||
            d.preset.toLowerCase().includes(q),
    );
}

export function filterRoomSuggestions(
    rooms: RoomLite[],
    query: string,
    limit = 8,
): RoomLite[] {
    const q = query.trim().toLowerCase();
    return rooms
        .filter(
            (r) =>
                !q ||
                r.roomId.toLowerCase().includes(q) ||
                r.name.toLowerCase().includes(q) ||
                (r.alias?.toLowerCase().includes(q) ?? false),
        )
        .slice(0, limit);
}

export function filterMemberSuggestions(
    members: MemberLite[],
    query: string,
    limit = 8,
): MemberLite[] {
    const q = query.toLowerCase();
    return members
        .filter(
            (m) =>
                m.userId.toLowerCase().includes(q) ||
                m.displayName.toLowerCase().includes(q),
        )
        .slice(0, limit);
}

export function hasValueSuggestions(query: string): HasFilter[] {
    const q = query.toLowerCase();
    return HAS_VALUES.filter((v) => v.startsWith(q));
}

export function operatorSuggestions(query: string): string[] {
    const q = query.toLowerCase();
    return SEARCH_OPERATORS.filter((op) => op.startsWith(q));
}

/** Replace the active token with `completion` plus an optional trailing space;
 *  the caret lands after the space (or after the completion if spaceAfter=false)
 *  so the user can keep typing. */
export function applySuggestion(
    input: string,
    token: ActiveSearchToken,
    completion: string,
    spaceAfter = true,
): { text: string; caret: number } {
    const tail = spaceAfter ? " " : "";
    const text =
        input.slice(0, token.start) +
        completion +
        tail +
        input.slice(token.end);
    return { text, caret: token.start + completion.length + tail.length };
}

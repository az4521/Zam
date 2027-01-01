import { matchScore } from "$lib/keybinds/quickSwitcherMatch";

/** A chat that a message can be sent to, as the pickers list it. */
export interface ChatTarget {
    id: string;
    name: string;
    isDirect: boolean;
    /** Time of the last activity; 0 when none is known. */
    ts: number;
}

export interface ChatTargetLists<T> {
    /** Everything that matches, best first. */
    all: T[];
    direct: T[];
    rooms: T[];
}

/**
 * The chats to offer for a search: the most recently active first, or the
 * best name matches first once something is typed. `all` keeps direct
 * messages and rooms in one order, the other two split it.
 */
export function chatTargetLists<T extends ChatTarget>(
    targets: readonly T[],
    query: string,
): ChatTargetLists<T> {
    const needle = query.trim();
    const all = targets
        .map((target) => ({
            target,
            // A pasted room id finds its room too.
            score:
                matchScore(target.name, needle) ??
                (target.id.toLowerCase().includes(needle.toLowerCase())
                    ? 1
                    : null),
        }))
        .filter((x): x is { target: T; score: number } => x.score !== null)
        .sort(
            (a, b) =>
                b.score - a.score ||
                b.target.ts - a.target.ts ||
                a.target.name.localeCompare(b.target.name),
        )
        .map((x) => x.target);
    return {
        all,
        direct: all.filter((target) => target.isDirect),
        rooms: all.filter((target) => !target.isDirect),
    };
}

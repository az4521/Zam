/**
 * Room joins started from the Join dialog and the `/join` command.
 *
 * Joining a large room the server isn't in yet can take minutes, and `/join`
 * is one blocking request: nothing can tell the server to stop it. So a join
 * outlives the dialog that started it. While that dialog is open the join is
 * `attached` and the dialog shows it, lands the user and shows a failure;
 * once the dialog closes it shows in the room list (PendingJoins.svelte), a
 * success becomes an "Open" toast and a failure stays there with Retry.
 *
 * Entries belong to the account that started them: a session teardown
 * (logout, account switch) empties the store, and a completion that arrives
 * afterwards does nothing.
 */
import { t } from "$lib/i18n";
import {
    getOwnUserId,
    getRoom,
    getRoomIdForAlias,
    getRoomPreview,
    isJoinedOnServer,
    joinRoom,
    joinRoomByAlias,
    markRoomPendingArrival,
} from "$lib/matrix/client";
import { navigateToRoom, setActiveSpace } from "$lib/stores/rooms.svelte";
import { retireToast, showToast } from "$lib/stores/toasts.svelte";
import {
    classifyJoinFailure,
    formatElapsed,
    type JoinPhase,
} from "$lib/utils/joinProgress";
import { matrixErrorMessage } from "$lib/utils/knock";
import { onSessionTeardown } from "$lib/utils/sessionCleanup";

export interface JoinEntry {
    /** The address, trimmed: one join per address at a time. */
    key: string;
    via?: string[];
    /** The preview's room name, else the address. */
    label: string;
    avatarMxc: string | null;
    memberCount: number | null;
    roomId: string | null;
    /** From the preview; null when unknown (landing then asks the room). */
    isSpace: boolean | null;
    phase: JoinPhase;
    startedAt: number;
    status: "running" | "failed";
    /** Why it failed: in full, and short for the room list row. */
    error: string | null;
    errorShort: string | null;
    /** The dialog that started it is open and showing it. */
    attached: boolean;
    userId: string;
}

export interface JoinRequest {
    address: string;
    via?: string[];
    label?: string;
    avatarMxc?: string | null;
    memberCount?: number | null;
    roomId?: string | null;
    isSpace?: boolean | null;
    attached: boolean;
}

/** How a join ended. `attached` is the entry's state when it ended. */
export type JoinOutcome =
    | {
          status: "joined";
          roomId: string;
          isSpace: boolean | null;
          attached: boolean;
      }
    | { status: "failed"; error: unknown; message: string; attached: boolean }
    /** The account changed (or the entry went away) before it ended. */
    | { status: "abandoned" };

class JoinsState {
    entries = $state<JoinEntry[]>([]);
    /** The clock every elapsed timer reads, advanced each second while a
     *  join runs and left alone otherwise. */
    now = $state(Date.now());
}

export const joinsState = new JoinsState();

const running = new Map<string, Promise<JoinOutcome>>();
/** Bumped by every session teardown: a run from before it is abandoned. */
let generation = 0;
let ticker: ReturnType<typeof setInterval> | null = null;
/** "Joined" toasts on screen, retired when the account changes. */
const joinedToasts = new Set<number>();

const ABANDONED: JoinOutcome = { status: "abandoned" };

function findEntry(key: string): JoinEntry | undefined {
    return joinsState.entries.find((e) => e.key === key);
}

function removeEntry(key: string): void {
    joinsState.entries = joinsState.entries.filter((e) => e.key !== key);
    syncTicker();
}

/** Run the shared clock exactly while some join is running. */
function syncTicker(): void {
    const busy = joinsState.entries.some((e) => e.status === "running");
    if (busy && !ticker) {
        ticker = setInterval(() => {
            joinsState.now = Date.now();
        }, 1000);
    } else if (!busy && ticker) {
        clearInterval(ticker);
        ticker = null;
    }
}

/**
 * Start joining `address`, or hand back the run already joining it. A
 * submit from the dialog (`attached`) claims a running join for the dialog
 * again. Never rejects: a failure is an outcome.
 */
export function startJoin(req: JoinRequest): Promise<JoinOutcome> {
    const key = req.address.trim();
    const pending = running.get(key);
    if (pending) {
        const live = findEntry(key);
        if (live && req.attached) live.attached = true;
        return pending;
    }
    const userId = getOwnUserId();
    if (!userId) return Promise.resolve(ABANDONED);
    const startedAt = Date.now();
    joinsState.now = startedAt;
    joinsState.entries = [
        ...joinsState.entries.filter((e) => e.key !== key),
        {
            key,
            via: req.via,
            label: req.label || key,
            avatarMxc: req.avatarMxc ?? null,
            memberCount: req.memberCount ?? null,
            roomId: req.roomId ?? null,
            isSpace: req.isSpace ?? null,
            phase: "joining",
            startedAt,
            status: "running",
            error: null,
            errorShort: null,
            attached: req.attached,
            userId,
        },
    ];
    syncTicker();
    // `/join` starts without the dialog's preview: fetch it alongside the
    // join so the room list row shows the room's name and avatar, not the
    // bare address.
    if (!req.label) void fillFromPreview(key, generation);
    const promise: Promise<JoinOutcome> = runJoin(
        key,
        userId,
        generation,
    ).finally(() => {
        if (running.get(key) === promise) running.delete(key);
    });
    running.set(key, promise);
    return promise;
}

async function runJoin(
    key: string,
    userId: string,
    gen: number,
): Promise<JoinOutcome> {
    const owned = () => gen === generation && getOwnUserId() === userId;
    const onPhase = (phase: JoinPhase) => {
        const live = owned() ? findEntry(key) : undefined;
        if (live) live.phase = phase;
    };
    const via = findEntry(key)?.via;
    let roomId: string;
    try {
        roomId = await joinRoomByAlias(key, { via, onPhase });
    } catch (err) {
        if (!owned()) return ABANDONED;
        const joined = await joinedAnyway(err, key, onPhase);
        if (!owned()) return ABANDONED;
        if (!joined) return fail(key, err);
        roomId = joined;
    }
    if (!owned()) return ABANDONED;
    await describeJoinedRoom(key, roomId);
    if (!owned()) return ABANDONED;
    return succeed(key, roomId);
}

async function fillFromPreview(key: string, gen: number): Promise<void> {
    try {
        const preview = await getRoomPreview(key);
        const live = findEntry(key);
        if (!preview || !live || gen !== generation) return;
        if (live.label === key && preview.name) live.label = preview.name;
        live.avatarMxc ??= preview.avatarMxc;
        live.memberCount ??= preview.memberCount;
        live.roomId ??= preview.roomId;
        live.isSpace ??= preview.isSpace;
    } catch {
        // No preview: the row keeps the address.
    }
}

/**
 * A join started without a preview (submitted before it loaded, or `/join`)
 * knows neither whether the room is a space nor its name. Ask the summary
 * now: right after `/join` the SDK's Room can still lack its create event,
 * so `isSpaceRoom()` would read a space as a room and land it in Home.
 */
async function describeJoinedRoom(key: string, roomId: string): Promise<void> {
    const live = findEntry(key);
    if (!live || live.isSpace !== null) return;
    try {
        const preview = await getRoomPreview(roomId);
        const now = findEntry(key);
        if (!preview || !now) return;
        now.isSpace = preview.isSpace;
        if (now.label === key && preview.name) now.label = preview.name;
    } catch {
        // No summary: landing falls back to the joined room itself.
    }
}

/**
 * After a join timed out, whether the server finished it anyway (Synapse
 * carries on after the client is gone): if `/joined_rooms` lists the room,
 * join again, which answers at once and loads the room. The room id, or null.
 */
async function joinedAnyway(
    err: unknown,
    key: string,
    onPhase: (phase: JoinPhase) => void,
): Promise<string | null> {
    if (classifyJoinFailure(err) !== "timeout") return null;
    try {
        const roomId =
            findEntry(key)?.roomId ??
            (key.startsWith("#") ? (await getRoomIdForAlias(key)).roomId : key);
        if (!(await isJoinedOnServer(roomId))) return null;
        await joinRoom(roomId, undefined, onPhase);
        return roomId;
    } catch {
        return null;
    }
}

function succeed(key: string, roomId: string): JoinOutcome {
    const live = findEntry(key);
    if (!live) return ABANDONED;
    const { attached, isSpace, label } = live;
    removeEntry(key);
    if (!attached) {
        // Detached: the user may be typing elsewhere, so offer, don't move.
        const id = showToast(t("joins.joined", { name: label }), {
            tone: "accent",
            action: {
                label: t("joins.open"),
                run: () => landInJoinedRoom(roomId, isSpace),
            },
        });
        joinedToasts.add(id);
    }
    return { status: "joined", roomId, isSpace, attached };
}

function fail(key: string, err: unknown): JoinOutcome {
    const live = findEntry(key);
    if (!live) return ABANDONED;
    const elapsed = formatElapsed(Date.now() - live.startedAt);
    const timedOut = classifyJoinFailure(err) === "timeout";
    const message = timedOut
        ? t("joins.timedOut", { elapsed })
        : matrixErrorMessage(err, t("joins.failed"));
    const attached = live.attached;
    if (attached) {
        // The dialog shows it; nothing is left to retry from the room list.
        removeEntry(key);
    } else {
        live.status = "failed";
        live.error = message;
        live.errorShort = timedOut
            ? t("joins.timedOutShort", { elapsed })
            : message;
        syncTicker();
    }
    return { status: "failed", error: err, message, attached };
}

/** The dialog showing this join closed: it carries on in the room list. */
export function detachJoin(key: string): void {
    const live = findEntry(key);
    if (live) live.attached = false;
}

/** Run a failed join again, from a fresh start time. */
export function retryJoin(key: string): Promise<JoinOutcome> {
    const live = findEntry(key);
    if (!live || live.status !== "failed") return Promise.resolve(ABANDONED);
    return startJoin({
        address: live.key,
        via: live.via,
        label: live.label,
        avatarMxc: live.avatarMxc,
        memberCount: live.memberCount,
        roomId: live.roomId,
        isSpace: live.isSpace,
        attached: false,
    });
}

/** Forget a failed join. */
export function dismissJoin(key: string): void {
    if (findEntry(key)?.status === "failed") removeEntry(key);
}

/**
 * Open a room just joined, in the right sidebar: a space becomes the active
 * space (claimed first, so the landing chain doesn't take a not-yet-synced
 * space for gone); a room opens through navigateToRoom, which switches to
 * the space holding it, or Home. `isSpace` is what the caller knows (the
 * room summary, the directory); unknown, the joined room itself decides.
 */
export function landInJoinedRoom(
    roomId: string,
    isSpace: boolean | null | undefined,
): void {
    if (isSpace ?? getRoom(roomId)?.isSpaceRoom() ?? false) {
        markRoomPendingArrival(roomId);
        setActiveSpace(roomId);
    } else {
        navigateToRoom(roomId);
    }
}

onSessionTeardown(() => {
    generation++;
    running.clear();
    joinsState.entries = [];
    for (const id of joinedToasts) retireToast(id);
    joinedToasts.clear();
    syncTicker();
});

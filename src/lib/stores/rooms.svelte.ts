import type { Room } from "matrix-js-sdk";
import {
    findSpaceForRoom,
    getCachedHierarchy,
    getDirectRoomIds,
    getRoom,
    getRoomsInSpace,
    getRoomTags,
    isAcceptingInvite,
    isDirectInvite,
    isRoomLandable,
    isVideoRoom,
    markRoomPendingArrival,
    roomTypeIsKnown,
} from "$lib/matrix/client";
import type { SpaceChildInfo, SpaceLayout } from "$lib/matrix/client";
import { t } from "$lib/i18n";
import { persistPinnedRooms } from "$lib/matrix/client";
import { sortRoomsByTag } from "$lib/utils/roomOrdering";
import { samePinnedRooms, togglePinned } from "$lib/utils/pinnedRooms";
import { showErrorToast } from "./toasts.svelte";
import { resolveLandingTarget } from "$lib/utils/landingSurface";
import { homeLastRoomKey } from "$lib/utils/homeLastRoom";
import { interfaceState } from "./interface.svelte";
import { readSplitHomeDmsFor, settingsState } from "./settings.svelte";
import { auth } from "./auth.svelte";
import {
    readScoped,
    writeScoped,
    removeScoped,
} from "$lib/utils/scopedStorage";

const STORAGE_KEY = "matrix_last_room_by_space";
const SPACE_KEY = "matrix_last_space";
const HOME_SECTION_KEY = "matrix_home_section";

/**
 * Which part of Home is shown. "dms" needs Home split (`splitHomeDms`);
 * "outside" is the # button (rooms in no space), there with
 * `homeShowsAllRooms`, when "rooms" holds every chat.
 */
export type HomeSection = "rooms" | "dms" | "outside";

function loadHomeSection(userId: string | null = auth.userId): HomeSection {
    const stored = readScoped(HOME_SECTION_KEY, userId);
    return stored === "dms" || stored === "outside" ? stored : "rooms";
}

function saveHomeSection(section: HomeSection): void {
    writeScoped(HOME_SECTION_KEY, auth.userId, section);
}

function loadLastRooms(
    userId: string | null = auth.userId,
): Record<string, string> {
    try {
        return JSON.parse(readScoped(STORAGE_KEY, userId) ?? "{}");
    } catch {
        return {};
    }
}

/** Save the last room of a space, or of the Home section currently shown. */
function saveLastRoom(spaceId: string | null, roomId: string): void {
    const map = loadLastRooms();
    map[
        homeLastRoomKey(
            spaceId,
            settingsState.splitHomeDms,
            roomsState.homeSection,
        )
    ] = roomId;
    writeScoped(STORAGE_KEY, auth.userId, JSON.stringify(map));
}

/**
 * The room last open in a space, or in Home's `section`. The section only
 * matters for Home (`spaceId` null) and only when Home is split.
 */
function getLastRoom(
    spaceId: string | null,
    userId: string | null = auth.userId,
    section: HomeSection = "rooms",
): string | null {
    const split =
        userId === auth.userId
            ? settingsState.splitHomeDms
            : readSplitHomeDmsFor(userId);
    const key = homeLastRoomKey(spaceId, split, section);
    return loadLastRooms(userId)[key] ?? null;
}

/** The Home section on screen: a stored one whose button is gone reads as
 *  "rooms". */
export function shownHomeSection(): HomeSection {
    const section = roomsState.homeSection;
    if (section === "dms" && !settingsState.splitHomeDms) return "rooms";
    if (section === "outside" && !settingsState.homeShowsAllRooms)
        return "rooms";
    return section;
}

/** The rooms and DMs Home lists in its current section. */
export function homeRooms(): { rooms: Room[]; dms: Room[] } {
    const section = shownHomeSection();
    if (section === "dms") return { rooms: [], dms: roomsState.directRooms };
    if (section === "outside")
        return { rooms: roomsState.orphanRooms, dms: [] };
    if (settingsState.homeShowsAllRooms)
        return { rooms: roomsState.groupRooms, dms: roomsState.directRooms };
    return {
        rooms: roomsState.orphanRooms,
        dms: settingsState.splitHomeDms ? [] : roomsState.directRooms,
    };
}

/** Whether a room can be seen in a Home section. */
function inHomeSection(roomId: string, section: HomeSection): boolean {
    const isDm = getDirectRoomIds().has(roomId);
    if (section === "dms") return isDm;
    if (section === "outside")
        return !isDm && findSpaceForRoom(roomId) === null;
    if (settingsState.homeShowsAllRooms) return true;
    return !settingsState.splitHomeDms || !isDm;
}

/**
 * The room remembered for a Home section, or null when it no longer belongs
 * there (say, a room that became a DM sitting under Rooms). Without this check
 * the landing chain would keep it, because it is still landable, and the room
 * would show under the wrong section. Split off, the stored room is returned
 * as it always was.
 */
function rememberedHomeRoom(section: HomeSection): string | null {
    const id = getLastRoom(null, auth.userId, section);
    if (!id) return id;
    if (!settingsState.splitHomeDms && !settingsState.homeShowsAllRooms)
        return id;
    return inHomeSection(id, section) ? id : null;
}

/**
 * The room this account would land in on boot, read straight from storage.
 * Sync has not started when the room-list cache is hydrated, so `auth.userId`
 * is not set yet and `roomsState` still holds module-init defaults: boot passes
 * the stored session's user id here instead.
 */
export function getLastOpenedRoomId(userId: string | null): string | null {
    return getLastRoom(
        readScoped(SPACE_KEY, userId),
        userId,
        loadHomeSection(userId),
    );
}

function loadLastSpace(): string | null {
    return readScoped(SPACE_KEY, auth.userId);
}

function saveLastSpace(spaceId: string | null): void {
    if (spaceId === null) {
        removeScoped(SPACE_KEY, auth.userId);
    } else {
        writeScoped(SPACE_KEY, auth.userId, spaceId);
    }
}

/**
 * Re-read the active account's persisted last space and room. Module init
 * runs before the account is known, so the app shell calls this on boot.
 */
export function reloadLastLocationFromStorage(): void {
    roomsState.activeSpaceId = loadLastSpace();
    roomsState.homeSection = loadHomeSection();
    roomsState.activeRoomId = getLastRoom(
        roomsState.activeSpaceId,
        auth.userId,
        roomsState.homeSection,
    );
    // The restored room is a destination like any other, so it gets the same
    // surface decision. On boot that decision is almost always deferred (no
    // rooms exist yet), which is precisely why this call matters: it arms the
    // deferral that `resolvePendingSurface` later settles.
    applyDefaultSurface(roomsState.activeRoomId);
}

export const roomsState = $state({
    spaces: [] as Room[],
    orphanRooms: [] as Room[],
    groupRooms: [] as Room[],
    directRooms: [] as Room[],
    invitedRooms: [] as Room[],
    knockedRooms: [] as Room[],
    activeSpaceId: loadLastSpace() as string | null,
    /** Home's section when Home is split (see HomeSection). Only read while
     *  activeSpaceId is null and splitHomeDms is on. */
    homeSection: loadHomeSection() as HomeSection,
    activeRoomId: getLastRoom(
        loadLastSpace(),
        auth.userId,
        loadHomeSection(),
    ) as string | null,
    showInbox: false,
    /**
     * The user asked for the active space's home page. Like the inbox it is a
     * deliberate no-room surface, so the landing chain must not replace it with
     * the space's first room. Cleared by any real navigation.
     */
    showSpaceHome: false,
    roomsInSpace: [] as Room[],
    spaceHierarchy: [] as SpaceChildInfo[],
    /**
     * Set while browsing a sub-space reached from inside another space: the
     * nearest *joined* ancestor (for the hierarchy-via-parent fallback and
     * the sidebar highlight) and the sub-space's display name (unjoined
     * sub-spaces have no local Room to read a name from).
     */
    spaceDrillParentId: null as string | null,
    spaceDrillName: null as string | null,
    /** Levels below the joined ancestor (1 = direct child, 2 = nested, …). */
    spaceDrillDepth: 0,
    hierarchyLoading: false,
    isLoading: false,
    unreadTick: 0,
    roomsTick: 0,
    spaceLayout: { order: [], folders: {} } as SpaceLayout,
    /** Pinned room ids, oldest pin first (utils/pinnedRooms.ts). Includes ids
     *  the rail will not draw; the rail filters them. */
    pinnedRooms: [] as string[],
    /**
     * A message to scroll to as soon as its room's timeline is mounted — set by
     * a notification tap or a cross-room permalink jump, and consumed + cleared
     * by MessageArea once its active room matches. Null the rest of the time,
     * so no steady-state reactivity depends on it.
     */
    pendingJump: null as { roomId: string; eventId: string } | null,
    /**
     * A DM that does not exist yet. Opening a DM with someone you have no room
     * with shows a draft instead of creating the room (and sending the invite)
     * up front; the room is created when the first message is sent. While set,
     * the main pane renders the draft over `activeRoomId`, which is left alone
     * so dropping the draft returns to wherever the user was. Every real
     * navigation clears it.
     */
    draftDm: null as { userId: string; encrypt: boolean } | null,
});

// Every bump recomputes the whole sidebar. A sync delivers its rooms one after
// another and each of them bumps, so bumps this close together share one tick.
const UNREAD_TICK_GAP_MS = 100;

let unreadTickQueued = false;
let lastUnreadTickAt = -Infinity;

export function bumpUnreadTick(): void {
    if (unreadTickQueued) return;
    unreadTickQueued = true;

    const tick = () => {
        unreadTickQueued = false;
        lastUnreadTickAt = performance.now();
        roomsState.unreadTick++;
    };
    const wait = lastUnreadTickAt + UNREAD_TICK_GAP_MS - performance.now();
    if (wait > 0) setTimeout(tick, wait);
    else queueMicrotask(tick);
}

/**
 * A surface choice we could not make yet because the room was not loaded.
 * Deliberately a plain `let`, not part of `roomsState`: reading it must never
 * make a tracked scope depend on it, or settling a boot choice would ripple
 * through the whole app's reactivity for something no UI renders.
 */
let pendingSurfaceRoomId: string | null = null;

/**
 * Pick the surface a room opens on. A video room's purpose IS the call, so it
 * lands on the call view — peeking, never auto-joining (`showCallView`'s own
 * contract) — while everything else lands on its timeline. The ordinary
 * navigation entry points route through here (sidebar click, space switch,
 * inbox jump, boot restore) so a video room behaves the same however you reach
 * it; deliberate call-surface entry (`showCallView`) and the few places that
 * clear `activeRoomId` outright to show something other than a room bypass it.
 *
 * The decision is only made when the room's type can actually be read, which on
 * boot is never and over federation is not immediately. Two ways it is unknown:
 * the app shell mounts as soon as the session is authenticated, and at that
 * moment the SDK has no `Room` objects at all (the persisted sync only becomes
 * rooms once `startClient` runs its first pass); and continuwuity omits
 * federated rooms from /sync, leaving a state-less stub whose `getType()` reads
 * `undefined` — identical to an ordinary room — until `seedRoomStateIfMissing`
 * heals it. Committing on either would silently strand a video room on its
 * timeline for the whole visit, so an undecidable room is *remembered* rather
 * than decided, the timeline stands in meanwhile (the pre-existing behaviour,
 * never worse), and `resolvePendingSurface` settles it once the type is real.
 */
function applyDefaultSurface(roomId: string | null): void {
    const room = roomId ? getRoom(roomId) : null;
    if (roomId && (!room || !roomTypeIsKnown(room))) {
        pendingSurfaceRoomId = roomId;
        interfaceState.callViewRoomId = null;
        return;
    }
    pendingSurfaceRoomId = null;
    interfaceState.callViewRoomId =
        room && isVideoRoom(room) ? room.roomId : null;
}

/**
 * Settle a surface choice that could not be made when the room was opened.
 * Cheap enough to call on every room-list rebuild, and guarded so it can only
 * ever help: it does nothing unless the user is still sitting on the very room
 * whose surface was deferred, so someone who has navigated away is never yanked
 * into a call view after the fact. (Someone who stayed put and pressed "Show
 * chat" is not protected by that guard — `showChatView` cannot clear the
 * deferral without an import cycle — but that only costs one late flip back to
 * the call, on the room whose purpose is the call.) Resolving once clears the
 * deferral; a room whose type is still unreadable stays pending for the next
 * rebuild.
 */
export function resolvePendingSurface(): void {
    if (pendingSurfaceRoomId === null) return;
    if (pendingSurfaceRoomId !== roomsState.activeRoomId) {
        pendingSurfaceRoomId = null;
        return;
    }
    const room = getRoom(pendingSurfaceRoomId);
    if (!room || !roomTypeIsKnown(room)) return;
    applyDefaultSurface(pendingSurfaceRoomId);
}

/**
 * Land on a room chosen by the fallback chain rather than by the user.
 *
 * Deliberately not `setActiveRoom`: that closes the mobile drawer
 * unconditionally, which would un-pin someone who turned on
 * `keepSidebarOpen`. Everything else about opening a room — the call-vs-
 * timeline surface choice and remembering it for next boot — must still
 * happen, or an auto-landed video room shows a stale timeline and the next
 * boot forgets where we put them.
 */
function landOnRoom(roomId: string): void {
    roomsState.activeRoomId = roomId;
    roomsState.showInbox = false;
    roomsState.showSpaceHome = false;
    applyDefaultSurface(roomId);
    saveLastRoom(roomsState.activeSpaceId, roomId);
}

/**
 * Show the active space's home page instead of a room. Without this a space's
 * landing panel is only reachable when it has no room to open, so once a room
 * is selected there is no way back to it.
 */
export function showSpaceHome(): void {
    if (roomsState.activeSpaceId === null) return;
    roomsState.draftDm = null;
    roomsState.showInbox = false;
    roomsState.showSpaceHome = true;
    roomsState.activeRoomId = null;
    applyDefaultSurface(null);
    if (interfaceState.isMobile && !settingsState.keepSidebarOpen)
        interfaceState.leftOpen = false;
}

/**
 * Leave the space's home page for the room last open in this space. Falls back
 * to the landing chain (first room) when that room is gone or was never set.
 */
export function restoreLastRoom(): void {
    const last = getLastRoom(roomsState.activeSpaceId);
    roomsState.showSpaceHome = false;
    if (last && isRoomLandable(last)) setActiveRoom(last);
    else {
        roomsState.activeRoomId = null;
        resolveLandingSurface();
    }
}

/** Room ids of the current context, in the order the sidebar renders them. */
function sidebarOrderedIds(rooms: readonly Room[]): string[] {
    return sortRoomsByTag(rooms, (r) => getRoomTags(r.roomId)).map(
        (r) => r.roomId,
    );
}

/** The Home rooms the landing chain may pick from: those on screen. */
function homeLandingIds(): string[] {
    const { rooms, dms } = homeRooms();
    return [...sidebarOrderedIds(rooms), ...sidebarOrderedIds(dms)];
}

/**
 * Whether the setting hides Home now: it has nothing to show next to its Direct
 * messages, so no room outside the spaces and no invite to one. False while
 * nothing at all is loaded, and for a new account.
 */
export function isHomeHidden(): boolean {
    return (
        settingsState.splitHomeDms &&
        settingsState.hideEmptyHome &&
        // Listing every chat, Home is not empty.
        !settingsState.homeShowsAllRooms &&
        roomsState.orphanRooms.length === 0 &&
        roomsState.invitedRooms.every(isDirectInvite) &&
        roomsState.spaces.length + roomsState.directRooms.length > 0
    );
}

/** Set Home's section and persist it. Returns whether it changed. */
function setHomeSection(section: HomeSection): boolean {
    if (roomsState.homeSection === section) return false;
    roomsState.homeSection = section;
    saveHomeSection(section);
    return true;
}

/**
 * Bring the main pane in line with Home's current section after it changed
 * while already on Home: the section's own remembered room, or the landing
 * chain's pick from that section when there is none.
 */
function showHomeSectionRoom(): void {
    roomsState.activeRoomId = rememberedHomeRoom(roomsState.homeSection);
    applyDefaultSurface(roomsState.activeRoomId);
    resolveLandingSurface();
}

/**
 * Show Home with one of its sections (only meaningful when Home is split).
 * The space bar's Home and Direct messages buttons both come through here.
 */
export function selectHome(section: HomeSection): void {
    const overview = settingsState.spaceClickOverview;
    const changed = setHomeSection(section);
    if (roomsState.activeSpaceId === null) {
        if (changed) {
            if (overview) showHomeOverview();
            else {
                roomsState.showSpaceHome = false;
                showHomeSectionRoom();
            }
            return;
        }
        // Clicking the Home (or DMs) button already on screen toggles between
        // its landing screen and its room, as clicking the active space does.
        // With the overview setting the landing screen is what the button
        // opens, so it stays there.
        if (roomsState.showSpaceHome && overview) return;
        if (roomsState.showSpaceHome) {
            roomsState.showSpaceHome = false;
            showHomeSectionRoom();
        } else showHomeOverview();
        return;
    }
    // From a space: set the section first so setActiveSpace(null) restores
    // that section's room (or, with the overview setting, lands on Home).
    setActiveSpace(null, undefined, { overview });
}

/**
 * Replace an empty or stale main pane with something real.
 *
 * Called at the two moments the answer can change: a space switch, and every
 * rebuild of the room list (where `resolvePendingSurface` already runs, for
 * the same reason — it is the earliest honest moment). Idempotent: the
 * overwhelmingly common answer is "keep", which writes nothing at all. Not
 * free, though — the input snapshot is built eagerly, so every call re-sorts
 * Home's rooms and DMs even when the answer turns out to be "keep".
 *
 * Gated on a *live* sync (`auth.syncState === "SYNCING"`), never on
 * `PREPARED`, which the SDK also emits for a purely cached start-up. Until
 * then every call answers "keep" and nothing moves.
 */
export function resolveLandingSurface(): void {
    const spaceId = roomsState.activeSpaceId;
    const target = resolveLandingTarget({
        // `SYNCING` alone, deliberately NOT `PREPARED`. `PREPARED` is emitted
        // straight from the IndexedDB cache with no HTTP request at all
        // (sync.js `syncFromCache`), and that cache only persists its
        // accumulator every 5 minutes — so a warm boot can reach `PREPARED`
        // with the last few minutes of joins missing, and every one of those
        // rooms looks stale. `SYNCING` is only reached after a live /sync
        // response has been processed, which is the first honest moment.
        // Conservative on purpose: an offline or erroring boot simply never
        // runs the chain, and the user keeps whatever the cache gave them —
        // never worse than the behaviour before this feature.
        roomsReady: auth.syncState === "SYNCING",
        showInbox: roomsState.showInbox || roomsState.showSpaceHome,
        activeSpaceId: spaceId,
        activeRoomId: roomsState.activeRoomId,
        activeRoomIsLandable: roomsState.activeRoomId
            ? isRoomLandable(roomsState.activeRoomId)
            : false,
        spaceRoomIds: spaceId
            ? sidebarOrderedIds(getRoomsInSpace(spaceId))
            : [],
        // The sidebar renders the DM section after the room groups, so Home's
        // order is the two lists sorted separately and concatenated — never one
        // sort over both, which would interleave a favourited DM into the rooms.
        homeRoomIds: homeLandingIds(),
    });

    switch (target.kind) {
        case "keep":
            return;
        case "room":
            landOnRoom(target.roomId);
            return;
        case "none":
            roomsState.activeRoomId = null;
            applyDefaultSurface(null);
            return;
    }
}

/**
 * Show Home's overview (the no-room Home screen) without changing space or
 * section. The Home counterpart of `showSpaceHome()`.
 */
export function showHomeOverview(): void {
    if (roomsState.activeSpaceId !== null) return;
    roomsState.draftDm = null;
    roomsState.showInbox = false;
    roomsState.showSpaceHome = true;
    roomsState.activeRoomId = null;
    applyDefaultSurface(null);
    if (interfaceState.isMobile && !settingsState.keepSidebarOpen)
        interfaceState.leftOpen = false;
}

/**
 * Switch to a space (or Home when `spaceId` is null). With `overview` the
 * switch lands on the space's overview page with no room opened, instead of
 * its remembered room. Only the space bar passes it; keyboard switching and
 * every other caller keep opening the room.
 */
export function setActiveSpace(
    spaceId: string | null,
    drill?: { parentId: string; name?: string; depth?: number },
    options?: { overview?: boolean },
): void {
    if (spaceId === roomsState.activeSpaceId) return;
    if (spaceId === null && isHomeHidden()) setHomeSection("dms");
    const overview = options?.overview === true;
    roomsState.draftDm = null;
    roomsState.showSpaceHome = overview;
    roomsState.activeSpaceId = spaceId;
    roomsState.activeRoomId = overview
        ? null
        : spaceId === null
          ? rememberedHomeRoom(roomsState.homeSection)
          : getLastRoom(spaceId);
    // Restoring a space's last room is a navigation too: if that room is a
    // video room it must land on the call surface, not a stale timeline.
    applyDefaultSurface(roomsState.activeRoomId);
    // Last known children while the fresh /hierarchy loads, not a blank list.
    roomsState.spaceHierarchy = spaceId
        ? (getCachedHierarchy(spaceId) ?? [])
        : [];
    roomsState.spaceDrillParentId = drill?.parentId ?? null;
    roomsState.spaceDrillName = drill?.name ?? null;
    roomsState.spaceDrillDepth = drill ? (drill.depth ?? 1) : 0;
    // When drilling into a sub-space, persist the ancestor: booting into a
    // possibly-unjoined sub-space would strand the user in an empty view
    // (no parent context for the hierarchy fallback).
    saveLastSpace(drill ? drill.parentId : spaceId);
    // Switching space/Home only swaps the room list — keep the mobile drawer
    // open for browsing when pinned in Settings > Customization.
    if (interfaceState.isMobile && !settingsState.keepSidebarOpen)
        interfaceState.leftOpen = false;
    // The space's remembered room was assigned above without validation, and a
    // space with no remembered room leaves us on nothing at all. Settle it now
    // rather than rendering an empty pane. Runs last so it sees every field
    // this function assigns.
    resolveLandingSurface();
}

export function setActiveRoom(roomId: string): void {
    // Every deliberate arrival funnels through here — sidebar click, inbox
    // jump, and crucially `createRoom`/`createSpace`/`createDirectMessage`/
    // `joinRoomByAlias`, each of which resolves BEFORE the room reaches the
    // client store. Claiming the id here means the per-sync rebuild's landing
    // chain cannot classify a brand-new room as gone and bounce the user off
    // it, and no future create/join wrapper has to remember to opt in.
    // Deliberately not done in `landOnRoom`: see markRoomPendingArrival.
    markRoomPendingArrival(roomId);
    roomsState.draftDm = null;
    roomsState.activeRoomId = roomId;
    roomsState.showInbox = false;
    roomsState.showSpaceHome = false;
    // The room has to be in the section on screen to be seen. If it isn't, a
    // DM opens under Direct messages (when split), any other room under Home.
    if (
        roomsState.activeSpaceId === null &&
        (settingsState.splitHomeDms || settingsState.homeShowsAllRooms) &&
        !inHomeSection(roomId, shownHomeSection())
    )
        setHomeSection(
            settingsState.splitHomeDms && getDirectRoomIds().has(roomId)
                ? "dms"
                : "rooms",
        );
    // Ordinary rooms show their timeline; video rooms show their call. The
    // three call-view entry points re-set this immediately after their own
    // setActiveRoom/navigateToRoom call, which still works either way.
    applyDefaultSurface(roomId);
    saveLastRoom(roomsState.activeSpaceId, roomId);
    // Picking a room/DM is a destination: always dismiss the mobile drawer,
    // regardless of the keep-open setting.
    if (interfaceState.isMobile) interfaceState.leftOpen = false;
}

/**
 * Navigate to a room, also switching to the space that contains it (or Home if
 * it's a DM/orphan). Use this when jumping to a room that may not be in the
 * currently-selected space — e.g. from the notifications inbox.
 *
 * Pass `eventId` to also scroll the timeline to that exact message once its room
 * is open (a notification tap or a cross-room permalink). The jump is queued on
 * `roomsState.pendingJump`; MessageArea consumes it when its room prop catches
 * up and, via `scrollToMessage`, fetches a context window if the event is not in
 * the loaded timeline — so an old message still lands.
 */
/** Whether `roomId` is an invite still waiting for an answer. */
export function isPendingInvite(roomId: string): boolean {
    return (
        !isAcceptingInvite(roomId) &&
        roomsState.invitedRooms.some((r) => r.roomId === roomId)
    );
}

/** Show the invites inbox in the main pane. */
export function showInviteInbox(): void {
    roomsState.draftDm = null;
    roomsState.activeRoomId = null;
    roomsState.showSpaceHome = false;
    roomsState.showInbox = true;
    roomsState.pendingJump = null;
    if (interfaceState.isMobile) interfaceState.leftOpen = false;
}

export function navigateToRoom(roomId: string, eventId?: string): void {
    // A pending invite has no timeline to show: open the invites inbox, where
    // it can be accepted or declined (an invite notification's tap).
    if (isPendingInvite(roomId)) {
        showInviteInbox();
        return;
    }
    const targetSpace = findSpaceForRoom(roomId);
    if (targetSpace !== roomsState.activeSpaceId) {
        roomsState.activeSpaceId = targetSpace;
        roomsState.spaceHierarchy = targetSpace
            ? (getCachedHierarchy(targetSpace) ?? [])
            : [];
        roomsState.spaceDrillParentId = null;
        roomsState.spaceDrillName = null;
        roomsState.spaceDrillDepth = 0;
        saveLastSpace(targetSpace);
    }
    setActiveRoom(roomId);
    roomsState.pendingJump = eventId ? { roomId, eventId } : null;
}

/**
 * Show a draft DM with `userId` — see `roomsState.draftDm`. Callers check
 * `hasExistingDirectMessage` first; an existing DM opens as a room instead.
 */
export function openDraftDm(userId: string, encrypt: boolean): void {
    roomsState.draftDm = { userId, encrypt };
    roomsState.showInbox = false;
    roomsState.showSpaceHome = false;
    // A DM is a Home destination, so it belongs to the Direct messages section
    // when Home is split.
    const sectionChanged = settingsState.splitHomeDms && setHomeSection("dms");
    // A DM is a Home destination, so leave whatever space was being browsed.
    if (roomsState.activeSpaceId !== null) {
        roomsState.activeSpaceId = null;
        roomsState.spaceHierarchy = [];
        roomsState.spaceDrillParentId = null;
        roomsState.spaceDrillName = null;
        roomsState.spaceDrillDepth = 0;
        saveLastSpace(null);
        roomsState.activeRoomId = rememberedHomeRoom(roomsState.homeSection);
        applyDefaultSurface(roomsState.activeRoomId);
    } else if (sectionChanged) {
        showHomeSectionRoom();
    }
    if (interfaceState.isMobile) interfaceState.leftOpen = false;
}

/** Drop the draft DM, if any, returning the main pane to `activeRoomId`. */
export function closeDraftDm(): void {
    roomsState.draftDm = null;
}

/** Pin writes not yet confirmed by the server. While any is pending, the
 *  account data we read back may be older than what we just chose. */
let pinWritesInFlight = 0;

/** Adopt the account's pinned list, unless our own write is still on its way. */
export function refreshPinnedRooms(remote: readonly string[]): void {
    if (pinWritesInFlight > 0) return;
    if (samePinnedRooms(remote, roomsState.pinnedRooms)) return;
    roomsState.pinnedRooms = [...remote];
}

/**
 * Pin or unpin a room. The rail updates at once; the write is rolled back and
 * reported if the server refuses it.
 */
export function togglePinnedRoom(roomId: string): void {
    const previous = roomsState.pinnedRooms;
    const next = togglePinned(previous, roomId);
    roomsState.pinnedRooms = next;
    pinWritesInFlight++;
    persistPinnedRooms(next)
        .catch((err) => {
            console.error("Failed to save pinned rooms:", err);
            if (roomsState.pinnedRooms === next)
                roomsState.pinnedRooms = previous;
            showErrorToast(t("pinnedRooms.saveFailed"));
        })
        .finally(() => {
            pinWritesInFlight--;
        });
}

/**
 * Open a pinned room from the rail. It opens in the Home context, the same as
 * the Home button: the room's timeline with the Home channel list, whatever
 * space was active before. Opening it inside its own space would mean reading
 * which space it belongs to, and a pinned room is often one we reach from no
 * space at all.
 */
export function openPinnedRoom(roomId: string): void {
    setActiveSpace(null);
    setActiveRoom(roomId);
}

export function getActiveRoom(): Room | undefined {
    const allRooms = [
        ...roomsState.roomsInSpace,
        ...roomsState.orphanRooms,
        ...roomsState.groupRooms,
        ...roomsState.directRooms,
    ];
    return allRooms.find((r) => r.roomId === roomsState.activeRoomId);
}

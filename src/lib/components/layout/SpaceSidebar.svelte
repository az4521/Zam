<script lang="ts">
    import { t } from "$lib/i18n";
    import type { Room } from "matrix-js-sdk";
    import Avatar from "$lib/components/ui/Avatar.svelte";
    import Portal from "$lib/components/ui/Portal.svelte";
    import BottomSheet from "$lib/components/ui/BottomSheet.svelte";
    import ModalDialog from "$lib/components/ui/ModalDialog.svelte";
    import RoomDirectory from "$lib/components/layout/RoomDirectory.svelte";
    import QuickActions from "$lib/components/layout/QuickActions.svelte";
    import SpaceHoverCard from "$lib/components/layout/SpaceHoverCard.svelte";
    import { Circle, Volume2 } from "lucide-svelte";
    import { untrack } from "svelte";
    import {
        getMentionBadgeCounts,
        getRoomAvatar,
        getRoomDisplayName,
        getOwnDeviceId,
        getRooms,
        getRoomCallMemberships,
        getMemberName,
        getMemberAvatar,
        leaveRoom,
        setSpaceLayout,
        getShownUnreadInfo,
        getRoomsInSpace,
        getSpaceChildIds,
        getNestedSpaceIds,
        getRoom,
        addRoomToSpace,
        canAddRoomToSpace,
        canInviteToRoom,
        getRoomShareLink,
        markSpaceAsRead,
        createRoom as createRoomFn,
        retryRoomFollowUp,
        getRoomNotificationSetting,
        setRoomNotificationSetting,
        isLastJoinedMember,
        type RoomNotificationSetting,
        type SpaceLayout,
    } from "$lib/matrix/client";
    import {
        roomsState,
        setActiveSpace,
        setActiveRoom,
        selectHome,
        showSpaceHome,
        restoreLastRoom,
        openPinnedRoom,
        togglePinnedRoom,
    } from "$lib/stores/rooms.svelte";
    import { railPinnedRoomIds } from "$lib/utils/pinnedRooms";
    import { openInviteDialog } from "$lib/stores/inviteDialog.svelte";
    import {
        getLoudCount,
        hasLoudInRoom,
    } from "$lib/stores/notifications.svelte";
    import { mentionCount, sumMentionCounts } from "$lib/utils/mentionCounts";
    import { formatMentionBadge } from "$lib/utils/mentionCounts";
    import {
        badgePredicate,
        mentionBadgeClass,
        shownBadges,
        splitMentionCounts,
        sumBadgeCounts,
    } from "$lib/utils/mentionBadges";
    import { mentionBadgeSpecs } from "$lib/stores/plugins.svelte";
    import { openModal, closeModal } from "$lib/stores/interface.svelte";
    import { showErrorToast } from "$lib/stores/toasts.svelte";
    import { voiceCallState } from "$lib/stores/voiceCall.svelte";
    import { settingsState } from "$lib/stores/settings.svelte";
    import { auth } from "$lib/stores/auth.svelte";
    import {
        callDeviceLabelsFor,
        requestCallDeviceLabels,
    } from "$lib/stores/callDeviceLabels.svelte";
    import { devicesByUser } from "$lib/utils/callTileStatus";
    import { focusTrap, activeFocusTrap } from "$lib/actions/focusTrap";
    import { dismissOnOutsidePointer } from "$lib/actions/dismissOnOutsidePointer";
    import { mapWithConcurrency } from "$lib/utils/async";
    import { collectSpaceAndDescendantRoomIds } from "$lib/utils/spaceNotifications";
    import { dedupeParticipants } from "$lib/utils/voiceCall";
    import {
        summarizeVoice,
        type LiveShareInfo,
        type SpaceVoiceSummary,
        type VoiceRoomInput,
    } from "$lib/utils/spaceVoice";
    import type { RoomFollowUp } from "$lib/utils/roomCreationOutcome";

    /** Per-room mention counts: server highlights or local loud notifications,
     *  split into the red count and the plugin mention badges (mentionBadges.ts;
     *  `pings` is aligned with mentionBadgeSpecs()). */
    function roomMentions(r: Room): { red: number; pings: number[] } {
        const specs = mentionBadgeSpecs();
        const split = splitMentionCounts(
            mentionCount(
                getShownUnreadInfo(r).highlight,
                getLoudCount(r.roomId),
            ),
            getMentionBadgeCounts(
                r,
                specs.map((s) => badgePredicate(s.match)),
            ),
        );
        return { red: split.red, pings: split.badges };
    }

    /** The shown badges (non-zero) for a per-badge count list. */
    function badgesOf(counts: readonly number[]) {
        return shownBadges(counts, mentionBadgeSpecs());
    }

    /** Badges sit at the same corner; each further one shifts along it. */
    function badgeOffset(index: number): string {
        return `inset-inline-start: ${-0.25 - index * 1.25}rem`;
    }

    /**
     * Unread/highlight/loud flags plus `mentions`: the summed mention count over
     * the rooms this space covers (sub-spaces included).
     */
    function getSpaceNotifs(
        spaceId: string,
        visited = new Set<string>(),
    ): {
        unread: boolean;
        highlight: boolean;
        loud: boolean;
        mentions: number;
        pings: number[];
    } {
        void roomsState.unreadTick;
        if (visited.has(spaceId))
            return {
                unread: false,
                highlight: false,
                loud: false,
                mentions: 0,
                pings: [],
            };
        visited.add(spaceId);
        const rooms = getRoomsInSpace(spaceId);
        let unread = false;
        let highlight = false;
        let loud = false;
        const redCounts: number[] = [];
        const pingCounts: number[][] = [];
        const width = mentionBadgeSpecs().length;
        for (const r of rooms) {
            if (hasLoudInRoom(r.roomId)) {
                loud = true;
                unread = true;
            }
            const info = getShownUnreadInfo(r);
            if (info.highlight) {
                highlight = true;
                unread = true;
            } else if (info.unread) unread = true;
            const m = roomMentions(r);
            redCounts.push(m.red);
            pingCounts.push(m.pings);
        }
        for (const childId of getSpaceChildIds(spaceId)) {
            const child = getRoom(childId);
            if (!child?.isSpaceRoom()) continue;
            const info = getSpaceNotifs(childId, visited);
            if (info.loud) {
                loud = true;
                unread = true;
            }
            if (info.highlight) highlight = true;
            if (info.unread) unread = true;
            redCounts.push(info.mentions);
            pingCounts.push(info.pings);
        }
        return {
            unread,
            highlight,
            loud,
            mentions: sumMentionCounts(redCounts),
            pings: sumBadgeCounts(pingCounts, width),
        };
    }

    type HomeNotifs = {
        unread: boolean;
        highlight: boolean;
        loud: boolean;
        mentions: number;
        pings: number[];
    };

    /** Unread and mention state across some of Home's rooms. */
    function homeNotifsOf(lists: Room[][]): HomeNotifs {
        void roomsState.unreadTick;
        let unread = false;
        let highlight = false;
        let loud = false;
        const redCounts: number[] = [];
        const pingCounts: number[][] = [];
        for (const list of lists) {
            for (const r of list) {
                if (hasLoudInRoom(r.roomId)) {
                    loud = true;
                    unread = true;
                }
                const info = getShownUnreadInfo(r);
                if (info.highlight) {
                    highlight = true;
                    unread = true;
                } else if (info.unread) unread = true;
                const m = roomMentions(r);
                redCounts.push(m.red);
                pingCounts.push(m.pings);
            }
        }
        return {
            unread,
            highlight,
            loud,
            mentions: sumMentionCounts(redCounts),
            pings: sumBadgeCounts(pingCounts, mentionBadgeSpecs().length),
        };
    }

    // With Home split, its badge counts the rooms only; the DM button counts
    // the DMs.
    function getHomeNotifs(): HomeNotifs {
        return homeNotifsOf(
            settingsState.splitHomeDms
                ? [roomsState.orphanRooms]
                : [roomsState.orphanRooms, roomsState.directRooms],
        );
    }

    function getDmNotifs(): HomeNotifs {
        return homeNotifsOf([roomsState.directRooms]);
    }

    // ── Voice presence: who is in a call, and who we know is screen sharing ──

    /** Joined rooms under these spaces (sub-spaces included), no containers. */
    function roomsForSpaces(spaceIds: string[]): Room[] {
        const seen = new Set<string>();
        const out: Room[] = [];
        for (const spaceId of spaceIds) {
            const ids = collectSpaceAndDescendantRoomIds(spaceId, {
                roomsInSpace: (id) => getRoomsInSpace(id).map((r) => r.roomId),
                childSpaceIds: (id) =>
                    getSpaceChildIds(id).filter(
                        (cid) => getRoom(cid)?.isSpaceRoom() ?? false,
                    ),
            });
            for (const id of ids) {
                if (seen.has(id)) continue;
                seen.add(id);
                const room = getRoom(id);
                if (room && !room.isSpaceRoom()) out.push(room);
            }
        }
        return out;
    }

    /** Rooms that currently have call members, with resolved names/avatars. */
    function voiceRoomsOf(rooms: Room[]): VoiceRoomInput[] {
        void roomsState.roomsTick; // member names/avatars mutate in place
        void voiceCallState.voiceTick; // call membership is an SDK mutation
        const out: VoiceRoomInput[] = [];
        const ownDevice = getOwnDeviceId();
        const thisDevice = t("callView.thisDevice");
        for (const room of rooms) {
            const memberships = getRoomCallMemberships(room);
            const participants = dedupeParticipants(memberships);
            if (participants.length === 0) continue;
            const devicesOf = devicesByUser(memberships);
            out.push({
                roomId: room.roomId,
                name: getRoomDisplayName(room),
                participants: participants.map((p) => {
                    const devices = devicesOf.get(p.userId) ?? [];
                    return {
                        userId: p.userId,
                        name: getMemberName(room, p.userId),
                        avatar: getMemberAvatar(room, p.userId),
                        ...(devices.length > 1
                            ? {
                                  devices: callDeviceLabelsFor(
                                      p.userId,
                                      devices,
                                      auth.userId,
                                      ownDevice,
                                      thisDevice,
                                  ),
                              }
                            : {}),
                    };
                }),
            });
        }
        return out;
    }

    // Device names for multi-device call members (cache-only, see the store).
    // Driven by voiceTick alone (call membership changes), not roomsTick, so
    // ordinary Matrix syncs do not scan every room for call participants.
    $effect(() => {
        void voiceCallState.voiceTick;
        untrack(() => void requestCallDeviceLabels(getRooms()));
    });

    /** Screen shares are only known in the call THIS device is in. */
    function currentLiveShare(): LiveShareInfo {
        return {
            roomId: voiceCallState.roomId,
            userIds: new Set(
                voiceCallState.videoTiles
                    .filter((tile) => tile.source === "screenshare")
                    .map((tile) => tile.userId),
            ),
        };
    }

    function getSpaceVoice(spaceIds: string[]): SpaceVoiceSummary {
        return summarizeVoice(
            voiceRoomsOf(roomsForSpaces(spaceIds)),
            currentLiveShare(),
        );
    }

    function getHomeVoice(): SpaceVoiceSummary {
        return summarizeVoice(
            voiceRoomsOf(
                settingsState.splitHomeDms
                    ? roomsState.orphanRooms
                    : [...roomsState.orphanRooms, ...roomsState.directRooms],
            ),
            currentLiveShare(),
        );
    }

    function getDmVoice(): SpaceVoiceSummary {
        return summarizeVoice(
            voiceRoomsOf(roomsState.directRooms),
            currentLiveShare(),
        );
    }

    // ── Hover card: replaces the native title= tooltip on rail icons ─────────

    const HOVER_CARD_DELAY_MS = 100;

    type HoverCard = {
        anchor: HTMLElement;
        name: string;
        getVoice: () => SpaceVoiceSummary;
    };
    let hoverCard = $state.raw<HoverCard | null>(null);
    let hoverTimer: ReturnType<typeof setTimeout> | null = null;

    function hideHoverCard() {
        if (hoverTimer) {
            clearTimeout(hoverTimer);
            hoverTimer = null;
        }
        hoverCard = null;
    }

    function scheduleHoverCard(
        anchor: HTMLElement,
        name: string,
        getVoice: () => SpaceVoiceSummary,
    ) {
        if (hoverTimer) clearTimeout(hoverTimer);
        hoverTimer = setTimeout(() => {
            hoverTimer = null;
            hoverCard = { anchor, name, getVoice };
        }, HOVER_CARD_DELAY_MS);
    }

    function onIconPointerEnter(
        e: PointerEvent,
        name: string,
        getVoice: () => SpaceVoiceSummary,
    ) {
        // Touch has no hover; long-press opens the context menu instead.
        if (e.pointerType === "touch") return;
        scheduleHoverCard(e.currentTarget as HTMLElement, name, getVoice);
    }

    function onIconFocus(
        e: FocusEvent,
        name: string,
        getVoice: () => SpaceVoiceSummary,
    ) {
        // Mouse clicks focus the button too; only keyboard focus shows the card.
        const el = e.currentTarget as HTMLElement;
        if (!el.matches(":focus-visible")) return;
        scheduleHoverCard(el, name, getVoice);
    }

    // Clear a pending show timer when the rail unmounts.
    $effect(() => () => hideHoverCard());

    interface Props {
        onOpenSpaceSettings?: (room: Room) => void;
    }

    let { onOpenSpaceSettings }: Props = $props();

    // Home and its DMs are one rail icon each when Home is split.
    const HOME_ICON_PATH = "M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z";
    // A filled speech bubble, for the DMs.
    const DM_ICON_PATH =
        "M20 2H4a2 2 0 0 0-2 2v18l4-4h14a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2z";
    const homeActive = $derived(
        roomsState.activeSpaceId === null &&
            (!settingsState.splitHomeDms || roomsState.homeSection === "rooms"),
    );
    const dmActive = $derived(
        roomsState.activeSpaceId === null && roomsState.homeSection === "dms",
    );

    type ContextMenu =
        | {
              kind: "space";
              spaceId: string;
              folderId: string | null;
              x: number;
              y: number;
              touch: boolean;
          }
        | {
              kind: "folder";
              folderId: string;
              x: number;
              y: number;
              touch: boolean;
          }
        | {
              kind: "pinned";
              roomId: string;
              x: number;
              y: number;
              touch: boolean;
          };

    const FOLDER_COLORS = [
        "#7289da",
        "#3ba55c",
        "#ed4245",
        "#faa61a",
        "#eb459e",
        "#00b0f0",
        "#9475f5",
        "#23a559",
    ];

    let contextMenu = $state<ContextMenu | null>(null);
    let expandedFolders = $state(new Set<string>());
    let colorPicker = $state<{ folderId: string } | null>(null);

    // HSV color picker state
    let cpHue = $state(0); // 0–360
    let cpSat = $state(1); // 0–1
    let cpVal = $state(1); // 0–1
    let svBoxEl = $state<HTMLElement | null>(null);
    let hueSliderEl = $state<HTMLElement | null>(null);

    const cpHex = $derived(hsvToHex(cpHue, cpSat, cpVal));

    function hsvToHex(h: number, s: number, v: number): string {
        const f = (n: number) => {
            const k = (n + h / 60) % 6;
            return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
        };
        const r = Math.round(f(5) * 255);
        const g = Math.round(f(3) * 255);
        const b = Math.round(f(1) * 255);
        return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
    }

    function hexToHsv(hex: string): [number, number, number] {
        const r = parseInt(hex.slice(1, 3), 16) / 255;
        const g = parseInt(hex.slice(3, 5), 16) / 255;
        const b = parseInt(hex.slice(5, 7), 16) / 255;
        const max = Math.max(r, g, b),
            min = Math.min(r, g, b),
            d = max - min;
        const v = max;
        const s = max === 0 ? 0 : d / max;
        let hh = 0;
        if (d !== 0) {
            if (max === r) hh = ((g - b) / d + (g < b ? 6 : 0)) * 60;
            else if (max === g) hh = ((b - r) / d + 2) * 60;
            else hh = ((r - g) / d + 4) * 60;
        }
        return [hh, s, v];
    }

    function setHsvFromHex(hex: string) {
        if (/^#[0-9a-fA-F]{6}$/.test(hex)) {
            [cpHue, cpSat, cpVal] = hexToHsv(hex);
        }
    }

    function startSVDrag(e: MouseEvent) {
        e.preventDefault();
        updateSV(e);
        const onMove = (ev: MouseEvent) => updateSV(ev);
        const onUp = () => {
            document.removeEventListener("mousemove", onMove);
            document.removeEventListener("mouseup", onUp);
        };
        document.addEventListener("mousemove", onMove);
        document.addEventListener("mouseup", onUp);
    }

    function updateSV(e: MouseEvent) {
        if (!svBoxEl) return;
        const rect = svBoxEl.getBoundingClientRect();
        cpSat = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        cpVal = Math.max(
            0,
            Math.min(1, 1 - (e.clientY - rect.top) / rect.height),
        );
    }

    function startHueDrag(e: MouseEvent) {
        e.preventDefault();
        updateHue(e);
        const onMove = (ev: MouseEvent) => updateHue(ev);
        const onUp = () => {
            document.removeEventListener("mousemove", onMove);
            document.removeEventListener("mouseup", onUp);
        };
        document.addEventListener("mousemove", onMove);
        document.addEventListener("mouseup", onUp);
    }

    function updateHue(e: MouseEvent) {
        if (!hueSliderEl) return;
        const rect = hueSliderEl.getBoundingClientRect();
        cpHue = Math.max(
            0,
            Math.min(360, ((e.clientY - rect.top) / rect.height) * 360),
        );
    }

    // Drag state
    let dragState = $state<{ id: string; fromFolderId: string | null } | null>(
        null,
    );
    // id = root item id or folder-space id, position = where to drop relative to it
    let dropTarget = $state<{
        id: string;
        position: "before" | "after" | "into";
    } | null>(null);

    type RootItem =
        | { kind: "space"; id: string; space: Room }
        | { kind: "folder"; id: string; spaces: Room[] };

    // Sub-spaces of a joined space render as categories in the room list, so
    // only top-level spaces get a slot on the rail.
    const railSpaces = $derived.by(() => {
        void roomsState.roomsTick; // m.space.child state mutates in place
        const nested = getNestedSpaceIds();
        return roomsState.spaces.filter((s) => !nested.has(s.roomId));
    });

    const rootItems = $derived.by((): RootItem[] => {
        void roomsState.roomsTick; // space names/avatars mutate in place
        const { order, folders } = roomsState.spaceLayout;
        const spacesInFolders = new Set(
            Object.values(folders).flatMap((f) => f.spaceIds),
        );

        if (!order.length) {
            return railSpaces.map((s) => ({
                kind: "space",
                id: s.roomId,
                space: s,
            }));
        }

        const result: RootItem[] = [];
        for (const id of order) {
            if (folders[id]) {
                const folderSpaces = folders[id].spaceIds
                    .map((sid) => railSpaces.find((s) => s.roomId === sid))
                    .filter((s): s is Room => !!s);
                result.push({ kind: "folder", id, spaces: folderSpaces });
            } else {
                const space = railSpaces.find((s) => s.roomId === id);
                if (space) result.push({ kind: "space", id, space });
            }
        }
        for (const space of railSpaces) {
            if (
                !order.includes(space.roomId) &&
                !spacesInFolders.has(space.roomId)
            ) {
                result.push({ kind: "space", id: space.roomId, space });
            }
        }
        return result;
    });

    const spaceFolderMap = $derived.by(() => {
        const map = new Map<string, string>();
        for (const [folderId, folder] of Object.entries(
            roomsState.spaceLayout.folders,
        )) {
            for (const spaceId of folder.spaceIds) {
                map.set(spaceId, folderId);
            }
        }
        return map;
    });

    function getLayout(): SpaceLayout {
        // Include root items that render but aren't persisted in `order` yet
        // (e.g. newly joined spaces), so indexOf never returns -1
        const order = [...roomsState.spaceLayout.order];
        for (const item of rootItems) {
            if (!order.includes(item.id)) order.push(item.id);
        }
        return {
            order,
            folders: Object.fromEntries(
                Object.entries(roomsState.spaceLayout.folders).map(([k, v]) => [
                    k,
                    { ...v, spaceIds: [...v.spaceIds] },
                ]),
            ),
        };
    }

    function saveLayout(layout: SpaceLayout) {
        // Dissolve any empty folders
        for (const [folderId, folder] of Object.entries(layout.folders)) {
            if (folder.spaceIds.length === 0) {
                layout.order = layout.order.filter((id) => id !== folderId);
                delete layout.folders[folderId];
            }
        }
        roomsState.spaceLayout = layout;
        setSpaceLayout(layout).catch((err) =>
            console.error("[setSpaceLayout] failed:", err),
        );
    }

    function isDraggingSpace(): boolean {
        if (!dragState) return false;
        if (dragState.fromFolderId !== null) return true;
        return !roomsState.spaceLayout.folders[dragState.id];
    }

    function calcPos(
        e: DragEvent,
        zones: "two" | "three",
    ): "before" | "after" | "into" {
        const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
        const rel = (e.clientY - rect.top) / rect.height;
        if (zones === "three")
            return rel < 0.3 ? "before" : rel > 0.7 ? "after" : "into";
        return rel < 0.5 ? "before" : "after";
    }

    // --- Drag handlers ---

    function onDragStart(
        e: DragEvent,
        id: string,
        fromFolderId: string | null,
    ) {
        dragState = { id, fromFolderId };
        e.dataTransfer!.effectAllowed = "move";
    }

    function onRootItemDragOver(
        e: DragEvent,
        targetId: string,
        targetKind: "space" | "folder",
    ) {
        e.preventDefault();
        e.stopPropagation();
        if (!dragState || dragState.id === targetId) return;

        let position: "before" | "after" | "into";
        if (
            isDraggingSpace() &&
            (targetKind === "space" || targetKind === "folder")
        ) {
            // Space onto space/folder: 3-zone (middle = merge/into)
            position = calcPos(e, "three");
        } else {
            // Folder onto anything: 2-zone (reorder only)
            position = calcPos(e, "two");
        }
        dropTarget = { id: targetId, position };
    }

    function onFolderSpaceDragOver(e: DragEvent, targetId: string) {
        e.preventDefault();
        e.stopPropagation();
        if (!dragState || dragState.id === targetId) return;
        dropTarget = { id: targetId, position: calcPos(e, "two") };
    }

    let navEl = $state<HTMLElement>();

    // Drop target for a pointer that isn't over an item (gaps between items,
    // empty space below the last one): nearest root slot by vertical position
    function rootTargetAt(clientY: number): typeof dropTarget {
        if (!navEl || !dragState) return null;
        const els = [
            ...navEl.querySelectorAll<HTMLElement>("[data-root-id]"),
        ].filter((el) => el.dataset.rootId !== dragState!.id);
        if (!els.length) return null;
        for (const el of els) {
            const r = el.getBoundingClientRect();
            if (clientY < r.top + r.height / 2)
                return { id: el.dataset.rootId!, position: "before" };
        }
        return { id: els[els.length - 1].dataset.rootId!, position: "after" };
    }

    function onNavDragOver(e: DragEvent) {
        e.preventDefault();
        if (!dragState) return;
        // Gaps inside an expanded folder keep the last folder-level target
        if ((e.target as Element).closest?.("[data-folder-inner]")) return;
        dropTarget = rootTargetAt(e.clientY);
    }

    function onDragEnd() {
        dragState = null;
        dropTarget = null;
    }

    function performDrop() {
        if (!dragState) {
            onDragEnd();
            return;
        }

        if (!dropTarget) {
            // Dropped in empty space — move folder-space to root end
            if (dragState.fromFolderId !== null) {
                const layout = getLayout();
                layout.folders[dragState.fromFolderId].spaceIds =
                    layout.folders[dragState.fromFolderId].spaceIds.filter(
                        (id) => id !== dragState!.id,
                    );
                layout.order.push(dragState.id);
                saveLayout(layout);
            }
            onDragEnd();
            return;
        }

        const { id: fromId, fromFolderId } = dragState;
        const { id: toId, position } = dropTarget;
        if (fromId === toId) {
            onDragEnd();
            return;
        }

        const layout = getLayout();
        const toFolderId = spaceFolderMap.get(toId) ?? null;
        const toIsFolder = !!layout.folders[toId];

        if (fromFolderId !== null) {
            layout.folders[fromFolderId].spaceIds = layout.folders[
                fromFolderId
            ].spaceIds.filter((id) => id !== fromId);
        } else {
            layout.order = layout.order.filter((id) => id !== fromId);
        }

        if (position === "into") {
            if (toIsFolder) {
                if (!layout.folders[toId].spaceIds.includes(fromId))
                    layout.folders[toId].spaceIds.push(fromId);
                expandedFolders = new Set([...expandedFolders, toId]);
            } else {
                const toIndex = layout.order.indexOf(toId);
                layout.order.splice(toIndex, 1);
                const folderId = `folder_${Date.now()}`;
                layout.order.splice(toIndex, 0, folderId);
                layout.folders[folderId] = {
                    name: "",
                    spaceIds: [toId, fromId],
                };
                expandedFolders = new Set([...expandedFolders, folderId]);
            }
        } else if (toFolderId !== null) {
            const folderSpaces = layout.folders[toFolderId].spaceIds.filter(
                (id) => id !== fromId,
            );
            const toIndex = folderSpaces.indexOf(toId);
            folderSpaces.splice(
                position === "before" ? toIndex : toIndex + 1,
                0,
                fromId,
            );
            layout.folders[toFolderId].spaceIds = folderSpaces;
        } else {
            const toIndex = layout.order.indexOf(toId);
            layout.order.splice(
                position === "before" ? toIndex : toIndex + 1,
                0,
                fromId,
            );
        }

        saveLayout(layout);
        onDragEnd();
    }

    function onDrop(e: DragEvent) {
        e.preventDefault();
        performDrop();
    }

    // ── Pinned rooms: rooms pinned to the rail, after Home (utils/pinnedRooms.ts)

    /** Pinned rooms the rail draws: joined, not spaces, in pin order. */
    const pinnedRailRooms = $derived.by((): Room[] => {
        void roomsState.roomsTick; // membership changes mutate Room objects
        return railPinnedRoomIds(roomsState.pinnedRooms, (id) => {
            const room = getRoom(id);
            return room
                ? {
                      joined: room.getMyMembership() === "join",
                      isSpace: room.isSpaceRoom(),
                  }
                : null;
        })
            .map((id) => getRoom(id))
            .filter((r): r is Room => r !== null);
    });

    function getRoomRailNotifs(room: Room): {
        unread: boolean;
        highlight: number;
        pings: number[];
        loud: boolean;
    } {
        void roomsState.unreadTick;
        const info = getShownUnreadInfo(room);
        const loud = hasLoudInRoom(room.roomId);
        const split = roomMentions(room);
        return {
            unread: info.unread || loud,
            highlight: split.red,
            pings: split.pings,
            loud,
        };
    }

    function getPinnedVoice(room: Room): SpaceVoiceSummary {
        return summarizeVoice(voiceRoomsOf([room]), currentLiveShare());
    }

    // Touch long-press on a pinned icon opens its menu. Pinned icons take no
    // drag (their order is the pin order), so this is a plain timer rather than
    // the rail's drag-or-menu gesture.
    const PINNED_LONG_PRESS_MS = 600;
    let pinnedPressTimer: ReturnType<typeof setTimeout> | null = null;
    let pinnedPressX = 0;
    let pinnedPressY = 0;

    function cancelPinnedLongPress() {
        if (pinnedPressTimer) {
            clearTimeout(pinnedPressTimer);
            pinnedPressTimer = null;
        }
    }

    function startPinnedLongPress(e: TouchEvent, roomId: string) {
        const touch = e.touches[0];
        pinnedPressX = touch.clientX;
        pinnedPressY = touch.clientY;
        cancelPinnedLongPress();
        pinnedPressTimer = setTimeout(() => {
            pinnedPressTimer = null;
            navigator.vibrate?.(50);
            openPinnedContextMenu(
                { clientX: pinnedPressX, clientY: pinnedPressY },
                roomId,
            );
        }, PINNED_LONG_PRESS_MS);
    }

    function moveCancelPinnedLongPress(e: TouchEvent) {
        const touch = e.touches[0];
        if (!touch) return;
        const dx = touch.clientX - pinnedPressX;
        const dy = touch.clientY - pinnedPressY;
        if (Math.sqrt(dx * dx + dy * dy) > 8) cancelPinnedLongPress();
    }

    function openPinnedContextMenu(
        e: MouseEvent | { clientX: number; clientY: number },
        roomId: string,
    ) {
        if (e instanceof MouseEvent) e.preventDefault();
        hideHoverCard();
        // Claim first — a same-id handover runs the outgoing close.
        openModal("space-menu", () => (contextMenu = null));
        contextMenu = {
            kind: "pinned",
            roomId,
            x: e.clientX,
            y: e.clientY,
            touch: !(e instanceof MouseEvent),
        };
    }

    function handleUnpinRoom(roomId: string) {
        closeModal();
        togglePinnedRoom(roomId);
    }

    // --- Context menu ---

    function openSpaceContextMenu(
        e: MouseEvent | { clientX: number; clientY: number },
        spaceId: string,
        folderId: string | null = null,
    ) {
        if (e instanceof MouseEvent) e.preventDefault();
        hideHoverCard();
        // Claim first — a same-id handover runs the outgoing close.
        openModal("space-menu", () => (contextMenu = null));
        contextMenu = {
            kind: "space",
            spaceId,
            folderId,
            x: e.clientX,
            y: e.clientY,
            touch: !(e instanceof MouseEvent),
        };
    }

    function openFolderContextMenu(
        e: MouseEvent | { clientX: number; clientY: number },
        folderId: string,
    ) {
        if (e instanceof MouseEvent) e.preventDefault();
        hideHoverCard();
        // Claim first — a same-id handover runs the outgoing close.
        openModal("space-menu", () => (contextMenu = null));
        contextMenu = {
            kind: "folder",
            folderId,
            x: e.clientX,
            y: e.clientY,
            touch: !(e instanceof MouseEvent),
        };
    }

    // --- Actions ---

    async function handleSetSpaceNotification(
        spaceId: string,
        setting: RoomNotificationSetting,
    ) {
        closeModal();
        // Apply to the space room itself and all its rooms recursively.
        const allRoomIds = collectSpaceAndDescendantRoomIds(spaceId, {
            roomsInSpace: (id) => getRoomsInSpace(id).map((r) => r.roomId),
            childSpaceIds: (id) =>
                getSpaceChildIds(id).filter(
                    (cid) => getRoom(cid)?.isSpaceRoom() ?? false,
                ),
        });
        await mapWithConcurrency(allRoomIds, 4, (id) =>
            setRoomNotificationSetting(id, setting),
        );
    }

    // Two-click confirmation for the destructive Leave Space action.
    let leaveConfirmId = $state<string | null>(null);
    $effect(() => {
        void contextMenu; // reset whenever the menu opens/closes/changes
        leaveConfirmId = null;
    });

    async function handleLeaveSpace(spaceId: string) {
        closeModal();
        try {
            await leaveRoom(spaceId);
            if (roomsState.activeSpaceId === spaceId) setActiveSpace(null);
        } catch (err) {
            console.error("Failed to leave space:", err);
        }
    }

    // ── Create room / Add room modals ─────────────────────────────────────────

    let createRoomModal = $state<{ spaceId: string } | null>(null);
    let addRoomModal = $state<{ spaceId: string } | null>(null);
    let modalInput1 = $state("");
    let modalInput2 = $state("");
    let modalLoading = $state(false);
    let modalError = $state("");
    let modalVideoRoom = $state(false);

    function openCreateRoom(spaceId: string) {
        // Claim first — a same-id handover runs the outgoing close.
        openModal("create-room", () => (createRoomModal = null));
        modalInput1 = "";
        modalInput2 = "";
        modalError = "";
        modalVideoRoom = false;
        createRoomModal = { spaceId };
    }

    function openAddRoom(spaceId: string) {
        // Claim first — a same-id handover runs the outgoing close.
        openModal("add-room", () => (addRoomModal = null));
        addRoomModal = { spaceId };
    }

    function handleOpenSpaceSettings(spaceId: string) {
        const room = getRoom(spaceId);
        closeModal();
        if (room) onOpenSpaceSettings?.(room);
    }
    function handleInviteToSpace(spaceId: string) {
        closeModal();
        openInviteDialog(spaceId);
    }
    async function handleCopySpaceLink(spaceId: string) {
        try {
            await navigator.clipboard.writeText(getRoomShareLink(spaceId));
        } catch {
            /* clipboard denied */
        }
        closeModal();
    }
    async function handleMarkSpaceRead(spaceId: string) {
        closeModal();
        await markSpaceAsRead(spaceId);
    }

    let exploreOpen = $state(false);

    function openExplore() {
        // Claim first — a same-id handover runs the outgoing close.
        openModal("room-directory", () => (exploreOpen = false));
        exploreOpen = true;
    }

    // Space-rail "+" flyout: a compact Create-space / Join chooser (QuickActions
    // in `compact` mode). The chooser lives on the rail so creating a space is
    // reachable regardless of which space is active — the room-header "+" only
    // offered it on Home. The flyout stays MOUNTED (toggled by a `hidden` class,
    // not `{#if}`) so QuickActions' Portaled form modal survives the flyout
    // closing when picking an action supersedes the "space-add-menu" slot.
    let addMenuOpen = $state(false);
    let addMenuX = $state(0);
    let addMenuY = $state(0);
    let railQuickActions = $state<ReturnType<typeof QuickActions> | null>(null);

    function openAddMenu(e: MouseEvent) {
        const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
        addMenuX = r.right + 8;
        // Anchor beside the button; clamp so the two-item menu never runs off
        // the bottom of a short viewport.
        addMenuY = Math.min(r.top, window.innerHeight - 120);
        // Claim first — a same-id handover runs the outgoing close.
        openModal("space-add-menu", () => (addMenuOpen = false));
        addMenuOpen = true;
    }

    // A created room whose follow-up write failed (or timed out unconfirmed):
    // the room is real, so we open it and offer a retry of ONLY the failed
    // step. Reporting a failure here would send the user back to the form to
    // create a duplicate (TX-01).
    function surfaceFollowUp(followUp: RoomFollowUp) {
        // Deliberately silent on success — this store is an ERROR surface (red,
        // role="alert"), and a landed follow-up is already visible without it:
        // the room appears in the space, the DM moves into the DM list.
        if (followUp.status === "none" || followUp.status === "ok") return;
        const task = followUp.task;
        showErrorToast(followUp.message, {
            label: t("common.retry"),
            // retryRoomFollowUp is bounded, so a retry into a wedged sync comes
            // back as its own "unconfirmed" toast instead of hanging forever
            // with the affordance already expired.
            run: () => void retryRoomFollowUp(task).then(surfaceFollowUp),
        });
    }

    async function submitCreateRoom() {
        if (!createRoomModal) return;
        modalError = "";
        modalLoading = true;
        try {
            const { roomId, followUp } = await createRoomFn(
                modalInput1.trim(),
                modalInput2.trim(),
                createRoomModal.spaceId,
                false,
                modalVideoRoom,
            );
            surfaceFollowUp(followUp);
            setActiveRoom(roomId);
            closeModal();
        } catch (e: any) {
            modalError =
                e?.data?.error ??
                e?.message ??
                t("spaceSidebar.somethingWentWrong");
        } finally {
            modalLoading = false;
        }
    }

    async function submitAddRoom(roomId: string) {
        if (!addRoomModal) return;
        await addRoomToSpace(addRoomModal.spaceId, roomId);
        closeModal();
    }

    function getRoomsNotInSpace(spaceId: string) {
        const childIds = new Set(getSpaceChildIds(spaceId));
        return [...roomsState.orphanRooms, ...roomsState.directRooms].filter(
            (r) => !childIds.has(r.roomId) && !r.isSpaceRoom(),
        );
    }

    function handleNewFolder(spaceId: string) {
        closeModal();
        const layout = getLayout();
        for (const fid in layout.folders) {
            layout.folders[fid].spaceIds = layout.folders[fid].spaceIds.filter(
                (id) => id !== spaceId,
            );
        }
        const folderId = `folder_${Date.now()}`;
        const spaceIndex = layout.order.indexOf(spaceId);
        layout.order = layout.order.filter((id) => id !== spaceId);
        layout.order.splice(
            spaceIndex === -1 ? layout.order.length : spaceIndex,
            0,
            folderId,
        );
        layout.folders[folderId] = { name: "", spaceIds: [spaceId] };
        saveLayout(layout);
        expandedFolders = new Set([...expandedFolders, folderId]);
    }

    function handleRemoveFromFolder(spaceId: string, folderId: string) {
        closeModal();
        const layout = getLayout();
        layout.folders[folderId].spaceIds = layout.folders[
            folderId
        ].spaceIds.filter((id) => id !== spaceId);
        const folderIndex = layout.order.indexOf(folderId);
        layout.order.splice(folderIndex + 1, 0, spaceId);
        saveLayout(layout);
    }

    function openColorPicker(folderId: string) {
        // Claim first — a same-id handover runs the outgoing close.
        openModal("color-picker", () => (colorPicker = null));
        const current =
            roomsState.spaceLayout.folders[folderId]?.color ?? FOLDER_COLORS[0];
        setHsvFromHex(current);
        colorPicker = { folderId };
    }

    function commitColor() {
        if (!colorPicker) return;
        const layout = getLayout();
        if (!layout.folders[colorPicker.folderId]) return;
        layout.folders[colorPicker.folderId].color = cpHex;
        saveLayout(layout);
        closeModal();
    }

    function handleDissolveFolder(folderId: string) {
        closeModal();
        const layout = getLayout();
        const spaceIds = layout.folders[folderId]?.spaceIds ?? [];
        const folderIndex = layout.order.indexOf(folderId);
        layout.order = layout.order.filter((id) => id !== folderId);
        layout.order.splice(folderIndex, 0, ...spaceIds);
        delete layout.folders[folderId];
        saveLayout(layout);
    }

    function positionMenu(node: HTMLElement, pos: { x: number; y: number }) {
        let raf = 0;
        // Re-run on `update` too: a context menu reopened on a NEW target while
        // one is already open can reuse this same node (Svelte keeps the block),
        // so mount-only positioning would strand the menu at the old target's
        // coordinates. Reset maxHeight each time so a prior clamp doesn't leak.
        function place(p: { x: number; y: number }) {
            node.style.visibility = "hidden";
            node.style.left = "0px";
            node.style.top = "0px";
            node.style.maxHeight = "";
            cancelAnimationFrame(raf);
            raf = requestAnimationFrame(() => {
                const vw = window.innerWidth;
                const vh = window.innerHeight;
                const w = node.offsetWidth;
                const h = node.offsetHeight;
                let left = Math.min(p.x, vw - w - 4);
                if (left < 4) left = 4;
                let top = p.y;
                if (top + h > vh - 4) top = p.y - h;
                if (top < 4) top = 4;
                const maxH = vh - top - 4;
                if (h > maxH) node.style.maxHeight = maxH + "px";
                node.style.left = left + "px";
                node.style.top = top + "px";
                node.style.visibility = "";
            });
        }
        place(pos);
        return {
            update(next: { x: number; y: number }) {
                place(next);
            },
            destroy() {
                cancelAnimationFrame(raf);
            },
        };
    }

    function toggleFolder(folderId: string) {
        const next = new Set(expandedFolders);
        if (next.has(folderId)) next.delete(folderId);
        else next.add(folderId);
        expandedFolders = next;
    }

    // --- Touch drag & long-press ---

    let touchDragActive = $state(false);
    let touchGhostId = $state<string | null>(null);
    let touchGhostX = $state(0);
    let touchGhostY = $state(0);

    let dragTouchTimer: ReturnType<typeof setTimeout> | null = null;
    let ctxTouchTimer: ReturnType<typeof setTimeout> | null = null;
    let touchStartX = 0,
        touchStartY = 0,
        touchHasMoved = false;

    function onItemTouchStart(
        e: TouchEvent,
        id: string,
        fromFolderId: string | null,
        openCtx: (x: number, y: number) => void,
    ) {
        const t = e.touches[0];
        touchStartX = t.clientX;
        touchStartY = t.clientY;
        touchHasMoved = false;

        // 300ms → start drag
        dragTouchTimer = setTimeout(() => {
            dragTouchTimer = null;
            if (touchHasMoved) return;
            touchDragActive = true;
            touchGhostId = id;
            touchGhostX = touchStartX;
            touchGhostY = touchStartY;
            dragState = { id, fromFolderId };
            navigator.vibrate?.(30);
        }, 300);

        // 600ms → context menu (cancels drag if it started)
        ctxTouchTimer = setTimeout(() => {
            ctxTouchTimer = null;
            if (touchHasMoved) return;
            if (touchDragActive) {
                touchDragActive = false;
                touchGhostId = null;
                dragState = null;
                dropTarget = null;
            }
            navigator.vibrate?.(50);
            openCtx(touchStartX, touchStartY);
        }, 600);
    }

    function onItemTouchMove(e: TouchEvent) {
        const t = e.touches[0];
        const dx = t.clientX - touchStartX;
        const dy = t.clientY - touchStartY;
        if (Math.sqrt(dx * dx + dy * dy) > 8) {
            touchHasMoved = true;
            if (ctxTouchTimer) {
                clearTimeout(ctxTouchTimer);
                ctxTouchTimer = null;
            }
            if (dragTouchTimer) {
                clearTimeout(dragTouchTimer);
                dragTouchTimer = null;
            }
        }

        if (!touchDragActive) return;
        e.preventDefault();

        touchGhostX = t.clientX;
        touchGhostY = t.clientY;

        // Find drop target under finger
        const el = document.elementFromPoint(t.clientX, t.clientY);
        const btn = el?.closest("[data-drag-id]") as HTMLElement | null;
        if (btn) {
            const targetId = btn.dataset.dragId!;
            const targetKind = btn.dataset.dragKind as "space" | "folder";
            if (targetId && targetId !== dragState?.id) {
                const rect = btn.getBoundingClientRect();
                const rel = (t.clientY - rect.top) / rect.height;
                let position: "before" | "after" | "into";
                if (
                    isDraggingSpace() &&
                    !spaceFolderMap.has(targetId) &&
                    (targetKind === "space" || targetKind === "folder")
                ) {
                    position =
                        rel < 0.3 ? "before" : rel > 0.7 ? "after" : "into";
                } else {
                    position = rel < 0.5 ? "before" : "after";
                }
                dropTarget = { id: targetId, position };
            }
        } else if (el && navEl?.contains(el)) {
            if (!el.closest("[data-folder-inner]"))
                dropTarget = rootTargetAt(t.clientY);
        } else {
            dropTarget = null;
        }
    }

    function onItemTouchEnd() {
        if (dragTouchTimer) {
            clearTimeout(dragTouchTimer);
            dragTouchTimer = null;
        }
        if (ctxTouchTimer) {
            clearTimeout(ctxTouchTimer);
            ctxTouchTimer = null;
        }
        if (!touchDragActive) return;
        touchDragActive = false;
        touchGhostId = null;
        performDrop();
    }
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<!-- Voice badge at the icon's bottom-right corner (the unread/mention pill sits
     on the left edge, so the two never overlap). A live screen share swaps the
     speaker glyph for a red LIVE pill. `ring` matches the rail background so
     the badge reads as a cut-out. -->
<!-- Kept above the button's bottom edge: one hanging below it is covered by
     the mention badge of the next button. -->
{#snippet voiceBadge(v: SpaceVoiceSummary, small: boolean)}
    {#if v.active}
        {#if v.live}
            <span
                class="absolute -end-1.5 h-4 px-1 rounded bg-zam-danger text-white text-[9px] font-bold leading-4 tracking-wide ring-[3px] ring-zam-backgroundTertiary pointer-events-none {small
                    ? 'bottom-[3px]'
                    : 'bottom-0'}"
                aria-hidden="true">{t("spaceSidebar.liveBadge")}</span
            >
        {:else}
            <span
                class="absolute -end-1.5 rounded-full bg-zam-textPositive text-white flex items-center justify-center ring-[3px] ring-zam-backgroundTertiary pointer-events-none {small
                    ? 'bottom-[3px] w-4 h-4'
                    : 'bottom-0 w-[18px] h-[18px]'}"
                aria-hidden="true"
            >
                <Volume2 size={small ? 10 : 11} />
            </span>
        {/if}
    {/if}
{/snippet}

<nav
    data-zam-region="space-sidebar"
    class="space-rail w-[4.5rem] bg-zam-backgroundTertiary flex flex-col items-center py-3 gap-2 overflow-y-auto scrollbar-hide flex-shrink-0"
    bind:this={navEl}
    ondragover={onNavDragOver}
    ondrop={onDrop}
    ondragstart={hideHoverCard}
    onpointerdown={hideHoverCard}
    onscroll={hideHoverCard}
>
    <!-- Home button (and, when Home is split, the Direct messages button) -->
    {#snippet homeRailButton(
        label: string,
        active: boolean,
        pick: () => void,
        getNotifs: () => HomeNotifs,
        getVoice: () => SpaceVoiceSummary,
        iconPath: string,
    )}
        <button
            onclick={pick}
            data-nav-space=""
            class="group relative w-12 h-12 flex items-center justify-center transition-all duration-200 flex-shrink-0 {active
                ? 'bg-[rgb(var(--zam-accent-rgb))]'
                : 'hover:bg-[rgb(var(--zam-accent-rgb))]'}"
            class:rounded-2xl={!active}
            class:rounded-xl={active}
            class:bg-zam-backgroundSecondary={!active}
            class:hover:rounded-xl={!active}
            aria-label={label}
            onpointerenter={(e) => onIconPointerEnter(e, label, getVoice)}
            onpointerleave={hideHoverCard}
            onfocus={(e) => onIconFocus(e, label, getVoice)}
            onblur={hideHoverCard}
        >
            <svg
                class="w-6 h-6 transition-colors {active
                    ? 'text-white'
                    : 'text-zam-textPrimary group-hover:text-white'}"
                fill="currentColor"
                viewBox="0 0 24 24"
            >
                <path d={iconPath} />
            </svg>
            {#each [getNotifs()] as n}
                {#if active}
                    <div
                        class="absolute start-0 top-1/2 -translate-y-1/2 -translate-x-3 mirror:translate-x-3 w-1 h-8 bg-zam-textPrimary rounded-e-full"
                    ></div>
                {:else if n.unread}
                    <div
                        class="absolute start-0 top-1/2 -translate-y-1/2 -translate-x-3 mirror:translate-x-3 w-1 rounded-e-full pointer-events-none {n.loud ||
                        n.highlight
                            ? 'h-4 bg-zam-danger'
                            : 'h-2 bg-zam-textPrimary'}"
                    ></div>
                {/if}
            {/each}
            {#each [getNotifs()] as hn}
                {#if hn.mentions > 0}
                    <span
                        class="absolute -end-1 -top-1 min-w-[18px] h-[18px] px-1 text-[10px] leading-[18px] rounded-full bg-zam-danger text-white font-bold text-center ring-[3px] ring-zam-backgroundTertiary pointer-events-none"
                        aria-hidden="true"
                        >{formatMentionBadge(hn.mentions)}</span
                    >
                {/if}
                {#each badgesOf(hn.pings) as p (p.index)}
                    <span
                        class="absolute -start-1 -top-1 min-w-[18px] h-[18px] px-1 text-[10px] leading-[18px] rounded-full {mentionBadgeClass(
                            p.color,
                        )} font-bold text-center ring-[3px] ring-zam-backgroundTertiary pointer-events-none"
                        style={badgeOffset(p.index)}
                        title={p.label}
                        aria-hidden="true">{formatMentionBadge(p.count)}</span
                    >
                {/each}
            {/each}
            {#each [getVoice()] as hv}
                {@render voiceBadge(hv, false)}
            {/each}
        </button>
    {/snippet}

    {@render homeRailButton(
        t("spaceSidebar.home"),
        homeActive,
        () => selectHome("rooms"),
        getHomeNotifs,
        getHomeVoice,
        HOME_ICON_PATH,
    )}
    {#if settingsState.splitHomeDms}
        {@render homeRailButton(
            t("spaceSidebar.directMessages"),
            dmActive,
            () => selectHome("dms"),
            getDmNotifs,
            getDmVoice,
            DM_ICON_PATH,
        )}
    {/if}

    <!-- Separator -->
    <div class="w-8 h-px bg-zam-divider my-1 flex-shrink-0"></div>

    <!-- Pinned rooms: round avatars straight into a room, in the Home context.
         Not draggable: their order is the order they were pinned in. -->
    {#each pinnedRailRooms as room (room.roomId)}
        {@const roomName = getRoomDisplayName(room)}
        {@const isActive = roomsState.activeRoomId === room.roomId}
        {@const notifs = getRoomRailNotifs(room)}
        <button
            onclick={() => openPinnedRoom(room.roomId)}
            data-nav-pinned={room.roomId}
            oncontextmenu={(e) => openPinnedContextMenu(e, room.roomId)}
            ontouchstart={(e) => startPinnedLongPress(e, room.roomId)}
            ontouchmove={moveCancelPinnedLongPress}
            ontouchend={cancelPinnedLongPress}
            class="group relative w-12 h-12 flex items-center justify-center transition-all duration-200 flex-shrink-0"
            aria-label={roomName}
            aria-current={isActive ? "true" : undefined}
            onpointerenter={(e) =>
                onIconPointerEnter(e, roomName, () => getPinnedVoice(room))}
            onpointerleave={hideHoverCard}
            onfocus={(e) =>
                onIconFocus(e, roomName, () => getPinnedVoice(room))}
            onblur={hideHoverCard}
        >
            <Avatar
                src={getRoomAvatar(room)}
                name={roomName}
                size={48}
                rounded="none"
                class="rounded-full transition-all duration-200 {isActive
                    ? 'ring-2 ring-zam-textPrimary'
                    : 'group-hover:ring-2 group-hover:ring-zam-textMuted'}"
            />
            {@render voiceBadge(getPinnedVoice(room), false)}
            {#if isActive}
                <div
                    class="absolute start-0 top-1/2 -translate-y-1/2 -translate-x-3 mirror:translate-x-3 w-1 h-8 bg-zam-textPrimary rounded-e-full"
                ></div>
            {:else if notifs.unread}
                <div
                    class="absolute start-0 top-1/2 -translate-y-1/2 -translate-x-3 mirror:translate-x-3 w-1 rounded-e-full pointer-events-none {notifs.loud ||
                    notifs.highlight > 0
                        ? 'h-4 bg-zam-danger'
                        : 'h-2 bg-zam-textPrimary'}"
                ></div>
            {/if}
            {#if notifs.highlight > 0}
                <span
                    class="absolute -end-1 -top-1 min-w-[18px] h-[18px] px-1 rounded-full bg-zam-danger text-white text-[10px] font-bold leading-[18px] text-center ring-[3px] ring-zam-backgroundTertiary pointer-events-none"
                    aria-hidden="true"
                    >{notifs.highlight > 99 ? "99+" : notifs.highlight}</span
                >
            {/if}
            {#each badgesOf(notifs.pings) as p (p.index)}
                <span
                    class="absolute -start-1 -top-1 min-w-[18px] h-[18px] px-1 rounded-full {mentionBadgeClass(
                        p.color,
                    )} text-[10px] font-bold leading-[18px] text-center ring-[3px] ring-zam-backgroundTertiary pointer-events-none"
                    style={badgeOffset(p.index)}
                    title={p.label}
                    aria-hidden="true">{formatMentionBadge(p.count)}</span
                >
            {/each}
        </button>
    {/each}
    {#if pinnedRailRooms.length > 0}
        <div class="w-8 h-px bg-zam-divider my-1 flex-shrink-0"></div>
    {/if}

    <!-- Root items -->
    {#each rootItems as item (item.id)}
        {#if item.kind === "space"}
            {@const isActive =
                roomsState.activeSpaceId === item.space.roomId ||
                roomsState.spaceDrillParentId === item.space.roomId}
            {@const avatarSrc = getRoomAvatar(item.space)}
            {@const isMergeTarget =
                dropTarget?.id === item.id && dropTarget.position === "into"}
            {@const spaceNotifs = getSpaceNotifs(item.space.roomId)}
            {@const spaceVoice = getSpaceVoice([item.space.roomId])}
            {@const spaceName = item.space.name || item.space.roomId}
            <button
                onclick={() =>
                    roomsState.activeSpaceId === item.space.roomId &&
                    roomsState.spaceDrillParentId === null
                        ? roomsState.showSpaceHome
                            ? restoreLastRoom()
                            : showSpaceHome()
                        : setActiveSpace(item.space.roomId, undefined, {
                              overview: settingsState.spaceClickOverview,
                          })}
                data-nav-space={item.space.roomId}
                oncontextmenu={(e) =>
                    openSpaceContextMenu(e, item.space.roomId)}
                draggable="true"
                ondragstart={(e) => onDragStart(e, item.space.roomId, null)}
                ondragover={(e) => onRootItemDragOver(e, item.id, "space")}
                ondragend={onDragEnd}
                ontouchstart={(e) =>
                    onItemTouchStart(e, item.space.roomId, null, (x, y) =>
                        openSpaceContextMenu(
                            { clientX: x, clientY: y },
                            item.space.roomId,
                        ),
                    )}
                ontouchmove={onItemTouchMove}
                ontouchend={onItemTouchEnd}
                data-drag-id={item.space.roomId}
                data-drag-kind="space"
                data-root-id={item.id}
                class="group relative w-12 h-12 flex items-center justify-center transition-all duration-200 flex-shrink-0"
                class:opacity-40={dragState?.id === item.id}
                class:ring-2={isMergeTarget}
                class:ring-zam-accent={isMergeTarget}
                class:rounded-xl={isMergeTarget}
                aria-label={spaceName}
                onpointerenter={(e) =>
                    onIconPointerEnter(e, spaceName, () =>
                        getSpaceVoice([item.space.roomId]),
                    )}
                onpointerleave={hideHoverCard}
                onfocus={(e) =>
                    onIconFocus(e, spaceName, () =>
                        getSpaceVoice([item.space.roomId]),
                    )}
                onblur={hideHoverCard}
            >
                <Avatar
                    src={avatarSrc}
                    name={item.space.name || "?"}
                    size={48}
                    rounded="none"
                    class="{isActive
                        ? 'rounded-xl'
                        : isMergeTarget
                          ? 'rounded-xl'
                          : 'rounded-2xl group-hover:rounded-xl'} transition-all duration-200"
                />
                {@render voiceBadge(spaceVoice, false)}
                {#if spaceNotifs.mentions > 0}
                    <span
                        class="absolute -end-1 -top-1 min-w-[18px] h-[18px] px-1 text-[10px] leading-[18px] rounded-full bg-zam-danger text-white font-bold text-center ring-[3px] ring-zam-backgroundTertiary pointer-events-none"
                        aria-hidden="true"
                        >{formatMentionBadge(spaceNotifs.mentions)}</span
                    >
                {/if}
                {#each badgesOf(spaceNotifs.pings) as p (p.index)}
                    <span
                        class="absolute -start-1 -top-1 min-w-[18px] h-[18px] px-1 text-[10px] leading-[18px] rounded-full {mentionBadgeClass(
                            p.color,
                        )} font-bold text-center ring-[3px] ring-zam-backgroundTertiary pointer-events-none"
                        style={badgeOffset(p.index)}
                        title={p.label}
                        aria-hidden="true">{formatMentionBadge(p.count)}</span
                    >
                {/each}
                {#if isActive}
                    <div
                        class="absolute start-0 top-1/2 -translate-y-1/2 -translate-x-3 mirror:translate-x-3 w-1 h-8 bg-zam-textPrimary rounded-e-full"
                    ></div>
                {:else if spaceNotifs.unread}
                    <div
                        class="absolute start-0 top-1/2 -translate-y-1/2 -translate-x-3 mirror:translate-x-3 w-1 rounded-e-full pointer-events-none {spaceNotifs.loud ||
                        spaceNotifs.highlight
                            ? 'h-4 bg-zam-danger'
                            : 'h-2 bg-zam-textPrimary'}"
                    ></div>
                {:else}
                    <div
                        class="absolute start-0 top-1/2 -translate-y-1/2 -translate-x-3 mirror:translate-x-3 w-1 h-2 bg-zam-textPrimary rounded-e-full opacity-0 group-hover:opacity-100 group-hover:h-5 transition-all duration-200"
                    ></div>
                {/if}
                {#if dropTarget?.id === item.id && dropTarget.position !== "into"}
                    <div
                        class="absolute left-1/2 -translate-x-1/2 w-10 h-0.5 bg-zam-accent rounded-full pointer-events-none {dropTarget.position ===
                        'before'
                            ? '-top-[5px]'
                            : '-bottom-[5px]'}"
                    ></div>
                {/if}
            </button>
        {:else}
            {@const isExpanded = expandedFolders.has(item.id)}
            {@const folderHasActive = item.spaces.some(
                (s) => s.roomId === roomsState.activeSpaceId,
            )}
            {@const folderColor =
                roomsState.spaceLayout.folders[item.id]?.color}
            {@const isIntoTarget =
                dropTarget?.id === item.id && dropTarget.position === "into"}
            {@const folderNotifs = item.spaces.reduce(
                (acc, s) => {
                    const n = getSpaceNotifs(s.roomId);
                    return {
                        unread: acc.unread || n.unread,
                        highlight: acc.highlight || n.highlight,
                        loud: acc.loud || n.loud,
                        mentions: acc.mentions + n.mentions,
                        pings: sumBadgeCounts(
                            [acc.pings, n.pings],
                            mentionBadgeSpecs().length,
                        ),
                    };
                },
                {
                    unread: false,
                    highlight: false,
                    loud: false,
                    mentions: 0,
                    pings: [] as number[],
                },
            )}
            {@const folderSpaceIds = item.spaces.map((s) => s.roomId)}
            {@const folderVoice = getSpaceVoice(folderSpaceIds)}
            {@const folderName =
                roomsState.spaceLayout.folders[item.id]?.name ||
                t("spaceSidebar.folder")}
            <div
                class="relative flex flex-col items-center gap-1 flex-shrink-0"
                class:opacity-40={dragState?.id === item.id}
                data-root-id={item.id}
            >
                {#if dropTarget?.id === item.id && dropTarget.position !== "into"}
                    <div
                        class="absolute left-1/2 -translate-x-1/2 w-10 h-0.5 bg-zam-accent rounded-full pointer-events-none {dropTarget.position ===
                        'before'
                            ? '-top-[5px]'
                            : '-bottom-[5px]'}"
                    ></div>
                {/if}
                <button
                    onclick={() => toggleFolder(item.id)}
                    oncontextmenu={(e) => openFolderContextMenu(e, item.id)}
                    draggable="true"
                    ondragstart={(e) => onDragStart(e, item.id, null)}
                    ondragover={(e) => onRootItemDragOver(e, item.id, "folder")}
                    ondragend={onDragEnd}
                    ontouchstart={(e) =>
                        onItemTouchStart(e, item.id, null, (x, y) =>
                            openFolderContextMenu(
                                { clientX: x, clientY: y },
                                item.id,
                            ),
                        )}
                    ontouchmove={onItemTouchMove}
                    ontouchend={onItemTouchEnd}
                    data-drag-id={item.id}
                    data-drag-kind="folder"
                    data-nav-folder={isExpanded
                        ? undefined
                        : folderSpaceIds.join(" ")}
                    class="group relative w-12 h-12 flex items-center justify-center flex-shrink-0"
                    class:ring-2={isIntoTarget}
                    class:ring-zam-accent={isIntoTarget}
                    class:rounded-xl={isIntoTarget}
                    aria-label={folderName}
                    aria-expanded={isExpanded}
                    onpointerenter={(e) =>
                        onIconPointerEnter(e, folderName, () =>
                            getSpaceVoice(folderSpaceIds),
                        )}
                    onpointerleave={hideHoverCard}
                    onfocus={(e) =>
                        onIconFocus(e, folderName, () =>
                            getSpaceVoice(folderSpaceIds),
                        )}
                    onblur={hideHoverCard}
                >
                    <div
                        class="w-11 h-11 {isExpanded || isIntoTarget
                            ? 'rounded-xl'
                            : 'rounded-2xl'} group-hover:rounded-xl overflow-hidden transition-all duration-200"
                        style="display: grid; grid-template-columns: repeat({Math.min(
                            item.spaces.length,
                            2,
                        )}, 1fr); grid-template-rows: repeat({item.spaces
                            .length > 2
                            ? 2
                            : 1}, 1fr); gap: 2px; padding: 6px; background-color: {folderColor ??
                            'var(--zam-backgroundSecondary)'};"
                    >
                        {#each item.spaces.slice(0, 4) as space}
                            <div class="rounded-sm overflow-hidden">
                                <Avatar
                                    src={getRoomAvatar(space)}
                                    name={space.name || "?"}
                                    size={16}
                                    rounded="none"
                                    class="w-full h-full"
                                />
                            </div>
                        {/each}
                        {#if item.spaces.length === 0}
                            <div
                                style="grid-column: span 2; grid-row: span 2;"
                                class="flex items-center justify-center"
                            >
                                <svg
                                    class="w-4 h-4 text-zam-textMuted"
                                    fill="currentColor"
                                    viewBox="0 0 24 24"
                                >
                                    <path
                                        d="M10 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z"
                                    />
                                </svg>
                            </div>
                        {/if}
                    </div>
                    {#if !isExpanded}
                        {@render voiceBadge(folderVoice, false)}
                    {/if}
                    {#if folderHasActive && !isExpanded}
                        <div
                            class="absolute start-0 top-1/2 -translate-y-1/2 -translate-x-3 mirror:translate-x-3 w-1 h-8 bg-zam-textPrimary rounded-e-full"
                        ></div>
                    {:else if folderNotifs.unread && !isExpanded}
                        <div
                            class="absolute start-0 top-1/2 -translate-y-1/2 -translate-x-3 mirror:translate-x-3 w-1 rounded-e-full pointer-events-none {folderNotifs.loud ||
                            folderNotifs.highlight
                                ? 'h-4 bg-zam-danger'
                                : 'h-2 bg-zam-textPrimary'}"
                        ></div>
                    {:else if !isExpanded}
                        <div
                            class="absolute start-0 top-1/2 -translate-y-1/2 -translate-x-3 mirror:translate-x-3 w-1 h-2 bg-zam-textPrimary rounded-e-full opacity-0 group-hover:opacity-100 group-hover:h-5 transition-all duration-200"
                        ></div>
                    {/if}
                </button>

                {#if isExpanded}
                    <div
                        class="flex flex-col items-center gap-1 bg-zam-backgroundSecondary/50 rounded-xl px-1 py-1 w-12"
                        data-folder-inner
                    >
                        {#each item.spaces as space (space.roomId)}
                            {@const isActive =
                                roomsState.activeSpaceId === space.roomId}
                            {@const isn = getSpaceNotifs(space.roomId)}
                            {@const childVoice = getSpaceVoice([space.roomId])}
                            {@const childName = space.name || space.roomId}
                            <button
                                onclick={() =>
                                    setActiveSpace(space.roomId, undefined, {
                                        overview:
                                            settingsState.spaceClickOverview,
                                    })}
                                data-nav-space={space.roomId}
                                oncontextmenu={(e) =>
                                    openSpaceContextMenu(
                                        e,
                                        space.roomId,
                                        item.id,
                                    )}
                                draggable="true"
                                ondragstart={(e) =>
                                    onDragStart(e, space.roomId, item.id)}
                                ondragover={(e) =>
                                    onFolderSpaceDragOver(e, space.roomId)}
                                ontouchstart={(e) =>
                                    onItemTouchStart(
                                        e,
                                        space.roomId,
                                        item.id,
                                        (x, y) =>
                                            openSpaceContextMenu(
                                                { clientX: x, clientY: y },
                                                space.roomId,
                                                item.id,
                                            ),
                                    )}
                                ontouchmove={onItemTouchMove}
                                ontouchend={onItemTouchEnd}
                                data-drag-id={space.roomId}
                                data-drag-kind="space"
                                ondragend={onDragEnd}
                                class="group relative w-9 h-9 flex items-center justify-center transition-all duration-200 flex-shrink-0"
                                class:opacity-40={dragState?.id ===
                                    space.roomId}
                                aria-label={childName}
                                onpointerenter={(e) =>
                                    onIconPointerEnter(e, childName, () =>
                                        getSpaceVoice([space.roomId]),
                                    )}
                                onpointerleave={hideHoverCard}
                                onfocus={(e) =>
                                    onIconFocus(e, childName, () =>
                                        getSpaceVoice([space.roomId]),
                                    )}
                                onblur={hideHoverCard}
                            >
                                <Avatar
                                    src={getRoomAvatar(space)}
                                    name={space.name || "?"}
                                    size={36}
                                    rounded="none"
                                    class="{isActive
                                        ? 'rounded-lg'
                                        : 'rounded-2xl group-hover:rounded-lg'} transition-all duration-200"
                                />
                                {@render voiceBadge(childVoice, true)}
                                {#if isn.mentions > 0}
                                    <span
                                        class="absolute -end-1 -top-1 min-w-[16px] h-[16px] px-0.5 text-[9px] leading-[16px] rounded-full bg-zam-danger text-white font-bold text-center ring-[3px] ring-zam-backgroundTertiary pointer-events-none"
                                        aria-hidden="true"
                                        >{formatMentionBadge(
                                            isn.mentions,
                                        )}</span
                                    >
                                {/if}
                                {#each badgesOf(isn.pings) as p (p.index)}
                                    <span
                                        class="absolute -start-1 -top-1 min-w-[16px] h-[16px] px-0.5 text-[9px] leading-[16px] rounded-full {mentionBadgeClass(
                                            p.color,
                                        )} font-bold text-center ring-[3px] ring-zam-backgroundTertiary pointer-events-none"
                                        style={badgeOffset(p.index)}
                                        title={p.label}
                                        aria-hidden="true"
                                        >{formatMentionBadge(p.count)}</span
                                    >
                                {/each}
                                {#if isActive}
                                    <div
                                        class="absolute start-0 top-1/2 -translate-y-1/2 -translate-x-3 mirror:translate-x-3 w-1 h-6 bg-zam-textPrimary rounded-e-full"
                                    ></div>
                                {:else if isn.unread}
                                    <div
                                        class="absolute start-0 top-1/2 -translate-y-1/2 -translate-x-3 mirror:translate-x-3 w-1 rounded-e-full pointer-events-none {isn.loud ||
                                        isn.highlight
                                            ? 'h-3 bg-zam-danger'
                                            : 'h-1.5 bg-zam-textPrimary'}"
                                    ></div>
                                {:else}
                                    <div
                                        class="absolute start-0 top-1/2 -translate-y-1/2 -translate-x-3 mirror:translate-x-3 w-1 h-2 bg-zam-textPrimary rounded-e-full opacity-0 group-hover:opacity-100 group-hover:h-4 transition-all duration-200"
                                    ></div>
                                {/if}
                                {#if dropTarget?.id === space.roomId && dropTarget.position !== "into"}
                                    <div
                                        class="absolute left-1/2 -translate-x-1/2 w-8 h-0.5 bg-zam-accent rounded-full pointer-events-none {dropTarget.position ===
                                        'before'
                                            ? '-top-[3px]'
                                            : '-bottom-[3px]'}"
                                    ></div>
                                {/if}
                            </button>
                        {/each}
                    </div>
                {/if}
            </div>
        {/if}
    {/each}

    {#if roomsState.spaces.length > 0}
        <div class="w-8 h-px bg-zam-divider my-1 flex-shrink-0"></div>
    {/if}

    <!-- Add / create a space -->
    <button
        onclick={openAddMenu}
        class="group w-12 h-12 rounded-2xl flex items-center justify-center bg-zam-backgroundSecondary hover:rounded-xl hover:bg-zam-textPositive transition-all duration-200 flex-shrink-0"
        title={t("spaceSidebar.addASpace")}
        aria-label={t("spaceSidebar.addASpace")}
        aria-haspopup="menu"
        aria-expanded={addMenuOpen}
    >
        <svg
            class="w-6 h-6 text-zam-textPositive group-hover:text-white transition-colors"
            fill="currentColor"
            viewBox="0 0 24 24"
        >
            <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" />
        </svg>
    </button>

    <!-- Explore public rooms -->
    <button
        onclick={openExplore}
        class="group w-12 h-12 rounded-2xl flex items-center justify-center bg-zam-backgroundSecondary hover:rounded-xl hover:bg-zam-textPositive transition-all duration-200 flex-shrink-0"
        title={t("spaceSidebar.exploreRooms")}
    >
        <svg
            class="w-6 h-6 text-zam-textSecondary group-hover:text-white transition-colors"
            fill="currentColor"
            viewBox="0 0 24 24"
        >
            <path
                d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm2.19 12.19L6 18l3.81-8.19L18 6l-3.81 8.19zM12 10.9a1.1 1.1 0 100 2.2 1.1 1.1 0 000-2.2z"
            />
        </svg>
    </button>

    <!-- Touch drag ghost -->
    {#if touchDragActive && touchGhostId}
        {@const ghostSpace = roomsState.spaces.find(
            (s) => s.roomId === touchGhostId,
        )}
        <div
            class="fixed z-[100] pointer-events-none w-12 h-12 rounded-xl shadow-2xl opacity-90"
            style="left: {touchGhostX - 24}px; top: {touchGhostY -
                24}px; transform: scale(1.15);"
        >
            {#if ghostSpace}
                <Avatar
                    src={getRoomAvatar(ghostSpace)}
                    name={ghostSpace.name || "?"}
                    size={48}
                    rounded="none"
                    class="rounded-xl w-full h-full"
                />
            {:else}
                <div
                    class="w-12 h-12 rounded-xl bg-zam-backgroundSecondary flex items-center justify-center"
                >
                    <svg
                        class="w-6 h-6 text-zam-textMuted"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path
                            d="M10 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z"
                        />
                    </svg>
                </div>
            {/if}
        </div>
    {/if}
</nav>

<Portal>
    {#if hoverCard}
        <SpaceHoverCard
            anchor={hoverCard.anchor}
            name={hoverCard.name}
            getVoice={hoverCard.getVoice}
        />
    {/if}

    <!-- Space-rail "+" flyout: compact Create-space / Join chooser. Kept
         MOUNTED (class-toggled, not `{#if}`) so QuickActions' own Portaled form
         modal survives this flyout closing when picking an action supersedes
         the "space-add-menu" slot. Positioned `fixed` from the button's rect. -->
    {#if addMenuOpen}
        <button
            type="button"
            aria-label={t("common.closeMenu")}
            class="fixed inset-0 z-40"
            onclick={closeModal}
        ></button>
    {/if}
    <div
        role="menu"
        aria-label={t("spaceSidebar.addASpace")}
        use:activeFocusTrap={{ active: addMenuOpen, onEscape: closeModal }}
        class="fixed z-50 bg-zam-backgroundTertiary border border-zam-divider rounded-lg shadow-xl py-1 min-w-52 {addMenuOpen
            ? ''
            : 'hidden'}"
        style="left: {addMenuX}px; top: {addMenuY}px;"
    >
        <QuickActions compact bind:this={railQuickActions} />
    </div>

    <!-- These four are portaled, not merely tidied out of the <nav>: on mobile
         the sidebar lives inside AppShell's drawer, whose inline
         `transform: translateX(…)` (present even at 0px) makes it the
         containing block for `position: fixed`. Inside it, ModalDialog's
         `fixed inset-0` layer covers the 19.5rem drawer instead of the viewport,
         so a tap beside the dialog dismissed the DRAWER while the dialog kept
         claiming aria-modal over the whole app. -->
    <!-- Color picker dialog -->
    {#if colorPicker}
        <!-- The title is a <p>, not a heading, so the dialog is named directly
             rather than promoted to an <h2> (which would change typography).
             The 240px width was an inline style; ModalDialog takes no `style`,
             so it becomes the identical Tailwind arbitrary value. -->
        <ModalDialog
            onClose={closeModal}
            label={t("spaceSidebar.folderColor")}
            panelClass="relative w-[240px] bg-zam-backgroundSecondary rounded-xl shadow-2xl p-4 flex flex-col gap-3"
            backdropClass="bg-black/50"
        >
            <p class="text-sm font-semibold text-zam-textPrimary">
                {t("spaceSidebar.folderColor")}
            </p>

            <!-- SV box + hue slider -->
            <div class="flex gap-2" style="height: 148px;">
                <!-- Saturation/Value gradient box -->
                <!-- svelte-ignore a11y_no_static_element_interactions -->
                <div
                    bind:this={svBoxEl}
                    class="relative flex-1 rounded-lg overflow-hidden cursor-crosshair select-none"
                    style="background: linear-gradient(to right, white, hsl({cpHue}, 100%, 50%));"
                    onmousedown={startSVDrag}
                >
                    <!-- Black-to-transparent overlay -->
                    <div
                        class="absolute inset-0"
                        style="background: linear-gradient(to bottom, transparent, black);"
                    ></div>
                    <!-- Cursor -->
                    <div
                        class="absolute w-3 h-3 rounded-full border-2 border-white shadow pointer-events-none -translate-x-1/2 -translate-y-1/2"
                        style="left: {cpSat * 100}%; top: {(1 - cpVal) *
                            100}%; box-shadow: 0 0 0 1px rgba(0,0,0,0.4);"
                    ></div>
                </div>

                <!-- Hue slider -->
                <!-- svelte-ignore a11y_no_static_element_interactions -->
                <div
                    bind:this={hueSliderEl}
                    class="relative w-4 rounded-lg overflow-hidden cursor-ns-resize select-none flex-shrink-0"
                    style="background: linear-gradient(to bottom, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000);"
                    onmousedown={startHueDrag}
                >
                    <!-- Cursor bar -->
                    <div
                        class="absolute start-0 end-0 h-1 -translate-y-1/2 pointer-events-none rounded-sm"
                        style="top: {(cpHue / 360) *
                            100}%; box-shadow: 0 0 0 1.5px white, 0 0 0 2.5px rgba(0,0,0,0.5);"
                    ></div>
                </div>
            </div>

            <!-- Presets -->
            <div class="flex gap-1.5">
                {#each FOLDER_COLORS as color}
                    <!-- svelte-ignore a11y_consider_explicit_label -->
                    <button
                        onclick={() => setHsvFromHex(color)}
                        class="flex-1 h-5 rounded transition-all duration-100"
                        style="background-color: {color}; outline: {Math.abs(
                            cpHue - hexToHsv(color)[0],
                        ) < 2 &&
                        Math.abs(cpSat - hexToHsv(color)[1]) < 0.05 &&
                        Math.abs(cpVal - hexToHsv(color)[2]) < 0.05
                            ? '2px solid white'
                            : 'none'};"
                    ></button>
                {/each}
            </div>

            <!-- Hex input -->
            <div class="flex items-center gap-2">
                <div
                    class="w-7 h-7 rounded flex-shrink-0"
                    style="background-color: {cpHex};"
                ></div>
                <!-- Nominated as the trap's initial focus: the first focusable
                     in DOM order is a preset swatch, which is unnamed and whose
                     inline `outline: none` would leave a keyboard user with no
                     visible focus at all. -->
                <input
                    data-autofocus
                    class="flex-1 bg-zam-backgroundTertiary text-zam-textPrimary text-sm font-mono px-2 py-1.5 rounded outline-none border border-zam-divider focus:border-zam-accent uppercase tracking-wider"
                    value={cpHex}
                    maxlength={7}
                    oninput={(e) =>
                        setHsvFromHex((e.target as HTMLInputElement).value)}
                />
            </div>

            <!-- Actions -->
            <div class="flex gap-2">
                <button
                    onclick={commitColor}
                    class="flex-1 py-1.5 rounded text-sm font-semibold bg-zam-accent hover:bg-zam-accentHover text-white transition-colors"
                    >{t("common.save")}</button
                >
                <button
                    onclick={closeModal}
                    class="flex-1 py-1.5 rounded text-sm font-semibold bg-zam-backgroundTertiary hover:bg-zam-messageHover text-zam-textPrimary transition-colors"
                    >{t("common.cancel")}</button
                >
            </div>
        </ModalDialog>
    {/if}

    <!-- Create room in space modal -->
    {#if createRoomModal}
        <ModalDialog
            onClose={closeModal}
            labelledBy="space-create-room-title"
            panelClass="relative bg-zam-background rounded-lg shadow-xl w-full max-w-md mx-4 p-6 flex flex-col gap-4"
            onKeydown={(e) => {
                if (e.key === "Enter") submitCreateRoom();
            }}
        >
            <h2
                id="space-create-room-title"
                class="text-lg font-bold text-zam-textPrimary"
            >
                {t("spaceSidebar.createRoomInSpace")}
            </h2>
            <div class="flex flex-col gap-3">
                <div>
                    <label
                        for="create-room-name"
                        class="block text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-1.5"
                        >{t("spaceSidebar.roomName")}</label
                    >
                    <input
                        id="create-room-name"
                        data-autofocus
                        bind:value={modalInput1}
                        placeholder={t("spaceSidebar.myRoom")}
                        class="w-full px-3 py-2 bg-zam-backgroundSecondary text-zam-textPrimary placeholder-zam-textMuted rounded border border-zam-divider focus:border-zam-accent focus:outline-none text-sm"
                    />
                </div>
                <div>
                    <label
                        for="create-room-topic"
                        class="block text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-1.5"
                        >{t("common.topic")}
                        <span class="normal-case font-normal"
                            >{t("spaceSidebar.optional")}</span
                        ></label
                    >
                    <input
                        id="create-room-topic"
                        bind:value={modalInput2}
                        placeholder={t("spaceSidebar.whatSThisRoomAbout")}
                        class="w-full px-3 py-2 bg-zam-backgroundSecondary text-zam-textPrimary placeholder-zam-textMuted rounded border border-zam-divider focus:border-zam-accent focus:outline-none text-sm"
                    />
                </div>
                <label class="flex items-start gap-2.5 cursor-pointer">
                    <input
                        type="checkbox"
                        bind:checked={modalVideoRoom}
                        class="mt-0.5 accent-zam-accent"
                    />
                    <span class="text-sm text-zam-textPrimary"
                        >{t("common.videoRoom")}
                        <span class="block text-xs text-zam-textMuted"
                            >{t(
                                "spaceSidebar.opensStraightIntoACallMessages",
                            )}</span
                        ></span
                    >
                </label>
            </div>
            {#if modalError}<p class="text-sm text-zam-danger">
                    {modalError}
                </p>{/if}
            <div class="flex justify-end gap-2 mt-1">
                <button
                    onclick={closeModal}
                    disabled={modalLoading}
                    class="px-4 py-2 rounded text-sm font-medium text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover transition-colors disabled:opacity-50"
                    >{t("common.cancel")}</button
                >
                <button
                    onclick={submitCreateRoom}
                    disabled={modalLoading || !modalInput1.trim()}
                    class="px-4 py-2 rounded text-sm font-semibold bg-zam-accent hover:bg-zam-accentHover text-white transition-colors disabled:opacity-50 flex items-center gap-2"
                >
                    {#if modalLoading}<div
                            class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"
                        ></div>{/if}
                    {t("spaceSidebar.create")}
                </button>
            </div>
        </ModalDialog>
    {/if}

    <!-- Add existing room to space modal -->
    {#if addRoomModal}
        {@const candidates = getRoomsNotInSpace(addRoomModal.spaceId)}
        <ModalDialog
            onClose={closeModal}
            labelledBy="space-add-room-title"
            panelClass="relative bg-zam-background rounded-lg shadow-xl w-full max-w-md mx-4 p-6 flex flex-col gap-4"
        >
            <h2
                id="space-add-room-title"
                class="text-lg font-bold text-zam-textPrimary"
            >
                {t("spaceSidebar.addExistingRoomToSpace")}
            </h2>
            {#if candidates.length === 0}
                <p class="text-sm text-zam-textMuted">
                    {t("spaceSidebar.noRoomsAvailableToAdd")}
                </p>
            {:else}
                <div class="flex flex-col gap-1 max-h-72 overflow-y-auto">
                    {#each candidates as room}
                        <button
                            onclick={() => submitAddRoom(room.roomId)}
                            class="w-full text-start px-3 py-2 rounded text-sm text-zam-textSecondary hover:bg-zam-messageHover hover:text-zam-textPrimary transition-colors flex items-center gap-2"
                        >
                            <Avatar
                                src={getRoomAvatar(room)}
                                name={getRoomDisplayName(room)}
                                size={24}
                                rounded="none"
                                class="rounded flex-shrink-0"
                            />
                            <span class="truncate"
                                >{getRoomDisplayName(room)}</span
                            >
                        </button>
                    {/each}
                </div>
            {/if}
            <div class="flex justify-end">
                <button
                    onclick={closeModal}
                    class="px-4 py-2 rounded text-sm font-medium text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover transition-colors"
                    >{t("common.cancel")}</button
                >
            </div>
        </ModalDialog>
    {/if}

    <!-- Explore rooms modal -->
    {#if exploreOpen}
        <RoomDirectory />
    {/if}

    {#if contextMenu}
        {@const cm = contextMenu}
        {#snippet menuContent()}
            {#if cm.kind === "space"}
                <button
                    onclick={() => handleOpenSpaceSettings(cm.spaceId)}
                    class="w-full flex items-center gap-2 px-3 py-1.5 text-sm text-zam-textPrimary hover:bg-zam-accent hover:text-white text-start"
                    >{t("spaceSidebar.spaceSettings")}</button
                >
                {#if (void roomsState.roomsTick, canInviteToRoom(cm.spaceId))}
                    <button
                        onclick={() => handleInviteToSpace(cm.spaceId)}
                        class="w-full flex items-center gap-2 px-3 py-1.5 text-sm text-zam-textPrimary hover:bg-zam-accent hover:text-white text-start"
                        >{t("common.invitePeople")}</button
                    >
                {/if}
                <button
                    onclick={() => handleCopySpaceLink(cm.spaceId)}
                    class="w-full flex items-center gap-2 px-3 py-1.5 text-sm text-zam-textPrimary hover:bg-zam-accent hover:text-white text-start"
                    >{t("spaceSidebar.copySpaceLink")}</button
                >
                <button
                    onclick={() => handleMarkSpaceRead(cm.spaceId)}
                    class="w-full flex items-center gap-2 px-3 py-1.5 text-sm text-zam-textPrimary hover:bg-zam-accent hover:text-white text-start"
                    >{t("spaceSidebar.markAsRead")}</button
                >
                <div class="w-full h-px bg-zam-divider my-1"></div>
                {@const currentNotif = getRoomNotificationSetting(cm.spaceId)}
                <!-- px-3 matches this menu's buttons; twin of RoomList's context menu. -->
                <p
                    class="px-3 py-1 text-xs font-semibold text-zam-textMuted uppercase tracking-wide"
                >
                    {t("common.notifications")}
                </p>
                {#each [["default", "Default"], ["all", "All Messages"], ["mentions", "Mentions Only"], ["mute", "Mute"]] as const as [val, label]}
                    <button
                        onclick={() =>
                            handleSetSpaceNotification(
                                cm.spaceId,
                                val as RoomNotificationSetting,
                            )}
                        aria-pressed={currentNotif === val}
                        class="w-full flex items-center gap-2 px-3 py-1.5 text-sm text-zam-textPrimary hover:bg-zam-accent hover:text-white text-start"
                    >
                        <span class="w-3 flex items-center justify-center">
                            {#if currentNotif === val}<Circle
                                    size={8}
                                    fill="currentColor"
                                />{/if}
                        </span>
                        {label}
                    </button>
                {/each}
                {#if canAddRoomToSpace(cm.spaceId)}
                    <div class="w-full h-px bg-zam-divider my-1"></div>
                    <button
                        onclick={() => openCreateRoom(cm.spaceId)}
                        class="w-full flex items-center gap-2 px-3 py-1.5 text-sm text-zam-textPrimary hover:bg-zam-accent hover:text-white text-start"
                        >{t("spaceSidebar.createRoom")}</button
                    >
                    <button
                        onclick={() =>
                            railQuickActions?.openMode(
                                "create-space",
                                cm.spaceId,
                            )}
                        class="w-full flex items-center gap-2 px-3 py-1.5 text-sm text-zam-textPrimary hover:bg-zam-accent hover:text-white text-start"
                        >{t("spaceSidebar.createSubspace")}</button
                    >
                    <button
                        onclick={() => openAddRoom(cm.spaceId)}
                        class="w-full flex items-center gap-2 px-3 py-1.5 text-sm text-zam-textPrimary hover:bg-zam-accent hover:text-white text-start"
                        >{t("spaceSidebar.addExistingRoom")}</button
                    >
                {/if}
                <div class="w-full h-px bg-zam-divider my-1"></div>
                {#if cm.folderId}
                    <button
                        onclick={() =>
                            handleRemoveFromFolder(cm.spaceId, cm.folderId!)}
                        class="w-full flex items-center gap-2 px-3 py-1.5 text-sm text-zam-textPrimary hover:bg-zam-accent hover:text-white text-start"
                        >{t("spaceSidebar.removeFromFolder")}</button
                    >
                    <div class="w-full h-px bg-zam-divider my-1"></div>
                {:else}
                    <button
                        onclick={() => handleNewFolder(cm.spaceId)}
                        class="w-full flex items-center gap-2 px-3 py-1.5 text-sm text-zam-textPrimary hover:bg-zam-accent hover:text-white text-start"
                        >{t("spaceSidebar.newFolder")}</button
                    >
                    <div class="w-full h-px bg-zam-divider my-1"></div>
                {/if}
                {#if leaveConfirmId === cm.spaceId}
                    <button
                        onclick={() => handleLeaveSpace(cm.spaceId)}
                        class="w-full flex items-center gap-2 px-3 py-1.5 text-sm bg-zam-danger text-white font-medium text-start"
                        >{isLastJoinedMember(cm.spaceId)
                            ? t("spaceSidebar.clickAgainToLeaveLastMember")
                            : t("spaceSidebar.clickAgainToLeave")}</button
                    >
                {:else}
                    <button
                        onclick={() => (leaveConfirmId = cm.spaceId)}
                        class="w-full flex items-center gap-2 px-3 py-1.5 text-sm text-zam-danger hover:bg-zam-danger hover:text-white text-start"
                        >{t("spaceSidebar.leaveSpace")}</button
                    >
                {/if}
            {:else if cm.kind === "pinned"}
                <button
                    onclick={() => handleUnpinRoom(cm.roomId)}
                    class="w-full flex items-center gap-2 px-3 py-1.5 text-sm text-zam-textPrimary hover:bg-zam-accent hover:text-white text-start"
                    >{t("pinnedRooms.unpinFromSidebar")}</button
                >
            {:else if cm.kind === "folder"}
                <button
                    onclick={() => openColorPicker(cm.folderId)}
                    class="w-full flex items-center gap-2 px-3 py-1.5 text-sm text-zam-textPrimary hover:bg-zam-accent hover:text-white text-start"
                    >{t("spaceSidebar.setColor")}</button
                >
                <div class="w-full h-px bg-zam-divider my-1"></div>
                <button
                    onclick={() => handleDissolveFolder(cm.folderId)}
                    class="w-full flex items-center gap-2 px-3 py-1.5 text-sm text-zam-danger hover:bg-zam-danger hover:text-white text-start"
                    >{t("spaceSidebar.dissolveFolder")}</button
                >
            {/if}
        {/snippet}
        {#if cm.touch}
            <BottomSheet onClose={closeModal}>
                {@render menuContent()}
            </BottomSheet>
        {:else}
            <div
                use:positionMenu={{ x: cm.x, y: cm.y }}
                use:focusTrap={{ onEscape: closeModal }}
                use:dismissOnOutsidePointer={{ onDismiss: closeModal }}
                class="fixed z-50 bg-zam-backgroundTertiary border border-zam-divider rounded-lg shadow-xl py-1 min-w-40 overflow-y-auto"
            >
                {@render menuContent()}
            </div>
        {/if}
    {/if}
</Portal>

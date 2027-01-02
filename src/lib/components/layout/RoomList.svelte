<script lang="ts">
    import { hiddenSender } from "$lib/stores/softIgnore.svelte";
    import { untrack } from "svelte";
    import SoundConfetti from "./SoundConfetti.svelte";
    import { roomIntent, roomPrefetchRow } from "$lib/actions/roomPrefetchRow";
    import { jumpIntent } from "$lib/utils/jumpIntent";
    import {
        loadInboxPanel,
        loadRoomSettings,
        warmView,
    } from "$lib/components/layout/viewLoaders";
    import { HIERARCHY_TTL_MS } from "$lib/utils/hierarchyRefresh";
    import PingBadge from "$lib/components/ui/PingBadge.svelte";
    import { t } from "$lib/i18n";
    import type { Room } from "matrix-js-sdk";
    import Avatar from "$lib/components/ui/Avatar.svelte";
    import {
        getRoomAvatar,
        getKnownUserDisplayName,
        getTombstone,
        getRoomDisplayName,
        getHighlightCount,
        getShownUnreadInfo,
        showsThreadUnread,
        joinRoom,
        knockRoom,
        cancelKnock,
        leaveRoom,
        acceptInvite,
        rejectInvite,
        isDirectInvite,
        canOpenSpaceSettings,
        getRoom,
        isJoinedNow,
        canInviteToRoom,
        getRoomShareLink,
        markRoomAsRead,
        markRoomUnreadFromLatest,
        getSpaces,
        getRoomDisplayName as getSpaceName,
        addRoomToSpace,
        canAddRoomToSpace,
        getRoomNotificationSetting,
        setRoomNotificationSetting,
        getRoomTags,
        getRoomCreatedTs,
        toggleRoomTag,
        getJoinedSubspaceIds,
        getRoomsInSpace,
        getRoomsUnderSpace,
        reorderRoomTag,
        reorderSpaceChild,
        setRoomTagOrderRaw,
        setSpaceChildOrder,
        getSpaceChildren,
        getSpaceChildIds,
        fetchSpaceHierarchy,
        getCachedHierarchy,
        getCachedHierarchyAge,
        readSpaceChildCategories,
        patchCachedHierarchyEntry,
        getDMPartnerId,
        getRoomCallMemberships,
        getOwnDeviceId,
        getRooms,
        getMemberName,
        getMemberAvatar,
        isVideoRoom,
        isLastJoinedMember,
        type RoomNotificationSetting,
        type SpaceChildInfo,
        isRoomListLoading,
        getCachedRoom,
        getMentionBadgeCounts,
    } from "$lib/matrix/client";
    import SkeletonRows from "$lib/components/ui/SkeletonRows.svelte";
    import MenuRow from "$lib/components/ui/MenuRow.svelte";
    import QuickActionRows from "$lib/components/layout/QuickActionRows.svelte";
    import { joinCall, voiceCallState } from "$lib/stores/voiceCall.svelte";
    import {
        callDeviceLabelsFor,
        requestCallDeviceLabels,
    } from "$lib/stores/callDeviceLabels.svelte";
    import { dedupeParticipants } from "$lib/utils/voiceCall";
    import {
        rosterCallStatus,
        rosterVideoStatus,
        devicesByUser,
        type DeviceMembership,
    } from "$lib/utils/callTileStatus";
    import {
        MessageSquare,
        MicOff,
        HeadphoneOff,
        ScreenShare,
        Video,
        GripVertical,
        ArrowUpDown,
        Circle,
        Check,
        EllipsisVertical,
        ListRestart,
        MonitorSmartphone,
        BellOff,
        Funnel,
        Settings,
        X,
    } from "lucide-svelte";
    import { matchScore } from "$lib/keybinds/quickSwitcherMatch";
    import { presenceFor } from "$lib/stores/presence.svelte";
    import {
        isClassicRoomList,
        ROOM_PICTURE_SIZES,
        settingsState,
        setDmSortOrder,
        setRoomSortOrder,
        roomSortOrderFor,
    } from "$lib/stores/settings.svelte";
    import { resolveDisplayName } from "$lib/utils/displayName";
    import {
        presenceDot,
        presenceDotClass,
        presenceLabel,
    } from "$lib/utils/presence";
    import {
        groupRoomsByTag,
        sortRoomsByTag,
        dmComparator,
        DM_SORT_ORDERS,
        ROOM_SORT_ORDERS,
        scopeHasManualOrder,
        roomComparator,
        type DmSortFacts,
        type DmSortOrder,
        type RoomListView,
        type RoomSortFacts,
        type RoomSortOrder,
        roomTagKind,
        TAG_FAVOURITE,
        TAG_LOWPRIORITY,
    } from "$lib/utils/roomOrdering";
    import { shouldOfferKnock, matrixErrorMessage } from "$lib/utils/knock";
    import { nestThreadRows } from "$lib/utils/bridgedThreads";
    import { channelIconKind } from "$lib/utils/bridgedChannels";
    import { bridgedChannel } from "$lib/stores/bridgedChannels.svelte";
    import ChannelTypeIcon from "$lib/components/ui/ChannelTypeIcon.svelte";
    import {
        groupByCategory,
        type BridgedCategory,
    } from "$lib/utils/bridgedCategories";
    import {
        bridgedThreadParent,
        bridgedThreadParentChannelId,
    } from "$lib/stores/bridgedThreads.svelte";
    import { collectSpaceAndDescendantRoomIds } from "$lib/utils/spaceNotifications";
    import {
        eligibleTargetSpaces,
        parentSpaceMap,
        spacePathIds,
        subspaceShowsIn,
    } from "$lib/utils/spaceTree";
    import { renderPlainTextWithTwemoji } from "$lib/utils/twemojiText";
    import { latestMessage } from "$lib/utils/roomPreview";
    import {
        roomsState,
        setActiveRoom,
        togglePinnedRoom,
        homeRooms,
        shownHomeSection,
    } from "$lib/stores/rooms.svelte";
    import { isRoomPinned } from "$lib/utils/pinnedRooms";
    import {
        getLoudCount,
        hasLoudInRoom,
    } from "$lib/stores/notifications.svelte";
    import { mentionCount } from "$lib/utils/mentionCounts";
    import {
        badgePredicate,
        shownBadges,
        splitMentionCounts,
    } from "$lib/utils/mentionBadges";
    import {
        showChatView,
        interfaceState,
        openModal,
        closeModal,
        clearModalIfOwner,
        clearSheetIfOwner,
        openSheet,
        showCallView,
    } from "$lib/stores/interface.svelte";
    import { openInviteDialog } from "$lib/stores/inviteDialog.svelte";
    import { auth } from "$lib/stores/auth.svelte";
    import { showErrorToast } from "$lib/stores/toasts.svelte";
    import QuickActions from "$lib/components/layout/QuickActions.svelte";
    import PendingJoins from "$lib/components/layout/PendingJoins.svelte";
    import DmInviteList from "$lib/components/layout/DmInviteList.svelte";
    import VoiceCallPanel from "$lib/components/layout/VoiceCallPanel.svelte";
    import CallParticipantMenu from "$lib/components/layout/CallParticipantMenu.svelte";
    import NotificationLevelTiles from "$lib/components/ui/NotificationLevelTiles.svelte";
    import { NOTIFICATION_LEVELS } from "$lib/utils/notificationLevels";
    import { longPress } from "$lib/actions/longPress";
    import { focusTrap } from "$lib/actions/focusTrap";
    import { placeMenu } from "$lib/actions/placeMenu";
    import { dismissOnOutsidePointer } from "$lib/actions/dismissOnOutsidePointer";
    import {
        mentionBadgeSpecs,
        pluginRegistry,
    } from "$lib/stores/plugins.svelte";
    import Portal from "$lib/components/ui/Portal.svelte";
    import { activeFocusTrap } from "$lib/actions/focusTrap";
    import { placeBelow } from "$lib/actions/placeBelow";
    import BottomSheet from "$lib/components/ui/BottomSheet.svelte";

    interface Props {
        onOpenSpaceSettings?: (room: Room) => void;
        onOpenRoomSettings?: (room: Room) => void;
    }

    let { onOpenSpaceSettings, onOpenRoomSettings }: Props = $props();

    // Presence dot for one DM row. Calling this per row lets presenceFor()
    // subscribe to that partner alone, instead of rebuilding a map for every
    // DM whenever any one partner's presence changes.
    function dmPresenceViewFor(room: Room): {
        dotClass: string;
        label: string;
    } {
        void roomsState.roomsTick;
        const p = presenceFor(getDMPartnerId(room));
        const state = p?.state ?? "offline";
        return {
            dotClass: presenceDotClass(presenceDot(state)),
            label: p?.statusMsg
                ? `${presenceLabel(state)} - ${p.statusMsg}`
                : presenceLabel(state),
        };
    }

    /** Newest showable message in a room without copying its event arrays:
     *  pending local sends come after the live timeline, so check them first. */
    function latestRoomMessage(room: Room) {
        const isSenderHidden = (id: string | undefined) => !!hiddenSender(id);
        const pending = room.getPendingEvents();
        if (pending.length > 0) {
            const found = latestMessage(pending, isSenderHidden);
            if (found) return found;
        }
        return latestMessage(
            room.getLiveTimeline().getEvents(),
            isSenderHidden,
        );
    }

    // Newest showable message per DM, shared by the preview line and the
    // recency sort so each room's timeline is scanned once per tick.
    const dmLatest = $derived.by(() => {
        void roomsState.unreadTick;
        void roomsState.roomsTick;
        const map = new Map<
            string,
            NonNullable<ReturnType<typeof latestMessage>>
        >();
        for (const room of roomsState.directRooms) {
            const found = latestRoomMessage(room);
            if (found) map.set(room.roomId, found);
        }
        return map;
    });

    // Newest-message line under each DM name.
    const dmPreview = $derived.by(() => {
        const ownUserId = auth.userId;
        const map = new Map<string, string>();
        for (const [roomId, found] of dmLatest) {
            map.set(
                roomId,
                found.event.getSender() === ownUserId
                    ? t("roomList.previewYou", { text: found.text })
                    : found.text,
            );
        }
        return map;
    });

    // Rooms currently being joined (show spinner)
    let joiningIds = $state(new Set<string>());
    let inviteActionIds = $state(new Set<string>());

    // Browse Rooms section collapse toggle, persisted per browser so a user who
    // collapses it keeps it collapsed across reloads.
    const BROWSE_COLLAPSED_KEY = "roomlist.browseCollapsed";
    let browseCollapsed = $state(
        typeof localStorage !== "undefined" &&
            localStorage.getItem(BROWSE_COLLAPSED_KEY) === "1",
    );
    function toggleBrowseCollapsed(): void {
        browseCollapsed = !browseCollapsed;
        try {
            localStorage.setItem(
                BROWSE_COLLAPSED_KEY,
                browseCollapsed ? "1" : "0",
            );
        } catch {
            // Private-mode localStorage can throw; the in-session toggle still works.
        }
    }

    // Knock-to-join prompt (shown when a join is refused but knocking may work)
    let knockPromptId = $state<string | null>(null);
    let knockReason = $state("");
    let knockError = $state("");

    // Context menu state
    let contextMenu = $state<{
        roomId: string;
        x: number;
        y: number;
        touch: boolean;
    } | null>(null);

    // Plugin room actions (zam.rooms.addAction) for the open context menu. Each
    // entry carries the ctx it was filtered with, so the click passes the same
    // room and space flag. A throwing `when` hides that entry only.
    const menuPluginActions = $derived.by(() => {
        void pluginRegistry.tick;
        void roomsState.roomsTick;
        if (!contextMenu) return [];
        const roomId = contextMenu.roomId;
        const ctx = {
            roomId,
            isSpace: getRoom(roomId)?.isSpaceRoom() ?? false,
        };
        return pluginRegistry.roomActions
            .filter((e) => {
                try {
                    return e.value.when?.(ctx) ?? true;
                } catch (err) {
                    console.error("[zam] rooms.addAction when() threw", err);
                    return false;
                }
            })
            .map((e) => ({
                key: e.entryId,
                pluginId: e.pluginId,
                label: e.value.label,
                run: () => e.value.onSelect(ctx),
            }));
    });

    // Runs a plugin room action after closing the menu, as the built-in items do.
    function runPluginRoomAction(run: () => void | Promise<void>) {
        closeModal();
        try {
            Promise.resolve(run()).catch((e) =>
                console.error("[zam] rooms.addAction onSelect threw", e),
            );
        } catch (e) {
            console.error("[zam] rooms.addAction onSelect threw", e);
        }
    }

    function openContextMenu(
        roomId: string,
        x: number,
        y: number,
        touch: boolean,
    ) {
        // Claim first — a same-id handover runs the outgoing close.
        openModal("room-menu", () => (contextMenu = null));
        contextMenu = { roomId, x, y, touch };
    }

    // Call-roster participant menu. Claims the shared modal slot so Escape /
    // the mobile back button dismiss it, same as the room menu above.
    let participantMenu = $state<{
        room: Room;
        userId: string;
        x: number;
        y: number;
        touch: boolean;
    } | null>(null);
    // Plain let: read only from event handlers, never from markup or an effect.
    let participantMenuToken = 0;

    // Device names for anyone joined from several devices in a call roster.
    // Cache-only fetch; requestDeviceLabels skips users checked recently.
    $effect(() => {
        void voiceCallState.voiceTick;
        void roomsState.roomsTick;
        untrack(() => void requestCallDeviceLabels(getRooms()));
    });

    /** Labels for a roster user's devices, earliest joined first. */
    function rosterDeviceLabels(
        userId: string,
        devices: DeviceMembership[],
    ): string[] {
        return callDeviceLabelsFor(
            userId,
            devices,
            auth.userId,
            getOwnDeviceId(),
            t("callView.thisDevice"),
        );
    }

    function openParticipantMenu(
        room: Room,
        userId: string,
        x: number,
        y: number,
        touch: boolean,
    ) {
        participantMenuToken = openModal(
            "call-participant-menu",
            () => (participantMenu = null),
        );
        participantMenu = { room, userId, x, y, touch };
    }

    function handleOpenSettings(roomId: string) {
        const room = getRoom(roomId);
        closeModal();
        if (room) onOpenRoomSettings?.(room);
    }
    function handleInvite(roomId: string) {
        closeModal();
        openInviteDialog(roomId);
    }
    async function handleCopyLink(roomId: string) {
        try {
            await navigator.clipboard.writeText(getRoomShareLink(roomId));
        } catch {
            /* clipboard denied — silent */
        }
        closeModal();
    }
    async function handleMarkRead(roomId: string) {
        closeModal();
        await markRoomAsRead(roomId);
    }

    async function handleMarkUnread(roomId: string) {
        closeModal();
        try {
            const from = await markRoomUnreadFromLatest(roomId);
            // The open room shows it at once rather than on the sync echo.
            if (from && roomId === roomsState.activeRoomId)
                interfaceState.markUnreadFrom?.(from);
        } catch {
            showErrorToast(t("messageActionsMenu.couldNotMarkUnread"));
        }
    }

    async function handleSetNotification(
        roomId: string,
        setting: RoomNotificationSetting,
    ) {
        closeModal();
        await setRoomNotificationSetting(roomId, setting);
    }

    async function handleAddToSpace(roomId: string, spaceId: string) {
        closeModal();
        await addRoomToSpace(spaceId, roomId);
    }

    // Two-click confirmation for the destructive Leave action.
    let leaveConfirmId = $state<string | null>(null);
    $effect(() => {
        void contextMenu; // reset whenever the menu opens/closes/changes
        leaveConfirmId = null;
    });

    async function handleToggleTag(
        roomId: string,
        kind: "favourite" | "lowPriority",
    ) {
        closeModal();
        try {
            await toggleRoomTag(roomId, kind);
            roomsState.roomsTick++;
        } catch (err) {
            console.error("Failed to update room tag:", err);
        }
    }

    function handleTogglePin(roomId: string) {
        closeModal();
        togglePinnedRoom(roomId);
    }

    async function handleLeave(roomId: string) {
        closeModal();
        try {
            await leaveRoom(roomId);
            if (roomsState.activeRoomId === roomId)
                roomsState.activeRoomId = null;
            roomsState.orphanRooms = roomsState.orphanRooms.filter(
                (r) => r.roomId !== roomId,
            );
            roomsState.groupRooms = roomsState.groupRooms.filter(
                (r) => r.roomId !== roomId,
            );
            roomsState.directRooms = roomsState.directRooms.filter(
                (r) => r.roomId !== roomId,
            );
            roomsState.roomsInSpace = roomsState.roomsInSpace.filter(
                (r) => r.roomId !== roomId,
            );
            roomsState.spaces = roomsState.spaces.filter(
                (r) => r.roomId !== roomId,
            );
            roomsState.spaceHierarchy = roomsState.spaceHierarchy.map((r) =>
                r.roomId === roomId ? { ...r, isJoined: false } : r,
            );
        } catch (err) {
            console.error("Failed to leave room:", err);
        }
    }

    // Space names mutate in place on the live Room object, so depend on the
    // tick — roomsState.spaces is no longer reassigned on every sync.
    // With Home split (Appearance), Home shows its rooms or its DMs, picked by
    // the space bar's two buttons (roomsState.homeSection).
    const splitHome = $derived(settingsState.splitHomeDms);
    const dmHomeView = $derived(
        roomsState.activeSpaceId === null && shownHomeSection() === "dms",
    );
    // Whether this view of Home lists DMs beside (or instead of) rooms.
    const homeHasDms = $derived(
        roomsState.activeSpaceId === null &&
            (shownHomeSection() === "dms" ||
                (shownHomeSection() === "rooms" &&
                    (!splitHome || settingsState.homeShowsAllRooms))),
    );

    const title = $derived.by(() => {
        void roomsState.roomsTick;
        if (dmHomeView) return t("spaceSidebar.directMessages");
        if (roomsState.activeSpaceId === null && shownHomeSection() !== "rooms")
            return t("spaceSidebar.outsideSpaces");
        return roomsState.activeSpaceId === null
            ? t("spaceSidebar.home")
            : roomsState.spaces.find(
                  (s) => s.roomId === roomsState.activeSpaceId,
              )?.name ||
                  roomsState.spaceDrillName ||
                  t("roomDirectory.space");
    });

    const visibleRooms = $derived(
        roomsState.activeSpaceId === null
            ? homeRooms().rooms
            : roomsState.roomsInSpace,
    );

    // Classic layout (Appearance setting, like Lightning's): one list by latest
    // activity, each row with its avatar and newest message; on Home the DMs
    // join that list (not when Home is split: then they have their own view).
    // Reordering is a channel-layout thing, so it shows the channel layout
    // while on.
    let reorderMode = $state(false);
    const classicList = $derived(isClassicRoomList() && !reorderMode);
    // Its other form has no newest messages, for the DMs either.
    const showPreviews = $derived(
        settingsState.roomListStyle !== "classic-names",
    );
    // The DMs in a classic list go along; elsewhere they keep their size.
    const pictureSize = $derived(
        ROOM_PICTURE_SIZES[
            classicList ? settingsState.roomPictureSize : "large"
        ],
    );
    const classicHome = $derived(classicList && homeHasDms && !dmHomeView);
    // Split Home's DMs in the classic layout: a list of just the DMs.
    const classicDmList = $derived(classicList && dmHomeView);
    const directIds = $derived(
        new Set(roomsState.directRooms.map((r) => r.roomId)),
    );
    const listRooms = $derived(
        classicHome
            ? [...visibleRooms, ...roomsState.directRooms]
            : classicDmList
              ? roomsState.directRooms
              : visibleRooms,
    );

    /** Newest message of a room for the classic rows: its time (only ever
     *  moving forward, as for DMs) and the preview line. */
    function roomActivity(room: Room): {
        ts: number | null;
        preview: string | null;
    } {
        void roomsState.roomsTick;
        void roomsState.unreadTick;
        const found = latestRoomMessage(room);
        const fallback = room.getLastActiveTimestamp();
        const ts = noDmTsRegression(
            room.roomId,
            found?.event.getTs() ??
                (fallback > Number.MIN_SAFE_INTEGER ? fallback : null),
        );
        if (!found) return { ts, preview: null };
        const sender = found.event.getSender();
        if (sender === auth.userId)
            return {
                ts,
                preview: t("roomList.previewYou", { text: found.text }),
            };
        if (directIds.has(room.roomId)) return { ts, preview: found.text };
        // The event carries the sender as of that message; the room may not
        // have its members loaded (sliding sync sends them when the room is
        // opened), so fall back to any room they are in, then the username.
        // (A member with no profile reads as its user id: not a name.)
        const known = sender
            ? [
                  found.event.sender?.rawDisplayName,
                  room.getMember(sender)?.rawDisplayName,
                  getKnownUserDisplayName(sender),
              ].find((n) => n && n !== sender)
            : null;
        const who = !sender
            ? null
            : known || settingsState.showMatrixIds
              ? resolveDisplayName(
                    { userId: sender, displayName: known },
                    { preferId: settingsState.showMatrixIds },
                )
              : sender.slice(1).split(":")[0];
        return {
            ts,
            preview: who
                ? t("roomList.previewSender", { name: who, text: found.text })
                : found.text,
        };
    }

    // One read per room per tick, shared by the sort and the rows.
    const classicActivity = $derived.by(() => {
        const map = new Map<string, ReturnType<typeof roomActivity>>();
        if (!classicList) return map;
        for (const room of listRooms) map.set(room.roomId, roomActivity(room));
        return map;
    });
    function activityOf(room: Room) {
        return classicActivity.get(room.roomId) ?? roomActivity(room);
    }
    function roomAvatarOf(room: Room): string | null {
        void roomsState.roomsTick;
        return getRoomAvatar(room);
    }
    // Room sort (header menu "Sort rooms by"), saved per layout and per scope
    // (the space, or Home). Reorder mode is manual by definition. The menu
    // shows the saved value; the list uses the effective one.
    const listView = $derived<RoomListView>(
        classicList ? "classic" : "channels",
    );
    const sortScope = $derived(
        roomsState.activeSpaceId ??
            (shownHomeSection() === "rooms" ? "home" : shownHomeSection()),
    );
    const storedRoomSortOrder = $derived(roomSortOrderFor(listView, sortScope));
    const roomSortOrder = $derived<RoomSortOrder>(
        reorderMode ? "manual" : storedRoomSortOrder,
    );

    function roomSortFacts(room: Room): RoomSortFacts {
        const { unread, mentions, pings } = roomButton(room);
        return {
            lastMessageTs: activityOf(room).ts,
            unread,
            // Badge counts are pings too: they sort with the mentions.
            mentions: mentions + pings.reduce((n, p) => n + p.count, 0),
            name: room.name,
            createdTs: getRoomCreatedTs(room),
        };
    }
    /** Rooms in the given order; one facts read per room per call. */
    function sortRoomsByOrder(rooms: Room[], order: RoomSortOrder): Room[] {
        const facts = new Map<string, RoomSortFacts>();
        const cmp = roomComparator<Room>(order, (r) => {
            let f = facts.get(r.roomId);
            if (!f) {
                f = roomSortFacts(r);
                facts.set(r.roomId, f);
            }
            return f;
        });
        return cmp ? [...rooms].sort(cmp) : rooms;
    }

    // Tags mutate in place on the live Room objects, so depend on roomsTick.
    const roomGroups = $derived.by(() => {
        void roomsState.roomsTick;
        void roomsState.unreadTick;
        // An upgraded room we are still in goes to Old rooms at the end, out
        // of the way of the room that replaced it.
        const current: Room[] = [];
        const old: Room[] = [];
        for (const room of listRooms)
            (getTombstone(room) ? old : current).push(room);
        const groups = groupRoomsByTag(current, (r) => getRoomTags(r.roomId));
        groups.normal = sortRoomsByOrder(groups.normal, roomSortOrder);
        return { ...groups, old };
    });

    // Home (and its DMs) has no manual order to offer.
    const roomSortChoices = $derived(
        ROOM_SORT_ORDERS.filter(
            (o) => scopeHasManualOrder(sortScope) || o !== "manual",
        ),
    );

    const ROOM_SORT_LABELS: Record<RoomSortOrder, () => string> = {
        manual: () => t("roomList.roomSortManual"),
        recent: () => t("roomList.roomSortRecent"),
        unread: () => t("roomList.roomSortUnread"),
        mentions: () => t("roomList.roomSortMentions"),
        name: () => t("roomList.roomSortName"),
        createdOldest: () => t("roomList.roomSortCreatedOldest"),
        createdNewest: () => t("roomList.roomSortCreatedNewest"),
    };

    const DM_SORT_LABELS: Record<DmSortOrder, () => string> = {
        recent: () => t("roomList.dmSortRecent"),
        unread: () => t("roomList.dmSortUnread"),
        online: () => t("roomList.dmSortOnline"),
        name: () => t("roomList.dmSortName"),
    };

    // A DM's sort time only moves forward. An encrypted event counts as the
    // latest message until it decrypts; if it is a reaction or an edit it is
    // then skipped and the time falls back to an older message, so rows jump
    // back as keys arrive during boot. Real activity only ever moves a row up.
    const dmTsFloor = new Map<string, number>();
    function noDmTsRegression(
        roomId: string,
        ts: number | null,
    ): number | null {
        const floor = dmTsFloor.get(roomId);
        if (ts === null) return floor ?? null;
        if (floor !== undefined && floor > ts) return floor;
        dmTsFloor.set(roomId, ts);
        return ts;
    }

    // Untagged DMs sort by the order picked in the header menu (latest
    // message by default; the SDK's room order is arbitrary). unreadTick: a
    // new message or a read moves the row; "online first" re-reads presence
    // per partner through presenceFor.
    const sortedDirectRooms = $derived.by(() => {
        void roomsState.roomsTick;
        void roomsState.unreadTick;
        const order = settingsState.dmSortOrder;
        const facts = new Map<string, DmSortFacts>();
        for (const room of roomsState.directRooms) {
            const found = dmLatest.get(room.roomId) ?? null;
            const fallback = room.getLastActiveTimestamp();
            const { unread } = roomButton(room);
            const own =
                found?.event.getTs() ??
                (fallback > Number.MIN_SAFE_INTEGER ? fallback : null);
            // While the saved room list is showing, a room keeps the time its
            // saved copy had, even when that is none. Messages that came in
            // since reach the rooms in separate sync windows, and applying each
            // would shuffle the list several times; they all take effect in
            // one step once the list is whole.
            const cached = getCachedRoom(room.roomId);
            let seenTs = own;
            if (cached && cached !== room) {
                const saved = cached.getLastActiveTimestamp();
                seenTs =
                    latestMessage(
                        cached.getLiveTimeline().getEvents(),
                    )?.event.getTs() ??
                    (saved > Number.MIN_SAFE_INTEGER ? saved : null);
            }
            facts.set(room.roomId, {
                lastMessageTs: noDmTsRegression(room.roomId, seenTs),
                unread,
                presence:
                    order === "online"
                        ? (presenceFor(getDMPartnerId(room))?.state ??
                          "offline")
                        : "offline",
                name: room.name,
            });
        }
        return sortRoomsByTag(
            roomsState.directRooms,
            (r) => getRoomTags(r.roomId),
            dmComparator(order, (r) => facts.get(r.roomId)!),
        );
    });

    // `isJoined` is baked in when /hierarchy is fetched, so it goes stale after
    // a join or leave — isJoinedNow prefers live membership; roomsTick
    // re-derives when it changes.
    const unjoinedRooms = $derived.by(() => {
        if (roomsState.activeSpaceId === null) return [];
        void roomsState.roomsTick;
        return roomsState.spaceHierarchy.filter(
            (r) => !r.isSpace && !isJoinedNow(r) && !isChannelThread(r.roomId),
        );
    });

    // ── Bridged Discord threads (ZDMB) ───────────────────────────────────
    // Like Discord: a joined thread sits under its channel; one we have not
    // joined is offered from the channel (message chip, Threads panel), not
    // as a channel of its own. Forum posts (parent is a space) are left as
    // they are: their forum already renders as a category.
    function isChannelThread(roomId: string): boolean {
        return bridgedThreadParentChannelId(roomId) !== null;
    }
    // Discord categories (ZDMB): the active space's channels are grouped
    // under their category, uncategorised ones first, a thread under its
    // channel's category. Reorder mode keeps the flat list, since dragging
    // writes the space `order` across categories.
    const channelCategories = $derived.by(() => {
        void roomsState.roomsTick;
        const spaceId = roomsState.activeSpaceId;
        return spaceId
            ? readSpaceChildCategories(spaceId)
            : new Map<string, BridgedCategory>();
    });
    function categoryOf(roomId: string): BridgedCategory | null {
        const own = channelCategories.get(roomId);
        if (own) return own;
        const parent = bridgedThreadParentChannelId(roomId);
        return parent ? (channelCategories.get(parent) ?? null) : null;
    }
    function categoryKey(category: BridgedCategory): string {
        return `zdmb-category:${roomsState.activeSpaceId}:${category.id}`;
    }
    const categoryGroups = $derived.by(() => {
        if (!roomsState.activeSpaceId || reorderMode || classicList)
            return null;
        if (channelCategories.size === 0) return null;
        return groupByCategory(roomGroups.normal, (r) => r.roomId, categoryOf);
    });

    function nestRooms(rooms: Room[]) {
        void roomsState.roomsTick;
        return nestThreadRows(
            rooms,
            (r) => r.roomId,
            bridgedThreadParentChannelId,
        );
    }

    // ── Sub-spaces as tree categories ────────────────────────────────────
    type SubSpace = { id: string; name: string; joined: boolean };

    // Direct children of a space: joined rooms and joined sub-spaces come from
    // local state (live, no fetch), unjoined ones from its /hierarchy result.
    function spaceChildren(
        spaceId: string,
        hierarchy: SpaceChildInfo[] | undefined,
    ): { rooms: Room[]; spaces: SubSpace[]; unjoined: SpaceChildInfo[] } {
        void roomsState.roomsTick; // child state + names mutate in place
        const rooms = getRoomsInSpace(spaceId);
        // A space we are not in has no local child state: the rooms of it we
        // did join come from its /hierarchy listing instead.
        // (A space we left may keep some state: the listing fills the rest.)
        if (
            rooms.length === 0 ||
            getRoom(spaceId)?.getMyMembership() !== "join"
        ) {
            const known = new Set(rooms.map((r) => r.roomId));
            for (const h of hierarchy ?? []) {
                if (
                    h.isSpace ||
                    known.has(h.roomId) ||
                    !isJoinedNow(h) ||
                    isChannelThread(h.roomId)
                )
                    continue;
                const r = getRoom(h.roomId);
                if (r && !r.isSpaceRoom()) rooms.push(r);
            }
        }
        const spaces: SubSpace[] = [];
        const seen = new Set<string>();
        for (const id of getSpaceChildIds(spaceId)) {
            const r = getRoom(id);
            if (r?.isSpaceRoom() && r.getMyMembership() === "join") {
                spaces.push({ id, name: getRoomDisplayName(r), joined: true });
                seen.add(id);
            }
        }
        for (const h of hierarchy ?? []) {
            if (h.isSpace && !seen.has(h.roomId)) {
                spaces.push({
                    id: h.roomId,
                    name: h.name,
                    joined: isJoinedNow(h),
                });
                seen.add(h.roomId);
            }
        }
        const unjoined = (hierarchy ?? []).filter(
            (h) => !h.isSpace && !isJoinedNow(h) && !isChannelThread(h.roomId),
        );
        return { rooms, spaces, unjoined };
    }

    const childSpaces = $derived(
        roomsState.activeSpaceId !== null
            ? spaceChildren(roomsState.activeSpaceId, roomsState.spaceHierarchy)
                  .spaces
            : [],
    );
    // A sub-space is drawn in two places: with the joined rooms (its rooms we
    // are in) and under Browse Rooms (its rooms we are not in), so the rooms
    // we are in come first. One with both kinds shows in both; a section
    // leaves out the sub-spaces with nothing of its kind.
    type CategoryMode = "joined" | "browse";

    function hierarchyOf(spaceId: string): SpaceChildInfo[] | undefined {
        return (
            subHierarchies[spaceId] ?? getCachedHierarchy(spaceId) ?? undefined
        );
    }

    /** The sub-spaces of `node` a category draws (no cycles back up). */
    function nestedOf(
        node: SubSpace,
        kids: { spaces: SubSpace[] },
        ancestors: string[],
    ): SubSpace[] {
        return kids.spaces.filter(
            (c) => c.id !== node.id && !ancestors.includes(c.id),
        );
    }

    /**
     * Whether `node` belongs in a section. With the joined rooms: one holding
     * a room we are in (at any depth), or a space we are in that has nothing
     * to browse either, so an empty space still shows somewhere. Being in the
     * space alone is not enough: one whose rooms we are all outside would be
     * an empty "No rooms" category here. Under Browse: one holding a room we
     * are not in, or one whose listing is not read yet (drawing it is what
     * reads it; it drops out if there is nothing to browse).
     */
    function showsIn(
        node: SubSpace,
        mode: CategoryMode,
        ancestors: string[],
    ): boolean {
        void roomsState.roomsTick;
        const joinedById = new Map<string, boolean>([[node.id, node.joined]]);
        const kidsCache = new Map<string, ReturnType<typeof spaceChildren>>();
        const kidsOf = (id: string) => {
            let k = kidsCache.get(id);
            if (!k) {
                k = spaceChildren(id, hierarchyOf(id));
                for (const s of k.spaces) joinedById.set(s.id, s.joined);
                kidsCache.set(id, k);
            }
            return k;
        };
        return subspaceShowsIn(node.id, mode, ancestors, {
            isJoined: (id) =>
                joinedById.get(id) ??
                Boolean(
                    getRoom(id)?.isSpaceRoom() &&
                    getRoom(id)?.getMyMembership() === "join",
                ),
            hasHierarchy: (id) => hierarchyOf(id) !== undefined,
            localChildCount: (id) => getSpaceChildIds(id).length,
            joinedRoomCount: (id) => kidsOf(id).rooms.length,
            unjoinedRoomCount: (id) => kidsOf(id).unjoined.length,
            nestedSpaceIds: (id, anc) =>
                nestedOf({ id, name: "", joined: false }, kidsOf(id), [
                    ...anc,
                ]).map((c) => c.id),
        });
    }

    const topAncestors = $derived([roomsState.activeSpaceId ?? ""]);
    const joinedChildSpaces = $derived(
        childSpaces.filter((s) => showsIn(s, "joined", topAncestors)),
    );
    // ── Filter (header search button): narrow this view's rooms by name ──
    let filterOpen = $state(false);
    let filterText = $state("");
    const filterQuery = $derived(filterOpen ? filterText.trim() : "");

    // autofocus alone loses to the composer's own focus handling.
    function focusOnOpen(el: HTMLInputElement) {
        requestAnimationFrame(() => el.focus());
    }

    function closeFilter() {
        filterOpen = false;
        filterText = "";
    }

    /** Every joined room this view holds: Home's rooms and DMs, or the
     *  space's rooms and those of its sub-spaces (as far as they are read). */
    function viewRooms(): Room[] {
        if (roomsState.activeSpaceId === null) {
            const { rooms, dms } = homeRooms();
            return [...rooms, ...dms];
        }
        const out = new Map<string, Room>();
        for (const r of roomsState.roomsInSpace) out.set(r.roomId, r);
        const seen = new Set<string>([roomsState.activeSpaceId]);
        const walk = (spaces: SubSpace[]) => {
            for (const sp of spaces) {
                if (seen.has(sp.id)) continue;
                seen.add(sp.id);
                const kids = spaceChildren(sp.id, hierarchyOf(sp.id));
                for (const r of kids.rooms) out.set(r.roomId, r);
                walk(kids.spaces);
            }
        };
        walk(childSpaces);
        return [...out.values()];
    }

    // Best match first (whole-name prefix, word start, substring, letters
    // in order), then by name; upgraded rooms after every current one.
    const filteredRooms = $derived.by(() => {
        if (!filterQuery) return [];
        void roomsState.roomsTick;
        const scored: {
            room: Room;
            score: number;
            name: string;
            old: boolean;
        }[] = [];
        for (const room of viewRooms()) {
            const name = getRoomDisplayName(room);
            const alias = room.getCanonicalAlias() ?? "";
            const score = Math.max(
                matchScore(name, filterQuery) ?? -Infinity,
                matchScore(alias, filterQuery) ?? -Infinity,
            );
            if (score > -Infinity)
                scored.push({ room, score, name, old: !!getTombstone(room) });
        }
        scored.sort(
            (a, b) =>
                Number(a.old) - Number(b.old) ||
                b.score - a.score ||
                a.name.localeCompare(b.name),
        );
        return scored.map((x) => x.room);
    });

    const browseChildSpaces = $derived(
        childSpaces.filter((s) => showsIn(s, "browse", topAncestors)),
    );

    let subspaceQuickActions = $state<ReturnType<typeof QuickActions> | null>(
        null,
    );
    function handleSubspaceChildCreated(
        _roomId: string,
        parentSpaceId?: string,
    ) {
        if (parentSpaceId && collapsedSubspaces.has(parentSpaceId)) {
            toggleSubspace(parentSpaceId);
        }
    }

    // Collapsed categories, persisted per browser (expanded by default).
    const COLLAPSED_SUBSPACES_KEY = "roomlist.collapsedSubspaces";
    let collapsedSubspaces = $state(
        new Set<string>(
            (() => {
                try {
                    return JSON.parse(
                        localStorage.getItem(COLLAPSED_SUBSPACES_KEY) ?? "[]",
                    ) as string[];
                } catch {
                    return [];
                }
            })(),
        ),
    );
    function toggleSubspace(id: string): void {
        const next = new Set(collapsedSubspaces);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        collapsedSubspaces = next;
        try {
            localStorage.setItem(
                COLLAPSED_SUBSPACES_KEY,
                JSON.stringify([...next]),
            );
        } catch {
            // Private-mode localStorage can throw; the in-session toggle still works.
        }
    }

    // Plain list sections (Favourites, Rooms, Direct messages, ...) collapse
    // the same way, separately in Home, in each half of a split Home and in
    // each space.
    function sectionKey(name: string): string {
        const view =
            roomsState.activeSpaceId ??
            (shownHomeSection() === "rooms" && !splitHome
                ? "home"
                : `home-${shownHomeSection()}`);
        return `section:${view}:${name}`;
    }
    /** A section's rows: like Discord, a collapsed one keeps the open room. */
    function sectionRooms(key: string, rooms: Room[]): Room[] {
        return collapsedSubspaces.has(key)
            ? rooms.filter((r) => roomButton(r).isActive)
            : rooms;
    }
    /** Unread among the rooms a collapsed section hides. */
    function hiddenUnread(
        key: string,
        rooms: Room[],
    ): { unread: boolean; alert: boolean } {
        const out = { unread: false, alert: false };
        if (!collapsedSubspaces.has(key)) return out;
        for (const room of rooms) {
            const b = roomButton(room);
            if (b.isActive) continue;
            if (b.unread) out.unread = true;
            if (b.mentions > 0 || b.pings.length > 0) out.alert = true;
        }
        return out;
    }

    // Per-sub-space /hierarchy results (for their unjoined rooms and unjoined
    // nested sub-spaces), fetched lazily the first time a category is expanded
    // and dropped whenever the active space changes.
    let subHierarchies = $state<Record<string, SpaceChildInfo[]>>({});
    let subHierarchyLoading = $state(new Set<string>());
    const subHierarchyRequested = new Set<string>();
    const subHierarchyDepths = new Map<string, number>();
    $effect(() => {
        void roomsState.activeSpaceId;
        subHierarchies = {};
        subHierarchyLoading = new Set();
        subHierarchyRequested.clear();
        subHierarchyDepths.clear();
    });

    // Keep expanded sub-spaces current while the app is open: re-fetch each
    // one that has been shown, quietly, now and then.
    const SUB_HIERARCHY_REFRESH_MS = 5 * 60_000;
    $effect(() => {
        const timer = setInterval(async () => {
            if (document.visibilityState !== "visible") return;
            const active = roomsState.activeSpaceId;
            if (!active) return;
            for (const id of [...subHierarchyRequested]) {
                if (roomsState.activeSpaceId !== active) return;
                const parent = roomsState.spaceDrillParentId ?? active;
                const depth =
                    (roomsState.spaceDrillDepth || 0) +
                    (subHierarchyDepths.get(id) ?? 1);
                const h = await fetchSpaceHierarchy(id, parent, depth).catch(
                    () => null,
                );
                if (h && roomsState.activeSpaceId === active)
                    subHierarchies = { ...subHierarchies, [id]: h };
            }
        }, SUB_HIERARCHY_REFRESH_MS);
        return () => clearInterval(timer);
    });

    function loadSubHierarchy(
        _node: HTMLElement,
        params: { id: string; depth: number; expanded: boolean },
    ) {
        function run(p: typeof params) {
            const active = roomsState.activeSpaceId;
            if (!p.expanded || !active || subHierarchyRequested.has(p.id))
                return;
            subHierarchyRequested.add(p.id);
            subHierarchyDepths.set(p.id, p.depth);
            // Show the last known listing at once (kept across launches), and
            // only re-walk the nested hierarchy when it is not fresh. The
            // fetch below then updates it silently: `loading` is only true
            // while there is nothing to show.
            const age = getCachedHierarchyAge(p.id);
            const cached = getCachedHierarchy(p.id);
            if (cached) {
                subHierarchies = { ...subHierarchies, [p.id]: cached };
                if (age !== null && age < HIERARCHY_TTL_MS) return;
            }
            // The fallback walks in through the nearest joined ancestor.
            const parent = roomsState.spaceDrillParentId ?? active;
            const depth = p.depth + (roomsState.spaceDrillDepth || 0);
            subHierarchyLoading = new Set(subHierarchyLoading).add(p.id);
            fetchSpaceHierarchy(p.id, parent, depth)
                .catch(() => null)
                .then((h) => {
                    if (roomsState.activeSpaceId !== active) return;
                    const next = new Set(subHierarchyLoading);
                    next.delete(p.id);
                    subHierarchyLoading = next;
                    if (h) subHierarchies = { ...subHierarchies, [p.id]: h };
                    // Failed: allow a retry on the next collapse/expand.
                    else subHierarchyRequested.delete(p.id);
                });
        }
        run(params);
        return { update: run };
    }

    // Aggregate unread + "contains the open room" for a collapsed category.
    function subtreeState(spaceId: string): {
        unread: boolean;
        alert: boolean;
        hasActive: boolean;
    } {
        void roomsState.roomsTick;
        void roomsState.unreadTick;
        const ids = collectSpaceAndDescendantRoomIds(spaceId, {
            roomsInSpace: (id) => getRoomsUnderSpace(id).map((r) => r.roomId),
            childSpaceIds: getJoinedSubspaceIds,
        });
        let unread = false;
        let alert = false;
        let hasActive = false;
        for (const id of ids) {
            if (id === spaceId) continue;
            const room = getRoom(id);
            if (!room) continue;
            const b = roomButton(room);
            if (b.isActive) hasActive = true;
            if (b.unread) unread = true;
            if (b.highlight || b.loud) alert = true;
        }
        return { unread, alert, hasActive };
    }

    function patchHierarchyEntry(
        roomId: string,
        patch: Partial<SpaceChildInfo>,
    ): void {
        patchCachedHierarchyEntry(roomId, patch);
        roomsState.spaceHierarchy = roomsState.spaceHierarchy.map((r) =>
            r.roomId === roomId ? { ...r, ...patch } : r,
        );
        const next: Record<string, SpaceChildInfo[]> = {};
        for (const [k, list] of Object.entries(subHierarchies)) {
            next[k] = list.map((r) =>
                r.roomId === roomId ? { ...r, ...patch } : r,
            );
        }
        subHierarchies = next;
    }

    // Nothing to show yet because sync hasn't delivered the list (a first boot,
    // or no saved list): placeholder rows instead of "no rooms yet".
    const listLoading = $derived(
        (void roomsState.roomsTick, isRoomListLoading()),
    );

    // DM invites sit at the top of Home, or of its DMs section when split.
    const dmInvites = $derived(
        homeHasDms
            ? (void roomsState.roomsTick,
              roomsState.invitedRooms.filter(isDirectInvite))
            : [],
    );

    // The DM section of the channel layout (classic lists DMs in its own list).
    // With Home split it shows only in Home's DMs section.
    const showDMs = $derived(
        homeHasDms && roomsState.directRooms.length > 0 && !classicList,
    );

    async function handleJoin(room: SpaceChildInfo) {
        const roomId = room.roomId;
        joiningIds = new Set(joiningIds).add(roomId);
        try {
            await joinRoom(roomId, room.via);
            // Mark as joined in hierarchy so the UI updates immediately
            patchHierarchyEntry(roomId, { isJoined: true });
            // Navigate into the room
            setActiveRoom(roomId);
        } catch (err) {
            console.error("Failed to join room:", err);
            if (shouldOfferKnock(err, room.joinRule)) {
                knockPromptId = roomId;
                knockReason = "";
                knockError = "";
            }
        } finally {
            const next = new Set(joiningIds);
            next.delete(roomId);
            joiningIds = next;
        }
    }

    async function handleKnock(room: SpaceChildInfo) {
        const roomId = room.roomId;
        joiningIds = new Set(joiningIds).add(roomId);
        knockError = "";
        try {
            await knockRoom(roomId, knockReason, room.via);
            knockPromptId = null;
            // Mark as requested in hierarchy so the UI updates immediately
            patchHierarchyEntry(roomId, { isKnocked: true });
        } catch (err) {
            console.error("Failed to knock on room:", err);
            knockError = matrixErrorMessage(
                err,
                t("roomList.couldNotSendTheJoinRequest"),
            );
        } finally {
            const next = new Set(joiningIds);
            next.delete(roomId);
            joiningIds = next;
        }
    }

    async function handleCancelKnock(roomId: string) {
        joiningIds = new Set(joiningIds).add(roomId);
        try {
            await cancelKnock(roomId);
            patchHierarchyEntry(roomId, { isKnocked: false });
        } catch (err) {
            console.error("Failed to cancel join request:", err);
        } finally {
            const next = new Set(joiningIds);
            next.delete(roomId);
            joiningIds = next;
        }
    }

    async function handleAccept(roomId: string) {
        inviteActionIds = new Set(inviteActionIds).add(roomId);
        try {
            await acceptInvite(roomId);
            setActiveRoom(roomId);
        } catch (err) {
            console.error("Failed to accept invite:", err);
        } finally {
            const next = new Set(inviteActionIds);
            next.delete(roomId);
            inviteActionIds = next;
        }
    }

    async function handleReject(roomId: string) {
        inviteActionIds = new Set(inviteActionIds).add(roomId);
        try {
            await rejectInvite(roomId);
        } catch (err) {
            console.error("Failed to reject invite:", err);
        } finally {
            const next = new Set(inviteActionIds);
            next.delete(roomId);
            inviteActionIds = next;
        }
    }

    const activeSpaceRoom = $derived(
        roomsState.activeSpaceId ? getRoom(roomsState.activeSpaceId) : null,
    );

    const canAccessSpaceSettings = $derived.by(() => {
        // Power levels arrive over sync mutating the same Room object, so
        // re-run on the tick or this stays false after a fresh page load.
        void roomsState.roomsTick;
        if (!activeSpaceRoom) return false;
        return canOpenSpaceSettings(activeSpaceRoom);
    });

    // The header menu always renders (it also holds the "Sort rooms by" group).
    // QuickActions (create room/space/dm, join) shows on Home, and in a space
    // only with the power to add a room; that is when its block and the divider
    // above the sort group are rendered. Space creation itself lives on the
    // space rail's "+" (SpaceSidebar), reachable regardless of the active space.
    const quickActionsVisible = $derived.by(() => {
        void roomsState.roomsTick;
        if (!roomsState.activeSpaceId) return true;
        return canAddRoomToSpace(roomsState.activeSpaceId);
    });

    function roomButton(room: Room) {
        // A draft DM covers the main pane, so the room under it is not active.
        const isActive =
            roomsState.activeRoomId === room.roomId && !roomsState.draftDm;
        roomsState.unreadTick; // track read receipt / new message changes
        const { unread, highlight } = getShownUnreadInfo(room);
        const loud = hasLoudInRoom(room.roomId);
        const threadUnread = showsThreadUnread(room);
        // Mentions: server highlights, or local loud notifications where the
        // server cannot count mentions (encrypted rooms). Plugin mention badges
        // are part of that total and get their own badges: red is the rest.
        const specs = mentionBadgeSpecs();
        const split = splitMentionCounts(
            mentionCount(highlight, getLoudCount(room.roomId)),
            getMentionBadgeCounts(
                room,
                specs.map((s) => badgePredicate(s.match)),
            ),
        );
        return {
            isActive,
            unread: unread || loud || threadUnread,
            highlight,
            mentions: split.red,
            pings: shownBadges(split.badges, specs),
            loud,
            // Reads the push rules (reactive through their revision).
            muted: getRoomNotificationSetting(room.roomId) === "mute",
        };
    }

    /**
     * Double-clicking a voice room joins its call. Already in that call: no-op.
     * Joins through joinCall, the same path as the call view's join buttons.
     */
    function onVoiceRowDoubleClick(room: Room): void {
        if (reorderMode || !isVideoRoom(room)) return;
        if (voiceCallState.roomId === room.roomId) return;
        void joinCall(room.roomId);
    }

    // ── Reorder mode (edit-mode drag + raw-order field) ─────────────────────
    type Section = "favourite" | "lowPriority" | "channels";
    type DragState = {
        roomId: string;
        section: Section;
        // Which on-screen cluster the dragged row lives in. In Home view a
        // `m.favourite`/`m.lowpriority` room appears BOTH as an orphan
        // channelRow (list "main") and as a DM row (list "dm") — both carry
        // the same data-section, so this discriminator keeps a drag confined
        // to its own visual list.
        list: "main" | "dm";
        pointerId: number;
        overId: string | null;
        before: boolean;
    };

    let drag = $state<DragState | null>(null);

    function toggleReorderMode() {
        reorderMode = !reorderMode;
        drag = null;
    }

    // Leave reorder mode whenever the visible list changes out from under it
    // (⚑4: auto-exit when the active space changes).
    $effect(() => {
        void roomsState.activeSpaceId;
        reorderMode = false;
        drag = null;
    });

    // Space channels are only reorderable when we can write the space's
    // m.space.child state (same power-level gate as adding a room to a space).
    const canReorderChannels = $derived(
        (void roomsState.roomsTick,
        roomsState.activeSpaceId
            ? canAddRoomToSpace(roomsState.activeSpaceId)
            : false),
    );

    // Hide the reorder toggle where nothing could be reordered: a space whose
    // channels we can't write and which shows no personal favourite/low-priority
    // rows (those tags are ours to order regardless of space power levels).
    const canReorderAnything = $derived(
        !roomsState.activeSpaceId ||
            canReorderChannels ||
            roomGroups.favourites.length > 0 ||
            roomGroups.lowPriority.length > 0,
    );

    // Refresh the view after a successful order write (drag or raw commit).
    function applyReorderReactivity(section: Section) {
        roomsState.roomsTick++;
        if (section === "channels" && roomsState.activeSpaceId) {
            roomsState.roomsInSpace = getRoomsInSpace(roomsState.activeSpaceId);
        }
    }

    function onRowPointerDown(e: PointerEvent, room: Room, section: Section) {
        const el = e.currentTarget as HTMLElement;
        el.setPointerCapture(e.pointerId);
        drag = {
            roomId: room.roomId,
            section,
            list: el.dataset.list === "dm" ? "dm" : "main",
            pointerId: e.pointerId,
            overId: null,
            before: false,
        };
    }

    function onRowPointerMove(e: PointerEvent) {
        if (!drag || e.pointerId !== drag.pointerId) return;
        const el = document.elementFromPoint(e.clientX, e.clientY);
        const row = el?.closest(
            "[data-room-id][data-section]",
        ) as HTMLElement | null;
        // Only accept a sibling row within the same section AND the same
        // on-screen cluster (data-list) — otherwise a Home-view favourite DM
        // row could become a drop target for a favourite channel row.
        if (
            !row ||
            row.dataset.section !== drag.section ||
            row.dataset.list !== drag.list
        )
            return;
        const overId = row.dataset.roomId ?? null;
        if (!overId || overId === drag.roomId) return;
        const rect = row.getBoundingClientRect();
        const before = e.clientY < rect.top + rect.height / 2;
        if (drag.overId !== overId || drag.before !== before)
            drag = { ...drag, overId, before };
    }

    async function onRowPointerUp(e: PointerEvent) {
        if (!drag || e.pointerId !== drag.pointerId) return;
        const d = drag;
        drag = null;
        if (!d.overId || d.overId === d.roomId) return;

        // Reconstruct the section's visible order straight from the DOM: those
        // are exactly the rows currently rendered as draggable for the section,
        // in visual order.
        const rows = Array.from(
            document.querySelectorAll<HTMLElement>(
                `[data-room-id][data-section="${d.section}"][data-list="${d.list}"]`,
            ),
        )
            .map((el) => el.dataset.roomId ?? "")
            .filter((id) => id !== "");
        const origIdx = rows.indexOf(d.roomId);
        const origBefore = origIdx > 0 ? rows[origIdx - 1] : null;
        const origAfter =
            origIdx >= 0 && origIdx < rows.length - 1
                ? rows[origIdx + 1]
                : null;

        const list = rows.filter((id) => id !== d.roomId);
        const overIdx = list.indexOf(d.overId);
        if (overIdx === -1) return;
        list.splice(d.before ? overIdx : overIdx + 1, 0, d.roomId);
        const pos = list.indexOf(d.roomId);
        const beforeId = pos > 0 ? list[pos - 1] : null;
        const afterId = pos < list.length - 1 ? list[pos + 1] : null;

        // Skip the write when the slot didn't actually change.
        if (beforeId === origBefore && afterId === origAfter) return;

        try {
            if (d.section === "channels") {
                if (!roomsState.activeSpaceId) return;
                await reorderSpaceChild(
                    roomsState.activeSpaceId,
                    d.roomId,
                    beforeId,
                    afterId,
                );
            } else {
                await reorderRoomTag(d.section, d.roomId, beforeId, afterId);
            }
            applyReorderReactivity(d.section);
        } catch (err) {
            console.error("Failed to reorder room:", err);
        }
    }

    function onRowPointerCancel() {
        drag = null;
    }

    // Preserve a space child's `via` when writing its order.
    function viaOf(roomId: string): string[] {
        if (!activeSpaceRoom) return [];
        return (
            getSpaceChildren(activeSpaceRoom).find((c) => c.roomId === roomId)
                ?.via ?? []
        );
    }

    // The raw order value shown in a row's edit-mode field.
    function rawOrderOf(room: Room, section: Section): string {
        if (section === "channels") {
            if (!activeSpaceRoom) return "";
            const child = getSpaceChildren(activeSpaceRoom).find(
                (c) => c.roomId === room.roomId,
            );
            return child?.order ?? "";
        }
        const t = getRoomTags(room.roomId);
        const raw =
            t[section === "favourite" ? TAG_FAVOURITE : TAG_LOWPRIORITY]?.order;
        return raw == null ? "" : String(raw);
    }

    async function commitRawOrder(room: Room, section: Section, raw: string) {
        try {
            if (section === "channels") {
                if (!roomsState.activeSpaceId) return;
                await setSpaceChildOrder(
                    roomsState.activeSpaceId,
                    room.roomId,
                    raw,
                    viaOf(room.roomId),
                );
            } else {
                const result = await setRoomTagOrderRaw(
                    room.roomId,
                    section === "favourite" ? TAG_FAVOURITE : TAG_LOWPRIORITY,
                    raw,
                );
                if (result.kind === "set" && result.clamped) {
                    showErrorToast(
                        t("roomList.orderMustBeBetween0And", {
                            value: result.value,
                        }),
                    );
                }
            }
            applyReorderReactivity(section);
        } catch (err) {
            console.error("Failed to set order value:", err);
            showErrorToast(
                err instanceof Error
                    ? err.message
                    : t("roomList.failedToSetOrder"),
            );
        }
    }

    let headerMenuButton = $state<HTMLButtonElement | null>(null);
    const headerMenuOpen = $derived(
        interfaceState.modal === "room-header-menu",
    );

    const headerButtonSize = $derived(
        interfaceState.isMobile ? "w-10 h-11" : "p-1",
    );

    // The channel layout's DM list sorts by its own menu.
    const canSortRooms = $derived(!(dmHomeView && !classicList));
    const canSortDms = $derived(!classicList && homeHasDms);

    // The phone sheet lists the sort orders in a second step.
    let sortStep = $state<"rooms" | "dms" | null>(null);

    function closeSortStep() {
        sortStep = null;
    }

    $effect(() => {
        if (!headerMenuOpen) closeSortStep();
    });

    $effect(() => {
        if (!sortStep) return;
        untrack(() => openSheet(closeSortStep));
        return () => clearSheetIfOwner(closeSortStep);
    });
</script>

<div
    data-zam-region="room-list"
    class="flex-1 min-w-0 pt-safe bg-zam-backgroundSecondary flex flex-col"
>
    <!-- Header -->
    <div
        class="h-12 flex items-center border-b border-zam-divider shadow-sm flex-shrink-0 {interfaceState.isMobile
            ? 'ps-4 pe-1'
            : 'px-4 gap-2'}"
    >
        <h2 class="font-semibold text-zam-textPrimary truncate flex-1">
            {title}
        </h2>
        {#if roomsState.hierarchyLoading}
            <div
                class="w-3.5 h-3.5 border-2 border-zam-textMuted border-t-transparent rounded-full animate-spin flex-shrink-0"
            ></div>
        {/if}
        <!-- Filter this view's rooms by name. -->
        <button
            onclick={() => (filterOpen ? closeFilter() : (filterOpen = true))}
            class="{headerButtonSize} rounded flex items-center justify-center transition-colors flex-shrink-0 hover:bg-hover {filterOpen
                ? 'text-zam-accent'
                : 'text-zam-textMuted hover:text-zam-textPrimary'}"
            title={t("roomList.search")}
            aria-label={t("roomList.search")}
            aria-pressed={filterOpen}
        >
            <Funnel size={interfaceState.isMobile ? 18 : 16} />
        </button>
        <!-- Reorder-mode toggle. Phones start it from the menu, and only show
             the button that ends it. -->
        {#if canReorderAnything && (reorderMode || !interfaceState.isMobile)}
            <button
                onclick={toggleReorderMode}
                class="{headerButtonSize} rounded flex items-center justify-center transition-colors flex-shrink-0 hover:bg-hover {reorderMode
                    ? 'text-zam-accent'
                    : 'text-zam-textMuted hover:text-zam-textPrimary'}"
                title={reorderMode
                    ? t("roomList.doneReordering")
                    : t("roomList.reorderRooms")}
            >
                {#if reorderMode}
                    <svg
                        class="w-4 h-4"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path
                            d="M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"
                        />
                    </svg>
                {:else}
                    <!-- Up/down arrows: "move things around" -->
                    <svg
                        class="w-4 h-4"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path
                            d="M16 17.01V10h-2v7.01h-3L15 21l4-3.99h-3zM9 3 5 6.99h3V14h2V6.99h3L9 3z"
                        />
                    </svg>
                {/if}
            </button>
        {/if}
        <!-- Actions menu (burger): always shown, it holds the sort order. -->
        <!-- Dropdown trigger -->
        <div class="flex-shrink-0">
            <button
                bind:this={headerMenuButton}
                onclick={() =>
                    headerMenuOpen
                        ? closeModal()
                        : openModal("room-header-menu", () => {})}
                class="icon-button {headerButtonSize} flex items-center justify-center"
                title={t("common.actions")}
                aria-expanded={headerMenuOpen}
            >
                {#if interfaceState.isMobile}
                    <EllipsisVertical size={18} />
                {:else}
                    <svg
                        class="w-4 h-4"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path
                            d="M3 15h18v-2H3v2zm0 4h18v-2H3v2zm0-8h18V9H3v2zm0-6v2h18V5H3z"
                        />
                    </svg>
                {/if}
            </button>
            <!-- Portaled and `fixed`: the sidebar clips its overflow, and the menu
                 can be wider than the room list. Stays mounted (class-toggled)
                 so QuickActions' form modal survives the menu closing. -->
            <Portal>
                {#if headerMenuOpen && interfaceState.isMobile}
                    {@render headerSheet()}
                {:else if headerMenuOpen}
                    <button
                        type="button"
                        aria-label={t("common.closeMenu")}
                        class="fixed inset-0 z-40"
                        onclick={closeModal}
                    ></button>
                {/if}
                <div
                    use:placeBelow={headerMenuButton}
                    use:activeFocusTrap={{
                        active: headerMenuOpen && !interfaceState.isMobile,
                        onEscape: closeModal,
                    }}
                    class="fixed z-50 bg-zam-backgroundTertiary border border-zam-divider rounded-lg shadow-xl py-1 min-w-44 max-w-[calc(100vw-8px)] overflow-y-auto {headerMenuOpen &&
                    !interfaceState.isMobile
                        ? ''
                        : 'hidden'}"
                >
                    {#if quickActionsVisible}
                        <QuickActions
                            spaceId={roomsState.activeSpaceId ?? undefined}
                        />
                    {/if}
                    <!-- The channel layout's DM list sorts by its own menu. -->
                    {#if canSortRooms}
                        {#if quickActionsVisible}
                            <div class="w-full h-px bg-zam-divider my-1"></div>
                        {/if}
                        <p
                            class="px-2 pt-1 pb-0.5 text-xs font-semibold uppercase tracking-wide text-zam-textMuted"
                        >
                            {t("roomList.sortRoomsBy")}
                        </p>
                        <div
                            role="radiogroup"
                            aria-label={t("roomList.sortRoomsBy")}
                        >
                            {#each roomSortChoices as order (order)}
                                {@const selected =
                                    storedRoomSortOrder === order}
                                <button
                                    role="radio"
                                    aria-checked={selected}
                                    onclick={() =>
                                        setRoomSortOrder(
                                            listView,
                                            sortScope,
                                            order,
                                        )}
                                    class="w-full flex items-center gap-2 pe-2 py-1.5 text-start text-sm hover:text-zam-textPrimary hover:bg-hover transition-colors {selected
                                        ? 'text-zam-textPrimary'
                                        : 'text-zam-textMuted'}"
                                    style="padding-inline-start: 0.5rem;"
                                >
                                    <span
                                        class="w-4 h-4 flex-shrink-0 flex items-center justify-center"
                                    >
                                        {#if selected}<Check size={14} />{/if}
                                    </span>
                                    <span class="flex-1 truncate"
                                        >{ROOM_SORT_LABELS[order]()}</span
                                    >
                                </button>
                            {/each}
                        </div>
                    {/if}
                    {#if canSortDms}
                        <div class="w-full h-px bg-zam-divider my-1"></div>
                        <p
                            class="px-2 pt-1 pb-0.5 text-xs font-semibold uppercase tracking-wide text-zam-textMuted"
                        >
                            {t("roomList.sortDmsBy")}
                        </p>
                        <div
                            role="radiogroup"
                            aria-label={t("roomList.sortDmsBy")}
                        >
                            {#each DM_SORT_ORDERS as order (order)}
                                {@const selected =
                                    settingsState.dmSortOrder === order}
                                <button
                                    role="radio"
                                    aria-checked={selected}
                                    onclick={() => setDmSortOrder(order)}
                                    class="w-full flex items-center gap-2 pe-2 py-1.5 text-start text-sm hover:text-zam-textPrimary hover:bg-hover transition-colors {selected
                                        ? 'text-zam-textPrimary'
                                        : 'text-zam-textMuted'}"
                                    style="padding-inline-start: 0.5rem;"
                                >
                                    <span
                                        class="w-4 h-4 flex-shrink-0 flex items-center justify-center"
                                    >
                                        {#if selected}<Check size={14} />{/if}
                                    </span>
                                    <span class="flex-1 truncate"
                                        >{DM_SORT_LABELS[order]()}</span
                                    >
                                </button>
                            {/each}
                        </div>
                    {/if}
                    {#if canAccessSpaceSettings}
                        <div class="w-full h-px bg-zam-divider my-1"></div>
                        <button
                            use:jumpIntent={() => warmView(loadRoomSettings)}
                            onclick={() =>
                                activeSpaceRoom &&
                                onOpenSpaceSettings?.(activeSpaceRoom)}
                            class="w-full flex items-center gap-2 pe-2 py-1.5 text-start text-sm text-zam-textMuted hover:text-zam-textPrimary hover:bg-hover transition-colors"
                            style="padding-inline-start: 0.5rem;"
                        >
                            <svg
                                class="w-4 h-4 flex-shrink-0 opacity-70"
                                fill="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    d="M19.14 12.94c.04-.3.06-.61.06-.94s-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96a7.01 7.01 0 0 0-1.62-.94l-.36-2.54a.484.484 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.48.48 0 0 0-.59.22L2.74 8.87a.47.47 0 0 0 .12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.37 1.04.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.57 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32a.47.47 0 0 0-.12-.61l-2.01-1.58zM12 15.6a3.6 3.6 0 1 1 0-7.2 3.6 3.6 0 0 1 0 7.2z"
                                />
                            </svg>
                            <span class="flex-1 truncate"
                                >{t("roomList.spaceSettings")}</span
                            >
                        </button>
                    {/if}
                </div>
            </Portal>
        </div>
    </div>

    {#if filterOpen}
        <div class="px-2 py-2 border-b border-zam-divider flex-shrink-0">
            <div
                class="flex items-center gap-1 rounded bg-zam-backgroundTertiary px-2 focus-within:ring-1 focus-within:ring-zam-accent"
            >
                <Funnel size={14} class="flex-shrink-0 text-zam-textMuted" />
                <input
                    enterkeyhint="go"
                    bind:value={filterText}
                    use:focusOnOpen
                    style="outline: none"
                    type="text"
                    placeholder={t("roomList.filterPlaceholder")}
                    aria-label={t("roomList.filterPlaceholder")}
                    class="flex-1 min-w-0 bg-transparent py-1.5 text-sm text-zam-textPrimary placeholder-zam-textMuted outline-none"
                    onkeydown={(e) => {
                        if (e.key === "Escape") {
                            e.preventDefault();
                            e.stopPropagation();
                            closeFilter();
                        } else if (e.key === "Enter" && filteredRooms[0]) {
                            setActiveRoom(filteredRooms[0].roomId);
                        }
                    }}
                />
                {#if filterText}
                    <button
                        type="button"
                        class="icon-button p-0.5"
                        title={t("roomList.filterClear")}
                        aria-label={t("roomList.filterClear")}
                        onclick={() => (filterText = "")}
                    >
                        <X size={14} />
                    </button>
                {/if}
            </div>
        </div>
    {/if}

    <!-- Room list -->
    <div class="flex-1 overflow-y-auto">
        <!-- Joins still running (or failed) after their dialog closed, shown
             in every view. -->
        <PendingJoins />

        <!-- Inbox button (home view only) -->
        {#if !roomsState.activeSpaceId}
            <button
                use:jumpIntent={() => warmView(loadInboxPanel)}
                onclick={() => {
                    roomsState.showInbox = true;
                    roomsState.activeRoomId = null;
                    roomsState.draftDm = null;
                    // The inbox fills the main area like a room — always close.
                    if (interfaceState.isMobile)
                        interfaceState.leftOpen = false;
                }}
                class="mb-2 w-full flex items-center gap-2 pe-2 py-1.5 transition-colors text-start"
                class:text-zam-textPrimary={roomsState.showInbox}
                class:text-zam-textSecondary={!roomsState.showInbox}
                class:hover:bg-hover={!roomsState.showInbox}
                class:hover:text-zam-textPrimary={!roomsState.showInbox}
                class:selected-room={roomsState.showInbox}
                style={roomsState.showInbox
                    ? "padding-inline-start: calc(0.5rem - 3px);"
                    : "padding-inline-start: 0.5rem;"}
            >
                <svg
                    class="w-5 h-5 flex-shrink-0 opacity-70"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                    ><path
                        d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4-8 5-8-5V6l8 5 8-5v2z"
                    /></svg
                >
                <span class="flex-1 text-sm truncate"
                    >{t("roomList.pendingInvites")}</span
                >
                {#if roomsState.invitedRooms.length + roomsState.knockedRooms.length > 0}
                    <PingBadge
                        count={roomsState.invitedRooms.length +
                            roomsState.knockedRooms.length}
                    />
                {/if}
            </button>
        {/if}

        <DmInviteList rooms={dmInvites} />

        <!-- Who's in this room's call — rendered under the room's own row.
             Replaces the old participant-count badge. -->
        {#snippet callRoster(room: Room)}
            {@const rawMemberships =
                (void voiceCallState.voiceTick, getRoomCallMemberships(room))}
            {@const participants = dedupeParticipants(rawMemberships)}
            {@const devicesOf = devicesByUser(rawMemberships)}
            {#if participants.length > 0}
                {@const speaking = voiceCallState.speakingUserIds}
                {@const muted = voiceCallState.mutedUserIds}
                <div class="mb-0.5">
                    {#each participants as p (p.userId)}
                        {@const name =
                            (void roomsState.roomsTick,
                            getMemberName(room, p.userId))}
                        {@const avatar =
                            (void roomsState.roomsTick,
                            getMemberAvatar(room, p.userId))}
                        {@const inThisCall =
                            voiceCallState.roomId === room.roomId}
                        {@const status = rosterCallStatus({
                            // Our state is only known for the call this
                            // device is in, not one we're in elsewhere.
                            isSelf: p.userId === auth.userId && inThisCall,
                            muted: muted.has(p.userId),
                            speaking: speaking.has(p.userId),
                            selfMicMuted: voiceCallState.micMuted,
                            selfDeafened: voiceCallState.deafened,
                        })}
                        {@const video = inThisCall
                            ? rosterVideoStatus(
                                  voiceCallState.videoTiles,
                                  p.userId,
                              )
                            : { sharing: false, camera: false }}
                        {@const devices = devicesOf.get(p.userId) ?? []}
                        {@const deviceNames = rosterDeviceLabels(
                            p.userId,
                            devices,
                        )}
                        <button
                            class="w-full flex items-center gap-2 ps-8 pe-2 py-0.5 text-start rounded hover:bg-hover"
                            onclick={() => {
                                setActiveRoom(room.roomId);
                                showCallView(room.roomId);
                            }}
                            oncontextmenu={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                openParticipantMenu(
                                    room,
                                    p.userId,
                                    e.clientX,
                                    e.clientY,
                                    false,
                                );
                            }}
                            use:longPress={{
                                onTrigger: (x, y) =>
                                    openParticipantMenu(
                                        room,
                                        p.userId,
                                        x,
                                        y,
                                        true,
                                    ),
                            }}
                            title={t("roomList.inVoice", { name })}
                        >
                            <div
                                class="relative rounded-full flex-shrink-0 ring-2 {speaking.has(
                                    p.userId,
                                )
                                    ? 'ring-zam-accent'
                                    : 'ring-transparent'}"
                            >
                                <Avatar
                                    src={avatar}
                                    {name}
                                    id={p.userId}
                                    size={20}
                                />
                                {#if inThisCall}
                                    <SoundConfetti
                                        userId={p.userId}
                                        size={12}
                                        range={28}
                                    />
                                {/if}
                            </div>
                            <div class="flex-1 min-w-0">
                                <div class="flex items-center gap-1 min-w-0">
                                    <span
                                        class="flex-1 min-w-0 text-xs text-zam-textSecondary truncate"
                                    >
                                        {@html renderPlainTextWithTwemoji(name)}
                                    </span>
                                    {#if devices.length > 1}
                                        <span
                                            class="flex-shrink-0 flex items-center gap-0.5 text-[10px] leading-none px-1 py-0.5 rounded bg-zam-backgroundTertiary text-zam-textMuted"
                                            title={deviceNames.join(", ")}
                                        >
                                            <MonitorSmartphone
                                                size={12}
                                                aria-hidden="true"
                                            />{devices.length}<span
                                                class="sr-only"
                                                >{t(
                                                    "callView.deviceCountPill",
                                                    { count: devices.length },
                                                )}</span
                                            >
                                        </span>
                                    {/if}
                                </div>
                                {#if devices.length > 1}
                                    <div
                                        class="text-[11px] leading-tight text-zam-textMuted truncate"
                                    >
                                        {deviceNames.join(", ")}
                                    </div>
                                {/if}
                            </div>
                            {#if video.sharing}
                                <span
                                    role="img"
                                    class="flex-shrink-0 flex text-zam-textMuted"
                                    aria-label={t(
                                        "callStats.sourceScreenShare",
                                    )}
                                    title={t("callStats.sourceScreenShare")}
                                >
                                    <ScreenShare size={14} aria-hidden="true" />
                                </span>
                            {/if}
                            {#if video.camera}
                                <span
                                    role="img"
                                    class="flex-shrink-0 flex text-zam-textMuted"
                                    aria-label={t("callStats.sourceCamera")}
                                    title={t("callStats.sourceCamera")}
                                >
                                    <Video size={14} aria-hidden="true" />
                                </span>
                            {/if}
                            {#if status.micOff}
                                <MicOff
                                    size={14}
                                    class="flex-shrink-0 text-zam-danger"
                                />
                            {/if}
                            {#if status.deafened}
                                <HeadphoneOff
                                    size={14}
                                    class="flex-shrink-0 text-zam-danger"
                                />
                            {/if}
                        </button>
                    {/each}
                </div>
            {/if}
        {/snippet}

        <!-- Joined rooms / channels -->
        {#snippet channelRow(
            room: Room,
            section: Section | null,
            depth: number = 0,
        )}
            {@const {
                isActive,
                unread,
                highlight,
                mentions,
                pings,
                loud,
                muted,
            } = roomButton(room)}
            {@const pinged = mentions > 0 || pings.length > 0}
            {@const isVideo = (void roomsState.roomsTick, isVideoRoom(room))}
            {@const roomName =
                (void roomsState.roomsTick, getRoomDisplayName(room))}
            {@const isThread =
                (void roomsState.roomsTick,
                bridgedThreadParent(room.roomId)) !== null}
            <!-- Classic rows carry the room's picture and newest message, if shown;
                 a thread under its channel stays a plain line. -->
            {@const classicRow = classicList && depth === 0}
            {@const activity = classicRow ? activityOf(room) : null}
            {@const draggable =
                reorderMode &&
                depth === 0 &&
                section !== null &&
                (section !== "channels" || canReorderChannels)}
            {#if draggable && drag?.overId === room.roomId && drag.before}
                <div class="h-0.5 mx-2 rounded bg-zam-accent"></div>
            {/if}
            <!-- svelte-ignore a11y_no_static_element_interactions -->
            <div
                class="group/room flex items-center transition-colors"
                class:hover:bg-hover={!isActive}
                class:touch-none={draggable}
                class:cursor-grab={draggable}
                class:select-none={isVideo}
                class:selected-room={isActive}
                data-room-id={room.roomId}
                data-section={draggable ? section : undefined}
                data-list={draggable ? "main" : undefined}
                data-nav-room={room.roomId}
                data-nav-unread={unread ? "" : undefined}
                data-nav-mention={pinged ? "" : undefined}
                ondblclick={isVideo
                    ? () => onVoiceRowDoubleClick(room)
                    : undefined}
                use:roomPrefetchRow={room.roomId}
                onpointerdown={draggable
                    ? (e) => onRowPointerDown(e, room, section!)
                    : undefined}
                onpointermove={draggable ? onRowPointerMove : undefined}
                onpointerup={draggable ? onRowPointerUp : undefined}
                onpointercancel={draggable ? onRowPointerCancel : undefined}
                oncontextmenu={(e) => {
                    e.preventDefault();
                    if (reorderMode) return;
                    openContextMenu(room.roomId, e.clientX, e.clientY, false);
                }}
                use:longPress={{
                    onTrigger: (x, y) => {
                        if (reorderMode) return;
                        openContextMenu(room.roomId, x, y, true);
                    },
                }}
            >
                {#if draggable}
                    <span
                        class="flex-shrink-0 ps-1 text-zam-textMuted cursor-grab"
                    >
                        <GripVertical size={14} />
                    </span>
                {/if}
                <button
                    use:roomIntent={reorderMode ? null : room.roomId}
                    onclick={() => {
                        if (reorderMode) return;
                        setActiveRoom(room.roomId);
                    }}
                    class="flex-1 flex items-center gap-2 pe-2 py-1.5 min-w-0 text-start transition-colors"
                    class:text-zam-textPrimary={isActive || unread}
                    class:text-zam-textSecondary={!isActive && !unread}
                    class:hover:text-zam-textPrimary={!isActive}
                    class:font-semibold={unread}
                    style="padding-inline-start: calc({depth > 0
                        ? '1.75rem'
                        : '0.5rem'}{isActive ? ' - 3px' : ''});"
                >
                    {#if classicRow}
                        <Avatar
                            src={roomAvatarOf(room)}
                            name={roomName}
                            id={room.roomId}
                            size={pictureSize}
                            class="flex-shrink-0"
                        />
                    {:else}
                        <div
                            class="w-5 flex-shrink-0 flex items-center justify-center"
                        >
                            {#if unread && !isActive}
                                <span
                                    class="w-2 h-2 rounded-full {loud ||
                                    highlight
                                        ? 'bg-zam-danger'
                                        : 'bg-zam-textPrimary'} flex-shrink-0"
                                ></span>
                            {:else}
                                <ChannelTypeIcon
                                    kind={channelIconKind(
                                        (void roomsState.roomsTick,
                                        bridgedChannel(room.roomId))?.type,
                                        { isThread, isVideo },
                                    )}
                                    class="w-5 h-5 opacity-70"
                                />
                            {/if}
                        </div>
                    {/if}
                    <!-- Tick dependency: names change by in-place Room
                         mutation (late-seeded state, renames). -->
                    {#if classicRow}
                        <span class="flex-1 min-w-0 flex flex-col">
                            <span class="text-sm truncate" title={roomName}
                                >{@html renderPlainTextWithTwemoji(
                                    roomName,
                                )}</span
                            >
                            {#if showPreviews && activity?.preview}
                                <span
                                    class="text-xs truncate font-normal {unread &&
                                    !isActive
                                        ? 'text-zam-textSecondary'
                                        : 'text-zam-textMuted'}"
                                    >{@html renderPlainTextWithTwemoji(
                                        activity.preview,
                                    )}</span
                                >
                            {/if}
                        </span>
                    {:else}
                        <span class="flex-1 text-sm truncate" title={roomName}
                            >{@html renderPlainTextWithTwemoji(roomName)}</span
                        >
                    {/if}
                    {#if muted}
                        <span
                            class="flex-shrink-0 flex items-center"
                            class:me-1={!(
                                (pinged || (classicRow && unread)) &&
                                !isActive
                            )}
                            role="img"
                            title={t("roomList.muted")}
                            aria-label={t("roomList.muted")}
                        >
                            <BellOff size={14} class="text-zam-textMuted" />
                        </span>
                    {/if}
                    {#if pinged && !isActive}
                        {#if mentions > 0}
                            <PingBadge count={mentions} />
                        {/if}
                        {#each pings as p (p.index)}
                            <PingBadge
                                count={p.count}
                                color={p.color}
                                title={p.label}
                            />
                        {/each}
                    {:else if classicRow && unread && !isActive}
                        <span
                            class="flex-shrink-0 w-2 h-2 me-1 rounded-full {loud ||
                            highlight
                                ? 'bg-zam-danger'
                                : 'bg-zam-textPrimary'}"
                            aria-label={t("messageArea.unreadNotifications")}
                        ></span>
                    {/if}
                </button>
                {#if draggable}
                    {@const rawOrder =
                        (void roomsState.roomsTick, rawOrderOf(room, section!))}
                    <input
                        enterkeyhint="done"
                        value={rawOrder}
                        title={t("roomList.orderValue")}
                        class="w-16 me-1 flex-shrink-0 rounded bg-zam-backgroundTertiary px-1 text-xs text-zam-textSecondary"
                        onpointerdown={(e) => e.stopPropagation()}
                        onclick={(e) => e.stopPropagation()}
                        onkeydown={(e) => {
                            if (e.key === "Enter") e.currentTarget.blur();
                        }}
                        onblur={(e) => {
                            const v = e.currentTarget.value;
                            if (v !== rawOrderOf(room, section!))
                                commitRawOrder(room, section!, v);
                        }}
                    />
                {/if}
                {#if isVideo && !reorderMode}
                    <!-- The row itself opens the call screen. -->
                    <button
                        onclick={() => {
                            setActiveRoom(room.roomId);
                            showChatView();
                        }}
                        ondblclick={(e) => e.stopPropagation()}
                        class="icon-button flex-shrink-0 p-1 opacity-0 focus-visible:opacity-100 group-hover/room:opacity-100 touch:me-1 touch:p-2 touch:opacity-100"
                        title={t("callView.openChat")}
                        aria-label={t("callView.openChat")}
                    >
                        <MessageSquare size={16} />
                    </button>
                {/if}
                <!-- svelte-ignore a11y_consider_explicit_label -->
                <button
                    use:jumpIntent={() => warmView(loadRoomSettings)}
                    onpointerdown={(e) => e.stopPropagation()}
                    onclick={(e) => {
                        e.stopPropagation();
                        onOpenRoomSettings?.(room);
                    }}
                    class="icon-button flex-shrink-0 p-1 me-1 opacity-0 group-hover/room:opacity-100 touch:hidden"
                    title={t("roomList.roomSettings")}
                >
                    <svg
                        class="w-3.5 h-3.5"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path
                            d="M19.14 12.94c.04-.3.06-.61.06-.94s-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96a7.01 7.01 0 0 0-1.62-.94l-.36-2.54a.484.484 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.48.48 0 0 0-.59.22L2.74 8.87a.47.47 0 0 0 .12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.37 1.04.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.57 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32a.47.47 0 0 0-.12-.61l-2.01-1.58zM12 15.6a3.6 3.6 0 1 1 0-7.2 3.6 3.6 0 0 1 0 7.2z"
                        />
                    </svg>
                </button>
            </div>
            {#if draggable && drag?.overId === room.roomId && !drag.before}
                <div class="h-0.5 mx-2 rounded bg-zam-accent"></div>
            {/if}
            {@render callRoster(room)}
        {/snippet}

        {#snippet dmRow(room: Room)}
            {@const {
                isActive,
                unread,
                highlight,
                mentions,
                pings,
                loud,
                muted,
            } = roomButton(room)}
            {@const pinged = mentions > 0 || pings.length > 0}
            {@const avatarSrc =
                (void roomsState.roomsTick, getRoomAvatar(room))}
            {@const dmName =
                (void roomsState.roomsTick, getRoomDisplayName(room))}
            {@const preview = showPreviews ? dmPreview.get(room.roomId) : null}
            {@const dmPresenceView = dmPresenceViewFor(room)}
            {@const dmKind =
                (void roomsState.roomsTick,
                roomTagKind(getRoomTags(room.roomId)))}
            {@const dmSection =
                dmKind === "favourite"
                    ? "favourite"
                    : dmKind === "lowPriority"
                      ? "lowPriority"
                      : null}
            {@const dmDraggable = reorderMode && dmSection !== null}
            <!-- The DM row is a <button>, so the roster can't nest
             inside it — wrap both as siblings. -->
            <!-- svelte-ignore a11y_no_static_element_interactions -->
            <div
                class:touch-none={dmDraggable}
                class:cursor-grab={dmDraggable}
                data-room-id={room.roomId}
                data-section={dmDraggable ? dmSection : undefined}
                data-list={dmDraggable ? "dm" : undefined}
                data-nav-room={room.roomId}
                data-nav-unread={unread ? "" : undefined}
                data-nav-mention={pinged ? "" : undefined}
                use:roomPrefetchRow={room.roomId}
                onpointerdown={dmDraggable
                    ? (e) => onRowPointerDown(e, room, dmSection!)
                    : undefined}
                onpointermove={dmDraggable ? onRowPointerMove : undefined}
                onpointerup={dmDraggable ? onRowPointerUp : undefined}
                onpointercancel={dmDraggable ? onRowPointerCancel : undefined}
            >
                {#if dmDraggable && drag?.overId === room.roomId && drag.before}
                    <div class="h-0.5 mx-2 rounded bg-zam-accent"></div>
                {/if}
                <div class="flex items-center">
                    {#if dmDraggable}
                        <span
                            class="flex-shrink-0 ps-1 text-zam-textMuted cursor-grab"
                        >
                            <GripVertical size={14} />
                        </span>
                    {/if}
                    <button
                        use:roomIntent={reorderMode ? null : room.roomId}
                        onclick={() => {
                            if (reorderMode) return;
                            setActiveRoom(room.roomId);
                        }}
                        oncontextmenu={(e) => {
                            e.preventDefault();
                            if (reorderMode) return;
                            openContextMenu(
                                room.roomId,
                                e.clientX,
                                e.clientY,
                                false,
                            );
                        }}
                        use:longPress={{
                            onTrigger: (x, y) => {
                                if (reorderMode) return;
                                openContextMenu(room.roomId, x, y, true);
                            },
                        }}
                        class="flex-1 min-w-0 flex items-center gap-2 pe-2 py-1.5 transition-colors text-start"
                        class:text-zam-textPrimary={isActive || unread}
                        class:text-zam-textSecondary={!isActive && !unread}
                        class:font-semibold={unread}
                        class:hover:bg-hover={!isActive}
                        class:hover:text-zam-textPrimary={!isActive}
                        class:selected-room={isActive}
                        style={isActive
                            ? "padding-inline-start: calc(0.5rem - 3px);"
                            : "padding-inline-start: 0.5rem;"}
                    >
                        <div class="relative flex-shrink-0">
                            <Avatar
                                src={avatarSrc}
                                name={dmName}
                                id={getDMPartnerId(room) ?? room.roomId}
                                size={pictureSize}
                                person
                            />
                            <!-- Presence only: a red unread dot here
                             read as Do Not Disturb. Unread sits at
                             the row's end instead. -->
                            <span
                                title={dmPresenceView?.label}
                                class="absolute -bottom-0.5 -end-0.5 rounded-full border-2 border-zam-backgroundSecondary {pictureSize <
                                32
                                    ? 'w-2.5 h-2.5'
                                    : 'w-3 h-3'} {dmPresenceView?.dotClass ??
                                    'bg-zam-offline'}"
                            ></span>
                        </div>
                        <span class="flex-1 min-w-0 flex flex-col">
                            <span class="text-sm truncate streamer-hide"
                                >{@html renderPlainTextWithTwemoji(
                                    dmName,
                                )}</span
                            >
                            {#if preview}
                                <span
                                    class="text-xs truncate font-normal {unread &&
                                    !isActive
                                        ? 'text-zam-textSecondary'
                                        : 'text-zam-textMuted'}"
                                    >{@html renderPlainTextWithTwemoji(
                                        preview,
                                    )}</span
                                >
                            {/if}
                        </span>
                        {#if muted}
                            <span
                                class="flex-shrink-0 flex items-center"
                                class:me-1={!((pinged || unread) && !isActive)}
                                role="img"
                                title={t("roomList.muted")}
                                aria-label={t("roomList.muted")}
                            >
                                <BellOff size={14} class="text-zam-textMuted" />
                            </span>
                        {/if}
                        {#if pinged && !isActive}
                            {#if mentions > 0}
                                <PingBadge count={mentions} />
                            {/if}
                            {#each pings as p (p.index)}
                                <PingBadge
                                    count={p.count}
                                    color={p.color}
                                    title={p.label}
                                />
                            {/each}
                        {:else if unread && !isActive}
                            <span
                                class="flex-shrink-0 w-2 h-2 me-1 rounded-full {loud
                                    ? 'bg-zam-danger'
                                    : 'bg-zam-textPrimary'}"
                                aria-label={t(
                                    "messageArea.unreadNotifications",
                                )}
                            ></span>
                        {/if}
                    </button>
                    {#if dmDraggable}
                        {@const dmRawOrder =
                            (void roomsState.roomsTick,
                            rawOrderOf(room, dmSection!))}
                        <input
                            enterkeyhint="done"
                            value={dmRawOrder}
                            title={t("roomList.orderValue")}
                            class="w-16 me-1 flex-shrink-0 rounded bg-zam-backgroundTertiary px-1 text-xs text-zam-textSecondary"
                            onpointerdown={(e) => e.stopPropagation()}
                            onclick={(e) => e.stopPropagation()}
                            onkeydown={(e) => {
                                if (e.key === "Enter") e.currentTarget.blur();
                            }}
                            onblur={(e) => {
                                const v = e.currentTarget.value;
                                if (v !== rawOrderOf(room, dmSection!))
                                    commitRawOrder(room, dmSection!, v);
                            }}
                        />
                    {/if}
                </div>
                {#if dmDraggable && drag?.overId === room.roomId && !drag.before}
                    <div class="h-0.5 mx-2 rounded bg-zam-accent"></div>
                {/if}
                {@render callRoster(room)}
            </div>
        {/snippet}

        <!-- A row of the main list: on the classic Home, DMs sit in it too. -->
        {#snippet listRow(room: Room, section: Section | null, depth: number)}
            {#if (classicHome || classicDmList) && directIds.has(room.roomId)}
                {@render dmRow(room)}
            {:else}
                {@render channelRow(room, section, depth)}
            {/if}
        {/snippet}

        <!-- A section heading that collapses its rows. `gap` sets it apart from
             the rows above it. px-2 matches the channel rows' 8px left inset
             (the row button's padding-left: 0.5rem). MemberList and the context
             menus use other values on purpose: a heading's inset tracks the
             rows it labels, so don't collapse the three panels onto one
             number. -->
        {#snippet sectionHeader(
            key: string,
            label: string,
            rooms: Room[],
            gap: boolean,
        )}
            {@const expanded = !collapsedSubspaces.has(key)}
            {@const hidden = hiddenUnread(key, rooms)}
            <button
                type="button"
                onclick={() => toggleSubspace(key)}
                aria-expanded={expanded}
                title={label}
                class="w-full flex items-center gap-1 px-2 {gap
                    ? 'pt-3'
                    : 'pt-1'} pb-1 text-xs font-semibold uppercase tracking-wide text-start transition-colors {hidden.unread ||
                hidden.alert
                    ? 'text-zam-textPrimary'
                    : 'text-zam-textMuted hover:text-zam-textSecondary'}"
            >
                <svg
                    class="w-3 h-3 flex-shrink-0 transition-transform {expanded
                        ? ''
                        : '-rotate-90'}"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                >
                    <path d="M7 10l5 5 5-5z" />
                </svg>
                <span class="flex-1 min-w-0 truncate"
                    >{@html renderPlainTextWithTwemoji(label)}</span
                >
                {#if hidden.unread || hidden.alert}
                    <span
                        class="w-2 h-2 flex-shrink-0 rounded-full {hidden.alert
                            ? 'bg-zam-danger'
                            : 'bg-zam-textPrimary'}"
                    ></span>
                {/if}
            </button>
        {/snippet}

        {#if filterQuery}
            <!-- Matches from this view, flat: DMs as DM rows. -->
            {#each filteredRooms as room (room.roomId)}
                {#if directIds.has(room.roomId)}
                    {@render dmRow(room)}
                {:else}
                    {@render channelRow(room, null, 0)}
                {/if}
            {:else}
                <p class="px-4 py-8 text-sm text-zam-textMuted text-center">
                    {t("roomList.filterNoMatches")}
                </p>
            {/each}
        {:else}
            {#if listRooms.length > 0}
                <div class="mb-2">
                    {#if roomGroups.favourites.length > 0}
                        {@const key = sectionKey("favourites")}
                        {@render sectionHeader(
                            key,
                            t("roomList.favourites"),
                            roomGroups.favourites,
                            false,
                        )}
                        {#each nestRooms(sectionRooms(key, roomGroups.favourites)) as row (row.item.roomId)}
                            {@render listRow(row.item, "favourite", row.depth)}
                        {/each}
                    {/if}
                    {#if categoryGroups}
                        {#each categoryGroups as group (group.category?.id ?? "")}
                            {@const key = group.category
                                ? categoryKey(group.category)
                                : ""}
                            {#if group.category}
                                {@render sectionHeader(
                                    key,
                                    group.category.name,
                                    group.items,
                                    true,
                                )}
                            {/if}
                            {#each nestRooms(sectionRooms(key, group.items)) as row (row.item.roomId)}
                                {@render listRow(
                                    row.item,
                                    "channels",
                                    row.depth,
                                )}
                            {/each}
                        {/each}
                    {:else if roomGroups.normal.length > 0}
                        {@const key = sectionKey("rooms")}
                        {@render sectionHeader(
                            key,
                            roomsState.activeSpaceId
                                ? t("roomList.channels")
                                : dmHomeView
                                  ? t("roomList.directMessages")
                                  : classicHome
                                    ? t("roomList.conversations")
                                    : t("roomList.rooms"),
                            roomGroups.normal,
                            false,
                        )}
                        {#each nestRooms(sectionRooms(key, roomGroups.normal)) as row (row.item.roomId)}
                            {@render listRow(
                                row.item,
                                roomsState.activeSpaceId ? "channels" : null,
                                row.depth,
                            )}
                        {/each}
                    {/if}
                    {#if roomGroups.lowPriority.length > 0}
                        {@const key = sectionKey("lowPriority")}
                        {@render sectionHeader(
                            key,
                            t("roomList.lowPriority"),
                            roomGroups.lowPriority,
                            false,
                        )}
                        {#each nestRooms(sectionRooms(key, roomGroups.lowPriority)) as row (row.item.roomId)}
                            {@render listRow(
                                row.item,
                                "lowPriority",
                                row.depth,
                            )}
                        {/each}
                    {/if}
                    {#if roomGroups.old.length > 0}
                        {@render sectionHeader(
                            "old-rooms",
                            t("roomList.oldRooms"),
                            roomGroups.old,
                            true,
                        )}
                        {#each sectionRooms("old-rooms", roomGroups.old) as room (room.roomId)}
                            {@render listRow(room, null, 0)}
                        {/each}
                    {/if}
                </div>
            {/if}

            <!-- A space child we haven't joined: join / knock in place -->
            {#snippet unjoinedRow(room: SpaceChildInfo)}
                {@const isJoining = joiningIds.has(room.roomId)}
                {@const tag =
                    (void roomsState.roomsTick, bridgedChannel(room.roomId))}
                <!-- Same row geometry as channelRow (flex, py-1.5, 0.5rem inset,
                 w-5 icon slot, single-line name) so joined and unjoined rows
                 share height, hover and spacing. The member count lives in
                 the tooltip rather than a second line. -->
                <div
                    class="group flex items-center transition-colors hover:bg-hover"
                >
                    <div
                        class="flex-1 flex items-center gap-2 py-1.5 min-w-0"
                        style="padding-inline-start: 0.5rem;"
                        title={room.numMembers > 0
                            ? t("roomList.members", {
                                  numMembers: room.numMembers,
                              })
                            : undefined}
                    >
                        <div
                            class="w-5 flex-shrink-0 flex items-center justify-center"
                        >
                            <ChannelTypeIcon
                                kind={channelIconKind(tag?.type)}
                                class="w-5 h-5 opacity-70"
                            />
                        </div>
                        <span
                            class="flex-1 text-sm text-zam-textSecondary group-hover:text-zam-textPrimary truncate transition-colors"
                            >{@html renderPlainTextWithTwemoji(
                                tag?.name || room.name || "",
                            )}</span
                        >
                    </div>

                    {#if room.isKnocked}
                        <!-- Pending knock: state chip + cancel on hover -->
                        <span
                            class="flex-shrink-0 me-2 text-xs font-semibold text-zam-textMuted group-hover:hidden touch:hidden"
                            >{t("roomList.requested")}</span
                        >
                        <button
                            onclick={() => handleCancelKnock(room.roomId)}
                            disabled={isJoining}
                            class="flex-shrink-0 me-1 px-2 py-0.5 text-xs font-semibold rounded border border-zam-divider text-zam-textMuted hover:text-zam-textPrimary hover:bg-hover transition-colors disabled:opacity-60 hidden group-hover:block touch:block"
                        >
                            {t("roomList.cancelRequest")}
                        </button>
                    {:else}
                        <!-- Join button -->
                        <button
                            onclick={() => handleJoin(room)}
                            disabled={isJoining}
                            class="flex-shrink-0 me-1 px-2 py-0.5 text-xs font-semibold rounded bg-zam-accent hover:bg-zam-accentHover text-white transition-colors disabled:opacity-60 opacity-0 group-hover:opacity-100 touch:opacity-100"
                        >
                            {#if isJoining}
                                <span class="flex items-center gap-1">
                                    <span
                                        class="w-3 h-3 border-2 border-white/40 border-t-white rounded-full animate-spin"
                                    ></span>
                                </span>
                            {:else}
                                {t("common.join")}
                            {/if}
                        </button>
                    {/if}
                </div>
                {#if knockPromptId === room.roomId && !room.isKnocked}
                    <div
                        class="mx-2 mb-1.5 p-2 rounded-lg bg-zam-backgroundTertiary flex flex-col gap-1.5"
                    >
                        <p class="text-xs text-zam-textMuted">
                            {t("roomList.youCanTJoinThisRoom")}
                        </p>
                        <input
                            enterkeyhint="send"
                            bind:value={knockReason}
                            placeholder={t("common.reasonOptional")}
                            class="w-full px-2 py-1 bg-zam-backgroundSecondary text-zam-textPrimary placeholder-zam-textMuted rounded border border-zam-divider focus:border-zam-accent focus:outline-none text-xs"
                        />
                        {#if knockError}
                            <p class="text-xs text-zam-danger">
                                {knockError}
                            </p>
                        {/if}
                        <div class="flex justify-end gap-1.5">
                            <button
                                onclick={() => (knockPromptId = null)}
                                class="px-2 py-0.5 text-xs font-medium rounded text-zam-textMuted hover:text-zam-textPrimary transition-colors"
                                >{t("roomList.notNow")}</button
                            >
                            <button
                                onclick={() => handleKnock(room)}
                                disabled={isJoining}
                                class="px-2 py-0.5 text-xs font-semibold rounded bg-zam-accent hover:bg-zam-accentHover text-white transition-colors disabled:opacity-60"
                                >{t("roomList.requestToJoin")}</button
                            >
                        </div>
                    </div>
                {/if}
            {/snippet}

            <!-- A sub-space, rendered as a collapsible category (recursive) -->
            {#snippet spaceCategory(
                node: SubSpace,
                depth: number,
                ancestors: string[],
                mode: CategoryMode,
            )}
                {@const canAddToSubspace =
                    mode === "joined" &&
                    node.joined &&
                    (void roomsState.roomsTick, canAddRoomToSpace(node.id))}
                {@const collapseKey =
                    mode === "browse" ? `browse:${node.id}` : node.id}
                {@const expanded = !collapsedSubspaces.has(collapseKey)}
                {@const hier = hierarchyOf(node.id)}
                {@const kids = spaceChildren(node.id, hier)}
                {@const rooms =
                    mode !== "joined"
                        ? []
                        : sortRoomsByOrder(kids.rooms, roomSortOrder)}
                {@const unjoined = mode === "browse" ? kids.unjoined : []}
                <!-- Unread is about rooms we are in: only the joined copy shows it. -->
                {@const sub =
                    expanded || mode === "browse"
                        ? null
                        : subtreeState(node.id)}
                <!-- Spinner only when there's nothing cached to show meanwhile. -->
                {@const loading = subHierarchyLoading.has(node.id) && !hier}
                {@const nestedSpaces = nestedOf(node, kids, ancestors).filter(
                    (c) => showsIn(c, mode, [...ancestors, node.id]),
                )}
                <div
                    class="mb-1"
                    use:loadSubHierarchy={{ id: node.id, depth, expanded }}
                >
                    <div class="group/cat flex items-center">
                        <button
                            type="button"
                            onclick={() => toggleSubspace(collapseKey)}
                            oncontextmenu={node.joined
                                ? (e) => {
                                      e.preventDefault();
                                      openContextMenu(
                                          node.id,
                                          e.clientX,
                                          e.clientY,
                                          false,
                                      );
                                  }
                                : undefined}
                            use:longPress={{
                                onTrigger: (x, y) => {
                                    if (node.joined)
                                        openContextMenu(node.id, x, y, true);
                                },
                            }}
                            aria-expanded={expanded}
                            title={node.name}
                            class="flex-1 min-w-0 flex items-center gap-1 px-2 py-1 text-xs font-semibold uppercase tracking-wide text-start transition-colors {sub?.hasActive ||
                            sub?.unread
                                ? 'text-zam-textPrimary'
                                : 'text-zam-textMuted hover:text-zam-textSecondary'}"
                        >
                            <svg
                                class="w-3 h-3 flex-shrink-0 transition-transform {expanded
                                    ? ''
                                    : '-rotate-90'}"
                                fill="currentColor"
                                viewBox="0 0 24 24"
                                aria-hidden="true"
                            >
                                <path d="M7 10l5 5 5-5z" />
                            </svg>
                            <span class="flex-1 min-w-0 truncate"
                                >{@html renderPlainTextWithTwemoji(
                                    node.name,
                                )}</span
                            >
                            {#if loading}
                                <span
                                    class="w-3 h-3 flex-shrink-0 border-2 border-zam-textMuted border-t-transparent rounded-full animate-spin"
                                ></span>
                            {:else if sub?.unread}
                                <span
                                    class="w-2 h-2 flex-shrink-0 rounded-full {sub.alert
                                        ? 'bg-zam-danger'
                                        : 'bg-zam-textPrimary'}"
                                ></span>
                            {/if}
                        </button>
                        {#if canAddToSubspace}
                            <button
                                type="button"
                                onclick={() =>
                                    subspaceQuickActions?.openMode(
                                        "create-room",
                                        node.id,
                                    )}
                                title={t("roomList.createRoomInSubspace")}
                                aria-label={t("roomList.createRoomInSubspace")}
                                class="icon-button p-1 me-1 opacity-0 group-hover/cat:opacity-100 touch:opacity-100 focus-visible:opacity-100 transition-opacity flex-shrink-0"
                            >
                                <svg
                                    class="w-3.5 h-3.5"
                                    fill="currentColor"
                                    viewBox="0 0 24 24"
                                    aria-hidden="true"
                                >
                                    <path
                                        d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"
                                    />
                                </svg>
                            </button>
                        {/if}
                    </div>
                    {#if expanded}
                        <div class="ms-3 border-s border-zam-divider">
                            {#each nestRooms(rooms) as row (row.item.roomId)}
                                {@render channelRow(row.item, null, row.depth)}
                            {/each}
                            {#each unjoined as room (room.roomId)}
                                {@render unjoinedRow(room)}
                            {/each}
                            {#each nestedSpaces as child (child.id)}
                                {@render spaceCategory(
                                    child,
                                    depth + 1,
                                    [...ancestors, node.id],
                                    mode,
                                )}
                            {/each}
                            {#if !loading && rooms.length === 0 && unjoined.length === 0 && nestedSpaces.length === 0}
                                <p
                                    class="px-2 py-1 text-xs italic text-zam-textMuted"
                                >
                                    {t("roomList.emptyCategory")}
                                </p>
                            {/if}
                        </div>
                    {/if}
                </div>
            {/snippet}

            <!-- Sub-spaces of the active space that we are in -->
            {#each joinedChildSpaces as space (space.id)}
                {@render spaceCategory(space, 1, topAncestors, "joined")}
            {/each}

            <!-- Unjoined rooms and sub-spaces (from space hierarchy) -->
            {#if unjoinedRooms.length > 0 || browseChildSpaces.length > 0}
                <div class="mb-2">
                    <button
                        type="button"
                        onclick={toggleBrowseCollapsed}
                        aria-expanded={!browseCollapsed}
                        class="w-full flex items-center gap-1 px-2 py-1 text-xs font-semibold text-zam-textMuted uppercase tracking-wide hover:text-zam-textSecondary transition-colors"
                    >
                        <span class="truncate">{t("roomList.browseRooms")}</span
                        >
                        <svg
                            class="w-3 h-3 flex-shrink-0 ms-auto transition-transform {browseCollapsed
                                ? '-rotate-90'
                                : ''}"
                            fill="currentColor"
                            viewBox="0 0 24 24"
                            aria-hidden="true"
                        >
                            <path d="M7 10l5 5 5-5z" />
                        </svg>
                    </button>
                    {#if !browseCollapsed}
                        {#each unjoinedRooms as room (room.roomId)}
                            {@render unjoinedRow(room)}
                        {/each}
                        {#each browseChildSpaces as space (space.id)}
                            {@render spaceCategory(
                                space,
                                1,
                                topAncestors,
                                "browse",
                            )}
                        {/each}
                    {/if}
                </div>
            {/if}

            <!-- Direct messages -->
            {#if showDMs}
                {@const key = sectionKey("dms")}
                <div class="mb-2">
                    {@render sectionHeader(
                        key,
                        t("roomList.directMessages"),
                        sortedDirectRooms,
                        false,
                    )}
                    {#each sectionRooms(key, sortedDirectRooms) as room (room.roomId)}
                        {@render dmRow(room)}
                    {/each}
                </div>
            {/if}
        {/if}

        {#if filterQuery}
            <!-- nothing: the matches above stand in for the list -->
        {:else if listLoading && listRooms.length === 0 && !showDMs}
            <SkeletonRows count={8} />
        {:else if listRooms.length === 0 && unjoinedRooms.length === 0 && childSpaces.length === 0 && !roomsState.hierarchyLoading && !showDMs}
            <p class="px-4 py-8 text-sm text-zam-textMuted text-center">
                {t("roomList.noRoomsYet")}
            </p>
        {/if}
    </div>

    <VoiceCallPanel />
</div>

<Portal>
    {#if contextMenu}
        {@const cm = contextMenu}
        {@const currentSetting = getRoomNotificationSetting(cm.roomId)}
        {@const isSpaceMenu = !!getRoom(cm.roomId)?.isSpaceRoom()}
        {@const allJoinedSpaces = (void roomsState.roomsTick, getSpaces())}
        {@const eligibleSpaceIds = eligibleTargetSpaces(
            cm.roomId,
            isSpaceMenu,
            allJoinedSpaces
                .filter((s) => canAddRoomToSpace(s.roomId))
                .map((s) => s.roomId),
            (id) => getSpaceChildIds(id),
        )}
        {@const spaceParents = parentSpaceMap(
            allJoinedSpaces.map((s) => s.roomId),
            (id) => getSpaceChildIds(id),
        )}
        {@const spaceNameById = new Map(
            allJoinedSpaces.map((s) => [s.roomId, getSpaceName(s)]),
        )}

        {#snippet menuItems()}
            {#if cm.touch && !isSpaceMenu}
                <NotificationLevelTiles
                    value={currentSetting}
                    onChange={(level) =>
                        handleSetNotification(cm.roomId, level)}
                />
            {/if}
            <button
                onclick={() => handleOpenSettings(cm.roomId)}
                class="w-full text-start menu-row text-zam-textSecondary hover:bg-hover hover:text-zam-textPrimary transition-colors"
                >{t("common.settings")}</button
            >
            {#if (void roomsState.roomsTick, canInviteToRoom(cm.roomId))}
                <button
                    onclick={() => handleInvite(cm.roomId)}
                    class="w-full text-start menu-row text-zam-textSecondary hover:bg-hover hover:text-zam-textPrimary transition-colors"
                    >{t("common.invitePeople")}</button
                >
            {/if}
            <button
                onclick={() => handleCopyLink(cm.roomId)}
                class="w-full text-start menu-row text-zam-textSecondary hover:bg-hover hover:text-zam-textPrimary transition-colors"
                >{t("roomList.copyRoomLink")}</button
            >
            {#if !isSpaceMenu}
                <button
                    onclick={() => handleMarkRead(cm.roomId)}
                    class="w-full text-start menu-row text-zam-textSecondary hover:bg-hover hover:text-zam-textPrimary transition-colors"
                    >{t("roomList.markAsRead")}</button
                >
                <button
                    onclick={() => handleMarkUnread(cm.roomId)}
                    class="w-full text-start menu-row text-zam-textSecondary hover:bg-hover hover:text-zam-textPrimary transition-colors"
                    >{t("roomList.markAsUnread")}</button
                >
                {#if !cm.touch}
                    <div class="w-full h-px bg-zam-divider my-1"></div>
                    <!-- px-3 matches this menu's buttons, not the sidebar's list headings. -->
                    <p
                        class="menu-heading text-xs font-semibold text-zam-textMuted uppercase tracking-wide"
                    >
                        {t("common.notifications")}
                    </p>
                    {#each NOTIFICATION_LEVELS as level (level.value)}
                        {@const active = currentSetting === level.value}
                        <button
                            onclick={() =>
                                handleSetNotification(cm.roomId, level.value)}
                            aria-pressed={active}
                            class="w-full text-start menu-row transition-colors flex items-center gap-2 hover:bg-hover {active
                                ? 'text-zam-textPrimary'
                                : 'text-zam-textSecondary'}"
                        >
                            <span class="w-3 flex items-center justify-center">
                                {#if active}<Circle
                                        size={8}
                                        fill="currentColor"
                                    />{/if}
                            </span>
                            {level.label}
                        </button>
                    {/each}
                {/if}
                <div class="w-full h-px bg-zam-divider my-1"></div>
                {@const activeTagKind =
                    (void roomsState.roomsTick,
                    roomTagKind(getRoomTags(cm.roomId)))}
                {#each [["favourite", "Favourite"], ["lowPriority", "Low Priority"]] as const as [kind, label]}
                    <button
                        onclick={() => handleToggleTag(cm.roomId, kind)}
                        aria-pressed={activeTagKind === kind}
                        class="w-full text-start menu-row transition-colors flex items-center gap-2"
                        class:text-zam-textPrimary={activeTagKind === kind}
                        class:text-zam-textSecondary={activeTagKind !== kind}
                        class:hover:bg-hover={true}
                    >
                        <span class="w-3 flex items-center justify-center">
                            {#if activeTagKind === kind}<Circle
                                    size={8}
                                    fill="currentColor"
                                />{/if}
                        </span>
                        {label}
                    </button>
                {/each}
            {/if}
            {#if !isSpaceMenu}
                {@const pinned =
                    (void roomsState.roomsTick,
                    isRoomPinned(roomsState.pinnedRooms, cm.roomId))}
                <button
                    onclick={() => handleTogglePin(cm.roomId)}
                    aria-pressed={pinned}
                    class="w-full text-start menu-row transition-colors flex items-center gap-2 hover:bg-hover hover:text-zam-textPrimary {pinned
                        ? 'text-zam-textPrimary'
                        : 'text-zam-textSecondary'}"
                    >{pinned
                        ? t("pinnedRooms.unpinFromSidebar")
                        : t("pinnedRooms.pinToSidebar")}</button
                >
            {/if}
            {#if isSpaceMenu && (void roomsState.roomsTick, canAddRoomToSpace(cm.roomId))}
                <div class="w-full h-px bg-zam-divider my-1"></div>
                <button
                    onclick={() =>
                        subspaceQuickActions?.openMode(
                            "create-room",
                            cm.roomId,
                        )}
                    class="w-full text-start menu-row text-zam-textSecondary hover:bg-hover hover:text-zam-textPrimary transition-colors"
                    >{t("spaceSidebar.createRoom")}</button
                >
                <button
                    onclick={() =>
                        subspaceQuickActions?.openMode(
                            "create-space",
                            cm.roomId,
                        )}
                    class="w-full text-start menu-row text-zam-textSecondary hover:bg-hover hover:text-zam-textPrimary transition-colors"
                    >{t("spaceSidebar.createSubspace")}</button
                >
            {/if}
            {#if eligibleSpaceIds.length > 0}
                <div class="w-full h-px bg-zam-divider my-1"></div>
                <p
                    class="menu-heading text-xs text-zam-textMuted uppercase font-semibold tracking-wide"
                >
                    {t("roomList.addToSpace")}
                </p>
                {#each eligibleSpaceIds as sid (sid)}
                    {@const spaceLabel = [
                        ...spacePathIds(sid, (id) => spaceParents.get(id)),
                        sid,
                    ]
                        .map((id) => spaceNameById.get(id) ?? id)
                        .join(" › ")}
                    <button
                        onclick={() => handleAddToSpace(cm.roomId, sid)}
                        class="w-full text-start menu-row text-zam-textSecondary hover:bg-hover hover:text-zam-textPrimary transition-colors truncate"
                        >{@html renderPlainTextWithTwemoji(spaceLabel)}</button
                    >
                {/each}
            {/if}
            <div class="w-full h-px bg-zam-divider my-1"></div>
            {#if leaveConfirmId === cm.roomId}
                <button
                    onclick={() => handleLeave(cm.roomId)}
                    class="w-full text-start menu-row bg-zam-danger text-white font-medium transition-colors"
                    >{isSpaceMenu
                        ? isLastJoinedMember(cm.roomId)
                            ? t("spaceSidebar.clickAgainToLeaveLastMember")
                            : t("spaceSidebar.clickAgainToLeave")
                        : isLastJoinedMember(cm.roomId)
                          ? t("roomList.clickAgainToLeaveLastMember")
                          : t("roomList.clickAgainToLeave")}</button
                >
            {:else}
                <button
                    onclick={() => (leaveConfirmId = cm.roomId)}
                    class="w-full text-start menu-row text-zam-danger hover:bg-hover transition-colors"
                    >{isSpaceMenu
                        ? t("spaceSidebar.leaveSpace")
                        : t("roomList.leaveRoom")}</button
                >
            {/if}
            {#if menuPluginActions.length > 0}
                <div class="w-full h-px bg-zam-divider my-1"></div>
                {#each menuPluginActions as entry (entry.key)}
                    <button
                        onclick={() => runPluginRoomAction(entry.run)}
                        data-zam-plugin={entry.pluginId}
                        class="w-full text-start menu-row text-zam-textSecondary hover:bg-hover hover:text-zam-textPrimary transition-colors"
                        >{entry.label}</button
                    >
                {/each}
            {/if}
        {/snippet}

        {#if cm.touch}
            <BottomSheet onClose={closeModal}>
                {@render menuItems()}
            </BottomSheet>
        {:else}
            <div
                use:placeMenu={{ x: cm.x, y: cm.y }}
                use:focusTrap={{ onEscape: closeModal }}
                use:dismissOnOutsidePointer={{ onDismiss: closeModal }}
                class="fixed z-50 bg-zam-backgroundTertiary border border-zam-divider rounded-lg shadow-xl py-1 min-w-44 max-w-52 overflow-y-auto"
            >
                {@render menuItems()}
            </div>
        {/if}
    {/if}
</Portal>

<!-- CallParticipantMenu brings its own Portal + backdrop — don't wrap it. -->
{#if participantMenu}
    <CallParticipantMenu
        room={participantMenu.room}
        userId={participantMenu.userId}
        x={participantMenu.x}
        y={participantMenu.y}
        touch={participantMenu.touch}
        onClose={() => {
            participantMenu = null;
            clearModalIfOwner(participantMenuToken);
        }}
    />
{/if}

{#snippet sortSheetRow(label: string, selected: boolean, choose: () => void)}
    <button
        type="button"
        role="radio"
        aria-checked={selected}
        onclick={() => {
            choose();
            closeModal();
        }}
        class="menu-row w-full min-h-11 flex items-center gap-3 text-start text-zam-textPrimary hover:bg-hover"
    >
        <span class="flex-1 min-w-0">{label}</span>
        {#if selected}
            <Check size={20} class="flex-shrink-0 text-zam-accent" />
        {/if}
    </button>
{/snippet}

<!-- The header menu on phones. The headless QuickActions at the end of this file
     owns the dialogs, because this sheet is gone once a dialog replaces it. -->
{#snippet headerSheet()}
    <BottomSheet
        title={sortStep === "rooms"
            ? t("roomList.sortRoomsBy")
            : sortStep === "dms"
              ? t("roomList.sortDmsBy")
              : title}
        onBack={sortStep ? closeSortStep : undefined}
        onClose={closeModal}
    >
        {#if sortStep === "rooms"}
            <div role="radiogroup" aria-label={t("roomList.sortRoomsBy")}>
                {#each roomSortChoices as order (order)}
                    {@render sortSheetRow(
                        ROOM_SORT_LABELS[order](),
                        storedRoomSortOrder === order,
                        () => setRoomSortOrder(listView, sortScope, order),
                    )}
                {/each}
            </div>
        {:else if sortStep === "dms"}
            <div role="radiogroup" aria-label={t("roomList.sortDmsBy")}>
                {#each DM_SORT_ORDERS as order (order)}
                    {@render sortSheetRow(
                        DM_SORT_LABELS[order](),
                        settingsState.dmSortOrder === order,
                        () => setDmSortOrder(order),
                    )}
                {/each}
            </div>
        {:else}
            <QuickActionRows
                spaceId={roomsState.activeSpaceId ?? undefined}
                onpick={(mode) =>
                    subspaceQuickActions?.openMode(
                        mode,
                        roomsState.activeSpaceId ?? undefined,
                    )}
            />
            {#if canSortRooms}
                <MenuRow
                    icon={ArrowUpDown}
                    label={t("roomList.sortRooms")}
                    value={ROOM_SORT_LABELS[storedRoomSortOrder]()}
                    onclick={() => (sortStep = "rooms")}
                />
            {/if}
            {#if canSortDms}
                <MenuRow
                    icon={ArrowUpDown}
                    label={t("roomList.sortDms")}
                    value={DM_SORT_LABELS[settingsState.dmSortOrder]()}
                    onclick={() => (sortStep = "dms")}
                />
            {/if}
            {#if canReorderAnything}
                <MenuRow
                    icon={ListRestart}
                    label={t("roomList.reorderRooms")}
                    onclick={() => {
                        closeModal();
                        toggleReorderMode();
                    }}
                />
            {/if}
            {#if canAccessSpaceSettings}
                <MenuRow
                    icon={Settings}
                    label={t("roomList.spaceSettings")}
                    onclick={() =>
                        activeSpaceRoom &&
                        onOpenSpaceSettings?.(activeSpaceRoom)}
                />
            {/if}
        {/if}
    </BottomSheet>
{/snippet}

<QuickActions
    headless
    bind:this={subspaceQuickActions}
    oncreated={handleSubspaceChildCreated}
/>

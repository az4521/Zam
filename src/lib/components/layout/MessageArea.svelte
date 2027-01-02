<script lang="ts">
    import { floatOverChat } from "$lib/actions/floatOverChat";
    import { toastDock } from "$lib/actions/toastDock.svelte";
    import MenuAttentionDot from "$lib/components/layout/MenuAttentionDot.svelte";
    import PingBadge from "$lib/components/ui/PingBadge.svelte";
    import { pageSlide } from "$lib/utils/pageTransition";
    import { roomLabel } from "$lib/utils/roomLabel";
    import { localeInfo, t } from "$lib/i18n";
    import { tick, untrack, onMount } from "svelte";
    import { innerWidth } from "svelte/reactivity/window";
    import type { Room, MatrixEvent, TimelineWindow } from "matrix-js-sdk";
    import type { CallSummary } from "$lib/utils/callSummary";
    import { auth } from "$lib/stores/auth.svelte";
    import MessageItem from "$lib/components/messages/MessageItem.svelte";
    import MembershipLine from "$lib/components/messages/MembershipLine.svelte";
    import MessageInput from "$lib/components/messages/MessageInput.svelte";
    import MessageSelectionBar from "$lib/components/messages/MessageSelectionBar.svelte";
    import { messageSelection } from "$lib/stores/messageSelection.svelte";
    import MemberList from "$lib/components/layout/MemberList.svelte";
    import DebugEventItem from "$lib/components/debug/DebugEventItem.svelte";

    import { lazyOnce } from "$lib/utils/lazyOnce";
    import { jumpIntent } from "$lib/utils/jumpIntent";
    import {
        loadMessageSearchPanel,
        loadNotificationsPanel,
        loadPinnedMessagesPanel,
        loadRoomMediaPanel,
        loadThreadsListPanel,
        loadWidgetsPanel,
        warmView,
    } from "$lib/components/layout/viewLoaders";

    const loadDebugPanel = lazyOnce(
        () => import("$lib/components/debug/DebugPanel.svelte"),
    );
    import {
        isClassicRoomList,
        settingsState,
    } from "$lib/stores/settings.svelte";
    import {
        getTimelineMessages,
        postingRulesKey,
        getLatestTimelineEvent,
        resolveQuickReplyThreadRoot,
        onTimelineEvent,
        onCallTimelineEvent,
        onEventDecrypted,
        onDecryptedTimelineEvent,
        onLocalEchoUpdated,
        onSyncPrepared,
        isInitialSyncComplete,
        isInLiveTimeline,
        isSyncStale,
        waitForLiveEvent,
        onReactionEvent,
        onPollEvent,
        onEditEvent,
        onRedactionEvent,
        onTimelineReset,
        onRoomHealed,
        loadPreviousMessages,
        jumpBackwardViaIndex,
        loadMessagesUntilEvent,
        createContextWindow,
        createJumpWindow,
        prefetchJump,
        getContextWindowEvents,
        paginateContextWindow,
        contextWindowCanPaginate,
        getRoomDisplayName,
        getRoomTopic,
        getRoomAvatar,
        getDMPartnerId,
        sendReadReceipt,
        getTombstone,
        joinRoom,
        getRoom,
        getLiveRoom,
        isRoomReceiptsLoaded,
        getReadUpToEventId,
        getOwnReadReceipt,
        getMarkedUnread,
        onMarkedUnreadChange,
        getReceiptsByDisplayedEvent,
        onReceiptEvent,
        onReceiptsLoaded,
        getRoomCallMemberships,
        getRoomThreads,
        isVideoRoom,
        loadRoomMembersForView,
        ensureRoomMembers,
        recentSenderIds,
        isLargeRoom,
        getCallSummaries,
        getContextCallSummaries,
        getOwnUserId,
        getDirectRoomIds,
        type ReadReceiptInfo,
    } from "$lib/matrix/client";
    import SkeletonRows from "$lib/components/ui/SkeletonRows.svelte";
    import Avatar from "$lib/components/ui/Avatar.svelte";
    import { logSync } from "$lib/matrix/syncLog";
    import { setActiveRoom } from "$lib/stores/rooms.svelte";
    import {
        getMessages,
        setMessages,
        appendMessage,
        canLoadMore,
        setCanLoadMore,
        bumpReactionTick,
        messagesState,
    } from "$lib/stores/messages.svelte";
    import { bumpUnreadTick, roomsState } from "$lib/stores/rooms.svelte";
    import {
        interfaceState,
        openSidebar,
        closeSidebar,
        setThreadClose,
        clearThreadCloseIfOwner,
        openModal,
        clearModalIfOwner,
        closeModal,
        showCallView,
        clearSelectedMessage,
        type SidebarId,
    } from "$lib/stores/interface.svelte";
    import { hiddenSender } from "$lib/stores/softIgnore.svelte";
    import HiddenMessagesHeader from "$lib/components/messages/HiddenMessagesHeader.svelte";
    import {
        isEditableContent,
        lastEditableOwnMessage,
    } from "$lib/utils/editableMessage";
    import { sedEditLastMessage } from "$lib/matrix/editMessage";
    import ThreadPanel from "$lib/components/layout/ThreadPanel.svelte";
    import {
        canManageWidgets,
        listRoomWidgets,
        onRoomWidgetsChange,
    } from "$lib/matrix/widgetState";
    import { widgetsState, bumpWidgetsTick } from "$lib/stores/widgets.svelte";
    import {
        watchRoomGames,
        readLiveGames,
    } from "$lib/stores/liveGames.svelte";
    import { searchState } from "$lib/stores/search.svelte";
    import UserProfileCard from "$lib/components/ui/UserProfileCard.svelte";
    import { openProfileCard } from "$lib/stores/profileCard.svelte";
    import {
        getPinnedEventIds,
        findEventById,
        isHighlightEvent,
        preloadRoomEmoji,
        getCustomEmojiPacks,
    } from "$lib/matrix/client";
    import { ensurePackSheets, sheetImagesOf } from "$lib/matrix/packSheets";
    import { mentionGroupsFor } from "$lib/stores/mentionGroups.svelte";
    import {
        isGroupPingOfUser,
        type MentionGroup,
    } from "$lib/utils/mentionGroups";
    import {
        shouldShowHeader,
        hiddenRuns,
        countMessageRows,
        dateSeparatorLabel,
        isNearBottom,
        timelineKey,
    } from "$lib/utils/timelineDisplay";
    import { dividerRow, planRoomOpen } from "$lib/utils/roomOpenPlan";
    import { settleWithin, type Settled } from "$lib/utils/settleWithin";
    import { afterPaint } from "$lib/utils/afterPaint";
    import { holdPrefetchWhile } from "$lib/utils/prefetchGate";
    import { shouldDismissSelectionOnScroll } from "$lib/utils/scrollDismiss";
    import { targetCanScrollHoriz } from "$lib/utils/scrollHoriz";
    import { canStartLayoutSwipe } from "$lib/utils/gestureTarget";
    import { stickerDragState } from "$lib/stores/stickerDrag.svelte";
    import { daySeparator, messageTimestamp } from "$lib/utils/timeFormat";
    import { renderPlainTextWithTwemoji } from "$lib/utils/twemojiText";
    import { canSendReceipt } from "$lib/utils/receiptGate";
    import { getLastInputTs, onReturnFromIdle } from "$lib/utils/userActivity";
    import {
        historyEdge,
        hasRoomCreate,
        timelineReachesRoomCreate,
    } from "$lib/utils/historyEdge";
    import {
        BACKFILL_BUFFER_ROWS,
        BACKFILL_MIN_EVENTS,
        INITIAL_VISIBLE_RATIO,
        countRowsAbove,
        countRowsBelow,
        nextBackfillLimit,
        shouldTryIndexJump,
        updateVisibleRatio,
    } from "$lib/utils/backfillSizing";
    import { createBackfillPace } from "$lib/utils/backfillPace";
    import { isMeteredConnection } from "$lib/utils/networkMetered";
    import { isWebKitEngine } from "$lib/utils/webmPlayback";
    import {
        DEFAULT_ROW_HEIGHT,
        INITIAL_WINDOW_ROWS,
        INITIAL_WINDOW_ROWS_MOBILE,
        tailWindow,
        WINDOW_MARGIN_MIN_PX,
        WINDOW_MARGIN_SCREENS,
        nextWindow,
        rowOffsets,
        windowAround,
        type RowWindow,
    } from "$lib/utils/timelineWindow";
    import { createBackfillGate } from "$lib/utils/backfillGate";
    import { hostBridge } from "$lib/plugins/hostBridge";
    import { pluginRegistry } from "$lib/stores/plugins.svelte";
    import {
        pluginPanel,
        registeredPanelKey,
        openPluginPanel,
    } from "$lib/plugins/pluginPanel.svelte";
    import { pluginMount } from "$lib/plugins/pluginMount";
    import { rollupRoomThreadUnread } from "$lib/utils/threadUnread";
    import { isOffCanvasClosed } from "$lib/utils/drawerInert";
    import {
        blurEditableFocus,
        createDrawerFrame,
        DRAG_SLOP_PX,
        type DrawerFrame,
    } from "$lib/utils/drawerFrame";
    import { preventDefault } from "svelte/legacy";
    import { isPollStartEventType } from "$lib/utils/pollContent";
    import { isFileOfferEventType } from "$lib/utils/fileTransfer";
    import ActiveCallBanner from "$lib/components/layout/ActiveCallBanner.svelte";
    import LiveLocationBanner from "$lib/components/layout/LiveLocationBanner.svelte";
    import {
        Phone,
        Maximize2,
        Lock,
        Users,
        Hash,
        Image,
        MoreHorizontal,
        X,
        ChevronRight,
        Search,
        MessageSquareText,
        Pin,
        Bell,
        LayoutGrid,
    } from "lucide-svelte";
    import { bridgedThreadParent } from "$lib/stores/bridgedThreads.svelte";
    import { bridgedChannel } from "$lib/stores/bridgedChannels.svelte";
    import { channelIconKind } from "$lib/utils/bridgedChannels";
    import ChannelTypeIcon from "$lib/components/ui/ChannelTypeIcon.svelte";
    import { presenceFor } from "$lib/stores/presence.svelte";
    import {
        presenceDot,
        presenceDotClass,
        presenceLabel,
        presenceSubtitle,
    } from "$lib/utils/presence";
    import { navigateToRoom } from "$lib/stores/rooms.svelte";
    import RoomHeaderOverflowMenu from "$lib/components/layout/RoomHeaderOverflowMenu.svelte";
    import RoomInfoPopup from "$lib/components/layout/RoomInfoPopup.svelte";
    import {
        headerInlineCount,
        pluginHeaderButtons,
        pluginHeaderMenuRows,
        type RoomHeaderMenuKey,
    } from "$lib/utils/roomHeaderMenu";
    import { isRoomEncrypted } from "$lib/matrix/crypto";
    import { voiceCallState, joinCall } from "$lib/stores/voiceCall.svelte";
    import {
        dedupeParticipants,
        callControlMode,
        isRecentlyLeftHere,
    } from "$lib/utils/voiceCall";
    import { ownSendProblem } from "$lib/utils/ownSendCheck";
    import { contextCaughtUp } from "$lib/utils/contextCaughtUp";
    import { motionOK, scrollBehavior } from "$lib/utils/motionPreference";
    import { prioritizeMediaOf } from "$lib/matrix/mediaLane";
    import {
        JUMP_HOLD_MS,
        centreError,
        jumpHoldOver,
        regrowShift,
    } from "$lib/utils/jumpHold";
    import {
        ANNOUNCE_DEBOUNCE_MS,
        EMPTY_ANNOUNCER,
        drainAnnouncement,
        recordArrival,
        shouldAnnounceDecrypted,
    } from "$lib/utils/liveAnnouncer";

    // Shared empty list for the avatars-off path — one allocation instead of a
    // fresh [] per message. Taking this branch also means receiptTick is never
    // read, so receipts stop invalidating the timeline entirely.
    const NO_RECEIPTS: ReadReceiptInfo[] = [];

    interface Props {
        room: Room;
        isMobile?: boolean;
        onMenuOpen?: () => void;
        onOpenRoomSettings?: (room: Room) => void;
    }

    let {
        room,
        isMobile = false,
        onMenuOpen,
        onOpenRoomSettings,
    }: Props = $props();

    // Let the room's own content (timeline, avatars) claim connections first,
    // then warm its custom emoji in the background.
    const EMOJI_PRELOAD_DEFER_MS = 1200;

    let scrollEl: HTMLDivElement | undefined = $state(undefined);
    let bottomAnchorEl: HTMLDivElement | undefined = $state();
    let topSentinelEl: HTMLDivElement | undefined = $state();
    let messageInputEl: ReturnType<typeof MessageInput> | undefined = $state();
    // Measured composer height (padding included) so the floating "Jump to
    // present" / "Searching…" pills always clear the input, however tall it
    // grows with multi-line drafts, replies or the attachment drawer.
    let composerHeight = $state(0);
    // Multi-select mode for THIS room: the action bar takes the composer's
    // place, and the composer stays mounted (hidden) so its draft and focus
    // survive. Leaving the room drops the selection.
    const selectionOn = $derived(
        messageSelection.roomId !== null &&
            messageSelection.roomId === room.roomId,
    );
    $effect(() => {
        const rid = room.roomId;
        untrack(() => messageSelection.leaveIfNotIn(rid));
    });
    // True while the composer is showing a mention/emoji/slash suggestion list.
    // The "jump to present" pill is hidden under it (Discord-style: the list
    // takes that space — you're not jumping back mid-mention).
    let composerAutocompleteOpen = $state(false);
    let isAtBottom = $state(true);
    let loadingOlder = $state(false);
    // Shared by backfillFromTop and recoverScrollback. Not a plain boolean: a
    // request that arrives while it's held must be remembered and re-run, or a
    // room opened during another room's pagination renders empty forever (the
    // sentinel observer won't re-fire without an intersection transition).
    const backfillGate = createBackfillGate();
    let replyToEvent = $state<MatrixEvent | null>(null);
    // Plugin composer.startReply → set this room's reply target. Single slot;
    // the mounted room area owns it, resolving the event id in its own room
    // only. Cleanup nulls the slot only if it is still ours, so a room switch
    // that re-registers is not clobbered by the previous instance's teardown.
    $effect(() => {
        const activeRoom = room;
        const handler = (ctx: { roomId: string; eventId: string }) => {
            if (ctx.roomId !== activeRoom.roomId) return;
            const ev = findEventById(activeRoom, ctx.eventId);
            if (ev) replyToEvent = ev;
        };
        hostBridge.startReply = handler;
        return () => {
            if (hostBridge.startReply === handler) hostBridge.startReply = null;
        };
    });
    // The message being edited in the composer (edit mode). Set by a message's
    // Edit action, ArrowUp in the composer, or a plugin's composer.startEdit.
    // Cleared on room switch, and by the composer when the edit ends.
    let editEvent = $state<MatrixEvent | null>(null);
    // Plugin composer.startEdit → edit your own text message in the composer.
    // Single slot; the mounted room area owns it and only acts on its own room.
    // Guards own + editable text (parity with requestEditLastMessage).
    $effect(() => {
        const activeRoom = room;
        const handler = (ctx: { roomId: string; eventId: string }) => {
            if (ctx.roomId !== activeRoom.roomId) return;
            const ev = findEventById(activeRoom, ctx.eventId);
            if (
                !ev ||
                ev.getSender() !== auth.userId ||
                ev.getType() !== "m.room.message" ||
                !isEditableContent(ev.getContent())
            )
                return;
            editEvent = ev;
        };
        hostBridge.startEdit = handler;
        return () => {
            if (hostBridge.startEdit === handler) hostBridge.startEdit = null;
        };
    });
    let threadRootId = $state<string | null>(null);
    // The rendered thread panel (only one branch below renders at a time).
    let threadPanelEl: ReturnType<typeof ThreadPanel> | undefined = $state();
    // Desktop: thread replaces the timeline instead of docking as a side
    // panel. Sticky for the session so an expanded reader stays expanded
    // across threads; reset on room switch. Mobile always renders fullscreen.
    let threadFullscreen = $state(false);

    // A reply the open thread should scroll to (see scrollToMessage).
    let threadJumpEventId = $state<string | null>(null);
    function openThread(rootEventId: string) {
        threadRootId = rootEventId;
        clearSelectedMessage();
        closeSidebar();
    }
    function closeThread() {
        threadRootId = null;
        threadJumpEventId = null;
    }
    // Expose the open thread to AppShell's mobile back handling, so
    // back closes the thread instead of falling through to the drawer or
    // exiting the app.
    $effect(() => {
        if (!threadRootId) return;
        setThreadClose(closeThread);
        return () => clearThreadCloseIfOwner(closeThread);
    });
    // Messages of blocked and ignored users the user chose to show, by event id.
    let revealedHiddenIds = $state<Record<string, boolean>>({});

    // Close any open thread and re-collapse hidden messages when switching rooms.
    $effect(() => {
        void room.roomId;
        threadRootId = null;
        threadJumpEventId = null;
        threadFullscreen = false;
        revealedHiddenIds = {};
    });

    // Bridged/quiet senders whose m.room.member event wasn't lazy-loaded render
    // as their raw MXID (no display name, no avatar) until the member arrives.
    // On room open, a small room loads its full roster; a large room loads only
    // its role holders and recent senders (loadRoomMembersForView). Then bump
    // roomsTick so already-rendered rows re-derive their name/avatar — the
    // getMember reads don't re-run on their own when the member mutates in
    // place. Idempotent (both loaders cache per Room); the bump is untracked so
    // it can't re-enter this effect.
    $effect(() => {
        const r = room;
        void r.roomId;
        untrack(() =>
            loadRoomMembersForView(r)
                .then(() => untrack(() => roomsState.roomsTick++))
                .catch(() => {}),
        );
    });

    // Large rooms only: senders that show up as the timeline grows get their
    // member fetched as they appear. Keyed on the timeline tick; the per-Room
    // dedupe in ensureRoomMembers makes repeat calls cheap.
    $effect(() => {
        const r = room;
        void r.roomId;
        void messagesState.timelineTick;
        untrack(() => {
            if (!isLargeRoom(r)) return;
            const senders = recentSenderIds(r);
            if (!senders.some((id) => !r.getMember(id))) return;
            ensureRoomMembers(r, senders)
                .then(() => untrack(() => roomsState.roomsTick++))
                .catch(() => {});
        });
    });

    // Warm this room's custom emoji in the background on open so the picker and
    // inline :shortcode: images render instantly instead of trickling in over
    // uncached (and, for remote packs, federated ~1s-each) media fetches.
    // Deferred so the room's own content loads first; fire-and-forget and
    // session-deduped inside preloadRoomEmoji. Space id/list read untracked so
    // only a room change re-arms it.
    $effect(() => {
        const r = room;
        void r.roomId;
        const spaceId = untrack(() => roomsState.activeSpaceId);
        const spaces = untrack(() => roomsState.spaces);
        const timer = setTimeout(() => {
            preloadRoomEmoji(r, spaceId, spaces);
            // Build the room's emoji sprite sheets so inline emoticons in
            // messages can draw from them. Packs are read untracked.
            untrack(() => {
                try {
                    const packs = getCustomEmojiPacks(spaceId, spaces, r);
                    ensurePackSheets(
                        "emoji",
                        packs.map((p) => sheetImagesOf(p.emojis)),
                    );
                } catch {
                    /* best-effort warm-up, same as preloadRoomEmoji */
                }
            });
        }, EMOJI_PRELOAD_DEFER_MS);
        return () => clearTimeout(timer);
    });
    let isDragOver = $state(false);
    let intervalId: NodeJS.Timeout | undefined = $state();
    let scrollStopTimeout: NodeJS.Timeout | undefined = $state();
    let stopScrollListeners: (() => void) | null = null;
    // A jump to a message has positioned the room since it was opened, so the
    // room-open positioning (unread divider or bottom), which may still be
    // waiting for its rows or a context window, must leave the view alone.
    let jumpLanded = false;
    let regrowObserver: ResizeObserver | null = null;

    /** After a jump's hold, keeps its target centred while it grows: on a slow
     *  connection the image arrives long after, and grows the row downwards. */
    function followRegrowth(target: HTMLElement) {
        if (!canWindow) return;
        let height = target.getBoundingClientRect().height;
        regrowObserver = new ResizeObserver(() => {
            if (!scrollEl || !target.isConnected) return;
            const view = scrollEl.getBoundingClientRect();
            const r = target.getBoundingClientRect();
            const shift = regrowShift({
                top: r.top,
                previousHeight: height,
                height: r.height,
                viewCentre: (view.top + view.bottom) / 2,
            });
            height = r.height;
            if (shift) scrollEl.scrollTop += shift;
        });
        regrowObserver.observe(target);
    }

    // Stop any in-flight "keep scrolling into view" loop (started by
    // scrollToMessage). Safe to call repeatedly.
    function stopScrollIntoView() {
        regrowObserver?.disconnect();
        regrowObserver = null;
        if (scrollTargetId !== null) {
            if (canWindow && !windowKeys) setRowWindow(rowWindow);
            scrollTargetId = null;
        }
        stopScrollListeners?.();
        stopScrollListeners = null;
        if (intervalId !== undefined) {
            clearInterval(intervalId);
            intervalId = undefined;
        }
        if (scrollStopTimeout !== undefined) {
            clearTimeout(scrollStopTimeout);
            scrollStopTimeout = undefined;
        }
        scheduleWindowUpdate();
    }
    let dragCounter = 0; // track enter/leave pairs to avoid flicker on child elements

    function onDragEnter(e: DragEvent) {
        if (!e.dataTransfer?.types.includes("Files")) return;
        dragCounter++;
        isDragOver = true;
    }

    function onDragLeave() {
        dragCounter--;
        if (dragCounter <= 0) {
            dragCounter = 0;
            isDragOver = false;
        }
    }

    function onDragOver(e: DragEvent) {
        if (!e.dataTransfer?.types.includes("Files")) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "copy";
    }

    function onDrop(e: DragEvent) {
        e.preventDefault();
        dragCounter = 0;
        isDragOver = false;
        const files = e.dataTransfer?.files;
        if (!files || files.length === 0) return;
        // A thread that covers the timeline (mobile, desktop fullscreen) owns
        // every drop; a docked thread panel owns drops that land on it.
        const onThread =
            threadPanelEl &&
            (isMobile ||
                threadFullscreen ||
                (e.target instanceof Element &&
                    !!e.target.closest("[data-thread-panel]")));
        if (onThread) threadPanelEl?.addFiles([...files]);
        else messageInputEl?.addFiles([...files]);
    }

    function requestEditLastMessage() {
        const last = lastEditableOwnMessage(messages, auth.userId);
        if (!last) return;
        editEvent = last;
    }
    // Right-side panels live in the shared interfaceState.sidebar slot, so only
    // one is ever open and the central Escape/back handler can dismiss them.
    const showMemberList = $derived(interfaceState.sidebar === "members");
    const showPinnedPanel = $derived(interfaceState.sidebar === "pinned");
    const showNotificationsPanel = $derived(
        interfaceState.sidebar === "notifications",
    );
    const showSearchPanel = $derived(interfaceState.sidebar === "search");
    const showThreadsPanel = $derived(interfaceState.sidebar === "threads");
    const showMediaPanel = $derived(interfaceState.sidebar === "media");
    const showWidgetsPanel = $derived(interfaceState.sidebar === "widgets");
    const showRightPanel = $derived(
        showPinnedPanel ||
            showNotificationsPanel ||
            showSearchPanel ||
            showThreadsPanel ||
            showMediaPanel ||
            showWidgetsPanel,
    );

    // Whether the room has any widgets, or the user may add one: decides
    // whether the Widgets header button (desktop) and overflow row (mobile)
    // show. Re-derived on widget-state changes and power-level changes.
    const hasWidgets = $derived.by(() => {
        void widgetsState.tick;
        void roomsState.roomsTick;
        return (
            listRoomWidgets(room.roomId).length > 0 ||
            canManageWidgets(room.roomId)
        );
    });
    // Live games in this room (their count shows on the Widgets button).
    $effect(() => watchRoomGames(room.roomId));
    const liveGameCount = $derived.by(() => {
        void widgetsState.tick;
        return readLiveGames(room.roomId, listRoomWidgets(room.roomId)).length;
    });
    const widgetsButtonLabel = $derived(
        liveGameCount > 0
            ? `${t("messageArea.widgets")}, ${t("widgets.liveGamesCount", { count: liveGameCount })}`
            : t("messageArea.widgets"),
    );
    $effect(() => {
        const rid = room.roomId;
        return onRoomWidgetsChange(rid, bumpWidgetsTick);
    });

    // Room-level thread unread rollup for the threads-toggle badge. Keyed off
    // unreadTick so it refreshes on sync/receipts (live Room mutates in place).
    const threadRollup = $derived.by(() => {
        void roomsState.unreadTick;
        return rollupRoomThreadUnread(
            getRoomThreads(room).map((t) => ({
                total: t.unreadTotal,
                highlight: t.unreadHighlight,
            })),
        );
    });

    function toggleSidebar(id: SidebarId) {
        if (interfaceState.sidebar === id) closeSidebar();
        else openSidebar(id, () => {});
    }
    const pinnedCount = $derived.by(() => {
        void roomsState.roomsTick;
        return getPinnedEventIds(room).length;
    });

    // Plugin room-header buttons (zam.room.addHeaderButton). tick-gated so a
    // mid-session enable/disable re-derives.
    const pluginHeaderBtns = $derived(
        (void pluginRegistry.tick,
        pluginHeaderButtons(pluginRegistry.headerButtons)),
    );
    // Which plugin panel (if any) is open, for the active accent.
    const activePluginPanelKey = $derived(
        interfaceState.sidebar === "plugin"
            ? (pluginPanel.current?.key ?? null)
            : null,
    );
    const pluginOverflowRows = $derived(
        pluginHeaderMenuRows(
            pluginHeaderBtns.map((b) => ({ key: b.key, label: b.label })),
            activePluginPanelKey,
        ),
    );

    /** Open (or toggle off) a plugin's header panel in the single sidebar slot,
     *  binding the plugin's render to the current room. */
    function openPluginHeaderPanel(btn: {
        key: string;
        label: string;
        render(el: HTMLElement, ctx: { roomId: string }): void | (() => void);
    }) {
        if (
            interfaceState.sidebar === "plugin" &&
            pluginPanel.current?.key === btn.key
        ) {
            closeSidebar();
            return;
        }
        const roomId = room.roomId;
        openPluginPanel({
            key: btn.key,
            title: btn.label,
            roomId,
            render: (el) => btn.render(el, { roomId }),
        });
    }

    /** Mobile overflow → open a plugin panel by key. */
    function choosePluginOverflow(key: string) {
        const btn = pluginHeaderBtns.find((b) => b.key === key);
        if (btn) openPluginHeaderPanel(btn);
    }

    /** Id-guarded release of a stranded plugin-panel slot (mirrors
     *  releaseOverflowSlot). */
    function releasePluginPanelSlot() {
        if (interfaceState.sidebar === "plugin") closeSidebar();
    }

    // On mobile, threads / pinned / notifications / members move off the
    // header into a "⋯" sheet so the room name and topic get width at 412px;
    // on desktop only the buttons that do not fit move, into a "⋯" dropdown.
    // It uses the shared modal slot, so Escape and Android's back button
    // dismiss it through AppShell.dismissTopmost like every other popup.
    const overflowOpen = $derived(
        interfaceState.modal === "room-header-overflow",
    );

    // Desktop: the panel buttons stay in the header while they fit and fold
    // into the "⋯" menu, rightmost first, when a wide side panel squeezes the
    // chat column. Each button is 32px plus the header's 12px gap.
    const HEADER_SLOT = 44;
    // Header padding plus the room icon and enough of the name to read it.
    const HEADER_LEADING = 32 + 220;
    let headerWidth = $state(0);
    let moreButtonEl = $state<HTMLButtonElement | null>(null);
    const headerKeys = $derived([
        "threads",
        "pinned",
        "notifications",
        "media",
        "members",
        ...(hasWidgets ? ["widgets"] : []),
        ...pluginHeaderBtns.map((b) => b.key),
    ]);
    const headerInline = $derived.by(() => {
        if (isMobile || headerWidth <= 0)
            return isMobile ? 0 : headerKeys.length;
        const fixedButtons =
            (startCallMode === "join" ? 1 : 0) +
            (callCount > 0 || isVideoRoomView ? 1 : 0) +
            (searchState.unsupported ? 0 : 1);
        const available =
            headerWidth -
            HEADER_LEADING -
            (roomEncrypted ? 28 : 0) -
            fixedButtons * HEADER_SLOT;
        return headerInlineCount(available, headerKeys.length, HEADER_SLOT);
    });
    const headerInlineKeys = $derived(
        new Set(headerKeys.slice(0, headerInline)),
    );
    const headerHiddenKeys = $derived(new Set(headerKeys.slice(headerInline)));
    const showHeaderMore = $derived(headerHiddenKeys.size > 0);
    // Live games behind the "⋯" button: its dot and label show them when the
    // Widgets button is not in the header (phones always, and desktop when
    // the header folds it away).
    const moreLiveGames = $derived(
        headerInlineKeys.has("widgets") ? 0 : liveGameCount,
    );
    const moreButtonLabel = $derived(
        moreLiveGames > 0
            ? `${t("messageArea.moreRoomOptions")}, ${t("widgets.liveGamesCount", { count: moreLiveGames })}`
            : t("messageArea.moreRoomOptions"),
    );

    // Each header button colours itself accent while its own panel is open.
    // The "⋯" trigger stands in for the folded ones, so it has to carry that
    // signal too: otherwise opening the member list from it leaves the header
    // with no indication that any panel is open.
    const overflowActive = $derived(
        overflowOpen ||
            (interfaceState.sidebar !== null &&
                headerHiddenKeys.has(interfaceState.sidebar)) ||
            (activePluginPanelKey !== null &&
                headerHiddenKeys.has(activePluginPanelKey)),
    );

    function toggleOverflowMenu() {
        if (interfaceState.modal === "room-header-overflow") closeModal();
        else openModal("room-header-overflow", () => {});
    }

    function chooseOverflowItem(key: RoomHeaderMenuKey) {
        toggleSidebar(key);
    }

    // The menu only renders while `showHeaderMore && overflowOpen`, but the
    // slot it registers in is global. Widening the chat column until every
    // button fits, crossing the 767px breakpoint (devtools,
    // an Electron window, a tablet rotating) or unmounting this component
    // (call view, inbox, no active room) makes the sheet disappear WITHOUT
    // touching interfaceState.modal, stranding the slot on an invisible modal:
    // AppShell.dismissTopmost() then swallows the next Escape/back that should
    // have closed a sidebar, type-to-focus stays disabled, and mobile keeps a
    // matrixBackGuard history entry pushed. Release it on both paths.
    //
    // Id-guarded rather than an unconditional closeModal() so it is idempotent
    // and can never dismiss a modal some other component now owns.
    function releaseOverflowSlot() {
        if (interfaceState.modal === "room-header-overflow") closeModal();
        if (interfaceState.modal === "room-topic") closeModal();
    }

    // Tapping the room name or topic in the header opens the room info popup
    // (a bottom sheet on mobile, a centred card on desktop); a DM's name and
    // avatar open its partner's profile card instead. Same shared modal
    // slot (and same stranding guard, via releaseOverflowSlot) as the overflow
    // menu.
    const topicOpen = $derived(interfaceState.modal === "room-topic");
    // A room's address being sent on, through the forward dialog.
    let shareText = $state<string | null>(null);
    // Plain let: read only from teardown.
    let shareSlot = 0;
    function shareRoomAddress(text: string) {
        shareSlot = openModal("forward-message", () => (shareText = null));
        shareText = text;
    }
    function openRoomInfo() {
        openModal("room-topic", () => {});
    }
    // The card drops down from the avatar whichever of the two was clicked, so
    // it never covers the status line under the name.
    let dmAvatarEl = $state<HTMLElement | null>(null);
    function onHeaderNameClick() {
        if (dmPartner && dmAvatarEl)
            openProfileCard(dmPartner, dmAvatarEl, "below");
        else openRoomInfo();
    }

    // Tracks `isMobile` and nothing else — the interfaceState read AND write
    // both live inside untrack(), so this effect can never take its own store
    // write as a dependency and re-trigger itself (effect_update_depth_exceeded).
    $effect(() => {
        if (showHeaderMore) return;
        untrack(releaseOverflowSlot);
    });

    // Unmount half, mirroring Lightbox's teardown.
    onMount(() => releaseOverflowSlot);
    onMount(() => () => clearModalIfOwner(shareSlot));

    // Close a plugin panel when the room changes (MessageArea is one persistent
    // instance — the panel was imperatively bound to the old roomId). Tracked
    // dep = room.roomId; store read+write in untrack (no self-retrigger).
    $effect(() => {
        const rid = room.roomId;
        untrack(() => {
            if (
                interfaceState.sidebar === "plugin" &&
                pluginPanel.current &&
                pluginPanel.current.roomId !== rid
            ) {
                closeSidebar();
            }
        });
    });

    // Close a plugin panel when its owning header button disappears (plugin
    // disabled/disposed → registry entry removed). Tracked dep =
    // pluginRegistry.tick.
    $effect(() => {
        void pluginRegistry.tick;
        untrack(() => {
            const cur = pluginPanel.current;
            if (
                interfaceState.sidebar === "plugin" &&
                cur &&
                !pluginHeaderBtns.some((b) => b.key === cur.key) &&
                !pluginRegistry.panels.some(
                    (e) =>
                        registeredPanelKey(e.pluginId, e.value.id) === cur.key,
                )
            ) {
                closeSidebar();
            }
        });
    });

    onMount(() => releasePluginPanelSlot);

    let jumpingToEventId = $state<string | null>(null);

    // A notification tap on a cold start / PWA resume can land here before the
    // first sync has delivered the notified event. Wait (bounded) for it rather
    // than falling straight into a detached context view: that view ignores
    // live events, so the room looked frozen with none of the newer messages.
    function waitForInitialSync(timeoutMs: number): Promise<void> {
        if (isInitialSyncComplete()) return Promise.resolve();
        return new Promise((resolve) => {
            const done = () => {
                clearTimeout(timer);
                unsub();
                resolve();
            };
            const timer = setTimeout(done, timeoutMs);
            const unsub = onSyncPrepared(done);
        });
    }

    let jumpSeq = 0;
    let loadingJump: string | null = null;

    /** Jumps to `eventId` in this room. A second press for the same message while
     *  the first is still loading changes nothing; a newer press (any message)
     *  makes the older jump stop where it is. */
    async function scrollToMessage(eventId: string) {
        const rid = room.roomId;
        const key = `${rid} ${eventId}`;
        if (loadingJump === key) return;
        loadingJump = key;
        const seq = ++jumpSeq;
        // An older jump still loading leaves its spinner for this one to clear.
        jumpingToEventId = null;
        const stale = () => seq !== jumpSeq || room.roomId !== rid;
        try {
            await holdPrefetchWhile(runJump(eventId, stale, seq));
        } finally {
            if (seq === jumpSeq) loadingJump = null;
        }
    }

    /** Its picture goes ahead of the downloads already queued, which a media
     *  panel can have dozens of. Nothing to do until the message is loaded. */
    function prioritizeTarget(eventId: string) {
        const event = messages.find((e) => e.getId() === eventId);
        if (event) prioritizeMediaOf(event.getContent());
    }

    async function runJump(eventId: string, stale: () => boolean, seq: number) {
        // A message not shown yet starts its context window now, alongside the
        // thread lookup and the waits below, so the jump does not wait for it.
        if (!messages.some((e) => e.getId() === eventId))
            prefetchJump(room.roomId, eventId);
        // A thread reply is not in the room's timeline: open its thread and
        // jump there instead (notification taps, inbox and search results).
        // Resolved first, from the event itself, so the waits below (which
        // watch the main timeline) never hold up a thread jump.
        {
            const rid = room.roomId;
            const threadRoot = await resolveQuickReplyThreadRoot(rid, eventId);
            if (stale()) return;
            if (threadRoot && threadRoot !== eventId) {
                openThread(threadRoot);
                threadJumpEventId = eventId;
                return;
            }
        }
        // The room may still be waiting for its first paint or its read
        // position. Show what is loaded, so that a loaded target is found.
        const opening = heldRoomId !== null;
        heldRoomId = null;
        const query = () => revealRow(eventId);
        let el: Element | null = await query();
        if (stale()) return;
        if (!el) {
            await waitForInitialSync(10_000);
            if (stale()) return;
            // Woken from the background (a notification tap on Android), the
            // live timeline is behind and the message is usually still on its
            // way. Let sync deliver it so the jump lands in the live view
            // instead of a detached context window.
            if (!isInLiveTimeline(room, eventId) && isSyncStale()) {
                const result = await waitForLiveEvent(room, eventId, 45_000);
                logSync(`jump waited for sync: ${result}`);
                if (stale()) return;
                // Sync never caught up: stay on the live view, which fills in
                // as soon as it does.
                if (result === "timeout") return;
            }
            // In the live timeline but not rendered yet: this effect runs in
            // the same flush as the room-open effect that re-reads the list,
            // so wait for that render instead of building a context window.
            if (isInLiveTimeline(room, eventId)) {
                await tick();
                if (stale()) return;
                el = await query();
                if (stale()) return;
            }
        }
        if (!el) {
            jumpingToEventId = eventId;
            // MessageArea is one persistent instance (not keyed by room), so
            // `room` can change during this await. stale() drops the fetched
            // window if we've since switched or started another jump, otherwise
            // room A's context window is written into room B, which renders A's
            // messages under B's header and freezes B's live updates until
            // "Return to live" (F1). Mirrors recoverScrollback's rid capture.
            try {
                const win = await createJumpWindow(room, eventId);
                if (win && !stale()) {
                    contextWindow = win;
                    resetContextBackfill();
                    contextMessages = getContextWindowEvents(win);
                    contextAtReadPosition = false;
                    // Before its row mounts and asks for the picture.
                    prioritizeTarget(eventId);
                    await tick();
                }
            } finally {
                if (seq === jumpSeq) jumpingToEventId = null;
            }
            if (stale()) return;
            el = await revealRow(eventId);
            if (stale()) return;
            if (!el) return;
        }
        prioritizeTarget(eventId);
        let target = el as HTMLElement;
        // Cancel any previous scroll loop so we never leak an interval that
        // would keep yanking the scroll position and block the user.
        stopScrollIntoView();
        jumpLanded = true;
        openedPastUnread = false;
        // The scroll part owns the view now: a new press may start its own jump
        // during the hold below.
        loadingJump = null;
        // Smooth-scroll only to a message that is nearly on screen. Further
        // away, the animation ran through spacer where no rows are mounted
        // (window updates wait for the jump), so it showed blank space for
        // most of the way. Land there at once with its neighbours mounted.
        const far = opening || isFarFromView(target);
        if (far) {
            const i = messages.findIndex((e) => e.getId() === eventId);
            if (i >= 0) {
                // Leaving the bottom: a window stuck to the end would
                // stretch from the target all the way down.
                isAtBottom = false;
                setRowWindow(windowAround(i, messages.length));
                await tick();
                if (stale()) return;
                const again = rowElement(eventId);
                if (again) target = again;
                // Another jump can have started its own loop during the tick.
                // Overwriting intervalId would orphan that loop, and nothing
                // could stop it pulling the view back from then on.
                stopScrollIntoView();
            }
        }
        scrollTargetId = eventId;
        target.scrollIntoView({
            behavior: far ? "instant" : scrollBehavior(),
            block: "center",
        });
        // A room that fits the screen does not scroll, so no scroll event says
        // that it is at its bottom, or reads it.
        if (opening) {
            isAtBottom = measureAtBottom();
            if (isAtBottom && atLiveEdge()) markAsReadIfDisplayable();
        }
        // Keep it centred while things around it settle (images, previews,
        // rows mounting), but only re-aim when it actually moved in the list:
        // re-issuing a smooth scroll every 50ms restarted the animation each
        // time, so the jump crawled and stuttered. Cancel immediately if the
        // user scrolls, drags the scrollbar, or navigates via keyboard.
        // The target's middle, so that its own growth counts as movement too.
        const listMiddle = (el: HTMLElement) =>
            listTop(el) + el.getBoundingClientRect().height / 2;
        let lastMiddle = listMiddle(target);
        if (scrollEl) {
            const abortPin = () => {
                stopScrollIntoView();
                settleAtPosition();
            };
            const inputs = ["wheel", "touchstart", "keydown", "pointerdown"];
            const elRef = scrollEl;
            for (const type of inputs)
                elRef.addEventListener(type, abortPin, { passive: true });
            stopScrollListeners = () => {
                for (const type of inputs)
                    elRef.removeEventListener(type, abortPin);
            };
        }
        let lastScrollTop = scrollEl?.scrollTop ?? 0;
        let stillTicks = 0;
        let arrived = false;
        // The hold runs at least JUMP_HOLD_MS, and while the target keeps moving
        // up to JUMP_HOLD_MAX_MS (see jumpHoldOver).
        const heldWindow = contextWindow;
        const startedAt = performance.now();
        let lastMovedAt = startedAt;
        const end = () => {
            target.classList.remove("message-highlight");
            stopScrollIntoView();
            settleAtPosition();
            followRegrowth(target);
        };
        intervalId = setInterval(() => {
            if (!scrollEl) return;
            // The view was swapped (a jump to the present, or another jump), so
            // this hold no longer owns it.
            if (contextWindow !== heldWindow) {
                end();
                return;
            }
            // A window update unmounted the row: find it again.
            if (!target.isConnected) {
                const again = rowElement(eventId);
                if (again) {
                    target = again;
                    lastMiddle = NaN;
                    target.classList.add("message-highlight");
                }
            }
            if (target.isConnected) {
                const top = listTop(target);
                const at = scrollEl.scrollTop;
                stillTicks =
                    Math.abs(at - lastScrollTop) < 1 ? stillTicks + 1 : 0;
                lastScrollTop = at;
                const off = centreError({
                    targetTop: top,
                    targetHeight: target.getBoundingClientRect().height,
                    scrollTop: at,
                    clientHeight: scrollEl.clientHeight,
                    scrollHeight: scrollEl.scrollHeight,
                });
                if (off <= 2) arrived = true;
                const middle = listMiddle(target);
                // True when lastMiddle is NaN.
                const moved = !(Math.abs(middle - lastMiddle) < 1);
                // A smooth scroll cut short by another scroll write stops short
                // of the target and nothing else resumes it.
                const cutShort = !arrived && stillTicks >= 2 && off > 2;
                if (moved || cutShort) {
                    lastMiddle = middle;
                    if (moved) lastMovedAt = performance.now();
                    target.scrollIntoView({
                        behavior: "instant",
                        block: "center",
                    });
                }
            }
            if (jumpHoldOver(performance.now(), startedAt, lastMovedAt)) end();
        }, 50);
        target.classList.remove("message-highlight");
        void target.offsetWidth;
        target.classList.add("message-highlight");
        // stopScrollIntoView clears this timer, so end() also removes the class.
        scrollStopTimeout = setTimeout(() => {
            target.classList.remove("message-highlight");
        }, JUMP_HOLD_MS);
    }

    // A jump or the unread divider's hold has let go of the view. No scroll
    // event need follow, so do here what onScroll would: page a window that
    // ends on screen towards the present, and read the room if its newest
    // message is showing. Otherwise it stayed unread until the user scrolled.
    function settleAtPosition() {
        isAtBottom = measureAtBottom();
        captureScrollAnchor();
        if (isAtBottom && atLiveEdge()) markAsReadIfDisplayable();
        catchUpContextView();
    }

    /** Where `el` sits in the scrolled content, independent of scrolling. */
    function listTop(el: HTMLElement): number {
        if (!scrollEl) return 0;
        return (
            el.getBoundingClientRect().top -
            scrollEl.getBoundingClientRect().top +
            scrollEl.scrollTop
        );
    }

    /** More than a screen and a half between `el` and the viewport centre. */
    function isFarFromView(el: HTMLElement): boolean {
        if (!scrollEl) return false;
        const view = scrollEl.getBoundingClientRect();
        const r = el.getBoundingClientRect();
        const gap = Math.abs(
            (r.top + r.bottom) / 2 - (view.top + view.bottom) / 2,
        );
        return gap > view.height * 1.5;
    }

    // Ensure the scroll loop never outlives the component (e.g. room switch).
    $effect(() => stopScrollIntoView);

    // Consume a queued "jump to this message" request (a notification tap or a
    // cross-room permalink — see navigateToRoom). It fires once pendingJump names
    // THIS room, whether we just switched into it (the room prop catches up and
    // re-runs this) or the request arrived while we were already here. The
    // roomId guard is what keeps a jump meant for another room from firing in
    // this one: a mismatch just waits, it does not consume. Clear the request
    // before scrolling — inside untrack, so neither the read nor scrollToMessage's
    // own state writes re-trigger this effect (the effect_update_depth landmine).
    // scrollToMessage fetches a context window when the event isn't in the loaded
    // timeline, so an older message still lands, and its interval-based scroll
    // wins over the room-open scroll-to-bottom above.
    $effect(() => {
        const jump = roomsState.pendingJump;
        if (!jump || jump.roomId !== room.roomId) return;
        untrack(() => {
            roomsState.pendingJump = null;
            void scrollToMessage(jump.eventId);
        });
    });

    let joiningUpgrade = $state(false);

    const tombstone = $derived(getTombstone(room));
    const replacementAlreadyJoined = $derived(
        tombstone
            ? getRoom(tombstone.replacementRoomId)?.getMyMembership() === "join"
            : false,
    );

    async function joinUpgrade() {
        if (!tombstone) return;
        if (replacementAlreadyJoined) {
            setActiveRoom(tombstone.replacementRoomId);
            return;
        }
        joiningUpgrade = true;
        try {
            await joinRoom(
                tombstone.replacementRoomId,
                tombstone.senderServer ? [tombstone.senderServer] : undefined,
            );
            setActiveRoom(tombstone.replacementRoomId);
        } catch (e) {
            console.error("Failed to join replacement room", e);
        } finally {
            joiningUpgrade = false;
        }
    }

    // 44px touch areas on phones, touching each other inside the 48px header.
    const headerButton = $derived(
        isMobile
            ? "w-11 h-11 grid place-items-center rounded"
            : "p-1.5 rounded",
    );

    // Animated right drawers (mobile member list and pinned panel)
    // Both slide in from the right. While a finger moves one, the DOM is driven
    // by a drawerFrame (see utils/drawerFrame.ts); $state is written only when
    // the drag is recognised and when it settles.
    const DRAWER_EASE = "cubic-bezier(0.4, 0, 0.2, 1)";
    const DRAWER_SETTLE_MS = 300;
    // The side drawers always slide in from the right: the panel arrangement
    // is pinned left-to-right in every language (see the root below).
    const DIR = 1;
    const uiDir = localeInfo().dir;

    // Animated right drawer (mobile member list)
    const MEMBER_WIDTH = 280;
    let memberTranslate = $state(MEMBER_WIDTH);
    let isMemberDragging = $state(false);
    let memberDrawerMotion: "dragging" | "settling" | null = $state(null);
    // Inert while closed (A11Y-02). Opening clears it at once; closing sets it
    // only after the slide, so a tap during the settle cannot fall through.
    let memberInert = $state(true);
    let memberDragPending = false;
    let memberDragStartX = 0;
    let memberDragStartY = 0;
    let memberDragBase = 0;
    let memberDragSlopDx = 0;
    // Whether the member drag began with the list open (decides the release).
    let memberDragStartedOpen = false;
    let memberEl: HTMLElement | undefined = $state();
    let memberBackdropEl: HTMLElement | undefined = $state();
    let memberShadowEl: HTMLElement | undefined = $state();
    let memberFrame: DrawerFrame | null = null;

    // Element the touch began on — used to detect swipes that should scroll a
    // wide code block / table natively rather than dragging a drawer open.
    let dragTarget: Element | null = null;

    $effect(() => {
        const drawer = memberEl;
        const backdrop = memberBackdropEl;
        const shadow = memberShadowEl;
        if (!drawer || !backdrop || !shadow) return;
        const frame = untrack(() =>
            createDrawerFrame({
                drawer,
                backdrop,
                shadow,
                width: () => MEMBER_WIDTH,
                initial: untrack(() => memberTranslate),
            }),
        );
        memberFrame = frame;
        return () => {
            frame.destroy();
            if (memberFrame === frame) memberFrame = null;
        };
    });

    /** Animate the member list to `target` (0 open, MEMBER_WIDTH closed). */
    function settleMember(target: number) {
        if (target === 0) memberInert = false;
        memberTranslate = target;
        memberDrawerMotion = "settling";
        if (!memberFrame) {
            memberDrawerMotion = null;
            memberInert = isOffCanvasClosed(target, MEMBER_WIDTH);
            return;
        }
        memberFrame.settle(target, {
            durationMs: motionOK() ? DRAWER_SETTLE_MS : 0,
            easing: DRAWER_EASE,
            onDone: () => {
                memberDrawerMotion = null;
                memberInert = isOffCanvasClosed(target, MEMBER_WIDTH);
            },
        });
    }

    $effect(() => {
        const open = showMemberList;
        untrack(() => {
            if (!isMemberDragging) settleMember(open ? 0 : MEMBER_WIDTH);
        });
    });

    const memberBackdropRest = $derived(memberTranslate === 0 ? 0.5 : 0);

    function memberDragMove(e: TouchEvent) {
        if (!memberDragPending && !isMemberDragging) return;
        // A sticker drag starts mid-touch (after the hold in the picker): give
        // the touch up, and snap a drawer that already moved back.
        if (stickerDragState.active) {
            memberDragPending = false;
            cleanupMemberListeners();
            if (isMemberDragging) {
                isMemberDragging = false;
                settleMember(memberDragStartedOpen ? 0 : MEMBER_WIDTH);
            }
            return;
        }
        const touch = e.touches[0];
        const rawDx = touch.clientX - memberDragStartX;
        const dx = rawDx * DIR;
        const dy = touch.clientY - memberDragStartY;

        if (memberDragPending) {
            if (Math.abs(dx) < DRAG_SLOP_PX && Math.abs(dy) < DRAG_SLOP_PX)
                return;
            if (Math.abs(dy) > Math.abs(dx)) {
                memberDragPending = false;
                cleanupMemberListeners();
                return;
            }
            // Horizontal gesture inside a scrollable code block / table — let it
            // scroll natively instead of opening the member drawer.
            if (targetCanScrollHoriz(dragTarget, rawDx)) {
                memberDragPending = false;
                cleanupMemberListeners();
                return;
            }
            const openingGesture = dx < 0 && !showMemberList;
            const closingGesture = dx > 0 && showMemberList;
            if (!openingGesture && !closingGesture) {
                memberDragPending = false;
                cleanupMemberListeners();
                return;
            }
            memberDragPending = false;
            isMemberDragging = true;
            memberDrawerMotion = "dragging";
            memberDragSlopDx = dx > 0 ? DRAG_SLOP_PX : -DRAG_SLOP_PX;
            if (openingGesture) memberInert = false;
            memberDragBase = memberFrame?.beginDrag() ?? memberDragBase;
            blurEditableFocus();
        }

        if (isMemberDragging) {
            e.preventDefault();
            memberFrame?.move(
                Math.max(
                    0,
                    Math.min(
                        MEMBER_WIDTH,
                        memberDragBase + dx - memberDragSlopDx,
                    ),
                ),
            );
        }
    }

    function memberDragEnd() {
        memberDragPending = false;
        cleanupMemberListeners();
        if (!isMemberDragging) return;
        isMemberDragging = false;
        // The release decision uses the finger's final position, even if its
        // frame has not run yet.
        const current = memberFrame?.latest ?? memberTranslate;
        const progress = (MEMBER_WIDTH - current) / MEMBER_WIDTH;
        const startedOpen = memberDragStartedOpen;
        const open = startedOpen ? progress >= 0.75 : progress > 0.25;
        if (open) openSidebar("members", () => {});
        else if (interfaceState.sidebar === "members") closeSidebar();
        settleMember(open ? 0 : MEMBER_WIDTH);
    }

    function cleanupMemberListeners() {
        document.removeEventListener("touchmove", memberDragMove);
        document.removeEventListener("touchend", memberDragEnd);
        document.removeEventListener("touchcancel", memberDragEnd);
    }

    function memberDragStart(e: TouchEvent) {
        if (
            !isMobile ||
            isMemberDragging ||
            memberDragPending ||
            interfaceState.leftOpen ||
            interfaceState.lightboxOpen ||
            interfaceState.modal !== null ||
            showRightPanel ||
            stickerDragState.active
        )
            return;
        memberDragStartX = e.touches[0].clientX;
        memberDragStartY = e.touches[0].clientY;
        memberDragStartedOpen = showMemberList;
        memberDragBase = showMemberList ? 0 : MEMBER_WIDTH;
        memberDragPending = true;
        document.addEventListener("touchmove", memberDragMove, {
            passive: false,
        });
        document.addEventListener("touchend", memberDragEnd);
        document.addEventListener("touchcancel", memberDragEnd);
    }

    // Animated right drawer (mobile pinned panel)
    // The media panel is a gallery: at drawer width it was a cramped strip
    // beside a sliver of chat, so on a phone it takes the whole width. The
    // width is set when a panel opens and kept while it slides shut, so a
    // closing drawer does not jump narrower mid-animation.
    const PINNED_WIDTH_DEFAULT = 320;
    // Kept visible beside the drawer on narrow screens, to tap it closed.
    const CHAT_STRIP_WIDTH = 48;
    let PINNED_WIDTH = $state(PINNED_WIDTH_DEFAULT);
    let pinnedTranslate = $state(PINNED_WIDTH_DEFAULT);
    let isPinnedDragging = $state(false);
    let pinnedDrawerMotion: "dragging" | "settling" | null = $state(null);
    // Inert while closed; see memberInert. The panel content stays mounted
    // until the slide has finished.
    let pinnedInert = $state(true);
    let pinnedDragPending = false;
    let pinnedDragStartX = 0;
    let pinnedDragStartY = 0;
    let pinnedDragBase = 0;
    let pinnedDragSlopDx = 0;
    let pinnedEl: HTMLElement | undefined = $state();
    let pinnedBackdropEl: HTMLElement | undefined = $state();
    let pinnedShadowEl: HTMLElement | undefined = $state();
    let pinnedFrame: DrawerFrame | null = null;

    $effect(() => {
        const drawer = pinnedEl;
        const backdrop = pinnedBackdropEl;
        const shadow = pinnedShadowEl;
        if (!drawer || !backdrop || !shadow) return;
        const frame = untrack(() =>
            createDrawerFrame({
                drawer,
                backdrop,
                shadow,
                width: () => PINNED_WIDTH,
                initial: untrack(() => pinnedTranslate),
            }),
        );
        pinnedFrame = frame;
        return () => {
            frame.destroy();
            if (pinnedFrame === frame) pinnedFrame = null;
        };
    });

    /** Animate the pinned panel to `target` (0 open, PINNED_WIDTH closed). */
    function settlePinned(target: number) {
        if (target === 0) pinnedInert = false;
        pinnedTranslate = target;
        pinnedDrawerMotion = "settling";
        if (!pinnedFrame) {
            pinnedDrawerMotion = null;
            pinnedInert = isOffCanvasClosed(target, PINNED_WIDTH);
            return;
        }
        pinnedFrame.settle(target, {
            durationMs: motionOK() ? DRAWER_SETTLE_MS : 0,
            easing: DRAWER_EASE,
            onDone: () => {
                pinnedDrawerMotion = null;
                pinnedInert = isOffCanvasClosed(target, PINNED_WIDTH);
            },
        });
    }

    $effect(() => {
        if (showRightPanel) {
            const screenWidth = innerWidth.current ?? PINNED_WIDTH_DEFAULT;
            PINNED_WIDTH = showMediaPanel
                ? screenWidth
                : Math.min(
                      PINNED_WIDTH_DEFAULT,
                      screenWidth - CHAT_STRIP_WIDTH,
                  );
        }
        const open = showRightPanel;
        untrack(() => {
            if (isPinnedDragging) return;
            // A width change while closed (media panel) must re-park the drawer at
            // the new width before it slides in, or it starts on screen.
            if (
                open &&
                pinnedFrame &&
                !pinnedFrame.settling &&
                pinnedTranslate !== 0
            )
                pinnedFrame.settle(PINNED_WIDTH, {
                    durationMs: 0,
                    easing: DRAWER_EASE,
                });
            settlePinned(open ? 0 : PINNED_WIDTH);
        });
    });

    // Which right-hand panel the drawer shows. While it slides out it keeps the
    // panel that was open, so closing one panel never mounts a different one.
    type RightPanel =
        "notifications" | "search" | "threads" | "media" | "pinned";
    const rightPanelNow = $derived<RightPanel | null>(
        showNotificationsPanel
            ? "notifications"
            : showSearchPanel
              ? "search"
              : showThreadsPanel
                ? "threads"
                : showMediaPanel
                  ? "media"
                  : showPinnedPanel
                    ? "pinned"
                    : null,
    );
    let retainedRightPanel: RightPanel | null = $state(null);
    $effect(() => {
        if (rightPanelNow) retainedRightPanel = rightPanelNow;
        else if (pinnedInert) retainedRightPanel = null;
    });
    const displayedRightPanel = $derived(rightPanelNow ?? retainedRightPanel);

    const pinnedBackdropRest = $derived(pinnedTranslate === 0 ? 0.5 : 0);

    function pinnedDragMove(e: TouchEvent) {
        if (!pinnedDragPending && !isPinnedDragging) return;
        if (stickerDragState.active) {
            pinnedDragPending = false;
            cleanupPinnedListeners();
            if (isPinnedDragging) {
                isPinnedDragging = false;
                settlePinned(0);
            }
            return;
        }
        const touch = e.touches[0];
        const rawDx = touch.clientX - pinnedDragStartX;
        const dx = rawDx * DIR;
        const dy = touch.clientY - pinnedDragStartY;
        if (pinnedDragPending) {
            if (Math.abs(dx) < DRAG_SLOP_PX && Math.abs(dy) < DRAG_SLOP_PX)
                return;
            if (Math.abs(dy) > Math.abs(dx) || dx <= 0) {
                pinnedDragPending = false;
                cleanupPinnedListeners();
                return;
            }
            // Horizontal gesture inside a scrollable code block / table — let it
            // scroll natively instead of opening the pinned drawer.
            if (targetCanScrollHoriz(dragTarget, rawDx)) {
                pinnedDragPending = false;
                cleanupPinnedListeners();
                return;
            }
            pinnedDragPending = false;
            isPinnedDragging = true;
            pinnedDrawerMotion = "dragging";
            pinnedDragSlopDx = DRAG_SLOP_PX;
            pinnedDragBase = pinnedFrame?.beginDrag() ?? pinnedDragBase;
            blurEditableFocus();
        }
        if (isPinnedDragging) {
            e.preventDefault();
            pinnedFrame?.move(
                Math.max(
                    0,
                    Math.min(
                        PINNED_WIDTH,
                        pinnedDragBase + dx - pinnedDragSlopDx,
                    ),
                ),
            );
        }
    }

    function pinnedDragEnd() {
        pinnedDragPending = false;
        cleanupPinnedListeners();
        if (!isPinnedDragging) return;
        isPinnedDragging = false;
        // The release decision uses the finger's final position, even if its
        // frame has not run yet.
        const current = pinnedFrame?.latest ?? pinnedTranslate;
        const progress = (PINNED_WIDTH - current) / PINNED_WIDTH;
        const stayOpen = progress > 0.75; // close if dragged more than 25% away
        if (!stayOpen) closeSidebar();
        settlePinned(stayOpen ? 0 : PINNED_WIDTH);
    }

    function cleanupPinnedListeners() {
        document.removeEventListener("touchmove", pinnedDragMove);
        document.removeEventListener("touchend", pinnedDragEnd);
        document.removeEventListener("touchcancel", pinnedDragEnd);
    }

    function pinnedDragStart(e: TouchEvent) {
        if (
            !isMobile ||
            !showRightPanel ||
            isPinnedDragging ||
            pinnedDragPending ||
            interfaceState.leftOpen ||
            interfaceState.lightboxOpen ||
            showMemberList ||
            stickerDragState.active
        )
            return;
        pinnedDragStartX = e.touches[0].clientX;
        pinnedDragStartY = e.touches[0].clientY;
        pinnedDragBase = 0;
        pinnedDragPending = true;
        document.addEventListener("touchmove", pinnedDragMove, {
            passive: false,
        });
        document.addEventListener("touchend", pinnedDragEnd);
        document.addEventListener("touchcancel", pinnedDragEnd);
    }

    const roomId = $derived(room.roomId);
    // Tick dependency: the Room mutates in place when state arrives late
    // (late-seeded federated joins, renames) — same reference, new name.
    const roomName = $derived(
        (void roomsState.roomsTick, getRoomDisplayName(room)),
    );
    // DMs get their own chat-start wording: users don't know a DM is a room.
    const isDirectRoom = $derived(
        (void roomsState.roomsTick, getDirectRoomIds().has(room.roomId)),
    );
    // Streamer mode: a DM's name is the other person's, so it stays off
    // stream (blurred where shown, left out of tooltips and the composer).
    const hideDmName = $derived(isDirectRoom && settingsState.streamerMode);
    // A Discord thread bridged by ZDMB: the header leads with its channel,
    // like Discord's "#channel > thread". Only a joined channel (not a forum,
    // which is a space) gets the link.
    const threadParentRoom = $derived.by(() => {
        void roomsState.roomsTick;
        const parent = bridgedThreadParent(room.roomId);
        const r = parent ? getRoom(parent.roomId) : null;
        return r && !r.isSpaceRoom() && r.getMyMembership() === "join"
            ? { roomId: r.roomId, name: getRoomDisplayName(r) }
            : null;
    });
    // Discord-style channel icon from ZDMB's channel tag; other rooms keep #.
    const headerIconKind = $derived.by(() => {
        void roomsState.roomsTick;
        return channelIconKind(bridgedChannel(room.roomId)?.type, {
            isThread: bridgedThreadParent(room.roomId) !== null,
        });
    });
    const headerAvatar = $derived(
        (void roomsState.roomsTick, getRoomAvatar(room)),
    );
    // Re-reads the live Room's state; depends on roomsTick to refresh when the
    // m.room.encryption state event lands (the Room mutates in place).
    const roomEncrypted = $derived(
        (void roomsState.roomsTick, isRoomEncrypted(room)),
    );
    // A DM's partner, whose presence the header shows like Discord's. presenceFor
    // subscribes to that one user, so only their changes re-run this.
    const dmPartner = $derived.by(() => {
        void roomsState.roomsTick;
        return isDirectRoom ? getDMPartnerId(room) : null;
    });
    const dmPresence = $derived(dmPartner ? presenceFor(dmPartner) : null);
    const dmState = $derived(dmPresence?.state ?? "offline");
    const topic = $derived((void roomsState.roomsTick, getRoomTopic(room)));
    // Header "show call" button gate. Computed here rather than as an {@const}
    // in the markup: the header is a plain <div>, and {@const} may only be an
    // immediate child of a block.
    const callCount = $derived(
        (void voiceCallState.voiceTick,
        dedupeParticipants(getRoomCallMemberships(room)).length),
    );
    const startCallMode = $derived(
        (void voiceCallState.voiceTick,
        callControlMode({
            inThisCall: voiceCallState.roomId === room.roomId,
            participantUserIds: dedupeParticipants(
                getRoomCallMemberships(room),
            ).map((p) => p.userId),
            selfUserId: auth.userId,
            recentlyLeftHere: isRecentlyLeftHere(
                voiceCallState.lastLeftCall,
                room.roomId,
                Date.now(),
            ),
        })),
    );
    // Tick dependency: a Room mutates in place, so a plain $derived over it
    // would not re-run once the create event is seeded late.
    const isVideoRoomView = $derived(
        (void roomsState.roomsTick, isVideoRoom(room)),
    );
    // Jump-to-message ("context") view. Jumping to a far-back message loads a
    // paginating TimelineWindow around it instead of the live timeline, so the
    // user can scroll freely both ways from that point (unlike the old static
    // 50-event snapshot). `contextMessages` is the rendered snapshot, refreshed
    // from the window after each pagination; scrolling to the live edge hands
    // back to the live timeline (see rejoinLive / maybeLoadNewer).
    let contextWindow = $state<TimelineWindow | null>(null);
    let contextMessages = $state<MatrixEvent[] | null>(null);
    // The window was opened at the read position by entering the room, not
    // by jumping to a message. It's an ordinary visit: "Jump to present"
    // stays and the "Viewing message context" banner never shows, even once
    // the room is read and the unread bar goes away.
    let contextAtReadPosition = $state(false);
    let loadingNewer = $state(false);
    // The room being opened. It shows no rows until the browser has painted its
    // header and the highlight in the room list, and until its read position is
    // loaded. Its timeline is then built once, where the user will be.
    let heldRoomId = $state<string | null>(null);
    const NO_ROWS: MatrixEvent[] = [];
    const messages = $derived(
        contextMessages ??
            (heldRoomId === roomId ? NO_ROWS : getMessages(roomId)),
    );
    const rowsHeld = $derived(heldRoomId === roomId);
    const receiptsByEvent = $derived.by(() => {
        void receiptTick;
        return settingsState.showReadReceiptAvatars
            ? getReceiptsByDisplayedEvent(room, messages)
            : null;
    });
    const isContextView = $derived(contextMessages !== null);
    // Top of the timeline (issue #49): the start banner only once the room's
    // m.room.create is really loaded; a loading line while older history may
    // still come. Re-derived on every timeline write and every page end, since
    // a page of hidden events skips setMessages.
    const historyEdgeState = $derived.by(() => {
        void messagesState.timelineTick;
        void loadingOlder;
        void contextMessages;
        return historyEdge({
            reachedStart: isContextView
                ? !!contextWindow && hasRoomCreate(contextWindow.getEvents())
                : timelineReachesRoomCreate(room.getLiveTimeline()),
            hasOlder: hasOlderToLoad(),
            loadingOlder,
        });
    });
    // Native anchoring pins the view to the bottom anchor row only on the live
    // timeline. A context view's bottom is history: pinned there, each page
    // maybeLoadNewer added below kept the user at the bottom, so the next page
    // loaded too, and one new message dragged them all the way back to live.
    const stickToBottom = $derived(isAtBottom && !isContextView);

    // ── Row windowing (utils/timelineWindow) ──
    // Only rows near the viewport are mounted; spacers sized from each row's
    // last measured height stand in for the rest, so a room scrolled far back
    // doesn't keep every message component it ever showed. The window is held
    // as the keys of its first and last rows, so it stays on the same messages
    // when history is prepended or new ones arrive. Without ResizeObserver
    // nothing can be measured, so everything is mounted as before.
    const canWindow = typeof ResizeObserver !== "undefined";
    let windowKeys = $state<{ first: string; last: string } | null>(null);
    let topSpacerEl: HTMLDivElement | undefined = $state();
    const rowHeights = new Map<string, number>();
    const ROW_HEIGHTS_MAX = 20_000;
    let measuredTotal = 0;

    function estimatedRowHeight(): number {
        return rowHeights.size
            ? measuredTotal / rowHeights.size
            : DEFAULT_ROW_HEIGHT;
    }

    // timelineKey is only undefined for an event with neither id, which the
    // list never holds; "" keeps the types honest.
    const rowKey = (event: MatrixEvent) => timelineKey(event) ?? "";

    function rowHeight(event: MatrixEvent, i: number): number {
        // Only the first row of a collapsed block shows anything. The observer
        // skips heights of 0, so the last recorded height is out of date.
        const run = hiddenBlocks[i];
        if (run && !run.open && run.start !== i) return 0;
        return rowHeights.get(rowKey(event)) ?? estimatedRowHeight();
    }

    function recordRowHeight(key: string, height: number) {
        // A hidden timeline (call view, closed drawer) measures 0.
        if (height <= 0) return;
        if (rowHeights.size >= ROW_HEIGHTS_MAX && !rowHeights.has(key)) {
            rowHeights.clear();
            measuredTotal = 0;
        }
        measuredTotal += height - (rowHeights.get(key) ?? 0);
        rowHeights.set(key, height);
    }

    /** The message a jump is holding in view (until stopScrollIntoView). */
    let scrollTargetId = $state<string | null>(null);

    /** Rows mounted at once when the view lands on the newest message. */
    const tailRows = $derived(
        interfaceState.isMobile
            ? INITIAL_WINDOW_ROWS_MOBILE
            : INITIAL_WINDOW_ROWS,
    );

    const rowWindow = $derived.by((): RowWindow => {
        const n = messages.length;
        if (!canWindow) return { start: 0, end: n };
        let w: RowWindow | null = null;
        if (windowKeys) {
            const { first, last } = windowKeys;
            const s = messages.findIndex((e) => rowKey(e) === first);
            const e = messages.findIndex((e) => rowKey(e) === last);
            if (s >= 0 && e >= s) w = { start: s, end: e + 1 };
        }
        // Without keys the window is the newest rows and moves on as newer
        // messages load, which unmounted a jump's target halfway through.
        if (!w && scrollTargetId) {
            const i = messages.findIndex((e) => e.getId() === scrollTargetId);
            if (i >= 0) w = windowAround(i, n);
        }
        w ??= tailWindow(n, tailRows);
        if (isAtBottom && !isContextView) w.end = n;
        return w;
    });

    // Native scroll anchoring (Chromium, Firefox) cancels shifts from rows
    // mounting above the viewport by itself, adjusting a running wheel or
    // fling animation rather than cutting it off. Older WebKit has none, and
    // newer versions that list `overflow-anchor` as supported let the timeline
    // jump all the same (measured in 27.2: 40 jumps of up to 700px in 15
    // seconds of scrolling back, none in Chromium). So on WebKit it is turned
    // off (see the timeline element) and shifts are always cancelled here.
    const nativeAnchoring =
        typeof CSS !== "undefined" &&
        !!CSS.supports?.("overflow-anchor", "auto") &&
        !isWebKitEngine(navigator.userAgent);

    // Pixels the top spacer is off from its estimate (WebKit only). Rows
    // mounting above the viewport rarely measure what the spacer assumed (and
    // the average the estimate uses drifts as rows get measured), so
    // everything below them shifts. Without native anchoring that shift is
    // cancelled by resizing this spacer, not by writing scrollTop: a scrollTop
    // write in the middle of a touch fling stops iOS momentum scrolling dead,
    // which made scrolling back through history on a phone laggy and jumpy.
    // The slack is paid back with one scroll write once scrolling stops
    // (settleTopSlack). It belongs to the list it was measured in: another
    // room or context window starts at zero.
    //
    // Never with native anchoring: Chromium keeps its own anchor (the top
    // row) still by re-scrolling whenever the spacer is resized, so a shift
    // between its anchor and ours was never cancelled and every attempt
    // re-ran the mutation observer — an endless loop that froze the page.
    // Turning native anchoring off instead made every prepend correction a
    // scrollTop write, which cancels Chromium's wheel animation and swallowed
    // scroll input.
    let topSlack = $state.raw<{ key: unknown; px: number }>({
        key: null,
        px: 0,
    });
    const slackKey = $derived(contextWindow ?? roomId);

    // On touchscreens without native anchoring the slack rests at this height
    // while there is more history to load: empty space above the oldest
    // message, which loaded pages then fill instead of pushing everything
    // down. Slack equal to what was loaded ahead ran out after a few quick
    // flicks (it is only paid back when scrolling stops), and from then on
    // every row that mounted took a scroll write, which iOS shows as a jump.
    const SPACER_RESERVE_PX = 100_000;

    function restingSlack(): number {
        return !nativeAnchoring &&
            canWindow &&
            interfaceState.isTouchscreen &&
            hasOlderToLoad()
            ? SPACER_RESERVE_PX
            : 0;
    }

    const spacerHeights = $derived.by(() => {
        let estTop = 0;
        let bottom = 0;
        for (let i = 0; i < rowWindow.start; i++)
            estTop += rowHeight(messages[i], i);
        for (let i = rowWindow.end; i < messages.length; i++)
            bottom += rowHeight(messages[i], i);
        const slack = topSlack.key === slackKey ? topSlack.px : 0;
        return { top: Math.max(0, estTop + slack), estTop, bottom };
    });

    /** Cancel a shift of `delta`px (positive = down) of everything below the
     *  top spacer: on WebKit by resizing the spacer as far as it can, and
     *  scrolling for the rest. Returns how far scrollTop had to move. */
    function cancelShift(delta: number): number {
        if (!scrollEl) return 0;
        let rest = delta;
        if (
            topSpacerEl &&
            canWindow &&
            !nativeAnchoring &&
            // A jump re-aims when its target moves in the list, which the
            // spacer would hide. No fling to protect then.
            intervalId === undefined
        ) {
            const h = topSpacerEl.getBoundingClientRect().height;
            const next = Math.max(0, h - delta);
            if (next !== h) {
                topSpacerEl.style.height = `${next}px`;
                topSlack = { key: slackKey, px: next - spacerHeights.estTop };
                rest = delta - (h - next);
            }
        }
        if (rest > 0.5 || rest < -0.5) scrollEl.scrollTop += rest;
        return rest;
    }

    // Once scrolling has stopped, give the top spacer back its estimated
    // height and scroll by the difference, so slack never piles up into a
    // gap above the oldest message or a spacer too short to scroll into.
    let settleTimer: ReturnType<typeof setTimeout> | undefined;
    let touching = false;
    const SETTLE_MS = 250;

    function scheduleSettle() {
        clearTimeout(settleTimer);
        settleTimer = setTimeout(settleTopSlack, SETTLE_MS);
    }

    function settleTopSlack() {
        if (!scrollEl || !topSpacerEl || touching) return;
        const slack = topSlack.key === slackKey ? topSlack.px : 0;
        const resting = restingSlack();
        // Half used up is soon enough: every refill is a scroll write.
        if (resting ? slack >= resting / 2 && slack <= resting : slack === 0)
            return;
        // A load (with native anchoring) or jump in progress positions the
        // view itself; try later.
        if ((loadingOlder && nativeAnchoring) || intervalId !== undefined) {
            scheduleSettle();
            return;
        }
        const h = topSpacerEl.getBoundingClientRect().height;
        const next = Math.max(0, spacerHeights.estTop + resting);
        topSlack = { key: slackKey, px: resting };
        topSpacerEl.style.height = `${next}px`;
        if (followsBottom()) scrollEl.scrollTop = scrollEl.scrollHeight;
        else scrollEl.scrollTop += next - h;
        captureScrollAnchor();
    }

    $effect(() => () => clearTimeout(settleTimer));

    const rowKeyOf = new WeakMap<Element, string>();
    let rowObserver: ResizeObserver | null = null;
    $effect(() => () => {
        rowObserver?.disconnect();
        rowObserver = null;
    });

    function measureRow(node: HTMLElement, key: string) {
        if (!canWindow) return;
        rowObserver ??= new ResizeObserver((entries) => {
            for (const entry of entries) {
                const k = rowKeyOf.get(entry.target);
                const h =
                    entry.borderBoxSize?.[0]?.blockSize ??
                    entry.contentRect.height;
                if (k) recordRowHeight(k, h);
            }
            // A row can grow without the list changing (an image taking its
            // height), which the mutation observer below doesn't see. This
            // runs before the frame is painted, so the shift never shows.
            if (!nativeAnchoring) restoreScrollAnchor();
        });
        rowKeyOf.set(node, key);
        rowObserver.observe(node);
        return {
            update(next: string) {
                rowKeyOf.set(node, next);
            },
            destroy() {
                rowObserver?.unobserve(node);
            },
        };
    }

    // Rows that must stay mounted wherever the user scrolls: something being
    // typed into or a clicked embed (focus), a text selection, playing media,
    // the touch-selected message and a jump's target.
    function pinnedRows(): RowWindow | null {
        let lo = Infinity;
        let hi = -1;
        const pin = (i: number) => {
            if (i < 0) return;
            lo = Math.min(lo, i);
            hi = Math.max(hi, i);
        };
        const pinId = (id: string | null) => {
            if (id) pin(messages.findIndex((e) => e.getId() === id));
        };
        pinId(interfaceState.selectedMessageId);
        pinId(jumpingToEventId);
        if (!scrollEl) return null;
        const active = document.activeElement;
        const typing =
            active?.matches(
                "input, textarea, select, iframe, [contenteditable]",
            ) ?? false;
        const sel = document.getSelection();
        const selecting = !!sel && !sel.isCollapsed;
        for (const row of scrollEl.querySelectorAll<HTMLElement>(
            "[data-row-index]",
        )) {
            if (
                (typing && row.contains(active)) ||
                (selecting &&
                    (row.contains(sel!.anchorNode) ||
                        row.contains(sel!.focusNode))) ||
                Array.from(
                    row.querySelectorAll<HTMLMediaElement>("audio, video"),
                ).some((m) => !m.paused)
            )
                pin(Number(row.dataset.rowIndex));
        }
        return hi < 0 ? null : { start: lo, end: hi + 1 };
    }

    function setRowWindow(w: RowWindow) {
        if (w.end <= w.start) {
            windowKeys = null;
            return;
        }
        windowKeys = {
            first: rowKey(messages[w.start]),
            last: rowKey(messages[w.end - 1]),
        };
    }

    /** Height of the rows kept mounted beyond each edge of the viewport. */
    const windowMargin = (height: number) =>
        Math.max(WINDOW_MARGIN_MIN_PX, height * WINDOW_MARGIN_SCREENS);

    // Re-fit the window to the viewport. Cheap when nothing changes; run on
    // scroll, resize and whenever the message list changes.
    function updateWindow() {
        if (!canWindow || !scrollEl || !topSpacerEl) return;
        // A jump's scroll-into-view loop owns the view until it settles.
        if (intervalId !== undefined) return;
        const n = messages.length;
        if (n === 0) {
            windowKeys = null;
            return;
        }
        const height = scrollEl.clientHeight;
        if (height === 0) return; // hidden: nothing to fit
        const current = rowWindow;
        // With the oldest row mounted the spacer is already as short as it can
        // be; drop negative slack so it can't reappear as a jump once that row
        // unmounts.
        if (current.start === 0 && topSlack.px < 0)
            topSlack = { key: slackKey, px: 0 };
        // Images that just loaded have already changed their rows, but the
        // observer only reports it later in the frame. Fitted to the old
        // heights the window could drop the rows on screen.
        if (!nativeAnchoring)
            for (const row of scrollEl.querySelectorAll("[data-row-index]")) {
                const key = rowKeyOf.get(row);
                if (key)
                    recordRowHeight(key, row.getBoundingClientRect().height);
            }
        const offsets = rowOffsets(messages.map(rowHeight));
        // In list coordinates, measured from the first mounted row: the top
        // spacer carries slack (see topSlack), so its height is not where
        // the list puts that row.
        const spacer = topSpacerEl.getBoundingClientRect();
        const viewTop =
            scrollEl.getBoundingClientRect().top -
            spacer.bottom +
            offsets[Math.min(current.start, n)];
        const next = nextWindow({
            offsets,
            viewTop,
            viewBottom: viewTop + height,
            margin: windowMargin(height),
            current,
            pinned: pinnedRows(),
            stickToEnd: isAtBottom && !isContextView,
        });
        if (next.start !== current.start || next.end !== current.end) {
            // The reading anchor from the last scroll event can predate a
            // scroll whose event hasn't fired yet; measured against it, the
            // user's own scroll looked like a shift and was undone.
            captureScrollAnchor();
            setRowWindow(next);
        }
    }

    let windowFrame = 0;
    function scheduleWindowUpdate() {
        if (!canWindow || windowFrame) return;
        windowFrame = requestAnimationFrame(() => {
            windowFrame = 0;
            updateWindow();
        });
    }

    /** The mounted element for `eventId`, or its place in a collapsed block. */
    function rowElement(eventId: string): HTMLElement | null {
        const id = CSS.escape(eventId);
        return (
            scrollEl?.querySelector<HTMLElement>(
                `[data-event-id="${id}"], [data-collapsed-event-id="${id}"]`,
            ) ?? null
        );
    }

    /** The row element for `eventId`, mounting it first if it is loaded but
     *  outside the window. Null when the list doesn't hold it. */
    async function revealRow(eventId: string): Promise<HTMLElement | null> {
        const query = () => rowElement(eventId);
        const found = query();
        if (found || !canWindow) return found;
        const i = messages.findIndex((e) => e.getId() === eventId);
        if (i < 0) return null;
        // Leaving the bottom: a window stuck to the end would stretch from
        // the target all the way down.
        isAtBottom = false;
        setRowWindow(windowAround(i, messages.length));
        await tick();
        return query();
    }

    $effect(() => {
        void messages;
        void interfaceState.selectedMessageId;
        untrack(() => void tick().then(scheduleWindowUpdate));
    });

    // Resized, or shown again: a frame isn't drawn while hidden, so a window
    // fitted then may be stale.
    $effect(() => {
        const root = scrollEl;
        if (!root || !canWindow) return;
        const ro = new ResizeObserver(scheduleWindowUpdate);
        ro.observe(root);
        document.addEventListener("visibilitychange", scheduleWindowUpdate);
        return () => {
            ro.disconnect();
            document.removeEventListener(
                "visibilitychange",
                scheduleWindowUpdate,
            );
            cancelAnimationFrame(windowFrame);
            windowFrame = 0;
        };
    });

    $effect(() => () => rowObserver?.disconnect());

    // Mention highlights, re-derived whenever the message list is replaced. A
    // per-row isHighlightEvent(event) call never re-ran: decryption mutates the
    // SAME MatrixEvent, so the row saw no change and a mention that arrived as
    // ciphertext stayed unhighlighted (issue #39).
    /** Plain-text message whose body pings a group the local user belongs to. */
    function isGroupPingEvent(
        event: MatrixEvent,
        groups: MentionGroup[],
        userId: string | null,
    ): boolean {
        if (!userId || !groups.length) return false;
        if (event.getType() !== "m.room.message") return false;
        const content = event.isEncrypted()
            ? event.getClearContent()
            : event.getContent();
        const body = content?.body;
        if (typeof body !== "string") return false;
        return isGroupPingOfUser(body, groups, userId);
    }

    // A message also highlights when its body pings a group the user is in
    // (see isGroupPingOfUser): a sender whose client did not expand the group
    // into m.mentions would otherwise leave its members unhighlighted.
    const highlightedIds = $derived.by(() => {
        // Encrypted mentions decrypt after the row first renders: the list
        // array is not replaced then, so the tick is what makes the set
        // re-evaluate and the highlight appear at all.
        void messagesState.timelineTick;
        if (!settingsState.highlightMentions) return new Set<string>();
        const groups = mentionGroupsFor(roomId);
        const me = getOwnUserId();
        return new Set(
            messages
                .filter(
                    (event) =>
                        isHighlightEvent(event) ||
                        isGroupPingEvent(event, groups, me),
                )
                .map((event) => event.getId()),
        );
    });
    // Liveness comes from the room's MatrixRTC memberships, which the SDK
    // recomputes asynchronously AFTER the m.call.member event reaches the
    // timeline; voiceTick re-folds once it lands, or a just-started call
    // folded against the stale list stuck on "Call ended".
    const callSummaries = $derived(
        (void messagesState.timelineTick,
        void roomsState.roomsTick,
        void voiceCallState.voiceTick,
        isContextView && contextWindow
            ? getContextCallSummaries(room, contextWindow)
            : getCallSummaries(room)),
    );

    // The event ID the user had read up to when they opened the room, while
    // that read state is still unacknowledged. Drives the unread bar and turns
    // off sticking to the bottom; cleared once the room is marked read.
    // Gap left above the divider on open: some read history plus the bar.
    const UNREAD_DIVIDER_TOP_GAP = 72;
    /** About a one-line message without its header. */
    const SHORTEST_ROW_PX = 24;
    // Put the "New Messages" divider near the top (a little read history
    // above it, room for the unread bar) and keep it there while rows and
    // media around it settle, as a jump to a message does. Any wheel, touch
    // or key input hands control back at once. Few unread messages clamp
    // this to the bottom, which counts as reading them.
    function holdDividerNearTop() {
        const el = scrollEl;
        if (!el) return;
        stopScrollIntoView();
        const place = () => {
            const divider = el.querySelector<HTMLElement>(
                "[data-unread-divider]",
            );
            if (!divider) return;
            const delta =
                divider.getBoundingClientRect().top -
                el.getBoundingClientRect().top -
                UNREAD_DIVIDER_TOP_GAP;
            if (Math.abs(delta) > 1) el.scrollTop += delta;
            fillBelow();
        };
        // The window is not re-fitted during the hold (see updateWindow), so
        // short messages could leave the lower part of the screen empty.
        const fillBelow = () => {
            const { start, end } = rowWindow;
            if (end >= messages.length) return;
            const last = el.querySelector(`[data-row-index="${end - 1}"]`);
            if (!last) return;
            const gap =
                el.getBoundingClientRect().bottom -
                last.getBoundingClientRect().bottom;
            if (gap <= 0) return;
            const more = Math.ceil(gap / SHORTEST_ROW_PX);
            setRowWindow({
                start,
                end: Math.min(messages.length, end + more),
            });
        };
        const userTookOver = () => finish();
        const inputs = ["wheel", "touchstart", "keydown", "pointerdown"];
        const finish = () => {
            // Always its own timer first: this hold must end here even if
            // intervalId no longer points at it.
            clearInterval(hold);
            for (const type of inputs)
                el.removeEventListener(type, userTookOver);
            // Something else (a jump, a room switch) already took over.
            if (intervalId !== hold) return;
            stopScrollIntoView();
            settleAtPosition();
        };
        for (const type of inputs)
            el.addEventListener(type, userTookOver, { passive: true });
        place();
        const hold = setInterval(place, 50);
        intervalId = hold;
        scrollStopTimeout = setTimeout(finish, UNREAD_HOLD_MS);
    }
    const UNREAD_HOLD_MS = 1500;

    // Whether the bottom of what's shown is the newest message: always in the
    // live timeline; in a window only once it has paged up to the live edge.
    // Reaching the bottom only counts as reading the room there.
    function atLiveEdge(): boolean {
        if (!isContextView) return true;
        return (
            !!contextWindow && !contextWindowCanPaginate(contextWindow, true)
        );
    }
    let unreadMarkerEventId = $state<string | null>(null);
    // Where the "New Messages" divider sits. Unlike the marker above it stays
    // for the whole visit (as in Discord), so reaching the bottom doesn't wipe
    // out where the new messages started. Re-derived on every room open.
    let unreadDividerEventId = $state<string | null>(null);
    // When the receipt's event isn't loaded, its time places the divider.
    let unreadReadTs = $state<number | null>(null);
    // "Mark as unread" names the first UNREAD message, so the divider goes
    // above unreadDividerEventId instead of below it.
    let unreadFromFirst = $state(false);
    // Marked unread while looking at the room: reaching the bottom or
    // refocusing doesn't read it again; leaving, Escape or "Mark as read" do.
    let keepUnreadHere = $state(false);
    // Row the divider sits above; -1 while the loaded rows don't reach back
    // to the read position (or nothing is unread).
    const dividerIndex = $derived(
        unreadDividerEventId
            ? dividerRow(
                  messages,
                  unreadDividerEventId,
                  unreadReadTs,
                  unreadFromFirst,
              )
            : -1,
    );
    // Blocks of messages from blocked and ignored people, by row.
    const hiddenBlocks = $derived(
        hiddenRuns(
            messages,
            (e) => (isRawDebugEvent(e) ? null : hiddenSender(e.getSender())),
            (id) => !!revealedHiddenIds[id],
            (i) =>
                i === dividerIndex || dateSeparatorLabel(messages, i) !== null,
        ),
    );
    function setHiddenShown(ids: string[], shown: boolean) {
        for (const id of ids) revealedHiddenIds[id] = shown;
    }
    // The unread bar's "N new messages since <time>". When the read position
    // is further back than the loaded history, the count is a lower bound and
    // "since" is when the user last read the room.
    const unreadSummary = $derived.by(() => {
        if (!unreadMarkerEventId || rowsHeld) return null;
        void messagesState.timelineTick;
        if (dividerIndex >= 0) {
            const since = messageTimestamp(messages[dividerIndex].getTs());
            const loaded = countMessageRows(messages.slice(dividerIndex));
            // A window opened at the read position holds only part of the
            // unread run; the server's count covers all of it when the room
            // notifies, else what's loaded is a lower bound.
            if (!isContextView || atLiveEdge())
                return {
                    key: "messageArea.unreadSince",
                    params: { count: loaded, since },
                } as const;
            const counted = room.getUnreadNotificationCount() ?? 0;
            return counted >= loaded
                ? ({
                      key: "messageArea.unreadSince",
                      params: { count: counted, since },
                  } as const)
                : ({
                      key: "messageArea.unreadSinceMany",
                      params: { count: loaded, since },
                  } as const);
        }
        if (
            !unreadFromFirst &&
            messages.some((e) => e.getId() === unreadMarkerEventId)
        )
            return null;
        const newest = messages[messages.length - 1];
        if (unreadReadTs !== null && newest && newest.getTs() <= unreadReadTs)
            return null;
        void messagesState.timelineTick;
        const count = Math.max(
            room.getUnreadNotificationCount() ?? 0,
            countMessageRows(messages),
        );
        return unreadReadTs
            ? ({
                  key: "messageArea.unreadSinceMany",
                  params: { count, since: messageTimestamp(unreadReadTs) },
              } as const)
            : ({ key: "messageArea.unreadMany", params: { count } } as const);
    });

    // This room's recent share of history events that render as a message
    // (low in rooms full of joins or widget events); sizes the next page
    // (utils/backfillSizing). Plain non-reactive state so async updates don't
    // retrigger Svelte effects. Declared before the effects below: those run
    // while the component is still being set up.
    let visibleRatio = INITIAL_VISIBLE_RATIO;
    let emptyStreak = 0;
    let lastIndexJumpTs: number | null = null;
    let decryptedWhileLoading = false;
    let contextBackRatio = INITIAL_VISIBLE_RATIO;
    let contextBackEmptyStreak = 0;
    let contextFwdRatio = INITIAL_VISIBLE_RATIO;
    let contextFwdEmptyStreak = 0;

    // How far ahead older messages load (utils/backfillPace), and what onScroll
    // needs to measure the scroll speed: the list it last measured, that list's
    // newest message, its distance to the bottom and its scrollTop. Plain and up
    // here for the same reasons as above.
    const pace = createBackfillPace({ spacer: !nativeAnchoring });
    let paceList: object | null = null;
    let paceNewest: MatrixEvent | undefined;
    let paceGap: number | null = null;
    let paceTop = 0;

    /** How long an unread room waits for its read position before it shows
     *  its newest messages instead. */
    const READ_POSITION_WAIT_MS = 2500;
    /** A read position that was prefetched shows before this, so the skeleton
     *  doesn't flash. */
    const OPEN_SKELETON_DELAY_MS = 100;
    const ROWS_FADE_MS = 120;
    let showOpenSkeleton = $state(false);
    // The read position did not load in time, so the room shows its newest
    // messages and the user has not seen the unread ones above them. Until
    // they scroll, jump or send, nothing on screen counts as reading the room.
    let openedPastUnread = false;
    // Bumped to open the room again, once its read state has arrived.
    let reopenTick = $state(0);
    // The room the last open was for. `room` can already be another one.
    let openedRoom: Room | null = null;

    // Clear reply and context view when switching rooms. Like the next effect
    // it runs before the markup updates: after it, the new room would first
    // mount its old list, or the previous room's window.
    $effect.pre(() => {
        room.roomId; // track room changes
        replyToEvent = null;
        editEvent = null;
        contextWindow = null;
        contextMessages = null;
        contextAtReadPosition = false;
        // Release the backfill lock so the new room's initial backfill isn't
        // blocked by a load still in flight for the previous room (F2). The
        // finally in loadOlderMessages only clears the lock for its own room.
        loadingOlder = false;
        visibleRatio = INITIAL_VISIBLE_RATIO;
        emptyStreak = 0;
        lastIndexJumpTs = null;
        decryptedWhileLoading = false;
        resetContextBackfill();
        windowKeys = null;
    });

    // Load messages when room changes — always reload from SDK state (fast, in-memory)
    $effect.pre(() => {
        const id = room.roomId; // track room changes
        void reopenTick;
        const sameRoom = openedRoom?.roomId === id;
        openedRoom = room;
        paceList = null;
        pace.stop();
        jumpLanded = false;
        openedPastUnread = false;
        showOpenSkeleton = false;
        keepUnreadHere = false;
        let stale = false;
        untrack(() => {
            const events = getTimelineMessages(room);
            setMessages(id, events);
            // Re-derive "more history?" on every visit instead of trusting a
            // verdict latched on an earlier one. While we were elsewhere a
            // gappy sync may have replaced this room's timeline with a short
            // fresh one that CAN paginate; a stale false then showed only the
            // post-gap messages (older ones "vanished") and scrolling to the
            // top did nothing. loadPreviousMessages re-checks the real token.
            setCanLoadMore(id, true);
            const plan = planRoomOpen({
                shown: events,
                live: room.getLiveTimeline().getEvents(),
                me: auth.userId,
                marker: getReadUpToEventId(room),
                receipt: getOwnReadReceipt(room),
                marked: getMarkedUnread(room),
            });
            const unread = plan.kind === "newest" ? null : plan;
            unreadMarkerEventId = unread?.readUpTo ?? null;
            unreadDividerEventId = unread?.readUpTo ?? null;
            unreadReadTs = plan.readTs;
            unreadFromFirst = unread?.fromFirst ?? false;
            // Opened again (the live room replaced the saved one), its rows are
            // on screen already: leave them there, unless it opens elsewhere.
            const hold =
                plan.kind === "window" || !sameRoom || heldRoomId === id;
            heldRoomId = hold ? id : null;
            const painted = hold ? afterPaint() : null;
            let opening: Promise<Settled<TimelineWindow>> | null = null;
            if (plan.kind === "window") {
                // The read position isn't loaded (under sliding sync a room
                // opens with only its newest event). Open a window AT it, as
                // a jump to that message would, instead of paging back from
                // the present: an active room can have a huge gap, and pages
                // are slow. Scrolling down pages the window forward; jumping
                // to the present goes straight to the live timeline.
                isAtBottom = false;
                opening = settleWithin(
                    createContextWindow(room, plan.readUpTo),
                    READ_POSITION_WAIT_MS,
                );
            }
            void holdPrefetchWhile(
                positionOpenedRoom(
                    unread !== null,
                    painted,
                    opening,
                    () => stale,
                ),
            );
        });
        return () => {
            stale = true;
        };
    });

    /** Puts a room that was just opened where the user will read: near the
     *  unread divider, or at the newest message. `painted` is the paint its rows
     *  wait for, when they are held. `opening` is the window at the read
     *  position, when that isn't loaded. */
    async function positionOpenedRoom(
        unread: boolean,
        painted: Promise<void> | null,
        opening: Promise<Settled<TimelineWindow>> | null,
        stale: () => boolean,
    ) {
        if (painted) {
            await painted;
            if (stale()) return;
        }
        if (opening) {
            const skeletonTimer = setTimeout(() => {
                if (!stale()) showOpenSkeleton = true;
            }, OPEN_SKELETON_DELAY_MS);
            const result = await opening;
            clearTimeout(skeletonTimer);
            if (stale()) return;
            // A jump (a notification tap) that landed first owns the view.
            if (jumpLanded) {
                // Nothing to show.
            } else if (result.status === "ready") {
                contextWindow = result.value;
                resetContextBackfill();
                contextMessages = getContextWindowEvents(result.value);
                contextAtReadPosition = true;
                // The empty list may have counted as being at its bottom.
                isAtBottom = false;
                // Mount the rows around the divider at once. Left to itself
                // the list mounts its newest rows first, and a phone's fewer
                // rows may not reach up to the divider. It goes near the top,
                // so most of them are below it.
                if (canWindow && dividerIndex >= 0)
                    setRowWindow(
                        windowAround(
                            dividerIndex + (tailRows >> 2),
                            messages.length,
                            tailRows,
                        ),
                    );
            } else {
                logSync(`read position not shown: ${result.status}`);
                openedPastUnread = true;
            }
        }
        // A jump shows the rows itself and may have them on screen already.
        if (heldRoomId !== null) {
            heldRoomId = null;
            if (motionOK() && !jumpLanded)
                scrollEl?.animate([{ opacity: 0 }, { opacity: 1 }], {
                    duration: ROWS_FADE_MS,
                    easing: "ease-out",
                });
        }
        await tick();
        if (stale()) return;
        // Scroll so the first unread message is visible near the top
        const firstUnreadId =
            unread && !openedPastUnread && !jumpLanded && dividerIndex >= 0
                ? messages[dividerIndex].getId()
                : null;
        const markerEl = firstUnreadId ? await revealRow(firstUnreadId) : null;
        if (stale()) return;
        if (jumpLanded) {
            // The jump landed while this was loading.
        } else if (markerEl && scrollEl) {
            const divider = scrollEl.querySelector<HTMLElement>(
                "[data-unread-divider]",
            );
            if (divider) {
                holdDividerNearTop();
            } else {
                markerEl.scrollIntoView({ block: "start" });
            }
        } else {
            scrollToBottom(true);
        }
        // If the scroll area isn't tall enough to scroll, onScroll never fires,
        // so markAsRead() is never called. Handle that here.
        if (
            scrollEl &&
            scrollEl.scrollHeight <= scrollEl.clientHeight &&
            atLiveEdge()
        ) {
            markAsReadIfDisplayable();
        }
        backfillFromTop();
        if (isContextView && needsNewerMessages()) void maybeLoadNewer();
    }

    // Reload the timeline when the "show all events" debug toggle flips so the
    // list switches between filtered messages and the full raw event stream.
    $effect(() => {
        settingsState.showAllEvents; // track only the toggles
        settingsState.showJoinEvents;
        settingsState.hideReadOnlyJoins;
        settingsState.showLeaveEvents;
        untrack(() => {
            if (isContextView) return;
            setMessages(roomId, getTimelineMessages(room));
            setCanLoadMore(roomId, true);
        });
    });

    // Whether an event should render as a raw debug row rather than a normal
    // message. Only possible when "show all events" is on (otherwise the
    // timeline only contains renderable messages/stickers).
    function isRawDebugEvent(event: MatrixEvent): boolean {
        if (!settingsState.showAllEvents) return false;
        // An encrypted event mutates in place when it decrypts (same object),
        // so depend on timelineTick or the row stays a raw m.room.encrypted
        // debug row after it has become a renderable message.
        void messagesState.timelineTick;
        if (event.isRedacted()) return true;
        const type = event.getType();
        if (
            type !== "m.room.message" &&
            type !== "m.sticker" &&
            !isPollStartEventType(type) &&
            !isFileOfferEventType(type)
        )
            return true;
        return event.getContent()?.["m.relates_to"]?.rel_type === "m.replace";
    }

    // Reload messages once the initial sync completes (catches messages missed during SYNCING state)
    $effect(() => {
        const currentRoom = room;
        const currentRoomId = roomId;
        const unsub = onSyncPrepared(() => {
            if (isContextView) {
                catchUpContextView();
                return;
            }
            setMessages(currentRoomId, getTimelineMessages(currentRoom));
            backfillFromTop();
            if (isAtBottom) markAsReadIfDisplayable();
        });
        return unsub;
    });

    // Reload after a state-less stub room gets seeded and backfilled (rooms
    // joined over federation that sync omits) — the timeline is populated
    // outside any SDK sync event, so the displayed list must be re-read.
    $effect(() => {
        const currentRoom = room;
        const currentRoomId = roomId;
        const unsub = onRoomHealed((healedId) => {
            if (healedId !== currentRoomId || isContextView) return;
            setMessages(currentRoomId, getTimelineMessages(currentRoom));
            setCanLoadMore(currentRoomId, true);
            tick().then(() => {
                if (isAtBottom) {
                    scrollToBottom(true);
                    markAsReadIfDisplayable();
                }
                backfillFromTop();
            });
        });
        return unsub;
    });

    // Reload when the live timeline is reset by a gappy/limited sync (reconnect,
    // resuming the PWA from a notification, etc). The SDK discards the old
    // timeline and starts a fresh one after the gap, so we must replace the
    // displayed list — otherwise the post-gap events get appended onto stale
    // ones and the intervening messages appear to never have existed. For a
    // user who had paginated back, that replacement would throw away their
    // scroll-back position, so we then re-paginate until their history returns
    // (see recoverScrollback).
    $effect(() => {
        const currentRoom = room;
        const currentRoomId = roomId;
        const unsub = onTimelineReset(currentRoom, () => {
            // Context view uses its own window; just let it catch up.
            if (isContextView) {
                // The store's copy is now stale; refresh it so rejoinLive (or
                // a room switch back) does not briefly show pre-gap events.
                setMessages(currentRoomId, getTimelineMessages(currentRoom));
                setCanLoadMore(currentRoomId, true);
                catchUpContextView();
                return;
            }
            // Capture what the reset is about to discard — the handler runs
            // before setMessages, so `messages` is still the pre-reset list.
            const prevOldestId = isAtBottom ? undefined : messages[0]?.getId();
            const anchor = isAtBottom ? null : captureViewportAnchor();
            setMessages(currentRoomId, getTimelineMessages(currentRoom));
            // The fresh timeline can be paginated back to fill the gap.
            setCanLoadMore(currentRoomId, true);
            tick().then(async () => {
                if (isAtBottom) {
                    scrollToBottom(true);
                    markAsReadIfDisplayable();
                } else if (prevOldestId) {
                    await recoverScrollback(
                        currentRoom,
                        currentRoomId,
                        prevOldestId,
                        anchor,
                    );
                }
                backfillFromTop();
            });
        });
        return unsub;
    });

    // The first message row visible in the viewport plus its on-screen offset,
    // so the view can be pinned back to it after the list is rebuilt.
    function captureViewportAnchor(): { eventId: string; top: number } | null {
        if (!scrollEl) return null;
        const rootTop = scrollEl.getBoundingClientRect().top;
        for (const el of scrollEl.querySelectorAll<HTMLElement>(
            "[data-event-id]",
        )) {
            const rect = el.getBoundingClientRect();
            if (rect.bottom > rootTop && el.dataset.eventId) {
                return { eventId: el.dataset.eventId, top: rect.top };
            }
        }
        return null;
    }

    // After a reset replaces the displayed list with the short fresh timeline,
    // paginate backward until the previously-oldest displayed event reappears,
    // then restore the viewport to the captured anchor. Bounded: a gap deeper
    // than RECOVERY_MAX_BATCHES leaves the user at the fresh timeline exactly
    // as before this recovery existed.
    const RECOVERY_MAX_BATCHES = 10;
    async function recoverScrollback(
        currentRoom: Room,
        currentRoomId: string,
        prevOldestId: string,
        anchor: { eventId: string; top: number } | null,
    ) {
        // Same gate as backfillFromTop, so the top-sentinel observer can't
        // interleave — and so a fill request swallowed during this recovery is
        // re-run once we're done instead of being lost.
        if (!backfillGate.tryEnter()) return;
        try {
            for (let i = 0; i < RECOVERY_MAX_BATCHES; i++) {
                if (
                    getTimelineMessages(currentRoom).some(
                        (e) => e.getId() === prevOldestId,
                    )
                )
                    break;
                const hasMore = await holdPrefetchWhile(
                    loadPreviousMessages(currentRoom),
                );
                if (!hasMore) {
                    setCanLoadMore(currentRoomId, false);
                    break;
                }
            }
            if (roomId !== currentRoomId) return; // room switched mid-recovery
            setMessages(currentRoomId, getTimelineMessages(currentRoom));
            await tick();
            if (!anchor || !scrollEl) return;
            const el = await revealRow(anchor.eventId);
            if (el) {
                scrollEl.scrollTop +=
                    el.getBoundingClientRect().top - anchor.top;
                paceList = null; // moved by us, not scrolled
            }
        } finally {
            if (backfillGate.exit()) void backfillFromTop();
        }
    }

    // Screen-reader announcer for arriving messages (A11Y-06). $state.raw: the
    // reducer replaces the value wholesale and signals "nothing to say" by
    // returning the identical object — a deep proxy would break that identity
    // check and restart the debounce timer forever.
    let announcerState = $state.raw(EMPTY_ANNOUNCER);
    let announcement = $state("");
    let announceTimer: ReturnType<typeof setTimeout> | undefined;

    // Queue one live arrival for the polite region below the timeline. Called
    // from SDK subscription callbacks, NOT from an `$effect`: an effect that
    // both read and wrote this state would re-enter itself.
    function queueArrivalAnnouncement(event: MatrixEvent) {
        const arrivedBody = event.getContent()?.body;
        const next = recordArrival(announcerState, {
            eventId: event.getId() ?? "",
            sender:
                event.sender?.name ??
                event.getSender() ??
                t("messageArea.someone"),
            isOwn: event.getSender() === auth.userId,
            // showAllEvents lets non-message events through, where `body` may
            // be missing or not a string.
            body: typeof arrivedBody === "string" ? arrivedBody : "",
        });
        // Identity check, not equality: an unchanged state means the message
        // was dropped (own echo, duplicate), so the in-flight burst timer must
        // keep running untouched.
        if (next === announcerState) return;
        announcerState = next;
        clearTimeout(announceTimer);
        announceTimer = setTimeout(() => {
            const drained = drainAnnouncement(announcerState);
            announcerState = drained.state;
            // A live region only speaks when its text CHANGES, so two
            // identical summaries in a row ("2 new messages from Alice"
            // twice) would leave the second silent. Toggle a ZERO WIDTH SPACE
            // (U+200B) rather than a normal space: the browser's a11y layer
            // normalises whitespace before comparing the region's text, so a
            // trailing space may not register as a change at all. U+200B
            // survives that normalisation and is not spoken.
            announcement =
                drained.text && drained.text === announcement
                    ? `${drained.text}\u200b`
                    : drained.text;
        }, ANNOUNCE_DEBOUNCE_MS);
    }

    // Subscribe to new live timeline events (incoming and confirmed own messages)
    $effect(() => {
        const currentRoomId = roomId; // capture for closure
        // Capture the Room too: the prop can already point at the NEXT room
        // before this effect is torn down, and re-reading `room` in the
        // callback then wrote that room's events under this room's id.
        const currentRoom = room;
        const unsub = onTimelineEvent(
            (event: MatrixEvent, eventRoom: Room, isLiveAppend: boolean) => {
                bumpUnreadTick();
                if (eventRoom.roomId !== currentRoomId) return;
                if (isContextView) {
                    // Not for the user's own send: paging towards it dragged
                    // them from the history they were reading all the way
                    // back to live. It shows once they scroll down.
                    if (event.getSender() !== getOwnUserId())
                        catchUpContextView();
                    return;
                }
                const tail = messagesState.byRoom[currentRoomId]?.events.at(-1);
                if (isLiveAppend && (!tail || event.getTs() >= tail.getTs())) {
                    // Normal tail append — fast path, the event is the newest.
                    appendMessage(currentRoomId, event);
                } else {
                    // Mid-timeline insertion (thread reply moved to the main
                    // timeline, out-of-order related event) or a live event
                    // older than the tail. appendMessage would place it at the
                    // tail in the wrong spot; re-read the whole timeline so it
                    // lands in its correct position.
                    setMessages(
                        currentRoomId,
                        getTimelineMessages(currentRoom),
                    );
                }
                if (isAtBottom) {
                    tick().then(() => scrollToBottom(false));
                }
                if (isLiveAppend) queueArrivalAnnouncement(event);
            },
        );
        // An encrypted message reaches the timeline as `m.room.encrypted`, a
        // type onTimelineEvent filters out, so the announcer above never sees
        // it — and new DMs default to encrypted, so that is most traffic.
        // onDecryptedTimelineEvent replays the SAME liveness signal the
        // plaintext path gates on (the SDK's `data.liveEvent`, recorded when
        // the ciphertext hit the timeline, backfill already excluded there),
        // plus a sync-completion flag. So a scrollback or key-backup decrypt
        // of history cannot reach the announcer. The reducer dedupes by event
        // id, so an event both paths see is still announced once.
        const unsubDecryptedAnnounce = onDecryptedTimelineEvent(
            (event, eventRoom, meta) => {
                if (eventRoom.roomId !== currentRoomId || isContextView) return;
                // Custom types are hidden in the timeline: nothing to announce.
                if (meta.custom) return;
                if (!shouldAnnounceDecrypted(meta)) return;
                queueArrivalAnnouncement(event);
            },
        );
        return () => {
            unsub();
            unsubDecryptedAnnounce();
            // Room switch or unmount: drop the pending burst rather than
            // announcing the previous room's messages in this one.
            clearTimeout(announceTimer);
            announcerState = EMPTY_ANNOUNCER;
            announcement = "";
        };
    });

    // Incoming encrypted messages reach the live timeline as `m.room.encrypted`
    // and are filtered out of the live-append path (onTimelineEvent) until they
    // decrypt. Re-read the timeline when an event in this room finishes
    // decrypting so new encrypted messages appear live instead of only after a
    // manual reload. Coalesce bursts per microtask and skip no-op rewrites
    // when an invisible event (e.g. a widget custom event) decrypted.
    $effect(() => {
        const currentRoomId = roomId;
        const currentRoom = room;
        let decryptFlushQueued = false;
        let cancelled = false;
        const reread = (eventRoom: Room) => {
            if (eventRoom.roomId !== currentRoomId || decryptFlushQueued)
                return;
            decryptFlushQueued = true;
            queueMicrotask(() => {
                decryptFlushQueued = false;
                if (cancelled || room.roomId !== currentRoomId) return;
                if (isContextView) {
                    if (loadingOlder || loadingNewer || !contextWindow) return;
                    const next = getContextWindowEvents(contextWindow);
                    if (
                        !contextMessages ||
                        !sameEventList(next, contextMessages)
                    ) {
                        contextMessages = next;
                    }
                    return;
                }
                if (loadingOlder) {
                    decryptedWhileLoading = true;
                    return;
                }
                const next = getTimelineMessages(currentRoom);
                const prev = getMessages(currentRoomId);
                if (sameEventList(next, prev)) return;
                setMessages(currentRoomId, next);
                if (isAtBottom) {
                    tick().then(() => scrollToBottom(false));
                }
            });
        };
        const unsub = onEventDecrypted((_event, eventRoom) =>
            reread(eventRoom),
        );
        // Call joins, leaves and rings are left out of onTimelineEvent too, so
        // the call card only showed once the room was reopened.
        const unsubCall = onCallTimelineEvent(reread);
        return () => {
            cancelled = true;
            unsub();
            unsubCall();
        };
    });

    // Join lines depend on who may post (hideReadOnlyJoins). Under sliding sync
    // the power levels can arrive after the messages, and they can change.
    const postingRules = $derived(
        (void roomsState.roomsTick, postingRulesKey(room)),
    );
    $effect(() => {
        void postingRules;
        const currentRoom = room;
        const currentRoomId = roomId;
        untrack(() => {
            if (isContextView) {
                if (loadingOlder || loadingNewer || !contextWindow) return;
                const next = getContextWindowEvents(contextWindow);
                if (contextMessages && !sameEventList(next, contextMessages))
                    contextMessages = next;
                return;
            }
            if (loadingOlder) {
                decryptedWhileLoading = true;
                return;
            }
            // Not loaded yet: opening the room reads it with these rules.
            if (!messagesState.byRoom[currentRoomId]) return;
            const next = getTimelineMessages(currentRoom);
            if (sameEventList(next, getMessages(currentRoomId))) return;
            setMessages(currentRoomId, next);
            if (isAtBottom) tick().then(() => scrollToBottom(false));
        });
    });

    // A message of our own that is accepted but not on screen leaves one line
    // in the sync log, so a report of it can say which part stopped following.
    const checkedSends = new WeakSet<MatrixEvent>();
    async function logHiddenSend(
        event: MatrixEvent,
        eventRoom: Room,
        currentRoom: Room,
    ) {
        // Accepted by the server, or already echoed back by sync.
        if (event.status !== null && event.status !== "sent") return;
        const type = event.getType();
        if (type !== "m.room.message" && type !== "m.sticker") return;
        if (event.threadRootId || event.isRelation("m.replace")) return;
        if (event.isRedacted() || checkedSends.has(event)) return;
        checkedSends.add(event);
        await tick();
        if (room.roomId !== eventRoom.roomId || rowsHeld) return;
        const id = event.getId();
        const line = ownSendProblem({
            context: !isContextView
                ? null
                : contextAtReadPosition
                  ? "read"
                  : "jump",
            roomCurrent:
                eventRoom === currentRoom &&
                getRoom(eventRoom.roomId) === currentRoom,
            inList: messages.some((e) => e.getId() === id),
            rowMounted: !!id && !!rowElement(id),
            atBottom: isAtBottom,
        });
        if (line) logSync(line);
    }

    // Subscribe to local echo updates (own pending messages in Detached ordering mode)
    $effect(() => {
        const currentRoomId = roomId;
        const currentRoom = room;
        const unsub = onLocalEchoUpdated((eventRoom: Room, event) => {
            if (eventRoom.roomId === currentRoomId) {
                void logHiddenSend(event, eventRoom, currentRoom);
                // Local reactions (pending, failed, cancelled) live in the
                // relations, not the timeline: repaint their chips too.
                bumpReactionTick();
            }
            // A window opened at the read position can hold everything there
            // is and still not hand back to live, so that own sends never
            // showed. One that doesn't even fill the screen has no place to keep.
            if (
                eventRoom.roomId === currentRoomId &&
                isContextView &&
                scrollEl &&
                scrollEl.scrollHeight <= scrollEl.clientHeight &&
                contextCaughtUp(
                    contextMessages ?? [],
                    getTimelineMessages(currentRoom),
                    getOwnUserId(),
                )
            ) {
                void rejoinLive();
                return;
            }
            if (eventRoom.roomId === currentRoomId && !isContextView) {
                setMessages(currentRoomId, getTimelineMessages(currentRoom));
                if (isAtBottom) {
                    tick().then(() => scrollToBottom(false));
                }
            }
        });
        return unsub;
    });

    // Subscribe to reaction, poll-vote, and edit events to trigger re-renders
    $effect(() => {
        const currentRoomId = roomId;
        const unsubReaction = onReactionEvent(
            (_event: MatrixEvent, eventRoom: Room) => {
                if (eventRoom.roomId === currentRoomId) bumpReactionTick();
            },
        );
        const unsubPoll = onPollEvent(
            (_event: MatrixEvent, eventRoom: Room) => {
                if (eventRoom.roomId === currentRoomId) bumpReactionTick();
            },
        );
        const unsubEdit = onEditEvent(
            (_event: MatrixEvent, eventRoom: Room) => {
                if (eventRoom.roomId === currentRoomId) bumpReactionTick();
            },
        );
        return () => {
            unsubReaction();
            unsubPoll();
            unsubEdit();
        };
    });

    // Subscribe directly on the room object for redaction events (client does not re-emit these)
    $effect(() => {
        const currentRoom = room;
        const currentRoomId = roomId;
        const unsub = onRedactionEvent(currentRoom, () => {
            setMessages(currentRoomId, getTimelineMessages(currentRoom));
            if (isContextView && contextWindow)
                contextMessages = getContextWindowEvents(contextWindow);
            bumpReactionTick();
        });
        return unsub;
    });

    let receiptTick = $state(0);
    $effect(() => {
        const currentRoom = room;
        const bump = () => {
            receiptTick++;
        };
        const offReceipt = onReceiptEvent(currentRoom, bump);
        // A room with no receipts at all fires no Receipt event once they
        // have been applied, so this is what lets its readers show.
        const offLoaded = onReceiptsLoaded(currentRoom.roomId, () => {
            bump();
            // The room was opened before it was known what is unread. Open it
            // again at the right place, unless the user is somewhere already.
            // While its rows are held, isAtBottom is still the last room's.
            if (
                (isAtBottom || rowsHeld) &&
                !isContextView &&
                !loadingJump &&
                !jumpLanded
            )
                reopenTick++;
            // A jump that let go of the view before this could not read it.
            else if (jumpLanded && intervalId === undefined) settleAtPosition();
        });
        return () => {
            offReceipt();
            offLoaded();
        };
    });

    // Another device, or Escape (Settings > Keybinds), can read the room while
    // it's open: drop the unread bar once our receipt reaches the latest event.
    $effect(() => {
        void receiptTick;
        untrack(() => {
            if (!unreadMarkerEventId || getMarkedUnread(room)) return;
            const last = getLatestTimelineEvent(room);
            if (last && getReadUpToEventId(room) === last.getId()) {
                unreadMarkerEventId = null;
                openedPastUnread = false;
            }
        });
    });

    // Show the room as unread from `from` without leaving it (a message's
    // "Mark as unread", here or on another device).
    function showMarkedUnread(from: { eventId: string; ts: number }) {
        unreadMarkerEventId = from.eventId;
        unreadDividerEventId = from.eventId;
        unreadReadTs = from.ts - 1;
        unreadFromFirst = true;
        keepUnreadHere = true;
    }
    $effect(() => {
        interfaceState.markUnreadFrom = showMarkedUnread;
        return () => {
            interfaceState.markUnreadFrom = null;
        };
    });
    // The flag changing for this room while it's open: marked elsewhere shows
    // it; cleared (Escape, another device reading it) ends it.
    $effect(() => {
        const current = room;
        return onMarkedUnreadChange((roomId) => {
            if (roomId !== current.roomId) return;
            const marked = getMarkedUnread(current);
            if (marked?.from) {
                if (unreadDividerEventId !== marked.from.eventId)
                    showMarkedUnread(marked.from);
            } else if (!marked && keepUnreadHere) {
                keepUnreadHere = false;
                unreadMarkerEventId = null;
            }
        });
    });

    function markAsRead() {
        keepUnreadHere = false;
        openedPastUnread = false;
        const currentRoom = room;
        const last = getLatestTimelineEvent(currentRoom);
        if (!last) return;
        sendReadReceipt(last).catch(() => {});
        bumpUnreadTick();
        unreadMarkerEventId = null;
    }

    // A read receipt tells other clients the user has *seen* an event, so only
    // send one when the app could actually display it AND someone is there:
    // the window focused, the tab visible and recent input. Every markAsRead() call site funnels through this gate
    // (see canSendReceipt) so receipts never fire while the app is hidden or
    // in the background. While gated out, local unread state deliberately
    // persists — it clears when the user next focuses (onWindowFocusRegained).
    function markAsReadIfDisplayable() {
        if (keepUnreadHere || openedPastUnread || rowsHeld) return;
        // While the app starts, the room shown is the saved one, and under
        // sliding sync the live one gets its receipts a moment later. Without
        // them every room opens at its newest message, as if it were read.
        if (getLiveRoom(roomId) !== openedRoom || !isRoomReceiptsLoaded(roomId))
            return;
        if (
            canSendReceipt({
                hasFocus: document.hasFocus(),
                visible: document.visibilityState === "visible",
                lastInputTs: getLastInputTs(),
                now: Date.now(),
            })
        ) {
            markAsRead();
        }
    }

    // When the app regains focus/visibility, clear unread the moment the user
    // actually looks — preserving today's perceived behavior now that receipts
    // wait for focus. This runs the existing "at bottom → mark read" path once.
    // markAsRead() synchronously fires app-level listeners, so this MUST stay a
    // plain DOM listener (registered in onMount below); calling it inside a
    // tracked $effect would trip effect_update_depth_exceeded and freeze the
    // component. visibilitychange fires both ways — the canSendReceipt gate
    // inside markAsReadIfDisplayable makes the hidden transition a no-op.
    function onWindowFocusRegained() {
        // In context view "at bottom" is the bottom of the jumped-to window, not
        // the live tail — don't send a receipt for the latest event then.
        if (isAtBottom && !isContextView) markAsReadIfDisplayable();
    }

    onMount(() => {
        window.addEventListener("focus", onWindowFocusRegained);
        document.addEventListener("visibilitychange", onWindowFocusRegained);
        // Back at a window that stayed focused while nobody was there: the
        // messages that arrived meanwhile were held unread, so read them now.
        const offReturn = onReturnFromIdle(onWindowFocusRegained);
        return () => {
            offReturn();
            window.removeEventListener("focus", onWindowFocusRegained);
            document.removeEventListener(
                "visibilitychange",
                onWindowFocusRegained,
            );
        };
    });

    // Shift+PageUp (Settings > Keybinds): back to the oldest unread message.
    $effect(() => {
        interfaceState.jumpToUnread = () => {
            if (dividerIndex >= 0) {
                const firstUnread = messages[dividerIndex].getId();
                if (firstUnread) void scrollToMessage(firstUnread);
            } else if (unreadDividerEventId)
                void scrollToMessage(unreadDividerEventId);
        };
        return () => {
            interfaceState.jumpToUnread = null;
        };
    });

    /** Before the view goes to the bottom from far back in history: move the
     *  window to the newest rows. Being at the bottom stretches it to the end
     *  (see rowWindow), which mounted every row in between in one frame, only
     *  to unmount them again, so sending a message or jumping to the present
     *  froze the app. False when the window is already near the end. */
    function moveWindowToTail(): boolean {
        if (!canWindow || isContextView) return false;
        const n = messages.length;
        if (rowWindow.end >= n || rowWindow.start >= n - tailRows) return false;
        setRowWindow(tailWindow(n, tailRows, pinnedRows()));
        return true;
    }

    function scrollToBottom(instant: boolean) {
        if (!scrollEl) return;
        userScrolled = false;
        if (moveWindowToTail()) {
            isAtBottom = true;
            void tick().then(() => {
                // Another jump may have taken the view in the meantime.
                if (!scrollEl || !isAtBottom) return;
                scrollEl.scrollTop = scrollEl.scrollHeight;
                if (atLiveEdge()) markAsReadIfDisplayable();
            });
            return;
        }
        // Set here, not left to onScroll: a scroll that doesn't move (content
        // still shorter than the viewport on entering a room) fires no scroll
        // event, which would leave the previous room's verdict in place and
        // keep the stick-to-bottom observer below switched off.
        isAtBottom = true;
        scrollEl.scrollTo({
            top: scrollEl.scrollHeight,
            behavior: scrollBehavior(instant ? "instant" : "smooth"),
        });
        if (atLiveEdge()) markAsReadIfDisplayable();
    }

    /** As scrollToBottom, when the user asked for it: the jump button, or
     *  sending a message. */
    function goToBottom(instant: boolean) {
        openedPastUnread = false;
        scrollToBottom(instant);
    }

    // Supplemental scroll anchor. When content grows LATE while the user is
    // reading history — a link-preview card fetching in, an image decoding — the
    // message they are looking at would jump. Native `overflow-anchor` is meant
    // to absorb this but is unreliable across programmatic scrolls and dynamic
    // subtrees (confirmed: preview cards still shove the timeline). So we pin the
    // first visible message ourselves. It is deliberately gated to fire ONLY
    // while calmly reading history (see anchoringActive) so it never fights
    // bottom-sticking, backfill's own scroll preservation, or a jump animation.
    let anchorEl: HTMLElement | null = null;
    let anchorOffset = 0;
    let anchorScrollTop = 0;

    // scrollTop captured when a touch message-selection appeared; the baseline the
    // scroll-dismiss delta is measured from. Adjusted by restoreScrollAnchor so a
    // content-growth correction never reads as a user scroll. null = no selection.
    let selectionScrollTop: number | null = null;

    function anchoringActive(): boolean {
        return (
            !!scrollEl &&
            !followsBottom() &&
            // Where shifts are cancelled here, that has to go on while history
            // loads: scrolling back loads nearly all the time, and rows keep
            // mounting above the view meanwhile.
            (!loadingOlder || !nativeAnchoring) &&
            intervalId === undefined &&
            jumpingToEventId === null
        );
    }

    // The reading line: pin the message the user is actually looking at — a point
    // partway down the viewport — not the top-most visible one. Growth ABOVE the
    // line is absorbed by pushing already-read content up; growth BELOW it pushes
    // down into the unread region. Either way the message being read stays put, so
    // a late preview/image just moves the jump off into the periphery. Center reads
    // best; ~0.35 is the fallback candidate if it feels low (feel call — tune live).
    const READING_LINE_FRACTION = 0.5;

    // Native anchoring holds the same row as the reading anchor. Every row
    // opts out (the timeline's `*:[overflow-anchor:none]`) except this one,
    // so Chromium anchors on it instead of the top visible row. Otherwise a
    // shift between the two (an image or preview loading in the upper half)
    // went uncorrected natively and restoreScrollAnchor had to write
    // scrollTop, which cuts off a running wheel animation: scrolling jerked
    // whenever content loaded. Kept through loads and jumps (backfill relies
    // on it); dropped at the bottom, where the bottom anchor row must win.
    let nativeAnchorRow: HTMLElement | null = null;

    function setNativeAnchorRow(row: HTMLElement | null) {
        if (row === nativeAnchorRow) return;
        nativeAnchorRow?.style.removeProperty("overflow-anchor");
        if (row) row.style.overflowAnchor = "auto";
        nativeAnchorRow = row;
    }

    // Record the message crossing the reading line and its offset from the
    // viewport top.
    function captureScrollAnchor() {
        if (!scrollEl) return;
        // Only flush with the bottom does the bottom anchor row take over.
        // In the slack above it (isAtBottom is true within 100px) that row
        // is off screen, so Chromium had no anchor at all and rows mounting
        // above shifted the view by hundreds of pixels.
        const flushBottom =
            stickToBottom &&
            !unreadMarkerEventId &&
            scrollEl.scrollHeight - scrollEl.scrollTop - scrollEl.clientHeight <
                2;
        const nominate = nativeAnchoring && !flushBottom;
        if (!nominate) setNativeAnchorRow(null);
        if (!anchoringActive() && !nominate) {
            anchorEl = null;
            return;
        }
        const cTop = scrollEl!.getBoundingClientRect().top;
        const line = scrollEl!.clientHeight * READING_LINE_FRACTION;
        // Fallback for short/gappy content where nothing spans the line: the first
        // message reaching into the viewport, i.e. the old top-visible target.
        let found: HTMLElement | null = null;
        let foundOffset = 0;
        for (const el of scrollEl!.querySelectorAll<HTMLElement>(
            "[data-event-id]",
        )) {
            const r = el.getBoundingClientRect();
            const top = r.top - cTop;
            const bottom = r.bottom - cTop;
            if (found === null && bottom > 8) {
                found = el;
                foundOffset = top;
            }
            if (top <= line && bottom >= line) {
                found = el;
                foundOffset = top;
                break;
            }
        }
        if (nominate)
            setNativeAnchorRow(
                found?.closest<HTMLElement>("[data-row-index]") ?? null,
            );
        if (!anchoringActive()) {
            anchorEl = null;
            return;
        }
        anchorEl = found;
        // Kept in content coordinates (offset + scrollTop), so a user scroll
        // that lands before the next scroll event isn't mistaken for a shift.
        anchorScrollTop = scrollEl.scrollTop;
        anchorOffset = foundOffset + anchorScrollTop;
    }

    // If the anchored message moved (content above/within it changed size),
    // cancel the move so the reading position stays put. Sub-pixel drift is left
    // to the browser; we only undo real jumps.
    let correctionsThisFrame = 0;
    const MAX_CORRECTIONS_PER_FRAME = 4;

    function restoreScrollAnchor() {
        if (!anchoringActive()) return;
        // Native anchoring already holds this same row (setNativeAnchorRow)
        // against every shift above it, smoothly and within the frame.
        // Correcting as well only fought it: measured mid-drag, a row mounting
        // before the next scroll event read the user's own scroll as a shift
        // and undid it, so content stood still for a frame (8 in 300 in a
        // mixed-media room). Just make sure a row is nominated.
        if (nativeAnchoring) {
            if (!nativeAnchorRow?.isConnected) captureScrollAnchor();
            return;
        }
        if (!anchorEl || !anchorEl.isConnected) return;
        const cTop = scrollEl!.getBoundingClientRect().top;
        const delta =
            anchorEl.getBoundingClientRect().top -
            cTop +
            scrollEl!.scrollTop -
            anchorOffset;
        if (delta > 2 || delta < -2) {
            // A correction resizes the spacer, which re-runs this observer. If
            // something keeps undoing it, give up until the next frame rather
            // than loop forever in microtasks (that froze the page once).
            if (++correctionsThisFrame > MAX_CORRECTIONS_PER_FRAME) return;
            if (correctionsThisFrame === 1)
                requestAnimationFrame(() => (correctionsThisFrame = 0));
            // Rows shorter than estimated can leave too little below the view
            // near the bottom, and the browser moves the position up to fit.
            const at = scrollEl!.scrollTop;
            const pulledUp =
                delta < 0 &&
                at < anchorScrollTop &&
                scrollEl!.scrollHeight - at - scrollEl!.clientHeight < 1;
            // Usually absorbed by the top spacer without scrolling at all.
            const scrolled = cancelShift(delta);
            if (pulledUp)
                scrollEl!.scrollTop = Math.min(anchorScrollTop, at - delta);
            // What scrolling covered is still off in content coordinates:
            // move the baseline so it isn't corrected again.
            anchorOffset += scrolled;
            // Keep the selection baseline pinned to content, not raw scrollTop: a
            // reading-anchor correction (late image/preview load above) must not read
            // as a user scroll and dismiss the actions bar.
            if (selectionScrollTop !== null) selectionScrollTop += scrolled;
        }
    }

    let lastScrollHeight = 0;
    // Touch, wheel or keys since the view was last flush with the bottom.
    let userScrolled = false;
    let lastBottomGap = 0;

    /** The user's own input in the timeline, or a page key in the composer. */
    function onScrollInput() {
        userScrolled = true;
        if (!openedPastUnread) return;
        // Without the empty space kept above for history (iPhone).
        const reserve =
            topSlack.key === slackKey ? Math.max(0, topSlack.px) : 0;
        const fits =
            !!scrollEl &&
            scrollEl.scrollHeight - reserve <= scrollEl.clientHeight;
        // The unread messages are still loading above: nothing to read yet.
        if (fits && hasOlderToLoad() && dividerIndex < 0) return;
        openedPastUnread = false;
        // Everything is on screen: no scroll event will follow to read it.
        if (fits && atLiveEdge()) markAsReadIfDisplayable();
    }

    /** Whether content that changes size should keep the view at the bottom.
     *  "At the bottom" includes the last 100px: someone who just started to
     *  scroll up from there was pulled back whenever an image loaded. */
    function followsBottom(): boolean {
        if (nativeAnchoring) return stickToBottom;
        return stickToBottom && !(userScrolled && lastBottomGap >= 2);
    }

    function onScroll() {
        if (!scrollEl) return;
        const { scrollTop, clientHeight, scrollHeight } = scrollEl;
        const wasAtBottom = isAtBottom;
        let nowAtBottom = isNearBottom(scrollTop, clientHeight, scrollHeight);
        // At the bottom, content that changes size moves the position too, and
        // the event can arrive when more has been added below (images loading
        // one after another). That looks like having scrolled up, and without
        // native anchoring the view was left there. Leave the bottom only if
        // the user scrolled, or if nothing changed size.
        if (
            !nativeAnchoring &&
            stickToBottom &&
            !nowAtBottom &&
            !userScrolled &&
            scrollHeight !== lastScrollHeight &&
            intervalId === undefined &&
            jumpingToEventId === null
        ) {
            nowAtBottom = true;
            scrollEl.scrollTop = scrollHeight;
        }
        lastScrollHeight = scrollHeight;
        lastBottomGap =
            scrollEl.scrollHeight - scrollEl.scrollTop - clientHeight;
        notePace();
        if (!touching && lastBottomGap < 2) userScrolled = false;
        // Scrolled there in one go (scrollbar, End key).
        if (nowAtBottom && !wasAtBottom) moveWindowToTail();
        isAtBottom = nowAtBottom;
        // Track the reading position so a late content change can be undone.
        captureScrollAnchor();
        scheduleWindowUpdate();
        scheduleSettle();

        // Touch: a meaningful scroll away from where a message was selected dismisses
        // its floating actions bar. Guarded so a bottom-sheet action in progress and
        // reading-anchor jitter don't nuke the selection (see shouldDismissSelectionOnScroll).
        if (
            interfaceState.isTouchscreen &&
            shouldDismissSelectionOnScroll({
                selectionScrollTop,
                currentScrollTop: scrollTop,
                modalOpen: interfaceState.modal !== null,
            })
        ) {
            selectionScrollTop = null;
            clearSelectedMessage();
        }

        // Receipts advance the live read marker; in context view the bottom of
        // the window is not the live tail, so don't mark read while browsing it.
        if (!wasAtBottom && isAtBottom && !isContextView)
            markAsReadIfDisplayable();
        // Loading older messages near the top is driven by the IntersectionObserver
        // on topSentinelEl (see below) — more reliable than a scroll-position check.
        // Backstop: the observer only fires on an intersection TRANSITION, so a
        // fill that ended while the sentinel stayed in view (a failed load, a
        // latch cleared later) never restarts on its own. Any scroll near the
        // top re-asks; the gate makes a redundant call a no-op.
        if (!loadingOlder && hasOlderToLoad() && needsOlderMessages())
            void backfillFromTop();
        // Loading newer messages (and rejoining live) is driven here: while in a
        // jumped-to context view, approaching the bottom (or having fewer than
        // BACKFILL_BUFFER_ROWS rows below the viewport) pages forward seamlessly.
        if (needsNewerMessages()) void maybeLoadNewer();
    }

    /** Measures how fast the user scrolls up, as growth of the distance to the
     *  bottom: a page of history moves scrollTop by its height but leaves that
     *  distance alone. Messages added or dropped below do change it, so then the
     *  measurement starts again. So it does in another list. A room that is
     *  opening has no rows yet, and emptying and filling it isn't scrolling. */
    function notePace() {
        if (!scrollEl) return;
        if (rowsHeld) {
            paceList = null;
            return;
        }
        const list = contextWindow ?? room;
        if (list !== paceList) {
            paceList = list;
            paceGap = null;
            pace.stop();
        }
        const newest = messages[messages.length - 1];
        if (newest !== paceNewest) {
            paceNewest = newest;
            paceGap = null;
        }
        const { scrollTop } = scrollEl;
        if (
            paceGap !== null &&
            scrollTop !== paceTop &&
            intervalId === undefined &&
            jumpingToEventId === null
        )
            pace.scrolled(
                lastBottomGap - paceGap,
                estimatedRowHeight(),
                performance.now(),
            );
        paceGap = lastBottomGap;
        paceTop = scrollTop;
    }

    // When a touch selection appears, remember where the timeline was; clear the
    // baseline when the selection goes away. `untrack` keeps isTouchscreen/scrollEl
    // out of this effect's dependency set — only selectedMessageId should retrigger.
    $effect(() => {
        const selected = interfaceState.selectedMessageId;
        untrack(() => {
            selectionScrollTop =
                selected !== null && interfaceState.isTouchscreen && scrollEl
                    ? scrollEl.scrollTop
                    : null;
        });
    });

    // Outside-tap dismiss on touch. On desktop the bar follows hover/focus, so this
    // is touch-only. Ordering is safe: pointerdown fires before click, so tapping
    // ANOTHER row clears here then that row's onclick selects it (handover); tapping
    // the SAME row is ignored here (target is inside it) and its onclick toggles;
    // tapping a bar action is ignored (inside [data-message-actions]). Disabled while
    // a modal is open so a bottom-sheet action is never interrupted.
    $effect(() => {
        const selectedId = interfaceState.selectedMessageId;
        if (
            !interfaceState.isTouchscreen ||
            selectedId === null ||
            interfaceState.modal !== null
        )
            return;
        const onPointerDown = (e: PointerEvent) => {
            const target = e.target as Element | null;
            const row = target?.closest(
                "[data-event-id]",
            ) as HTMLElement | null;
            if (row?.dataset.eventId === selectedId) return; // the selected row
            if (target?.closest("[data-message-actions]")) return; // a bar action
            clearSelectedMessage();
        };
        document.addEventListener("pointerdown", onPointerDown);
        return () => document.removeEventListener("pointerdown", onPointerDown);
    });

    function resetContextBackfill() {
        contextBackRatio = INITIAL_VISIBLE_RATIO;
        contextBackEmptyStreak = 0;
        contextFwdRatio = INITIAL_VISIBLE_RATIO;
        contextFwdEmptyStreak = 0;
    }

    function sameEventList(
        a: readonly MatrixEvent[],
        b: readonly MatrixEvent[],
    ): boolean {
        if (a.length !== b.length) return false;
        for (let i = 0; i < a.length; i++) {
            if (a[i] !== b[i]) return false;
        }
        return true;
    }

    // The row a history prepend is measured against: the one after the first
    // row on screen. Measuring the oldest rendered row missed its own change:
    // older messages from the same sender fold its name and avatar away, and
    // that 32px shrink moved everything below it up mid-scroll. Any row that
    // can fold is now above the reference.
    function backfillReferenceRow(): HTMLElement | null {
        if (!scrollEl) return null;
        const top = scrollEl.getBoundingClientRect().top;
        let first: HTMLElement | null = null;
        for (const el of scrollEl.querySelectorAll<HTMLElement>(
            "[data-event-id]",
        )) {
            first ??= el;
            if (el.getBoundingClientRect().bottom > top) {
                const next = el
                    .closest("[data-row-index]")
                    ?.nextElementSibling?.querySelector<HTMLElement>(
                        "[data-event-id]",
                    );
                return next ?? el;
            }
        }
        return first;
    }

    /** Waits for a page from the server and notes how long it took. */
    async function timedPage<T>(load: Promise<T>): Promise<T> {
        const start = performance.now();
        // In the background timers run late and a phone pauses the app.
        let wasHidden = document.hidden;
        const onVisibility = () => {
            wasHidden = true;
        };
        document.addEventListener("visibilitychange", onVisibility);
        try {
            const result = await load;
            if (!wasHidden) pace.pageTook(performance.now() - start);
            return result;
        } finally {
            document.removeEventListener("visibilitychange", onVisibility);
        }
    }

    async function loadOlderMessages() {
        if (loadingOlder) return;
        // Context view paginates the jumped-to window; the live view paginates
        // the live timeline. Both share the scroll-preservation dance below.
        if (isContextView) {
            if (
                !contextWindow ||
                !contextWindowCanPaginate(contextWindow, false)
            )
                return;
        } else if (!canLoadMore(roomId)) {
            return;
        }
        loadingOlder = true;
        decryptedWhileLoading = false;
        // Capture the room we started paginating. MessageArea is one persistent
        // instance, so `room` can change while the load awaits; on a mismatch we
        // drop the result so room A's "no more history" verdict is never written
        // into room B (which would leave B un-paginatable) (F2).
        const rid = room.roomId;
        // Scroll preservation across a history prepend. The reference is a
        // message on screen (backfillReferenceRow); after prepending we nudge it back to the
        // viewport offset it held just before — a self-correcting form that lands
        // it right whether or not the browser's native scroll anchoring also
        // compensated (Chromium/Firefox do, WebKit doesn't). Do NOT replace this
        // with a "shift by the inserted height" calculation: where native
        // anchoring is active it already added that height, so shifting again
        // double-counts and flings the timeline (bit us 2026-08-18).
        //
        // CRUCIAL: capture the reference AFTER the async load resolves and right
        // BEFORE applying it to the DOM — not before the await. The load takes
        // ~100ms+, during which the user keeps scrolling; capturing up front and
        // pinning to it rewinds that in-flight scroll, which reads as a stutter
        // when history loads mid-scroll. Capturing post-load leaves only a
        // sub-frame gap, so the correction cancels the prepend and nothing else.
        let refId: string | undefined;
        let prevTop: number | undefined;
        const { buffer, page } = olderTarget();

        try {
            if (isContextView && contextWindow) {
                const limit = nextBackfillLimit(
                    buffer - rowsAboveViewport(),
                    contextBackRatio,
                    contextBackEmptyStreak,
                    page,
                );
                const prevCount = contextMessages?.length ?? 0;
                await timedPage(
                    paginateContextWindow(contextWindow, false, limit),
                );
                if (room.roomId !== rid) return;
                const next = getContextWindowEvents(contextWindow);
                const gained = Math.max(0, next.length - prevCount);
                contextBackRatio = updateVisibleRatio(
                    contextBackRatio,
                    gained,
                    limit,
                );
                contextBackEmptyStreak =
                    gained === 0 ? contextBackEmptyStreak + 1 : 0;
                if (contextMessages && sameEventList(next, contextMessages)) {
                    return;
                }
                const refEl = backfillReferenceRow();
                refId = (refEl as HTMLElement | null)?.dataset.eventId;
                prevTop = refEl?.getBoundingClientRect().top;
                contextMessages = next;
            } else {
                let hasMore: boolean;
                let eventsRequested: number;
                let usedJump = false;
                if (
                    shouldTryIndexJump(emptyStreak, settingsState.showAllEvents)
                ) {
                    const jump = await jumpBackwardViaIndex(
                        room,
                        lastIndexJumpTs ?? undefined,
                    );
                    if (room.roomId !== rid) return;
                    if (jump.targetTs !== null) lastIndexJumpTs = jump.targetTs;
                    if (jump.jumped) {
                        usedJump = true;
                        hasMore = jump.hasMore;
                        eventsRequested = 30;
                    } else {
                        eventsRequested = nextBackfillLimit(
                            buffer - rowsAboveViewport(),
                            visibleRatio,
                            emptyStreak,
                            page,
                        );
                        hasMore = await timedPage(
                            loadPreviousMessages(room, eventsRequested),
                        );
                        if (room.roomId !== rid) return;
                    }
                } else {
                    eventsRequested = nextBackfillLimit(
                        buffer - rowsAboveViewport(),
                        visibleRatio,
                        emptyStreak,
                        page,
                    );
                    hasMore = await timedPage(
                        loadPreviousMessages(room, eventsRequested),
                    );
                    if (room.roomId !== rid) return;
                }
                if (!hasMore) {
                    setCanLoadMore(rid, false);
                    retryHistoryAfterJoin(rid);
                }
                const events = getTimelineMessages(room);
                const current = getMessages(rid);
                const gained = Math.max(0, events.length - current.length);
                if (usedJump) {
                    if (gained > 0) {
                        emptyStreak = 0;
                        visibleRatio = updateVisibleRatio(
                            INITIAL_VISIBLE_RATIO,
                            gained,
                            eventsRequested,
                        );
                    } else {
                        emptyStreak += 1;
                    }
                } else {
                    visibleRatio = updateVisibleRatio(
                        visibleRatio,
                        gained,
                        eventsRequested,
                    );
                    emptyStreak = gained === 0 ? emptyStreak + 1 : 0;
                }
                // A page of only hidden events changes nothing on screen:
                // skip the write, which would re-derive every mounted row.
                if (sameEventList(events, current)) return;
                const refEl = backfillReferenceRow();
                refId = (refEl as HTMLElement | null)?.dataset.eventId;
                prevTop = refEl?.getBoundingClientRect().top;
                setMessages(rid, events);
            }

            await tick();
            if (room.roomId === rid && decryptedWhileLoading && isAtBottom) {
                scrollToBottom(false);
            } else if (
                room.roomId === rid &&
                scrollEl &&
                refId !== undefined &&
                prevTop !== undefined
            ) {
                const el = scrollEl.querySelector(`[data-event-id="${refId}"]`);
                // Native anchoring, or restoreScrollAnchor without it, usually
                // leaves nothing to fix; skip the no-op write, since any
                // programmatic scroll can cut off a running wheel or fling
                // animation. cancelShift avoids one where it can.
                const shift = el ? el.getBoundingClientRect().top - prevTop : 0;
                if (!nativeAnchoring && followsBottom()) {
                    scrollEl.scrollTop = scrollEl.scrollHeight;
                } else if (shift >= 1 || shift <= -1) {
                    cancelShift(shift);
                    captureScrollAnchor();
                }
            }
        } finally {
            // Only release the lock for our own room. On a mid-load switch the
            // room-switch effect already reset it for the new room; clearing it
            // unconditionally here would corrupt that room's in-flight load (F2).
            if (room.roomId === rid) {
                loadingOlder = false;
                // The reserve may have to go (that was the room's start) or
                // be set up, and no scroll event need follow.
                if (!nativeAnchoring) scheduleSettle();
            }
        }
    }

    const CONTEXT_FWD_MAX_EMPTY_STREAK = 6;

    // Extend a jumped-to context window towards newer messages as the user
    // scrolls down. Once the window reaches the live tail AND the user is at the
    // bottom, hand back to the live timeline seamlessly — keeping `windowKeys`
    // and scroll position aligned in a single tick.
    async function maybeLoadNewer() {
        if (loadingNewer || !isContextView || !contextWindow) return;
        const win = contextWindow;
        if (contextWindowCanPaginate(win, true)) {
            loadingNewer = true;
            let grew = false;
            let refId: string | undefined;
            let prevTop: number | undefined;
            try {
                const limit = nextBackfillLimit(
                    BACKFILL_BUFFER_ROWS - rowsBelowViewport(),
                    contextFwdRatio,
                    contextFwdEmptyStreak,
                );
                const prevList = contextMessages ?? [];
                const prevCount = prevList.length;
                grew = await holdPrefetchWhile(
                    paginateContextWindow(win, true, limit),
                );
                if (contextWindow !== win) return; // left the view mid-load
                const next = getContextWindowEvents(win);
                const gained = Math.max(0, next.length - prevCount);
                contextFwdRatio = updateVisibleRatio(
                    contextFwdRatio,
                    gained,
                    limit,
                );
                contextFwdEmptyStreak =
                    gained === 0 ? contextFwdEmptyStreak + 1 : 0;
                if (!contextMessages || !sameEventList(next, contextMessages)) {
                    // Capture post-load reference right before mutating contextMessages
                    // so top-eviction when TimelineWindow hits windowLimit is compensated.
                    const refEl = backfillReferenceRow();
                    refId = (refEl as HTMLElement | null)?.dataset.eventId;
                    prevTop = refEl?.getBoundingClientRect().top;

                    if (canWindow && windowKeys && next.length > 0) {
                        const prevTailKey =
                            prevCount > 0
                                ? rowKey(prevList[prevCount - 1])
                                : null;
                        const tailWasMounted =
                            prevTailKey !== null &&
                            windowKeys.last === prevTailKey;
                        const nextKeys = new Map<string, number>();
                        for (let k = 0; k < next.length; k++) {
                            nextKeys.set(rowKey(next[k]), k);
                        }
                        let firstIdx = nextKeys.get(windowKeys.first) ?? -1;
                        let lastIdx = nextKeys.get(windowKeys.last) ?? -1;
                        if (firstIdx < 0) {
                            const oldFirst = prevList.findIndex(
                                (e) => rowKey(e) === windowKeys!.first,
                            );
                            if (oldFirst >= 0) {
                                for (
                                    let k = oldFirst + 1;
                                    k < prevList.length;
                                    k++
                                ) {
                                    const found = nextKeys.get(
                                        rowKey(prevList[k]),
                                    );
                                    if (found !== undefined) {
                                        firstIdx = found;
                                        break;
                                    }
                                }
                            }
                        }
                        if (tailWasMounted && next.length > 0) {
                            const base = Math.max(0, firstIdx);
                            let wanted = base + INITIAL_WINDOW_ROWS + 80;
                            // While a jump or the unread divider is held in
                            // view, only what updateWindow surely keeps.
                            const heldId =
                                scrollTargetId ??
                                messages[dividerIndex]?.getId();
                            const heldIdx =
                                intervalId !== undefined && heldId
                                    ? next.findIndex(
                                          (e) => e.getId() === heldId,
                                      )
                                    : -1;
                            if (heldIdx >= 0 && scrollEl) {
                                const height = scrollEl.clientHeight;
                                const fit = Math.ceil(
                                    (height + windowMargin(height) / 2) /
                                        estimatedRowHeight(),
                                );
                                wanted = heldIdx + Math.max(tailRows, fit);
                            }
                            lastIdx = Math.min(
                                next.length - 1,
                                Math.max(lastIdx, wanted),
                            );
                        }
                        if (firstIdx >= 0 && lastIdx >= firstIdx) {
                            windowKeys = {
                                first: rowKey(next[firstIdx]),
                                last: rowKey(next[lastIdx]),
                            };
                        } else {
                            windowKeys = null;
                        }
                    }

                    contextMessages = next;
                }
            } finally {
                loadingNewer = false;
            }
            await tick();
            if (contextWindow !== win) return;
            if (refId && prevTop !== undefined && scrollEl) {
                const el = scrollEl.querySelector<HTMLElement>(
                    `[data-event-id="${CSS.escape(refId)}"]`,
                );
                const shift = el ? el.getBoundingClientRect().top - prevTop : 0;
                if (shift >= 1 || shift <= -1) scrollEl.scrollTop += shift;
            }
            if (scrollEl) {
                const { scrollTop, clientHeight, scrollHeight } = scrollEl;
                isAtBottom = isNearBottom(
                    scrollTop,
                    clientHeight,
                    scrollHeight,
                );
            }
            const canStillPaginate = contextWindowCanPaginate(win, true);
            if (
                canStillPaginate &&
                grew &&
                contextFwdEmptyStreak < CONTEXT_FWD_MAX_EMPTY_STREAK &&
                needsNewerMessages()
            ) {
                void maybeLoadNewer();
            } else if (
                !canStillPaginate &&
                isAtBottom &&
                intervalId === undefined
            ) {
                void rejoinLive(true);
            }
        } else if (isAtBottom && intervalId === undefined) {
            // Not while a jump's scroll-into-view loop is still pinning the
            // target: rejoining scrolls to the bottom and would yank it away.
            void rejoinLive(true);
        }
    }

    // Something new happened in this room while a context view is showing
    // (live message, sync caught up, timeline reset). The view ignores live
    // events, so a user parked near/at its bottom saw nothing new arrive — the
    // notification-tap case where newer messages never loaded. Page the window
    // forward / hand back to live as needed.
    function catchUpContextView() {
        if (!isContextView) return;
        // Measured, not the state: a jump scrolls without always updating it.
        isAtBottom = measureAtBottom();
        if (!isAtBottom && !needsNewerMessages()) return;
        void maybeLoadNewer();
    }

    // Leave context view and return to the live timeline. The banner's button
    // goes to the present. The automatic handoff (keepPosition) keeps the
    // visible message anchored at its viewport offset: if live only holds a
    // few events (sliding sync), backfill older live events in the background
    // first so swapping never wipes messages above the viewport.
    async function rejoinLive(keepPosition = false) {
        if (keepPosition) {
            const initialAnchor = visibleRowAnchors()[0] ?? null;
            if (!initialAnchor) {
                // An empty window has no row to anchor on and would never hand back.
                if (contextMessages?.length === 0) await rejoinLive();
                return;
            }
            const startWin = contextWindow;
            const rid = room.roomId;
            let live = getTimelineMessages(room);
            let hasAnchor = live.some(
                (e) => e.getId() === initialAnchor.eventId,
            );
            for (
                let tries = 0;
                !hasAnchor && canLoadMore(rid) && tries < 5;
                tries++
            ) {
                const loaded = await holdPrefetchWhile(
                    loadPreviousMessages(room, BACKFILL_MIN_EVENTS * 2),
                );
                if (room.roomId !== rid || contextWindow !== startWin) return;
                live = getTimelineMessages(room);
                hasAnchor = live.some(
                    (e) => e.getId() === initialAnchor.eventId,
                );
                if (!loaded) break;
            }
            const liveIds = new Set(live.map((e) => e.getId()));
            const anchor =
                visibleRowAnchors().find((a) => liveIds.has(a.eventId)) ?? null;
            // Swapping now would lose the reader's place: stay in the window.
            if (!anchor) return;
            // Not at the bottom of the live timeline until measured: a stale
            // true pins the swap to the bottom (stick, bottom anchor, rows).
            isAtBottom = false;
            const anchorIdx = live.findIndex(
                (e) => e.getId() === anchor.eventId,
            );
            if (canWindow && anchorIdx >= 0 && live.length > 0) {
                const w = windowAround(
                    anchorIdx,
                    live.length,
                    INITIAL_WINDOW_ROWS * 2,
                );
                windowKeys = {
                    first: rowKey(live[w.start]),
                    last: rowKey(live[w.end - 1]),
                };
            } else {
                windowKeys = null;
            }
            contextWindow = null;
            contextMessages = null;
            contextAtReadPosition = false;
            loadingNewer = false;
            resetContextBackfill();
            setMessages(roomId, live);
            await tick();
            const el =
                scrollEl?.querySelector<HTMLElement>(
                    `[data-event-id="${CSS.escape(anchor.eventId)}"]`,
                ) ?? (await revealRow(anchor.eventId));
            if (!el || !scrollEl) {
                scrollToBottom(true);
            } else {
                const shift = el.getBoundingClientRect().top - anchor.top;
                if (shift >= 1 || shift <= -1) scrollEl.scrollTop += shift;
                isAtBottom = measureAtBottom();
            }
            // Landing at the present from a window opened at the read position
            // reads the room; no scroll event follows to say so.
            if (isAtBottom && unreadMarkerEventId) markAsReadIfDisplayable();
            return;
        }
        const live = getTimelineMessages(room);
        contextWindow = null;
        contextMessages = null;
        contextAtReadPosition = false;
        loadingNewer = false;
        resetContextBackfill();
        windowKeys = null;
        setMessages(roomId, live);
        await tick();
        scrollToBottom(true);
        if (isAtBottom && unreadMarkerEventId) markAsReadIfDisplayable();
    }

    // Every message row at least partly on screen, top to bottom, with its
    // on-screen offset.
    function visibleRowAnchors(): { eventId: string; top: number }[] {
        if (!scrollEl) return [];
        const view = scrollEl.getBoundingClientRect();
        const out: { eventId: string; top: number }[] = [];
        for (const el of scrollEl.querySelectorAll<HTMLElement>(
            "[data-event-id]",
        )) {
            const rect = el.getBoundingClientRect();
            if (
                rect.bottom > view.top &&
                rect.top < view.bottom &&
                el.dataset.eventId
            )
                out.push({ eventId: el.dataset.eventId, top: rect.top });
        }
        return out;
    }

    function measureAtBottom(): boolean {
        if (!scrollEl) return isAtBottom;
        const { scrollTop, clientHeight, scrollHeight } = scrollEl;
        return isNearBottom(scrollTop, clientHeight, scrollHeight);
    }

    // Whether older history can still load: the live timeline's pagination
    // token, or the context window's backwards edge.
    function hasOlderToLoad(): boolean {
        return isContextView
            ? !!contextWindow && contextWindowCanPaginate(contextWindow, false)
            : canLoadMore(roomId);
    }

    // A context window holds 1000 events (TimelineWindow) and drops its newest
    // ones beyond that. Where few events show, a large buffer of rows would
    // push out the messages on screen, so it gets about half of them.
    const CONTEXT_EVENTS_AHEAD = 500;

    /** How many older messages to keep loaded right now, and how many the next
     *  page should add. */
    function olderTarget() {
        return pace.target(performance.now(), {
            metered: isMeteredConnection(),
            rowsLoaded: messages.length,
            maxBuffer: isContextView
                ? Math.floor(CONTEXT_EVENTS_AHEAD * contextBackRatio)
                : undefined,
        });
    }

    // Messages loaded above the viewport, i.e. what the user can scroll up
    // into without waiting.
    function rowsAboveViewport(): number {
        if (!scrollEl) return 0;
        // Rows before the window are all above it.
        return (
            rowWindow.start +
            countRowsAbove(
                scrollEl.querySelectorAll("[data-event-id]"),
                scrollEl.getBoundingClientRect().top,
            )
        );
    }

    function rowsBelowViewport(): number {
        if (!scrollEl) return 0;
        // Rows after the window are all below it.
        return (
            Math.max(0, messages.length - rowWindow.end) +
            countRowsBelow(
                scrollEl.querySelectorAll("[data-event-id]"),
                scrollEl.getBoundingClientRect().bottom,
            )
        );
    }

    function needsNewerMessages(): boolean {
        if (!scrollEl || !isContextView) return false;
        const { scrollTop, clientHeight, scrollHeight } = scrollEl;
        const distanceToBottom = scrollHeight - scrollTop - clientHeight;
        return (
            distanceToBottom < 1200 ||
            rowsBelowViewport() < BACKFILL_BUFFER_ROWS
        );
    }

    // Scrollback keeps going until a buffer of messages sits above the
    // viewport, not just until the top is off screen: in a room full of
    // joins the old rule stopped after a single visible message.
    function needsOlderMessages(): boolean {
        return (
            isTopSentinelNearViewport() ||
            rowsAboveViewport() < olderTarget().buffer
        );
    }

    // Returns whether the top sentinel is on/near screen — i.e. the user has
    // scrolled (almost) to the top, OR there aren't enough messages to make the
    // list scrollable so the top is permanently in view. Reads live geometry so
    // it's accurate mid-pagination.
    function isTopSentinelNearViewport(): boolean {
        if (!scrollEl || !topSentinelEl) return false;
        const rootRect = scrollEl.getBoundingClientRect();
        const sentRect = topSentinelEl.getBoundingClientRect();
        // Sentinel sits at the visual top; once enough older content loads above
        // it, its bottom edge moves well above the viewport top.
        return sentRect.bottom > rootRect.top - 400;
    }

    // Retry timer for a backfill that failed while the top was in view.
    let backfillRetryTimer: ReturnType<typeof setTimeout> | undefined;
    const BACKFILL_RETRY_MS = 3000;
    $effect(() => {
        roomId; // a pending retry belongs to the room it was scheduled in
        return () => {
            clearTimeout(backfillRetryTimer);
            clearTimeout(joinHistoryTimer);
        };
    });

    // A room joined over federation can report "start of history" before the
    // homeserver has fetched its older messages. For a room we joined in the
    // last couple of minutes, ask again (loadPreviousMessages re-checks from
    // the oldest event, rate-limited) instead of trusting that first answer.
    let joinHistoryTimer: ReturnType<typeof setTimeout> | undefined;
    const JOIN_HISTORY_WINDOW_MS = 120_000;
    const JOIN_HISTORY_RETRY_MS = 15_000;
    function retryHistoryAfterJoin(rid: string) {
        const myId = auth.userId;
        const joinedAt = myId
            ? room.getMember(myId)?.events.member?.getTs()
            : undefined;
        if (!joinedAt || Date.now() - joinedAt > JOIN_HISTORY_WINDOW_MS) return;
        clearTimeout(joinHistoryTimer);
        joinHistoryTimer = setTimeout(() => {
            if (room.roomId !== rid || isContextView) return;
            setCanLoadMore(rid, true);
            void backfillFromTop();
        }, JOIN_HISTORY_RETRY_MS);
    }

    // Keep paginating older history while the top is in view and the server still
    // has more. Covers both "scrolled to the top" and "too few messages to fill
    // the viewport". Driven by the IntersectionObserver and the explicit fill
    // points (room open, sync prepared, timeline reset).
    async function backfillFromTop() {
        // An opening room asks again once it has rows to fill above.
        if (rowsHeld || !backfillGate.tryEnter()) return;
        try {
            await tick();
            let guard = 0;
            while (
                !rowsHeld &&
                hasOlderToLoad() &&
                needsOlderMessages() &&
                guard++ < 50
            ) {
                await holdPrefetchWhile(loadOlderMessages());
                await tick();
            }
        } catch (err) {
            // A failed /messages (flaky network, app just resumed) used to
            // escape as an unhandled rejection and end the fill for good: the
            // sentinel was still intersecting, so the observer (which only
            // fires on a transition) never asked again and the top of the
            // room sat there with no spinner and no pagination. Retry.
            console.warn("Loading older messages failed; retrying:", err);
            clearTimeout(backfillRetryTimer);
            backfillRetryTimer = setTimeout(
                () => void backfillFromTop(),
                BACKFILL_RETRY_MS,
            );
        } finally {
            // A request arrived while we held the gate (typically this room's
            // own first fill, swallowed by the previous room's loop): serve it.
            if (backfillGate.exit()) void backfillFromTop();
        }
    }

    // Reliably trigger backfill when the visual top approaches (rootMargin
    // pre-fetches before the user hits the very top) or stays in view because the
    // list is too short to scroll. Re-created per room.
    $effect(() => {
        const root = scrollEl;
        const sentinel = topSentinelEl;
        roomId; // re-establish the observer when the room changes
        if (!root || !sentinel) return;
        const observer = new IntersectionObserver(
            (entries) => {
                if (entries.some((e) => e.isIntersecting)) backfillFromTop();
            },
            { root, rootMargin: "400px 0px 0px 0px" },
        );
        observer.observe(sentinel);
        return () => observer.disconnect();
    });

    // Keep the reading position pinned when timeline content grows AFTER it
    // rendered: a link-preview card mounting (DOM mutation) or media finishing
    // load (a `load` event, which doesn't bubble → capture phase). The restore
    // runs SYNCHRONOUSLY in the observer callback — a MutationObserver callback
    // is a microtask, so it fires after the growth but BEFORE the browser paints
    // the frame; correcting scrollTop there cancels the jump in the same frame
    // (deferring to requestAnimationFrame would let the shifted frame paint
    // first, so the user still sees it flick). restoreScrollAnchor no-ops unless
    // we're calmly reading history and the anchor actually moved, so this is
    // inert at the bottom, during backfill, and during a jump.
    // The top spacer also changes height without any row mounting (a new
    // message re-deriving it with a drifted estimate), so it is watched too.
    $effect(() => {
        const root = scrollEl;
        const spacer = topSpacerEl;
        roomId; // re-establish per room
        if (!root) return;
        const onMediaLoad = (e: Event) => {
            const t = e.target as HTMLElement | null;
            if (t && (t.tagName === "IMG" || t.tagName === "VIDEO"))
                restoreScrollAnchor();
        };
        const mo = new MutationObserver(restoreScrollAnchor);
        mo.observe(root, { childList: true, subtree: true });
        if (spacer)
            mo.observe(spacer, {
                attributes: true,
                attributeFilter: ["style"],
            });
        // A finger resting on the screen fires no scroll events but is still
        // scrolling: settling then would yank the view under it.
        const onTouchStart = () => {
            touching = true;
            onScrollInput();
            clearTimeout(settleTimer);
        };
        const onTouchEnd = (e: TouchEvent) => {
            if (e.touches.length > 0) return;
            touching = false;
            scheduleSettle();
        };
        root.addEventListener("load", onMediaLoad, true);
        // Passive, unlike Svelte's onwheel: a blocking wheel listener makes
        // Chromium wait for the main thread before scrolling each notch, so
        // scrolling stuttered whenever history or rows were loading.
        root.addEventListener("wheel", stopScrollIntoView, { passive: true });
        const scrollInputs = ["wheel", "pointerdown", "keydown"];
        for (const type of scrollInputs)
            root.addEventListener(type, onScrollInput, { passive: true });
        root.addEventListener("touchstart", onTouchStart, { passive: true });
        root.addEventListener("touchend", onTouchEnd, { passive: true });
        root.addEventListener("touchcancel", onTouchEnd, { passive: true });
        return () => {
            mo.disconnect();
            root.removeEventListener("load", onMediaLoad, true);
            root.removeEventListener("wheel", stopScrollIntoView);
            for (const type of scrollInputs)
                root.removeEventListener(type, onScrollInput);
            root.removeEventListener("touchstart", onTouchStart);
            root.removeEventListener("touchend", onTouchEnd);
            root.removeEventListener("touchcancel", onTouchEnd);
        };
    });

    // Images that scale with the chat have fractional heights, but scroll
    // positions are whole screen pixels. While the chat's width was dragged, the
    // lines below such an image wobbled by a pixel as the remainder changed. An
    // empty element above the timeline rounds up the height of everything above
    // the row that scroll anchoring holds in place.
    let pixelFillEl: HTMLDivElement | undefined = $state();

    function fillToWholePixel() {
        const anchor = nativeAnchorRow ?? bottomAnchorEl;
        if (!pixelFillEl || !anchor?.isConnected) return;
        const heightAbove =
            anchor.getBoundingClientRect().top -
            pixelFillEl.getBoundingClientRect().bottom;
        const screenPixels = heightAbove * window.devicePixelRatio;
        // layout rounds to 1/64 px, so allow for that much error
        const missing = Math.max(
            0,
            Math.ceil(screenPixels - 0.05) - screenPixels,
        );
        pixelFillEl.style.height = `${missing / window.devicePixelRatio}px`;
    }

    // Stay at the bottom while content grows under a user who is there. Native
    // `overflow-anchor` (the bottom anchor row) is meant to do this, but Chrome
    // never anchors a scroller sitting at offset 0: on entering a room the
    // scroll-to-bottom runs while the rows and image boxes are still mounting,
    // and if what has rendered by then fits the viewport, scrollTop stays 0 and
    // the view was left at the OLDEST rendered message once the rest grew in
    // (re-entering a room "scrolled it back up far"). A ResizeObserver on the
    // rows fires after layout and before paint, so the correction never shows.
    // Gated on isAtBottom, which onScroll keeps honest whenever the user scrolls.
    $effect(() => {
        const root = scrollEl;
        roomId; // re-establish per room
        if (!root || typeof ResizeObserver === "undefined") return;
        const stick = () => {
            fillToWholePixel();
            if (!followsBottom() || jumpingToEventId !== null) return;
            const gap = root.scrollHeight - root.scrollTop - root.clientHeight;
            if (gap >= 1) root.scrollTop = root.scrollHeight;
        };
        const ro = new ResizeObserver(stick);
        for (const child of root.children) {
            // resizing an observed element from its own observer would loop
            if (child !== pixelFillEl) ro.observe(child);
        }
        // Rows mount and unmount as the timeline changes: follow them.
        const mo = new MutationObserver((records) => {
            for (const r of records) {
                for (const n of r.addedNodes) {
                    if (n instanceof Element) ro.observe(n);
                }
                for (const n of r.removedNodes) {
                    if (n instanceof Element) ro.unobserve(n);
                }
            }
        });
        mo.observe(root, { childList: true });
        ro.observe(root);
        return () => {
            ro.disconnect();
            mo.disconnect();
        };
    });

    // Message grouping, date separators and the unread divider are pure
    // functions over the chronological list — see $lib/utils/timelineDisplay.
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<!-- Pinned left-to-right so the chat stays left of its side panels in every
     language; the chat and each panel get the UI direction back. -->
<div
    dir="ltr"
    class="flex flex-1 min-w-0 overflow-hidden relative pt-safe"
    ondragenter={onDragEnter}
    ondragleave={onDragLeave}
    ondragover={onDragOver}
    ondrop={onDrop}
    ontouchstart={(e) => {
        // A touch that begins in the composer (caret drag on iOS) belongs to
        // the field, never to the member/pinned drawers.
        if (!canStartLayoutSwipe(e.target)) {
            dragTarget = null;
            return;
        }
        dragTarget = e.target instanceof Element ? e.target : null;
        memberDragStart(e);
        pinnedDragStart(e);
    }}
>
    <!-- Drop overlay -->
    {#if isDragOver}
        <div
            class="absolute inset-0 z-50 pointer-events-none flex items-center justify-center"
        >
            <div
                class="absolute inset-2 rounded-lg border-2 border-dashed border-zam-accent bg-zam-accent/10"
            ></div>
            <div
                class="relative flex flex-col items-center gap-2 text-zam-accent"
            >
                <svg
                    class="w-12 h-12"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                >
                    <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="1.5"
                        d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
                    />
                </svg>
                <p class="text-lg font-semibold">
                    {t("messageArea.dropToAttach")}
                </p>
            </div>
        </div>
    {/if}

    <!-- Main chat area. `relative` makes it the containing block for the
         absolute overlays below (unread bar, jump pills), so they span only
         the chat column and not the side panels beside it. -->
    <div
        dir={uiDir}
        class="flex-1 flex flex-col min-w-0 overflow-hidden relative"
        data-chat-area
    >
        <!-- Room header -->
        <div
            data-zam-region="room-header"
            bind:clientWidth={headerWidth}
            class="h-12 flex items-center border-b border-zam-divider shadow-sm flex-shrink-0 {isMobile
                ? 'px-1'
                : 'px-4 gap-3'}"
        >
            {#if isMobile}
                <button
                    onclick={onMenuOpen}
                    class="icon-button relative {headerButton} flex-shrink-0"
                    title={t("common.openRoomList")}
                >
                    <svg
                        class="w-5 h-5"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path
                            d="M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z"
                        />
                    </svg>
                    <MenuAttentionDot class="top-2 end-2" />
                </button>
            {/if}
            {#if threadParentRoom}
                {@const parent = threadParentRoom}
                <button
                    onclick={() => navigateToRoom(parent.roomId)}
                    class="hidden sm:flex items-center gap-1 min-w-0 max-w-[30%] text-zam-textMuted hover:text-zam-textPrimary transition-colors"
                    title={t("bridgedThreads.goToParent", {
                        name: parent.name,
                    })}
                >
                    <ChannelTypeIcon
                        kind={channelIconKind(
                            (void roomsState.roomsTick,
                            bridgedChannel(parent.roomId))?.type,
                        )}
                        size={20}
                        class="flex-shrink-0"
                    />
                    <span class="font-semibold truncate"
                        >{@html renderPlainTextWithTwemoji(parent.name)}</span
                    >
                </button>
                <ChevronRight
                    size={16}
                    class="hidden sm:block text-zam-textMuted flex-shrink-0 rtl:-scale-x-100"
                />
            {/if}
            {#if dmPartner}
                <!-- A DM shows its partner's avatar with their presence dot,
                     like Discord's header. -->
                <!-- The avatar opens the partner's profile card like the name
                     beside it, which is the control keyboards and screen
                     readers use. -->
                <button
                    bind:this={dmAvatarEl}
                    type="button"
                    tabindex="-1"
                    aria-label={roomName}
                    onclick={onHeaderNameClick}
                    class="relative flex-shrink-0"
                >
                    <Avatar
                        src={getRoomAvatar(room)}
                        name={roomName}
                        id={dmPartner}
                        size={28}
                    />
                    <span
                        title={presenceLabel(dmState)}
                        class="absolute -bottom-0.5 -end-0.5 w-3 h-3 rounded-full border-2 border-zam-background {presenceDotClass(
                            presenceDot(dmState),
                        )}"
                    ></span>
                </button>
            {:else}
                <!-- The Classic room lists show room pictures, so the header
                     does too. -->
                <button
                    type="button"
                    tabindex="-1"
                    aria-label={roomName}
                    onclick={openRoomInfo}
                    class="icon-button flex-shrink-0 p-1 -m-1"
                >
                    {#if isClassicRoomList()}
                        <Avatar
                            src={headerAvatar}
                            name={roomName}
                            id={room.roomId}
                            size={28}
                        />
                    {:else}
                        <ChannelTypeIcon kind={headerIconKind} size={20} />
                    {/if}
                </button>
            {/if}
            <!-- The name keeps its natural width (flex: 0 1 auto) so it is shown
                 in full whenever it fits; the topic takes only the space left over
                 (flex: 1 1 0). The name truncates only when it alone does not fit,
                 and the header buttons never shrink, so the name cannot push them
                 off-screen. A DM adds its partner's status line under the name. -->
            <div
                class="flex-initial min-w-0 flex flex-col leading-tight {isMobile
                    ? 'ms-2'
                    : ''}"
            >
                <h2 class="min-w-0 font-semibold truncate">
                    <button
                        type="button"
                        onclick={onHeaderNameClick}
                        aria-haspopup="dialog"
                        title={hideDmName ? undefined : roomName}
                        class="block max-w-full truncate text-start text-zam-textPrimary hover:text-zam-textPrimary"
                    >
                        <span class={isDirectRoom ? "streamer-hide" : ""}
                            >{@html renderPlainTextWithTwemoji(roomName)}</span
                        >
                    </button>
                </h2>
                {#if dmPartner}
                    {@const subtitle = presenceSubtitle(
                        dmState,
                        dmPresence?.statusMsg,
                    )}
                    <p
                        class="text-xs text-zam-textMuted truncate"
                        title={subtitle}
                    >
                        {@html renderPlainTextWithTwemoji(subtitle)}
                    </p>
                {/if}
            </div>
            {#if roomEncrypted}
                <span
                    class="flex-shrink-0 text-zam-textMuted {isMobile
                        ? 'ms-2'
                        : ''}"
                    title={t("messageArea.encryptionEnabled")}
                    aria-label={t("messageArea.encryptionEnabled")}
                >
                    <Lock size={16} />
                </span>
            {/if}
            {#if topic}
                <div
                    class="w-px h-5 bg-zam-divider {isMobile ? 'mx-2.5' : ''}"
                ></div>
                <button
                    type="button"
                    onclick={openRoomInfo}
                    aria-haspopup="dialog"
                    title={topic}
                    class="text-sm text-zam-textMuted hover:text-zam-textPrimary truncate flex-1 basis-0 min-w-0 text-start"
                >
                    {topic}
                </button>
            {/if}
            {#if !topic}<div class="flex-1"></div>{/if}
            <!-- Start voice call button -->
            {#if startCallMode === "join"}
                {@const joining =
                    voiceCallState.joinPendingRoomId === room.roomId}
                <button
                    onclick={() => joinCall(room.roomId)}
                    disabled={voiceCallState.joinPendingRoomId !== null}
                    class="icon-button {headerButton} flex-shrink-0 {joining
                        ? 'animate-pulse'
                        : ''}"
                    title={joining
                        ? t("messageArea.joiningVoiceCall")
                        : t("messageArea.startVoiceCall")}
                    aria-label={joining
                        ? t("messageArea.joiningVoiceCall")
                        : t("messageArea.startVoiceCall")}
                >
                    <Phone size={20} />
                </button>
            {/if}
            <!-- Flip to the call view (peek without joining) -->
            {#if callCount > 0 || isVideoRoomView}
                <button
                    onclick={() => showCallView(room.roomId)}
                    class="icon-button {headerButton} flex-shrink-0"
                    title={t("messageArea.showCall")}
                    aria-label={t("messageArea.showCall")}
                >
                    <Maximize2 size={20} />
                </button>
            {/if}
            <!-- Search messages button -->
            {#if !searchState.unsupported}
                <button
                    use:jumpIntent={() => warmView(loadMessageSearchPanel)}
                    onclick={() => toggleSidebar("search")}
                    class="{headerButton} transition-colors flex-shrink-0 {showSearchPanel
                        ? 'text-zam-accent bg-zam-messageHover'
                        : 'text-zam-textMuted hover:text-zam-textPrimary hover:bg-hover'}"
                    title={t("messageArea.searchMessages")}
                >
                    <Search size={20} />
                </button>
            {/if}
            <!-- Threads, pinned, notifications and the member list are desktop
                 only; on mobile they live in the "⋯" sheet below so the room
                 name and topic are not starved by eight unshrinkable buttons. -->
            {#if !isMobile}
                {#if headerInlineKeys.has("threads")}
                    <!-- Threads list button -->
                    <button
                        use:jumpIntent={() => warmView(loadThreadsListPanel)}
                        onclick={() => toggleSidebar("threads")}
                        class="relative p-1.5 rounded transition-colors {showThreadsPanel
                            ? 'text-zam-accent bg-zam-messageHover'
                            : 'text-zam-textMuted hover:text-zam-textPrimary hover:bg-hover'}"
                        title={t("messageArea.threads")}
                        aria-label={t("messageArea.toggleThreadsList")}
                    >
                        <MessageSquareText size={20} />
                        {#if threadRollup.mentions > 0}
                            <PingBadge
                                count={threadRollup.mentions}
                                size="small"
                                class="absolute -top-1 -end-1 ring-2 ring-zam-backgroundSecondary"
                                title={t("messageArea.unreadThreadMentions")}
                            />
                        {:else if threadRollup.anyUnread}
                            <span
                                class="absolute top-0.5 end-0.5 w-2 h-2 rounded-full bg-zam-accent ring-2 ring-zam-backgroundSecondary"
                                title={t("messageArea.unreadThreads")}
                            ></span>
                        {/if}
                    </button>
                {/if}
                {#if headerInlineKeys.has("pinned")}
                    <!-- Pinned messages button -->
                    <button
                        use:jumpIntent={() => warmView(loadPinnedMessagesPanel)}
                        onclick={() => toggleSidebar("pinned")}
                        class="p-1.5 rounded transition-colors {showPinnedPanel
                            ? 'text-zam-accent bg-zam-messageHover'
                            : 'text-zam-textMuted hover:text-zam-textPrimary hover:bg-hover'}"
                        title={pinnedCount > 0
                            ? t("messageArea.pinnedMessagesCount", {
                                  count: pinnedCount,
                              })
                            : t("messageArea.pinnedMessages")}
                    >
                        <Pin size={20} />
                    </button>
                {/if}
                {#if headerInlineKeys.has("notifications")}
                    <!-- Notifications inbox button -->
                    <button
                        use:jumpIntent={() => warmView(loadNotificationsPanel)}
                        onclick={() => toggleSidebar("notifications")}
                        class="p-1.5 rounded transition-colors {showNotificationsPanel
                            ? 'text-zam-accent bg-zam-messageHover'
                            : 'text-zam-textMuted hover:text-zam-textPrimary hover:bg-hover'}"
                        title={t("messageArea.notificationsInbox")}
                    >
                        <Bell size={20} />
                    </button>
                {/if}
                {#if headerInlineKeys.has("media")}
                    <!-- Media and files browser -->
                    <button
                        use:jumpIntent={() => warmView(loadRoomMediaPanel)}
                        onclick={() => toggleSidebar("media")}
                        class="p-1.5 rounded transition-colors {showMediaPanel
                            ? 'text-zam-accent bg-zam-messageHover'
                            : 'text-zam-textMuted hover:text-zam-textPrimary hover:bg-hover'}"
                        title={t("messageArea.mediaAndFiles")}
                        aria-label={t("messageArea.mediaAndFiles")}
                    >
                        <Image size={20} />
                    </button>
                {/if}
                {#if headerInlineKeys.has("members")}
                    <!-- Toggle member list -->
                    <button
                        onclick={() => toggleSidebar("members")}
                        class="p-1.5 rounded transition-colors {showMemberList
                            ? 'text-zam-accent bg-zam-messageHover'
                            : 'text-zam-textMuted hover:text-zam-textPrimary hover:bg-hover'}"
                        title={t("messageArea.toggleMemberList")}
                    >
                        <Users size={20} />
                    </button>
                {/if}
                {#if headerInlineKeys.has("widgets")}
                    <!-- Room widgets (desktop only; mobile has a row in the "⋯" sheet) -->
                    <button
                        use:jumpIntent={() => warmView(loadWidgetsPanel)}
                        onclick={() => toggleSidebar("widgets")}
                        class="relative p-1.5 rounded transition-colors {showWidgetsPanel
                            ? 'text-zam-accent bg-zam-messageHover'
                            : 'text-zam-textMuted hover:text-zam-textPrimary hover:bg-hover'}"
                        title={widgetsButtonLabel}
                        aria-label={widgetsButtonLabel}
                    >
                        <LayoutGrid size={20} />
                        {#if liveGameCount > 0}
                            <span
                                class="absolute -top-0.5 -end-0.5 min-w-[16px] h-4 px-1 rounded-full bg-zam-accent text-white text-[10px] font-semibold leading-4 text-center"
                                >{liveGameCount}</span
                            >
                        {/if}
                    </button>
                {/if}
                {#each pluginHeaderBtns.filter( (b) => headerInlineKeys.has(b.key) ) as btn (btn.entryId)}
                    <button
                        onclick={() => openPluginHeaderPanel(btn)}
                        class="p-1.5 rounded transition-colors {activePluginPanelKey ===
                        btn.key
                            ? 'text-zam-accent bg-zam-messageHover'
                            : 'text-zam-textMuted hover:text-zam-textPrimary hover:bg-hover'}"
                        title={btn.label}
                        aria-label={btn.label}
                    >
                        {#if btn.icon}
                            <svg
                                class="w-5 h-5"
                                fill="currentColor"
                                viewBox="0 0 24 24"><path d={btn.icon} /></svg
                            >
                        {:else}
                            <span class="text-xs font-semibold"
                                >{btn.label.slice(0, 2)}</span
                            >
                        {/if}
                    </button>
                {/each}
            {/if}
            {#if showHeaderMore}
                <button
                    bind:this={moreButtonEl}
                    onclick={toggleOverflowMenu}
                    class="relative {headerButton} transition-colors flex-shrink-0 {overflowActive
                        ? 'text-zam-accent bg-zam-messageHover'
                        : 'text-zam-textMuted hover:text-zam-textPrimary hover:bg-hover'}"
                    title={t("messageArea.more")}
                    aria-label={moreButtonLabel}
                    aria-haspopup="menu"
                    aria-expanded={overflowOpen}
                >
                    <MoreHorizontal size={20} />
                    {#if moreLiveGames > 0}
                        <span
                            class="absolute {isMobile
                                ? 'bottom-2.5 end-2.5'
                                : 'bottom-0.5 end-0.5'} w-2 h-2 rounded-full bg-zam-accent ring-2 ring-zam-backgroundSecondary"
                        ></span>
                    {/if}
                    <!-- Only while the threads button is folded away; otherwise
                         it badges itself. -->
                    {#if headerHiddenKeys.has("threads") && threadRollup.mentions > 0}
                        <PingBadge
                            count={threadRollup.mentions}
                            size="small"
                            class="absolute {isMobile
                                ? 'top-1 end-1'
                                : '-top-1 -end-1'} ring-2 ring-zam-backgroundSecondary"
                            title={t("messageArea.unreadThreadMentions")}
                        />
                    {:else if headerHiddenKeys.has("threads") && threadRollup.anyUnread}
                        <span
                            class="absolute {isMobile
                                ? 'top-2.5 end-2.5'
                                : 'top-0.5 end-0.5'} w-2 h-2 rounded-full bg-zam-accent ring-2 ring-zam-backgroundSecondary"
                            title={t("messageArea.unreadThreads")}
                        ></span>
                    {/if}
                </button>
            {/if}
        </div>

        <ActiveCallBanner {room} />
        <LiveLocationBanner {room} />

        <!-- Messages scrollable area. aria-live="off" is load-bearing: role="log"
             implies aria-live="polite", and backfill replaces the whole messages
             array, so an implicit live region would re-announce the entire
             visible history on every scroll-up. Arrivals are announced by the
             dedicated sr-only region after this container instead. -->
        <div
            bind:this={scrollEl}
            data-zam-region="timeline"
            onscroll={onScroll}
            ontouchstart={stopScrollIntoView}
            role="log"
            aria-label={t("messageArea.messageTimeline")}
            aria-live="off"
            class="chat-behind-box overflow-y-auto overflow-x-hidden flex flex-1 flex-col *:[overflow-anchor:none]"
            style:overflow-anchor={nativeAnchoring ? undefined : "none"}
        >
            <!-- Pushes a short timeline down so it hugs the composer, like
                 flex-col-reverse used to. -->
            <div bind:this={pixelFillEl} class="mt-auto flex-shrink-0"></div>

            <!-- Backfill sentinel at the visual top (= oldest-loaded edge).
                 The IntersectionObserver watches it to load older history —
                 for both the live timeline and a jumped-to context window. -->
            <div
                bind:this={topSentinelEl}
                class="h-px w-full flex-shrink-0"
            ></div>

            <!-- Older history may still load: shown until the room's start is
                 reached, so an unloaded top is never mistaken for it -->
            {#if rowsHeld ? showOpenSkeleton : historyEdgeState === "loading" && messages.length === 0}
                <!-- Nothing to show yet: the shape of a conversation, not a
                     spinner over an empty pane. -->
                <div
                    role="status"
                    aria-label={t("messageArea.loadingHistory")}
                    class="flex-1 min-h-0 overflow-hidden flex flex-col justify-end"
                >
                    <SkeletonRows variant="message" count={24} />
                </div>
            {:else if historyEdgeState === "loading" && !rowsHeld}
                <div class="flex justify-center py-4">
                    <div
                        class="w-6 h-6 border-2 border-zam-accent border-t-transparent rounded-full animate-spin"
                        role="status"
                        aria-label={t("messageArea.loadingHistory")}
                    ></div>
                </div>
            {/if}

            <!-- Chat start, shown only once the room's m.room.create is loaded -->
            {#if rowsHeld}
                <!-- Comes with the rows. -->
            {:else if historyEdgeState === "start" && isDirectRoom}
                <div class="px-4 pb-4">
                    <div class="mb-4">
                        <Avatar
                            src={getRoomAvatar(room)}
                            name={roomName}
                            id={room.roomId}
                            size={64}
                        />
                    </div>
                    <h3 class="text-2xl font-bold text-zam-textPrimary mb-1">
                        <span class="streamer-hide"
                            >{@html renderPlainTextWithTwemoji(roomName)}</span
                        >
                    </h3>
                    <p class="text-zam-textMuted streamer-hide">
                        {@html renderPlainTextWithTwemoji(
                            t("messageArea.dmStart", { name: roomName }),
                        )}
                    </p>
                </div>
            {:else if historyEdgeState === "start"}
                <div class="px-4 pb-4">
                    <div
                        class="w-16 h-16 rounded-full bg-zam-accent flex items-center justify-center mb-4"
                    >
                        <span class="text-3xl font-bold text-white">#</span>
                    </div>
                    <h3 class="text-2xl font-bold text-zam-textPrimary mb-1">
                        {t(
                            "messageArea.welcomeTo",
                        )}{@html renderPlainTextWithTwemoji(roomName)}!
                    </h3>
                    <p class="text-zam-textMuted">
                        {t(
                            "messageArea.thisIsTheBeginningOfThe",
                        )}{@html renderPlainTextWithTwemoji(roomName)}
                        {t("messageArea.room")}
                    </p>
                </div>
            {/if}

            <!-- Message list (chronological: DOM order matches visual order,
                 so selection and copy across messages behave natively) -->
            <!-- Stands in for the rows before the window (see rowWindow). -->
            <div
                bind:this={topSpacerEl}
                class="flex-shrink-0"
                style:height="{spacerHeights.top}px"
            >
                {#if !nativeAnchoring && rowWindow.start === 0 && historyEdgeState === "loading" && messages.length > 0}
                    <!-- Scrolled past what has loaded, into the reserve. -->
                    <div class="sticky top-1/2 flex justify-center">
                        <div
                            class="w-6 h-6 border-2 border-zam-accent border-t-transparent rounded-full animate-spin"
                        ></div>
                    </div>
                {/if}
            </div>
            {#each messages.slice(rowWindow.start, rowWindow.end) as event, j (timelineKey(event))}
                {@const i = rowWindow.start + j}
                {@const sepTs = dateSeparatorLabel(messages, i)}
                {@const receipts =
                    receiptsByEvent?.get(event.getId() ?? "") ?? NO_RECEIPTS}
                {@const hidden = hiddenBlocks[i]}
                {@const unreadHere = i === dividerIndex}
                {@const anchorHere = unreadHere && unreadMarkerEventId !== null}
                <!-- One box per row, measured for the spacers. It carries the
                     unread divider's anchoring: a child can't opt back in
                     under a parent that opted out. -->
                <div
                    data-row-index={i}
                    use:measureRow={rowKey(event)}
                    class="flex-shrink-0{anchorHere
                        ? ' ![overflow-anchor:auto]'
                        : ''}"
                >
                    {#if sepTs !== null}
                        <div class="flex items-center gap-4 px-4 my-4">
                            <div class="flex-1 h-px bg-zam-divider"></div>
                            <span
                                class="text-xs font-semibold text-zam-textMuted"
                                >{daySeparator(sepTs)}</span
                            >
                            <div class="flex-1 h-px bg-zam-divider"></div>
                        </div>
                    {/if}
                    {#if unreadHere}
                        <div
                            data-unread-divider
                            class="flex items-center gap-3 px-4 my-2{anchorHere
                                ? ' ![overflow-anchor:auto]'
                                : ''}"
                        >
                            <div class="flex-1 h-px bg-zam-danger/60"></div>
                            <span
                                class="text-xs font-semibold text-zam-danger uppercase tracking-wide"
                                >{t("messageArea.newMessages")}</span
                            >
                            <div class="flex-1 h-px bg-zam-danger/60"></div>
                        </div>
                    {/if}
                    {#if hidden?.start === i}
                        <HiddenMessagesHeader
                            reason={hidden.reason}
                            count={hidden.ids.length}
                            open={hidden.open}
                            onToggle={() =>
                                setHiddenShown(hidden.ids, !hidden.open)}
                        />
                    {/if}
                    {#if isRawDebugEvent(event)}
                        <DebugEventItem {event} />
                    {:else if hidden && !hidden.open}
                        <!-- Lets a jump find a collapsed message. -->
                        <div data-collapsed-event-id={event.getId()}></div>
                    {:else if event.getType() === "m.room.member"}
                        <MembershipLine {event} {room} />
                    {:else}
                        <MessageItem
                            {event}
                            {room}
                            showHeader={shouldShowHeader(messages, i) ||
                                hidden?.start === i}
                            timelineEvents={messages}
                            timelineIndex={i}
                            onReply={(e) => {
                                replyToEvent = e;
                            }}
                            jumpToReply={scrollToMessage}
                            onOpenThread={openThread}
                            onStartEdit={(ev) => (editEvent = ev)}
                            isBeingEdited={!!editEvent &&
                                editEvent.getId() === event.getId()}
                            {receipts}
                            mentionHighlight={highlightedIds.has(event.getId())}
                            callSummary={callSummaries.get(
                                event.getId() ?? "",
                            ) ?? null}
                        />
                    {/if}
                </div>
            {/each}
            <!-- Stands in for the rows after the window. -->
            <div
                class="flex-shrink-0"
                style:height="{spacerHeights.bottom}px"
            ></div>

            {#if isContextView && loadingNewer}
                <div class="flex justify-center py-3 flex-shrink-0">
                    <div
                        class="w-5 h-5 border-2 border-zam-accent border-t-transparent rounded-full animate-spin"
                        role="status"
                        aria-label={t("messageArea.loadingHistory")}
                    ></div>
                </div>
            {/if}

            <!-- Room upgrade tombstone banner. Comes with the rows. -->
            {#if tombstone && !rowsHeld}
                <div
                    class="mx-4 mt-2 mb-4 p-3 rounded-lg bg-zam-backgroundTertiary border border-zam-warning flex items-center gap-3"
                >
                    <svg
                        class="w-5 h-5 text-zam-warning flex-shrink-0"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                        ><path
                            d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"
                        /></svg
                    >
                    <div class="flex-1 min-w-0">
                        <p class="text-sm font-semibold text-zam-textPrimary">
                            {t("messageArea.thisRoomHasBeenUpgraded")}
                        </p>
                        <p class="text-xs text-zam-textMuted truncate">
                            {tombstone.body}
                        </p>
                    </div>
                    <button
                        onclick={joinUpgrade}
                        disabled={joiningUpgrade}
                        class="button button-primary flex-shrink-0"
                    >
                        {replacementAlreadyJoined
                            ? t("messageArea.goToNewRoom")
                            : joiningUpgrade
                              ? t("common.joining")
                              : t("messageArea.joinNewRoom")}
                    </button>
                </div>
            {/if}

            <!-- Bottom anchor: when the user is at the bottom, native scroll
                 anchoring pins the view to it so growing content sticks. -->
            <div
                bind:this={bottomAnchorEl}
                class="{!unreadMarkerEventId && stickToBottom
                    ? '![overflow-anchor:auto] '
                    : ''}h-px flex-shrink-0"
            ></div>
        </div>

        <!-- Polite announcer for arriving messages. A sibling of the timeline,
             never a child: a live region inside role="log" is announced twice.
             Debounced upstream so a burst is one utterance. -->
        <div
            class="sr-only"
            role="status"
            aria-live="polite"
            aria-atomic="true"
        >
            {announcement}
        </div>

        <!-- Scroll to bottom button. Hidden while a composer suggestion list is
             open so it doesn't fight the autocomplete for the same space. -->
        {#if !isAtBottom && (!isContextView || unreadSummary || contextAtReadPosition) && messages.length > 0 && !composerAutocompleteOpen}
            <div
                class="absolute start-0 end-0 flex justify-center z-20 pointer-events-none"
                style="bottom: {composerHeight + 12}px;"
            >
                <button
                    onpointerdown={(e) => e.preventDefault()}
                    onclick={() =>
                        isContextView ? void rejoinLive() : goToBottom(false)}
                    class="pointer-events-auto bg-zam-backgroundSecondary hover:bg-hover text-zam-textPrimary px-3 py-1.5 rounded-full shadow-lg text-sm font-medium border border-zam-divider transition-colors flex items-center gap-1.5"
                >
                    <svg
                        class="w-4 h-4"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path
                            d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z"
                        />
                    </svg>
                    {t("messageArea.jumpToPresent")}
                </button>
            </div>
        {/if}

        <!-- Searching for unloaded message indicator -->
        {#if jumpingToEventId}
            <div
                class="absolute start-0 end-0 flex justify-center z-20 pointer-events-none"
                style="bottom: {composerHeight + 12}px;"
            >
                <div
                    class="bg-zam-backgroundSecondary text-zam-textMuted px-3 py-1.5 rounded-full shadow-lg text-sm border border-zam-divider flex items-center gap-2"
                >
                    <div
                        class="w-3.5 h-3.5 border-2 border-zam-accent border-t-transparent rounded-full animate-spin"
                    ></div>
                    {t("messageArea.searchingForMessage")}
                </div>
            </div>
        {/if}

        <!-- Unread bar: how much arrived since last visit, with a jump back to
             the divider and a way to dismiss it without scrolling down. -->
        {#if unreadSummary}
            <div
                class="absolute top-12 start-0 end-0 mx-4 z-20 flex items-stretch rounded-b-lg overflow-hidden shadow-lg bg-zam-accent text-white text-sm font-semibold"
            >
                <button
                    onpointerdown={(e) => e.preventDefault()}
                    onclick={() => interfaceState.jumpToUnread?.()}
                    class="flex-1 min-w-0 text-start px-3 py-1 hover:bg-white/10 truncate"
                    >{t(unreadSummary.key, unreadSummary.params)}</button
                >
                <button
                    onpointerdown={(e) => e.preventDefault()}
                    onclick={markAsRead}
                    class="flex-shrink-0 px-3 py-1 hover:bg-white/10 flex items-center gap-1"
                >
                    {t("messageArea.markAsRead")}
                    <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"
                        ><path
                            d="M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"
                        /></svg
                    >
                </button>
            </div>
        {/if}

        <!-- Context view banner (the unread bar stands in for it while a room
             is opened at the read position) -->
        {#if isContextView && !unreadSummary && !contextAtReadPosition}
            <div
                class="absolute top-12 start-0 end-0 flex justify-center z-20 pointer-events-none"
            >
                <div
                    class="pointer-events-auto bg-zam-warning/20 text-zam-warning px-3 py-1.5 rounded-full shadow-lg text-sm border border-zam-warning/40 flex items-center gap-2"
                >
                    <svg
                        class="w-3.5 h-3.5 flex-shrink-0"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                        ><path
                            d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"
                        /></svg
                    >
                    {t("messageArea.viewingMessageContext")}
                    <button
                        onclick={() => rejoinLive()}
                        class="ms-1 underline hover:no-underline"
                        >{t("messageArea.returnToLive")}</button
                    >
                </div>
            </div>
        {/if}

        <!-- Message input. With the "Floating message box" setting it is over
             the end of the timeline: only what it draws covers messages, and
             taps beside it reach them. Wrapped so its rendered height can be
             measured and the floating pills above can be offset to clear it.
             A room sync has not delivered yet still gets the real composer:
             plain text sent there waits in the outbox until the room
             arrives. -->
        <div
            bind:clientHeight={composerHeight}
            use:toastDock
            use:floatOverChat={{
                chat: () => scrollEl,
                floats: () => settingsState.floatingComposer,
                isPaused: () =>
                    jumpingToEventId !== null || intervalId !== undefined,
            }}
            class="flex-shrink-0 floating:absolute floating:bottom-0 floating:start-0 floating:end-0 floating:z-20 floating:pointer-events-none"
        >
            {#if selectionOn}
                <MessageSelectionBar {room} />
            {/if}
            <div class:hidden={selectionOn}>
                <MessageInput
                    bind:this={messageInputEl}
                    bind:autocompleteOpen={composerAutocompleteOpen}
                    {roomId}
                    roomName={hideDmName
                        ? "•••"
                        : roomLabel(roomName, isDirectRoom)}
                    {room}
                    {replyToEvent}
                    {editEvent}
                    onCancelEdit={() => {
                        editEvent = null;
                    }}
                    {scrollEl}
                    keepScrollOnSend={isContextView}
                    onSnapToBottom={() => goToBottom(true)}
                    onPageScroll={onScrollInput}
                    onCancelReply={() => {
                        replyToEvent = null;
                    }}
                    onRestoreReply={(eventId) => {
                        replyToEvent ??= findEventById(room, eventId);
                    }}
                    onRequestEditLast={requestEditLastMessage}
                    onSedEdit={(cmd) =>
                        sedEditLastMessage(room, messages, auth.userId, cmd)}
                    onThreadCreated={openThread}
                />
            </div>
        </div>
    </div>

    <!-- Debug panel (toggleDebug keybind, Ctrl+Alt+Shift+D by default) -->
    <div class="contents" dir={uiDir}>
        {#if interfaceState.debugOpen}
            {#await loadDebugPanel() then { default: DebugPanel }}
                <DebugPanel {room} />
            {/await}
        {/if}

        <!-- User profile card (opened from the member list or a message header) -->
        <UserProfileCard {room} />

        <!-- Right panel (pinned or notifications inbox) -->
        {#if isMobile && showWidgetsPanel}
            <!-- Widgets take the whole room view on mobile: the 280px drawer
                 below is too narrow for a widget. -->
            <div
                class="absolute inset-0 z-40 flex flex-col pt-safe pb-safe bg-zam-backgroundSecondary"
            >
                {#await loadWidgetsPanel() then { default: WidgetsPanel }}
                    <WidgetsPanel {room} onClose={closeSidebar} />
                {/await}
            </div>
        {:else if isMobile}
            <!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
            <!-- Backdrop and edge shadow are written per frame by drawerFrame.ts. -->
            <div
                bind:this={pinnedBackdropEl}
                class="absolute inset-0 z-30 bg-black will-change-[opacity]"
                style:opacity={pinnedBackdropRest}
                style:pointer-events={isPinnedDragging || pinnedTranslate === 0
                    ? "auto"
                    : "none"}
                onclick={() => {
                    if (!isPinnedDragging) closeSidebar();
                }}
            ></div>
            <div
                bind:this={pinnedEl}
                class="absolute inset-y-0 right-0 z-40 pt-safe pb-safe bg-zam-backgroundSecondary will-change-transform"
                style:width="{PINNED_WIDTH}px"
                style:transform="translateX({pinnedTranslate * DIR}px)"
                data-drawer-motion={pinnedDrawerMotion ?? undefined}
                inert={pinnedInert}
                aria-hidden={pinnedInert ? "true" : undefined}
            >
                {#if displayedRightPanel === "notifications"}
                    {#await loadNotificationsPanel() then { default: NotificationsPanel }}
                        <NotificationsPanel
                            onClose={closeSidebar}
                            onJumpTo={(_rid, eid) => scrollToMessage(eid)}
                        />
                    {/await}
                {:else if displayedRightPanel === "search"}
                    {#await loadMessageSearchPanel() then { default: MessageSearchPanel }}
                        <MessageSearchPanel
                            {room}
                            onClose={closeSidebar}
                            onJumpTo={scrollToMessage}
                        />
                    {/await}
                {:else if displayedRightPanel === "threads"}
                    {#await loadThreadsListPanel() then { default: ThreadsListPanel }}
                        <ThreadsListPanel
                            {room}
                            onClose={closeSidebar}
                            onOpenThread={openThread}
                        />
                    {/await}
                {:else if displayedRightPanel === "media"}
                    {#await loadRoomMediaPanel() then { default: RoomMediaPanel }}
                        <RoomMediaPanel
                            {room}
                            onClose={closeSidebar}
                            onJumpTo={scrollToMessage}
                        />
                    {/await}
                {:else if displayedRightPanel === "pinned"}
                    {#await loadPinnedMessagesPanel() then { default: PinnedMessagesPanel }}
                        <PinnedMessagesPanel
                            {room}
                            onClose={closeSidebar}
                            onJumpTo={scrollToMessage}
                        />
                    {/await}
                {/if}
                <!-- Edge shadow, outside the drawer box and in its layer. It is
                     invisible at rest and faded in by the frame writes, so the
                     moving drawer itself never repaints for it. -->
                <div
                    bind:this={pinnedShadowEl}
                    class="pointer-events-none absolute inset-y-0 right-full w-6 will-change-[opacity]"
                    style="background: linear-gradient(to left, rgba(0,0,0,0.45), rgba(0,0,0,0));"
                ></div>
            </div>
        {:else if showNotificationsPanel}
            {#await loadNotificationsPanel() then { default: NotificationsPanel }}
                <NotificationsPanel
                    onClose={closeSidebar}
                    onJumpTo={(_rid, eid) => scrollToMessage(eid)}
                />
            {/await}
        {:else if showSearchPanel}
            {#await loadMessageSearchPanel() then { default: MessageSearchPanel }}
                <MessageSearchPanel
                    {room}
                    onClose={closeSidebar}
                    onJumpTo={scrollToMessage}
                />
            {/await}
        {:else if showThreadsPanel}
            {#await loadThreadsListPanel() then { default: ThreadsListPanel }}
                <ThreadsListPanel
                    {room}
                    onClose={closeSidebar}
                    onOpenThread={openThread}
                />
            {/await}
        {:else if showMediaPanel}
            {#await loadRoomMediaPanel() then { default: RoomMediaPanel }}
                <RoomMediaPanel
                    {room}
                    onClose={closeSidebar}
                    onJumpTo={scrollToMessage}
                />
            {/await}
        {:else if showWidgetsPanel}
            {#await loadWidgetsPanel() then { default: WidgetsPanel }}
                <WidgetsPanel {room} onClose={closeSidebar} />
            {/await}
        {:else if showPinnedPanel}
            {#await loadPinnedMessagesPanel() then { default: PinnedMessagesPanel }}
                <PinnedMessagesPanel
                    {room}
                    onClose={closeSidebar}
                    onJumpTo={scrollToMessage}
                />
            {/await}
        {/if}

        <!-- Member list sidebar (animated overlay on mobile, inline on desktop) -->
        {#if isMobile}
            <!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
            <!-- Backdrop and edge shadow are written per frame by drawerFrame.ts. -->
            <div
                bind:this={memberBackdropEl}
                class="absolute inset-0 z-30 bg-black will-change-[opacity]"
                style:opacity={memberBackdropRest}
                style:pointer-events={isMemberDragging || memberTranslate === 0
                    ? "auto"
                    : "none"}
                onclick={() => {
                    if (!isMemberDragging) closeSidebar();
                }}
            ></div>
            <div
                bind:this={memberEl}
                class="absolute inset-y-0 right-0 z-40 pt-safe pb-safe bg-zam-backgroundSecondary will-change-transform"
                style:width="{MEMBER_WIDTH}px"
                style:transform="translateX({memberTranslate * DIR}px)"
                data-drawer-motion={memberDrawerMotion ?? undefined}
                inert={memberInert}
                aria-hidden={memberInert ? "true" : undefined}
            >
                <!-- visible: false while closed, so the roster is not built for a
                     drawer nobody can see. It turns true when a drag or open starts
                     and stays true through the close slide. -->
                <MemberList {room} visible={!memberInert} />
                <!-- Edge shadow, outside the drawer box and in its layer (see the
                     pinned panel). -->
                <div
                    bind:this={memberShadowEl}
                    class="pointer-events-none absolute inset-y-0 right-full w-6 will-change-[opacity]"
                    style="background: linear-gradient(to left, rgba(0,0,0,0.45), rgba(0,0,0,0));"
                ></div>
            </div>
        {:else if showMemberList}
            <MemberList {room} />
        {/if}

        <!-- Plugin room-header panel (single sidebar slot). Additive: no inbound
         rendering touched. Title is escaped text; body is the plugin's own DOM
         mounted via pluginMount (cleanup runs on unmount/close/supersede). -->
        {#if pluginPanel.current}
            {@const panel = pluginPanel.current}
            {#if isMobile}
                <div
                    class="absolute inset-0 z-40 flex flex-col pt-safe pb-safe bg-zam-background"
                >
                    <div
                        class="flex items-center justify-between px-4 h-12 flex-shrink-0 border-b border-zam-divider"
                    >
                        <span
                            class="font-semibold text-zam-textPrimary truncate"
                            >{panel.title}</span
                        >
                        <button
                            onclick={closeSidebar}
                            class="icon-button p-1.5"
                            aria-label={t("messageArea.closePanel")}
                        >
                            <X size={20} />
                        </button>
                    </div>
                    {#key panel.key}
                        <div
                            class="flex-1 overflow-y-auto"
                            use:pluginMount={panel.render}
                        ></div>
                    {/key}
                </div>
            {:else}
                <div
                    class="w-80 flex-shrink-0 flex flex-col border-l border-zam-divider bg-zam-backgroundSecondary"
                >
                    <div
                        class="flex items-center justify-between px-4 h-12 flex-shrink-0 border-b border-zam-divider"
                    >
                        <span
                            class="font-semibold text-zam-textPrimary truncate"
                            >{panel.title}</span
                        >
                        <button
                            onclick={closeSidebar}
                            class="icon-button p-1.5"
                            aria-label={t("messageArea.closePanel")}
                        >
                            <X size={20} />
                        </button>
                    </div>
                    {#key panel.key}
                        <div
                            class="flex-1 overflow-y-auto"
                            use:pluginMount={panel.render}
                        ></div>
                    {/key}
                </div>
            {/if}
        {/if}

        <!-- Thread panel. Mobile: always fullscreen over the timeline (the w-80
         side sheet was unusably cramped). Desktop: side panel by default,
         with an expand toggle that swaps it to fullscreen. -->
        {#if threadRootId}
            {#if isMobile}
                <div
                    transition:pageSlide|global
                    class="absolute inset-0 z-40 pt-safe bg-zam-background page-above"
                >
                    <ThreadPanel
                        bind:this={threadPanelEl}
                        {room}
                        rootEventId={threadRootId}
                        jumpToEventId={threadJumpEventId}
                        onJumped={() => (threadJumpEventId = null)}
                        onClose={closeThread}
                        fullscreen
                    />
                </div>
            {:else if threadFullscreen}
                <div class="absolute inset-0 z-30 pt-safe bg-zam-background">
                    <ThreadPanel
                        bind:this={threadPanelEl}
                        {room}
                        rootEventId={threadRootId}
                        jumpToEventId={threadJumpEventId}
                        onJumped={() => (threadJumpEventId = null)}
                        onClose={closeThread}
                        fullscreen
                        onToggleFullscreen={() =>
                            (threadFullscreen = !threadFullscreen)}
                    />
                </div>
            {:else}
                <ThreadPanel
                    bind:this={threadPanelEl}
                    {room}
                    rootEventId={threadRootId}
                    jumpToEventId={threadJumpEventId}
                    onJumped={() => (threadJumpEventId = null)}
                    onClose={closeThread}
                    onToggleFullscreen={() =>
                        (threadFullscreen = !threadFullscreen)}
                />
            {/if}
        {/if}
    </div>
</div>

{#if showHeaderMore && overflowOpen}
    <RoomHeaderOverflowMenu
        anchor={isMobile ? null : moreButtonEl}
        keys={isMobile ? undefined : headerHiddenKeys}
        activeSidebar={interfaceState.sidebar}
        threadMentions={threadRollup.mentions}
        threadAnyUnread={threadRollup.anyUnread}
        {pinnedCount}
        {hasWidgets}
        liveGames={liveGameCount}
        pluginRows={pluginOverflowRows}
        onChoose={chooseOverflowItem}
        onChoosePlugin={choosePluginOverflow}
        onOpenSettings={isMobile && onOpenRoomSettings
            ? () => onOpenRoomSettings(room)
            : undefined}
        onClose={closeModal}
    />
{/if}

{#if topicOpen}
    <RoomInfoPopup
        {room}
        {roomName}
        {topic}
        iconKind={headerIconKind}
        {isMobile}
        onOpenSettings={onOpenRoomSettings
            ? () => onOpenRoomSettings(room)
            : undefined}
        onClose={closeModal}
        onShare={shareRoomAddress}
    />
{/if}

{#if shareText !== null && interfaceState.modal === "forward-message"}
    {#await import("$lib/components/messages/ForwardMessageDialog.svelte") then { default: ForwardMessageDialog }}
        <ForwardMessageDialog text={shareText} />
    {/await}
{/if}

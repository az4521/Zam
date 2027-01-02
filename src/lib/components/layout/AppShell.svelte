<script module>
    import {
        hiddenSender,
        initSoftIgnore,
    } from "$lib/stores/softIgnore.svelte";
    import { watchKeyboard } from "$lib/stores/keyboard.svelte";
    let handledLaunchDeepLink: string | null = null;
</script>

<script lang="ts">
    import { policyErrorText } from "$lib/utils/policyRejection";
    import { localeInfo, t } from "$lib/i18n";
    import { fitAboveKeyboard } from "$lib/actions/fitAboveKeyboard";
    import { onMount, untrack } from "svelte";
    import { motionOK } from "$lib/utils/motionPreference";
    import { startGameQuiet } from "$lib/gameQuiet";
    import { isSilentZamEvent } from "$lib/utils/silentZamEvents";
    import { targetCanScrollHoriz } from "$lib/utils/scrollHoriz";
    import { canStartLayoutSwipe } from "$lib/utils/gestureTarget";
    import { bootMark } from "$lib/utils/bootTiming";
    import {
        forgetLaunchPicture,
        launchPageReady,
        launchPictureAvailable,
        setLaunchPictureAllowed,
        startLaunchPicture,
    } from "$lib/launchPicture";
    import {
        firstScreenShown,
        launchPictureAllowed,
    } from "$lib/utils/launchPicture";
    // Modal-only components are fetched on first open. The promise is cached
    // so reopening does not re-enter the loader; a failed load is retried.
    function lazy<T>(load: () => Promise<T>): () => Promise<T> {
        let pending: Promise<T> | null = null;
        return () =>
            (pending ??= load().catch((e) => {
                pending = null;
                throw e;
            }));
    }

    const loadAppSettings = lazy(
        () => import("$lib/components/layout/AppSettings.svelte"),
    );
    const loadRoomSettings = lazy(
        () => import("$lib/components/layout/RoomSettings.svelte"),
    );
    const loadVerificationModal = lazy(
        () => import("$lib/components/layout/VerificationModal.svelte"),
    );
    const loadEncryptionSetupDialog = lazy(
        () => import("$lib/components/layout/EncryptionSetupDialog.svelte"),
    );
    const loadInviteModal = lazy(
        () => import("$lib/components/layout/InviteModal.svelte"),
    );
    const loadCreatePollDialog = lazy(
        () => import("$lib/components/messages/CreatePollDialog.svelte"),
    );
    const loadCreatePackImageDialog = lazy(
        () => import("$lib/components/layout/CreatePackImageDialog.svelte"),
    );
    const loadGameInviteDialog = lazy(
        () => import("$lib/components/messages/GameInviteDialog.svelte"),
    );
    const loadShareLocationDialog = lazy(
        () => import("$lib/components/messages/ShareLocationDialog.svelte"),
    );
    const loadShareTargetSheet = lazy(
        () => import("$lib/components/messages/ShareTargetSheet.svelte"),
    );
    const loadAddWidgetDialog = lazy(
        () => import("$lib/components/layout/AddWidgetDialog.svelte"),
    );
    const loadWidgetLaunchAddDialog = lazy(
        () => import("$lib/components/layout/WidgetLaunchAddDialog.svelte"),
    );
    // After a widget is added, show the widgets panel so the new one is visible.
    // A no-op when it is already open (the add came from the panel itself).
    function showWidgetsSidebar() {
        if (interfaceState.sidebar !== "widgets")
            openSidebar("widgets", () => {});
    }
    const loadWhatsNewModal = lazy(
        () => import("$lib/components/layout/WhatsNewModal.svelte"),
    );
    const loadDraftDmView = lazy(
        () => import("$lib/components/layout/DraftDmView.svelte"),
    );
    const loadCallView = lazy(
        () => import("$lib/components/layout/CallView.svelte"),
    );
    const loadMessageSearchPanel = lazy(
        () => import("$lib/components/layout/MessageSearchPanel.svelte"),
    );
    const loadInboxPanel = lazy(
        () => import("$lib/components/layout/InboxPanel.svelte"),
    );
    const loadSpaceLandingPanel = lazy(
        () => import("./SpaceLandingPanel.svelte"),
    );
    const loadRoomlessNotifications = lazy(
        () => import("./RoomlessNotifications.svelte"),
    );
    const loadHomeLandingPanel = lazy(
        () => import("./HomeLandingPanel.svelte"),
    );
    const loadQuickSwitcher = lazy(
        () => import("$lib/components/layout/QuickSwitcher.svelte"),
    );
    const loadKeyboardShortcutsDialog = lazy(
        () => import("$lib/components/keybinds/KeyboardShortcutsDialog.svelte"),
    );
    const loadPluginPopoverHost = lazy(
        () => import("$lib/components/plugins/PluginPopoverHost.svelte"),
    );
    const loadCallPipOverlay = lazy(
        () => import("$lib/components/layout/CallPipOverlay.svelte"),
    );

    import SpaceSidebar from "$lib/components/layout/SpaceSidebar.svelte";
    import RoomList from "$lib/components/layout/RoomList.svelte";
    import ProfileFooter from "$lib/components/layout/ProfileFooter.svelte";
    import ReconnectPill from "$lib/components/layout/ReconnectPill.svelte";
    import MessageArea from "$lib/components/layout/MessageArea.svelte";
    import IncomingCallCard from "$lib/components/layout/IncomingCallCard.svelte";
    import CallPoppedOutNotice from "$lib/components/layout/CallPoppedOutNotice.svelte";
    import {
        callPopoutState,
        watchCallPopout,
    } from "$lib/stores/callPopout.svelte";
    import {
        onboardingState,
        openEncryptionSetup,
        takeAfterVerification,
        takeFreshSignIn,
    } from "$lib/stores/onboarding.svelte";
    import VerificationRequestCard from "$lib/components/layout/VerificationRequestCard.svelte";
    import ErrorToasts from "$lib/components/ui/ErrorToasts.svelte";
    import StickerDragOverlay from "$lib/components/messages/StickerDragOverlay.svelte";
    import {
        cancelStickerDrag,
        stickerDragState,
    } from "$lib/stores/stickerDrag.svelte";
    import { requestPersistentStorage } from "$lib/utils/persistentStorage";
    import ScreenSharePicker from "$lib/components/layout/ScreenSharePicker.svelte";
    import JoinConsentDialog from "$lib/components/layout/JoinConsentDialog.svelte";
    import MeshConsentDialog from "$lib/components/layout/MeshConsentDialog.svelte";
    import PluginOverlayHost from "$lib/components/plugins/PluginOverlayHost.svelte";
    import QuickActions from "$lib/components/layout/QuickActions.svelte";
    import {
        handleHoldKey,
        handleHoldMouse,
        handleKeybindDown,
        handleNavMouse,
        recordRoomVisit,
        releaseAllHolds,
        setKeybindHost,
    } from "$lib/keybinds/runner";
    import {
        connectGlobalHotkeys,
        holdsOutliveBlur,
        syncGlobalHotkeys,
    } from "$lib/keybinds/desktopHotkeys.svelte";

    import {
        auth,
        clearSession,
        loadStoredSession,
    } from "$lib/stores/auth.svelte";
    import {
        roomsState,
        setActiveSpace,
        navigateToRoom,
        isPendingInvite,
        showInviteInbox,
        bumpUnreadTick,
        reloadLastLocationFromStorage,
        resolvePendingSurface,
        resolveLandingSurface,
        refreshPinnedRooms,
    } from "$lib/stores/rooms.svelte";
    import { bumpReactionTick } from "$lib/stores/messages.svelte";
    import {
        interfaceState,
        openModal,
        closeModal,
        closeSidebar,
        closeSubPage,
        closeSheet,
        closeThreadPanel,
        trackViewport,
        openAppSettingsTab,
        openSidebar,
        closeGlobalSearch,
    } from "$lib/stores/interface.svelte";
    import { messageSelection } from "$lib/stores/messageSelection.svelte";
    import { joinConsentState } from "$lib/stores/joinConsent.svelte";
    import { meshConsentState } from "$lib/stores/meshConsent.svelte";
    import { inviteDialogState } from "$lib/stores/inviteDialog.svelte";
    import { pollDialogState } from "$lib/stores/pollDialog.svelte";
    import { packImageCreatorState } from "$lib/stores/packImageCreator.svelte";
    import { gameInviteDialogState } from "$lib/stores/gameInviteDialog.svelte";
    import { locationDialogState } from "$lib/stores/locationDialog.svelte";
    import {
        shareInboxState,
        receiveShare,
    } from "$lib/stores/shareInbox.svelte";
    import { consumeWebShareStash } from "$lib/utils/webShareStash";
    import {
        nativeStagedFileToFile,
        type NativeStagedFile,
    } from "$lib/utils/nativeSharedFile";
    import {
        takeQuickReplyStashes,
        deleteQuickReplyStash,
    } from "$lib/utils/notifReplyStash";
    import {
        savePendingRoute,
        takePendingRoute,
    } from "$lib/utils/pendingNotificationRoute";
    import { switchToAccount } from "$lib/stores/accountSwitch";
    import { syncServiceWorkerAccounts } from "$lib/swAccounts";
    import {
        settleTokenRefreshes,
        startInactiveAccountRefresher,
    } from "$lib/inactiveAccountTokens";
    import {
        startInactiveAccountNotifier,
        type AccountNotice,
    } from "$lib/inactiveAccountNotifier";
    import { restoreComposerText } from "$lib/stores/composerDrafts.svelte";
    import { composerThreadKey } from "$lib/utils/threadContent";
    import { initFavourites } from "$lib/stores/favourites.svelte";
    import { initPrivateAccountData } from "$lib/matrix/privateAccountData.svelte";
    import { initRecentEmoji } from "$lib/stores/recentEmoji.svelte";
    import { initCustomizationSync } from "$lib/stores/customizationSync.svelte";
    import { installThemeFontLoader } from "$lib/matrix/themeFont";
    import { installInitialsShift } from "$lib/utils/initialsShift";
    import { initIgnoredUsers } from "$lib/stores/ignoredUsers.svelte";
    import { initInviteBlocking } from "$lib/stores/inviteBlocking.svelte";
    import { initPresence } from "$lib/stores/presence.svelte";
    import { initLiveLocation } from "$lib/stores/liveLocation.svelte";
    import { initOutbox } from "$lib/stores/outbox.svelte";
    import { registerMediaPreviewSubscribers } from "$lib/stores/mediaPreview.svelte";
    import { initBackgroundRelease } from "$lib/backgroundRelease";
    import { initHistoryTrim, noteOpenRoom } from "$lib/historyTrim";
    import {
        initPlugins,
        emitPluginNotification,
    } from "$lib/plugins/pluginBoot";
    import { pluginRegistry } from "$lib/stores/plugins.svelte";
    import {
        resolveShortcut,
        eventToChord,
    } from "$lib/plugins/pluginShortcuts";
    import {
        voiceCallState,
        initVoiceCall,
        leaveCall,
        joinCall,
    } from "$lib/stores/voiceCall.svelte";
    import { callPipState } from "$lib/stores/callPip.svelte";
    import {
        incomingCallsState,
        initIncomingCalls,
        declineIncomingCall,
        silenceIncomingCall,
    } from "$lib/stores/incomingCalls.svelte";
    import {
        verificationState,
        initVerification,
    } from "$lib/stores/verification.svelte";
    import {
        reloadAccountSettings,
        setActiveSessionGraceMs,
        settingsState,
        notificationBodyHidden,
        setStreamerMode,
        getLastSeenVersion,
        setLastSeenVersion,
    } from "$lib/stores/settings.svelte";
    import {
        isDesktopUpdater,
        desktopSetAutoDownload,
        desktopBundleReady,
    } from "$lib/desktopUpdater";
    import { APP_VERSION } from "$lib/update";
    import { webBundleReady, webBundleSetAuto } from "$lib/androidWebBundle";
    import { isDesktopTray, setMinimizeToTray } from "$lib/desktopTray";
    import {
        clearRichPresenceForSignOut,
        startRichPresence,
    } from "$lib/stores/richPresence.svelte";
    import { installDesktopSaveImage } from "$lib/desktopContextMenu";
    import { installDesktopMessageMenu } from "$lib/desktopMessageMenu";
    import { mirrorReceiptPrivacy } from "$lib/receiptPrivacySync";
    import { watchVideoPlayback } from "$lib/utils/videoPlaybackWatch";
    import { initUpdateWatch } from "$lib/stores/updateBanner.svelte";
    import UpdateBanner from "$lib/components/layout/UpdateBanner.svelte";
    import UpdateToastWatch from "$lib/components/layout/UpdateToastWatch.svelte";
    import IdentityChangeBanner from "$lib/components/layout/IdentityChangeBanner.svelte";
    import PwaIntegration from "$lib/components/layout/PwaIntegration.svelte";
    import { checkRoomIdentities } from "$lib/matrix/crypto";
    import {
        markNotification,
        clearReadNotifications,
        reloadNotificationsFromStorage,
        getNotificationCount,
        queueNotificationForget,
        notificationsState,
    } from "$lib/stores/notifications.svelte";
    import { queueRedactedForget } from "$lib/matrix/roomListCache";
    import {
        accountsState,
        updateAccountProfile,
    } from "$lib/stores/accounts.svelte";
    import {
        sessionHealthState,
        resetSyncStoreFallback,
    } from "$lib/stores/sessionHealth.svelte";
    import { showErrorToast, showToast } from "$lib/stores/toasts.svelte";
    import {
        getRoomClassification,
        getRoomsInSpace,
        isRoomListLoading,
        onSpaceListingsChanged,
        warmSpaceListings,
        getSpaceLayout,
        getPinnedRooms,
        getSpaceChildSignature,
        fetchSpaceHierarchy,
        getCachedHierarchy,
        scheduleJoinedRoomsReconcile,
        setSlidingSyncActiveRoom,
        getRoom,
        getLiveRoom,
        getRoomDisplayName,
        getThreadName,
        getMemberName,
        fetchSingleEvent,
        findEventById,
        getDMPartnerId,
        logout,
        onRoomUpdate,
        watchServerNotices,
        onAccountData,
        onLocalEchoUpdated,
        onThreadNameChange,
        onPermissionStateChanged,
        onMentionGroupsChanged,
        onThreadSummaryChange,
        clearReadThreadCounts,
        onTimelineEvent,
        onAnyReceiptEvent,
        onAnyReceiptsLoaded,
        isRoomReceiptsLoaded,
        onMarkedUnreadChange,
        getClient,
        acceptInvite,
        rejectInvite,
        lookupInvite,
        settleDeclinedInvite,
        getOwnUserId,
        isInitialSyncComplete,
        clearServiceWorkerAuth,
        fetchOwnProfile,
        watchOwnServerProfile,
        mxcToHttp,
        onThreadReplyEvent,
        onDecryptedTimelineEvent,
        onMissedLiveEvent,
        onLiveCustomEvent,
        isThreadParticipant,
        getEventThreadRootId,
        getOwnDeviceId,
        publishActiveSession,
        getActiveSessionHeartbeat,
        updateServiceWorkerNotificationPrivacy,
        updateServiceWorkerRingEnabled,
        clearServiceWorkerNotifications,
        closeReadServiceWorkerNotifications,
        ensureCallNotifyPushRule,
        ensureThreadNamePushRule,
        ensureStickerAttachmentPushRule,
        onStickerAttachmentEvent,
        ensureEncryptedMentionRules,
        sendNotificationQuickReply,
        resolveQuickReplyThreadRoot,
        markRoomAsRead,
        onReadReceiptConfirmed,
        markRoomLaunchedUnread,
        startEventIndex,
        startPeerSearch,
        type ActiveSessionHeartbeat,
    } from "$lib/matrix/client";
    import { startRoomPrefetch } from "$lib/stores/roomPrefetch.svelte";
    import {
        shouldNotifyDecrypted,
        isAlreadyReadEvent,
        isTooOldToAlert,
        createBoundedIdSet,
    } from "$lib/utils/notifyDecrypted";
    import {
        customEventSuffix,
        isCustomNotifyType,
        shouldNotifyCustomEvent,
    } from "$lib/utils/customEventNotify";
    import {
        ACTIVE_SESSION_KEY,
        IDLE_LIMIT_MS,
        heartbeatIntervalFor,
        isDeviceInUse,
        normalizeGraceMs,
        shouldSuppressForActiveDevice,
        shouldWriteHeartbeat,
    } from "$lib/utils/activeSession";
    import { getLastInputTs, noteUserInput } from "$lib/utils/userActivity";
    import { sameOrder } from "$lib/utils/roomClassification";
    import {
        HIERARCHY_TTL_MS,
        HIERARCHY_FAILURE_BACKOFF_MS,
        hierarchyKey,
        shouldFetchHierarchy,
        hierarchyResultAction,
    } from "$lib/utils/hierarchyRefresh";
    import { updateFaviconBadge } from "$lib/utils/faviconBadge";
    import { restoreAppWindow } from "$lib/utils/restoreWindow";
    import {
        ROOM_LIST_WIDTH_KEY,
        ROOM_LIST_MIN_W,
        roomListMaxWidth,
        clampRoomListWidth as clampRoomListWidthFor,
        loadRoomListWidth,
    } from "$lib/utils/roomListWidth";
    import {
        isUndecryptedEvent,
        previewForEvent,
    } from "$lib/utils/encryptionState";
    import { displayContent } from "$lib/utils/displayContent";
    import { quotedText, replyTargetId } from "$lib/utils/replyQuote";
    import { quoteLabels } from "$lib/utils/quoteLabels";
    import { notificationBody } from "$lib/utils/notificationPrivacy";
    import { isHiddenHistoryPlaceholder } from "$lib/utils/hiddenHistory";
    import { whenHiddenEditArrives } from "$lib/utils/hiddenHistoryWait";
    import { playPing } from "$lib/audio/soundEffects";
    import {
        type NativeNotificationHandle,
        flashTaskbar,
        setTrayUnread,
        shouldAlertDesktop,
        showNativeNotification,
    } from "$lib/utils/desktopAlert";
    import { shouldNotifyThreadEvent } from "$lib/utils/threadNotify";
    import { isOffCanvasClosed } from "$lib/utils/drawerInert";
    import { decideDrawerSnap, MAX_SNAP_MS } from "$lib/utils/drawerSnap";
    import { SwipeVelocity } from "$lib/utils/swipeVelocity";
    import {
        blurEditableFocus,
        createDrawerFrame,
        DRAG_SLOP_PX,
        type DrawerFrame,
    } from "$lib/utils/drawerFrame";
    import {
        notificationsToClose,
        appendPostedEventId,
        type PostedNotificationEntry,
    } from "$lib/utils/notificationDismiss";
    import { consumeNativeDeclines } from "$lib/declinedInvites";
    import { decideNotificationRoute } from "$lib/utils/notificationRouting";
    import { parseDeepLinkHash } from "$lib/utils/deepLinkHash";
    import {
        onDesktopPushMessage,
        onDesktopPushOpen,
        onDesktopPushReply,
    } from "$lib/desktopPush";
    import { shouldShowWhatsNew } from "$lib/utils/changelog";
    import {
        registerNotificationSurface,
        clearAllNotificationSurfaces,
    } from "$lib/utils/notificationSurfaces";
    import type { Room, MatrixEvent } from "matrix-js-sdk";
    import {
        initPush,
        unregisterPush,
        clearDeliveredNativeNotifications,
        dismissNativeRoomNotifications,
    } from "$lib/push";
    import {
        initWebPush,
        readWebPushState,
        teardownWebPush,
        webPushDelivers,
        isIosHomeScreenApp,
    } from "$lib/webPush";
    import {
        syncNativeAccounts,
        syncNativeSession,
        clearNativeSession,
        syncNativeNotificationPrivacy,
        syncNativeRingEnabled,
    } from "$lib/nativeSession";
    import { onNativeCallEvent } from "$lib/nativeCall";
    import {
        onNativeNotificationTap,
        startPushDecryptResponder,
        takePendingNativeTap,
        type NotificationReplyOutcome,
    } from "$lib/pushDecrypt";
    import type { NativeNotificationTap } from "$lib/utils/nativeNotificationTap";
    import { Capacitor } from "@capacitor/core";
    import { App } from "@capacitor/app";
    import {
        parseZamDeepLinkUrl,
        resolveZamDeepLink,
    } from "$lib/utils/iosSideloadPush";
    import { getPwaPushTags, refreshPwaPushTags } from "$lib/iosSideloadPush";
    import { isSlidingSyncEnabled } from "$lib/matrix/slidingSyncPref";

    // Room shown in the RoomSettings modal (covers both room and space settings).
    let settingsRoom = $state<Room | null>(null);

    // One-time "What's New" popup on version change
    let showWhatsNew = $state(false);
    // The version recorded before this update, where the popup's notes start.
    let whatsNewSince = $state<string | null>(null);

    function dismissWhatsNew() {
        showWhatsNew = false;
        setLastSeenVersion(APP_VERSION);
    }

    function openAppSettings() {
        openModal("app-settings", () => {});
    }
    function openRoomSettings(r: Room) {
        // Claim first — a same-id handover runs the outgoing close, which nulls settingsRoom.
        openModal("room-settings", () => (settingsRoom = null));
        settingsRoom = r;
    }

    // Desktop room-list width (px), user-resizable from its right edge and
    // persisted per browser. The space rail beside it stays a fixed 4.5rem.
    const roomListMaxW = () => roomListMaxWidth(window.innerWidth);
    const clampRoomListWidth = (w: number) =>
        clampRoomListWidthFor(w, window.innerWidth);
    let roomListWidth = $state(loadRoomListWidth(window.innerWidth));
    function saveRoomListWidth() {
        try {
            localStorage.setItem(ROOM_LIST_WIDTH_KEY, String(roomListWidth));
        } catch {
            // Private-mode localStorage can throw; the width still applies.
        }
    }
    function startRoomListResize(e: PointerEvent) {
        if (e.button !== 0) return;
        e.preventDefault();
        const grip = e.currentTarget as HTMLElement;
        grip.setPointerCapture(e.pointerId);
        const startX = e.clientX;
        const startW = roomListWidth;
        const move = (ev: PointerEvent) => {
            roomListWidth = clampRoomListWidth(startW + ev.clientX - startX);
        };
        const up = () => {
            grip.removeEventListener("pointermove", move);
            grip.removeEventListener("pointerup", up);
            grip.removeEventListener("pointercancel", up);
            saveRoomListWidth();
        };
        grip.addEventListener("pointermove", move);
        grip.addEventListener("pointerup", up);
        grip.addEventListener("pointercancel", up);
    }
    function onRoomListResizeKey(e: KeyboardEvent) {
        const step = e.shiftKey ? 96 : 24;
        if (e.key === "ArrowLeft")
            roomListWidth = clampRoomListWidth(roomListWidth - step);
        else if (e.key === "ArrowRight")
            roomListWidth = clampRoomListWidth(roomListWidth + step);
        else return;
        e.preventDefault();
        saveRoomListWidth();
    }

    // Animated drawer drag (mobile)
    // The drawer is 19.5rem (4.5rem SpaceSidebar + 15rem RoomList), so its pixel
    // width follows the app text scale (audit UX-05). Seed it from the root font
    // size so the first closed park is already off screen; `bind:offsetWidth` on
    // the drawer keeps it current when the text scale changes.
    const initialDrawerWidth =
        19.5 *
        (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16);
    let drawerWidth = $state(initialDrawerWidth);
    // The panel arrangement is pinned left-to-right in every language (see
    // the `dir="ltr"` shell below), so the drawer always slides in from the
    // left; only panel *contents* follow the UI direction.
    const DIR = 1;
    const uiDir = localeInfo().dir;
    const DRAWER_EASE = "cubic-bezier(0.2, 0, 0, 1)";
    // Rest position. Written when a drag is recognised and when it settles,
    // never per move: during a drag the DOM is driven by `drawerFrame` directly.
    let drawerTranslate = $state(-initialDrawerWidth);
    // Set while a drag is recognised; drives `data-drawer-motion`.
    let isDragging = $state(false);
    // "dragging" while the finger moves it, "settling" while it animates, and
    // absent at rest. Plugins hold media still on this attribute.
    let drawerMotion: "dragging" | "settling" | null = $state(null);
    // Inert while closed (A11Y-02). Opening turns it off at once; closing turns
    // it on only when the slide has finished, so a tap during the settle cannot
    // fall through to the backdrop and close a drawer that is opening.
    let leftInert = $state(true);
    let dragStartX = 0;
    let dragBaseTranslate = 0;
    let dragSlopDx = 0;
    // Whether the current drag began with the drawer open. Decides the snap-back
    // target; the position it continues from is read when the drag is recognised.
    let dragStartOpen = false;

    let drawerEl: HTMLElement | undefined = $state();
    let drawerBackdropEl: HTMLElement | undefined = $state();
    let drawerShadowEl: HTMLElement | undefined = $state();
    let drawerFrame: DrawerFrame | null = null;

    // Velocity sampling for flick detection (px/ms; + = opening).
    // Windowed, not last-sample: see swipeVelocity.ts.
    const dragVelocity = new SwipeVelocity();

    // The frame owns the DOM writes for the elements it is bound to; it is
    // rebuilt if the mobile drawer is unmounted and mounted again.
    $effect(() => {
        const drawer = drawerEl;
        const backdrop = drawerBackdropEl;
        const shadow = drawerShadowEl;
        if (!drawer || !backdrop || !shadow) return;
        const frame = untrack(() =>
            createDrawerFrame({
                drawer,
                backdrop,
                shadow,
                width: () => drawerWidth,
                initial: untrack(() => drawerTranslate),
            }),
        );
        drawerFrame = frame;
        return () => {
            frame.destroy();
            if (drawerFrame === frame) drawerFrame = null;
        };
    });

    /**
     * Animate the drawer to `target` (0 open, -width closed). Opening makes it
     * interactive at once; closing blocks it only after the slide ends.
     */
    function settleLeft(target: number, durationMs: number) {
        if (target === 0) leftInert = false;
        drawerTranslate = target;
        drawerMotion = "settling";
        if (!drawerFrame) {
            drawerMotion = null;
            leftInert = isOffCanvasClosed(target, -drawerWidth);
            return;
        }
        drawerFrame.settle(target, {
            durationMs: motionOK() ? durationMs : 0,
            easing: DRAWER_EASE,
            onDone: () => {
                drawerMotion = null;
                leftInert = isOffCanvasClosed(target, -drawerWidth);
            },
        });
    }

    // Keep translate in sync when state changes programmatically (hamburger, etc.).
    // A release has already settled the drawer, so this is a no-op for it.
    $effect(() => {
        const open = interfaceState.leftOpen;
        untrack(() => {
            if (isDragging) return;
            settleLeft(open ? 0 : -drawerWidth, MAX_SNAP_MS);
        });
    });

    // A width change at rest (text scale, or the first measurement differing from
    // the seed) re-parks a closed drawer at once: no animation, and it stays inert.
    $effect(() => {
        const width = drawerWidth;
        untrack(() => {
            if (isDragging || interfaceState.leftOpen) return;
            settleLeft(-width, 0);
        });
    });

    const leftBackdropRest = $derived(drawerTranslate === 0 ? 0.5 : 0);

    let dragPending = false; // touch down, direction not yet determined
    let dragStartY = 0;
    let dragTarget: Element | null = null; // element the touch began on

    function drawerDragMove(e: TouchEvent) {
        if (!dragPending && !isDragging) return;
        // A sticker drag starts mid-touch (after the hold in the picker), so a
        // touch the drawer already armed on must be given up the moment it
        // turns into one; a drawer already moving snaps back.
        if (stickerDragState.active) {
            dragPending = false;
            cleanupDocListeners();
            if (isDragging) {
                isDragging = false;
                settleLeft(dragStartOpen ? 0 : -drawerWidth, MAX_SNAP_MS);
            }
            return;
        }
        const touch = e.touches[0];
        const rawDx = touch.clientX - dragStartX;
        const dx = rawDx * DIR;
        const dy = touch.clientY - dragStartY;
        // Sample from touchstart on, so a short swipe's early movement counts.
        dragVelocity.add(e.timeStamp, touch.clientX);

        if (dragPending) {
            if (Math.abs(dx) < DRAG_SLOP_PX && Math.abs(dy) < DRAG_SLOP_PX)
                return;
            if (Math.abs(dy) > Math.abs(dx)) {
                // Primarily vertical — cancel
                dragPending = false;
                cleanupDocListeners();
                return;
            }
            // Horizontal gesture that began inside a scrollable code block /
            // table — let it scroll natively instead of opening the drawer.
            if (targetCanScrollHoriz(dragTarget, rawDx)) {
                dragPending = false;
                cleanupDocListeners();
                return;
            }
            const openingGesture = dx > 0 && !interfaceState.leftOpen;
            const closingGesture = dx < 0 && interfaceState.leftOpen;
            if (!openingGesture && !closingGesture) {
                dragPending = false;
                cleanupDocListeners();
                return;
            }
            dragPending = false;
            isDragging = true;
            drawerMotion = "dragging";
            // The slop is already past the finger. A settle still running is frozen
            // where it is, and the drag continues from that place.
            dragSlopDx = dx > 0 ? DRAG_SLOP_PX : -DRAG_SLOP_PX;
            if (openingGesture) leftInert = false;
            dragBaseTranslate = drawerFrame?.beginDrag() ?? dragBaseTranslate;
            blurEditableFocus();
        }

        if (isDragging) {
            e.preventDefault();
            drawerFrame?.move(
                Math.min(
                    0,
                    Math.max(-drawerWidth, dragBaseTranslate + dx - dragSlopDx),
                ),
            );
        }
    }

    function drawerDragEnd(e: TouchEvent) {
        dragPending = false;
        cleanupDocListeners();
        if (!isDragging) return;
        isDragging = false;
        // The release decision uses the finger's final position, even if its
        // frame has not run yet.
        const { open, durationMs } = decideDrawerSnap(
            drawerFrame?.latest ?? drawerTranslate,
            drawerWidth,
            dragVelocity.velocity(e.timeStamp) * DIR,
        );
        interfaceState.leftOpen = open;
        settleLeft(open ? 0 : -drawerWidth, durationMs);
    }

    function cleanupDocListeners() {
        document.removeEventListener("touchmove", drawerDragMove);
        document.removeEventListener("touchend", drawerDragEnd);
        document.removeEventListener("touchcancel", drawerDragEnd);
    }

    function drawerDragStart(e: TouchEvent) {
        if (
            !interfaceState.isMobile ||
            isDragging ||
            dragPending ||
            interfaceState.sidebar !== null ||
            interfaceState.lightboxOpen ||
            interfaceState.modal !== null ||
            stickerDragState.active ||
            !canStartLayoutSwipe(e.target)
        )
            return;
        dragStartX = e.touches[0].clientX;
        dragStartY = e.touches[0].clientY;
        dragTarget = e.target instanceof Element ? e.target : null;
        // A pause before release drops the velocity to zero, which correctly
        // cancels a flick.
        dragVelocity.reset(e.timeStamp, dragStartX);
        dragStartOpen = interfaceState.leftOpen;
        dragBaseTranslate = dragStartOpen ? 0 : -drawerWidth;
        dragPending = true;
        document.addEventListener("touchmove", drawerDragMove, {
            passive: false,
        });
        document.addEventListener("touchend", drawerDragEnd);
        document.addEventListener("touchcancel", drawerDragEnd);
    }

    // ── Central Escape-key + mobile back-button handling ───────────────────────
    // Priority: pop a sub-page inside the open modal → dismiss open modal →
    // dismiss open sidebar → (back only) open the left drawer → real back. All
    // driven by the interfaceState slots; no component manages its own
    // Escape/back shortcuts.
    function dismissTopmost(): boolean {
        if (closeSheet()) return true;
        // A sub-page (mobile settings drill-down) sits INSIDE the modal, so it
        // must pop first — one back press returns to the category list rather
        // than throwing the user out of Settings entirely.
        if (interfaceState.subPageClose) {
            closeSubPage();
            return true;
        }
        if (interfaceState.modal) {
            closeModal();
            return true;
        }
        if (interfaceState.sidebar) {
            closeSidebar();
            return true;
        }
        if (interfaceState.globalSearchOpen) {
            closeGlobalSearch();
            return true;
        }
        // Multi-select mode in a room sits under anything opened on top of it,
        // so it is the last thing dismissed.
        if (messageSelection.active) {
            messageSelection.clear();
            return true;
        }
        return false;
    }

    function onWindowKeydown(e: KeyboardEvent) {
        if (e.key === "Escape" && stickerDragState.active) {
            e.preventDefault();
            cancelStickerDrag();
            return;
        }
        // Escape → dismiss the topmost popup/sidebar. Only when there was
        // nothing to dismiss does it reach the shortcuts (decline a ringing
        // call, mark the channel read).
        // Escape in element full screen (a widget's) leaves full screen; it
        // must not also close the sidebar behind it.
        if (
            e.key === "Escape" &&
            !e.shiftKey &&
            !document.fullscreenElement &&
            dismissTopmost()
        ) {
            e.preventDefault();
            return;
        }
        // Keyboard shortcuts (Settings > Keybinds). They run before plugin
        // shortcuts, so a plugin can never take a core key combination.
        if (handleKeybindDown(e)) {
            e.preventDefault();
            return;
        }
        // Plugin-registered global shortcuts (spec §7). resolveShortcut skips
        // any chord that lacks a modifier or collides with the reserved core
        // chords. Plain handler (not $derived): reads the registry array live.
        const shortcut = resolveShortcut(
            eventToChord(e),
            pluginRegistry.shortcuts.map((s) => s.value),
        );
        if (shortcut) {
            e.preventDefault();
            try {
                const r = shortcut.run();
                if (r && typeof (r as { then?: unknown }).then === "function") {
                    (r as Promise<void>).catch((err) =>
                        console.error("[zam] plugin shortcut threw", err),
                    );
                }
            } catch (err) {
                console.error("[zam] plugin shortcut threw", err);
            }
            return;
        }
        // Type-to-focus: a plain alphanumeric key focuses the composer, unless a
        // modal is open (or, on mobile, a sidebar/drawer). We don't
        // preventDefault, so the keystroke lands in the now-focused input.
        if (
            !e.ctrlKey &&
            !e.metaKey &&
            !e.altKey &&
            /^[a-zA-Z0-9]$/.test(e.key) &&
            !interfaceState.modal &&
            !(
                interfaceState.isMobile &&
                (interfaceState.sidebar !== null || interfaceState.leftOpen)
            ) &&
            interfaceState.focusComposer
        ) {
            const ae = document.activeElement as HTMLElement | null;
            const editable =
                !!ae &&
                (ae.tagName === "INPUT" ||
                    ae.tagName === "TEXTAREA" ||
                    ae.isContentEditable);
            if (!editable) interfaceState.focusComposer();
        }
    }

    // On native (Capacitor) the hardware back button is handled directly via the
    // App plugin's backButton event (see onMount), so the web history guard is
    // only needed in the browser.
    // Keep a history "guard" entry on the stack whenever there's something the
    // back button should intercept (a modal, a sidebar, or the closed drawer).
    // The iOS Home Screen app has no back button: "back" is the system edge
    // swipe, which lands on top of the drawer swipes and plays the
    // page-snapshot transition. A guard entry is what arms that gesture, so the
    // installed iOS app gets none. Safari tabs keep it (browser back works).
    const useBackGuard = !Capacitor.isNativePlatform() && !isIosHomeScreenApp();
    function ensureBackGuard() {
        if (!useBackGuard) return;
        if (!interfaceState.isMobile) return;
        if ((history.state as { matrixBackGuard?: boolean })?.matrixBackGuard)
            return;
        setTimeout(() => {
            history.pushState({ matrixBackGuard: true }, "", location.href);
        }, 0);
    }
    $effect(() => {
        if (
            interfaceState.isMobile &&
            (interfaceState.modal !== null ||
                interfaceState.sidebar !== null ||
                interfaceState.threadClose !== null ||
                !interfaceState.leftOpen)
        ) {
            ensureBackGuard();
        }
    });

    /** Shared back action: dismiss modal → sidebar → thread → open drawer.
     *  Returns false when nothing was handled (caller decides: navigate / exit).
     *  The thread is closed here rather than in dismissTopmost so Escape
     *  (which the composer also uses to cancel a reply/edit) leaves it open. */
    function handleBack(): boolean {
        if (dismissTopmost()) return true;
        if (closeThreadPanel()) return true;
        if (!interfaceState.leftOpen) {
            interfaceState.leftOpen = true;
            return true;
        }
        return false;
    }

    // ── Active-session heartbeat ──────────────────────────────────────────
    // While this window is focused we publish "this device is in use" to
    // account data; the user's OTHER devices read it and stay quiet for
    // `graceMs`. Deliberately NOT an $effect — this is an SDK write, and SDK
    // writes inside tracked effects have deadlocked this app before.
    let lastHeartbeatWriteTs: number | null = null;

    // When the user last actually did something here. Plain `let`, like the
    // write stamp above: it feeds an SDK write, and making an SDK call's
    // inputs reactive is exactly the pattern that has deadlocked this app.
    // Seeded at mount (opening the app is an interaction) and bumped by the
    // passive input listeners registered there.

    // The account's newest heartbeat, refreshed from sync. Plain `let`: it is
    // read from notification callbacks, never from a tracked scope, and
    // nothing in the markup renders it.
    let activeSessionHeartbeat: ActiveSessionHeartbeat | null = null;

    function maybeWriteHeartbeat() {
        // publishActiveSession() silently no-ops before login (no client / no
        // device id). Bail here instead, so we don't stamp a write that never
        // happened and then sit out a whole interval.
        if (!getOwnDeviceId()) return;
        const grace = normalizeGraceMs(settingsState.activeSessionGraceMs);
        // Off: nothing to claim, and the blob's own persisted graceMs: 0 is
        // what tells the other devices the feature is off — so a periodic
        // re-PUT buys nothing. Task 6 publishes explicitly when the setting
        // changes, which is what actually propagates a change.
        if (grace <= 0) return;
        if (
            !shouldWriteHeartbeat({
                lastWriteTs: lastHeartbeatWriteTs,
                now: Date.now(),
                // Focus alone is not enough to claim the account: a focused
                // window whose owner walked away (or whose screen locked
                // without blurring, as on macOS and some Windows paths) would
                // keep republishing for hours and silence the phone — which
                // has no inbox to fall back on. Require recent input too.
                hasFocus: isDeviceInUse({
                    hasFocus: document.hasFocus(),
                    lastInputTs: getLastInputTs(),
                    now: Date.now(),
                    idleLimitMs: IDLE_LIMIT_MS,
                }),
                // NOT the bare HEARTBEAT_INTERVAL_MS constant: a 15s grace
                // needs a faster refresh than 30s or the blob expires while
                // the device is still in use and suppression flaps.
                intervalMs: heartbeatIntervalFor(grace),
            })
        )
            return;
        lastHeartbeatWriteTs = Date.now();
        // Fire-and-forget: a failed heartbeat just means other devices keep
        // notifying, which is the safe direction. The `false` return (write
        // skipped) is likewise nothing to act on here — the getOwnDeviceId()
        // guard above already covers it, and Settings is where a skipped write
        // actually needs reporting.
        void publishActiveSession(grace).catch(() => {});
    }

    // roomId → the live OS notification for that room, plus the events it has
    // covered. Message notifications are tagged per ROOM (not per event, as
    // they were), so a room shows one collapsing notification and closing it
    // when the user reads elsewhere is a single lookup. Same shape as
    // `notifiedCalls` below. A plain Map on purpose: it is read from
    // notification callbacks and from an $effect, and making it reactive
    // would turn a close() into a dependency of the effect that triggers it.
    const postedRoomNotifications = new Map<
        string,
        { notification: { close: () => void }; eventIds: string[] }
    >();

    // Latched by closeAllPostedNotifications(): once this session's popups have
    // been taken down, this page must never post another one. Clearing is
    // one-shot but the exits are not instantaneous — an account switch clears,
    // then awaits up to 3s for leaveVoiceCall, and a message arriving in that
    // window would post a fresh popup for the OUTGOING account that survives
    // the reload, which is exactly the leak the clear exists to close. Never
    // reset: every path that clears is on the way out of this session.
    //
    // A plain `let`, not `$state`, for the same reason as the Maps above: it is
    // read by notifyIncomingCall(), which an $effect calls.
    let notificationsShutDown = false;

    /**
     * Say in the log why a message raised no notification: "I never get any"
     * reports had nothing to go on. A run of the same reason is one line, and
     * it names no room or person, since logs get shared.
     */
    let lastNotShown = "";
    function notShown(reason: string) {
        if (reason === lastNotShown) return;
        lastNotShown = reason;
        console.info("[notifications] not shown:", reason);
    }
    /** Flash the taskbar and allow the pop-up, each as its own setting says.
     *  False when there is no pop-up to show. */
    function alertAllowed(loud: boolean): boolean {
        const held = settingsState.streamerMode
            ? "streamer mode"
            : !settingsState.deviceNotifications
              ? "off on this device"
              : null;
        if (held) {
            notShown(held);
            return false;
        }
        // Taskbar flash / dock bounce needs no notification permission.
        if (shouldAlertDesktop(settingsState.taskbarFlashMode, loud))
            flashTaskbar();
        if (!shouldAlertDesktop(settingsState.desktopAlertMode, loud)) {
            notShown(`pop-ups set to ${settingsState.desktopAlertMode}`);
            return false;
        }
        lastNotShown = "";
        return true;
    }

    /** Snapshot for the pure rule — the Map itself never leaves this file. */
    function postedEntries(): PostedNotificationEntry[] {
        return [...postedRoomNotifications.entries()].map(
            ([roomId, entry]) => ({ roomId, eventIds: entry.eventIds }),
        );
    }

    function closeRoomNotifications(roomIds: readonly string[]) {
        for (const roomId of roomIds) {
            const entry = postedRoomNotifications.get(roomId);
            if (!entry) continue;
            postedRoomNotifications.delete(roomId);
            try {
                entry.notification.close();
            } catch {
                /* already gone — nothing to do */
            }
        }
    }

    /**
     * Route a notification tap, but only into the session that posted it.
     *
     * A notification outlives its session: it survives an explicit logout's
     * reload, an account switch's reload, and — worst — a session expiry,
     * which swaps to the login view IN PLACE, so this closure is still alive
     * when the user signs in as somebody else. Audit finding PRIV-02.
     *
     * Surfacing the app is NOT gated on the decision, only the navigation is.
     * A tap is a tap: in Electron with the window hidden to the tray, a
     * dropped tap that did nothing at all would look like the app had frozen,
     * and the service worker's own click handler already calls client.focus()
     * before it decides anything — gating here would make the two surfaces
     * behave differently for the same stale notification.
     */
    function routeNotificationTap(
        roomId: string,
        postedBy?: string | null,
        eventId?: string | null,
    ) {
        // window.focus() alone cannot un-hide a tray-hidden Electron window;
        // restoreAppWindow() prefers the preload bridge.
        restoreAppWindow();
        const decision = decideNotificationRoute(
            { roomId, userId: postedBy, eventId },
            { userId: auth.userId },
        );
        // Every tap is logged with its outcome: a tap that went nowhere left
        // nothing to go on in past reports (log export captures the console).
        console.info(
            "[notifications] tap",
            decision.action === "navigate" ? "open" : decision.reason,
            { roomId, eventId: eventId ?? null, stamped: !!postedBy },
        );
        if (decision.action !== "navigate") {
            if (decision.reason === "other-account" && postedBy)
                switchAccountForNotification(postedBy, roomId, eventId);
            return;
        }
        // decision.eventId is only present once the poster/session gates passed,
        // so we never jump into a room the route check just refused.
        markRoomLaunchedUnread(decision.roomId);
        navigateToRoom(decision.roomId, decision.eventId);
    }

    /**
     * A notification for another account signed in on this device: switch to
     * it, and open the room once it has booted (see the pending route consumed
     * on mount). An account no longer on the device stays a dropped tap.
     */
    function switchAccountForNotification(
        userId: string,
        roomId: string,
        eventId?: string | null,
        joinCall = false,
    ) {
        if (!accountsState.registry.accounts.some((a) => a.userId === userId)) {
            // Say so rather than leave the tap looking ignored.
            console.warn(
                "[notifications] tap for an account not on this device",
            );
            showToast(t("appShell.notificationAccountNotSignedIn", { userId }));
            return;
        }
        console.info("[notifications] switching account for a tap");
        savePendingRoute(localStorage, {
            userId,
            roomId,
            ...(eventId ? { eventId } : {}),
            ...(joinCall ? { joinCall: true } : {}),
        });
        void switchToAccount(userId);
    }

    // Show an OS desktop notification via the Web Notification API. Works in the
    // browser and in Electron (which maps it to a native notification) with no
    // push service. Suppressed when the user is already viewing that room in a
    // focused window.
    /** The message `event` replies to: null when it is no reply, undefined
     *  when it is not loaded. */
    function loadedReplyTarget(event: MatrixEvent, room: Room) {
        const id = replyTargetId(event.getWireContent());
        return id ? (findEventById(room, id) ?? undefined) : null;
    }

    const REPLY_TARGET_WAIT_MS = 2000;
    async function fetchReplyTarget(
        event: MatrixEvent,
        room: Room,
    ): Promise<MatrixEvent | null> {
        const id = replyTargetId(event.getWireContent());
        if (!id) return null;
        const fetched = fetchSingleEvent(room.roomId, id)
            .then(async (target) => {
                await target?.getDecryptionPromise();
                return target;
            })
            .catch(() => null);
        return Promise.race([
            fetched,
            new Promise<null>((resolve) =>
                setTimeout(resolve, REPLY_TARGET_WAIT_MS, null),
            ),
        ]);
    }

    function showDesktopNotification(
        event: MatrixEvent,
        room: Room,
        body: string,
        loud: boolean,
        replyTarget = loadedReplyTarget(event, room),
    ) {
        // This session's notifications have already been taken down; posting
        // another one now would strand it above the next account's session.
        if (notificationsShutDown) return;
        // Streamer mode: not even "<sender> in <room>" may pop over a stream.
        if (
            document.hasFocus() &&
            !roomsState.showInbox &&
            roomsState.activeRoomId === room.roomId
        )
            return notShown("its room is open and focused");
        if (!alertAllowed(loud)) return;
        if (replyTarget === undefined && !notificationBodyHidden()) {
            // Not in the loaded timeline. Everything above is asked again then.
            void fetchReplyTarget(event, room).then((target) => {
                if (!event.isRedacted())
                    showDesktopNotification(event, room, body, loud, target);
            });
            return;
        }
        const quotedSender = replyTarget?.getSender();
        const quote =
            replyTarget &&
            quotedSender &&
            !replyTarget.isRedacted() &&
            !hiddenSender(quotedSender)
                ? {
                      sender:
                          quotedSender === auth.userId
                              ? null
                              : getMemberName(room, quotedSender),
                      text: quotedText(
                          replyTarget.getType(),
                          displayContent(replyTarget),
                          quoteLabels(),
                      ),
                  }
                : null;
        const sender = getMemberName(room, event.getSender() ?? "");
        const eventId = event.getId();
        // The account this popup belongs to, captured at POST time: the click
        // can land in a completely different session.
        const postedBy = auth.userId;
        // A thread reply names its thread, so the popup says where it is.
        const threadRoot = event.threadRootId;
        const title =
            threadRoot && threadRoot !== eventId
                ? t("appShell.notificationInThread", {
                      room: getRoomDisplayName(room),
                      thread:
                          getThreadName(room, threadRoot) ??
                          t("appShell.notificationThread"),
                  })
                : getRoomDisplayName(room);
        const text = notificationBody({
            sender,
            body,
            hideBody: notificationBodyHidden(),
            quote,
            // A custom event (a widget's update) without text says so.
            ...(isCustomNotifyType(event.getType())
                ? { emptySuffix: customEventSuffix() }
                : {}),
        });
        try {
            emitPluginNotification({
                roomId: room.roomId,
                eventId: eventId ?? "",
                title,
                body: text,
            });
        } catch {
            // A plugin listener must never break posting the notification.
        }
        try {
            // The desktop shell posts through the main process (no web
            // permission involved); the browser uses the Web Notification API.
            const native = showNativeNotification({
                title,
                body: text,
                tag: room.roomId,
                silent: !loud,
            });
            if (
                !native &&
                (typeof Notification === "undefined" ||
                    Notification.permission !== "granted")
            )
                return;
            // An iOS Home Screen app gets every message as a web push too, and
            // iOS does not let the page's popup and the worker's replace each
            // other by tag, so both showed. The worker's one stays.
            if (!native && isIosHomeScreenApp() && webPushDelivers()) return;
            const n: NativeNotificationHandle =
                native ??
                (new Notification(title, {
                    body: text,
                    icon: "/favicon.png",
                    badge: "/favicon_foreground.png",
                    // Per ROOM, not per event: a room shows one collapsing
                    // notification instead of a growing stack, and "close what
                    // they've now read" becomes one lookup. The tag is the bare
                    // room id, the same one static/sw.js gives its pushed
                    // notifications, so the page and the worker collapse into
                    // one notification per room rather than stacking two. `renotify` keeps the
                    // OS alerting on each replacement, which is what a per-event
                    // tag used to give for free. It is a persistent-notification
                    // option, so TypeScript's NotificationOptions omits it —
                    // browsers that don't honour it simply replace silently. The
                    // cast spells out the one extra key instead of asserting to
                    // the bare type, so what we are adding stays visible here
                    // rather than looking like an unexplained cast.
                    tag: room.roomId,
                    renotify: true,
                    // Silent-tier notifications must not make the OS chime.
                    silent: !loud,
                } as NotificationOptions & {
                    renotify?: boolean;
                }) as unknown as NativeNotificationHandle);
            n.onclick = () => {
                routeNotificationTap(room.roomId, postedBy, eventId);
            };
            // The user dismissing it themselves must drop it from the map, or
            // a later close() would target a dead notification forever.
            n.onclose = () => {
                if (
                    postedRoomNotifications.get(room.roomId)?.notification === n
                )
                    postedRoomNotifications.delete(room.roomId);
            };
            const previous = postedRoomNotifications.get(room.roomId);
            postedRoomNotifications.set(room.roomId, {
                notification: n,
                eventIds: eventId
                    ? appendPostedEventId(previous?.eventIds ?? [], eventId)
                    : (previous?.eventIds ?? []),
            });
        } catch {
            /* notifications unsupported / blocked — ignore */
        }
    }

    // Other accounts' notifications while the app is open. Not on Android
    // (native push covers every account) and not in a browser with web push
    // (the service worker does, and both would double up).
    let stopAccountPoller: (() => void) | null = null;
    // Their OAuth tokens expire within minutes; every platform's pushes and
    // the poller need them alive while this page is open.
    let stopAccountRefresher: (() => void) | null = null;
    async function startAccountPollerIfNeeded() {
        if (stopAccountPoller || Capacitor.isNativePlatform()) return;
        if (!window.desktop?.notify) {
            const push = await Promise.race([
                readWebPushState().catch(() => null),
                new Promise<null>((resolve) => setTimeout(resolve, 3000, null)),
            ]);
            if (push?.subscribed) return;
        }
        if (stopAccountPoller) return;
        stopAccountPoller = startInactiveAccountNotifier({
            accounts: () => accountsState.registry.accounts,
            activeUserId: () => auth.userId,
            post: postAccountNotification,
            onPush: onDesktopPushMessage,
        });
    }

    /**
     * A notification for another account signed in here, from the
     * inactive-account poller: same posting path and desktop alert rules as
     * showDesktopNotification, stamped with that account so a tap switches
     * to it. Not tracked for read-closing, which only sees the active account.
     */
    function postAccountNotification(notice: AccountNotice) {
        if (notificationsShutDown) return;
        if (!alertAllowed(notice.loud)) return;
        const text = notificationBody({
            sender: notice.sender,
            body: notice.body,
            hideBody: notificationBodyHidden(),
            quote: notice.quote,
            ...(notice.custom ? { emptySuffix: customEventSuffix() } : {}),
        });
        try {
            const native = showNativeNotification({
                title: notice.title,
                body: text,
                tag: notice.roomId,
                silent: !notice.loud,
            });
            if (
                !native &&
                (typeof Notification === "undefined" ||
                    Notification.permission !== "granted")
            )
                return;
            const n: NativeNotificationHandle =
                native ??
                (new Notification(notice.title, {
                    body: text,
                    icon: "/favicon.png",
                    badge: "/favicon_foreground.png",
                    tag: notice.roomId,
                    renotify: true,
                    silent: !notice.loud,
                } as NotificationOptions & {
                    renotify?: boolean;
                }) as unknown as NativeNotificationHandle);
            n.onclick = () => {
                restoreAppWindow();
                switchAccountForNotification(
                    notice.userId,
                    notice.roomId,
                    notice.eventId,
                );
            };
        } catch {
            /* notifications unsupported / blocked — ignore */
        }
    }

    // Event ids this shell has already put through the notification path.
    // Encrypted messages notify from a second subscription (on decryption), and
    // this is what stops one message notifying twice when both paths see it —
    // e.g. with the showAllEvents debug setting on, where the ciphertext is
    // forwarded to the main path before it decrypts. Bounded so a long session
    // cannot leak.
    const notifiedEventIds = createBoundedIdSet();

    // Shared notification emission for both the main-timeline and thread-reply
    // paths (one rule set, not two). Assumes the caller already applied its
    // own gate (push actions + own-event + participant/mention). `loud` drives
    // the ping + red-dot badge; silent notifications still populate the inbox.
    // `live` drives the sound + desktop popup; it defaults to "the initial sync
    // has finished", and the decrypted path overrides it because decryption of
    // the page-load backlog routinely resolves *after* sync PREPARED.
    //
    // Deferred by one macrotask, because the read check below cannot be
    // answered yet at call time. `RoomEvent.Timeline` is emitted from the
    // SDK's injectRoomEvents(), and a /sync response applies its ephemeral
    // events — the read receipts — only AFTER that, in
    // `room.addEphemeralEvents()` (matrix-js-sdk sync.ts). Asked inside the
    // handler, or on a microtask, `hasUserReadEvent` still answers from the
    // pre-response receipt and says "unread"; asked on the next macrotask, it
    // has the receipt from the very same response. Measured on the live repro:
    // handler false, microtask false, setTimeout(0) true, next sync tick
    // (+14ms) true.
    const pendingNotifyTimers = new Set<number>();

    function emitNotification(
        event: MatrixEvent,
        room: Room,
        loud: boolean,
        live: boolean = isInitialSyncComplete(),
    ) {
        // Recorded up front rather than at emission: this is the dedupe key
        // for an event both the main and the decrypted path can see, and with
        // the emission deferred they would otherwise both pass the check.
        const notifiedId = event.getId();
        if (notifiedId) notifiedEventIds.add(notifiedId);
        const timer = window.setTimeout(() => {
            pendingNotifyTimers.delete(timer);
            // Already-read messages must never notify, however live they look.
            // On reload the client resumes from the persisted `since` token,
            // which lags the newest events, so the server re-delivers messages
            // the user already read as genuinely fresh live events AFTER
            // PREPARED — a ping, a popup and an inbox row each, for things they
            // just finished reading. Liveness cannot tell those apart from new
            // traffic; the read receipt can. Checked here so it covers every
            // producer (plaintext timeline, decrypted, thread reply) instead of
            // once per path. Fails OPEN: an unknown room/user/event, or a
            // throwing lookup, still notifies.
            if (
                isAlreadyReadEvent({
                    eventId: event.getId(),
                    myUserId: getOwnUserId(),
                    hasUserReadEvent: (userId, eventId) =>
                        room.hasUserReadEvent(userId, eventId),
                })
            )
                return notShown("already read");
            // Catch-up backlog (a long time away, then the app opened) still
            // gets its inbox rows, but no ping and no popup per old message.
            emitNotificationNow(
                event,
                room,
                loud,
                live && !isTooOldToAlert(event.getTs(), Date.now()),
            );
        }, 0);
        pendingNotifyTimers.add(timer);
    }

    function emitNotificationNow(
        event: MatrixEvent,
        room: Room,
        loud: boolean,
        live: boolean,
        hiddenEditWaited: boolean = false,
    ) {
        // Do Not Disturb: no popup, sound or inbox ping on this device either
        // (the master push rule only silences the server's pushes).
        if (settingsState.doNotDisturb) return notShown("Do Not Disturb");
        if (hiddenSender(event.getSender())) return;
        // A hidden-history placeholder ("_") shows its real text only once the
        // edit carrying it arrives: wait up to 3 s, then fall back to the
        // generic "sent a message" body. Never the "_".
        if (
            !hiddenEditWaited &&
            isHiddenHistoryPlaceholder(event.getContent())
        ) {
            whenHiddenEditArrives(event, () =>
                emitNotificationNow(event, room, loud, live, true),
            );
            return;
        }
        const content = event.getContent() as any;
        // Order: body, then stable m.text (a string, or the first text/plain
        // entry of an array of representations), then the MSC1767 key that
        // extensible events (e.g. polls) use for their text fallback.
        const mText = content?.["m.text"];
        const mTextBody = Array.isArray(mText)
            ? mText.find(
                  (r: any) =>
                      r &&
                      (r.mimetype === undefined ||
                          r.mimetype === "text/plain") &&
                      typeof r.body === "string",
              )?.body
            : mText;
        const rawBody =
            typeof content?.body === "string"
                ? content.body
                : typeof mTextBody === "string"
                  ? mTextBody
                  : typeof content?.["org.matrix.msc1767.text"] === "string"
                    ? content["org.matrix.msc1767.text"]
                    : "";
        // A still-encrypted (undecryptable) event has no cleartext body →
        // show a generic "🔒 Encrypted message" line instead of an empty one.
        // Still the placeholder after the wait: no text, so the generic line.
        const body = isHiddenHistoryPlaceholder(content)
            ? ""
            : previewForEvent(event.getType(), rawBody);

        // Another device of this account is demonstrably in use right now →
        // stay quiet here. The local setting is checked FIRST and is
        // authoritative: whatever the blob says, a user who turned this off
        // on THIS device must never be silenced by it. The inbox row below
        // is still recorded either way — the message IS unread here, we
        // simply don't interrupt.
        const localGrace = normalizeGraceMs(settingsState.activeSessionGraceMs);
        // ...unless THIS device published its own heartbeat inside the same
        // window. Whoever wrote last owns the blob, so with two devices in use
        // the one you are typing on would otherwise go quiet until its next
        // write — roughly half the time. "The device I'm using never goes
        // quiet" should hold structurally, not by luck of timing.
        const iAmAlsoActive =
            lastHeartbeatWriteTs !== null &&
            Date.now() - lastHeartbeatWriteTs < localGrace;
        const quietForOtherDevice =
            localGrace > 0 &&
            !iAmAlsoActive &&
            shouldSuppressForActiveDevice({
                heartbeat: activeSessionHeartbeat,
                myDeviceId: getOwnDeviceId(),
                now: Date.now(),
            });

        if (loud) {
            const soundEnabled =
                localStorage.getItem("notifSoundEnabled") !== "false";
            if (
                live &&
                soundEnabled &&
                !quietForOtherDevice &&
                settingsState.deviceNotifications &&
                !settingsState.streamerMode
            ) {
                playPing();
            }
        }

        // Record both loud and silent notifications so the inbox panel can show
        // them when the server can't fetch past notifications.
        markNotification({
            roomId: room.roomId,
            eventId: event.getId()!,
            ts: event.getTs(),
            sender: event.getSender() ?? "",
            body,
            loud,
        });

        // Any notifying event also pops a desktop notification.
        if (!live) notShown("arrived while starting, or an old message");
        else if (quietForOtherDevice) notShown("another device is in use");
        else showDesktopNotification(event, room, body, loud);
    }

    // Incoming DM calls get their own notification and suppression rule: the
    // message rule at showDesktopNotification() is about whether you are
    // reading that room, which is not the question here. The only reason to
    // stay quiet is that the card is already on screen in front of you.
    // roomId → its live OS notification (null when we chose not to post one,
    // e.g. the window was focused), so we can close a stale notification when
    // the call stops ringing.
    const notifiedCalls = new Map<string, { close: () => void } | null>();

    /**
     * Close every notification this page posted. The way out of a session —
     * logout, expiry, account switch — must not leave a signed-out user's
     * message text on screen with a live deep link under it.
     *
     * Delete from the map BEFORE close(), the same order closeRoomNotifications
     * uses: close() fires onclose, which mutates the map we are walking. The
     * key snapshots are what make that safe; do not iterate the live Maps.
     *
     * Declared below both Maps on purpose: the function declaration hoists but
     * the `const` Maps do not, and this only ever runs at teardown time.
     */
    function closeAllPostedNotifications() {
        // Latch first: clearing is one-shot, and the exits that call it keep
        // running (an account switch waits up to 3s on leaveVoiceCall) with a
        // live sync underneath. A message landing in that window must not post
        // a new popup for the account we are leaving.
        notificationsShutDown = true;
        for (const roomId of [...postedRoomNotifications.keys()]) {
            const entry = postedRoomNotifications.get(roomId);
            if (!entry) continue;
            postedRoomNotifications.delete(roomId);
            try {
                entry.notification.close();
            } catch {
                /* already gone — nothing to do */
            }
        }
        for (const roomId of [...notifiedCalls.keys()]) {
            const notification = notifiedCalls.get(roomId);
            notifiedCalls.delete(roomId);
            try {
                notification?.close();
            } catch {
                /* already gone */
            }
        }
    }

    function notifyIncomingCall(
        roomId: string,
    ): { close: () => void } | undefined {
        // Same latch as showDesktopNotification: after a clear, this page is on
        // its way out of the session and must post nothing further.
        if (notificationsShutDown) return;
        if (document.hasFocus()) return;
        flashTaskbar();
        const room = getRoom(roomId);
        if (!room) return;
        const partnerId = getDMPartnerId(room);
        const name = partnerId
            ? getMemberName(room, partnerId)
            : t("appShell.someone");
        const postedBy = auth.userId;
        try {
            const native = showNativeNotification({
                title: t("appShell.isCalling", { name }),
                body: t("appShell.incomingCall"),
                tag: `call:${roomId}`,
            });
            if (native) {
                native.onclick = () => {
                    routeNotificationTap(roomId, postedBy);
                };
                return native;
            }
            if (
                typeof Notification === "undefined" ||
                Notification.permission !== "granted"
            )
                return;
            const n = new Notification(t("appShell.isCalling", { name }), {
                body: t("appShell.incomingCall"),
                icon: "/favicon.png",
                badge: "/favicon_foreground.png",
                tag: `call:${roomId}`,
            });
            n.onclick = () => {
                routeNotificationTap(roomId, postedBy);
            };
            return n;
        } catch {
            /* notifications unsupported / blocked — the card still shows */
            return undefined;
        }
    }

    // ── Keyboard shortcuts (Settings > Keybinds; $lib/keybinds/runner) ──
    let quickSwitcherOpen = $state(false);
    let shortcutsHelpOpen = $state(false);
    let shortcutActions = $state<ReturnType<typeof QuickActions> | null>(null);

    function openQuickSwitcher() {
        if (interfaceState.modal === "quick-switcher") {
            closeModal();
            return;
        }
        openModal("quick-switcher", () => (quickSwitcherOpen = false));
        quickSwitcherOpen = true;
    }

    function toggleShortcutsHelp() {
        if (interfaceState.modal === "keyboard-shortcuts") {
            closeModal();
            return;
        }
        openModal("keyboard-shortcuts", () => (shortcutsHelpOpen = false));
        shortcutsHelpOpen = true;
    }

    $effect(() => {
        setKeybindHost({
            openSettings: () => {
                if (interfaceState.modal === "app-settings") closeModal();
                else openAppSettings();
            },
            openQuickSwitcher,
            openQuickAction: (mode) => shortcutActions?.openMode(mode),
            acceptIncomingCall,
            toggleShortcutsHelp,
            toggleStreamerMode: () => {
                setStreamerMode(!settingsState.streamerMode);
                // The SW and the native push service keep their own copies.
                updateServiceWorkerNotificationPrivacy(
                    notificationBodyHidden(),
                );
                syncNativeNotificationPrivacy(notificationBodyHidden()).catch(
                    () => {},
                );
            },
            back: () => {
                if (interfaceState.isMobile) return handleBack();
                // Desktop: a dialog or the page inside it. The side panels
                // stay open while back goes to the previous room.
                if (!interfaceState.subPageClose && !interfaceState.modal)
                    return false;
                return dismissTopmost();
            },
        });
        return () => setKeybindHost(null);
    });

    // Back / forward and "previous channel" follow the rooms opened.
    $effect(() => {
        recordRoomVisit(roomsState.activeRoomId);
    });

    // Rooms left a while ago have their older history let go (historyTrim).
    $effect(() => {
        noteOpenRoom(roomsState.activeRoomId);
    });

    // Push to talk / push to mute: key and mouse-button holds. Capture
    // phase so a composer or dialog handling the key doesn't hide it.
    $effect(() => {
        const down = (e: KeyboardEvent) => {
            if (!e.repeat) handleHoldKey(e, true);
        };
        const up = (e: KeyboardEvent) => handleHoldKey(e, false);
        const mouseDown = (e: MouseEvent) => {
            if (handleHoldMouse(e, true)) e.preventDefault();
        };
        const mouseUp = (e: MouseEvent) => {
            // Side buttons would otherwise go back / forward in the browser,
            // out of Zam. The Android and iOS apps leave them to the system:
            // Android can turn the back button into its own back, which
            // already runs handleBack.
            if (
                handleHoldMouse(e, false) ||
                (!Capacitor.isNativePlatform() && handleNavMouse(e))
            )
                e.preventDefault();
        };
        // Keyups won't reach the window now, unless the desktop's input
        // hook is watching (Settings > Keybinds, "Work when Zam isn't
        // focused").
        const blur = () => {
            if (!holdsOutliveBlur()) releaseAllHolds();
        };
        window.addEventListener("keydown", down, true);
        window.addEventListener("keyup", up, true);
        window.addEventListener("mousedown", mouseDown, true);
        window.addEventListener("mouseup", mouseUp, true);
        window.addEventListener("blur", blur);
        return () => {
            window.removeEventListener("keydown", down, true);
            window.removeEventListener("keyup", up, true);
            window.removeEventListener("mousedown", mouseDown, true);
            window.removeEventListener("mouseup", mouseUp, true);
            window.removeEventListener("blur", blur);
            releaseAllHolds();
        };
    });

    // Voice keybinds while Zam isn't focused (desktop app only).
    $effect(() => connectGlobalHotkeys());
    $effect(() => {
        syncGlobalHotkeys();
    });

    function acceptIncomingCall(roomId: string) {
        // Silence FIRST. joinCall's mic probe (getUserMedia) can block on a
        // browser permission prompt, and the ring would otherwise sound until a
        // sweep sees our own membership echo back — the whole prompt long.
        silenceIncomingCall(roomId);
        navigateToRoom(roomId);
        void joinCall(roomId);
    }

    $effect(() => {
        const current = new Set(incomingCallsState.ringing);
        for (const roomId of current)
            if (!notifiedCalls.has(roomId)) {
                notifiedCalls.set(roomId, notifyIncomingCall(roomId) ?? null);
            }
        // A room that stopped ringing: close its now-stale OS notification (the
        // caller gave up, or the ring timed out) and forget it so a re-call
        // notifies again.
        for (const roomId of notifiedCalls.keys())
            if (!current.has(roomId)) {
                notifiedCalls.get(roomId)?.close();
                notifiedCalls.delete(roomId);
            }
    });

    // Opening a room is reading it: drop its notification without waiting for
    // the read receipt to round-trip.
    //
    // This is the ONE branch that closes a notification with no read proof, so
    // it has to be at least as strict as the branch that decides not to POST
    // one (see showDesktopNotification) — closing an unread popup hides a
    // message, while failing to close one is merely untidy. Hence the guards:
    //
    //   - activeRoomId is NOT "the room on screen". setActiveSpace() assigns it
    //     from getLastRoom(spaceId), i.e. a value read back out of localStorage,
    //     so merely clicking a space in the sidebar restores that space's
    //     last-opened room id without ever rendering its timeline.
    //   - showInbox renders InboxPanel *instead of* the active room, and
    //     setActiveSpace() does not clear it — so the two can be true at once.
    //   - callViewRoomId renders CallView over the same slot; the messages are
    //     not on screen there either.
    //
    // Both guards mirror the {#if} chain in the markup below. Do not "simplify"
    // them away: without them, a space switch from the Inbox silently dismisses
    // a notification for a room the user never looked at.
    //
    // Deliberately NOT gated on document.hasFocus(): clicking a notification
    // calls navigateToRoom, and this effect can run before focus lands.
    //
    // Safe in a tracked effect — every read is a plain reactive store field,
    // and closeRoomNotifications touches a plain Map and the Notification API,
    // never the SDK.
    // Sliding sync only carries a windowed room list; the room being viewed
    // needs its own subscription for full state and a deeper timeline. A no-op
    // on classic /sync.
    $effect(() => {
        setSlidingSyncActiveRoom(roomsState.activeRoomId);
    });

    // Per-room read-receipt overrides reach the service worker and Android
    // notification action as a resolved room list, so re-send it when the
    // overrides change or the room/space tree does (rooms load after boot).
    // Throttled, not debounced: roomsTick fires on every sync, which would
    // keep resetting a debounce. An unchanged payload is dropped inside
    // mirrorReceiptPrivacy.
    let receiptMirrorTimer: ReturnType<typeof setTimeout> | undefined;
    $effect(() => {
        void roomsState.roomsTick;
        void settingsState.receiptOverrides;
        void settingsState.privateReadReceipts;
        void settingsState.ownPresence;
        void settingsState.presenceUnsupported;
        void settingsState.shareProfilePresence;
        receiptMirrorTimer ??= setTimeout(() => {
            receiptMirrorTimer = undefined;
            mirrorReceiptPrivacy();
        }, 3000);
    });

    // MSC4153: surface changed cross-signing identities among the open room's
    // members.
    $effect(() => {
        const id = roomsState.activeRoomId;
        if (id) void checkRoomIdentities(id);
    });

    $effect(() => {
        const openRoomId = roomsState.activeRoomId;
        if (!openRoomId) return;
        if (roomsState.showInbox) return;
        if (interfaceState.callViewRoomId === openRoomId) return;
        closeRoomNotifications(
            notificationsToClose({
                posted: postedEntries(),
                readEventIds: new Set<string>(),
                openRoomId,
            }),
        );
    });

    let refreshTimer: ReturnType<typeof setTimeout> | null = null;
    function scheduleRefreshRooms() {
        if (refreshTimer) return;
        refreshTimer = setTimeout(() => {
            refreshTimer = null;
            refreshRooms();
        }, 50);
    }

    // Hierarchy refresh: invalidate on real local state change + a TTL floor,
    // with in-flight coalescing, request generations and a failure backoff.
    // Master re-armed a 2 s timer from every sync, so an open space fetched
    // (paginated) /hierarchy roughly every two seconds for as long as it
    // stayed open.
    let hierarchyGeneration = 0;
    let hierarchyInFlightKey: string | null = null;
    // Per key, not just the latest: re-opening a space whose hierarchy was
    // applied a moment ago must not refetch it because another space was
    // opened in between. Bounded; keys carry child signatures so they churn.
    const hierarchyAppliedAt = new Map<string, number>();
    let hierarchyLastFailedKey: string | null = null;
    let hierarchyLastFailedAt: number | null = null;

    function requestHierarchy(spaceId: string, force: boolean) {
        const parentSpaceId = roomsState.spaceDrillParentId ?? null;
        const key: string = hierarchyKey({
            spaceId,
            parentSpaceId,
            drillDepth: roomsState.spaceDrillDepth || 1,
            childSignature: getSpaceChildSignature(spaceId),
            parentSignature: parentSpaceId
                ? getSpaceChildSignature(parentSpaceId)
                : "",
            // Cheap: the child list behind this is memoized by signature.
            joinedChildCount: getRoomsInSpace(spaceId).length,
        });
        const appliedAt = hierarchyAppliedAt.get(key) ?? null;
        // A user-driven open of a space we already hold a fresh answer for
        // (same key: its child state is unchanged) reuses it instead of
        // re-walking a possibly huge, nested hierarchy. Stale-while-
        // revalidate: the TTL path below still refreshes it in the
        // background once it ages out.
        if (
            force &&
            appliedAt !== null &&
            Date.now() - appliedAt < HIERARCHY_TTL_MS &&
            getCachedHierarchy(spaceId)
        ) {
            roomsState.spaceHierarchy = getCachedHierarchy(spaceId) ?? [];
            roomsState.hierarchyLoading = false;
            return;
        }
        if (
            !shouldFetchHierarchy({
                key,
                inFlightKey: hierarchyInFlightKey,
                lastAppliedKey: appliedAt === null ? null : key,
                lastAppliedAt: appliedAt,
                lastFailedKey: hierarchyLastFailedKey,
                lastFailedAt: hierarchyLastFailedAt,
                failureBackoffMs: HIERARCHY_FAILURE_BACKOFF_MS,
                now: Date.now(),
                ttlMs: HIERARCHY_TTL_MS,
                force,
            })
        ) {
            // A forced open that coalesced onto a live request for the same key
            // still owns the spinner. Boot hits this every time: onMount's
            // refreshRooms() registers its effect first and starts a SILENT
            // background fetch, so without this the restored space shows no
            // spinner and RoomList's "No rooms yet" flashes over the wait.
            // Cannot strand — the request holding this key settles into apply
            // or keep-previous, both of which clear the flag, and leaving for
            // Home clears it too.
            if (
                force &&
                hierarchyInFlightKey === key &&
                !getCachedHierarchy(spaceId)
            )
                roomsState.hierarchyLoading = true;
            return;
        }

        const generation = ++hierarchyGeneration;
        hierarchyInFlightKey = key;
        // Only a user-driven open with nothing cached shows the spinner. A
        // background TTL refresh, or an open that has the last known listing
        // on screen (setActiveSpace seeds it from the persisted cache), just
        // updates it in place when the fetch lands.
        if (force && !getCachedHierarchy(spaceId))
            roomsState.hierarchyLoading = true;

        fetchSpaceHierarchy(
            spaceId,
            parentSpaceId ?? undefined,
            roomsState.spaceDrillDepth || 1,
        )
            .catch(() => null)
            .then((hierarchy) => {
                if (hierarchyInFlightKey === key) hierarchyInFlightKey = null;
                const action = hierarchyResultAction({
                    requestGeneration: generation,
                    latestGeneration: hierarchyGeneration,
                    requestSpaceId: spaceId,
                    activeSpaceId: roomsState.activeSpaceId,
                    failed: hierarchy === null,
                });
                // "drop": a newer request owns the loading flag — touch nothing.
                if (action === "drop") return;
                if (action === "apply") {
                    roomsState.spaceHierarchy = hierarchy ?? [];
                    hierarchyAppliedAt.delete(key);
                    hierarchyAppliedAt.set(key, Date.now());
                    if (hierarchyAppliedAt.size > 50)
                        hierarchyAppliedAt.delete(
                            hierarchyAppliedAt.keys().next().value as string,
                        );
                    hierarchyLastFailedKey = null;
                    hierarchyLastFailedAt = null;
                } else {
                    // "keep-previous": leave spaceHierarchy alone, arm the
                    // failure backoff, and FORGET the applied key. Forgetting
                    // is what makes the retry real: after an earlier successful
                    // load of this same space the applied key is this very key,
                    // so leaving it in place would block every later sync on
                    // the TTL — a failed re-open (which starts from a blanked
                    // spaceHierarchy) would show an empty browse list for five
                    // minutes with no spinner and no error.
                    hierarchyLastFailedKey = key;
                    hierarchyLastFailedAt = Date.now();
                    hierarchyAppliedAt.delete(key);
                }
                roomsState.hierarchyLoading = false;
            });
    }

    type RoomBucket =
        | "spaces"
        | "orphanRooms"
        | "groupRooms"
        | "directRooms"
        | "invitedRooms"
        | "knockedRooms"
        | "roomsInSpace";

    /**
     * Republish a bucket only when its contents actually changed. An
     * element-wise identical array would invalidate every dependent for
     * nothing — and `roomsState.roomsTick` still fires unconditionally at the
     * end of `refreshRooms()`, so anything rendering in-place-mutated Room
     * data still refreshes (this repo's reactivity contract, see CLAUDE.md).
     *
     * Compare against the STORE, never a private "last published" cache: four
     * of the six buckets are also written from outside `refreshRooms()`
     * (RoomList's optimistic leave filter and its space-change effect, the
     * space-change `$effect` below, RoomSettings' `onUpdate`). A private cache
     * would let a later identical computation be skipped against a store that
     * had since diverged. Reading the store creates no dependency:
     * `refreshRooms()` runs from a timeout, from `onMount`, or from an SDK
     * account-data listener — never from inside a tracked effect.
     */
    function publishBucket(bucket: RoomBucket, next: Room[]): void {
        if (!sameOrder(next, roomsState[bucket])) roomsState[bucket] = next;
    }

    function refreshRooms() {
        const layout = getSpaceLayout();
        // Deliberately unconditional: SpaceSidebar's `rootItems` derived reads
        // spaceLayout and leans on this reassignment to pick up renamed or
        // re-avatared spaces. Do not dedupe it.
        roomsState.spaceLayout = layout;
        refreshPinnedRooms(getPinnedRooms());
        const classification = getRoomClassification(roomsState.activeSpaceId);
        const spaces = classification.spaces;
        if (layout.order.length) {
            // Build a flat ordered list of all space IDs (including those inside folders)
            const idIndex = new Map<string, number>();
            let idx = 0;
            for (const id of layout.order) {
                if (layout.folders[id]) {
                    for (const sid of layout.folders[id].spaceIds)
                        idIndex.set(sid, idx++);
                } else {
                    idIndex.set(id, idx++);
                }
            }
            spaces.sort((a, b) => {
                const ai = idIndex.get(a.roomId) ?? Infinity;
                const bi = idIndex.get(b.roomId) ?? Infinity;
                return ai - bi;
            });
        }
        publishBucket("spaces", spaces);
        publishBucket("orphanRooms", classification.orphanRooms);
        publishBucket("groupRooms", classification.groupRooms);
        publishBucket("directRooms", classification.directRooms);
        publishBucket("invitedRooms", classification.invitedRooms);
        // A notification's deep link can name an invite before sync has
        // delivered it (a cold start): once it arrives, show the invites inbox
        // instead of a room with no timeline.
        if (roomsState.activeRoomId && isPendingInvite(roomsState.activeRoomId))
            showInviteInbox();
        publishBucket("knockedRooms", classification.knockedRooms);
        if (roomsState.activeSpaceId) {
            publishBucket("roomsInSpace", classification.roomsInSpace);
            requestHierarchy(roomsState.activeSpaceId, false);
        }
        // The room list has just been rebuilt from the SDK, so this is the
        // earliest honest moment to settle a surface choice boot had to defer.
        resolvePendingSurface();
        // Same reasoning as the line above: the room list is real now, so this
        // is the first honest moment to replace an empty or stale main pane.
        // Bumping the tick afterwards lets the new selection render in the
        // same pass.
        resolveLandingSurface();
        roomsState.roomsTick++;
    }

    // Electron right-click "Save image as" (fetches with auth; see module).
    onMount(installDesktopSaveImage);
    onMount(installDesktopMessageMenu);
    // Closes a call's pop-out window when that call ends.
    onMount(watchCallPopout);
    // Keep the browser from evicting this origin's storage (crypto store,
    // account backup) when the disk runs low. See persistentStorage.ts.
    onMount(() => {
        void requestPersistentStorage();
    });

    // Tell the main process when video plays (it weighs GPU crashes by it).
    onMount(() => {
        const report = window.desktop?.gpu?.setVideoPlaying;
        return report ? watchVideoPlayback(report) : undefined;
    });

    // A sign-in just landed on this device: walk through encryption setup.
    // The dialog stays hidden (and closes itself) when nothing is needed.
    onMount(() => {
        if (takeFreshSignIn(auth.userId)) openEncryptionSetup(true);
    });
    // Device verification started from that dialog: come back to it once the
    // verification modal closes, so recovery setup (if still missing) follows.
    $effect(() => {
        if (
            onboardingState.resumeAfterVerification &&
            !verificationState.active
        ) {
            onboardingState.resumeAfterVerification = false;
            // Started from a feature's unlock prompt: retry the feature (it
            // asks again if this session still cannot get the key).
            const resume = takeAfterVerification();
            if (resume) untrack(resume);
            else openEncryptionSetup(false);
        }
    });

    onMount(() => {
        bootMark("shell-mounted");
        reloadAccountSettings();

        // One-time "What's New": pop up once on the first launch after the version
        // changes. A first-ever launch (no recorded version) shows nothing and just
        // records the current build. Runs once per shell mount; after dismiss the
        // recorded version equals the current build so it never re-fires.
        const lastSeenVersion = getLastSeenVersion();
        if (shouldShowWhatsNew(lastSeenVersion, APP_VERSION)) {
            whatsNewSince = lastSeenVersion;
            showWhatsNew = true;
        } else if (lastSeenVersion === null) {
            setLastSeenVersion(APP_VERSION);
        }

        // Sync store fell back to memory this session (audit SEC-M6): warn once
        // that offline history won't persist. The flag is reset per session in
        // createAuthenticatedClient, so this fires only on a real fallback.
        if (sessionHealthState.syncStoreFallback) {
            showErrorToast(
                t("appShell.offlineMessageStorageIsUnavailableThis"),
            );
            // Consume the flag so an SPA remount (e.g. "add account" → cancel →
            // goto("/")) does not re-fire the toast without a new fallback.
            resetSyncStoreFallback();
        }

        // Desktop (Electron) auto-updater: tell the main process the persisted
        // auto-update preference at boot, so the ~10s launch update-check
        // honours a previously-set OFF before it fires. No-op off Electron.
        if (isDesktopUpdater()) {
            desktopSetAutoDownload(
                settingsState.autoUpdateEnabled,
                settingsState.autoUpdateOnMetered,
            );
            // This page loaded, so a web bundle that was just applied is good.
            desktopBundleReady();
        }

        // Android web bundles: native applies a staged one as the app goes to
        // the background, so it needs the persisted choice, and the page
        // confirms it loaded. No-ops off Android.
        webBundleSetAuto(settingsState.autoUpdateEnabled);
        webBundleReady();

        // Desktop (Electron): tell the main process the persisted minimise-to-
        // tray preference at boot, so a previously-set OFF takes effect on the
        // first window close even before the user opens Settings. No-op off
        // Electron. Default ON matches main.cjs's own default.
        if (isDesktopTray())
            setMinimizeToTray(settingsState.minimizeToTrayOnClose);

        // Rich presence from local apps (MSC4544, arRPC): off unless the user
        // turned it on in Settings > General. No-op off Electron.
        const stopRichPresence = startRichPresence();
        const stopGameQuiet = startGameQuiet();

        // App-wide update watch: mirror the desktop launch-check status into the
        // in-app banner, and run the Android launch check + download here
        // (Android has no background process). No-op on web.
        const unsubUpdateWatch = initUpdateWatch();

        refreshRooms();
        const client = getClient();
        if (client && settingsState.deviceNotifications) {
            initPush(client).catch(console.error);
            // PWA / browser web push (no-op on native or when no VAPID key set).
            initWebPush(client).catch(console.error);
        }
        // Ring on a closed device: register the m.call.notify push rule once.
        // Idempotent + best-effort — never blocks or breaks the session.
        if (client) ensureCallNotifyPushRule().catch(() => {});
        // Keep encrypted thread renames from notifying. Best-effort too.
        if (client) ensureThreadNamePushRule().catch(() => {});
        // Keep encrypted sticker attachments from notifying. Best-effort too.
        if (client) ensureStickerAttachmentPushRule().catch(() => {});
        // Let mentions in encrypted "mentions only" rooms reach this device's
        // mention check (the server cannot see them). Best-effort too.
        if (client) ensureEncryptedMentionRules().catch(() => {});

        // Mirror the session natively so the push service can enrich
        // notifications and read the active-session blob (off-native this is a
        // no-op). The device id is passed but NOT part of the guard: without it
        // the native service simply never suppresses, whereas dropping the
        // whole mirror would also break notification enrichment.
        // Every signed-in account, so a push for one that isn't active can
        // still be read; kept current by the registry from here on.
        syncNativeAccounts(accountsState.registry.accounts).catch(() => {});
        syncServiceWorkerAccounts(accountsState.registry.accounts);
        stopAccountRefresher ??= startInactiveAccountRefresher();
        void startAccountPollerIfNeeded();
        if (auth.homeserverUrl && auth.accessToken && auth.userId) {
            syncNativeSession({
                homeserverUrl: auth.homeserverUrl,
                accessToken: auth.accessToken,
                userId: auth.userId,
                deviceId: auth.deviceId,
                oauth: loadStoredSession()?.oauth ?? null,
                accessTokenExpiresAt:
                    loadStoredSession()?.accessTokenExpiresAt ?? null,
                slidingSync: isSlidingSyncEnabled(auth.userId),
            }).catch(() => {});
        }

        // Seed the reader from whatever already synced: the blob usually
        // arrives before this shell mounts, and onAccountData only fires on
        // the NEXT change — without this seed the first minutes of a session
        // would notify loudly for a device that is plainly in use. Also
        // adopts the grace, since the blob carries the account-wide setting.
        activeSessionHeartbeat = getActiveSessionHeartbeat();
        if (activeSessionHeartbeat)
            setActiveSessionGraceMs(
                normalizeGraceMs(activeSessionHeartbeat.graceMs),
            );

        // Publish the heartbeat now (if focused), on every focus gain, on the
        // first input after an idle spell, and on a timer that sleeps until
        // the grace-derived interval since the last write is up. Re-read each
        // round, so the write rate follows the user's current setting.
        // Opening the app is itself an interaction — without this seed the
        // first heartbeat could never be written (isDeviceInUse treats a null
        // stamp as "idle").
        noteUserInput();
        // Passive listeners: they only stamp a number, so they must never
        // block scrolling or typing.
        // Coming back from idle should not wait out the timer.
        // The stamp lives in userActivity.ts: the read-receipt gate needs the
        // same "someone is here" answer, and noteUserInput() also wakes
        // whatever held a receipt back while the device sat idle.
        const onUserInput = () => {
            if (noteUserInput()) maybeWriteHeartbeat();
        };
        const inputEvents = [
            "pointerdown",
            "keydown",
            "wheel",
            "touchstart",
        ] as const;
        for (const type of inputEvents)
            window.addEventListener(type, onUserInput, { passive: true });

        // Gaining focus is itself an interaction (alt-tab, a taskbar click, a
        // notification tap), so it counts as input: without this, switching
        // back by keyboard would leave the window "idle" until the next click.
        const onWindowFocus = () => {
            noteUserInput();
            maybeWriteHeartbeat();
        };
        window.addEventListener("focus", onWindowFocus);
        let heartbeatTimer: number | undefined;
        const heartbeatTick = () => {
            maybeWriteHeartbeat();
            const interval = heartbeatIntervalFor(
                normalizeGraceMs(settingsState.activeSessionGraceMs),
            );
            // Measured from the last write, wherever it came from: a write on
            // focus must not push the next one a whole extra interval out.
            const due =
                lastHeartbeatWriteTs === null
                    ? interval
                    : lastHeartbeatWriteTs + interval - Date.now();
            heartbeatTimer = window.setTimeout(
                heartbeatTick,
                due > 0 ? Math.min(due, interval) : interval,
            );
        };
        heartbeatTick();

        // Push the device-global notification-privacy flag to the two
        // background notification producers. They run without a page (SW
        // wake-up / FCM service) and keep their own copies, so a boot is the
        // one guaranteed chance to correct a stale one. Deliberately OUTSIDE
        // the session guard above: logout clears the native key and the SW
        // auth, so a logout -> login cycle must re-arm both mirrors.
        syncNativeNotificationPrivacy(notificationBodyHidden()).catch(() => {});
        updateServiceWorkerNotificationPrivacy(notificationBodyHidden());
        mirrorReceiptPrivacy();
        // The DM ring setting, for the native push service and the SW.
        syncNativeRingEnabled(settingsState.ringEnabled).catch(() => {});
        updateServiceWorkerRingEnabled(settingsState.ringEnabled);

        // Native Android notification taps (MainActivity) call this to deep-link
        // to a room. Pushers posted by MatrixMessagingService open via here.
        // The second argument is the account MatrixMessagingService posted
        // under; decideNotificationRoute now fails CLOSED when it is missing
        // (audit SEC-M4), so an unstamped tap — an old pre-stamp notification or
        // a forged intent from another app — surfaces the app but does not
        // navigate. Current builds always stamp it alongside the room id.
        // Shared by web-push (service worker) and native (MainActivity) taps.
        // A plain tap opens the room; Accept on a call notification passes
        // joinCall to open the room AND join, under the same account guard.
        const openRoomFromNotification = (
            roomId: string,
            userId?: string | null,
            joinCall = false,
            eventId?: string | null,
        ) => {
            if (!roomId) return;
            if (joinCall) {
                restoreAppWindow();
                const decision = decideNotificationRoute(
                    { roomId, userId },
                    { userId: auth.userId },
                );
                if (decision.action === "navigate")
                    acceptIncomingCall(decision.roomId);
                // Another account's call: switch to it, then join if the
                // switch was quick (the pending route drops a stale join).
                else if (decision.reason === "other-account" && userId)
                    switchAccountForNotification(userId, roomId, eventId, true);
            } else {
                // A plain tap opens the room AND jumps to the notified message.
                routeNotificationTap(roomId, userId, eventId);
            }
        };

        // Put a notification reply that could not be sent back where the user
        // can see it: the message box of the room, or of the thread.
        const restoreQuickReplyDraft = (
            roomId: string,
            threadRootId: string | null,
            text: string,
        ) => {
            restoreComposerText(
                threadRootId ? composerThreadKey(roomId, threadRootId) : roomId,
                text,
            );
        };

        const waitForSignedInClient = async () => {
            for (let i = 0; i < 60 && !(auth.userId && getClient()); i++) {
                await new Promise((r) => setTimeout(r, 500));
            }
        };

        const quickReplyFromNotification = async (
            roomId: string,
            userId?: string | null,
            text?: string,
            eventId?: string | null,
            stashId?: string,
        ) => {
            if (!roomId || !text || !text.trim()) return;
            // Woken from a dead app, the session and client may still be
            // loading: wait for them (up to 30s) rather than dropping the reply.
            await waitForSignedInClient();
            const decision = decideNotificationRoute(
                { roomId, userId },
                { userId: auth.userId },
            );
            // Route refused (other account) → return WITHOUT deleting the stash
            // so that account can consume it at boot.
            if (decision.action !== "navigate") return;

            try {
                await sendNotificationQuickReply(
                    decision.roomId,
                    text.trim(),
                    eventId,
                );
                // Success → delete the stash
                if (stashId) await deleteQuickReplyStash(stashId);
            } catch (err) {
                await keepFailedQuickReply(
                    decision.roomId,
                    eventId,
                    text.trim(),
                    err,
                );
                // Always delete the stash on failure (already consumed)
                if (stashId) await deleteQuickReplyStash(stashId);
            }
        };

        // A quick reply that did not send: restore the text as a draft so
        // nothing is lost, and say so.
        const keepFailedQuickReply = async (
            roomId: string,
            eventId: string | null | undefined,
            text: string,
            err: unknown,
        ) => {
            console.error("Quick reply failed", err);
            try {
                const threadRootId = eventId
                    ? await resolveQuickReplyThreadRoot(roomId, eventId)
                    : null;
                restoreQuickReplyDraft(roomId, threadRootId, text);
            } catch (restoreErr) {
                console.error("Quick reply draft restore failed", restoreErr);
            }
            showErrorToast(
                policyErrorText(err) ?? t("appShell.couldnTSendYourReplyIt"),
            );
        };

        // Android: a reply typed into a message notification while this page
        // runs. Sent from here without bringing the app forward; "skipped"
        // (another account, or no client yet) lets the hidden push page send
        // it with that account's keys instead.
        const replyFromNativeNotification = async (req: {
            roomId: string;
            userId: string;
            eventId?: string;
            text: string;
        }): Promise<NotificationReplyOutcome> => {
            const text = req.text?.trim();
            if (!req.roomId || !text || !auth.userId || !getClient())
                return "skipped";
            const decision = decideNotificationRoute(
                { roomId: req.roomId, userId: req.userId },
                { userId: auth.userId },
            );
            if (decision.action !== "navigate") return "skipped";
            try {
                await sendNotificationQuickReply(
                    decision.roomId,
                    text,
                    req.eventId,
                );
                return "sent";
            } catch (err) {
                await keepFailedQuickReply(
                    decision.roomId,
                    req.eventId,
                    text,
                    err,
                );
                return "failed";
            }
        };

        // Android: the "reply not sent" notification was tapped. Open the
        // room with the reply back in its composer (in the thread it was
        // meant for); never send it from here, since it may have gone through
        // after all.
        const openUnsentReplyFromNotification = async (
            roomId: string,
            userId?: string | null,
            text?: string,
            eventId?: string | null,
        ) => {
            if (!roomId) return;
            openRoomFromNotification(roomId, userId, false, eventId);
            const trimmed = text?.trim();
            if (!trimmed) return;
            await waitForSignedInClient();
            const decision = decideNotificationRoute(
                { roomId, userId },
                { userId: auth.userId },
            );
            if (decision.action !== "navigate") return;
            try {
                const threadRootId = eventId
                    ? await resolveQuickReplyThreadRoot(
                          decision.roomId,
                          eventId,
                      )
                    : null;
                restoreQuickReplyDraft(decision.roomId, threadRootId, trimmed);
            } catch (err) {
                console.error("Quick reply draft restore failed", err);
            }
        };

        const quickMarkReadFromNotification = async (
            roomId: string,
            userId?: string | null,
        ) => {
            if (!roomId) return;
            await waitForSignedInClient();
            const decision = decideNotificationRoute(
                { roomId, userId },
                { userId: auth.userId },
            );
            if (decision.action !== "navigate") return;
            try {
                await markRoomAsRead(decision.roomId);
            } catch {
                /* swallow — a failed background mark-read must not crash the shell */
            }
        };

        // Accept / Decline on an invite notification. Goes through the app's
        // own accept (it records a DM in m.direct and loads the room's full
        // state), then opens the room; a failure lands on the invites inbox.
        const inviteFromNotification = async (
            roomId: string,
            userId: string | null | undefined,
            accept: boolean,
        ) => {
            if (!roomId) return;
            if (accept) restoreAppWindow();
            await waitForSignedInClient();
            const decision = decideNotificationRoute(
                { roomId, userId },
                { userId: auth.userId },
            );
            if (decision.action !== "navigate") {
                if (accept && decision.reason === "other-account" && userId)
                    switchAccountForNotification(userId, roomId);
                return;
            }
            // Woken from a dead app, sync may not have delivered the invite
            // yet, and acceptInvite reads is_direct and the inviter from it.
            for (let i = 0; i < 20 && !getClient()?.getRoom(roomId); i++) {
                await new Promise((r) => setTimeout(r, 500));
            }
            try {
                if (accept) {
                    await acceptInvite(decision.roomId);
                    navigateToRoom(decision.roomId);
                } else {
                    await rejectInvite(decision.roomId);
                }
            } catch (err) {
                console.error("Invite action from notification failed", err);
                showErrorToast(
                    t(
                        accept
                            ? "inboxPanel.failedToAcceptInvite"
                            : "inboxPanel.failedToRejectInvite",
                    ),
                );
                if (accept) navigateToRoom(decision.roomId);
            }
        };

        // Invites declined from an Android notification: settle them here, on
        // start and on every return to the foreground (declinedInvites.ts).
        const settleNotificationDeclines = async () => {
            await waitForSignedInClient();
            if (auth.userId)
                await consumeNativeDeclines(
                    auth.userId,
                    lookupInvite,
                    settleDeclinedInvite,
                );
        };
        void settleNotificationDeclines();
        const onVisibleSettleDeclines = () => {
            if (document.visibilityState === "visible")
                void settleNotificationDeclines();
        };
        document.addEventListener("visibilitychange", onVisibleSettleDeclines);

        (window as any).__matrixInviteFromNotification = (
            roomId: string,
            userId: string | undefined,
            accept: boolean,
        ) => inviteFromNotification(roomId, userId, !!accept);

        (window as any).__matrixOpenRoom = (
            roomId: string,
            userId?: string,
            joinCall = false,
            eventId?: string,
        ) => {
            openRoomFromNotification(roomId, userId, joinCall, eventId);
        };

        const runNativeNotificationTap = (tap: NativeNotificationTap) => {
            if (tap.action === "reply") {
                if (tap.replyDraft) {
                    void openUnsentReplyFromNotification(
                        tap.roomId,
                        tap.userId,
                        tap.replyText,
                        tap.eventId,
                    );
                } else {
                    void quickReplyFromNotification(
                        tap.roomId,
                        tap.userId,
                        tap.replyText,
                        tap.eventId,
                    );
                }
                return;
            }
            if (tap.action === "invite") {
                void inviteFromNotification(
                    tap.roomId,
                    tap.userId,
                    !!tap.acceptInvite,
                );
                return;
            }
            if (tap.action === "markread") {
                void quickMarkReadFromNotification(tap.roomId, tap.userId);
                return;
            }
            openRoomFromNotification(
                tap.roomId,
                tap.userId,
                !!tap.joinCall,
                tap.eventId,
            );
        };
        const unsubNativeTap = onNativeNotificationTap(
            runNativeNotificationTap,
        );

        // Android: a ringing DM call answered from a headset, the car or a
        // watch. Same path, and same account guard, as Accept on the
        // notification.
        const unsubNativeAnswer = onNativeCallEvent(
            "answer",
            ({ roomId, userId }) =>
                openRoomFromNotification(roomId, userId, true),
        );

        // Android share-sheet bridge (MainActivity forwards ACTION_SEND extras
        // here). The JSON is UNTRUSTED — receiveShare only STAGES it into the
        // picker, never sends. Mirrors __matrixOpenRoom.
        // Files arrive as staged paths (see nativeSharedFile.ts), read async.
        (window as any).__matrixShare = async (json: string) => {
            try {
                const raw = JSON.parse(json) as {
                    text?: string;
                    subject?: string;
                    files?: NativeStagedFile[];
                };
                const files = (
                    await Promise.all(
                        (raw.files ?? []).map((f) => nativeStagedFileToFile(f)),
                    )
                ).filter((f): f is File => f != null);
                receiveShare({
                    source: "android",
                    text: raw.text,
                    subject: raw.subject,
                    files,
                });
            } catch {
                /* malformed bridge payload — ignore */
            }
        };

        // Android keyboard image insertion (Gboard stickers / Emoji Kitchen,
        // via ComposerWebView). The focused composer picks it up and queues it
        // as an attachment, like a pasted image.
        (window as any).__matrixKeyboardContent = async (json: string) => {
            try {
                const file = await nativeStagedFileToFile(JSON.parse(json));
                if (file) {
                    window.dispatchEvent(
                        new CustomEvent("matrix-keyboard-content", {
                            detail: file,
                        }),
                    );
                }
            } catch {
                /* malformed bridge payload — ignore */
            }
        };

        // Android notification-action bridges: must forward the poster userId from
        // the intent so the guard can verify it matches the active account — the
        // guard fails closed when userId is missing (audit SEC-M4 / PRIV-02).
        (window as any).__matrixReplyFromNotification = (
            roomId: string,
            eventId?: string,
            text?: string,
            userId?: string,
            draftOnly?: boolean,
        ) =>
            draftOnly
                ? openUnsentReplyFromNotification(roomId, userId, text, eventId)
                : quickReplyFromNotification(roomId, userId, text, eventId);

        (window as any).__matrixMarkAsRead = (
            roomId: string,
            eventId?: string,
            userId?: string,
        ) => quickMarkReadFromNotification(roomId, userId);

        // Desktop: taps on notifications a push-started Zam showed before it
        // became the full app.
        const stopDesktopPushOpen = onDesktopPushOpen((hash) => {
            const link = parseDeepLinkHash(hash);
            if (link)
                openRoomFromNotification(
                    link.roomId,
                    link.userId ?? "",
                    false,
                    link.eventId,
                );
        });
        const stopDesktopPushReply = onDesktopPushReply((r) => {
            if (r.unsent)
                void openUnsentReplyFromNotification(
                    r.roomId,
                    r.userId,
                    r.text,
                    r.eventId,
                );
            else
                void quickReplyFromNotification(
                    r.roomId,
                    r.userId,
                    r.text,
                    r.eventId,
                );
        });
        // Web push notification taps (service worker) deep-link via postMessage.
        const onSwMessage = (e: MessageEvent) => {
            if (e.data?.type === "OPEN_ROOM" && e.data.roomId) {
                // Tell the service worker this window took the tap; it tries
                // the next window (or opens one) when no ack arrives.
                e.ports?.[0]?.postMessage({ handled: true });
                openRoomFromNotification(
                    e.data.roomId,
                    e.data.userId,
                    !!e.data.joinCall,
                    e.data.eventId,
                );
            } else if (e.data?.type === "NOTIF_REPLY" && e.data.roomId) {
                quickReplyFromNotification(
                    e.data.roomId,
                    e.data.userId,
                    e.data.text,
                    e.data.eventId,
                    e.data.stashId,
                );
            } else if (e.data?.type === "NOTIF_MARK_READ" && e.data.roomId) {
                quickMarkReadFromNotification(e.data.roomId, e.data.userId);
            } else if (e.data?.type === "NOTIF_INVITE" && e.data.roomId) {
                void inviteFromNotification(
                    e.data.roomId,
                    e.data.userId,
                    !!e.data.accept,
                );
            }
        };
        if ("serviceWorker" in navigator) {
            navigator.serviceWorker.addEventListener("message", onSwMessage);
        }

        // One call from logout / expiry / account switch has to take all three
        // notification surfaces down; the page's handles are private to this
        // component, so it registers its own closer rather than exporting them.
        const unregisterPageSurface = registerNotificationSurface(
            closeAllPostedNotifications,
        );
        const unregisterSwSurface = registerNotificationSurface(
            clearServiceWorkerNotifications,
        );
        // Let the service worker / Android push service ask this page to
        // decrypt an encrypted message for its notification.
        const stopPushDecrypt = startPushDecryptResponder({
            onReply: replyFromNativeNotification,
        });
        // Android's notifications are posted by native Java, so nothing the
        // page closes can reach them — this is the only path that can.
        const unregisterNativeSurface = registerNotificationSurface(
            clearDeliveredNativeNotifications,
        );

        const stopWatchingKeyboard = watchKeyboard();

        const stopTrackingViewport = trackViewport();

        const unsubRooms = onRoomUpdate(() => scheduleRefreshRooms());
        const unsubListings = onSpaceListingsChanged(scheduleRefreshRooms);
        // Well after boot: it only moves rooms between Home and their space.
        let listingWarmTimer = setTimeout(function warm() {
            if (isRoomListLoading())
                listingWarmTimer = setTimeout(warm, 15_000);
            else void warmSpaceListings();
        }, 15_000);
        // Room updates that resolved between the first refreshRooms() and
        // this subscription (e.g. state seeding right after PREPARED) would
        // otherwise never re-derive the lists — catch up once.
        scheduleRefreshRooms();
        // A redacted message's body must not outlive the redaction: its inbox
        // entry and its cached room-list copy are forgotten. Both are batched in
        // their stores, so a burst of redactions costs one write each.
        const unsubRedactionForget = onTimelineEvent((event, room) => {
            if (event.getType() !== "m.room.redaction") return;
            const target =
                (event.event as { redacts?: string }).redacts ??
                (event.getContent().redacts as string | undefined);
            if (!target) return;
            queueNotificationForget(room.roomId, target);
            const userId = getOwnUserId();
            const deviceId = getOwnDeviceId();
            if (userId && deviceId)
                queueRedactedForget(userId, deviceId, target);
        });
        const unsubTimeline = onTimelineEvent((event, room, isLiveAppend) => {
            // Commands (com.zam.call.kick) are not messages: no unread, no alert.
            if (isSilentZamEvent(event.getType())) return;
            bumpUnreadTick();
            // Mid-timeline insertions (out-of-order/threaded events the SDK
            // slots into the middle of the timeline) are forwarded so the view
            // stays complete, but they must not fire sounds/notifications the
            // way a fresh tail message does — skip the alert path for them.
            if (!isLiveAppend) return;
            if (event.getSender() === getOwnUserId()) return;

            // Still encrypted: the decrypted path below notifies once it has
            // the text. Only "Show all events" lets ciphertext this far, and
            // notifying it here would pop "🔒 Encrypted message" and, sharing
            // the event id, suppress the decrypted notification for good.
            if (isUndecryptedEvent(event.getType())) return;

            // Thread replies are participant/mention-gated elsewhere: plaintext
            // ones by onThreadReplyEvent below, encrypted ones by the decrypted
            // path. Skip them here so we don't double-notify.
            if (getEventThreadRootId(event)) return;

            const actions = getClient()?.getPushActionsForEvent(event);
            if (!actions?.notify) return;

            const loud = !!(actions.tweaks as any)?.sound;
            emitNotification(event, room, loud);
        });

        // Encrypted messages arrive as m.room.encrypted, which onTimelineEvent
        // filters out — so they only become notifiable once they decrypt. Same
        // gate chain as above, re-run at that point. Thread replies come
        // through here too (NOTIF-02): the plaintext thread path below cannot
        // see them, because it gates on the cleartext type.
        const unsubDecryptedNotify = onDecryptedTimelineEvent(
            (event, room, meta) => {
                if (isSilentZamEvent(event.getType())) return;
                bumpUnreadTick();
                const eventId = event.getId();
                // The SDK caches push actions against the ciphertext envelope
                // during sync, so they MUST be recalculated now that the
                // cleartext body and mentions are readable — otherwise a
                // mention never highlights and the room's mute rule is applied
                // to the wrong content. This is also what makes the thread
                // policy's `isMentioned` meaningful at all.
                const actions = getClient()?.getPushActionsForEvent(
                    event,
                    true,
                );
                // A custom type (a widget's moves, say) stays hidden, and
                // notifies only when it mentions the user.
                if (meta.custom) {
                    if (
                        shouldNotifyCustomEvent({
                            eventId,
                            alreadyNotified:
                                !!eventId && notifiedEventIds.has(eventId),
                            isLiveAppend: meta.isLiveAppend,
                            isOwnEvent: event.getSender() === getOwnUserId(),
                            isState: event.isState(),
                            highlight: !!(actions?.tweaks as any)?.highlight,
                        })
                    )
                        emitNotification(
                            event,
                            room,
                            !!(actions?.tweaks as any)?.sound,
                            !meta.arrivedDuringInitialSync,
                        );
                    return;
                }
                if (
                    !shouldNotifyDecrypted({
                        eventId,
                        alreadyNotified:
                            !!eventId && notifiedEventIds.has(eventId),
                        isLiveAppend: meta.isLiveAppend,
                        isOwnEvent: event.getSender() === getOwnUserId(),
                        threadRootId: meta.threadRootId,
                        pushNotify: !!actions?.notify,
                        isThreadParticipant: meta.threadRootId
                            ? isThreadParticipant(room, meta.threadRootId)
                            : false,
                        isMentioned: !!(actions?.tweaks as any)?.highlight,
                    })
                )
                    return;

                const loud = !!(actions?.tweaks as any)?.sound;
                emitNotification(
                    event,
                    room,
                    loud,
                    !meta.arrivedDuringInitialSync,
                );
            },
        );

        // Thread replies are diverted off the main timeline (onTimelineEvent
        // filters them), so they need their own path into the notification
        // machinery. Gate: notify (push/mute rules) AND participant-or-mentioned
        // — not every reply in the room. Reuses the shared emitNotification.
        const unsubThreadNotify = onThreadReplyEvent(
            (event, room, isLiveAppend) => {
                if (!isLiveAppend) return;
                if (event.getSender() === getOwnUserId()) return;

                // Both this path and the decrypted one can now admit a thread
                // reply, so the shared id set — not a structural accident — is
                // what guarantees exactly one notification per event. A
                // plaintext reply can never have been notified before reaching
                // here, so this only ever fires on an overlap.
                const threadEventId = event.getId();
                if (threadEventId && notifiedEventIds.has(threadEventId))
                    return;

                const actions = getClient()?.getPushActionsForEvent(event);
                const notify = !!actions?.notify;
                const loud = !!(actions?.tweaks as any)?.sound;
                const isMentioned = !!(actions?.tweaks as any)?.highlight;

                const rootId = getEventThreadRootId(event);
                const isParticipant = rootId
                    ? isThreadParticipant(room, rootId)
                    : false;

                if (
                    !shouldNotifyThreadEvent({
                        isOwnEvent: false,
                        notify,
                        isParticipant,
                        isMentioned,
                    })
                )
                    return;

                emitNotification(event, room, loud);
            },
        );
        // Messages a sliding-sync gap skipped (only the newest event of a list
        // room arrives per update) that may deserve an alert: fetched back
        // and handed over here, already decrypted. They never were live
        // appends, so they get the decrypted path's gate, which covers main
        // timeline and thread replies alike.
        const unsubMissedNotify = onMissedLiveEvent((event, room, meta) => {
            bumpUnreadTick();
            const eventId = event.getId();
            const actions = getClient()?.getPushActionsForEvent(event, true);
            if (meta.custom) {
                if (
                    shouldNotifyCustomEvent({
                        eventId,
                        alreadyNotified:
                            !!eventId && notifiedEventIds.has(eventId),
                        isLiveAppend: true,
                        isOwnEvent: event.getSender() === getOwnUserId(),
                        isState: event.isState(),
                        highlight: !!(actions?.tweaks as any)?.highlight,
                    })
                )
                    emitNotification(
                        event,
                        room,
                        !!(actions?.tweaks as any)?.sound,
                    );
                return;
            }
            if (
                !shouldNotifyDecrypted({
                    eventId,
                    alreadyNotified: !!eventId && notifiedEventIds.has(eventId),
                    isLiveAppend: true,
                    isOwnEvent: event.getSender() === getOwnUserId(),
                    threadRootId: meta.threadRootId,
                    pushNotify: !!actions?.notify,
                    isThreadParticipant: meta.threadRootId
                        ? isThreadParticipant(room, meta.threadRootId)
                        : false,
                    isMentioned: !!(actions?.tweaks as any)?.highlight,
                })
            )
                return;
            emitNotification(event, room, !!(actions?.tweaks as any)?.sound);
        });
        // Custom types in the clear (unencrypted rooms): not in the timeline,
        // so onTimelineEvent never sees them. Same rule as the decrypted path:
        // only a mention notifies.
        const unsubCustomNotify = onLiveCustomEvent((event, room, isLive) => {
            const eventId = event.getId();
            const actions = getClient()?.getPushActionsForEvent(event);
            if (
                !shouldNotifyCustomEvent({
                    eventId,
                    alreadyNotified: !!eventId && notifiedEventIds.has(eventId),
                    isLiveAppend: isLive,
                    isOwnEvent: event.getSender() === getOwnUserId(),
                    isState: event.isState(),
                    highlight: !!(actions?.tweaks as any)?.highlight,
                })
            )
                return;
            emitNotification(event, room, !!(actions?.tweaks as any)?.sound);
        });
        // Notifications of pushes are not in postedRoomNotifications, so take
        // down the ones for rooms with nothing unread left (read here, or on
        // another device): the native ones in the Android tray, and the service
        // worker's in a browser. Debounced: receipts arrive in bursts.
        let pushSweepTimer: ReturnType<typeof setTimeout> | null = null;
        const schedulePushNotificationSweep = () => {
            if (pushSweepTimer) clearTimeout(pushSweepTimer);
            pushSweepTimer = setTimeout(() => {
                pushSweepTimer = null;
                const client = getClient();
                if (!client) return;
                const read = client
                    .getRooms()
                    .filter((r) => r.getUnreadNotificationCount() === 0)
                    .map((r) => r.roomId);
                void dismissNativeRoomNotifications(client.getUserId(), read);
                closeReadServiceWorkerNotifications();
            }, 400);
        };
        // Whether a receipt event's content includes `userId` under `m.read`
        // or `m.read.private` (falling back to true if the payload shape is
        // unexpected so we never silently miss an unread update).
        const receiptInvolvesUser = (
            event: MatrixEvent | undefined,
            userId: string,
        ): boolean => {
            if (!event || typeof event.getContent !== "function") return true;
            const content = event.getContent() as unknown;
            if (!content || typeof content !== "object") return true;
            const entries = Object.values(content as Record<string, unknown>);
            if (entries.length === 0) return false;
            let recognized = false;
            for (const byType of entries) {
                if (!byType || typeof byType !== "object") continue;
                const rec = byType as Record<string, unknown>;
                const pub = rec["m.read"];
                const priv = rec["m.read.private"];
                if (pub && typeof pub === "object") {
                    recognized = true;
                    if (Object.prototype.hasOwnProperty.call(pub, userId))
                        return true;
                }
                if (priv && typeof priv === "object") {
                    recognized = true;
                    if (Object.prototype.hasOwnProperty.call(priv, userId))
                        return true;
                }
            }
            return !recognized;
        };
        const unsubStickerAttachments = onStickerAttachmentEvent(
            (_event, eventRoom) => {
                if (eventRoom.roomId === roomsState.activeRoomId) {
                    bumpReactionTick();
                }
            },
        );

        // A room marked (or no longer marked) unread, from any device.
        const unsubMarkedUnread = onMarkedUnreadChange(() => bumpUnreadTick());
        const unsubReceipts = onAnyReceiptEvent(
            (event?: MatrixEvent, room?: Room) => {
                const userId = getOwnUserId();
                const client = getClient();
                // Other users' read-receipt avatars in the active room are
                // already handled by MessageArea's onReceiptEvent(currentRoom).
                if (userId && !receiptInvolvesUser(event, userId)) return;
                // Before the bump: thread counts a receipt now covers drop to
                // zero (sliding sync never sends fresh per-thread counts).
                if (room) {
                    clearReadThreadCounts(room);
                } else {
                    for (const r of client?.getRooms() ?? [])
                        clearReadThreadCounts(r);
                }
                bumpUnreadTick();
                if (!userId || !client) return;
                if (room) {
                    clearReadNotifications(room, userId);
                } else {
                    for (const r of client.getRooms()) {
                        clearReadNotifications(r, userId);
                    }
                }
                // …and take the OS notifications down too. A receipt from ANY
                // of the user's devices lands here, which is the whole point:
                // read it on your phone, the desktop popup goes away.
                const readEventIds = new Set<string>();
                if (room) {
                    const entry = postedRoomNotifications.get(room.roomId);
                    if (entry) {
                        for (const id of entry.eventIds) {
                            try {
                                if (room.hasUserReadEvent(userId, id))
                                    readEventIds.add(id);
                            } catch {
                                /* event unknown to the room → treat as unread */
                            }
                        }
                    }
                } else {
                    for (const [roomId, entry] of postedRoomNotifications) {
                        const r = getRoom(roomId);
                        if (!r) continue;
                        for (const id of entry.eventIds) {
                            try {
                                if (r.hasUserReadEvent(userId, id))
                                    readEventIds.add(id);
                            } catch {
                                /* event unknown to the room → treat as unread */
                            }
                        }
                    }
                }
                if (readEventIds.size > 0) {
                    closeRoomNotifications(
                        notificationsToClose({
                            posted: postedEntries(),
                            readEventIds,
                        }),
                    );
                }
                schedulePushNotificationSweep();
            },
        );
        // Fires once the server confirms a read receipt (or it already is
        // confirmed), so the room's loud dot clears without waiting for a
        // receipt event.
        const unsubReadConfirmed = onReadReceiptConfirmed((roomId) => {
            const userId = getOwnUserId();
            const room = getRoom(roomId);
            if (userId && room) clearReadNotifications(room, userId);
            // The receipt event can come before the server knows about it, and
            // the service worker asks the server.
            schedulePushNotificationSweep();
        });
        reloadLastLocationFromStorage();
        reloadNotificationsFromStorage();
        {
            const uid = getOwnUserId();
            if (uid) {
                for (const roomId of Object.keys(notificationsState.byRoom)) {
                    if (!isRoomReceiptsLoaded(roomId)) continue;
                    const room = getLiveRoom(roomId);
                    if (room) clearReadNotifications(room, uid);
                }
            }
        }
        const unsubReceiptsLoaded = onAnyReceiptsLoaded((roomIds) => {
            const uid = getOwnUserId();
            if (uid) {
                for (const roomId of roomIds) {
                    if (!notificationsState.byRoom[roomId]?.length) continue;
                    const room = getLiveRoom(roomId);
                    if (room) clearReadNotifications(room, uid);
                }
            }
            bumpUnreadTick();
        });
        // PWA cold-start deep-link. When a notification is tapped with no
        // focused client, the service worker opens `/#room=<id>&event=<id>`
        // (static/sw.js). The in-app SW postMessage path only reaches an
        // already-open client, so on a cold start nothing routes it — parse the
        // boot hash here. This runs AFTER reloadLastLocationFromStorage() on
        // purpose: the deep-link must override the restored last room.
        // navigateToRoom → markRoomPendingArrival protects the target across the
        // per-sync rebuild and queues roomsState.pendingJump for MessageArea,
        // exactly like a notification tap. Strip the fragment afterwards so an
        // in-session remount (session expiry → re-auth) can't re-fire the jump.
        const deepLink = parseDeepLinkHash(window.location.hash);
        if (deepLink) {
            // Posted under another account signed in here: switch to it,
            // and the room opens once it has booted.
            if (deepLink.userId && deepLink.userId !== auth.userId)
                switchAccountForNotification(
                    deepLink.userId,
                    deepLink.roomId,
                    deepLink.eventId,
                );
            else {
                // The notified room is unread, whatever the saved state says.
                markRoomLaunchedUnread(deepLink.roomId);
                navigateToRoom(deepLink.roomId, deepLink.eventId);
            }
            history.replaceState(
                history.state,
                "",
                window.location.pathname + window.location.search,
            );
        }
        // Web Share Target cold/warm start: the service worker stashed the
        // shared payload in IndexedDB and redirected to /?share_target=1.
        // Consume it and open the picker. Strip the param FIRST so a remount
        // can't re-open, then read the stash (async, fire-and-forget).
        if (new URLSearchParams(window.location.search).has("share_target")) {
            history.replaceState(
                history.state,
                "",
                window.location.pathname + window.location.hash,
            );
            (async () => {
                try {
                    const stash = await consumeWebShareStash();
                    if (stash) {
                        receiveShare({
                            source: "web",
                            title: stash.title,
                            text: stash.text,
                            url: stash.url,
                            files: stash.files ?? [],
                            droppedFiles: stash.droppedFiles,
                        });
                    }
                } catch {
                    /* no stash / IDB unavailable — ignore */
                }
            })();
        }
        // Quick-reply stashes (notification actions when the page was closed):
        // consume all stashes for this account and restore them as drafts.
        // Never auto-send. Fire-and-forget.
        // A notification tapped for this account while another was active:
        // the switch reloaded into this account, so open the room now.
        const pendingRoute = takePendingRoute(localStorage, auth.userId);
        if (pendingRoute?.joinCall) {
            acceptIncomingCall(pendingRoute.roomId);
        } else if (pendingRoute) {
            markRoomLaunchedUnread(pendingRoute.roomId);
            navigateToRoom(pendingRoute.roomId, pendingRoute.eventId);
        }
        void takePendingNativeTap().then((tap) => {
            if (tap) runNativeNotificationTap(tap);
        });

        if (auth.userId) {
            (async () => {
                try {
                    const stashes = await takeQuickReplyStashes(auth.userId!);
                    if (stashes.length === 0) return;

                    for (const stash of stashes) {
                        let threadRootId: string | null = null;
                        if (stash.eventId) {
                            try {
                                threadRootId =
                                    await resolveQuickReplyThreadRoot(
                                        stash.roomId,
                                        stash.eventId,
                                    );
                            } catch {
                                // Best effort — treat as main timeline
                            }
                        }

                        restoreQuickReplyDraft(
                            stash.roomId,
                            threadRootId,
                            stash.text,
                        );
                    }

                    showToast(t("appShell.yourNotificationReplyWasSavedAs"), {
                        tone: "accent",
                    });
                } catch (err) {
                    console.error("Failed to restore quick-reply stashes", err);
                }
            })();
        }
        // Refresh the registry's cached profile for this account so the
        // account switcher shows a current name/avatar even when this
        // account is later inactive. Fire-and-forget.
        (async () => {
            try {
                const profile = await fetchOwnProfile();
                if (!profile.userId) return;
                // File it under the account that was fetched, not whoever is
                // active after the await (audit CORE-02). mxcToHttp resolves
                // against the ACTIVE homeserver, so a superseded fetch keeps
                // its cached avatar URL instead.
                const stillActive = profile.userId === auth.userId;
                const cachedAvatar =
                    accountsState.registry.accounts.find(
                        (a) => a.userId === profile.userId,
                    )?.avatarUrl ?? null;
                updateAccountProfile(profile.userId, {
                    displayName: profile.displayName,
                    avatarUrl: stillActive
                        ? mxcToHttp(profile.avatarMxc, 64, 64)
                        : cachedAvatar,
                });
            } catch {
                // offline boot — cached values stay
            }
        })();
        const unsubOwnProfile = watchOwnServerProfile();
        const unsubPrivateData = initPrivateAccountData();
        const unsubFavourites = initFavourites();
        const unsubRecentEmoji = initRecentEmoji();
        const unsubCustomization = initCustomizationSync();
        // The active theme's custom font is fetched through the authed media path.
        const unsubThemeFont = installThemeFontLoader();
        // Placeholder initials are centred by the measured ink of the UI font.
        const unsubInitialsShift = installInitialsShift();
        const unsubIgnored = initIgnoredUsers();
        // Hidden invites follow the block (stores/inviteBlocking.svelte.ts).
        const unsubInviteBlocking = initInviteBlocking(() => refreshRooms());
        const unsubSoftIgnore = initSoftIgnore(() => refreshRooms());
        const unsubServerNotices = watchServerNotices();
        const unsubPresence = initPresence();
        const unsubVoice = initVoiceCall();
        const unsubIncoming = initIncomingCalls();
        const unsubLiveLocation = initLiveLocation();
        const unsubOutbox = initOutbox();
        const unsubMediaPreview = registerMediaPreviewSubscribers();
        const unsubEventIndex = settingsState.indexEncryptedRooms
            ? startEventIndex()
            : () => {};
        const unsubPeerSearch = startPeerSearch();
        // Recent messages for the rooms visible in the list, so opening one
        // shows its text at once (stores/roomPrefetch.svelte.ts).
        const unsubRoomPrefetch = startRoomPrefetch();
        // Android: free the crypto store for push decryption while the app
        // sits in the background (reloads on return).
        const unsubBackgroundRelease = initBackgroundRelease();
        const unsubHistoryTrim = initHistoryTrim();
        const unsubVerification = initVerification();
        const unsubPlugins = initPlugins();
        // Reply-count chips: a new thread settles its count after the sync.
        const unsubThreadSummaries = onThreadSummaryChange(
            () => roomsState.roomsTick++,
        );
        // Thread names live in a client.ts cache; anything showing one reads
        // roomsTick.
        const unsubThreadNames = onThreadNameChange(
            () => roomsState.roomsTick++,
        );
        // Power levels that land after the first render (a space with no
        // recent messages, a room just subscribed) must re-gate the UI.
        const unsubPermissions = onPermissionStateChanged(
            () => roomsState.roomsTick++,
        );
        // Mention groups defined or deleted in any room or space re-render the
        // composer's @group suggestions and the room settings list.
        const unsubMentionGroups = onMentionGroupsChanged(
            () => roomsState.roomsTick++,
        );
        // A message you just sent is a local echo until the server accepts it;
        // the DM preview shows it from the moment it is sent.
        const unsubLocalEcho = onLocalEchoUpdated(() => bumpUnreadTick());
        const unsubAccountData = onAccountData((type) => {
            // Pack changes made on another device (or by us) reach pickers.
            if (
                type === "im.ponies.user_emotes" ||
                type === "im.ponies.emote_rooms" ||
                type === "m.image_pack.rooms"
            )
                roomsState.roomsTick++;
            if (
                type === "im.client.space_layout" ||
                type === "im.client.space_order" ||
                type === "chat.commet.sidebar_ordering" ||
                type === "moe.crafty.pinned_rooms"
            )
                refreshRooms();
            if (type === ACTIVE_SESSION_KEY) {
                activeSessionHeartbeat = getActiveSessionHeartbeat();
                // The blob is the source of truth for the setting too, so a
                // change made on another device lands here. Only write when
                // the value actually differs: a focused peer republishes the
                // same grace every 30s, and each of those would otherwise be
                // a pointless localStorage write, forever.
                if (activeSessionHeartbeat) {
                    const remoteGrace = normalizeGraceMs(
                        activeSessionHeartbeat.graceMs,
                    );
                    if (remoteGrace !== settingsState.activeSessionGraceMs)
                        setActiveSessionGraceMs(remoteGrace);
                }
            }
        });

        // ── Back button ───────────────────────────────────────────────────
        // Native (Capacitor): the hardware back button fires the App plugin's
        // backButton event. Run the shared dismiss logic; exit the app only
        // when there's nothing left to dismiss.
        // Web: intercept popstate against a pushed history "guard" entry.
        let nativeBackHandle: { remove: () => void } | undefined;
        let nativeUrlHandle: { remove: () => void } | undefined;
        let onPopState: (() => void) | undefined;

        if (Capacitor.isNativePlatform()) {
            const handleZamDeepLink = (rawUrl: string) => {
                const parsed = parseZamDeepLinkUrl(rawUrl);
                if (!parsed) return;
                // A tapped Bark / ntfy / push-PWA notification is the user
                // opening the app: count it as input, so the read-receipt gate
                // (idle after 3 min without input) marks the room read and the
                // relay then clears the provider's notification.
                noteUserInput();
                const { userId: resolvedUserId, joinCall } = resolveZamDeepLink(
                    parsed,
                    accountsState.registry.accounts.map((a) => ({
                        userId: a.userId,
                        pushTag: a.pushTag,
                        pwaPushTags: getPwaPushTags(a.userId),
                    })),
                );
                // Perhaps a push PWA set up since the last check: this tap only
                // opens the room, the next one can join.
                if (parsed.joinCall && !joinCall && parsed.pushTag)
                    void refreshPwaPushTags(getClient());
                if (!resolvedUserId && parsed.pushTag) {
                    console.warn(
                        "[push] deep link pushTag not found in account registry:",
                        parsed.pushTag,
                    );
                }
                openRoomFromNotification(
                    parsed.roomId,
                    resolvedUserId,
                    joinCall,
                    parsed.eventId,
                );
            };
            App.getLaunchUrl()
                .then((launch) => {
                    if (!launch?.url || launch.url === handledLaunchDeepLink)
                        return;
                    if (!parseZamDeepLinkUrl(launch.url)) return;
                    handledLaunchDeepLink = launch.url;
                    handleZamDeepLink(launch.url);
                })
                .catch(() => {});
            App.addListener("appUrlOpen", (e) => handleZamDeepLink(e.url)).then(
                (h) => (nativeUrlHandle = h),
            );
            App.addListener("backButton", () => {
                if (handleBack()) return;
                App.exitApp();
            }).then((h) => (nativeBackHandle = h));
        } else if (useBackGuard) {
            let lastBackTs = 0;
            onPopState = () => {
                if (!interfaceState.isMobile) return;
                const now = Date.now();
                if (now - lastBackTs < 100) return; // dedupe double-fire
                lastBackTs = now;
                if (handleBack()) {
                    ensureBackGuard();
                } else {
                    // Nothing to dismiss & drawer open → real back navigation.
                    window.removeEventListener("popstate", onPopState!);
                    history.back();
                }
            };
            window.addEventListener("popstate", onPopState);
            ensureBackGuard();
        }

        bootMark("shell-mount-done");
        return () => {
            // Deferred notifications must not land after teardown/logout.
            for (const t of pendingNotifyTimers) window.clearTimeout(t);
            pendingNotifyTimers.clear();
            // Close what we posted before dropping the handles: an expiry
            // unmounts this component in place and the popups would otherwise
            // outlive the session with a live onclick closure attached.
            closeAllPostedNotifications();
            // The service worker's popups outlive this component too, and not
            // every unmount comes through a clearAllNotificationSurfaces()
            // caller: "Add account" just routes to /?add, which flips the view
            // to login and unmounts us with account A's SW notifications still
            // up. Clear before dropping the registration — after it, nobody can.
            clearServiceWorkerNotifications();
            // Android's tray survives the unmount the same way, and it is the
            // surface that shows a sender name and message text — leaving it up
            // would sit account A's content above account B's session.
            clearDeliveredNativeNotifications();
            unregisterPageSurface();
            unregisterSwSurface();
            unregisterNativeSurface();
            stopPushDecrypt();
            unsubRooms();
            unsubRedactionForget();
            unsubTimeline();
            unsubDecryptedNotify();
            unsubThreadNotify();
            unsubStickerAttachments();
            unsubMissedNotify();
            unsubCustomNotify();
            unsubReceipts();
            unsubReceiptsLoaded();
            unsubMarkedUnread();
            unsubReadConfirmed();
            unsubFavourites();
            unsubOwnProfile();
            unsubPrivateData();
            unsubRecentEmoji();
            unsubCustomization();
            unsubThemeFont();
            unsubInitialsShift();
            unsubIgnored();
            unsubInviteBlocking();
            unsubSoftIgnore();
            unsubServerNotices();
            unsubPresence();
            unsubVoice();
            unsubIncoming();
            unsubLiveLocation();
            unsubOutbox();
            unsubMediaPreview();
            unsubEventIndex();
            unsubPeerSearch();
            unsubRoomPrefetch();
            unsubBackgroundRelease();
            unsubHistoryTrim();
            unsubVerification();
            unsubPlugins();
            unsubAccountData();
            unsubLocalEcho();
            unsubThreadNames();
            unsubPermissions();
            unsubMentionGroups();
            unsubThreadSummaries();
            unsubUpdateWatch();
            stopDesktopPushOpen();
            stopDesktopPushReply();
            stopRichPresence();
            stopGameQuiet();
            stopWatchingKeyboard();
            stopTrackingViewport();
            window.removeEventListener("focus", onWindowFocus);
            for (const type of inputEvents)
                window.removeEventListener(type, onUserInput);
            window.clearTimeout(heartbeatTimer);
            nativeBackHandle?.remove();
            nativeUrlHandle?.remove();
            if (onPopState) window.removeEventListener("popstate", onPopState);
            delete (window as any).__matrixOpenRoom;
            delete (window as any).__matrixInviteFromNotification;
            document.removeEventListener(
                "visibilitychange",
                onVisibleSettleDeclines,
            );
            delete (window as any).__matrixKeyboardContent;
            stopAccountRefresher?.();
            stopAccountRefresher = null;
            stopAccountPoller?.();
            stopAccountPoller = null;
            unsubNativeAnswer();
            unsubNativeTap();
            unsubListings();
            clearTimeout(listingWarmTimer);
            if ("serviceWorker" in navigator) {
                navigator.serviceWorker.removeEventListener(
                    "message",
                    onSwMessage,
                );
            }
        };
    });

    // Android: a picture of the last screen covers a cold start until the chat
    // (or the other first screen) is up. A chat without messages never gets
    // there, hence the limit.
    const FIRST_SCREEN_WAIT_MS = 2500;
    // Until then there is nothing worth a new picture either: a permission
    // dialog over the fading splash pauses the app, too.
    let firstScreenUp = $state(false);
    onMount(() => {
        if (!launchPictureAvailable()) return;
        startLaunchPicture();
        const deadline = performance.now() + FIRST_SCREEN_WAIT_MS;
        let frame = requestAnimationFrame(function check() {
            const expectsChat =
                roomsState.activeRoomId !== null &&
                interfaceState.callViewRoomId !== roomsState.activeRoomId &&
                !interfaceState.globalSearchOpen &&
                !roomsState.showInbox &&
                !roomsState.draftDm;
            if (firstScreenShown(expectsChat) || performance.now() > deadline) {
                firstScreenUp = true;
                launchPageReady();
            } else frame = requestAnimationFrame(check);
        });
        return () => {
            cancelAnimationFrame(frame);
            setLaunchPictureAllowed(false);
        };
    });
    $effect(() => {
        setLaunchPictureAllowed(
            launchPictureAllowed({
                shellShown: auth.isAuthenticated && firstScreenUp,
                modal:
                    interfaceState.modal !== null ||
                    showWhatsNew ||
                    joinConsentState.pending !== null ||
                    meshConsentState.pending !== null,
                sheet: interfaceState.sheetClose !== null,
                subPage: interfaceState.subPageClose !== null,
                sidebar: interfaceState.sidebar !== null,
                lightbox: interfaceState.lightboxOpen,
                debugPanel: interfaceState.debugOpen,
                call:
                    interfaceState.callViewRoomId !== null ||
                    voiceCallState.videoTiles.length > 0 ||
                    incomingCallsState.ringing.length > 0,
                verification:
                    verificationState.active !== null ||
                    verificationState.incoming.length > 0,
                encryptionSetup: onboardingState.encryptionSetupOpen,
                messageSelection: messageSelection.active,
                streamerMode: settingsState.streamerMode,
            }),
        );
    });

    // Update rooms list and fetch full hierarchy when selected space changes
    $effect(() => {
        const spaceId = roomsState.activeSpaceId; // only dependency we want
        const rooms = spaceId ? getRoomsInSpace(spaceId) : [];
        roomsState.roomsInSpace = rooms;

        if (spaceId) {
            // Opening a space is a natural moment to catch a joined child room
            // that incremental sync dropped (heals in place, no reload).
            scheduleJoinedRoomsReconcile();
            // The spinner is set inside requestHierarchy's force branch: a
            // coalesced request returns early and must leave the flag exactly
            // as it found it, or it would strand.
            requestHierarchy(spaceId, true);
        } else {
            // Home requests no hierarchy, so no live request can own the flag
            // here. Without this, leaving a space while its fetch is in flight
            // strands the spinner (the result drops on the space check) and
            // suppresses RoomList's "No rooms yet" hint.
            roomsState.hierarchyLoading = false;
        }
    });

    // Re-entrancy guard: handleLogout awaits for up to 4s, and a second run
    // in that window would remove the successor account from the registry.
    let loggingOut = false;

    async function handleLogout() {
        if (loggingOut) return;
        loggingOut = true;
        forgetLaunchPicture();
        // A live call must not survive logout.
        leaveCall();
        // Take the notifications down FIRST: everything below is bounded by a
        // 4s race and then a reload, and a notification left up outlives all
        // of it — with the previous account's sender and message text on it.
        clearAllNotificationSurfaces();
        const client = getClient();
        // Fire the network teardown in the background — don't let a slow/hung
        // request (common on mobile) block the UI from logging out locally.
        if (client) unregisterPush(client).catch(() => {});
        if (client) teardownWebPush(client).catch(() => {});
        clearNativeSession().catch(() => {});
        clearServiceWorkerAuth();
        // Rich presence must come off the profile before the token dies.
        await clearRichPresenceForSignOut();
        // Give the server-side token invalidation and the local store wipe a
        // bounded window to finish, then leave via a full reload so no store
        // state survives into the successor account's boot.
        await Promise.race([
            logout(),
            new Promise((resolve) => setTimeout(resolve, 4000)),
        ]);
        // Clear local session and leave. Leaving stops writes still running, so
        // they get a moment to finish.
        await Promise.race([
            clearSession(),
            new Promise((resolve) => setTimeout(resolve, 2000)),
        ]);
        // Another account's token refresh must not be cut off by the reload.
        await settleTokenRefreshes({ maxMs: 5000, leave: true });
        window.location.replace("/");
    }

    // Derive directly from activeRoomId (a stable string) rather than the room arrays,
    // so sync-triggered array refreshes don't invalidate this derived and remount MessageArea.
    const activeRoom = $derived.by(() => {
        void roomsState.roomsTick; // re-derive when rooms refresh (e.g. after joining)
        const id = roomsState.activeRoomId;
        if (!id) return null;
        // A cached stand-in opens too. When the app boots with no network the
        // saved room list is the only source, and its cached timeline is what
        // MessageArea shows (read-only) until sync delivers the live room.
        return getLiveRoom(id) ?? getRoom(id);
    });

    // Subtle room-switch fade of the call view and the popped-out notice. In the
    // chat only the messages fade (MessageArea): its header answers the tap at
    // once. A WAAPI opacity animation on the (stable) room-pane wrapper — NOT a
    // {#key} remount, which would tear down and rebuild MessageArea on every
    // switch (see the activeRoom-derived comment above). WAAPI is not
    // suppressed by the app.css reduce-motion rule, so motionOK() is the real gate;
    // it is read inside untrack() so toggling reduce-motion never fires a fade, and
    // .animate() is a DOM call (not an SDK send) so it is safe inside the effect.
    const ROOM_FADE_MS = 120;
    let roomPaneEl = $state<HTMLDivElement>();
    // A string, so the effect below only re-runs for a different room: it read
    // `activeRoom` itself, whose object changes when sync swaps the saved
    // stand-in for the live room, and that replayed the fade as a flash.
    // No room on screen: the main area shows search, the inbox, a new DM or an
    // overview. MessageArea renders the notifications panel otherwise.
    const roomlessView = $derived(
        interfaceState.globalSearchOpen ||
            roomsState.showInbox ||
            !!roomsState.draftDm ||
            !activeRoom,
    );
    const activeRoomIdForFade = $derived(activeRoom?.roomId);
    $effect(() => {
        const rid = activeRoomIdForFade;
        const el = roomPaneEl;
        if (!rid || !el) return;
        untrack(() => {
            const showsCall =
                interfaceState.callViewRoomId === rid ||
                (callPopoutState.open && callPopoutState.roomId === rid);
            if (!showsCall || !motionOK()) return;
            el.animate([{ opacity: 0 }, { opacity: 1 }], {
                duration: ROOM_FADE_MS,
                easing: "ease-out",
            });
        });
    });
    // The bars of the screen lie over the page (viewport-fit=cover), so each pane
    // keeps its content clear of them. The room does so itself, because its
    // drawers cover the whole height; a composer also pads its own bottom edge.
    const mainEdges = $derived.by(() => {
        const coveredBySearchOrInbox =
            interfaceState.globalSearchOpen || roomsState.showInbox;
        if (coveredBySearchOrInbox) return "pt-safe pb-safe";
        if (roomsState.draftDm) return "pt-safe";
        const showsTimeline =
            activeRoom &&
            interfaceState.callViewRoomId !== activeRoom.roomId &&
            !(
                callPopoutState.open &&
                callPopoutState.roomId === activeRoom.roomId
            );
        return showsTimeline ? "" : "pt-safe pb-safe";
    });
    const notificationCount = $derived.by(() => {
        return getNotificationCount();
    });

    $effect(() => {
        updateFaviconBadge(notificationCount).catch(() => {});
    });
    onMount(() => () => {
        updateFaviconBadge(0).catch(() => {});
    });

    // Desktop tray icon: red dot while there are unread pings.
    $effect(() => {
        setTrayUnread(notificationCount > 0);
        return () => setTrayUnread(false);
    });
</script>

<svelte:head>
    <title
        >{notificationCount > 0
            ? t("appShell.zam", { notificationCount })
            : "Zam"}</title
    >
</svelte:head>

<svelte:window onkeydown={onWindowKeydown} />

{#if !auth.isAuthenticated}
    <div
        role="status"
        class="flex items-center justify-center bg-zam-backgroundTertiary"
        style="min-height: 100vh; min-height: 100dvh;"
    >
        <div class="flex items-center gap-3 text-zam-textMuted">
            <div
                aria-hidden="true"
                class="w-6 h-6 border-2 border-current border-t-transparent rounded-full animate-spin"
            ></div>
            <span>{t("appShell.redirecting")}</span>
        </div>
    </div>
{:else}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <!-- The panel arrangement (servers, rooms, chat, member list) keeps the
         same left-to-right order in every language; each panel's contents
         get the UI direction back via `dir={uiDir}` wrappers below. -->
    <div
        dir="ltr"
        data-zam-region="app"
        data-floating-composer={settingsState.floatingComposer || undefined}
        class="flex overflow-hidden bg-zam-background animate-fade-in"
        style="position: fixed; inset: 0; padding-inline: env(safe-area-inset-left, 0px) env(safe-area-inset-right, 0px);"
        ontouchstart={drawerDragStart}
        use:fitAboveKeyboard
    >
        <!-- Sync-state indicator: an unobtrusive, non-blocking floating pill (see
             ReconnectPill) instead of a full-width bar that overlaid the header
             and read as "the app is frozen". Offline never locks the app. -->
        <ReconnectPill syncState={auth.syncState} />

        {#if !interfaceState.isMobile}
            <!-- Desktop: permanent sidebars + full-width profile footer -->
            <div
                class="relative flex flex-col flex-shrink-0 min-h-0"
                style="width: calc(4.5rem + {roomListWidth}px);"
            >
                <div class="flex flex-1 min-h-0 overflow-hidden">
                    <SpaceSidebar onOpenSpaceSettings={openRoomSettings} />
                    <div class="contents" dir={uiDir}>
                        <RoomList
                            onOpenSpaceSettings={openRoomSettings}
                            onOpenRoomSettings={openRoomSettings}
                        />
                    </div>
                </div>
                <div class="contents" dir={uiDir}>
                    <UpdateBanner />
                    <ProfileFooter
                        onLogout={handleLogout}
                        onSettings={openAppSettings}
                    />
                </div>
                <!-- Room-list resize grip (right edge) -->
                <!-- A focusable separator is the ARIA window-splitter pattern. -->
                <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
                <div
                    role="separator"
                    aria-orientation="vertical"
                    aria-label={t("appShell.resizeRoomList")}
                    aria-valuenow={roomListWidth}
                    aria-valuemin={ROOM_LIST_MIN_W}
                    tabindex="0"
                    title={t("appShell.resizeRoomList")}
                    class="absolute inset-y-0 -right-1 w-2 z-20 cursor-col-resize touch-none hover:bg-zam-accent/40 focus-visible:bg-zam-accent/40 transition-colors"
                    onpointerdown={startRoomListResize}
                    ondblclick={() => {
                        roomListWidth = clampRoomListWidth(240);
                        saveRoomListWidth();
                    }}
                    onkeydown={onRoomListResizeKey}
                ></div>
            </div>
        {:else}
            <!-- Mobile: animated drawer + backdrop -->
            <!-- svelte-ignore a11y_click_events_have_key_events -->
            <!-- Backdrop and edge shadow are written per frame by drawerFrame.ts; the
                 style: directives only set their rest value at a settle boundary. -->
            <div
                bind:this={drawerBackdropEl}
                class="fixed inset-0 z-30 bg-black will-change-[opacity]"
                style:opacity={leftBackdropRest}
                style:pointer-events={isDragging || drawerTranslate === 0
                    ? "auto"
                    : "none"}
                ontouchstart={drawerDragStart}
                onclick={() => {
                    if (!isDragging) interfaceState.leftOpen = false;
                }}
            ></div>
            <div
                bind:this={drawerEl}
                bind:offsetWidth={drawerWidth}
                class="fixed inset-y-0 left-0 z-40 flex flex-col w-[19.5rem] will-change-transform"
                style:transform="translateX({drawerTranslate * DIR}px)"
                data-drawer-motion={drawerMotion ?? undefined}
                inert={leftInert}
                aria-hidden={leftInert ? "true" : undefined}
            >
                <div class="flex flex-1 min-h-0 overflow-hidden">
                    <SpaceSidebar onOpenSpaceSettings={openRoomSettings} />
                    <div class="contents" dir={uiDir}>
                        <RoomList
                            onOpenSpaceSettings={openRoomSettings}
                            onOpenRoomSettings={openRoomSettings}
                        />
                    </div>
                </div>
                <div class="contents" dir={uiDir}>
                    <ProfileFooter
                        onLogout={handleLogout}
                        onSettings={() => {
                            openAppSettings();
                            interfaceState.leftOpen = false;
                        }}
                    />
                </div>
                <!-- Edge shadow, outside the drawer box and in its layer. It is
                     invisible at rest and faded in by the frame writes, so the
                     moving drawer itself never repaints for it. -->
                <div
                    bind:this={drawerShadowEl}
                    class="pointer-events-none absolute inset-y-0 left-full w-6 will-change-[opacity]"
                    style="background: linear-gradient(to right, rgba(0,0,0,0.45), rgba(0,0,0,0));"
                ></div>
            </div>
        {/if}

        <main
            dir={uiDir}
            class="flex flex-1 min-w-0 overflow-hidden bg-zam-background {mainEdges} {roomlessView
                ? 'relative'
                : ''}"
        >
            {#if interfaceState.globalSearchOpen}
                {#await loadMessageSearchPanel() then { default: MessageSearchPanel }}
                    <MessageSearchPanel
                        spaceId={interfaceState.globalSearchSpaceId}
                        onClose={closeGlobalSearch}
                        onMenuOpen={() => (interfaceState.leftOpen = true)}
                    />
                {/await}
            {:else if roomsState.showInbox}
                {#await loadInboxPanel() then { default: InboxPanel }}
                    <InboxPanel
                        isMobile={interfaceState.isMobile}
                        onMenuOpen={() => (interfaceState.leftOpen = true)}
                    />
                {/await}
            {:else if roomsState.draftDm}
                {#await loadDraftDmView() then { default: DraftDmView }}
                    <DraftDmView
                        userId={roomsState.draftDm.userId}
                        encrypt={roomsState.draftDm.encrypt}
                        isMobile={interfaceState.isMobile}
                        onMenuOpen={() => (interfaceState.leftOpen = true)}
                    />
                {/await}
            {:else if activeRoom}
                <div
                    bind:this={roomPaneEl}
                    class="flex flex-1 min-w-0 overflow-hidden"
                >
                    {#if callPopoutState.open && callPopoutState.roomId === activeRoom.roomId}
                        <CallPoppedOutNotice />
                    {:else if interfaceState.callViewRoomId === activeRoom.roomId}
                        {#await loadCallView() then { default: CallView }}
                            <CallView
                                room={activeRoom}
                                isMobile={interfaceState.isMobile}
                                onMenuOpen={() =>
                                    (interfaceState.leftOpen = true)}
                            />
                        {/await}
                    {:else}
                        <MessageArea
                            room={activeRoom}
                            isMobile={interfaceState.isMobile}
                            onMenuOpen={() => (interfaceState.leftOpen = true)}
                            onOpenRoomSettings={openRoomSettings}
                        />
                    {/if}
                </div>
            {:else if roomsState.activeSpaceId !== null}
                {#await loadSpaceLandingPanel() then { default: SpaceLandingPanel }}
                    <SpaceLandingPanel
                        isMobile={interfaceState.isMobile}
                        onMenuOpen={() => (interfaceState.leftOpen = true)}
                        onOpenSettings={openRoomSettings}
                    />
                {/await}
            {:else}
                <!-- Home with no room selected: Zam mark, context copy and
                     big actions. Context copy and the mobile menu live in the
                     panel. The lazy fallback is empty so nothing flashes. -->
                {#await loadHomeLandingPanel() then { default: HomeLandingPanel }}
                    <HomeLandingPanel
                        isMobile={interfaceState.isMobile}
                        onMenuOpen={() => (interfaceState.leftOpen = true)}
                        onQuickAction={(mode) =>
                            shortcutActions?.openMode(mode)}
                    />
                {/await}
            {/if}
            {#if roomlessView && interfaceState.sidebar === "notifications"}
                {#await loadRoomlessNotifications() then { default: RoomlessNotifications }}
                    <RoomlessNotifications />
                {/await}
            {/if}
        </main>

        <!-- Settings overlay -->
        {#if interfaceState.modal === "app-settings"}
            <div class="contents" dir={uiDir}>
                {#await loadAppSettings() then { default: AppSettings }}
                    <AppSettings onClose={closeModal} onLogout={handleLogout} />
                {/await}
            </div>
        {/if}
    </div>
{/if}

{#if interfaceState.modal === "room-settings" && settingsRoom}
    {#await loadRoomSettings() then { default: RoomSettings }}
        <RoomSettings
            room={settingsRoom}
            onClose={closeModal}
            onUpdate={() => {
                if (roomsState.activeSpaceId)
                    roomsState.roomsInSpace = getRoomsInSpace(
                        roomsState.activeSpaceId,
                    );
            }}
        />
    {/await}
{/if}

{#if interfaceState.modal === "invite" && inviteDialogState.roomId}
    {#await loadInviteModal() then { default: InviteModal }}
        <InviteModal roomId={inviteDialogState.roomId} />
    {/await}
{/if}

{#if interfaceState.modal === "create-poll" && pollDialogState.roomId}
    {#await loadCreatePollDialog() then { default: CreatePollDialog }}
        <CreatePollDialog />
    {/await}
{/if}

{#if interfaceState.modal === "create-pack-image" && packImageCreatorState.request}
    {#await loadCreatePackImageDialog() then { default: CreatePackImageDialog }}
        {#key packImageCreatorState.request}
            <CreatePackImageDialog
                kind={packImageCreatorState.request.kind}
                roomId={packImageCreatorState.request.roomId}
                onDone={packImageCreatorState.request.onDone}
                onClose={closeModal}
            />
        {/key}
    {/await}
{/if}

{#if interfaceState.modal === "game-invite" && gameInviteDialogState.roomId}
    {#await loadGameInviteDialog() then { default: GameInviteDialog }}
        <GameInviteDialog />
    {/await}
{/if}

{#if interfaceState.modal === "share-location" && locationDialogState.roomId}
    {#await loadShareLocationDialog() then { default: ShareLocationDialog }}
        <ShareLocationDialog />
    {/await}
{/if}

{#if interfaceState.modal === "plugin-popover"}
    {#await loadPluginPopoverHost() then { default: PluginPopoverHost }}
        <PluginPopoverHost />
    {/await}
{/if}

<PluginOverlayHost />

{#if interfaceState.modal === "share-target" && shareInboxState.payload}
    {#await loadShareTargetSheet() then { default: ShareTargetSheet }}
        <ShareTargetSheet />
    {/await}
{/if}

<!-- The pop-out window already shows the whole call: no floating video too. -->
{#if !callPopoutState.open && (voiceCallState.videoTiles.length > 0 || callPipState.windowOpen)}
    <div class="contents" dir={uiDir}>
        {#await loadCallPipOverlay() then { default: CallPipOverlay }}
            <CallPipOverlay />
        {/await}
    </div>
{/if}

{#if incomingCallsState.ringing.length > 0 || verificationState.incoming.length > 0}
    <div
        class="fixed top-[calc(1rem_+_env(safe-area-inset-top,0px))] right-4 z-50 flex flex-col gap-2"
    >
        {#each incomingCallsState.ringing as roomId (roomId)}
            <IncomingCallCard
                {roomId}
                onAccept={acceptIncomingCall}
                onDecline={declineIncomingCall}
            />
        {/each}
        {#each verificationState.incoming as controller (controller.id)}
            <VerificationRequestCard {controller} />
        {/each}
    </div>
{/if}

{#if verificationState.active}
    {#await loadVerificationModal() then { default: VerificationModal }}
        <VerificationModal />
    {/await}
{/if}
{#if onboardingState.encryptionSetupOpen}
    {#await loadEncryptionSetupDialog() then { default: EncryptionSetupDialog }}
        <EncryptionSetupDialog />
    {/await}
{/if}

<!-- Opened by the Ctrl+Shift+T / Ctrl+Shift+N shortcuts. -->
<QuickActions headless bind:this={shortcutActions} />
{#if quickSwitcherOpen && interfaceState.modal === "quick-switcher"}
    {#await loadQuickSwitcher() then { default: QuickSwitcher }}
        <QuickSwitcher onClose={closeModal} />
    {/await}
{/if}
{#if shortcutsHelpOpen && interfaceState.modal === "keyboard-shortcuts"}
    {#await loadKeyboardShortcutsDialog() then { default: KeyboardShortcutsDialog }}
        <KeyboardShortcutsDialog
            onClose={closeModal}
            onCustomize={() => openAppSettingsTab("keybinds")}
        />
    {/await}
{/if}

{#if interfaceState.modal === "add-widget" && interfaceState.addWidgetRoomId}
    {#await loadAddWidgetDialog() then { default: AddWidgetDialog }}
        <AddWidgetDialog
            roomId={interfaceState.addWidgetRoomId}
            onAdded={showWidgetsSidebar}
        />
    {/await}
{/if}

{#if interfaceState.modal === "widget-launch-add"}
    {#await loadWidgetLaunchAddDialog() then { default: WidgetLaunchAddDialog }}
        <WidgetLaunchAddDialog />
    {/await}
{/if}

{#if showWhatsNew}
    {#await loadWhatsNewModal() then { default: WhatsNewModal }}
        <WhatsNewModal onClose={dismissWhatsNew} lastSeen={whatsNewSince} />
    {/await}
{/if}

<ErrorToasts />
<StickerDragOverlay />
<ScreenSharePicker />

<UpdateToastWatch />
<IdentityChangeBanner />
<JoinConsentDialog />
<MeshConsentDialog />
<PwaIntegration />

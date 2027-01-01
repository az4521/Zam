<script lang="ts">
    import { renderPlainTextWithTwemoji } from "$lib/utils/twemojiText";
    import MenuAttentionDot from "$lib/components/layout/MenuAttentionDot.svelte";
    import { t } from "$lib/i18n";
    import { tick, untrack } from "svelte";
    import SoundConfetti from "./SoundConfetti.svelte";
    import { flip } from "svelte/animate";
    import { scale } from "svelte/transition";
    import type { Room } from "matrix-js-sdk";
    import {
        Mic,
        MicOff,
        Headphones,
        HeadphoneOff,
        PhoneOff,
        Phone,
        Volume2,
        VolumeX,
        Video,
        VideoOff,
        MonitorUp,
        MonitorOff,
        RefreshCw,
        FileVideo,
        EllipsisVertical,
        MonitorSmartphone,
        Settings,
        Ear,
        Bluetooth,
        ExternalLink,
        PictureInPicture2,
        LayoutGrid,
        MessageSquare,
    } from "lucide-svelte";
    import { longPress } from "$lib/actions/longPress";
    import Avatar from "$lib/components/ui/Avatar.svelte";
    import CallParticipantMenu from "$lib/components/layout/CallParticipantMenu.svelte";
    import ScreenShareQualityPopover from "$lib/components/layout/ScreenShareQualityPopover.svelte";
    import VoiceCallOverflowMenu from "$lib/components/layout/VoiceCallOverflowMenu.svelte";
    import SoundboardButton from "$lib/components/layout/SoundboardButton.svelte";
    import CallWidgetsButton from "$lib/components/layout/CallWidgetsButton.svelte";
    import CallWidgetLayer from "$lib/components/layout/CallWidgetLayer.svelte";
    import { pluginMount } from "$lib/plugins/pluginMount";
    import {
        callControlItems,
        callPanelItems,
        callTileDecorationItems,
    } from "$lib/plugins/pluginCall.svelte";
    import CallEncryptionBadge from "$lib/components/layout/CallEncryptionBadge.svelte";
    import UserProfileCard from "$lib/components/ui/UserProfileCard.svelte";
    import VideoTile from "$lib/components/layout/VideoTile.svelte";
    import {
        fileShareState,
        fileShareSupported,
    } from "$lib/stores/fileShare.svelte";
    import {
        deviceCountByUser,
        devicesByUser,
        callTileStatus,
    } from "$lib/utils/callTileStatus";
    import {
        requestDeviceLabels,
        callDeviceLabelsFor,
    } from "$lib/stores/callDeviceLabels.svelte";
    import {
        getOwnDeviceId,
        getRoomCallMemberships,
        getRoomDisplayName,
        getMemberName,
        getMemberAvatar,
        resumeVoicePlayback,
        getDirectRoomIds,
        getShownUnreadInfo,
    } from "$lib/matrix/client";
    import {
        voiceCallState,
        joinCall,
        leaveCall,
        toggleCallMute,
        toggleCallDeafen,
        toggleCamera,
        toggleScreenShare,
        canChangeShareSource,
        changeScreenShareSource,
        toggleFileShare,
        toggleShareAudioMute,
        focusTile,
        clearFocus,
        participantAudioFor,
        toggleSpeaker,
        resumeHeldCall,
    } from "$lib/stores/voiceCall.svelte";
    import {
        dedupeParticipants,
        callControlMode,
        isRecentlyLeftHere,
    } from "$lib/utils/voiceCall";
    import {
        assignCameras,
        screenShareSupportedHere,
    } from "$lib/utils/videoTiles";
    import { widgetIdFromTileKey } from "$lib/utils/callWidgets";
    import {
        canManageWidgets,
        listRoomWidgets,
        onRoomWidgetsChange,
    } from "$lib/matrix/widgetHost";
    import type { RoomWidget } from "$lib/utils/widgets";
    import {
        callPopoutSupported,
        openCallPopout,
    } from "$lib/stores/callPopout.svelte";
    import {
        showChatView,
        openSidebar,
        openModal,
        clearModalIfOwner,
        interfaceState,
    } from "$lib/stores/interface.svelte";
    import { roomsState } from "$lib/stores/rooms.svelte";
    import { auth } from "$lib/stores/auth.svelte";
    import { settingsState } from "$lib/stores/settings.svelte";
    import { motionOK } from "$lib/utils/motionPreference";

    // Subtle join/leave motion for call tiles. Durations collapse to 0 when the
    // user (or their OS) asks for reduced motion — same gate ErrorToasts uses.
    // flip repositions the surviving tiles; scale gives the entering/leaving
    // tile a soft grow/shrink + fade. Kept short and understated (Discord-like),
    // never flashy. Read live at directive-eval time so a mid-session preference
    // change is honoured for free.
    const TILE_FLIP_MS = 200;
    const TILE_IN_MS = 180;
    const TILE_OUT_MS = 140;
    const tileFlip = () => ({ duration: motionOK() ? TILE_FLIP_MS : 0 });
    const tileIn = () => ({
        duration: motionOK() ? TILE_IN_MS : 0,
        start: 0.85,
        opacity: 0,
    });
    const tileOut = () => ({
        duration: motionOK() ? TILE_OUT_MS : 0,
        start: 0.85,
        opacity: 0,
    });

    interface Props {
        room: Room;
        isMobile?: boolean;
        onMenuOpen?: () => void;
        /** Set in the call's pop-out window (CallPopoutView): the header button
         *  brings the call back to the main window. */
        popout?: { onReturn: () => void };
    }
    let { room, isMobile = false, onMenuOpen, popout }: Props = $props();

    // Capture support is fixed for the session (no runtime change), so a plain
    // const is enough — used to hide the share-screen button where unsupported.
    const screenShareSupported = $derived(screenShareSupportedHere());

    // Live SDK objects mutate in place, so every read of call/room state hangs
    // off a tick: voiceTick for the roster, roomsTick for names and avatars.
    // Pre-dedupe roster: dedupeParticipants collapses a user's devices to one
    // tile; deviceCountByUser reads the raw list so we can badge multi-device.
    const rawCallMemberships = $derived(
        (void voiceCallState.voiceTick, getRoomCallMemberships(room)),
    );
    const participants = $derived(dedupeParticipants(rawCallMemberships));
    const deviceCounts = $derived(deviceCountByUser(rawCallMemberships));
    const devicesOf = $derived(devicesByUser(rawCallMemberships));
    // Device names come from the crypto store (cache only). Fetch them for
    // anyone joined from more than one device; the store dedupes by age.
    $effect(() => {
        const multi = [...deviceCounts]
            .filter(([, n]) => n > 1)
            .map(([id]) => id);
        if (multi.length > 0) untrack(() => void requestDeviceLabels(multi));
    });
    /** Display label for each of a user's devices, earliest joined first. */
    function deviceLabelsFor(userId: string): string[] {
        return callDeviceLabelsFor(
            userId,
            devicesOf.get(userId) ?? [],
            auth.userId,
            getOwnDeviceId(),
            t("callView.thisDevice"),
        );
    }
    const inThisCall = $derived(voiceCallState.roomId === room.roomId);
    const controlMode = $derived(
        callControlMode({
            inThisCall,
            participantUserIds: participants.map((p) => p.userId),
            selfUserId: auth.userId,
            recentlyLeftHere: isRecentlyLeftHere(
                voiceCallState.lastLeftCall,
                room.roomId,
                Date.now(),
            ),
        }),
    );
    const speaking = $derived(voiceCallState.speakingUserIds);
    // Contract: a user absent from this set is unmuted, never "unknown".
    const muted = $derived(voiceCallState.mutedUserIds);

    // Video tiles for THIS call. `voiceCallState.videoTiles` is global — it
    // holds the tiles of whichever call we are connected to, whatever room that
    // is — so every read is gated on `inThisCall`. Without that, viewing another
    // room's call surface mid-call renders the connected room's cameras and
    // screenshares under this room's header (and the screenTiles term below
    // suppresses this room's "No one is in this call"). Reachable before by
    // peeking at a call mid-call; routine now that clicking a video room lands
    // here. Split so a camera can replace a participant's avatar while their
    // screenshare gets its own tile. Gated on voiceTick like every other
    // live-object read.
    const cameras = $derived(
        (void voiceCallState.voiceTick,
        assignCameras(
            participants,
            inThisCall
                ? voiceCallState.videoTiles.filter((t) => t.source === "camera")
                : [],
        )),
    );
    // Tiles of their own: screenshares, and the cameras of a participant's
    // further devices.
    const screenTiles = $derived(
        (void voiceCallState.voiceTick,
        inThisCall
            ? [
                  ...voiceCallState.videoTiles.filter(
                      (t) => t.source === "screenshare",
                  ),
                  ...cameras.extra,
              ]
            : []),
    );
    const focusedTile = $derived(
        (void voiceCallState.voiceTick,
        (inThisCall
            ? voiceCallState.videoTiles.find(
                  (t) => t.key === voiceCallState.focusedTileKey,
              )
            : undefined) ?? null),
    );

    // Open call widgets, shown as tiles. The room's widget entries are read
    // from state; widgetTick bumps when one changes. Only this room's call
    // shows them. The pop-out window cannot reach the widget API, so there it
    // only knows the ids and the tiles say to open the widget in the main window.
    let widgetTick = $state(0);
    $effect(() => {
        const rid = room.roomId;
        return onRoomWidgetsChange(rid, () => {
            widgetTick++;
        });
    });
    const openWidgets = $derived.by((): RoomWidget[] => {
        void widgetTick;
        const ids = voiceCallState.callWidgetIds;
        if (!inThisCall || popout || ids.length === 0) return [];
        return listRoomWidgets(room.roomId).filter((w) => ids.includes(w.id));
    });
    // Before joining, the call controls (and their widgets button) are not
    // shown, so the header offers the room's widgets instead: it switches to
    // the chat with the widgets panel open. Same visibility rule as the chat
    // header's button: the room has widgets or the user may add one.
    const showHeaderWidgets = $derived.by(() => {
        void widgetTick;
        void roomsState.roomsTick;
        if (inThisCall) return false;
        return (
            listRoomWidgets(room.roomId).length > 0 ||
            canManageWidgets(room.roomId)
        );
    });
    const chatUnread = $derived(
        (void roomsState.unreadTick, getShownUnreadInfo(room)),
    );
    function openWidgetsInChat(): void {
        showChatView();
        openSidebar("widgets", () => {});
    }
    // Every widget tile in this call's layout, in grid and filmstrip order.
    const tileWidgetIds = $derived(
        popout
            ? inThisCall
                ? voiceCallState.callWidgetIds
                : []
            : openWidgets.map((w) => w.id),
    );
    const focusedWidgetId = $derived.by(() => {
        const id = widgetIdFromTileKey(voiceCallState.focusedTileKey);
        return id !== null && tileWidgetIds.includes(id) ? id : null;
    });
    // Filmstrip shows every open widget but the one on the stage.
    const stripWidgetIds = $derived(
        tileWidgetIds.filter((id) => id !== focusedWidgetId),
    );
    const spotlightShown = $derived(
        focusedTile !== null || focusedWidgetId !== null,
    );
    // Anything that moves a slot. The layer re-measures when this changes.
    const layoutKey = $derived(
        [
            voiceCallState.focusedTileKey ?? "",
            tileWidgetIds.join(","),
            screenTiles.length,
            participants.length,
            spotlightShown,
        ].join("|"),
    );

    function tileLabel(
        identity: string,
        source: "camera" | "screenshare",
    ): string {
        const split = identity.lastIndexOf(":");
        const userId = identity.slice(0, split);
        const name = getMemberName(room, userId);
        const label =
            userId === auth.userId
                ? source === "screenshare"
                    ? t("callView.yourScreen")
                    : t("callView.you")
                : source === "screenshare"
                  ? t("callView.sScreen", { name })
                  : name;
        // Joined from several devices: say which one this is.
        const devices = devicesOf.get(userId) ?? [];
        if (devices.length < 2) return label;
        const [device] = callDeviceLabelsFor(
            userId,
            devices.filter((d) => d.deviceId === identity.slice(split + 1)),
            auth.userId,
            getOwnDeviceId(),
            t("callView.thisDevice"),
        );
        return device ? `${label} (${device})` : label;
    }

    // A tile's primary action lives on its wrapper <div> (click, contextmenu,
    // long-press). The keyboard/AT affordance is a real, empty <button>
    // stretched over the tile — a real button so Enter *and* Space activate it
    // natively (Space on a focused button never scrolls the page) and so we add
    // no keydown handler that could shadow the window-level Escape that clears
    // the spotlight.
    //
    // `pointer-events-none` is load-bearing, not decoration: VideoTile renders
    // its own Fullscreen <button> at bottom-right (and a <video>), so an overlay
    // that took part in hit-testing would sit on top of it and silently swallow
    // fullscreen, click-to-spotlight, right-click and long-press. Keeping it out
    // of hit-testing leaves every pointer gesture byte-identical to before;
    // keyboard and assistive-tech activation dispatch the click straight at the
    // button, which needs no hit-test. The ring is white (never the accent —
    // that colour already means "speaking/spotlighted" on these tiles) over a
    // 40% scrim so it still reads 3:1 against an all-white shared screen.
    const TILE_OVERLAY_BTN =
        "absolute inset-0 z-10 pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white focus-visible:bg-black/40";
    // The per-participant menu trigger: always visible (never hover-gated, or a
    // keyboard user could never reach it) and never gated on pointer type — a
    // visible affordance beats a long-press gesture nobody can discover. It
    // passes `interfaceState.isTouchscreen` as the menu's `touch` flag, not a
    // hardcoded false: the same device must not get a positioned popover (with
    // an <input type="range"> in it) from a tap on this button and a BottomSheet
    // from a long-press on the tile behind it. No
    // aria-haspopup: CallParticipantMenu renders a focus-trapped <div> of
    // buttons (a BottomSheet on touch) with neither role="menu" nor
    // role="dialog", and a popup role we cannot honour is worse than none.
    const TILE_MENU_BTN =
        "absolute z-20 rounded bg-black/60 text-white opacity-70 hover:opacity-100 focus-visible:opacity-100 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white";

    // focusTile() is a toggle, so the label has to say which way it goes.
    function spotlightLabel(key: string, label: string): string {
        return voiceCallState.focusedTileKey === key
            ? t("callView.exitSpotlightFor", { label })
            : t("callView.spotlight", { label });
    }

    // Spotlighting and un-spotlighting both flip `{#if focusedTile}`, which
    // tears down the entire tile subtree — including whichever overlay button
    // was just activated. Focus would fall back to <body>, dumping a keyboard
    // user at the top of the document and making them Tab through the whole
    // sidebar to get back into the call. Land them on the tiles container
    // instead: `tabindex="-1"` keeps it out of the tab order (it is a landing
    // spot, not a stop) while still accepting focus, and Tab from there
    // continues into the freshly rendered tiles.
    //
    // Both paths funnel through here so the five call sites cannot drift.
    // Only the overlay buttons call these: the wrapper <div>s own the pointer
    // (the overlays are `pointer-events-none`), so a mouse click never takes
    // this path and never moves focus.
    let tilesEl = $state<HTMLDivElement | undefined>();
    async function keepFocusInTiles(): Promise<void> {
        await tick();
        tilesEl?.focus();
    }
    function spotlightTile(key: string): void {
        focusTile(key);
        void keepFocusInTiles();
    }
    function backToGrid(): void {
        clearFocus();
        void keepFocusInTiles();
    }

    function onKeydown(e: KeyboardEvent): void {
        if (e.key === "Escape" && voiceCallState.focusedTileKey) {
            e.stopPropagation();
            clearFocus();
        }
    }
    const roomName = $derived(
        (void roomsState.roomsTick, getRoomDisplayName(room)),
    );
    const joining = $derived(voiceCallState.joinPendingRoomId === room.roomId);
    // roomsTick, not voiceTick: m.direct is account data that lands on a sync,
    // and the roster is frozen for the whole ring — see the tick split above
    // and ActiveCallBanner.svelte.
    const isDm = $derived(
        (void roomsState.roomsTick, getDirectRoomIds().has(room.roomId)),
    );
    // A DM call with nobody else in it yet: we are ringing them. Derived, not
    // stored — it stays until they join or we hang up, because a decline is
    // invisible to the caller without MSC4310. The `=== auth.userId` check
    // keeps "Ringing…" off the screen of a peer whose own membership has not
    // propagated yet.
    const ringingOut = $derived(
        inThisCall &&
            participants.length === 1 &&
            participants[0].userId === auth.userId &&
            isDm,
    );

    let participantMenu = $state<{
        userId: string;
        x: number;
        y: number;
        touch: boolean;
    } | null>(null);
    // Plain let: read only from event handlers, never from markup or an effect.
    let participantMenuToken = 0;

    // Release the shared modal slot if this row is destroyed while still
    // owning it (e.g. the room changes under an open picker) — otherwise the
    // slot strands and swallows the next Escape.
    $effect(() => () => clearModalIfOwner(participantMenuToken));

    // Sharing starts straight away: the picker asks what to share, and the
    // quality is changed live (the gear on your share tile). A quality step
    // before the picker was a second dialog in a row for every share.
    let sharePopover = $state<{ x: number; y: number } | null>(null);

    // While sharing, the share button opens a small menu instead: change the
    // source or stop. Not sharing, it starts a share as before.
    let shareMenu = $state<{ x: number; y: number } | null>(null);
    // Same reopen guard as the voice panel's More menu: the pointerdown that
    // dismisses the menu is followed by the click on the button itself.
    let shareMenuClosedAt = 0;
    const shareMenuEntries = $derived([
        ...(canChangeShareSource()
            ? [
                  {
                      id: "changeSource",
                      label: t("common.changeShareSource"),
                      icon: RefreshCw,
                      toggle: false,
                      active: false,
                      activeClass: "",
                  },
              ]
            : []),
        {
            id: "stopSharing",
            label: t("common.stopSharing"),
            icon: MonitorOff,
            toggle: false,
            active: false,
            activeClass: "",
        },
    ]);
    function onShareBtnClick(e: MouseEvent): void {
        if (!voiceCallState.screenSharing) {
            void toggleScreenShare();
            return;
        }
        if (shareMenu) return closeShareMenu();
        if (performance.now() - shareMenuClosedAt < 300) return;
        const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
        shareMenu = { x: r.left, y: r.top };
    }
    function closeShareMenu(): void {
        shareMenu = null;
        shareMenuClosedAt = performance.now();
    }
    function chooseShareMenu(id: string): void {
        if (id === "changeSource") void changeScreenShareSource();
        else void toggleScreenShare();
    }
    // A share that ends (including from the browser's own stop bar) must not
    // strand the menu open.
    $effect(() => {
        if (voiceCallState.screenSharing) return;
        untrack(() => {
            shareMenu = null;
        });
    });
    function openLiveQuality(e: MouseEvent): void {
        e.stopPropagation();
        const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
        sharePopover = { x: r.left, y: r.top };
    }

    // The browser's own "Stop sharing" control ends the share without touching
    // our popover, so it would strand open. Close it when the share goes away.
    // untrack() keeps the effect's only dependency the screenSharing flag —
    // writing sharePopover here never retriggers it.
    $effect(() => {
        if (voiceCallState.screenSharing) return;
        untrack(() => {
            sharePopover = null;
        });
    });

    function openParticipantMenu(
        userId: string,
        x: number,
        y: number,
        touch: boolean,
    ) {
        participantMenuToken = openModal(
            "call-participant-menu",
            () => (participantMenu = null),
        );
        participantMenu = { userId, x, y, touch };
    }
</script>

<svelte:window onkeydown={onKeydown} />

{#snippet widgetSlotNote()}
    {#if popout}
        <p class="px-3 text-sm text-zam-textMuted text-center">
            {t("callView.widgetInMainWindow")}
        </p>
    {/if}
{/snippet}

<div
    data-zam-region="call"
    class="flex-1 flex flex-col min-w-0 bg-zam-backgroundTertiary"
>
    <!-- Header -->
    <div
        class="h-12 px-4 flex items-center gap-2 flex-shrink-0 border-b border-zam-divider bg-zam-background"
    >
        {#if isMobile}
            <button
                onclick={onMenuOpen}
                class="icon-button relative p-1.5 -ms-1 flex-shrink-0"
                title={t("common.openRoomList")}
                aria-label={t("common.openRoomList")}
            >
                <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z" />
                </svg>
                <MenuAttentionDot />
            </button>
        {/if}
        <Volume2 size={20} class="text-zam-textMuted flex-shrink-0" />
        <h2 class="font-semibold text-zam-textPrimary truncate">
            {@html renderPlainTextWithTwemoji(roomName)}
        </h2>
        {#if inThisCall}
            <CallEncryptionBadge roomId={room.roomId} showLabel={!isMobile} />
        {/if}
        {#if ringingOut}
            <span class="text-sm text-zam-textMuted flex-shrink-0">
                {t("callView.ringing")}
            </span>
        {/if}
        <div class="flex-1"></div>
        {#if popout}
            <button
                onclick={popout.onReturn}
                class="icon-button p-1.5"
                title={t("callPopout.returnToMain")}
                aria-label={t("callPopout.returnToMain")}
            >
                <PictureInPicture2 size={20} />
            </button>
        {:else}
            {#if !isMobile && inThisCall && callPopoutSupported()}
                <button
                    onclick={() => void openCallPopout(room.roomId)}
                    class="icon-button p-1.5"
                    title={t("callPopout.popOut")}
                    aria-label={t("callPopout.popOut")}
                >
                    <ExternalLink size={20} />
                </button>
            {/if}
            {#if showHeaderWidgets}
                <button
                    onclick={openWidgetsInChat}
                    class="icon-button p-1.5"
                    title={t("messageArea.widgets")}
                    aria-label={t("messageArea.widgets")}
                >
                    <LayoutGrid size={20} />
                </button>
            {/if}
            <!-- To the room's text chat. The call (if any) keeps running in
                 the banner; this only closes the call screen. -->
            <button
                onclick={showChatView}
                class="icon-button relative flex-shrink-0 p-1.5"
                title={t("callView.openChat")}
                aria-label={chatUnread.unread
                    ? `${t("callView.openChat")}, ${t("messageArea.unreadNotifications")}`
                    : t("callView.openChat")}
            >
                <MessageSquare size={20} />
                {#if chatUnread.unread}
                    <span
                        class="absolute end-0.5 top-0.5 h-2 w-2 rounded-full ring-2 ring-zam-background {chatUnread.highlight >
                        0
                            ? 'bg-zam-danger'
                            : 'bg-zam-accent'}"
                    ></span>
                {/if}
            </button>
        {/if}
    </div>

    <!-- Tiles -->
    <!-- `tabindex="-1"`, not "0": this is the focus landing spot for a
         spotlight toggle that unmounts the button doing the toggling (see
         keepFocusInTiles above), NOT a new tab stop — it adds nothing to the
         tab order and traps nothing. -->
    <div
        bind:this={tilesEl}
        tabindex="-1"
        class="relative flex-1 min-h-0 p-4 flex flex-col gap-3"
    >
        {#if participants.length === 0 && screenTiles.length === 0 && tileWidgetIds.length === 0}
            <div
                class="flex-1 flex flex-col items-center justify-center gap-3 text-zam-textMuted"
            >
                <Volume2 size={40} />
                <p class="text-sm">{t("callView.noOneIsInThisCall")}</p>
            </div>
        {:else if spotlightShown}
            {#if focusedTile}
                <!-- Spotlight: the focused stream fills the view -->
                <!-- The wrapper keeps click-anywhere-to-go-back for the pointer, so
                 both ignores below stay live; the keyboard path is the overlay
                 button (and Escape, handled on <svelte:window> above). -->
                <!-- svelte-ignore a11y_no_static_element_interactions -->
                <!-- svelte-ignore a11y_click_events_have_key_events -->
                <div
                    class="relative flex-1 min-h-0 rounded-lg overflow-hidden cursor-zoom-out"
                    onclick={clearFocus}
                    oncontextmenu={(e) => {
                        e.preventDefault();
                        openParticipantMenu(
                            focusedTile.userId,
                            e.clientX,
                            e.clientY,
                            false,
                        );
                    }}
                    use:longPress={{
                        onTrigger: (x, y) =>
                            openParticipantMenu(focusedTile.userId, x, y, true),
                    }}
                    title={t("callView.backToGrid")}
                >
                    <VideoTile
                        tile={focusedTile}
                        label={tileLabel(
                            focusedTile.identity,
                            focusedTile.source,
                        )}
                        mirror={focusedTile.source === "camera" &&
                            focusedTile.isLocal &&
                            settingsState.mirrorCamera}
                    />
                    <button
                        type="button"
                        class={TILE_OVERLAY_BTN}
                        aria-label={t("callView.backToGrid")}
                        onclick={(e) => {
                            e.stopPropagation();
                            backToGrid();
                        }}
                    ></button>
                </div>
            {:else if focusedWidgetId}
                <!-- A widget on the stage: its frame sits over this slot. -->
                <div
                    data-call-widget-slot={focusedWidgetId}
                    class="relative flex-1 min-h-0 rounded-lg overflow-hidden bg-black flex items-center justify-center"
                >
                    {@render widgetSlotNote()}
                </div>
            {/if}
            <!-- Filmstrip: everyone else, small, along the bottom -->
            <div
                class="flex-shrink-0 flex gap-2 justify-center overflow-x-auto py-1"
            >
                {#each screenTiles as tile (tile.key)}
                    <!-- svelte-ignore a11y_no_static_element_interactions -->
                    <!-- svelte-ignore a11y_click_events_have_key_events -->
                    <div
                        animate:flip={tileFlip()}
                        in:scale={tileIn()}
                        out:scale={tileOut()}
                        class="relative h-20 aspect-video flex-shrink-0 rounded-lg overflow-hidden bg-black cursor-pointer border-2 {tile.key ===
                        voiceCallState.focusedTileKey
                            ? 'border-zam-accent'
                            : 'border-transparent'}"
                        onclick={() => focusTile(tile.key)}
                        oncontextmenu={(e) => {
                            e.preventDefault();
                            openParticipantMenu(
                                tile.userId,
                                e.clientX,
                                e.clientY,
                                false,
                            );
                        }}
                        use:longPress={{
                            onTrigger: (x, y) =>
                                openParticipantMenu(tile.userId, x, y, true),
                        }}
                        title={tileLabel(tile.identity, tile.source)}
                    >
                        <VideoTile
                            {tile}
                            label={tileLabel(tile.identity, tile.source)}
                            compact
                            mirror={tile.source === "camera" &&
                                tile.isLocal &&
                                settingsState.mirrorCamera}
                        />
                        {#if tile.isLocal && tile.source === "screenshare"}
                            <button
                                type="button"
                                class="{TILE_MENU_BTN} top-0.5 start-0.5 p-1"
                                title={t("callView.screenShareQuality")}
                                aria-label={t("callView.screenShareQuality")}
                                onclick={openLiveQuality}
                            >
                                <Settings size={14} />
                            </button>
                        {/if}
                        <button
                            type="button"
                            class={TILE_OVERLAY_BTN}
                            aria-label={spotlightLabel(
                                tile.key,
                                tileLabel(tile.identity, tile.source),
                            )}
                            onclick={(e) => {
                                e.stopPropagation();
                                spotlightTile(tile.key);
                            }}
                        ></button>
                    </div>
                {/each}
                {#each stripWidgetIds as wid (wid)}
                    <div
                        data-call-widget-slot={wid}
                        animate:flip={tileFlip()}
                        in:scale={tileIn()}
                        out:scale={tileOut()}
                        class="relative h-20 aspect-video flex-shrink-0 rounded-lg overflow-hidden bg-black border-2 border-transparent flex items-center justify-center"
                    >
                        {@render widgetSlotNote()}
                    </div>
                {/each}
                {#each participants as p (p.userId)}
                    {@const cam = cameras.byUser.get(p.userId)}
                    {@const name =
                        (void roomsState.roomsTick,
                        getMemberName(room, p.userId))}
                    {@const avatar =
                        (void roomsState.roomsTick,
                        getMemberAvatar(room, p.userId))}
                    <!-- svelte-ignore a11y_no_static_element_interactions -->
                    <!-- svelte-ignore a11y_click_events_have_key_events -->
                    <div
                        animate:flip={tileFlip()}
                        in:scale={tileIn()}
                        out:scale={tileOut()}
                        class="relative h-20 aspect-video flex-shrink-0 rounded-lg overflow-hidden bg-zam-backgroundSecondary flex items-center justify-center cursor-pointer border-2 {speaking.has(
                            p.userId,
                        ) ||
                        (cam && cam.key === voiceCallState.focusedTileKey)
                            ? 'border-zam-accent'
                            : 'border-transparent'}"
                        onclick={cam ? () => focusTile(cam.key) : undefined}
                        oncontextmenu={(e) => {
                            e.preventDefault();
                            openParticipantMenu(
                                p.userId,
                                e.clientX,
                                e.clientY,
                                false,
                            );
                        }}
                        use:longPress={{
                            onTrigger: (x, y) =>
                                openParticipantMenu(p.userId, x, y, true),
                        }}
                        title={name}
                    >
                        <SoundConfetti userId={p.userId} size={16} range={40} />
                        {#if cam}
                            <VideoTile
                                tile={cam}
                                label={name}
                                compact
                                mirror={cam.isLocal &&
                                    settingsState.mirrorCamera}
                            />
                            <button
                                type="button"
                                class={TILE_OVERLAY_BTN}
                                aria-label={spotlightLabel(cam.key, name)}
                                onclick={(e) => {
                                    e.stopPropagation();
                                    spotlightTile(cam.key);
                                }}
                            ></button>
                        {:else}
                            <Avatar
                                src={avatar}
                                {name}
                                id={p.userId}
                                size={36}
                            />
                        {/if}
                        <button
                            type="button"
                            class="{TILE_MENU_BTN} top-0.5 end-0.5 p-1"
                            title={t("callView.optionsFor", { name })}
                            aria-label={t("callView.optionsFor", { name })}
                            onclick={(e) => {
                                e.stopPropagation();
                                const r =
                                    e.currentTarget.getBoundingClientRect();
                                openParticipantMenu(
                                    p.userId,
                                    r.right,
                                    r.bottom,
                                    interfaceState.isTouchscreen,
                                );
                            }}
                        >
                            <EllipsisVertical size={14} />
                        </button>
                        {#each callTileDecorationItems(room.roomId, p.userId) as d (d.key)}
                            <div
                                class="absolute inset-0 pointer-events-none"
                                use:pluginMount={d.render}
                            ></div>
                        {/each}
                    </div>
                {/each}
            </div>
        {:else}
            <div
                class="grid gap-3 overflow-y-auto"
                style="grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));"
            >
                {#each screenTiles as tile (tile.key)}
                    <!-- svelte-ignore a11y_no_static_element_interactions -->
                    <!-- svelte-ignore a11y_click_events_have_key_events -->
                    <div
                        animate:flip={tileFlip()}
                        in:scale={tileIn()}
                        out:scale={tileOut()}
                        class="relative aspect-video rounded-lg overflow-hidden bg-black cursor-zoom-in border-2 {tile.key ===
                        voiceCallState.focusedTileKey
                            ? 'border-zam-accent'
                            : 'border-transparent'}"
                        onclick={() => focusTile(tile.key)}
                        oncontextmenu={(e) => {
                            e.preventDefault();
                            openParticipantMenu(
                                tile.userId,
                                e.clientX,
                                e.clientY,
                                false,
                            );
                        }}
                        use:longPress={{
                            onTrigger: (x, y) =>
                                openParticipantMenu(tile.userId, x, y, true),
                        }}
                    >
                        <VideoTile
                            {tile}
                            label={tileLabel(tile.identity, tile.source)}
                            mirror={tile.source === "camera" &&
                                tile.isLocal &&
                                settingsState.mirrorCamera}
                        />
                        {#if tile.isLocal && tile.source === "screenshare"}
                            <button
                                type="button"
                                class="{TILE_MENU_BTN} top-0.5 start-0.5 p-1"
                                title={t("callView.screenShareQuality")}
                                aria-label={t("callView.screenShareQuality")}
                                onclick={openLiveQuality}
                            >
                                <Settings size={14} />
                            </button>
                        {/if}
                        <button
                            type="button"
                            class={TILE_OVERLAY_BTN}
                            aria-label={spotlightLabel(
                                tile.key,
                                tileLabel(tile.identity, tile.source),
                            )}
                            onclick={(e) => {
                                e.stopPropagation();
                                spotlightTile(tile.key);
                            }}
                        ></button>
                    </div>
                {/each}

                {#each tileWidgetIds as wid (wid)}
                    <div
                        data-call-widget-slot={wid}
                        animate:flip={tileFlip()}
                        in:scale={tileIn()}
                        out:scale={tileOut()}
                        class="relative aspect-video rounded-lg overflow-hidden bg-black border-2 border-transparent flex items-center justify-center"
                    >
                        {@render widgetSlotNote()}
                    </div>
                {/each}

                {#each participants as p (p.userId)}
                    {@const cam = cameras.byUser.get(p.userId)}
                    {@const name =
                        (void roomsState.roomsTick,
                        getMemberName(room, p.userId))}
                    {@const avatar =
                        (void roomsState.roomsTick,
                        getMemberAvatar(room, p.userId))}
                    {@const status = callTileStatus({
                        isOwn: p.userId === auth.userId,
                        remoteMuted: muted.has(p.userId),
                        speaking: speaking.has(p.userId),
                        locallyMuted: participantAudioFor(p.userId).muted,
                        selfMicMuted: voiceCallState.micMuted,
                        selfDeafened: voiceCallState.deafened,
                        deviceCount: deviceCounts.get(p.userId) ?? 1,
                    })}
                    {@const deviceNames = deviceLabelsFor(p.userId)}
                    <!-- svelte-ignore a11y_no_static_element_interactions -->
                    <!-- svelte-ignore a11y_click_events_have_key_events -->
                    <div
                        animate:flip={tileFlip()}
                        in:scale={tileIn()}
                        out:scale={tileOut()}
                        class="relative aspect-video rounded-lg overflow-hidden bg-zam-backgroundSecondary flex items-center justify-center border-2 {speaking.has(
                            p.userId,
                        ) ||
                        (cam && cam.key === voiceCallState.focusedTileKey)
                            ? 'border-zam-accent'
                            : 'border-transparent'} {cam
                            ? 'cursor-zoom-in'
                            : ''}"
                        onclick={cam ? () => focusTile(cam.key) : undefined}
                        oncontextmenu={(e) => {
                            e.preventDefault();
                            openParticipantMenu(
                                p.userId,
                                e.clientX,
                                e.clientY,
                                false,
                            );
                        }}
                        use:longPress={{
                            onTrigger: (x, y) =>
                                openParticipantMenu(p.userId, x, y, true),
                        }}
                    >
                        <SoundConfetti
                            userId={p.userId}
                            size={22}
                            range={90}
                            count={8}
                        />
                        {#if cam}
                            <VideoTile
                                tile={cam}
                                label={name}
                                mirror={cam.isLocal &&
                                    settingsState.mirrorCamera}
                            />
                            <button
                                type="button"
                                class={TILE_OVERLAY_BTN}
                                aria-label={spotlightLabel(cam.key, name)}
                                onclick={(e) => {
                                    e.stopPropagation();
                                    spotlightTile(cam.key);
                                }}
                            ></button>
                            {#if status.micOff || status.deafened || status.locallyMuted}
                                <div
                                    class="absolute top-2 start-2 flex items-center gap-1 px-1.5 py-0.5 rounded bg-black/60"
                                >
                                    {#if status.micOff}
                                        <MicOff
                                            size={14}
                                            class="text-zam-danger flex-shrink-0"
                                            aria-hidden="true"
                                        />
                                        <span class="sr-only"
                                            >{t("callView.muted")}</span
                                        >
                                    {/if}
                                    {#if status.deafened}
                                        <HeadphoneOff
                                            size={14}
                                            class="text-zam-danger flex-shrink-0"
                                            aria-hidden="true"
                                        />
                                        <span class="sr-only"
                                            >{t("callView.deafened")}</span
                                        >
                                    {/if}
                                    {#if status.locallyMuted}
                                        <VolumeX
                                            size={14}
                                            class="text-zam-textMuted flex-shrink-0"
                                            aria-hidden="true"
                                        />
                                        <span class="sr-only"
                                            >{t("callView.mutedForYou")}</span
                                        >
                                    {/if}
                                </div>
                            {/if}
                        {:else}
                            <Avatar
                                src={avatar}
                                {name}
                                id={p.userId}
                                size={80}
                            />
                            <div
                                class="absolute bottom-2 start-2 flex items-center gap-1.5 px-2 py-0.5 rounded bg-black/60 max-w-[calc(100%-1rem)]"
                            >
                                {#if status.micOff}
                                    <MicOff
                                        size={14}
                                        class="text-zam-danger flex-shrink-0"
                                        aria-hidden="true"
                                    />
                                    <span class="sr-only"
                                        >{t("callView.muted")}</span
                                    >
                                {/if}
                                {#if status.deafened}
                                    <HeadphoneOff
                                        size={14}
                                        class="text-zam-danger flex-shrink-0"
                                        aria-hidden="true"
                                    />
                                    <span class="sr-only"
                                        >{t("callView.deafened")}</span
                                    >
                                {/if}
                                {#if status.locallyMuted}
                                    <VolumeX
                                        size={14}
                                        class="text-zam-textMuted flex-shrink-0"
                                        aria-hidden="true"
                                    />
                                    <span class="sr-only"
                                        >{t("callView.mutedForYou")}</span
                                    >
                                {/if}
                                <span class="text-xs text-white truncate"
                                    >{@html renderPlainTextWithTwemoji(
                                        name,
                                    )}</span
                                >
                            </div>
                            {#if status.multiDevice}
                                <span
                                    class="absolute bottom-9 start-2 max-w-[calc(100%-1rem)] truncate px-2 py-0.5 rounded bg-black/60 text-[11px] leading-tight text-white/75"
                                    title={deviceNames.join(", ")}
                                    >{deviceNames.join(", ")}</span
                                >
                            {/if}
                        {/if}
                        {#if status.multiDevice}
                            <span
                                class="absolute top-2 end-10 flex items-center gap-1 max-w-[45%] px-1.5 py-0.5 rounded bg-black/60 text-[11px] leading-none text-white"
                                title={deviceNames.join(", ")}
                            >
                                <MonitorSmartphone
                                    size={12}
                                    class="flex-shrink-0"
                                    aria-hidden="true"
                                />
                                <span class="truncate"
                                    >{t("callView.deviceCountPill", {
                                        count: deviceNames.length,
                                    })}</span
                                >
                                <span class="sr-only"
                                    >{deviceNames.join(", ")}</span
                                >
                            </span>
                        {/if}
                        <button
                            type="button"
                            class="{TILE_MENU_BTN} top-2 end-2 p-1.5"
                            title={t("callView.optionsFor", { name })}
                            aria-label={t("callView.optionsFor", { name })}
                            onclick={(e) => {
                                e.stopPropagation();
                                const r =
                                    e.currentTarget.getBoundingClientRect();
                                openParticipantMenu(
                                    p.userId,
                                    r.right,
                                    r.bottom,
                                    interfaceState.isTouchscreen,
                                );
                            }}
                        >
                            <EllipsisVertical size={16} />
                        </button>
                        {#each callTileDecorationItems(room.roomId, p.userId) as d (d.key)}
                            <div
                                class="absolute inset-0 pointer-events-none"
                                use:pluginMount={d.render}
                            ></div>
                        {/each}
                    </div>
                {/each}
            </div>
        {/if}
        {#if !popout && openWidgets.length > 0}
            <CallWidgetLayer
                {room}
                {openWidgets}
                {focusedWidgetId}
                spotlight={spotlightShown}
                {layoutKey}
            />
        {/if}
    </div>

    <!-- Plugin panels (open ones only; each scrolls within its own cap) -->
    {#each callPanelItems(room.roomId) as panel (panel.key)}
        <div
            class="flex-shrink-0 border-t border-zam-divider bg-zam-background max-h-[60%] overflow-auto"
            role="region"
            aria-label={panel.title}
        >
            <div class="w-full" use:pluginMount={panel.render}></div>
        </div>
    {/each}

    <!-- Controls -->
    <div class="flex-shrink-0 p-4 flex flex-col items-center gap-2">
        {#if voiceCallState.playbackBlocked && inThisCall}
            <button
                onclick={() => void resumeVoicePlayback()}
                class="px-3 py-1.5 rounded bg-zam-warning text-black text-xs font-semibold"
            >
                {t("callView.enableAudio")}
            </button>
        {/if}
        {#if voiceCallState.onHold && inThisCall}
            <div
                class="flex items-center gap-2 px-3 py-1.5 rounded bg-zam-backgroundSecondary text-xs text-zam-textMuted"
            >
                <span>{t("callView.onHold")}</span>
                <button
                    onclick={resumeHeldCall}
                    class="px-2 py-0.5 rounded bg-zam-accent text-white font-semibold"
                >
                    {t("callView.resume")}
                </button>
            </div>
        {/if}
        {#if controlMode === "controls"}
            <div
                class="flex flex-wrap items-center justify-center gap-2 px-2 py-2 rounded-3xl max-w-full bg-zam-backgroundSecondary"
            >
                <button
                    onclick={toggleCallMute}
                    class="p-3 rounded-full hover:bg-hover {voiceCallState.micMuted
                        ? 'text-zam-danger'
                        : 'text-zam-textPrimary'}"
                    title={voiceCallState.micMuted
                        ? t("callView.unmute")
                        : t("common.mute")}
                    aria-label={voiceCallState.micMuted
                        ? t("callView.unmute")
                        : t("common.mute")}
                >
                    {#if voiceCallState.micMuted}<MicOff size={20} />{:else}<Mic
                            size={20}
                        />{/if}
                </button>
                <button
                    onclick={toggleCallDeafen}
                    class="p-3 rounded-full hover:bg-hover {voiceCallState.deafened
                        ? 'text-zam-danger'
                        : 'text-zam-textPrimary'}"
                    title={voiceCallState.deafened
                        ? t("callView.undeafen")
                        : t("callView.deafen")}
                    aria-label={voiceCallState.deafened
                        ? t("callView.undeafen")
                        : t("callView.deafen")}
                >
                    {#if voiceCallState.deafened}<HeadphoneOff
                            size={20}
                        />{:else}<Headphones size={20} />{/if}
                </button>
                {#if voiceCallState.audioRoute && voiceCallState.availableAudioRoutes.includes("speaker")}
                    <!-- Android: speaker vs. the private route (earpiece or
                         headset), through the system call stack. -->
                    <button
                        onclick={toggleSpeaker}
                        class="p-3 rounded-full hover:bg-hover {voiceCallState.audioRoute ===
                        'speaker'
                            ? 'text-zam-accent'
                            : 'text-zam-textPrimary'}"
                        title={voiceCallState.audioRoute === "speaker"
                            ? t("callView.speakerOff")
                            : t("callView.speakerOn")}
                        aria-label={voiceCallState.audioRoute === "speaker"
                            ? t("callView.speakerOff")
                            : t("callView.speakerOn")}
                        aria-pressed={voiceCallState.audioRoute === "speaker"}
                    >
                        {#if voiceCallState.audioRoute === "speaker"}<Volume2
                                size={20}
                            />{:else if voiceCallState.audioRoute === "bluetooth"}<Bluetooth
                                size={20}
                            />{:else if voiceCallState.audioRoute === "wired"}<Headphones
                                size={20}
                            />{:else}<Ear size={20} />{/if}
                    </button>
                {/if}
                {#if !settingsState.cameraDisabled}
                    <button
                        onclick={() => void toggleCamera()}
                        class="p-3 rounded-full hover:bg-hover {voiceCallState.cameraOn
                            ? 'text-zam-accent'
                            : 'text-zam-textPrimary'}"
                        title={voiceCallState.cameraOn
                            ? t("common.turnOffCamera")
                            : t("common.turnOnCamera")}
                        aria-label={voiceCallState.cameraOn
                            ? t("common.turnOffCamera")
                            : t("common.turnOnCamera")}
                    >
                        {#if voiceCallState.cameraOn}<Video
                                size={20}
                            />{:else}<VideoOff size={20} />{/if}
                    </button>
                {/if}
                {#if screenShareSupported}
                    <button
                        onclick={onShareBtnClick}
                        class="p-3 rounded-full hover:bg-hover {voiceCallState.screenSharing
                            ? 'text-zam-accent'
                            : 'text-zam-textPrimary'}"
                        title={voiceCallState.screenSharing
                            ? t("common.screenShareOptions")
                            : t("common.shareYourScreen")}
                        aria-label={voiceCallState.screenSharing
                            ? t("common.screenShareOptions")
                            : t("common.shareYourScreen")}
                        aria-haspopup={voiceCallState.screenSharing
                            ? "menu"
                            : undefined}
                        aria-expanded={voiceCallState.screenSharing
                            ? shareMenu !== null
                            : undefined}
                    >
                        <MonitorUp size={20} />
                    </button>
                {/if}
                {#if fileShareSupported}
                    <button
                        onclick={() => toggleFileShare()}
                        class="p-3 rounded-full hover:bg-hover {fileShareState.active
                            ? 'text-zam-accent'
                            : 'text-zam-textPrimary'}"
                        title={fileShareState.active
                            ? t("common.stopSharing")
                            : t("fileShare.shareAFile")}
                        aria-label={fileShareState.active
                            ? t("common.stopSharing")
                            : t("fileShare.shareAFile")}
                    >
                        <FileVideo size={20} />
                    </button>
                {/if}
                {#if voiceCallState.screenSharing && voiceCallState.ownShareAudio}
                    <button
                        onclick={() => toggleShareAudioMute()}
                        class="p-3 rounded-full hover:bg-hover {voiceCallState.shareAudioMuted
                            ? 'text-zam-textMuted'
                            : 'text-zam-textPrimary'}"
                        title={voiceCallState.shareAudioMuted
                            ? t("callView.unmuteShareAudio")
                            : t("callView.muteShareAudio")}
                        aria-label={voiceCallState.shareAudioMuted
                            ? t("callView.unmuteShareAudio")
                            : t("callView.muteShareAudio")}
                    >
                        {#if voiceCallState.shareAudioMuted}<VolumeX
                                size={20}
                            />{:else}<Volume2 size={20} />{/if}
                    </button>
                {/if}
                <SoundboardButton
                    {room}
                    buttonClass="p-3 rounded-full hover:bg-hover"
                    idleClass="text-zam-textPrimary"
                />
                {#if !popout}
                    <CallWidgetsButton
                        {room}
                        buttonClass="p-3 rounded-full hover:bg-hover"
                        idleClass="text-zam-textPrimary"
                    />
                {/if}
                {#each callControlItems(room.roomId) as c (c.key)}
                    <button
                        onclick={(e) => c.click(e.currentTarget)}
                        class="p-3 rounded-full hover:bg-hover {c.active
                            ? 'text-zam-accent'
                            : 'text-zam-textPrimary'}"
                        title={c.label}
                        aria-label={c.label}
                    >
                        {#if c.icon}
                            <svg
                                class="w-5 h-5"
                                fill="currentColor"
                                viewBox="0 0 24 24"
                                aria-hidden="true"
                            >
                                <path d={c.icon} />
                            </svg>
                        {:else}
                            <span
                                class="initials-glyph w-5 h-5 flex items-center justify-center text-sm font-semibold"
                                aria-hidden="true">{c.label.slice(0, 1)}</span
                            >
                        {/if}
                    </button>
                {/each}
                <button
                    onclick={leaveCall}
                    class="p-3 rounded-full bg-zam-danger hover:bg-zam-dangerHover text-white transition-colors"
                    title={t("callView.disconnect")}
                    aria-label={t("callView.disconnect")}
                >
                    <PhoneOff size={20} />
                </button>
            </div>
        {:else if controlMode === "join"}
            <div class="flex flex-wrap items-center justify-center gap-3">
                <button
                    onclick={() => joinCall(room.roomId)}
                    disabled={voiceCallState.joinPendingRoomId !== null}
                    class="flex items-center gap-2 px-6 py-2.5 rounded-full bg-zam-accent hover:bg-zam-accentHover text-white font-medium transition-colors disabled:opacity-60"
                >
                    <Phone size={20} />
                    {joining ? t("common.joining") : t("callView.joinCall")}
                </button>
                {#if !popout}
                    <button
                        onclick={showChatView}
                        class="flex items-center gap-2 px-6 py-2.5 rounded-full border border-zam-divider bg-zam-backgroundSecondary hover:bg-hover text-zam-textPrimary font-medium"
                    >
                        <MessageSquare size={20} />
                        {t("callView.openChat")}
                    </button>
                {/if}
            </div>
        {/if}
    </div>
</div>

<!-- CallParticipantMenu brings its own Portal + backdrop — don't wrap it. -->
{#if participantMenu}
    <CallParticipantMenu
        {room}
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
{#if sharePopover}
    <ScreenShareQualityPopover
        x={sharePopover.x}
        y={sharePopover.y}
        touch={interfaceState.isTouchscreen}
        onClose={() => (sharePopover = null)}
    />
{/if}
{#if shareMenu}
    <VoiceCallOverflowMenu
        x={shareMenu.x}
        y={shareMenu.y}
        touch={interfaceState.isTouchscreen}
        entries={shareMenuEntries}
        label={t("common.screenShareOptions")}
        onChoose={chooseShareMenu}
        onClose={closeShareMenu}
    />
{/if}

<!-- The profile card lives in MessageArea too, but AppShell renders CallView
     INSTEAD of MessageArea during a call (mutually exclusive), so without this
     mount the "Profile" entry in a call-tile menu opens a card nothing renders.
     Only one of the two is ever mounted, so there is never a double instance. -->
<UserProfileCard {room} />

<script lang="ts">
    import { getLocale, t } from "$lib/i18n";
    import { untrack } from "svelte";
    import type { Room } from "matrix-js-sdk";
    import {
        interfaceState,
        openAddWidgetDialog,
        openModal,
        showCallView,
    } from "$lib/stores/interface.svelte";
    import {
        voiceCallState,
        openCallWidget,
        closeCallWidget,
    } from "$lib/stores/voiceCall.svelte";
    import {
        widgetsState,
        bumpWidgetsTick,
        setActiveWidget,
    } from "$lib/stores/widgets.svelte";
    import { roomsState } from "$lib/stores/rooms.svelte";
    import { showErrorToast, showToast } from "$lib/stores/toasts.svelte";
    import Avatar from "$lib/components/ui/Avatar.svelte";
    import {
        getMemberAvatar,
        getMemberName,
        getOwnUserId,
        mxcToHttp,
    } from "$lib/matrix/client";
    import {
        listRoomWidgets,
        onRoomWidgetsChange,
        canManageWidgets,
        removeRoomWidget,
    } from "$lib/matrix/widgetHost";
    import {
        findRepoWidgetUpdate,
        updateRepoWidget,
    } from "$lib/plugins/widgetRepo";
    import type { WidgetIndexEntry } from "$lib/plugins/repo";
    import { widgetOrigin, type RoomWidget } from "$lib/utils/widgets";
    import { matrixErrorMessage } from "$lib/utils/knock";
    import WidgetFrame from "$lib/components/layout/WidgetFrame.svelte";
    import WidgetSurfaceSlot from "$lib/components/layout/WidgetSurfaceSlot.svelte";
    import { widgetSurfaceSupported } from "$lib/stores/widgetSurfaces.svelte";
    import { templatedWidgetUrl } from "$lib/stores/widgetBridge";
    import WidgetPermissionsDialog from "$lib/components/layout/WidgetPermissionsDialog.svelte";
    import { auth } from "$lib/stores/auth.svelte";
    import { readScoped, writeScoped } from "$lib/utils/scopedStorage";
    import {
        watchRoomGames,
        readLiveGames,
    } from "$lib/stores/liveGames.svelte";
    import { openWidgetLaunch } from "$lib/stores/widgetLaunch.svelte";
    import { relativeTimeParts } from "$lib/utils/inlineTimestamp";
    import {
        WIDGETS_PANEL_DEFAULT_W,
        WIDGETS_PANEL_MIN_W,
        clampWidgetsPanelWidth,
        parseStoredWidgetsPanelWidth,
        widgetsPanelMaxWidth,
    } from "$lib/utils/widgetsPanelWidth";
    import {
        widgetPipSupported,
        widgetPopoutSupported,
        widgetWindowKind,
        openWidgetWindow,
        closeWidgetWindowFor,
        focusWidgetWindowFor,
    } from "$lib/stores/widgetWindows.svelte";
    import {
        ArrowLeft,
        ExternalLink,
        LayoutGrid,
        Maximize,
        Minimize,
        PictureInPicture,
        Plus,
        ShieldCheck,
        SquareArrowOutUpRight,
        Trash2,
        X,
    } from "lucide-svelte";

    // The room's widgets, in the right-hand panel. The list and the open
    // widget share this panel: the open one is tracked in widgetsState, so
    // Back returns to the list and the frame unmounts when the panel closes.
    interface Props {
        room: Room;
        onClose: () => void;
    }

    let { room, onClose }: Props = $props();

    // Desktop width. The panel is resized from its left edge and the width is
    // kept per account. On mobile the panel is a full-screen view (MessageArea
    // sizes it), so the width is not used there.
    const WIDTH_KEY = "layout.widgetsPanelWidth";
    let width = $state(
        parseStoredWidgetsPanelWidth(readScoped(WIDTH_KEY, auth.userId)) ??
            WIDGETS_PANEL_DEFAULT_W,
    );
    // The room column this panel sits in (timeline plus panel). Its width caps
    // the panel so the timeline keeps its minimum. The panel's parent is that
    // column, so it is measured there and kept current with a ResizeObserver.
    let rootEl = $state<HTMLDivElement | undefined>();
    let columnWidth = $state(0);
    $effect(() => {
        // Skip `display: contents` wrappers: they have no box, so their
        // width reads 0 and the cap fell back to the whole window.
        let column = rootEl?.parentElement ?? null;
        while (column && getComputedStyle(column).display === "contents")
            column = column.parentElement;
        if (!column || interfaceState.isMobile) return;
        columnWidth = column.clientWidth;
        const measured = column;
        const ro = new ResizeObserver(() => {
            columnWidth = measured.clientWidth;
        });
        ro.observe(column);
        return () => ro.disconnect();
    });
    const columnOrViewport = () => columnWidth || window.innerWidth;
    const maxWidth = $derived(widgetsPanelMaxWidth(columnOrViewport()));
    const shownWidth = $derived(
        clampWidgetsPanelWidth(width, columnOrViewport()),
    );

    function saveWidth() {
        writeScoped(WIDTH_KEY, auth.userId, String(width));
    }

    // True while a drag is in progress. An overlay then covers the widget
    // iframes, which would otherwise take the pointer and end the drag.
    let resizing = $state(false);

    function startResize(e: PointerEvent) {
        if (e.button !== 0) return;
        e.preventDefault();
        const grip = e.currentTarget as HTMLElement;
        // Capture keeps the moves on the grip even when the pointer crosses
        // the iframe, which would otherwise receive them.
        grip.setPointerCapture(e.pointerId);
        const startX = e.clientX;
        const startW = shownWidth;
        resizing = true;
        const move = (ev: PointerEvent) => {
            // The grip is on the left edge, so dragging left widens the panel.
            width = clampWidgetsPanelWidth(
                startW + startX - ev.clientX,
                columnOrViewport(),
            );
        };
        const up = () => {
            grip.removeEventListener("pointermove", move);
            grip.removeEventListener("pointerup", up);
            grip.removeEventListener("pointercancel", up);
            resizing = false;
            saveWidth();
        };
        grip.addEventListener("pointermove", move);
        grip.addEventListener("pointerup", up);
        grip.addEventListener("pointercancel", up);
    }

    function onResizeKey(e: KeyboardEvent) {
        const step = e.shiftKey ? 96 : 24;
        if (e.key === "ArrowLeft")
            width = clampWidgetsPanelWidth(
                shownWidth + step,
                columnOrViewport(),
            );
        else if (e.key === "ArrowRight")
            width = clampWidgetsPanelWidth(
                shownWidth - step,
                columnOrViewport(),
            );
        else return;
        e.preventDefault();
        saveWidth();
    }

    function resetWidth() {
        width = WIDGETS_PANEL_DEFAULT_W;
        saveWidth();
    }

    // Re-derive when the widget state event changes (bumpWidgetsTick) or the
    // room's power levels do (roomsTick, for the manage actions).
    const widgets = $derived.by(() => {
        void widgetsState.tick;
        return listRoomWidgets(room.roomId);
    });
    const canManage = $derived.by(() => {
        void roomsState.roomsTick;
        return canManageWidgets(room.roomId);
    });

    // The widget open in this room. A selection from another room is ignored.
    const activeWidget = $derived.by((): RoomWidget | null => {
        if (widgetsState.activeRoomId !== room.roomId) return null;
        const id = widgetsState.activeWidgetId;
        if (!id) return null;
        return widgets.find((w) => w.id === id) ?? null;
    });

    // The frame is keyed on the bundle file too. An update replaces the file
    // under the same widget id, and a frame loads its document only when it is
    // created (its iframe src does not change), so the frame must be remounted.
    const activeFrameKey = $derived(
        activeWidget
            ? `${activeWidget.id}|${activeWidget.bundle?.file.url ?? ""}`
            : "",
    );

    // Newer versions of installed bundle widgets, found on their source repos.
    // Keyed by room, widget id and installed version, so a completed update
    // (which changes the installed version) drops its own entry. Each widget is
    // checked once per panel mount, and only for members who can change widgets
    // here, since nobody else can act on the result.
    let offers = $state<Record<string, WidgetIndexEntry>>({});
    const checkedOffers = new Set<string>();
    let updatingKey = $state<string | null>(null);

    function offerKey(w: RoomWidget, targetRoomId = room.roomId): string {
        return `${targetRoomId}\n${w.id}@${w.bundle?.source?.version ?? ""}`;
    }

    function offeredUpdate(w: RoomWidget | null): WidgetIndexEntry | null {
        if (!w || !canManage) return null;
        return offers[offerKey(w)] ?? null;
    }

    $effect(() => {
        if (!canManage) return;
        for (const w of widgets) {
            const source = w.bundle?.source;
            if (!source) continue;
            const key = offerKey(w);
            if (checkedOffers.has(key)) continue;
            checkedOffers.add(key);
            untrack(() => {
                void findRepoWidgetUpdate(source).then((entry) => {
                    if (entry) offers = { ...offers, [key]: entry };
                });
            });
        }
    });

    async function applyUpdate(w: RoomWidget, targetRoomId = room.roomId) {
        if (updatingKey !== null) return;
        updatingKey = offerKey(w, targetRoomId);
        try {
            await updateRepoWidget(targetRoomId, w);
            showToast(t("widgets.bundle.updated"));
        } catch (err) {
            showErrorToast(
                matrixErrorMessage(err, t("widgets.bundle.updateFailed")),
                {
                    label: t("common.retry"),
                    run: () => void applyUpdate(w, targetRoomId),
                },
            );
        } finally {
            updatingKey = null;
        }
    }

    function updateLabel(w: RoomWidget): string {
        if (updatingKey === offerKey(w)) return t("widgets.bundle.updating");
        return t("widgets.bundle.updateTo", {
            version: offeredUpdate(w)?.version ?? "",
        });
    }

    // Live updates while the panel is open. Leaving the room (or closing the
    // panel) drops the selection, so reopening starts from the list.
    $effect(() => {
        const rid = room.roomId;
        const unsub = onRoomWidgetsChange(rid, bumpWidgetsTick);
        return () => {
            unsub();
            if (widgetsState.activeRoomId === rid) setActiveWidget(null, null);
        };
    });

    // The widget whose removal is awaiting confirmation, from the open
    // widget's header or its row in the list.
    let confirmingRemoveId = $state<string | null>(null);
    let removing = $state(false);

    // Clearing the confirm step when the selection changes keeps it from
    // carrying over to a different widget.
    $effect(() => {
        void activeWidget?.id;
        untrack(() => (confirmingRemoveId = null));
    });

    // A bundle is a file in the room, not a web page: there is no address to
    // open in a browser.
    const openUrl = $derived(
        activeWidget && !activeWidget.bundle
            ? templatedWidgetUrl(room.roomId, activeWidget)
            : null,
    );

    // Widgets can also be tiles in this room's call. Only while that call is
    // running here. A widget shown in the call is never mounted twice, so the
    // panel offers to close it there instead of showing a second frame.
    const inThisRoomCall = $derived(voiceCallState.roomId === room.roomId);
    const inCallHere = $derived(
        inThisRoomCall &&
            activeWidget !== null &&
            voiceCallState.callWidgetIds.includes(activeWidget.id),
    );
    function openInCall(id: string) {
        openCallWidget(id);
        showCallView(room.roomId);
    }

    // The desktop app shows the widget in a view of its own that can move to
    // the widget's window and back without reloading (WidgetSurfaceSlot).
    const surfaces = widgetSurfaceSupported();

    // The widget's own window, when it is out of the panel. While it is out
    // the panel shows a note instead of a second frame of the same widget.
    const windowKind = $derived(
        activeWidget ? widgetWindowKind(room.roomId, activeWidget.id) : null,
    );

    // Full screen covers the frame's element (not the iframe), so the widget
    // is not reloaded. The wrapper below is that element.
    const canFullscreen =
        typeof document !== "undefined" && document.fullscreenEnabled;
    let frameWrapEl = $state<HTMLDivElement | undefined>();
    let fullscreenOn = $state(false);
    $effect(() => {
        const sync = () => {
            fullscreenOn =
                !!frameWrapEl && document.fullscreenElement === frameWrapEl;
        };
        sync();
        document.addEventListener("fullscreenchange", sync);
        return () => document.removeEventListener("fullscreenchange", sync);
    });
    function toggleFullscreen() {
        if (document.fullscreenElement) {
            void document.exitFullscreen().catch(() => {});
            return;
        }
        // Refused outside a user gesture or when the page is not allowed to
        // go full screen; the button then simply does nothing.
        void frameWrapEl?.requestFullscreen().catch(() => {});
    }

    // In full screen an exit button floats over the widget, since the header
    // is outside the full-screen element and mobile has no Escape key. It
    // fades after a pause in pointer movement; touch keeps it visible (the
    // `hover:none` class), so only the idle timer is needed here.
    const EXIT_IDLE_MS = 2500;
    let exitIdle = $state(false);
    let exitIdleTimer: ReturnType<typeof setTimeout> | undefined;
    function wakeExitButton() {
        exitIdle = false;
        clearTimeout(exitIdleTimer);
        exitIdleTimer = setTimeout(() => (exitIdle = true), EXIT_IDLE_MS);
    }
    $effect(() => {
        if (!fullscreenOn) return;
        wakeExitButton();
        return () => clearTimeout(exitIdleTimer);
    });

    async function removeWidget(w: RoomWidget) {
        if (removing) return;
        removing = true;
        try {
            await removeRoomWidget(room.roomId, w);
            closeWidgetWindowFor(room.roomId, w.id);
            if (activeWidget?.id === w.id) setActiveWidget(null, null);
        } catch (err) {
            showErrorToast(matrixErrorMessage(err, t("widgets.removeFailed")));
        } finally {
            removing = false;
            confirmingRemoveId = null;
        }
    }

    // The dialog itself is mounted by AppShell from the shared "add-widget" slot.
    function openAddDialog() {
        openAddWidgetDialog(room.roomId);
    }

    // Live games of this room, each with the room widget that plays it. Read
    // from the loaded timeline; the watch keeps the list current.
    $effect(() => watchRoomGames(room.roomId));
    const liveGames = $derived(readLiveGames(room.roomId, widgets));
    const liveRtf = new Intl.RelativeTimeFormat(getLocale(), {
        numeric: "auto",
    });
    function ago(ts: number): string {
        const { value, unit } = relativeTimeParts((ts - Date.now()) / 1000);
        return liveRtf.format(value, unit);
    }
    function isGamePlayer(players: string[]): boolean {
        const me = getOwnUserId();
        return !!me && players.includes(me);
    }
    function openGame(widget: RoomWidget, gameId: string) {
        void openWidgetLaunch(room.roomId, {
            widgetId: widget.id,
            bundle: widget.bundle?.source?.id ?? "",
            data: { game: gameId },
        });
    }
</script>

<div
    bind:this={rootEl}
    style={interfaceState.isMobile ? undefined : `width: ${shownWidth}px;`}
    class="{interfaceState.isMobile
        ? ''
        : 'relative flex-shrink-0 border-l border-zam-divider'} h-full flex flex-col bg-zam-backgroundSecondary"
>
    {#if !interfaceState.isMobile}
        <!-- Resize grip on the left edge. A focusable separator is the ARIA
             window-splitter pattern, as on the room list. -->
        <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
        <div
            role="separator"
            aria-orientation="vertical"
            aria-label={t("widgets.resizePanel")}
            aria-valuenow={shownWidth}
            aria-valuemin={WIDGETS_PANEL_MIN_W}
            aria-valuemax={maxWidth}
            tabindex="0"
            title={t("widgets.resizePanel")}
            class="absolute inset-y-0 -left-1 w-2 z-20 cursor-col-resize touch-none hover:bg-zam-accent/40 focus-visible:bg-zam-accent/40 transition-colors"
            onpointerdown={startResize}
            ondblclick={resetWidth}
            onkeydown={onResizeKey}
        ></div>
    {/if}
    <div
        class="h-12 flex items-center gap-1 px-4 py-3 border-b border-zam-divider flex-shrink-0"
    >
        {#if activeWidget}
            <button
                type="button"
                onclick={() => setActiveWidget(null, null)}
                class="p-1 rounded text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover"
                title={t("widgets.back")}
                aria-label={t("widgets.back")}
            >
                <ArrowLeft size={16} />
            </button>
            <Avatar
                src={mxcToHttp(activeWidget.avatarUrl)}
                name={activeWidget.name}
                id={activeWidget.id}
                size={20}
                rounded="md"
                person={false}
            />
            <div
                class="flex items-baseline gap-1.5 flex-1 min-w-0 overflow-hidden"
            >
                <h3
                    class="text-xs font-semibold text-zam-textPrimary truncate min-w-0"
                >
                    {activeWidget.name}
                </h3>
                {#if activeWidget.bundle?.source?.version}
                    <!-- Gives way before the name when space is short. -->
                    <span
                        class="shrink-[99] min-w-0 truncate text-xs text-zam-textMuted"
                        >v{activeWidget.bundle.source.version}</span
                    >
                {/if}
            </div>
            {#if inThisRoomCall && !inCallHere && activeWidget}
                <button
                    type="button"
                    onclick={() => openInCall(activeWidget!.id)}
                    class="p-1 rounded text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover"
                    title={t("callView.openInCall")}
                    aria-label={t("callView.openInCall")}
                >
                    <LayoutGrid size={16} />
                </button>
            {/if}
            {#if openUrl}
                <a
                    href={openUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    class="p-1 rounded text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover"
                    title={t("widgets.openInBrowser")}
                    aria-label={t("widgets.openInBrowser")}
                >
                    <ExternalLink size={16} />
                </a>
            {/if}
            {#if !interfaceState.isMobile && !windowKind}
                {#if canFullscreen}
                    <button
                        type="button"
                        onclick={toggleFullscreen}
                        class="p-1 rounded text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover"
                        title={fullscreenOn
                            ? t("widgets.exitFullscreen")
                            : t("widgets.fullscreen")}
                        aria-label={fullscreenOn
                            ? t("widgets.exitFullscreen")
                            : t("widgets.fullscreen")}
                    >
                        {#if fullscreenOn}
                            <Minimize size={16} />
                        {:else}
                            <Maximize size={16} />
                        {/if}
                    </button>
                {/if}
                {#if widgetPopoutSupported() && !inCallHere}
                    <button
                        type="button"
                        onclick={() =>
                            openWidgetWindow(room, activeWidget!, "popout")}
                        class="p-1 rounded text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover"
                        title={t("widgets.popOut")}
                        aria-label={t("widgets.popOut")}
                    >
                        <SquareArrowOutUpRight size={16} />
                    </button>
                {/if}
                {#if widgetPipSupported() && !inCallHere}
                    <button
                        type="button"
                        onclick={() =>
                            openWidgetWindow(room, activeWidget!, "pip")}
                        class="p-1 rounded text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover"
                        title={t("widgets.pictureInPicture")}
                        aria-label={t("widgets.pictureInPicture")}
                    >
                        <PictureInPicture size={16} />
                    </button>
                {/if}
            {/if}
            <button
                type="button"
                onclick={() => openModal("widget-permissions", () => {})}
                class="p-1 rounded text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover"
                title={t("widgets.permissions.button")}
                aria-label={t("widgets.permissions.button")}
            >
                <ShieldCheck size={16} />
            </button>
            {#if canManage}
                <button
                    type="button"
                    onclick={openAddDialog}
                    class="p-1 rounded text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover"
                    title={t("widgets.add")}
                    aria-label={t("widgets.add")}
                >
                    <Plus size={16} />
                </button>
                {#if confirmingRemoveId === activeWidget.id}
                    <button
                        type="button"
                        disabled={removing}
                        onclick={() => removeWidget(activeWidget!)}
                        class="rounded px-2 py-1 text-xs font-medium text-zam-danger hover:underline disabled:opacity-50"
                    >
                        {t("widgets.confirmRemoveButton")}
                    </button>
                    <button
                        type="button"
                        onclick={() => (confirmingRemoveId = null)}
                        class="rounded px-2 py-1 text-xs font-medium text-zam-textPrimary hover:underline"
                    >
                        {t("common.cancel")}
                    </button>
                {:else}
                    <button
                        type="button"
                        onclick={() => (confirmingRemoveId = activeWidget!.id)}
                        class="p-1 rounded text-zam-textMuted hover:text-zam-danger hover:bg-zam-messageHover"
                        title={t("widgets.remove")}
                        aria-label={t("widgets.remove")}
                    >
                        <Trash2 size={16} />
                    </button>
                {/if}
            {/if}
        {:else}
            <h3
                class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide flex-1"
            >
                {t("widgets.panelTitle")}
            </h3>
            {#if canManage}
                <button
                    type="button"
                    onclick={openAddDialog}
                    class="p-1 rounded text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover"
                    title={t("widgets.add")}
                    aria-label={t("widgets.add")}
                >
                    <Plus size={16} />
                </button>
            {/if}
        {/if}
        <!-- The panel's own close control. On mobile it is the way out of the
             full-screen panel; on desktop it closes the side panel even when a
             widget is open in it or has been popped out (Escape and the room
             header's widgets button also close it). -->
        <button
            type="button"
            onclick={onClose}
            class="p-1 rounded text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover flex-shrink-0"
            title={t("widgets.close")}
            aria-label={t("widgets.close")}
        >
            <X size={20} />
        </button>
    </div>
    {#if activeWidget && offeredUpdate(activeWidget)}
        <!-- On its own row: the header's icons leave no room for it beside the
             widget's name and version. -->
        <button
            type="button"
            disabled={updatingKey !== null}
            onclick={() => applyUpdate(activeWidget!)}
            class="flex-shrink-0 w-full px-4 py-2 border-b border-zam-divider text-xs font-medium text-center text-zam-accent hover:bg-zam-messageHover disabled:opacity-50 transition-colors"
        >
            {updateLabel(activeWidget)}
        </button>
    {/if}

    <div class="flex-1 min-h-0 flex flex-col overflow-y-auto">
        {#if activeWidget}
            {#key activeFrameKey}
                {#if windowKind}
                    <div
                        class="p-4 flex flex-col items-center gap-3 text-center"
                    >
                        <p class="text-sm text-zam-textMuted">
                            {t("widgets.inOtherWindow")}
                        </p>
                        <button
                            type="button"
                            onclick={() =>
                                activeWidget &&
                                closeWidgetWindowFor(
                                    room.roomId,
                                    activeWidget.id,
                                )}
                            class="rounded px-4 py-2 text-sm font-medium text-zam-accent hover:underline"
                        >
                            {t("widgets.bringBack")}
                        </button>
                        <button
                            type="button"
                            onclick={() =>
                                activeWidget &&
                                focusWidgetWindowFor(
                                    room.roomId,
                                    activeWidget.id,
                                )}
                            class="rounded px-4 py-2 text-sm font-medium text-zam-accent hover:underline"
                        >
                            {t("widgets.focusWindow")}
                        </button>
                    </div>
                {:else if inCallHere}
                    <div
                        class="p-4 flex flex-col items-center gap-3 text-center"
                    >
                        <p class="text-sm text-zam-textMuted">
                            {t("callView.widgetInCall")}
                        </p>
                        <button
                            type="button"
                            onclick={() =>
                                activeWidget &&
                                closeCallWidget(activeWidget.id)}
                            class="rounded px-4 py-2 text-sm font-medium text-zam-accent hover:underline"
                        >
                            {t("callView.showWidgetHere")}
                        </button>
                    </div>
                {:else}
                    <div
                        bind:this={frameWrapEl}
                        role="presentation"
                        onpointermove={wakeExitButton}
                        onpointerdown={wakeExitButton}
                        class="relative flex-1 h-full w-full min-h-0 flex flex-col bg-zam-backgroundSecondary"
                    >
                        {#if surfaces}
                            <WidgetSurfaceSlot {room} widget={activeWidget} />
                        {:else}
                            <WidgetFrame {room} widget={activeWidget} />
                        {/if}
                        {#if fullscreenOn}
                            <!-- z-40 keeps it above the widget and below the
                                 widget's dialogs (ModalDialog, z-50), which
                                 portal into this same element. -->
                            <button
                                type="button"
                                onclick={toggleFullscreen}
                                title={t("widgets.exitFullscreen")}
                                aria-label={t("widgets.exitFullscreen")}
                                class="absolute z-40 top-[calc(env(safe-area-inset-top,0px)+0.5rem)] end-[calc(env(safe-area-inset-right,0px)+0.5rem)] p-2 rounded-full bg-black/70 text-white shadow-lg transition-opacity duration-300 hover:opacity-100 focus-visible:opacity-100 {exitIdle
                                    ? 'opacity-0'
                                    : 'opacity-60'} [@media(hover:none)]:opacity-100"
                            >
                                <Minimize size={18} />
                            </button>
                        {/if}
                    </div>
                {/if}
            {/key}
        {:else if widgets.length === 0}
            <p class="text-sm text-zam-textMuted text-center mt-8 px-4">
                {t("widgets.empty")}
            </p>
        {:else}
            {#if liveGames.length > 0}
                <section class="p-2 pb-1 border-b border-zam-divider">
                    <h4
                        class="px-2 pb-1 text-xs font-semibold text-zam-textMuted uppercase tracking-wide"
                    >
                        {t("widgets.liveGames")}
                    </h4>
                    <ul class="space-y-1">
                        {#each liveGames as { game, widget } (game.gameId)}
                            {@const mine = isGamePlayer(game.players)}
                            <li
                                class="flex items-center gap-2.5 p-2 rounded-lg"
                            >
                                <Avatar
                                    src={mxcToHttp(widget.avatarUrl)}
                                    name={widget.name}
                                    id={widget.id}
                                    size={32}
                                    rounded="lg"
                                    person={false}
                                />
                                <span class="min-w-0 flex-1">
                                    <span
                                        class="block text-sm font-semibold text-zam-textPrimary truncate"
                                        >{widget.name}</span
                                    >
                                    <span
                                        class="flex items-center gap-1 min-w-0"
                                    >
                                        {#each game.players.slice(0, 4) as player (player)}
                                            <Avatar
                                                src={getMemberAvatar(
                                                    room,
                                                    player,
                                                )}
                                                name={getMemberName(
                                                    room,
                                                    player,
                                                )}
                                                id={player}
                                                size={16}
                                                rounded="full"
                                            />
                                        {/each}
                                        <span
                                            class="text-xs text-zam-textMuted truncate"
                                            >{game.players
                                                .map((p) =>
                                                    getMemberName(room, p),
                                                )
                                                .join(", ")}</span
                                        >
                                    </span>
                                    <span
                                        class="block text-xs text-zam-textMuted truncate"
                                        title={t("widgets.gameStarted", {
                                            time: ago(game.startTs),
                                        })}
                                        >{t("widgets.gameActive", {
                                            time: ago(game.lastTs),
                                        })}</span
                                    >
                                </span>
                                <button
                                    type="button"
                                    onclick={() =>
                                        openGame(widget, game.gameId)}
                                    class="shrink-0 rounded px-2 py-1 text-xs font-medium text-zam-accent hover:underline whitespace-nowrap"
                                >
                                    {mine
                                        ? t("widgets.openGame")
                                        : t("widgets.watchGame")}
                                </button>
                            </li>
                        {/each}
                    </ul>
                </section>
            {/if}
            <ul class="p-2 space-y-1">
                {#each widgets as w (w.id)}
                    <li class="flex items-center gap-1">
                        <button
                            type="button"
                            onclick={() => setActiveWidget(room.roomId, w.id)}
                            class="flex-1 min-w-0 flex items-center gap-2.5 text-start p-2 rounded-lg hover:bg-zam-messageHover transition-colors"
                        >
                            <Avatar
                                src={mxcToHttp(w.avatarUrl)}
                                name={w.name}
                                id={w.id}
                                size={32}
                                rounded="lg"
                                person={false}
                            />
                            <span class="min-w-0 flex-1">
                                <span
                                    class="flex items-baseline gap-1.5 min-w-0"
                                >
                                    <span
                                        class="text-sm font-semibold text-zam-textPrimary truncate"
                                        >{w.name}</span
                                    >
                                    {#if w.bundle?.source?.version}
                                        <span
                                            class="shrink-0 text-xs text-zam-textMuted"
                                            >v{w.bundle.source.version}</span
                                        >
                                    {/if}
                                </span>
                                <span
                                    class="block text-xs text-zam-textMuted truncate"
                                    >{w.bundle
                                        ? t("widgets.bundle.storedInRoom")
                                        : (widgetOrigin(w.url) ?? w.url)}</span
                                >
                            </span>
                        </button>
                        {#if offeredUpdate(w)}
                            <button
                                type="button"
                                disabled={updatingKey !== null}
                                onclick={() => applyUpdate(w)}
                                class="shrink-0 rounded px-2 py-1 text-xs font-medium text-zam-accent hover:underline disabled:opacity-50 whitespace-nowrap"
                            >
                                {updateLabel(w)}
                            </button>
                        {/if}
                        {#if inThisRoomCall && !voiceCallState.callWidgetIds.includes(w.id)}
                            <button
                                type="button"
                                onclick={() => openInCall(w.id)}
                                class="p-2 rounded-lg text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover"
                                title={t("callView.openInCall")}
                                aria-label={t("callView.openInCall")}
                            >
                                <LayoutGrid size={16} />
                            </button>
                        {/if}
                        {#if canManage}
                            {#if confirmingRemoveId === w.id}
                                <button
                                    type="button"
                                    disabled={removing}
                                    onclick={() => removeWidget(w)}
                                    class="shrink-0 rounded px-2 py-1 text-xs font-medium text-zam-danger hover:underline disabled:opacity-50 whitespace-nowrap"
                                >
                                    {t("widgets.confirmRemoveButton")}
                                </button>
                                <button
                                    type="button"
                                    onclick={() => (confirmingRemoveId = null)}
                                    class="shrink-0 rounded px-2 py-1 text-xs font-medium text-zam-textPrimary hover:underline whitespace-nowrap"
                                >
                                    {t("common.cancel")}
                                </button>
                            {:else}
                                <button
                                    type="button"
                                    onclick={() => (confirmingRemoveId = w.id)}
                                    class="p-2 rounded-lg text-zam-textMuted hover:text-zam-danger hover:bg-zam-messageHover"
                                    title={t("widgets.remove")}
                                    aria-label={t("widgets.remove")}
                                >
                                    <Trash2 size={16} />
                                </button>
                            {/if}
                        {/if}
                    </li>
                {/each}
            </ul>
        {/if}
    </div>
</div>

{#if resizing}
    <!-- Covers the widget iframes for the length of a width drag. -->
    <div class="fixed inset-0 z-50 cursor-col-resize" aria-hidden="true"></div>
{/if}

{#if interfaceState.modal === "widget-permissions" && activeWidget}
    <WidgetPermissionsDialog {room} widget={activeWidget} />
{/if}

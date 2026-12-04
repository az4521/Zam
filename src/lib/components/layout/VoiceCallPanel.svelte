<script lang="ts">
    import { t } from "$lib/i18n";
    import { untrack } from "svelte";
    import {
        Mic,
        MicOff,
        Headphones,
        HeadphoneOff,
        PhoneOff,
        Video,
        VideoOff,
        MonitorUp,
        MonitorOff,
        RefreshCw,
        FileVideo,
        Signal,
        Maximize2,
        Settings2,
        Volume2,
        VolumeX,
        AudioLines,
        Ellipsis,
    } from "lucide-svelte";
    import {
        voiceCallState,
        isCallViewShowing,
        leaveCall,
        toggleCallMute,
        toggleCallDeafen,
        toggleCamera,
        toggleScreenShare,
        canChangeShareSource,
        changeScreenShareSource,
        toggleFileShare,
        toggleShareAudioMute,
    } from "$lib/stores/voiceCall.svelte";
    import {
        fileShareState,
        fileShareSupported,
    } from "$lib/stores/fileShare.svelte";
    import { settingsState } from "$lib/stores/settings.svelte";
    import { connStateLabel } from "$lib/utils/voiceCall";
    import { screenShareSupportedHere } from "$lib/utils/videoTiles";
    import { formatCallDuration } from "$lib/utils/callDuration";
    import { fitControlRow } from "$lib/utils/voiceControlFit";
    import { showCallView, interfaceState } from "$lib/stores/interface.svelte";
    import {
        getRoom,
        getRoomDisplayName,
        getParentSpaceIds,
        resumeVoicePlayback,
    } from "$lib/matrix/client";
    import { navigateToRoom, roomsState } from "$lib/stores/rooms.svelte";
    import ScreenShareQualityPopover from "./ScreenShareQualityPopover.svelte";
    import SoundboardButton from "./SoundboardButton.svelte";
    import SoundboardPopover from "./SoundboardPopover.svelte";
    import VoiceCallOverflowMenu from "./VoiceCallOverflowMenu.svelte";
    import CallEncryptionBadge from "./CallEncryptionBadge.svelte";
    import { lazyOnce } from "$lib/utils/lazyOnce";
    // The stats panel loads the first time it opens (see the {#if} below).
    const loadCallStats = lazyOnce(() => import("./CallStatsPanel.svelte"));

    // Hides share where unsupported; reactive, as Android's answer comes late.
    const screenShareSupported = $derived(screenShareSupportedHere());

    // Ticks only while the panel is on screen and visible; the anchor itself
    // lives in the store so a reconnect doesn't restart the clock.
    let now = $state(Date.now());
    $effect(() => {
        if (voiceCallState.connectedAt === null) return;
        let id: ReturnType<typeof setInterval> | null = null;
        const sync = () => {
            if (document.hidden) {
                if (id !== null) {
                    clearInterval(id);
                    id = null;
                }
                return;
            }
            now = Date.now();
            if (id === null) {
                id = setInterval(() => {
                    if (!document.hidden) now = Date.now();
                }, 1000);
            }
        };
        sync();
        document.addEventListener("visibilitychange", sync);
        return () => {
            if (id !== null) clearInterval(id);
            document.removeEventListener("visibilitychange", sync);
        };
    });
    const elapsed = $derived(
        voiceCallState.connectedAt === null
            ? null
            : formatCallDuration(now - voiceCallState.connectedAt),
    );

    const locationLabel = $derived.by(() => {
        void voiceCallState.voiceTick;
        void roomsState.roomsTick;
        if (!voiceCallState.roomId) return "";
        const room = getRoom(voiceCallState.roomId);
        if (!room) return "";
        const name = getRoomDisplayName(room);
        const parentId = getParentSpaceIds(voiceCallState.roomId)[0];
        const parent = parentId ? getRoom(parentId) : null;
        return parent ? `${name} / ${getRoomDisplayName(parent)}` : name;
    });

    const callViewShowing = $derived(isCallViewShowing());

    // The call can live in a room outside the selected space, so switch space +
    // active room (navigateToRoom) before flipping to the call view — the shell
    // only renders CallView when callViewRoomId matches the active room.
    function openCallView(): void {
        const roomId = voiceCallState.roomId;
        if (!roomId) return;
        navigateToRoom(roomId);
        showCallView(roomId);
    }

    // Sharing starts straight away (the picker asks what to share; quality is
    // changed live from the "Sharing your screen" row below).
    let sharePopover = $state<{ x: number; y: number } | null>(null);
    function openShareQuality(e: MouseEvent): void {
        const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
        sharePopover = { x: r.left, y: r.top };
    }
    // A share ended from the browser's own "Stop sharing" bar must not
    // strand the quality popover.
    $effect(() => {
        if (!voiceCallState.screenSharing) sharePopover = null;
    });

    const soundboardRoom = $derived.by(() => {
        void roomsState.roomsTick;
        return voiceCallState.roomId ? getRoom(voiceCallState.roomId) : null;
    });

    let statsOpen = $state(false);

    // ---- Control row -----------------------------------------------------
    // Buttons are 20px icons: 32px at p-1.5, 28px at p-1 once the row has to
    // shrink its padding. gap-1 is 4px. The fit itself is in voiceControlFit.ts.
    const CONTROL_WIDTH = 32;
    const CONTROL_WIDTH_COMPACT = 28;
    const CONTROL_GAP = 4;
    // Most important first. Hang-up, mic and deafen are pinned: they never go
    // into the More menu, and the row shrinks its padding instead.
    const CONTROL_PRIORITY = [
        "hangup",
        "mic",
        "deafen",
        "camera",
        "screenShare",
        "fileShare",
        "soundboard",
    ];
    const PINNED_CONTROLS = new Set(["mic", "deafen", "hangup"]);
    const IDLE_CLASS = "text-zam-textMuted hover:text-zam-textPrimary";

    interface ControlDef {
        id: string;
        label: string;
        icon: typeof Mic;
        /** A toggle shows its on/off state as a check in the More menu. */
        toggle: boolean;
        active: boolean;
        activeClass: string;
        /** Row buttons pass their click event; the More menu passes nothing. */
        run: (e?: MouseEvent) => void;
    }

    // Everything on the row except hang-up, in display order. Each entry
    // drives both the row button and its More-menu row, so they cannot drift.
    const controlDefs = $derived.by((): ControlDef[] => {
        const defs: ControlDef[] = [];
        defs.push({
            id: "mic",
            label: voiceCallState.micMuted
                ? t("voiceCallPanel.unmute")
                : t("common.mute"),
            icon: voiceCallState.micMuted ? MicOff : Mic,
            toggle: true,
            active: voiceCallState.micMuted,
            activeClass: "text-zam-danger",
            run: toggleCallMute,
        });
        defs.push({
            id: "deafen",
            label: voiceCallState.deafened
                ? t("voiceCallPanel.undeafen")
                : t("voiceCallPanel.deafen"),
            icon: voiceCallState.deafened ? HeadphoneOff : Headphones,
            toggle: true,
            active: voiceCallState.deafened,
            activeClass: "text-zam-danger",
            run: toggleCallDeafen,
        });
        if (!settingsState.cameraDisabled) {
            defs.push({
                id: "camera",
                label: voiceCallState.cameraOn
                    ? t("common.turnOffCamera")
                    : t("common.turnOnCamera"),
                icon: voiceCallState.cameraOn ? Video : VideoOff,
                toggle: true,
                active: voiceCallState.cameraOn,
                activeClass: "text-zam-accent",
                run: () => void toggleCamera(),
            });
        }
        if (screenShareSupported) {
            defs.push({
                id: "screenShare",
                label: voiceCallState.screenSharing
                    ? t("common.screenShareOptions")
                    : t("common.shareYourScreen"),
                icon: MonitorUp,
                toggle: true,
                active: voiceCallState.screenSharing,
                activeClass: "text-zam-accent",
                run: onScreenShareControl,
            });
        }
        if (fileShareSupported) {
            defs.push({
                id: "fileShare",
                label: fileShareState.active
                    ? t("common.stopSharing")
                    : t("fileShare.shareAFile"),
                icon: FileVideo,
                toggle: true,
                active: fileShareState.active,
                activeClass: "text-zam-accent",
                run: () => toggleFileShare(),
            });
        }
        if (soundboardRoom) {
            defs.push({
                id: "soundboard",
                label: t("soundboard.title"),
                icon: AudioLines,
                toggle: false,
                active: false,
                activeClass: "",
                // Only reached from the More menu: the row shows its own
                // SoundboardButton, which owns its popover.
                run: openSoundboardFromMenu,
            });
        }
        return defs;
    });

    // Measured with bind:clientWidth (a ResizeObserver under the hood). Zero
    // means not laid out yet, so everything is shown until it is measured.
    let controlRowWidth = $state(0);

    const fitItems = $derived([
        ...controlDefs.map((d) => ({
            id: d.id,
            width: CONTROL_WIDTH,
            compactWidth: CONTROL_WIDTH_COMPACT,
            pinned: PINNED_CONTROLS.has(d.id),
        })),
        {
            id: "hangup",
            width: CONTROL_WIDTH,
            compactWidth: CONTROL_WIDTH_COMPACT,
            pinned: true,
        },
    ]);

    const fit = $derived(
        controlRowWidth > 0
            ? fitControlRow({
                  containerWidth: controlRowWidth,
                  gap: CONTROL_GAP,
                  moreWidth: CONTROL_WIDTH,
                  moreCompactWidth: CONTROL_WIDTH_COMPACT,
                  items: fitItems,
                  priority: CONTROL_PRIORITY,
              })
            : null,
    );
    const shownControls = $derived(
        new Set(fit ? fit.visible : fitItems.map((i) => i.id)),
    );
    const overflowDefs = $derived(
        fit ? controlDefs.filter((d) => fit.overflow.includes(d.id)) : [],
    );
    const controlPad = $derived(fit?.compact ? "p-1" : "p-1.5");

    let moreOpen = $state(false);
    let moreAnchor = $state<{ x: number; y: number } | null>(null);
    // Same reopen guard as SoundboardButton: the pointerdown that dismisses the
    // menu is followed by the click on the More button itself.
    let moreClosedAt = 0;
    function toggleMore(e: MouseEvent): void {
        if (moreOpen) return closeMore();
        if (performance.now() - moreClosedAt < 300) return;
        const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
        moreAnchor = { x: r.left, y: r.top };
        moreOpen = true;
    }
    function closeMore(): void {
        moreOpen = false;
        moreClosedAt = performance.now();
    }
    // The window grew and everything fits again: nothing left to show.
    $effect(() => {
        if (overflowDefs.length === 0) moreOpen = false;
    });

    // Soundboard popover opened from the More menu, anchored at the More button.
    let soundboardAnchor = $state<{ x: number; y: number } | null>(null);
    function openSoundboardFromMenu(): void {
        soundboardAnchor = moreAnchor;
    }

    function chooseOverflow(id: string): void {
        controlDefs.find((d) => d.id === id)?.run();
    }

    // While sharing, the screen-share control opens a menu (change source or
    // stop) instead of stopping straight away. Not sharing, it starts a share.
    // From the More menu there is no event, so the menu anchors at More.
    let shareMenu = $state<{ x: number; y: number } | null>(null);
    let shareMenuClosedAt = 0;
    function onScreenShareControl(e?: MouseEvent): void {
        if (!voiceCallState.screenSharing) {
            void toggleScreenShare();
            return;
        }
        if (shareMenu) return closeShareMenu();
        if (performance.now() - shareMenuClosedAt < 300) return;
        let anchor: { x: number; y: number } | null = moreAnchor;
        if (e) {
            const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
            anchor = { x: r.left, y: r.top };
        }
        if (!anchor) return;
        shareMenu = anchor;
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

    const menuEntries = $derived(
        overflowDefs.map((d) => ({
            id: d.id,
            label: d.label,
            icon: d.icon,
            toggle: d.toggle,
            active: d.active,
            activeClass: d.activeClass,
        })),
    );
</script>

{#if voiceCallState.roomId}
    <div
        class="px-2 py-2 border-t border-zam-divider bg-zam-backgroundSecondary"
    >
        {#if voiceCallState.playbackBlocked}
            <button
                onclick={() => void resumeVoicePlayback()}
                class="w-full mb-1.5 px-2 py-1.5 rounded bg-zam-warning text-black text-xs font-semibold"
            >
                {t("voiceCallPanel.enableAudio")}
            </button>
        {/if}
        <div class="flex items-start gap-1">
            <button
                class="block flex-1 min-w-0 text-start"
                onclick={openCallView}
                title={t("voiceCallPanel.openCallView")}
            >
                <!-- spans, not <p>: a button may only contain phrasing content. -->
                <span
                    class="block text-xs font-semibold {voiceCallState.connState ===
                    'connected'
                        ? 'text-zam-accent'
                        : 'text-zam-warning'}"
                >
                    {connStateLabel(voiceCallState.connState)}
                    {#if voiceCallState.roomId}
                        <CallEncryptionBadge
                            roomId={voiceCallState.roomId}
                            inline
                        />
                    {/if}
                    {#if elapsed}
                        <span class="ms-1 font-normal text-zam-textMuted"
                            >{elapsed}</span
                        >
                    {/if}
                </span>
                <span class="block text-xs text-zam-textMuted truncate">
                    {locationLabel}
                </span>
            </button>
            <button
                onclick={() => (statsOpen = true)}
                class="p-1 rounded text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover flex-shrink-0"
                title={t("voiceCallPanel.connectionStats")}
                aria-label={t("voiceCallPanel.connectionStats")}
            >
                <Signal size={16} />
            </button>
        </div>
        <!-- The full call view (video grid, screen shares) used to open only
             from the status text above, which nobody found. -->
        {#if !callViewShowing}
            <button
                onclick={openCallView}
                class="mt-1.5 w-full flex items-center justify-center gap-1.5 px-2 py-1 rounded bg-zam-backgroundTertiary hover:bg-zam-messageHover text-xs font-medium text-zam-textPrimary"
            >
                <Maximize2 size={14} />
                {voiceCallState.videoTiles.some((t) => !t.isLocal)
                    ? t("voiceCallPanel.openCallWithVideo", {
                          n: voiceCallState.videoTiles.filter((t) => !t.isLocal)
                              .length,
                      })
                    : t("voiceCallPanel.openCall")}
            </button>
        {/if}
        {#if voiceCallState.screenSharing}
            <div
                class="mt-1.5 flex items-center gap-1 px-2 py-1 rounded bg-zam-accent/15 text-xs"
                role="status"
            >
                <MonitorUp size={14} class="text-zam-accent flex-shrink-0" />
                <!-- The text gives way first; the icon and Stop buttons keep
                     their size (shrink-0) at any sidebar width. -->
                <span class="flex-1 min-w-0 truncate text-zam-textPrimary"
                    >{t("voiceCallPanel.sharingYourScreen")}</span
                >
                <button
                    onclick={openShareQuality}
                    class="shrink-0 p-0.5 rounded text-zam-textMuted hover:text-zam-textPrimary"
                    title={t("voiceCallPanel.shareQuality")}
                    aria-label={t("voiceCallPanel.shareQuality")}
                >
                    <Settings2 size={14} />
                </button>
                {#if voiceCallState.ownShareAudio}
                    <button
                        onclick={() => toggleShareAudioMute()}
                        class="shrink-0 p-0.5 rounded text-zam-textMuted hover:text-zam-textPrimary"
                        title={voiceCallState.shareAudioMuted
                            ? t("callView.unmuteShareAudio")
                            : t("callView.muteShareAudio")}
                        aria-label={voiceCallState.shareAudioMuted
                            ? t("callView.unmuteShareAudio")
                            : t("callView.muteShareAudio")}
                    >
                        {#if voiceCallState.shareAudioMuted}<VolumeX
                                size={14}
                            />{:else}<Volume2 size={14} />{/if}
                    </button>
                {/if}
            </div>
        {/if}
        <!-- Own row, not beside the status text: five 32px controls plus gaps
             leave ~60px of a 240px sidebar, which truncates "Connected" to an
             ellipsis. Discord splits the same way. Controls that do not fit
             move into the More menu (see voiceControlFit.ts). -->
        <div
            bind:clientWidth={controlRowWidth}
            class="mt-1.5 flex items-center gap-1"
        >
            {#each controlDefs as def (def.id)}
                {@const Icon = def.icon}
                {#if shownControls.has(def.id)}
                    {#if def.id === "soundboard"}
                        {#if soundboardRoom}
                            <SoundboardButton
                                room={soundboardRoom}
                                buttonClass="{controlPad} rounded hover:bg-zam-messageHover"
                                idleClass={IDLE_CLASS}
                            />
                        {/if}
                    {:else}
                        <button
                            onclick={def.run}
                            class="{controlPad} rounded hover:bg-zam-messageHover {def.active
                                ? def.activeClass
                                : IDLE_CLASS}"
                            title={def.label}
                            aria-label={def.label}
                            aria-haspopup={def.id === "screenShare" &&
                            def.active
                                ? "menu"
                                : undefined}
                            aria-expanded={def.id === "screenShare" &&
                            def.active
                                ? shareMenu !== null
                                : undefined}
                        >
                            <Icon size={20} />
                        </button>
                    {/if}
                {/if}
            {/each}
            {#if overflowDefs.length > 0}
                <button
                    onclick={toggleMore}
                    class="{controlPad} rounded hover:bg-zam-messageHover {moreOpen
                        ? 'text-zam-accent'
                        : IDLE_CLASS}"
                    title={t("voiceCallPanel.moreControls")}
                    aria-label={t("voiceCallPanel.moreControls")}
                    aria-haspopup="menu"
                    aria-expanded={moreOpen}
                >
                    <Ellipsis size={20} />
                </button>
            {/if}
            <button
                onclick={leaveCall}
                class="ms-auto {controlPad} rounded hover:bg-zam-messageHover text-zam-danger"
                title={t("voiceCallPanel.disconnect")}
                aria-label={t("voiceCallPanel.disconnect")}
            >
                <PhoneOff size={20} />
            </button>
        </div>
    </div>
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
    {#if moreOpen && moreAnchor}
        <VoiceCallOverflowMenu
            x={moreAnchor.x}
            y={moreAnchor.y}
            touch={interfaceState.isTouchscreen}
            entries={menuEntries}
            onChoose={chooseOverflow}
            onClose={closeMore}
        />
    {/if}
    {#if soundboardAnchor && soundboardRoom}
        <SoundboardPopover
            room={soundboardRoom}
            x={soundboardAnchor.x}
            y={soundboardAnchor.y}
            touch={interfaceState.isTouchscreen}
            onClose={() => (soundboardAnchor = null)}
        />
    {/if}
    {#if statsOpen}
        {#await loadCallStats() then { default: CallStatsPanel }}
            <CallStatsPanel onClose={() => (statsOpen = false)} />
        {/await}
    {/if}
{/if}

<script lang="ts">
    import { t } from "$lib/i18n";
    import {
        Mic,
        MicOff,
        Headphones,
        HeadphoneOff,
        PhoneOff,
        Video,
        VideoOff,
        MonitorUp,
        RefreshCw,
        FileVideo,
        Signal,
        Maximize2,
        Settings2,
        Volume2,
        VolumeX,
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
    import CallEncryptionBadge from "./CallEncryptionBadge.svelte";
    import { lazyOnce } from "$lib/utils/lazyOnce";
    // The stats panel loads the first time it opens (see the {#if} below).
    const loadCallStats = lazyOnce(() => import("./CallStatsPanel.svelte"));

    // Hides share where unsupported; reactive, as Android's answer comes late.
    const screenShareSupported = $derived(screenShareSupportedHere());

    // Ticks only while the panel is on screen; the anchor itself lives in the
    // store so a reconnect doesn't restart the clock.
    let now = $state(Date.now());
    $effect(() => {
        if (voiceCallState.connectedAt === null) return;
        const id = setInterval(() => (now = Date.now()), 1000);
        return () => clearInterval(id);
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
                <span class="flex-1 min-w-0 truncate text-zam-textPrimary"
                    >{t("voiceCallPanel.sharingYourScreen")}</span
                >
                <button
                    onclick={openShareQuality}
                    class="p-0.5 rounded text-zam-textMuted hover:text-zam-textPrimary"
                    title={t("voiceCallPanel.shareQuality")}
                    aria-label={t("voiceCallPanel.shareQuality")}
                >
                    <Settings2 size={14} />
                </button>
                {#if voiceCallState.ownShareAudio}
                    <button
                        onclick={() => toggleShareAudioMute()}
                        class="p-0.5 rounded text-zam-textMuted hover:text-zam-textPrimary"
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
                <button
                    onclick={() => void toggleScreenShare()}
                    class="px-1.5 py-0.5 rounded bg-zam-danger hover:bg-zam-dangerHover text-white font-medium"
                    >{t("voiceCallPanel.stop")}</button
                >
            </div>
        {/if}
        <!-- Own row, not beside the status text: five 32px controls plus gaps
             leave ~60px of a 240px sidebar, which truncates "Connected" to an
             ellipsis. Discord splits the same way. -->
        <div class="mt-1.5 flex items-center gap-1">
            <button
                onclick={toggleCallMute}
                class="p-1.5 rounded hover:bg-zam-messageHover {voiceCallState.micMuted
                    ? 'text-zam-danger'
                    : 'text-zam-textMuted hover:text-zam-textPrimary'}"
                title={voiceCallState.micMuted
                    ? t("voiceCallPanel.unmute")
                    : t("common.mute")}
                aria-label={voiceCallState.micMuted
                    ? t("voiceCallPanel.unmute")
                    : t("common.mute")}
            >
                {#if voiceCallState.micMuted}<MicOff size={20} />{:else}<Mic
                        size={20}
                    />{/if}
            </button>
            <button
                onclick={toggleCallDeafen}
                class="p-1.5 rounded hover:bg-zam-messageHover {voiceCallState.deafened
                    ? 'text-zam-danger'
                    : 'text-zam-textMuted hover:text-zam-textPrimary'}"
                title={voiceCallState.deafened
                    ? t("voiceCallPanel.undeafen")
                    : t("voiceCallPanel.deafen")}
                aria-label={voiceCallState.deafened
                    ? t("voiceCallPanel.undeafen")
                    : t("voiceCallPanel.deafen")}
            >
                {#if voiceCallState.deafened}<HeadphoneOff
                        size={20}
                    />{:else}<Headphones size={20} />{/if}
            </button>
            {#if !settingsState.cameraDisabled}
                <button
                    onclick={() => void toggleCamera()}
                    class="p-1.5 rounded hover:bg-zam-messageHover {voiceCallState.cameraOn
                        ? 'text-zam-accent'
                        : 'text-zam-textMuted hover:text-zam-textPrimary'}"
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
                    onclick={() => void toggleScreenShare()}
                    class="p-1.5 rounded hover:bg-zam-messageHover {voiceCallState.screenSharing
                        ? 'text-zam-accent'
                        : 'text-zam-textMuted hover:text-zam-textPrimary'}"
                    title={voiceCallState.screenSharing
                        ? t("common.stopSharing")
                        : t("common.shareYourScreen")}
                    aria-label={voiceCallState.screenSharing
                        ? t("common.stopSharing")
                        : t("common.shareYourScreen")}
                >
                    <MonitorUp size={20} />
                </button>
                {#if canChangeShareSource()}
                    <button
                        onclick={() => void changeScreenShareSource()}
                        class="p-1.5 rounded hover:bg-zam-messageHover text-zam-textMuted hover:text-zam-textPrimary"
                        title={t("common.changeShareSource")}
                        aria-label={t("common.changeShareSource")}
                    >
                        <RefreshCw size={20} />
                    </button>
                {/if}
            {/if}
            {#if fileShareSupported}
                <button
                    onclick={() => toggleFileShare()}
                    class="p-1.5 rounded hover:bg-zam-messageHover {fileShareState.active
                        ? 'text-zam-accent'
                        : 'text-zam-textMuted hover:text-zam-textPrimary'}"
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
            {#if soundboardRoom}
                <SoundboardButton
                    room={soundboardRoom}
                    buttonClass="p-1.5 rounded hover:bg-zam-messageHover"
                    idleClass="text-zam-textMuted hover:text-zam-textPrimary"
                />
            {/if}
            <button
                onclick={leaveCall}
                class="ms-auto p-1.5 rounded hover:bg-zam-messageHover text-zam-danger"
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
    {#if statsOpen}
        {#await loadCallStats() then { default: CallStatsPanel }}
            <CallStatsPanel onClose={() => (statsOpen = false)} />
        {/await}
    {/if}
{/if}

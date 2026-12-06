<script lang="ts">
    import { t } from "$lib/i18n";
    import SoundConfetti from "./SoundConfetti.svelte";
    import type { Room } from "matrix-js-sdk";
    import Avatar from "$lib/components/ui/Avatar.svelte";
    import SoundboardButton from "./SoundboardButton.svelte";
    import {
        Phone,
        PhoneOff,
        Video,
        VideoOff,
        MonitorUp,
        Maximize2,
    } from "lucide-svelte";
    import {
        getRoomCallMemberships,
        getMemberName,
        getMemberAvatar,
        getDirectRoomIds,
    } from "$lib/matrix/client";
    import {
        voiceCallState,
        joinCall,
        leaveCall,
        toggleCamera,
        toggleScreenShare,
    } from "$lib/stores/voiceCall.svelte";
    import { settingsState } from "$lib/stores/settings.svelte";
    import {
        dedupeParticipants,
        callBannerDecision,
        isRecentlyLeftHere,
    } from "$lib/utils/voiceCall";
    import { screenShareSupportedHere } from "$lib/utils/videoTiles";
    import { auth } from "$lib/stores/auth.svelte";
    import { roomsState } from "$lib/stores/rooms.svelte";
    import { showCallView } from "$lib/stores/interface.svelte";

    interface Props {
        room: Room;
    }
    let { room }: Props = $props();

    // Fixed for the session, same as CallView and VoiceCallPanel.
    const screenShareSupported = $derived(screenShareSupportedHere());

    const participants = $derived(
        (void voiceCallState.voiceTick,
        dedupeParticipants(getRoomCallMemberships(room))),
    );
    const inThisCall = $derived(voiceCallState.roomId === room.roomId);
    const speaking = $derived(voiceCallState.speakingUserIds);
    // m.direct is account data: it lands on a sync, never on a matrixRTC
    // session event, so this hangs off roomsTick (onRoomUpdate bumps it on
    // every sync) and NOT voiceTick — see CallView.svelte:44. Ringing is
    // precisely the state in which the roster is frozen, so a voiceTick-gated
    // read would never re-run: a late m.direct would strand "1 in call" for
    // the whole ring. Same reasoning as IncomingCallCard.svelte:20.
    const isDm = $derived(
        (void roomsState.roomsTick, getDirectRoomIds().has(room.roomId)),
    );
    // A DM call with nobody else in it yet: we are ringing them. Derived, not
    // stored — and it stays until they join or we hang up, because a decline
    // is invisible to the caller without MSC4310. The `=== auth.userId` check
    // is load-bearing: during join our own membership may not have propagated,
    // so a bare length===1 could mean "only THEY are here" and would show
    // "Ringing…" to the wrong side.
    const ringingOut = $derived(
        inThisCall &&
            participants.length === 1 &&
            participants[0].userId === auth.userId &&
            isDm,
    );
    // Show + Leave/Join decision. Visibility requires a NON-self participant
    // when we are not in the call, so leaving a call we were alone in never
    // flashes a "Join" banner during the beat between inThisCall flipping
    // false and our own stale membership leaving the roster.
    const decision = $derived(
        callBannerDecision({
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
</script>

{#if decision.visible}
    <div
        class="flex items-center gap-3 px-4 py-2 bg-zam-backgroundSecondary border-b border-zam-divider"
    >
        <!-- Body opens the call view (peek without joining); Leave/Join stays
             a separate action on the right. Same target as the roster rows and
             the VoiceCallPanel — the banner is rendered only for the active
             room, so showCallView alone suffices (no navigateToRoom). -->
        <button
            onclick={() => showCallView(room.roomId)}
            class="flex items-center gap-3 min-w-0 flex-1 overflow-hidden text-start -mx-1 px-1 py-1 rounded hover:bg-zam-messageHover transition-colors"
            title={t("activeCallBanner.openCall")}
        >
            <div class="flex -space-x-1.5 mirror:space-x-reverse">
                {#each participants as p (p.userId)}
                    <div
                        class="relative rounded-full ring-2 {speaking.has(
                            p.userId,
                        )
                            ? 'ring-zam-accent'
                            : 'ring-transparent'}"
                        title={getMemberName(room, p.userId)}
                    >
                        <Avatar
                            src={getMemberAvatar(room, p.userId)}
                            name={getMemberName(room, p.userId)}
                            id={p.userId}
                            size={24}
                        />
                        <SoundConfetti userId={p.userId} size={12} range={28} />
                    </div>
                {/each}
            </div>
            <span class="text-sm text-zam-textSecondary min-w-0 truncate">
                {#if ringingOut}
                    {t("activeCallBanner.ringing")}
                {:else}
                    {t("activeCallBanner.voiceCallInCall", {
                        length: participants.length,
                    })}
                {/if}
            </span>
        </button>
        {#if decision.action === "leave"}
            <!-- Camera/share sit here as well as in CallView so a user who
                 stayed on the timeline never has to open the call view to
                 start video. Same store toggles, same support gate. -->
            <div class="flex items-center gap-1 flex-shrink-0">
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
                                size={16}
                            />{:else}<VideoOff size={16} />{/if}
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
                        <MonitorUp size={16} />
                    </button>
                {/if}
                <SoundboardButton
                    {room}
                    size={16}
                    buttonClass="p-1.5 rounded hover:bg-zam-messageHover"
                    idleClass="text-zam-textMuted hover:text-zam-textPrimary"
                />
            </div>
            <!-- The body above opens the call too, but nothing said so: users
             couldn't find the call view. -->
            <button
                onclick={() => showCallView(room.roomId)}
                class="flex items-center gap-1.5 px-2.5 py-1 rounded bg-zam-backgroundTertiary hover:bg-zam-messageHover text-zam-textPrimary text-sm font-medium transition-colors flex-shrink-0"
                title={t("activeCallBanner.openCall")}
            >
                <Maximize2 size={14} />
                <span class="hidden sm:inline"
                    >{t("activeCallBanner.open")}</span
                >
            </button>
            <button
                onclick={leaveCall}
                class="flex items-center gap-1.5 px-3 py-1 rounded bg-zam-danger hover:bg-zam-dangerHover text-white text-sm font-medium transition-colors flex-shrink-0"
            >
                <PhoneOff size={14} />
                {t("activeCallBanner.leave")}
            </button>
        {:else}
            {@const joining = voiceCallState.joinPendingRoomId === room.roomId}
            <!-- The body above opens the call too, but nothing said so: users
             couldn't find the call view. -->
            <button
                onclick={() => showCallView(room.roomId)}
                class="flex items-center gap-1.5 px-2.5 py-1 rounded bg-zam-backgroundTertiary hover:bg-zam-messageHover text-zam-textPrimary text-sm font-medium transition-colors flex-shrink-0"
                title={t("activeCallBanner.openCall")}
            >
                <Maximize2 size={14} />
                <span class="hidden sm:inline"
                    >{t("activeCallBanner.open")}</span
                >
            </button>
            <button
                onclick={() => joinCall(room.roomId)}
                disabled={voiceCallState.joinPendingRoomId !== null}
                class="flex items-center gap-1.5 px-3 py-1 rounded bg-zam-accent hover:bg-zam-accentHover text-white text-sm font-medium transition-colors disabled:opacity-60"
            >
                <Phone size={14} />
                {joining ? t("common.joining") : t("common.join")}
            </button>
        {/if}
    </div>
{/if}

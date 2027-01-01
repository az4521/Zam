<script lang="ts">
    import { renderPlainTextWithTwemoji } from "$lib/utils/twemojiText";
    import { t } from "$lib/i18n";
    import type { Room } from "matrix-js-sdk";
    import { Phone, PhoneMissed, PhoneCall } from "lucide-svelte";
    import {
        formatCallDuration,
        type CallSummary,
    } from "$lib/utils/callSummary";
    import { watcherSlots } from "$lib/utils/shareWatchers";
    import { dedupeParticipants } from "$lib/utils/voiceCall";
    import {
        getMemberAvatar,
        getMemberName,
        getRoomCallMemberships,
    } from "$lib/matrix/client";
    import { roomsState } from "$lib/stores/rooms.svelte";
    import { voiceCallState } from "$lib/stores/voiceCall.svelte";
    import Avatar from "$lib/components/ui/Avatar.svelte";

    let { summary, room }: { summary: CallSummary; room: Room } = $props();

    /** Avatars shown before the rest become "+N". */
    const MAX_AVATARS = 8;

    const nameOf = (id: string) => getMemberName(room, id) || id;

    // An ongoing call shows who is in it now, from the room's live call
    // memberships (join and leave events, minus expired ones). A finished one
    // names everyone who took part.
    const present = $derived.by(() => {
        if (summary.outcome !== "ongoing") return [];
        void voiceCallState.voiceTick;
        void roomsState.roomsTick; // names and avatars mutate in place
        return dedupeParticipants(getRoomCallMemberships(room)).map((p) => ({
            id: p.userId,
            name: nameOf(p.userId),
            avatar: getMemberAvatar(room, p.userId),
        }));
    });
    const slots = $derived(watcherSlots(present, MAX_AVATARS));
    const names = $derived(
        summary.outcome === "ongoing" ? [] : summary.participants.map(nameOf),
    );
    const label = $derived(
        summary.outcome === "missed"
            ? t("callEventCard.missedCall")
            : summary.outcome === "ongoing"
              ? t("callEventCard.ongoingCall")
              : t("callEventCard.callEnded"),
    );
    const duration = $derived(formatCallDuration(summary.durationMs));
</script>

<div
    class="mt-1 inline-flex max-w-full items-start gap-2 rounded-lg border border-zam-backgroundTertiary bg-zam-backgroundSecondary px-3 py-2 text-sm {summary.outcome ===
    'missed'
        ? 'text-zam-danger'
        : 'text-zam-textPrimary'}"
>
    {#if summary.outcome === "missed"}
        <PhoneMissed size={16} class="mt-0.5 flex-shrink-0" />
    {:else if summary.outcome === "ongoing"}
        <PhoneCall size={16} class="mt-0.5 flex-shrink-0 text-zam-online" />
    {:else}
        <Phone size={16} class="mt-0.5 flex-shrink-0 text-zam-textMuted" />
    {/if}
    <!-- Wraps in a narrow bubble; the names give way before the label. -->
    <span class="flex min-w-0 flex-wrap items-center gap-x-1.5">
        <span class="font-medium">{label}</span>
        {#if present.length > 0}
            <span class="flex flex-wrap items-center gap-1 min-w-0">
                {#each slots.shown as p (p.id)}
                    <span class="flex-shrink-0" title={p.name}>
                        <Avatar
                            src={p.avatar}
                            name={p.name}
                            id={p.id}
                            size={20}
                        />
                    </span>
                {/each}
                {#if slots.extra > 0}
                    <span
                        class="text-xs text-zam-textMuted"
                        title={present
                            .slice(slots.shown.length)
                            .map((p) => p.name)
                            .join(", ")}>+{slots.extra}</span
                    >
                {/if}
                <span class="sr-only"
                    >{present.map((p) => p.name).join(", ")}</span
                >
            </span>
        {/if}
        {#if names.length > 0}
            <span class="min-w-0 break-words text-zam-textMuted"
                >{"·\u00a0"}{@html renderPlainTextWithTwemoji(
                    names.join(", "),
                )}</span
            >
        {/if}
        {#if duration}
            <span class="whitespace-nowrap text-zam-textMuted"
                >· {duration}</span
            >
        {/if}
    </span>
</div>

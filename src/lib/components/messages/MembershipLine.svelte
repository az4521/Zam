<script lang="ts">
    // A compact system line for a room membership change (join, leave, kick,
    // ban). Shown in the timeline only when its setting is on; see
    // utils/membershipLines for which changes qualify.
    import { renderPlainTextWithTwemoji } from "$lib/utils/twemojiText";
    import type { MatrixEvent, Room } from "matrix-js-sdk";
    import { t } from "$lib/i18n";
    import { getMemberName } from "$lib/matrix/client";
    import { roomsState } from "$lib/stores/rooms.svelte";
    import { openProfileCard } from "$lib/stores/profileCard.svelte";
    import { fullTimestamp, timeOnly } from "$lib/utils/timeFormat";
    import {
        membershipLineKind,
        membershipReason,
    } from "$lib/utils/membershipLines";

    let { event, room }: { event: MatrixEvent; room: Room } = $props();

    const content = $derived(event.getContent() ?? {});
    const kind = $derived(
        membershipLineKind({
            stateKey: event.getStateKey(),
            sender: event.getSender(),
            content,
            prevContent: event.getPrevContent(),
        }),
    );
    const targetId = $derived(event.getStateKey() ?? "");
    const actorId = $derived(event.getSender() ?? "");
    const targetName = $derived(
        (void roomsState.roomsTick, getMemberName(room, targetId)),
    );
    const actorName = $derived(
        (void roomsState.roomsTick, getMemberName(room, actorId)),
    );
    const reason = $derived(membershipReason(content));
    const ts = $derived(event.getTs());
    const joined = $derived(kind === "join");

    const text = $derived.by(() => {
        if (kind === "join") return t("membershipLine.joined");
        if (kind === "leave") return t("membershipLine.left");
        if (kind === "kick")
            return t("membershipLine.kicked", { actor: actorName });
        if (kind === "ban")
            return t("membershipLine.banned", { actor: actorName });
        return "";
    });
</script>

{#if kind}
    <div
        data-membership-kind={kind}
        class="px-4 py-1 flex items-baseline gap-2 min-w-0 text-xs text-zam-textMuted"
    >
        <svg
            class="w-3.5 h-3.5 flex-shrink-0 self-center {joined
                ? 'text-zam-online'
                : 'text-zam-danger'}"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
        >
            {#if joined}
                <path d="M5 12h14M13 6l6 6-6 6" />
            {:else}
                <path d="M19 12H5M11 6l-6 6 6 6" />
            {/if}
        </svg>
        <span class="min-w-0 flex flex-wrap items-baseline gap-x-1.5">
            <button
                type="button"
                onclick={(e) => {
                    e.stopPropagation();
                    openProfileCard(targetId, e.currentTarget);
                }}
                title={targetName}
                class="min-w-0 truncate font-semibold text-zam-textPrimary hover:underline"
                >{@html renderPlainTextWithTwemoji(targetName)}</button
            >
            <span>{@html renderPlainTextWithTwemoji(text)}</span>
            {#if reason}
                <span class="italic"
                    >{t("membershipLine.reason", { reason })}</span
                >
            {/if}
        </span>
        <time
            datetime={new Date(ts).toISOString()}
            title={fullTimestamp(ts)}
            class="ml-auto flex-shrink-0 tabular-nums">{timeOnly(ts)}</time
        >
    </div>
{/if}

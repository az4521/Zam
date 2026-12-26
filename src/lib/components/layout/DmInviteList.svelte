<script lang="ts">
    // Pending DM invites as DM rows, at the top of the list the DM will join.
    // Only the newest few, so a pile of invites can't push the rooms away; a
    // tap opens the invites inbox (InboxPanel), which has them all and the
    // Accept and Ignore buttons.
    import type { Room } from "matrix-js-sdk";
    import { t } from "$lib/i18n";
    import Avatar from "$lib/components/ui/Avatar.svelte";
    import {
        getInviteSender,
        getMemberName,
        getRoomAvatar,
        lookupInvite,
    } from "$lib/matrix/client";
    import { roomsState, showInviteInbox } from "$lib/stores/rooms.svelte";
    import { getInvitePreview } from "$lib/stores/invitePreviews.svelte";
    import { shouldShowInviteAvatars } from "$lib/stores/mediaPreview.svelte";
    import { renderPlainTextWithTwemoji } from "$lib/utils/twemojiText";

    const MAX_ROWS = 3;

    let { rooms }: { rooms: Room[] } = $props();

    const inviteTs = (room: Room) => lookupInvite(room.roomId)?.inviteTs ?? 0;
    const shown = $derived(
        (void roomsState.roomsTick,
        [...rooms]
            .sort((a, b) => inviteTs(b) - inviteTs(a))
            .slice(0, MAX_ROWS)),
    );
</script>

{#each shown as room (room.roomId)}
    {@const sender = (void roomsState.roomsTick, getInviteSender(room))}
    {@const name =
        (void roomsState.roomsTick,
        sender ? getMemberName(room, sender) : room.name)}
    <button
        onclick={showInviteInbox}
        title={sender ?? undefined}
        class="w-full flex items-center gap-2 px-2 py-1.5 text-start font-semibold text-zam-textPrimary hover:bg-zam-messageHover transition-colors"
    >
        <Avatar
            src={shouldShowInviteAvatars()
                ? (void roomsState.roomsTick, getRoomAvatar(room))
                : null}
            {name}
            size={32}
            person
        />
        <span class="flex-1 min-w-0 flex flex-col">
            <span class="text-sm truncate streamer-hide"
                >{@html renderPlainTextWithTwemoji(name)}</span
            >
            <span class="text-xs truncate font-normal text-zam-textSecondary"
                >{@html renderPlainTextWithTwemoji(
                    getInvitePreview(room.roomId, sender) ??
                        t("roomList.wantsToMessageYou"),
                )}</span
            >
        </span>
        <span
            class="flex-shrink-0 w-2 h-2 me-1 rounded-full bg-zam-danger"
            aria-hidden="true"
        ></span>
    </button>
{/each}
{#if rooms.length > shown.length}
    <button
        onclick={showInviteInbox}
        class="w-full px-2 py-1.5 text-xs text-start text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover transition-colors"
        >{t("roomList.showAllInvites", { count: rooms.length })}</button
    >
{/if}
{#if rooms.length > 0}
    <div class="mb-2"></div>
{/if}

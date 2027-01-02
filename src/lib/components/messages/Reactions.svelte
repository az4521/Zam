<script lang="ts">
    import { t } from "$lib/i18n";
    import type { Room } from "matrix-js-sdk";
    import {
        getReactions,
        getCustomEmojiIndex,
        sendReaction,
        removeReaction,
        mxcToHttp,
        getMemberName,
        getMemberAvatar,
    } from "$lib/matrix/client";
    import { showErrorToast } from "$lib/stores/toasts.svelte";
    import { matrixErrorMessage } from "$lib/utils/knock";
    import { renderEmoji, isEmojiOnly } from "$lib/utils/twemoji";
    import { roomsState } from "$lib/stores/rooms.svelte";
    import { auth } from "$lib/stores/auth.svelte";
    import { orderReactors } from "$lib/utils/reactionReactors";
    import {
        reactionDisplayName,
        resolveReactionShortcode,
    } from "$lib/utils/reactionLabel";
    import { longPress } from "$lib/actions/longPress";
    import ReactorPopover from "./ReactorPopover.svelte";
    import { spriteFor } from "$lib/matrix/packSheets";
    import { packSheetsState } from "$lib/stores/packSheets.svelte";

    /** The pack sprite for a custom reaction. Reading the tick makes the chip
     *  re-draw when its sheet loads. */
    function reactionSprite(mxc: string) {
        void packSheetsState.tick;
        return spriteFor("emoji", mxc);
    }

    interface Props {
        eventId: string;
        room: Room;
        reactionTick: number; // reactive counter to force re-read
        /** Whether the user may add a reaction (m.reaction power level). When
         *  false, only removing the user's own reactions stays clickable. */
        canAdd?: boolean;
    }

    let { eventId, room, reactionTick, canAdd = true }: Props = $props();

    // Optimistic removals: event IDs of reactions the user has removed, pending server confirmation
    let pendingRemovals = $state(new Set<string>());

    // Re-read reactions whenever reactionTick changes
    const reactions = $derived.by(() => {
        reactionTick; // dependency
        return getReactions(room, eventId);
    });

    // Known custom emoji, for naming mxc reactions that carry no shortcode.
    // Only read when a custom reaction is actually on this message.
    const customEmojis = $derived.by(() => {
        const version = roomsState.roomsTick; // re-resolve as packs load
        if (!reactions.some((g) => g.key.startsWith("mxc://"))) return [];
        return getCustomEmojiIndex(room, null, version).list;
    });

    function labelFor(g: { key: string; shortcode: string | null }): string {
        return reactionDisplayName(
            g.key,
            g.shortcode,
            customEmojis,
            t("common.emoji"),
        );
    }

    // Clean up pendingRemovals once the specific reaction event ID is gone from server state
    $effect(() => {
        if (pendingRemovals.size === 0) return;
        const serverEventIds = new Set<string>();
        for (const g of reactions) {
            if (g.myEventId) serverEventIds.add(g.myEventId);
        }
        let changed = false;
        const next = new Set<string>();
        for (const id of pendingRemovals) {
            if (serverEventIds.has(id)) next.add(id);
            else changed = true;
        }
        if (changed) pendingRemovals = next;
    });

    // Decrement count by 1 for pending removals; hide group only if count reaches 0
    const visibleReactions = $derived(
        reactions
            .map((g) => {
                if (g.myEventId && pendingRemovals.has(g.myEventId)) {
                    return {
                        ...g,
                        count: g.count - 1,
                        isMine: false,
                        myEventId: null,
                    };
                }
                return g;
            })
            .filter((g) => g.count > 0),
    );

    async function toggleReaction(
        key: string,
        isMine: boolean,
        myEventId: string | null,
        shortcode: string | null,
        pendingEventId: string | null,
    ) {
        if (isMine) {
            if (!myEventId) {
                // Own reaction not confirmed yet. If it is still queued, cancel
                // the local echo so the undo is instant; a sending one is left
                // alone (it may already be on the server).
                if (!pendingEventId) return;
                try {
                    await removeReaction(room.roomId, pendingEventId);
                } catch (err) {
                    console.error("Failed to cancel reaction:", err);
                    showErrorToast(t("reactionsViewer.couldNotRemove"));
                }
                return;
            }
            pendingRemovals = new Set([...pendingRemovals, myEventId]);
            try {
                await removeReaction(room.roomId, myEventId);
            } catch (err) {
                // Restore on failure
                pendingRemovals = new Set(
                    [...pendingRemovals].filter((id) => id !== myEventId),
                );
                console.error("Failed to remove reaction:", err);
                showErrorToast(t("reactionsViewer.couldNotRemove"));
            }
        } else {
            if (!canAdd) return; // power level too low to add a reaction
            try {
                await sendReaction(
                    room.roomId,
                    eventId,
                    key,
                    resolveReactionShortcode(key, shortcode, customEmojis),
                );
            } catch (err) {
                console.error("Failed to send reaction:", err);
                showErrorToast(
                    matrixErrorMessage(err, t("reactions.couldNotAddReaction")),
                );
            }
        }
    }

    function emojiHtml(key: string): string {
        return renderEmoji(key, "reaction-twemoji");
    }

    // Which reaction's reactor list is open, and how (hover vs touch sheet).
    let openKey = $state<string | null>(null);
    let openTouch = $state(false);
    let anchorX = $state(0);
    let anchorY = $state(0);

    function reactorsFor(reactorIds: string[]) {
        void roomsState.roomsTick; // re-resolve names/avatars as members load
        const { shown, overflow } = orderReactors(reactorIds, auth.userId);
        return {
            reactors: shown.map((userId) => ({
                userId,
                name: getMemberName(room, userId),
                avatarUrl: getMemberAvatar(room, userId),
            })),
            overflow,
        };
    }

    const active = $derived.by(() => {
        if (!openKey) return null;
        const g = visibleReactions.find((r) => r.key === openKey);
        if (!g) return null;
        const info = reactorsFor(g.reactorIds);
        if (info.reactors.length === 0 && info.overflow === 0) return null;
        return { key: g.key, label: labelFor(g), ...info };
    });

    function openHover(e: PointerEvent, key: string) {
        if (e.pointerType !== "mouse") return;
        const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
        anchorX = rect.left + rect.width / 2;
        anchorY = rect.top;
        openTouch = false;
        openKey = key;
    }
    function closeHover(key: string) {
        if (openKey === key && !openTouch) openKey = null;
    }
    function openSheet(key: string) {
        openTouch = true;
        openKey = key;
    }
    function closePopover() {
        openKey = null;
        openTouch = false;
    }
</script>

{#if visibleReactions.length > 0}
    <div class="flex flex-wrap gap-1 mt-1">
        {#each visibleReactions as group (group.key)}
            {@const imgSrc = group.key.startsWith("mxc://")
                ? mxcToHttp(group.key)
                : null}
            {@const name = labelFor(group)}
            <button
                onclick={() =>
                    toggleReaction(
                        group.key,
                        group.isMine,
                        group.myEventId,
                        group.shortcode,
                        group.pendingEventId,
                    )}
                onpointerenter={(e) => openHover(e, group.key)}
                onpointerleave={() => closeHover(group.key)}
                use:longPress={{ onTrigger: () => openSheet(group.key) }}
                class="reaction flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border transition-colors"
                class:bg-zam-accent={group.isMine}
                class:border-zam-accent={group.isMine}
                class:text-white={group.isMine}
                class:bg-zam-backgroundTertiary={!group.isMine}
                class:border-zam-divider={!group.isMine}
                class:text-zam-textSecondary={!group.isMine}
                class:hover:border-zam-accent={!group.isMine && canAdd}
                class:cursor-default={!canAdd && !group.isMine}
                class:opacity-50={group.pending}
                title={name}
            >
                {#if imgSrc}
                    {@const sprite = reactionSprite(group.key)}
                    {#if sprite && !sprite.animated}
                        <span
                            class="reaction-image w-4 h-4 block"
                            style={sprite.style}
                            role="img"
                            aria-label={name}
                        ></span>
                    {:else}
                        <img
                            src={imgSrc}
                            alt={name}
                            class="reaction-image w-4 h-4 object-contain"
                        />
                    {/if}
                {:else if group.key.startsWith(":") && group.key.endsWith(":")}
                    <span class="font-mono">{group.key}</span>
                {:else if isEmojiOnly(group.key)}
                    {@html emojiHtml(group.key)}
                {:else}
                    <!-- Arbitrary reaction key: render as escaped text, never raw HTML -->
                    <span>{group.key}</span>
                {/if}
                <span>{group.count}</span>
            </button>
        {/each}
        {#if active}
            {#key openTouch}
                <ReactorPopover
                    reactors={active.reactors}
                    overflow={active.overflow}
                    label={active.label}
                    touch={openTouch}
                    x={anchorX}
                    y={anchorY}
                    onClose={closePopover}
                    modalId={openTouch ? "reactors" : undefined}
                />
            {/key}
        {/if}
    </div>
{/if}

<style>
    :global(.reaction-twemoji) {
        width: 16px;
        height: 16px;
        display: inline-block;
        object-fit: contain;
        vertical-align: -0.2em;
    }

    @media (max-width: 767px) {
        .reaction {
            height: 26px;
            padding: 0 9px;
            gap: 5px;
            font-size: 13px;
        }

        .reaction :global(.reaction-twemoji),
        .reaction-image {
            width: 17px;
            height: 17px;
        }
    }
</style>

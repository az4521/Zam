<script lang="ts">
    import { renderPlainTextWithTwemoji } from "$lib/utils/twemojiText";
    import { hiddenSenderText } from "$lib/stores/softIgnore.svelte";
    import { policyErrorText } from "$lib/utils/policyRejection";
    import { t } from "$lib/i18n";
    import type { Room, MatrixEvent } from "matrix-js-sdk";
    import {
        getPinnedEventIds,
        unpinMessage,
        findEventById,
        fetchEventById,
        getMemberName,
        getMemberAvatar,
        getMyPowerLevel,
        getRoomPowerLevels,
    } from "$lib/matrix/client";
    import { roomsState } from "$lib/stores/rooms.svelte";
    import { interfaceState } from "$lib/stores/interface.svelte";
    import { showErrorToast } from "$lib/stores/toasts.svelte";
    import Avatar from "$lib/components/ui/Avatar.svelte";
    import PinnedMessageContent from "$lib/components/layout/PinnedMessageContent.svelte";
    import { pinnedDate } from "$lib/utils/timeFormat";
    import { createStaleGuard } from "$lib/utils/staleGuard";

    interface Props {
        room: Room;
        onClose: () => void;
        onJumpTo: (eventId: string) => void;
    }

    let { room, onClose, onJumpTo }: Props = $props();

    const linkSize = $derived(
        interfaceState.isTouchscreen ? "h-7 text-[13px]" : "text-xs",
    );

    // getPinnedEventIds returns the state event's own `content.pinned` array
    // when pins exist — its identity is already stable across syncs, so the
    // derived never changed for those rooms — but a FRESH [] when the room has
    // none. Only pinless rooms were affected: there the derived changed
    // identity on every sync and re-ran the fetch effect below for nothing.
    // (Nothing was visible — that "refetch" is Promise.allSettled([]), which
    // resolves in a microtask, before paint. It was pure wasted work.) Hold the
    // last value while the ids are equal; this is the repo's established "keep
    // the tick dependency, make the write conditional" pattern.
    let lastPinnedKey = "";
    let lastPinnedIds: string[] = [];
    const pinnedIds = $derived.by(() => {
        void roomsState.roomsTick;
        const ids = getPinnedEventIds(room);
        const key = `${room.roomId}\u0000${ids.join(",")}`;
        if (key !== lastPinnedKey) {
            lastPinnedKey = key;
            lastPinnedIds = ids;
        }
        return lastPinnedIds;
    });
    let fetchedEvents = $state<MatrixEvent[]>([]);
    let loading = $state(false);
    // Per-event guard so a double-click on Unpin can't fire two redundant
    // writes (the second would just 403 / no-op). F10.
    let pendingUnpin = $state(new Set<string>());
    // A pin lookup can outlive the room it was asked for — the panel is not
    // keyed by room — and a sync can re-trigger the fetch mid-flight. Only the
    // newest run may write, and it is the only one that clears the spinner.
    const pinFetches = createStaleGuard();

    $effect(() => {
        const ids = pinnedIds;
        const roomId = room.roomId;
        loading = true;
        fetchedEvents = [];
        void (async () => {
            const outcome = await pinFetches.run(async () => {
                // allSettled, not all: one unreachable pin must not blank the
                // pins that did resolve.
                const settled = await Promise.allSettled(
                    ids.map(async (id) => {
                        return (
                            findEventById(room, id) ??
                            (await fetchEventById(roomId, id))
                        );
                    }),
                );
                return settled
                    .filter(
                        (r): r is PromiseFulfilledResult<MatrixEvent | null> =>
                            r.status === "fulfilled",
                    )
                    .map((r) => r.value)
                    .filter((e): e is MatrixEvent => !!e)
                    .sort((a, b) => b.getTs() - a.getTs());
            });
            // Superseded — a newer run owns `loading` and `fetchedEvents`.
            if (outcome.status === "stale") return;
            // Master had no failure path at all here, so a rejection pinned the
            // spinner on forever. Blanking is the right data call — rendering
            // the previous room's pins under this room's members is the bug
            // this guard exists to stop — but the empty list then renders "No
            // pinned messages", which is false for a room that has some. Log so
            // the wrong statement is at least diagnosable.
            if (outcome.status === "error") {
                console.error("Pinned messages fetch failed", outcome.error);
            }
            fetchedEvents = outcome.status === "ok" ? outcome.value : [];
            loading = false;
        })();
        return () => pinFetches.cancel();
    });

    const pinnedEvents = $derived(fetchedEvents);

    const canPin = $derived.by(() => {
        void roomsState.roomsTick;
        const myPl = getMyPowerLevel(room);
        const pl = getRoomPowerLevels(room);
        const pinPl = pl.events?.["m.room.pinned_events"] ?? pl.state_default;
        return myPl >= pinPl;
    });

    // Read roomsTick so the rows fill in when a missing member is fetched.
    function senderName(userId: string): string {
        void roomsState.roomsTick;
        return getMemberName(room, userId);
    }
    function senderAvatar(userId: string): string | null {
        void roomsState.roomsTick;
        return getMemberAvatar(room, userId);
    }
</script>

<div
    class="{interfaceState.isMobile
        ? ''
        : 'w-72'} h-full flex flex-col bg-zam-backgroundSecondary border-l border-zam-divider"
>
    <div
        class="h-12 flex items-center gap-2 px-4 py-3 border-b border-zam-divider flex-shrink-0"
    >
        <h3
            class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide flex-1"
        >
            {t("pinnedMessagesPanel.pinnedMessages")}
        </h3>
    </div>

    <div class="flex-1 overflow-y-auto">
        {#if loading}
            <div class="flex justify-center mt-8">
                <div
                    class="w-5 h-5 border-2 border-zam-accent border-t-transparent rounded-full animate-spin"
                ></div>
            </div>
        {:else if pinnedEvents.length === 0}
            <p class="text-sm text-zam-textMuted text-center mt-8 px-4">
                {t("pinnedMessagesPanel.noPinnedMessages")}
            </p>
        {:else}
            <div class="p-2 space-y-1">
                {#each pinnedEvents as event (event.getId())}
                    {@const sender = event.getSender() ?? ""}
                    {@const avatarUrl = senderAvatar(sender)}
                    {@const name = senderName(sender)}
                    <div
                        class="p-2 rounded hover:bg-hover transition-colors group"
                    >
                        <div class="flex items-center gap-2 mb-1">
                            <Avatar
                                src={avatarUrl}
                                {name}
                                id={sender}
                                size={18}
                            />
                            <span
                                class="text-xs font-semibold text-zam-textPrimary truncate"
                                >{@html renderPlainTextWithTwemoji(name)}</span
                            >
                            <span
                                class="text-xs text-zam-textMuted ms-auto flex-shrink-0"
                                >{pinnedDate(event.getTs())}</span
                            >
                        </div>
                        {#if hiddenSenderText(sender)}
                            <p class="text-xs italic text-zam-textMuted">
                                {hiddenSenderText(sender)}
                            </p>
                        {:else}
                            <PinnedMessageContent {event} />
                        {/if}
                        <div
                            class="flex mt-1.5 {interfaceState.isTouchscreen
                                ? 'gap-3.5 -mb-1'
                                : 'gap-1 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity'}"
                        >
                            <button
                                onclick={() => {
                                    onJumpTo(event.getId()!);
                                    onClose();
                                }}
                                class="{linkSize} text-zam-accent hover:underline"
                                >{t("pinnedMessagesPanel.jump")}</button
                            >
                            {#if canPin}
                                {#if !interfaceState.isTouchscreen}<span
                                        class="text-zam-textMuted text-xs"
                                        >·</span
                                    >{/if}
                                <button
                                    onclick={async () => {
                                        const id = event.getId()!;
                                        if (pendingUnpin.has(id)) return;
                                        pendingUnpin = new Set(
                                            pendingUnpin,
                                        ).add(id);
                                        try {
                                            await unpinMessage(room, id);
                                        } catch (e) {
                                            console.error(
                                                "Failed to unpin message",
                                                e,
                                            );
                                            showErrorToast(
                                                policyErrorText(e) ??
                                                    t(
                                                        "messageItem.failedToUnpinMessage",
                                                    ),
                                            );
                                        } finally {
                                            pendingUnpin = new Set(
                                                [...pendingUnpin].filter(
                                                    (x) => x !== id,
                                                ),
                                            );
                                        }
                                    }}
                                    disabled={pendingUnpin.has(event.getId()!)}
                                    class="{linkSize} text-zam-textMuted hover:text-zam-danger transition-colors disabled:opacity-50"
                                    >{t("pinnedMessagesPanel.unpin")}</button
                                >
                            {/if}
                        </div>
                    </div>
                {/each}
            </div>
        {/if}
    </div>
</div>

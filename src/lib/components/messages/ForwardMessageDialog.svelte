<script lang="ts">
    import { t } from "$lib/i18n";
    import type { MatrixEvent, Room } from "matrix-js-sdk";
    import { Check, X } from "lucide-svelte";
    import BottomSheet from "$lib/components/ui/BottomSheet.svelte";
    import SearchField from "$lib/components/ui/SearchField.svelte";
    import Avatar from "$lib/components/ui/Avatar.svelte";
    import ModalDialog from "$lib/components/ui/ModalDialog.svelte";
    import Portal from "$lib/components/ui/Portal.svelte";
    import {
        forwardMessage,
        getRooms,
        getRoomAvatar,
        getRoomDisplayName,
        getDirectRoomIds,
        getSpaceChildIds,
        getSpaces,
    } from "$lib/matrix/client";
    import { closeModal, interfaceState } from "$lib/stores/interface.svelte";
    import { roomPlaceLabel } from "$lib/utils/roomPlace";
    import { parentSpaceMap, spacePathIds } from "$lib/utils/spaceTree";
    import { showErrorToast } from "$lib/stores/toasts.svelte";

    interface Props {
        event: MatrixEvent;
    }

    let { event }: Props = $props();
    let query = $state("");
    let selectedRoomId = $state<string | null>(null);
    let isSending = $state(false);

    const rooms = $derived.by(() => {
        const needle = query.trim().toLocaleLowerCase();
        return getRooms()
            .filter((room) => !room.isSpaceRoom())
            .filter(
                (room) =>
                    !needle ||
                    getRoomDisplayName(room)
                        .toLocaleLowerCase()
                        .includes(needle) ||
                    room.roomId.toLocaleLowerCase().includes(needle),
            )
            .sort((a, b) =>
                getRoomDisplayName(a).localeCompare(getRoomDisplayName(b)),
            );
    });

    const spaces = getSpaces();
    const spaceNames = new Map(
        spaces.map((space) => [space.roomId, getRoomDisplayName(space)]),
    );
    const spaceParents = parentSpaceMap(
        spaces.map((space) => space.roomId),
        getSpaceChildIds,
    );
    const directIds = getDirectRoomIds();

    function placeOf(room: Room): string {
        const pathIds = spacePathIds(room.roomId, (id) => spaceParents.get(id));
        return roomPlaceLabel({
            isDirect: directIds.has(room.roomId),
            memberCount: room.getJoinedMemberCount(),
            spacePath: pathIds.map((id) => spaceNames.get(id) ?? id),
        });
    }

    async function submit() {
        if (!selectedRoomId || isSending) return;
        isSending = true;
        try {
            await forwardMessage(selectedRoomId, event);
            closeModal();
        } catch (err) {
            showErrorToast(
                err instanceof Error
                    ? err.message
                    : t("forwardMessageDialog.failedToForwardMessage"),
            );
            isSending = false;
        }
    }
</script>

{#if interfaceState.isMobile}
    <Portal>
        <BottomSheet onClose={closeModal}>
            <!-- The list scrolls on its own, so Forward stays in view. -->
            <div
                class="flex flex-col h-[calc(min(70vh,100dvh_-_var(--keyboard-inset,0px)_-_2rem)_-_1.5rem)]"
            >
                <h2
                    id="forward-title"
                    class="px-4 pt-0.5 pb-1.5 text-base font-semibold text-zam-textPrimary"
                >
                    {t("forwardMessageDialog.forwardMessage")}
                </h2>
                <SearchField
                    bind:value={query}
                    placeholder={t("forwardMessageDialog.searchRooms")}
                    class="mx-4 mb-2.5 flex-shrink-0"
                />
                <div
                    class="flex-1 min-h-0 overflow-y-auto overscroll-contain border-t border-zam-divider py-1"
                >
                    {#each rooms as room (room.roomId)}
                        {@const selected = selectedRoomId === room.roomId}
                        <button
                            type="button"
                            onclick={() => (selectedRoomId = room.roomId)}
                            aria-pressed={selected}
                            class="w-full flex items-center gap-3 px-4 py-[5px] text-start text-sm {selected
                                ? 'bg-zam-messageHover'
                                : ''}"
                        >
                            <Avatar
                                src={getRoomAvatar(room)}
                                name={getRoomDisplayName(room)}
                                id={room.roomId}
                                size={32}
                            />
                            <span class="flex-1 min-w-0">
                                <span
                                    class="block truncate text-zam-textPrimary"
                                    >{getRoomDisplayName(room)}</span
                                >
                                <span
                                    class="block truncate text-xs text-zam-textMuted"
                                    >{placeOf(room)}</span
                                >
                            </span>
                            {#if selected}
                                <Check
                                    size={18}
                                    class="flex-shrink-0 text-zam-accent"
                                />
                            {/if}
                        </button>
                    {:else}
                        <p
                            class="px-3 py-8 text-center text-sm text-zam-textMuted"
                        >
                            {t("forwardMessageDialog.noJoinedRoomsFound")}
                        </p>
                    {/each}
                </div>
                <div
                    class="flex-shrink-0 border-t border-zam-divider px-4 pt-2.5 pb-2"
                >
                    <button
                        type="button"
                        onclick={submit}
                        disabled={!selectedRoomId || isSending}
                        class="button button-primary w-full"
                        >{isSending
                            ? t("forwardMessageDialog.forwarding")
                            : t("forwardMessageDialog.forward")}</button
                    >
                </div>
            </div>
        </BottomSheet>
    </Portal>
{:else}
    <Portal>
        <ModalDialog
            onClose={closeModal}
            labelledBy="forward-title"
            layerClass="z-[90] flex items-center justify-center p-3"
            panelClass="relative flex max-h-[min(620px,90dvh)] w-full max-w-md flex-col overflow-hidden rounded-lg border border-zam-divider bg-zam-backgroundSecondary shadow-2xl"
        >
            <div
                class="flex items-center justify-between border-b border-zam-divider px-4 py-3"
            >
                <h2
                    id="forward-title"
                    class="text-base font-semibold text-zam-textPrimary"
                >
                    {t("forwardMessageDialog.forwardMessage")}
                </h2>
                <button
                    type="button"
                    onclick={closeModal}
                    class="p-1.5 rounded text-zam-textMuted hover:bg-zam-messageHover hover:text-zam-textPrimary"
                    aria-label={t("common.close")}
                    title={t("common.close")}><X size={20} /></button
                >
            </div>

            <div class="p-3 pb-2">
                <SearchField
                    bind:value={query}
                    placeholder={t("forwardMessageDialog.searchRooms")}
                    autofocus
                />
            </div>

            <div class="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
                {#each rooms as room (room.roomId)}
                    <button
                        type="button"
                        onclick={() => (selectedRoomId = room.roomId)}
                        ondblclick={submit}
                        aria-pressed={selectedRoomId === room.roomId}
                        class="flex w-full items-center gap-3 rounded px-2 py-2 text-start transition-colors {selectedRoomId ===
                        room.roomId
                            ? 'bg-zam-accent/20'
                            : 'hover:bg-zam-messageHover'}"
                    >
                        <Avatar
                            src={getRoomAvatar(room)}
                            name={getRoomDisplayName(room)}
                            id={room.roomId}
                            size={36}
                        />
                        <span class="min-w-0">
                            <span
                                class="block truncate text-sm font-medium text-zam-textPrimary"
                                >{getRoomDisplayName(room)}</span
                            >
                            <span
                                class="block truncate text-xs text-zam-textMuted"
                                >{placeOf(room)}</span
                            >
                        </span>
                    </button>
                {:else}
                    <p class="px-3 py-8 text-center text-sm text-zam-textMuted">
                        {t("forwardMessageDialog.noJoinedRoomsFound")}
                    </p>
                {/each}
            </div>

            <div class="flex justify-end gap-2 border-t border-zam-divider p-3">
                <button
                    type="button"
                    onclick={closeModal}
                    class="button button-secondary">{t("common.cancel")}</button
                >
                <button
                    type="button"
                    onclick={submit}
                    disabled={!selectedRoomId || isSending}
                    class="button button-primary"
                    >{isSending
                        ? t("forwardMessageDialog.forwarding")
                        : t("forwardMessageDialog.forward")}</button
                >
            </div>
        </ModalDialog>
    </Portal>
{/if}

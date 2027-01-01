<script lang="ts">
    // Search and pick the chats a message goes to (forwarding, system shares).
    // Wide screens show direct messages and rooms side by side; phones show
    // one list with a filter.
    import type { Room } from "matrix-js-sdk";
    import { Check } from "lucide-svelte";
    import { t } from "$lib/i18n";
    import Avatar from "$lib/components/ui/Avatar.svelte";
    import OptionSelector from "$lib/components/ui/OptionSelector.svelte";
    import SearchField from "$lib/components/ui/SearchField.svelte";
    import {
        canSendMessages,
        getDirectRoomIds,
        getRoomAvatar,
        getRoomDisplayName,
        getRooms,
        getSpaceRoomIds,
        getSpaces,
        getTombstone,
    } from "$lib/matrix/client";
    import { interfaceState } from "$lib/stores/interface.svelte";
    import { chatTargetLists, type ChatTarget } from "$lib/utils/chatTargets";
    import { roomPlaceLabel } from "$lib/utils/roomPlace";
    import { parentSpaceMap, spacePathIds } from "$lib/utils/spaceTree";

    interface Props {
        /** Ids of the picked rooms, in the order they were picked. */
        selected: string[];
        /** Allow more than one; otherwise a pick replaces the last one. */
        multiple?: boolean;
        searchPlaceholder: string;
        emptyText: string;
        /** Enter in the empty search field, with something picked. */
        onSubmit?: () => void;
    }

    let {
        selected = $bindable(),
        multiple = false,
        searchPlaceholder,
        emptyText,
        onSubmit,
    }: Props = $props();

    type Filter = "all" | "direct" | "rooms";
    interface Target extends ChatTarget {
        room: Room;
        place: string;
    }

    let query = $state("");
    let filter = $state<Filter>("all");
    let rootEl = $state<HTMLElement | null>(null);

    // Built once per open, so that rows don't move under the pointer when a
    // message arrives.
    const targets: Target[] = (() => {
        const spaces = getSpaces();
        const spaceNames = new Map(
            spaces.map((space) => [space.roomId, getRoomDisplayName(space)]),
        );
        const parents = parentSpaceMap(
            spaces.map((space) => space.roomId),
            getSpaceRoomIds,
        );
        const directIds = getDirectRoomIds();
        return getRooms()
            .filter(
                (room) =>
                    !room.isSpaceRoom() &&
                    canSendMessages(room) &&
                    !getTombstone(room),
            )
            .map((room) => {
                const isDirect = directIds.has(room.roomId);
                const path = spacePathIds(room.roomId, (id) => parents.get(id));
                return {
                    id: room.roomId,
                    room,
                    name: getRoomDisplayName(room),
                    isDirect,
                    // The SDK answers a huge negative number for "none".
                    ts: Math.max(0, room.getLastActiveTimestamp()),
                    place: roomPlaceLabel({
                        isDirect,
                        memberCount: room.getJoinedMemberCount(),
                        spacePath: path.map((id) => spaceNames.get(id) ?? id),
                    }),
                };
            });
    })();

    const lists = $derived(chatTargetLists(targets, query));
    // What Enter picks while searching.
    const best = $derived(query.trim() ? lists.all[0] : undefined);

    const filters = [
        { value: "all", label: t("forwardMessageDialog.all") },
        { value: "direct", label: t("spaceSidebar.directMessages") },
        { value: "rooms", label: t("client.rooms") },
    ] as const;

    function toggle(id: string) {
        if (!multiple) selected = [id];
        else if (selected.includes(id))
            selected = selected.filter((other) => other !== id);
        else selected = [...selected, id];
    }

    /** Arrow keys walk the rows: up and down a column, sideways across. */
    function moveFocus(event: KeyboardEvent): boolean {
        const columns = [
            ...(rootEl?.querySelectorAll("[data-chat-column]") ?? []),
        ].map((column) => [
            ...column.querySelectorAll<HTMLElement>("[data-chat-row]"),
        ]);
        const col = columns.findIndex((rows) =>
            rows.includes(event.target as HTMLElement),
        );
        let next: HTMLElement | undefined;
        if (col === -1) {
            if (event.key !== "ArrowDown") return false;
            next = columns.find((rows) => rows.length)?.[0];
        } else {
            const row = columns[col].indexOf(event.target as HTMLElement);
            if (event.key === "ArrowDown") next = columns[col][row + 1];
            else if (event.key === "ArrowUp")
                next =
                    columns[col][row - 1] ??
                    rootEl?.querySelector<HTMLElement>("input") ??
                    undefined;
            else {
                const other = columns[col === 0 ? 1 : 0];
                next = other?.[Math.min(row, other.length - 1)];
            }
        }
        next?.focus();
        return true;
    }

    function onkeydown(event: KeyboardEvent) {
        if (event.isComposing) return;
        const inSearch = event.target instanceof HTMLInputElement;
        if (event.key === "Enter" && inSearch) {
            event.preventDefault();
            if (best) {
                toggle(best.id);
                if (multiple) query = "";
            } else if (selected.length) onSubmit?.();
        } else if (
            event.key === "ArrowDown" ||
            event.key === "ArrowUp" ||
            (!inSearch &&
                (event.key === "ArrowLeft" || event.key === "ArrowRight"))
        ) {
            if (moveFocus(event)) event.preventDefault();
        }
    }
</script>

{#snippet row(target: Target)}
    {@const picked = selected.includes(target.id)}
    <button
        type="button"
        data-chat-row
        onclick={() => toggle(target.id)}
        aria-pressed={picked}
        class="flex w-full items-center gap-3 text-start hover:bg-hover {interfaceState.isMobile
            ? 'px-4 py-2'
            : 'rounded px-2 py-1.5'} {picked || target === best
            ? 'bg-zam-messageHover'
            : ''}"
    >
        <Avatar
            src={getRoomAvatar(target.room)}
            name={target.name}
            id={target.id}
            size={interfaceState.isMobile ? 40 : 36}
        />
        <span class="min-w-0 flex-1">
            <span
                class="block truncate text-sm font-medium text-zam-textPrimary {target.isDirect
                    ? 'streamer-hide'
                    : ''}">{target.name}</span
            >
            {#if !target.isDirect || interfaceState.isMobile}
                <span class="block truncate text-xs text-zam-textMuted"
                    >{target.place}</span
                >
            {/if}
        </span>
        <span
            class="grid h-5 w-5 flex-shrink-0 place-items-center rounded-full border {picked
                ? 'border-zam-accent bg-zam-accent text-white'
                : 'border-zam-divider'}"
        >
            {#if picked}<Check size={14} strokeWidth={3} />{/if}
        </span>
    </button>
{/snippet}

{#snippet empty()}
    <p class="px-3 py-8 text-center text-sm text-zam-textMuted">
        {query.trim() ? t("quickSwitcher.noResults") : emptyText}
    </p>
{/snippet}

{#snippet column(title: string, list: Target[])}
    <section class="flex min-h-0 min-w-0 flex-col" aria-label={title}>
        <h3 class="section-heading flex-shrink-0 px-4 pb-1.5 pt-1">{title}</h3>
        <div
            data-chat-column
            class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-2"
        >
            {#each list as target (target.id)}
                {@render row(target)}
            {:else}
                {@render empty()}
            {/each}
        </div>
    </section>
{/snippet}

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div bind:this={rootEl} {onkeydown} class="flex min-h-0 flex-1 flex-col">
    {#if interfaceState.isMobile}
        <SearchField
            bind:value={query}
            placeholder={searchPlaceholder}
            class="mx-4 mb-2 flex-shrink-0"
        />
        <div class="flex-shrink-0 px-4 pb-2">
            <OptionSelector
                value={filter}
                options={filters}
                onChange={(value) => (filter = value)}
                ariaLabel={t("forwardMessageDialog.searchRooms")}
            />
        </div>
        <div
            data-chat-column
            class="min-h-0 flex-1 overflow-y-auto overscroll-contain border-t border-zam-divider py-1"
        >
            {#each lists[filter] as target (target.id)}
                {@render row(target)}
            {:else}
                {@render empty()}
            {/each}
        </div>
    {:else}
        <div class="flex-shrink-0 px-4 py-3">
            <SearchField
                bind:value={query}
                placeholder={searchPlaceholder}
                autofocus
            />
        </div>
        <div
            class="grid min-h-0 flex-1 grid-cols-2 grid-rows-[minmax(0,1fr)] divide-x divide-zam-divider rtl:divide-x-reverse"
        >
            {@render column(t("spaceSidebar.directMessages"), lists.direct)}
            {@render column(t("client.rooms"), lists.rooms)}
        </div>
    {/if}
</div>

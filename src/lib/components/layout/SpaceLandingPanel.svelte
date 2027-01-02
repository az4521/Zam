<script lang="ts">
    import { renderPlainTextWithTwemoji } from "$lib/utils/twemojiText";
    import MenuAttentionDot from "$lib/components/layout/MenuAttentionDot.svelte";
    import { t } from "$lib/i18n";
    import { Hash, Menu, Settings } from "lucide-svelte";
    import Avatar from "$lib/components/ui/Avatar.svelte";
    import RoomlessTools from "$lib/components/layout/RoomlessTools.svelte";
    import { jumpIntent } from "$lib/utils/jumpIntent";
    import {
        loadRoomSettings,
        warmView,
    } from "$lib/components/layout/viewLoaders";
    import {
        roomsState,
        setActiveRoom,
        setActiveSpace,
    } from "$lib/stores/rooms.svelte";
    import { matrixErrorMessage } from "$lib/utils/knock";
    import {
        canOpenSpaceSettings,
        getRoom,
        getRoomAvatar,
        getRoomsInSpace,
        getRoomTopic,
        isJoinedNow,
        joinRoom,
        type SpaceChildInfo,
    } from "$lib/matrix/client";
    import { showErrorToast } from "$lib/stores/toasts.svelte";
    import type { Room } from "matrix-js-sdk";

    let {
        isMobile,
        onMenuOpen,
        onOpenSettings,
    }: {
        isMobile: boolean;
        onMenuOpen: () => void;
        /** Open the settings of a room or space. */
        onOpenSettings: (room: Room) => void;
    } = $props();

    let joiningIds = $state(new Set<string>());

    // Live avatar for a joined room; reads the tick so it refreshes on change.
    function roomAvatarOf(room: Room): string | null {
        void roomsState.roomsTick;
        return getRoomAvatar(room);
    }

    // A drilled or left space has no entry in `spaces` (that list is joined
    // spaces only), so the drill name — and finally a neutral phrase — carry
    // the copy rather than leaving it blank.
    const spaceName = $derived(
        roomsState.spaces.find((s) => s.roomId === roomsState.activeSpaceId)
            ?.name ||
            roomsState.spaceDrillName ||
            t("spaceLandingPanel.thisSpace"),
    );

    const spaceRoom = $derived(
        roomsState.spaces.find((s) => s.roomId === roomsState.activeSpaceId) ??
            null,
    );
    const spaceTopic = $derived.by(() => {
        void roomsState.roomsTick;
        return spaceRoom ? getRoomTopic(spaceRoom) : null;
    });
    const joinedRooms = $derived.by(() => {
        void roomsState.roomsTick;
        return roomsState.activeSpaceId
            ? getRoomsInSpace(roomsState.activeSpaceId).filter(
                  (r) => !r.isSpaceRoom(),
              )
            : [];
    });

    // Live membership, not the fetch-time `isJoined` (see isJoinedNow).
    const joinable = $derived.by(() => {
        void roomsState.roomsTick;
        return roomsState.spaceHierarchy.filter(
            (r) => !r.isSpace && !isJoinedNow(r),
        );
    });
    const childSpaces = $derived(
        roomsState.spaceHierarchy.filter((r) => r.isSpace),
    );
    /** This space or a joined subspace, when I may change its settings. A
     *  drilled subspace is not in `spaces`, so look the room up directly. */
    function manageableSpace(spaceId: string | null): Room | null {
        void roomsState.roomsTick;
        const space = spaceId ? getRoom(spaceId) : null;
        return space?.getMyMembership() === "join" &&
            canOpenSpaceSettings(space)
            ? space
            : null;
    }
    const settingsSpace = $derived(manageableSpace(roomsState.activeSpaceId));

    // Only claim emptiness once the hierarchy has actually answered.
    const stillLoading = $derived(
        roomsState.hierarchyLoading && roomsState.spaceHierarchy.length === 0,
    );

    /** Open a child space, keeping this one as the way back to its rooms. */
    function openSubspace(child: SpaceChildInfo) {
        const parentId = roomsState.activeSpaceId;
        setActiveSpace(
            child.roomId,
            parentId
                ? {
                      parentId: roomsState.spaceDrillParentId ?? parentId,
                      name: child.name,
                      depth: roomsState.spaceDrillDepth + 1,
                  }
                : undefined,
            { overview: true },
        );
    }

    async function handleJoin(child: SpaceChildInfo) {
        const roomId = child.roomId;
        joiningIds = new Set(joiningIds).add(roomId);
        try {
            await joinRoom(roomId, child.via);
            roomsState.spaceHierarchy = roomsState.spaceHierarchy.map((r) =>
                r.roomId === roomId ? { ...r, isJoined: true } : r,
            );
            // A joined subspace stays listed here, now with an Open button.
            if (!child.isSpace) setActiveRoom(roomId);
        } catch (err) {
            console.error("Failed to join room:", err);
            if (child.isSpace) {
                showErrorToast(matrixErrorMessage(err, t("joins.failed")));
                return;
            }
            // The sidebar's Browse Channels list owns the knock/request flow —
            // point at it rather than growing a second copy here.
            showErrorToast(
                t("spaceLandingPanel.couldnTJoinTryItFrom", {
                    value: child.name || t("spaceLandingPanel.thatRoom"),
                }),
            );
        } finally {
            const next = new Set(joiningIds);
            next.delete(roomId);
            joiningIds = next;
        }
    }
</script>

{#snippet spaceSettings()}
    {#if settingsSpace}
        {@const space = settingsSpace}
        <button
            use:jumpIntent={() => warmView(loadRoomSettings)}
            onclick={() => onOpenSettings(space)}
            class="icon-button p-2 shrink-0"
            title={t("roomList.spaceSettings")}
            aria-label={t("roomList.spaceSettings")}
        >
            <Settings size={18} />
        </button>
    {/if}
{/snippet}

<div class="flex-1 flex flex-col min-w-0 overflow-hidden">
    {#if isMobile}
        <div
            class="h-12 flex items-center gap-2 px-3 border-b border-zam-backgroundTertiary shrink-0"
        >
            <button
                onclick={onMenuOpen}
                class="icon-button relative p-1.5"
                aria-label={t("common.openRoomList")}
            >
                <Menu size={20} />
                <MenuAttentionDot />
            </button>
            <span class="font-semibold text-zam-textPrimary truncate min-w-0"
                >{@html renderPlainTextWithTwemoji(spaceName)}</span
            >
            <RoomlessTools search="label" />
            {@render spaceSettings()}
        </div>
    {/if}

    <div class="flex-1 overflow-y-auto p-8">
        {#if !isMobile}
            <div class="max-w-2xl mx-auto mb-4 flex">
                <RoomlessTools search="label" />
                {@render spaceSettings()}
            </div>
        {/if}
        {#if roomsState.showSpaceHome}
            <div class="max-w-2xl mx-auto mb-8">
                <h1 class="text-3xl font-bold text-zam-textPrimary">
                    {@html renderPlainTextWithTwemoji(spaceName)}
                </h1>
                {#if spaceTopic}
                    <p
                        class="mt-2 text-zam-textMuted whitespace-pre-wrap break-words"
                    >
                        {spaceTopic}
                    </p>
                {/if}
                {#if joinedRooms.length > 0}
                    <h2
                        class="mt-6 mb-2 text-sm font-semibold uppercase tracking-wide text-zam-textMuted"
                    >
                        {t("spaceLandingPanel.yourRooms")}
                    </h2>
                    <ul class="flex flex-col gap-2">
                        {#each joinedRooms as room (room.roomId)}
                            <li class="flex items-center gap-1">
                                <button
                                    onclick={() => setActiveRoom(room.roomId)}
                                    class="flex-1 min-w-0 flex items-center gap-3 p-3 rounded-lg bg-zam-backgroundSecondary hover:bg-hover text-left transition-colors"
                                >
                                    {#if roomAvatarOf(room)}
                                        <div
                                            class="shrink-0"
                                            aria-hidden="true"
                                        >
                                            <Avatar
                                                src={roomAvatarOf(room)}
                                                name={room.name || room.roomId}
                                                id={room.roomId}
                                                size={24}
                                            />
                                        </div>
                                    {:else}
                                        <Hash
                                            size={20}
                                            class="text-zam-textMuted shrink-0"
                                        />
                                    {/if}
                                    <span
                                        class="font-semibold text-zam-textPrimary truncate"
                                        >{@html renderPlainTextWithTwemoji(
                                            room.name || room.roomId,
                                        )}</span
                                    >
                                </button>
                                <button
                                    use:jumpIntent={() =>
                                        warmView(loadRoomSettings)}
                                    onclick={() => onOpenSettings(room)}
                                    class="icon-button p-2 shrink-0"
                                    title={t("roomList.roomSettings")}
                                    aria-label={t("roomList.roomSettings")}
                                >
                                    <Settings size={18} />
                                </button>
                            </li>
                        {/each}
                    </ul>
                {/if}
            </div>
        {/if}
        {#if stillLoading}
            <div
                class="h-full flex items-center justify-center gap-3 text-zam-textMuted"
            >
                <div
                    class="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin"
                ></div>
                <span>{t("spaceLandingPanel.loadingRooms")}</span>
            </div>
        {:else if joinable.length > 0}
            <div class="max-w-2xl mx-auto">
                <h2 class="text-2xl font-bold text-zam-textPrimary mb-1">
                    {t("spaceLandingPanel.browseRooms")}
                </h2>
                <p class="text-zam-textMuted mb-6">
                    {t("spaceLandingPanel.youHavenTJoinedARoom", { spaceName })}
                </p>
                <ul class="flex flex-col gap-2">
                    {#each joinable as child (child.roomId)}
                        <li
                            class="flex items-center gap-3 p-3 rounded-lg bg-zam-backgroundSecondary"
                        >
                            {#if child.avatarUrl}
                                <div class="shrink-0" aria-hidden="true">
                                    <Avatar
                                        src={child.avatarUrl}
                                        name={child.name || child.roomId}
                                        id={child.roomId}
                                        size={24}
                                    />
                                </div>
                            {:else}
                                <Hash
                                    size={20}
                                    class="text-zam-textMuted shrink-0"
                                />
                            {/if}
                            <div class="min-w-0 flex-1">
                                <p
                                    class="font-semibold text-zam-textPrimary truncate"
                                >
                                    {@html renderPlainTextWithTwemoji(
                                        child.name || child.roomId,
                                    )}
                                </p>
                                {#if child.topic}
                                    <p
                                        class="text-sm text-zam-textMuted truncate"
                                    >
                                        {child.topic}
                                    </p>
                                {/if}
                            </div>
                            <span
                                class="text-xs text-zam-textMuted shrink-0 hidden sm:inline"
                                >{t("common.memberCount", {
                                    count: child.numMembers,
                                })}</span
                            >
                            <button
                                onclick={() => handleJoin(child)}
                                disabled={joiningIds.has(child.roomId)}
                                class="button button-primary shrink-0"
                            >
                                {joiningIds.has(child.roomId)
                                    ? t("common.joining")
                                    : t("common.join")}
                            </button>
                        </li>
                    {/each}
                </ul>
            </div>
        {:else if joinedRooms.length > 0 || childSpaces.length > 0}
            <!-- Already listed above, or in the subspaces below. -->
        {:else}
            <div
                class="h-full flex flex-col items-center justify-center text-center"
            >
                <p class="text-zam-textMuted max-w-sm">
                    {t("spaceLandingPanel.thereAreNoRoomsInYet", { spaceName })}
                </p>
            </div>
        {/if}
        {#if childSpaces.length > 0}
            <div class="max-w-2xl mx-auto mt-8 first:mt-0">
                <h2
                    class="mb-2 text-sm font-semibold uppercase tracking-wide text-zam-textMuted"
                >
                    {t("spaceLandingPanel.subspaces")}
                </h2>
                <ul class="flex flex-col gap-2">
                    {#each childSpaces as child (child.roomId)}
                        {@const joined =
                            (void roomsState.roomsTick, isJoinedNow(child))}
                        {@const manageable = manageableSpace(child.roomId)}
                        <li
                            class="flex items-center gap-3 p-3 rounded-lg bg-zam-backgroundSecondary"
                        >
                            <div class="shrink-0" aria-hidden="true">
                                <Avatar
                                    src={child.avatarUrl}
                                    name={child.name || child.roomId}
                                    id={child.roomId}
                                    size={32}
                                    rounded="lg"
                                />
                            </div>
                            <div class="min-w-0 flex-1">
                                <p
                                    class="font-semibold text-zam-textPrimary truncate"
                                >
                                    {@html renderPlainTextWithTwemoji(
                                        child.name || child.roomId,
                                    )}
                                </p>
                                {#if child.topic}
                                    <p
                                        class="text-sm text-zam-textMuted truncate"
                                    >
                                        {child.topic}
                                    </p>
                                {/if}
                            </div>
                            <span
                                class="text-xs text-zam-textMuted shrink-0 hidden sm:inline"
                                >{t("common.memberCount", {
                                    count: child.numMembers,
                                })}</span
                            >
                            {#if manageable}
                                <button
                                    use:jumpIntent={() =>
                                        warmView(loadRoomSettings)}
                                    onclick={() => onOpenSettings(manageable)}
                                    class="icon-button p-2 shrink-0"
                                    title={t("roomList.spaceSettings")}
                                    aria-label={t("roomList.spaceSettings")}
                                >
                                    <Settings size={18} />
                                </button>
                            {/if}
                            {#if joined}
                                <button
                                    onclick={() => openSubspace(child)}
                                    class="button button-secondary shrink-0"
                                >
                                    {t("roomDirectory.open")}
                                </button>
                            {:else}
                                <button
                                    onclick={() => handleJoin(child)}
                                    disabled={joiningIds.has(child.roomId)}
                                    class="button button-primary shrink-0"
                                >
                                    {joiningIds.has(child.roomId)
                                        ? t("common.joining")
                                        : t("common.join")}
                                </button>
                            {/if}
                        </li>
                    {/each}
                </ul>
            </div>
        {/if}
    </div>
</div>

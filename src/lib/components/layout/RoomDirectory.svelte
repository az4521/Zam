<script lang="ts">
    import { renderPlainTextWithTwemoji } from "$lib/utils/twemojiText";
    import { t } from "$lib/i18n";
    import { otherServersOffered } from "$lib/config";
    import Avatar from "$lib/components/ui/Avatar.svelte";
    import FullPage from "$lib/components/ui/FullPage.svelte";
    import ModalDialog from "$lib/components/ui/ModalDialog.svelte";
    import {
        getPublicRooms,
        joinRoom,
        knockRoom,
        getRoom,
        mxcToHttp,
    } from "$lib/matrix/client";
    import {
        mergeRoomPages,
        normalizeServerInput,
        type DirectoryRoom,
    } from "$lib/utils/roomDirectory";
    import { roomsState } from "$lib/stores/rooms.svelte";
    import { landInJoinedRoom } from "$lib/stores/joins.svelte";
    import { closeModal, interfaceState } from "$lib/stores/interface.svelte";
    import SearchField from "$lib/components/ui/SearchField.svelte";

    let searchInput = $state("");
    let serverInput = $state("");
    let rooms = $state<DirectoryRoom[]>([]);
    let nextBatch = $state<string | null>(null);
    let totalEstimate = $state<number | null>(null);
    let loading = $state(false);
    let loadingMore = $state(false);
    let error = $state("");
    let joiningId = $state<string | null>(null);
    let joinError = $state<{ roomId: string; message: string } | null>(null);
    let searched = $state(false);
    let editingServer = $state(false);

    function errorMessage(e: unknown): string {
        const err = e as { data?: { error?: string }; message?: string };
        return (
            err?.data?.error ??
            err?.message ??
            t("roomDirectory.somethingWentWrong")
        );
    }

    async function search() {
        loading = true;
        error = "";
        joinError = null;
        try {
            const page = await getPublicRooms({
                server: normalizeServerInput(serverInput),
                search: searchInput.trim() || undefined,
            });
            rooms = page.rooms;
            nextBatch = page.nextBatch;
            totalEstimate = page.totalEstimate;
            searched = true;
        } catch (e) {
            rooms = [];
            nextBatch = null;
            totalEstimate = null;
            error = errorMessage(e);
        } finally {
            loading = false;
        }
    }

    async function loadMore() {
        if (!nextBatch || loadingMore) return;
        loadingMore = true;
        error = "";
        try {
            const page = await getPublicRooms({
                server: normalizeServerInput(serverInput),
                search: searchInput.trim() || undefined,
                since: nextBatch,
            });
            rooms = mergeRoomPages(rooms, page.rooms);
            nextBatch = page.nextBatch;
        } catch (e) {
            error = errorMessage(e);
        } finally {
            loadingMore = false;
        }
    }

    function isJoined(roomId: string): boolean {
        void roomsState.roomsTick;
        return getRoom(roomId)?.getMyMembership() === "join";
    }

    function isKnocked(roomId: string): boolean {
        void roomsState.roomsTick;
        return getRoom(roomId)?.getMyMembership() === "knock";
    }

    function openJoined(entry: DirectoryRoom) {
        closeModal();
        landInJoinedRoom(entry.roomId, entry.isSpace);
    }

    async function join(entry: DirectoryRoom) {
        joiningId = entry.roomId;
        joinError = null;
        try {
            const via = normalizeServerInput(serverInput);
            await joinRoom(entry.roomId, via ? [via] : undefined);
            openJoined(entry);
        } catch (e) {
            joinError = { roomId: entry.roomId, message: errorMessage(e) };
        } finally {
            joiningId = null;
        }
    }

    async function knock(entry: DirectoryRoom) {
        joiningId = entry.roomId;
        joinError = null;
        try {
            const via = normalizeServerInput(serverInput);
            await knockRoom(entry.roomId, undefined, via ? [via] : undefined);
        } catch (e) {
            joinError = { roomId: entry.roomId, message: errorMessage(e) };
        } finally {
            joiningId = null;
        }
    }

    // Initial page on open
    search();
</script>

{#snippet publicRoomsLabel()}
    {t("roomDirectory.publicRooms", {
        value: serverInput.trim()
            ? `on ${normalizeServerInput(serverInput)}`
            : t("roomDirectory.onYourHomeserver"),
    })}
    {#if totalEstimate !== null}
        {t("roomDirectory.rooms", { totalEstimate })}
    {/if}
{/snippet}

<!-- Join, its spinner and Joined take turns in one box, which is as wide as the
     longest of them, so nothing moves after a tap. -->
{#snippet joinBox(entry: DirectoryRoom)}
    {@const joined = isJoined(entry.roomId)}
    {@const joining = joiningId === entry.roomId}
    <span class="grid min-w-[68px] h-8 flex-shrink-0 text-sm font-medium">
        <span
            aria-hidden="true"
            class="invisible [grid-area:1/1] flex flex-col px-3 overflow-hidden"
        >
            <span>{t("common.join")}</span>
            <span>{t("roomDirectory.joined")}</span>
        </span>
        {#if joined}
            <span
                class="[grid-area:1/1] grid place-items-center text-zam-textMuted"
                >{t("roomDirectory.joined")}</span
            >
        {:else}
            <button
                onclick={() => join(entry)}
                disabled={joiningId !== null}
                aria-busy={joining}
                class="[grid-area:1/1] relative grid place-items-center rounded bg-zam-accent hover:bg-zam-accentHover text-white transition-colors after:absolute after:-inset-y-1.5 after:inset-x-0 {joiningId !==
                    null && !joining
                    ? 'opacity-50'
                    : ''}"
            >
                {#if joining}
                    <span
                        role="status"
                        aria-label={t("common.join")}
                        class="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"
                    ></span>
                {:else}
                    {t("common.join")}
                {/if}
            </button>
        {/if}
    </span>
{/snippet}

{#snippet results()}
    {#if error}
        <p class="text-sm text-zam-danger">{error}</p>
    {/if}

    <div class="flex-1 overflow-y-auto flex flex-col gap-1 min-h-32">
        {#if loading}
            <div class="flex items-center justify-center py-10">
                <div
                    class="w-6 h-6 border-2 border-zam-accent border-t-transparent rounded-full animate-spin"
                ></div>
            </div>
        {:else if rooms.length === 0 && searched && !error}
            <p class="text-sm text-zam-textMuted text-center py-10">
                {t("roomDirectory.noRoomsFound")}
            </p>
        {:else}
            {#each rooms as entry (entry.roomId)}
                {@const opensOnTap =
                    interfaceState.isMobile && isJoined(entry.roomId)}
                <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
                <div
                    role={opensOnTap ? "button" : undefined}
                    tabindex={opensOnTap ? 0 : undefined}
                    onclick={opensOnTap ? () => openJoined(entry) : undefined}
                    onkeydown={opensOnTap
                        ? (e) => {
                              if (e.key === "Enter") openJoined(entry);
                          }
                        : undefined}
                    class="flex items-center rounded hover:bg-hover transition-colors {interfaceState.isMobile
                        ? 'gap-2.5 py-[7px]'
                        : 'gap-3 px-3 py-2'}"
                >
                    <Avatar
                        src={mxcToHttp(entry.avatarMxc, 64)}
                        name={entry.name}
                        id={entry.roomId}
                        size={40}
                        rounded="lg"
                    />
                    <div class="flex-1 min-w-0">
                        <div class="flex items-center gap-2">
                            <span
                                class="text-sm font-semibold text-zam-textPrimary truncate"
                                >{@html renderPlainTextWithTwemoji(
                                    entry.name,
                                )}</span
                            >
                            {#if entry.isSpace}
                                <span
                                    class="text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded bg-zam-backgroundSecondary text-zam-textMuted flex-shrink-0"
                                    >{t("roomDirectory.space")}</span
                                >
                            {/if}
                        </div>
                        <p class="text-xs text-zam-textMuted truncate">
                            {#if entry.alias}{entry.alias}{" · "}{/if}{t(
                                "common.memberCount",
                                {
                                    count: entry.memberCount,
                                },
                            )}
                            {#if entry.topic}
                                · {entry.topic}{/if}
                        </p>
                        {#if joinError?.roomId === entry.roomId}
                            <p class="text-xs text-zam-danger truncate">
                                {joinError.message}
                            </p>
                        {/if}
                    </div>
                    {#if interfaceState.isMobile && entry.joinRule !== "knock"}
                        {@render joinBox(entry)}
                    {:else if isJoined(entry.roomId)}
                        <button
                            onclick={() => openJoined(entry)}
                            class="px-3 py-1.5 rounded text-sm font-medium bg-zam-backgroundSecondary hover:bg-hover text-zam-textPrimary transition-colors flex-shrink-0"
                            >{t("roomDirectory.open")}</button
                        >
                    {:else if entry.joinRule === "knock" && isKnocked(entry.roomId)}
                        <button
                            disabled
                            class="px-3 py-1.5 rounded text-sm font-medium bg-zam-backgroundSecondary text-zam-textMuted opacity-60 flex-shrink-0"
                            >{t("roomDirectory.requested")}</button
                        >
                    {:else if entry.joinRule === "knock"}
                        <button
                            onclick={() => knock(entry)}
                            disabled={joiningId !== null}
                            title={t("roomDirectory.knockOnly")}
                            class="px-3 py-1.5 rounded text-sm font-semibold bg-zam-accent hover:bg-zam-accentHover text-white transition-colors disabled:opacity-50 flex-shrink-0"
                            >{t("roomDirectory.requestToJoin")}</button
                        >
                    {:else}
                        <button
                            onclick={() => join(entry)}
                            disabled={joiningId !== null}
                            class="px-3 py-1.5 rounded text-sm font-semibold bg-zam-accent hover:bg-zam-accentHover text-white transition-colors disabled:opacity-50 flex items-center gap-2 flex-shrink-0"
                        >
                            {#if joiningId === entry.roomId}
                                <div
                                    class="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"
                                ></div>
                            {/if}
                            {t("common.join")}
                        </button>
                    {/if}
                </div>
            {/each}
            {#if nextBatch}
                <button
                    onclick={loadMore}
                    disabled={loadingMore}
                    class="mt-1 py-2 rounded text-sm font-medium text-zam-textSecondary hover:text-zam-textPrimary hover:bg-hover transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                    {#if loadingMore}
                        <div
                            class="w-4 h-4 border-2 border-zam-accent border-t-transparent rounded-full animate-spin"
                        ></div>
                    {/if}
                    {t("common.loadMore")}
                </button>
            {/if}
        {/if}
    </div>
{/snippet}

{#if interfaceState.isMobile}
    <FullPage title={t("roomDirectory.exploreRooms")} onClose={closeModal}>
        <form
            onsubmit={(e) => {
                e.preventDefault();
                search();
            }}
        >
            <SearchField
                bind:value={searchInput}
                placeholder={t("roomDirectory.searchRooms")}
            />
            <div
                class="flex items-baseline gap-3 pt-2 pb-1 text-xs text-zam-textMuted"
            >
                <span class="flex-1 min-w-0 truncate"
                    >{@render publicRoomsLabel()}</span
                >
                {#if otherServersOffered()}
                    <button
                        type="button"
                        onclick={() => (editingServer = !editingServer)}
                        aria-expanded={editingServer}
                        class="relative flex-shrink-0 text-zam-accent after:absolute after:-inset-3"
                        >{t("roomDirectory.changeServer")}</button
                    >
                {/if}
            </div>
            {#if editingServer}
                <!-- svelte-ignore a11y_autofocus -->
                <input
                    autofocus
                    type="text"
                    inputmode="url"
                    autocapitalize="off"
                    enterkeyhint="search"
                    bind:value={serverInput}
                    placeholder={t("roomDirectory.serverOptional")}
                    class="w-full h-9 px-2.5 mb-1 rounded bg-zam-backgroundTertiary border border-zam-divider focus:border-zam-accent text-base text-zam-textPrimary placeholder-zam-textMuted"
                />
            {/if}
        </form>
        {@render results()}
    </FullPage>
{:else}
    <ModalDialog
        onClose={closeModal}
        labelledBy="room-directory-title"
        panelClass="relative bg-zam-background rounded-lg shadow-xl w-full max-w-2xl mx-4 p-6 flex flex-col gap-4 max-h-[85vh]"
    >
        <div class="flex items-start justify-between">
            <div>
                <h2
                    id="room-directory-title"
                    class="text-lg font-bold text-zam-textPrimary"
                >
                    {t("roomDirectory.exploreRooms")}
                </h2>
                <p class="text-sm text-zam-textMuted">
                    {@render publicRoomsLabel()}
                </p>
            </div>
            <!-- svelte-ignore a11y_consider_explicit_label -->
            <button
                onclick={closeModal}
                class="icon-button p-1"
                title={t("common.close")}
            >
                <svg
                    class="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                >
                    <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M6 18L18 6M6 6l12 12"
                    />
                </svg>
            </button>
        </div>

        <!-- Enter anywhere in the search row runs the search. The row is a plain
         layout wrapper, not a control, so it gets no role of its own; the
         ignore used to ride on the hand-rolled panel div that wrapped it. -->
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div
            class="flex gap-2"
            onkeydown={(e) => {
                if (e.key === "Enter") search();
            }}
        >
            <input
                enterkeyhint="search"
                data-autofocus
                bind:value={searchInput}
                placeholder={t("roomDirectory.searchRooms")}
                class="flex-1 min-w-0 px-3 py-2 bg-zam-backgroundSecondary text-zam-textPrimary placeholder-zam-textMuted rounded border border-zam-divider focus:border-zam-accent focus:outline-none text-sm"
            />
            {#if otherServersOffered()}
                <input
                    enterkeyhint="search"
                    bind:value={serverInput}
                    placeholder={t("roomDirectory.serverOptional")}
                    class="w-44 min-w-0 px-3 py-2 bg-zam-backgroundSecondary text-zam-textPrimary placeholder-zam-textMuted rounded border border-zam-divider focus:border-zam-accent focus:outline-none text-sm"
                />
            {/if}
            <button
                onclick={search}
                disabled={loading}
                class="px-4 py-2 rounded text-sm font-semibold bg-zam-accent hover:bg-zam-accentHover text-white transition-colors disabled:opacity-50"
                >{t("roomDirectory.search")}</button
            >
        </div>

        {@render results()}
    </ModalDialog>
{/if}

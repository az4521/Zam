<script lang="ts">
    import { t } from "$lib/i18n";
    import Avatar from "$lib/components/ui/Avatar.svelte";
    import {
        canEditMentionGroups,
        deleteMentionGroup,
        getOwnMentionGroups,
        getParentSpaceIds,
        getRoom,
        getRoomDisplayName,
        getRoomMembers,
        memberDisplayName,
        mxcToHttp,
        setMentionGroup,
    } from "$lib/matrix/client";
    import {
        normalizeHandle,
        validateHandle,
        type MentionGroup,
    } from "$lib/utils/mentionGroups";
    import { roomsState } from "$lib/stores/rooms.svelte";
    import { showErrorToast } from "$lib/stores/toasts.svelte";
    import { Pencil, Plus, Trash2, X } from "lucide-svelte";
    import type { RoomMember } from "matrix-js-sdk";

    // `isSpace` is accepted so the settings tab can pass the room kind through
    // like the other panels; the groups behave the same in rooms and spaces.
    let { roomId }: { roomId: string; isSpace?: boolean } = $props();

    /** Shown in the editor. `handle` is what gets saved; `originalHandle` is
     *  the stored handle being edited (null for a new group). */
    interface Draft {
        originalHandle: string | null;
        name: string;
        handle: string;
        users: string[];
    }

    interface InheritedRow {
        group: MentionGroup;
        spaceId: string;
        spaceName: string;
        overridden: boolean;
    }

    const MAX_SEARCH_RESULTS = 8;
    const MXID_PATTERN = /^@[^:\s]+:\S+$/;

    let draft = $state<Draft | null>(null);
    let saving = $state(false);
    let memberQuery = $state("");
    // Two-click delete: first click arms the row, second click deletes.
    let armedDelete = $state<string | null>(null);
    let deletingHandle = $state<string | null>(null);

    // Tick reads keep every derived value in step with SDK changes.
    const room = $derived((void roomsState.roomsTick, getRoom(roomId)));
    const canEdit = $derived(
        (void roomsState.roomsTick, canEditMentionGroups(roomId)),
    );

    const ownGroups = $derived.by(() => {
        void roomsState.roomsTick;
        return getOwnMentionGroups(roomId)
            .slice()
            .sort((a, b) => a.handle.localeCompare(b.handle));
    });

    const inheritedRows = $derived.by((): InheritedRow[] => {
        void roomsState.roomsTick;
        const ownHandles = new Set(ownGroups.map((g) => g.handle));
        // getParentSpaceIds lists nearer spaces first, so the first occurrence
        // of a handle is the one that applies.
        const seen = new Set<string>();
        const rows: InheritedRow[] = [];
        for (const spaceId of getParentSpaceIds(roomId)) {
            const spaceRoom = getRoom(spaceId);
            const spaceName = spaceRoom
                ? getRoomDisplayName(spaceRoom)
                : spaceId;
            for (const group of getOwnMentionGroups(spaceId)) {
                if (seen.has(group.handle)) continue;
                seen.add(group.handle);
                rows.push({
                    group,
                    spaceId,
                    spaceName,
                    overridden: ownHandles.has(group.handle),
                });
            }
        }
        return rows;
    });

    const joinedMembers = $derived.by((): RoomMember[] => {
        void roomsState.roomsTick;
        const r = getRoom(roomId);
        return r ? getRoomMembers(r) : [];
    });

    const memberSearchResults = $derived.by(() => {
        const q = memberQuery.trim().toLowerCase();
        if (!draft || q === "") return [];
        const present = new Set(draft.users);
        const matches: { userId: string; name: string; member?: RoomMember }[] =
            [];
        for (const m of joinedMembers) {
            if (present.has(m.userId)) continue;
            const name = memberDisplayName(m);
            if (
                name.toLowerCase().includes(q) ||
                m.userId.toLowerCase().includes(q)
            ) {
                matches.push({ userId: m.userId, name, member: m });
            }
            if (matches.length >= MAX_SEARCH_RESULTS) break;
        }
        return matches;
    });

    /** A full MXID typed into the search can be added even when the user is
     *  not a joined member, e.g. someone from another server. */
    const directMxid = $derived.by(() => {
        const q = memberQuery.trim();
        if (!draft || !MXID_PATTERN.test(q)) return null;
        return draft.users.includes(q) ? null : q;
    });

    const handleCheck = $derived(draft ? validateHandle(draft.handle) : "ok");
    const duplicateHandle = $derived(
        draft !== null &&
            draft.handle !== "" &&
            draft.handle !== draft.originalHandle &&
            ownGroups.some((g) => g.handle === draft!.handle),
    );
    const validationMessage = $derived.by((): string | null => {
        if (!draft) return null;
        // An untouched, empty name is not an error yet; Save stays disabled.
        if (draft.name.trim() === "") return null;
        if (draft.handle === "" || handleCheck === "invalid")
            return t("mentionGroups.invalidName");
        if (handleCheck === "reserved") return t("mentionGroups.reservedName");
        if (duplicateHandle) return t("mentionGroups.duplicate");
        return null;
    });
    const canSave = $derived(
        draft !== null &&
            !saving &&
            draft.handle !== "" &&
            validationMessage === null,
    );

    function memberFor(userId: string): RoomMember | undefined {
        return room?.getMember(userId) ?? undefined;
    }

    function nameFor(userId: string): string {
        const m = memberFor(userId);
        return m ? memberDisplayName(m) : userId;
    }

    function avatarFor(userId: string): string | null {
        const m = memberFor(userId);
        return m ? mxcToHttp(m.getMxcAvatarUrl()) : null;
    }

    function openNew() {
        if (!canEdit) return;
        armedDelete = null;
        memberQuery = "";
        draft = { originalHandle: null, name: "", handle: "", users: [] };
    }

    function openEdit(group: MentionGroup) {
        if (!canEdit) return;
        armedDelete = null;
        memberQuery = "";
        // Keep every stored user, including ones from other servers.
        draft = {
            originalHandle: group.handle,
            name: group.name,
            handle: group.handle,
            users: [...group.users],
        };
    }

    function closeEditor() {
        if (saving) return;
        draft = null;
        memberQuery = "";
    }

    function onNameInput(value: string) {
        if (!draft) return;
        draft.name = value;
        draft.handle = normalizeHandle(value);
    }

    function removeUser(userId: string) {
        if (!draft) return;
        draft.users = draft.users.filter((u) => u !== userId);
    }

    function addUser(userId: string | null) {
        if (!draft || !userId || draft.users.includes(userId)) return;
        draft.users = [...draft.users, userId];
        memberQuery = "";
    }

    async function save() {
        if (!draft || !canSave) return;
        const current = draft;
        saving = true;
        try {
            await setMentionGroup(roomId, current.handle, {
                name: current.name.trim(),
                users: [...current.users],
            });
        } catch {
            showErrorToast(t("mentionGroups.saveFailed"));
            saving = false;
            return;
        }
        // A rename saved the new handle above; drop the old one now. If this
        // fails the editor stays open, so a retry only repeats the idempotent
        // save and this delete.
        if (
            current.originalHandle &&
            current.originalHandle !== current.handle
        ) {
            try {
                await deleteMentionGroup(roomId, current.originalHandle);
            } catch {
                showErrorToast(t("mentionGroups.deleteFailed"));
                saving = false;
                return;
            }
        }
        saving = false;
        draft = null;
        memberQuery = "";
    }

    async function confirmDelete(handle: string) {
        if (deletingHandle !== null) return;
        deletingHandle = handle;
        try {
            await deleteMentionGroup(roomId, handle);
            if (draft?.originalHandle === handle) draft = null;
            armedDelete = null;
        } catch {
            showErrorToast(t("mentionGroups.deleteFailed"));
        } finally {
            deletingHandle = null;
        }
    }

    function onDeleteClick(handle: string) {
        if (armedDelete !== handle) {
            armedDelete = handle;
            return;
        }
        void confirmDelete(handle);
    }

    const inputClass =
        "w-full bg-zam-backgroundTertiary text-zam-textPrimary placeholder-zam-textMuted text-sm rounded px-3 py-1.5 outline-none border border-transparent focus:border-zam-accent/50 disabled:opacity-50";
</script>

<div class="space-y-6">
    <p class="text-sm text-zam-textMuted">{t("mentionGroups.description")}</p>

    {#if !canEdit}
        <p class="text-xs text-zam-textMuted italic">
            {t("mentionGroups.noPermission")}
        </p>
    {/if}

    <!-- ── This room's own groups ───────────────────────────────── -->
    <section class="space-y-3">
        {#if canEdit && draft === null}
            <div class="flex items-center">
                <button
                    onclick={openNew}
                    class="px-3 py-1.5 rounded text-sm font-medium bg-zam-accent hover:bg-zam-accentHover text-white transition-colors flex items-center gap-1.5"
                >
                    <Plus size={14} />{t("mentionGroups.create")}
                </button>
            </div>
        {/if}

        {#if draft !== null}
            <div
                class="rounded-lg border border-zam-divider bg-zam-backgroundSecondary p-4 space-y-4"
            >
                <div class="space-y-1">
                    <label
                        class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide"
                        for="mention-group-name"
                        >{t("mentionGroups.name")}</label
                    >
                    <input
                        id="mention-group-name"
                        type="text"
                        value={draft.name}
                        oninput={(e) =>
                            onNameInput((e.target as HTMLInputElement).value)}
                        placeholder={t("mentionGroups.namePlaceholder")}
                        disabled={saving}
                        class={inputClass}
                    />
                    {#if draft.handle !== ""}
                        <p class="text-xs text-zam-textSecondary font-mono">
                            {t("mentionGroups.handle", {
                                handle: draft.handle,
                            })}
                        </p>
                    {/if}
                    {#if validationMessage}
                        <p class="text-xs text-zam-danger">
                            {validationMessage}
                        </p>
                    {/if}
                </div>

                <div class="space-y-2">
                    <p
                        class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide"
                    >
                        {t("mentionGroups.members")}
                        <span class="normal-case font-normal"
                            >· {t("mentionGroups.memberCount", {
                                count: draft.users.length,
                            })}</span
                        >
                    </p>
                    {#if draft.users.length === 0}
                        <p class="text-xs text-zam-textMuted">
                            {t("mentionGroups.empty")}
                        </p>
                    {:else}
                        <div class="flex flex-wrap gap-2">
                            {#each draft.users as userId (userId)}
                                <span
                                    class="inline-flex items-center gap-1.5 bg-zam-backgroundTertiary text-zam-textPrimary text-xs rounded-full ps-1 pe-1 py-0.5"
                                >
                                    <Avatar
                                        src={avatarFor(userId)}
                                        name={nameFor(userId)}
                                        id={userId}
                                        size={18}
                                    />
                                    <span class="max-w-[12rem] truncate"
                                        >{nameFor(userId)}</span
                                    >
                                    <button
                                        onclick={() => removeUser(userId)}
                                        disabled={saving}
                                        aria-label={t(
                                            "mentionGroups.removeMember",
                                            { name: nameFor(userId) },
                                        )}
                                        class="p-0.5 rounded-full text-zam-textMuted hover:text-zam-danger disabled:opacity-50"
                                    >
                                        <X size={12} />
                                    </button>
                                </span>
                            {/each}
                        </div>
                    {/if}

                    <label
                        class="block text-xs font-semibold text-zam-textMuted uppercase tracking-wide pt-1"
                        for="mention-group-add"
                        >{t("mentionGroups.addMember")}</label
                    >
                    <input
                        id="mention-group-add"
                        type="text"
                        bind:value={memberQuery}
                        placeholder={t("mentionGroups.searchMembers")}
                        disabled={saving}
                        class={inputClass}
                    />
                    {#if directMxid !== null || memberSearchResults.length > 0}
                        <ul class="space-y-1">
                            {#if directMxid !== null}
                                <li>
                                    <button
                                        onclick={() => addUser(directMxid)}
                                        disabled={saving}
                                        class="w-full flex items-center gap-2 px-2 py-1.5 rounded text-sm text-start hover:bg-zam-messageHover disabled:opacity-50"
                                    >
                                        <Avatar
                                            name={directMxid}
                                            id={directMxid}
                                            size={24}
                                        />
                                        <span
                                            class="flex-1 min-w-0 truncate text-zam-textPrimary"
                                            >{directMxid}</span
                                        >
                                        <Plus size={14} />
                                    </button>
                                </li>
                            {/if}
                            {#each memberSearchResults as result (result.userId)}
                                <li>
                                    <button
                                        onclick={() => addUser(result.userId)}
                                        disabled={saving}
                                        class="w-full flex items-center gap-2 px-2 py-1.5 rounded text-sm text-start hover:bg-zam-messageHover disabled:opacity-50"
                                    >
                                        <Avatar
                                            src={result.member
                                                ? mxcToHttp(
                                                      result.member.getMxcAvatarUrl(),
                                                  )
                                                : null}
                                            name={result.name}
                                            id={result.userId}
                                            size={24}
                                        />
                                        <span
                                            class="flex-1 min-w-0 truncate text-zam-textPrimary"
                                            >{result.name}</span
                                        >
                                        <span
                                            class="text-xs text-zam-textMuted truncate max-w-[40%]"
                                            >{result.userId}</span
                                        >
                                    </button>
                                </li>
                            {/each}
                        </ul>
                    {/if}
                </div>

                <div class="flex items-center justify-end gap-2">
                    <button
                        onclick={closeEditor}
                        disabled={saving}
                        class="px-3 py-1.5 rounded text-sm font-medium bg-zam-backgroundTertiary text-zam-textMuted hover:text-zam-textPrimary transition-colors disabled:opacity-50"
                        >{t("mentionGroups.cancel")}</button
                    >
                    <button
                        onclick={save}
                        disabled={!canSave}
                        class="px-3 py-1.5 rounded text-sm font-medium bg-zam-accent hover:bg-zam-accentHover text-white transition-colors disabled:opacity-50"
                        >{t("mentionGroups.save")}</button
                    >
                </div>
            </div>
        {/if}

        {#if ownGroups.length === 0}
            {#if draft === null}
                <p class="text-sm text-zam-textMuted text-center py-4">
                    {t("mentionGroups.empty")}
                </p>
            {/if}
        {:else}
            <ul class="space-y-2">
                {#each ownGroups as group (group.handle)}
                    <li
                        class="rounded-lg bg-zam-backgroundSecondary p-3 space-y-2"
                    >
                        <div class="flex items-center gap-3">
                            <div class="flex-1 min-w-0">
                                <p
                                    class="text-sm font-medium text-zam-textPrimary truncate"
                                >
                                    {group.name}
                                </p>
                                <p
                                    class="text-xs text-zam-textSecondary font-mono truncate"
                                >
                                    {t("mentionGroups.handle", {
                                        handle: group.handle,
                                    })}
                                </p>
                                <p class="text-xs text-zam-textMuted">
                                    {t("mentionGroups.memberCount", {
                                        count: group.users.length,
                                    })}
                                </p>
                            </div>
                            <div class="flex -space-x-1.5 shrink-0">
                                {#each group.users.slice(0, 5) as userId (userId)}
                                    <Avatar
                                        src={avatarFor(userId)}
                                        name={nameFor(userId)}
                                        id={userId}
                                        size={24}
                                    />
                                {/each}
                            </div>
                            {#if canEdit}
                                <button
                                    onclick={() => openEdit(group)}
                                    disabled={saving || deletingHandle !== null}
                                    aria-label={t("mentionGroups.edit")}
                                    title={t("mentionGroups.edit")}
                                    class="p-1.5 rounded text-zam-textMuted hover:text-zam-textPrimary disabled:opacity-50"
                                >
                                    <Pencil size={14} />
                                </button>
                                {#if armedDelete === group.handle}
                                    <button
                                        onclick={() =>
                                            onDeleteClick(group.handle)}
                                        disabled={deletingHandle !== null}
                                        class="px-2 py-1 rounded text-xs font-medium bg-zam-danger text-white disabled:opacity-50"
                                        >{t("mentionGroups.delete")}</button
                                    >
                                    <button
                                        onclick={() => (armedDelete = null)}
                                        disabled={deletingHandle !== null}
                                        class="px-2 py-1 rounded text-xs font-medium bg-zam-backgroundTertiary text-zam-textMuted hover:text-zam-textPrimary disabled:opacity-50"
                                        >{t("mentionGroups.cancel")}</button
                                    >
                                {:else}
                                    <button
                                        onclick={() =>
                                            onDeleteClick(group.handle)}
                                        disabled={saving ||
                                            deletingHandle !== null}
                                        aria-label={t("mentionGroups.delete")}
                                        title={t("mentionGroups.delete")}
                                        class="p-1.5 rounded text-zam-textMuted hover:text-zam-danger disabled:opacity-50"
                                    >
                                        <Trash2 size={14} />
                                    </button>
                                {/if}
                            {/if}
                        </div>
                        {#if armedDelete === group.handle}
                            <p class="text-xs text-zam-danger">
                                {t("mentionGroups.deleteConfirm", {
                                    handle: group.handle,
                                })}
                            </p>
                        {/if}
                    </li>
                {/each}
            </ul>
        {/if}
    </section>

    <!-- ── Inherited from parent spaces (read-only) ─────────────── -->
    {#if inheritedRows.length > 0}
        <section class="space-y-2">
            <h3
                class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide"
            >
                {t("mentionGroups.inheritedHeading")}
            </h3>
            <ul class="space-y-2">
                {#each inheritedRows as row (row.spaceId + ":" + row.group.handle)}
                    <li
                        class="flex items-center gap-3 rounded-lg bg-zam-backgroundSecondary p-3 opacity-80"
                    >
                        <div class="flex-1 min-w-0">
                            <p
                                class="text-sm font-medium text-zam-textPrimary truncate"
                            >
                                {row.group.name}
                            </p>
                            <p
                                class="text-xs text-zam-textSecondary font-mono truncate"
                            >
                                {t("mentionGroups.handle", {
                                    handle: row.group.handle,
                                })}
                            </p>
                            <p class="text-xs text-zam-textMuted">
                                {t("mentionGroups.inheritedFrom", {
                                    space: row.spaceName,
                                })}
                                {#if row.overridden}
                                    · {t("mentionGroups.overridden")}
                                {/if}
                            </p>
                        </div>
                        <p class="text-xs text-zam-textMuted shrink-0">
                            {t("mentionGroups.memberCount", {
                                count: row.group.users.length,
                            })}
                        </p>
                    </li>
                {/each}
            </ul>
        </section>
    {/if}
</div>

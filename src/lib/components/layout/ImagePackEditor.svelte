<script lang="ts">
    import { t } from "$lib/i18n";
    import type { Room } from "matrix-js-sdk";
    import { untrack } from "svelte";
    import {
        getAvailableRoomEmotePacks,
        addRoomEmote,
        renameRoomEmote,
        setRoomEmoteUsage,
        removeRoomEmoteImage,
        setPackGlobal,
        updateRoomPackMeta,
        deleteRoomPack,
        importImagesToUserPack,
        validateEmojiShortcode,
        uploadContent,
        mxcToHttp,
        getRoomStateAvatar,
        type CustomImagePack,
        type CustomPackImage,
        type ImageUsage,
    } from "$lib/matrix/client";
    import { roomsState } from "$lib/stores/rooms.svelte";
    import { readImageInfo } from "$lib/utils/emotePacks";
    import {
        packKey,
        usageFromFlags,
        sortEmotePacks,
    } from "$lib/utils/imagePacks";
    import { normalizeImageShortcodeName } from "$lib/utils/packRename";
    import { showErrorToast } from "$lib/stores/toasts.svelte";
    import RenameInline from "$lib/components/ui/RenameInline.svelte";

    interface Props {
        room: Room;
        /** May create packs here (power level for m.room.image_pack or
         *  im.ponies.room_emotes). Existing packs carry their own `editable`,
         *  from the levels of the events an edit to them writes. */
        canEdit: boolean;
        onUpdate?: () => void;
    }
    let { room, canEdit, onUpdate }: Props = $props();

    let emotePacks = $state<CustomImagePack[]>([]);
    let selectedEmotePackKey = $state("");
    let newEmotePackName = $state("");
    let emoteShortcode = $state("");
    let emoteUploading = $state(false);
    let emoteActionPending = $state<string | null>(null);
    let emoteError = $state("");
    let newEmoteAsEmoji = $state(true);
    let newEmoteAsSticker = $state(false);
    let editingKey = $state<string | null>(null);
    // The image whose shortcode is being renamed, as `renameKey(pack, item)`.
    let renamingKey = $state<string | null>(null);
    let editName = $state("");
    let editAttribution = $state("");
    let editAvatarMxc = $state<string | null | undefined>(undefined);
    let packBusy = $state<string | null>(null);
    let notice = $state("");

    const currentAvatarUrl = $derived(getRoomStateAvatar(room));

    function currentEmotePacks(): CustomImagePack[] {
        return emotePacks.filter((pack) => !pack.inherited);
    }

    function canEditPack(pack: CustomImagePack): boolean {
        return !pack.inherited && !!pack.editable;
    }

    // Packs the add form can target: this room's, where we may write.
    function editableEmotePacks(): CustomImagePack[] {
        return currentEmotePacks().filter(canEditPack);
    }

    const canAdd = $derived(canEdit || emotePacks.some(canEditPack));

    function loadEmotes() {
        emotePacks = sortEmotePacks(getAvailableRoomEmotePacks(room));
        const editablePacks = editableEmotePacks();
        if (
            selectedEmotePackKey !== "__new" &&
            !editablePacks.some(
                (pack) => packKey(pack) === selectedEmotePackKey,
            )
        ) {
            selectedEmotePackKey = editablePacks[0]
                ? packKey(editablePacks[0])
                : "__new";
        }
    }

    // Mount == tab-activation (component lives inside {:else if activeTab === "emotes"}).
    // untrack the load so reads/writes of emotePacks/selectedEmotePackKey inside
    // loadEmotes do not make this effect self-retrigger (mirrors the original
    // untrack-wrapped effect in RoomSettings).
    $effect(() => {
        void room;
        untrack(() => loadEmotes());
    });

    // "New pack" is only offered with canEdit, which settles once the room's
    // power levels have loaded: move off it to a pack we can still add to.
    $effect(() => {
        if (canEdit || selectedEmotePackKey !== "__new") return;
        const first = untrack(() => editableEmotePacks()[0]);
        if (first) selectedEmotePackKey = packKey(first);
    });

    function selectedEmotePackName(): string {
        if (selectedEmotePackKey === "__new") {
            return (
                newEmotePackName.trim() ||
                t("imagePackEditor.emotes", {
                    value: room.name || t("imagePackEditor.room"),
                })
            );
        }
        return (
            currentEmotePacks().find(
                (pack) => packKey(pack) === selectedEmotePackKey,
            )?.name ||
            t("imagePackEditor.emotes", {
                value: room.name || t("imagePackEditor.room"),
            })
        );
    }

    function selectedEmoteStateKey(): string {
        if (selectedEmotePackKey !== "__new") return selectedEmotePackKey;
        return newEmotePackName.trim() || "";
    }

    function updateEmoteLocal(
        stateKey: string,
        shortcode: string,
        usage: ImageUsage[],
    ) {
        emotePacks = sortEmotePacks(
            emotePacks.map((pack) =>
                !pack.inherited &&
                pack.roomId === room.roomId &&
                packKey(pack) === stateKey
                    ? {
                          ...pack,
                          images: pack.images.map((item) =>
                              item.shortcode === shortcode
                                  ? {
                                        ...item,
                                        usage,
                                        canEmoji: usage.includes("emoticon"),
                                        canSticker: usage.includes("sticker"),
                                    }
                                  : item,
                          ),
                      }
                    : pack,
            ),
        );
    }

    async function handleEmoteUpload(e: Event) {
        const input = e.target as HTMLInputElement;
        const file = input.files?.[0];
        if (!file) return;

        emoteError = validateEmojiShortcode(emoteShortcode) ?? "";
        const usage = usageFromFlags(newEmoteAsEmoji, newEmoteAsSticker);
        if (!emoteError && usage.length === 0) {
            emoteError = t("imagePackEditor.chooseAtLeastOneUsage");
        }
        if (
            !emoteError &&
            selectedEmotePackKey === "__new" &&
            currentEmotePacks().length > 0 &&
            !newEmotePackName.trim()
        ) {
            emoteError = t("imagePackEditor.enterAPackName");
        }
        if (emoteError) {
            input.value = "";
            return;
        }

        emoteUploading = true;
        try {
            const [mxcUrl, info] = await Promise.all([
                uploadContent(file),
                readImageInfo(file),
            ]);
            const stateKey = selectedEmoteStateKey();
            const normalized = await addRoomEmote(
                room.roomId,
                stateKey,
                emoteShortcode,
                mxcUrl,
                selectedEmotePackName(),
                usage,
                { info },
            );
            const httpUrl = mxcToHttp(mxcUrl);
            const nextImage = {
                shortcode: normalized,
                mxcUrl,
                url: httpUrl ?? "",
                usage,
                canEmoji: usage.includes("emoticon"),
                canSticker: usage.includes("sticker"),
                info,
            };
            const existingPack = currentEmotePacks().find(
                (pack) => packKey(pack) === stateKey,
            );
            const updatedPack: CustomImagePack = {
                ...(existingPack ?? {
                    id: `${room.roomId}:${stateKey}`,
                    roomId: room.roomId,
                    stateKey,
                    name: selectedEmotePackName(),
                    sourceName: room.name || room.roomId,
                    avatarUrl: currentAvatarUrl ?? undefined,
                    editable: true,
                    images: [],
                }),
                images: [
                    ...(existingPack?.images ?? []).filter(
                        (item) => item.shortcode !== normalized,
                    ),
                    nextImage,
                ].filter((item) => item.url),
            };
            emotePacks = sortEmotePacks([
                ...emotePacks.filter(
                    (pack) =>
                        pack.inherited ||
                        pack.roomId !== room.roomId ||
                        packKey(pack) !== stateKey,
                ),
                updatedPack,
            ]);
            emoteShortcode = "";
            selectedEmotePackKey = stateKey;
            roomsState.roomsTick++;
            onUpdate?.();
        } catch (err: any) {
            emoteError = err?.message ?? t("imagePackEditor.uploadFailed");
        } finally {
            emoteUploading = false;
            input.value = "";
        }
    }

    async function setRoomEmoteFlag(
        pack: CustomImagePack,
        item: CustomPackImage,
        kind: ImageUsage,
        enabled: boolean,
    ) {
        const stateKey = packKey(pack);
        const usage = usageFromFlags(
            kind === "emoticon" ? enabled : item.canEmoji,
            kind === "sticker" ? enabled : item.canSticker,
        );
        if (usage.length === 0) {
            emoteError = t("imagePackEditor.chooseAtLeastOneUsage");
            return;
        }
        emoteActionPending = `${stateKey}:${item.shortcode}:${kind}`;
        emoteError = "";
        try {
            await setRoomEmoteUsage(
                room.roomId,
                stateKey,
                item.shortcode,
                usage,
            );
            updateEmoteLocal(stateKey, item.shortcode, usage);
            roomsState.roomsTick++;
            onUpdate?.();
        } catch (err: any) {
            emoteError =
                err?.message ?? t("imagePackEditor.failedToUpdateUsage");
        } finally {
            emoteActionPending = null;
        }
    }

    async function doRemoveEmote(pack: CustomImagePack, shortcode: string) {
        const stateKey = packKey(pack);
        emoteActionPending = `${stateKey}:${shortcode}:remove`;
        emoteError = "";
        try {
            await removeRoomEmoteImage(room.roomId, stateKey, shortcode);
            emotePacks = sortEmotePacks(
                emotePacks
                    .map((p) =>
                        !p.inherited &&
                        p.roomId === room.roomId &&
                        packKey(p) === stateKey
                            ? {
                                  ...p,
                                  images: p.images.filter(
                                      (item) => item.shortcode !== shortcode,
                                  ),
                              }
                            : p,
                    )
                    .filter((p) => p.inherited || p.images.length > 0),
            );
            roomsState.roomsTick++;
            onUpdate?.();
        } catch (err: any) {
            emoteError =
                err?.message ?? t("imagePackEditor.failedToRemoveImage");
        } finally {
            emoteActionPending = null;
        }
    }

    function packBusyKey(pack: CustomImagePack, action: string): string {
        return `${pack.id}:${action}`;
    }

    async function toggleGlobal(pack: CustomImagePack, enabled: boolean) {
        if (!pack.roomId) return;
        packBusy = packBusyKey(pack, "global");
        emoteError = "";
        notice = "";
        try {
            await setPackGlobal(pack.roomId, packKey(pack), enabled);
            emotePacks = emotePacks.map((p) =>
                p.id === pack.id ? { ...p, global: enabled } : p,
            );
            roomsState.roomsTick++;
        } catch (err: any) {
            emoteError =
                err?.message ?? t("imagePackEditor.failedToUpdatePack");
        } finally {
            packBusy = null;
        }
    }

    async function addToMine(pack: CustomImagePack, only?: CustomPackImage) {
        packBusy = packBusyKey(pack, only ? `mine:${only.shortcode}` : "mine");
        emoteError = "";
        notice = "";
        try {
            const added = await importImagesToUserPack(
                (only ? [only] : pack.images).map((item) => ({
                    shortcode: item.shortcode,
                    mxcUrl: item.mxcUrl,
                    info: item.info,
                    body: item.body,
                    usage: item.usage,
                })),
            );
            notice =
                added.length > 0
                    ? t("imagePackEditor.addedToYourPack", {
                          count: added.length,
                      })
                    : t("imagePackEditor.alreadyInYourPack");
            roomsState.roomsTick++;
        } catch (err: any) {
            emoteError =
                err?.message ?? t("imagePackEditor.failedToUpdatePack");
        } finally {
            packBusy = null;
        }
    }

    function startEdit(pack: CustomImagePack) {
        editingKey = pack.id;
        editName = pack.name;
        editAttribution = pack.attribution ?? "";
        editAvatarMxc = undefined;
    }

    async function pickPackAvatar(e: Event) {
        const input = e.currentTarget as HTMLInputElement;
        const file = input.files?.[0];
        input.value = "";
        if (!file) return;
        try {
            editAvatarMxc = await uploadContent(file);
        } catch (err: any) {
            emoteError = err?.message ?? t("imagePackEditor.uploadFailed");
        }
    }

    async function saveEdit(pack: CustomImagePack) {
        if (!pack.roomId) return;
        packBusy = packBusyKey(pack, "edit");
        emoteError = "";
        try {
            await updateRoomPackMeta(pack.roomId, packKey(pack), {
                displayName: editName,
                attribution: editAttribution,
                ...(editAvatarMxc !== undefined
                    ? { avatarMxc: editAvatarMxc }
                    : {}),
            });
            editingKey = null;
            // The state event round-trips through sync; re-read shortly after.
            setTimeout(() => {
                loadEmotes();
                roomsState.roomsTick++;
            }, 600);
            onUpdate?.();
        } catch (err: any) {
            emoteError =
                err?.message ?? t("imagePackEditor.failedToUpdatePack");
        } finally {
            packBusy = null;
        }
    }

    function renameKey(pack: CustomImagePack, item: CustomPackImage): string {
        return `${pack.id}:${item.shortcode}`;
    }

    /** Rename an emoji or sticker. The new name shows at once; a failure puts
     *  the old one back and says why. */
    async function saveRename(
        pack: CustomImagePack,
        item: CustomPackImage,
        typed: string,
    ) {
        const next = normalizeImageShortcodeName(typed);
        if (emoteActionPending !== null) return;
        if (next === item.shortcode) {
            renamingKey = null;
            return;
        }
        const problem = validateEmojiShortcode(next);
        if (problem) {
            showErrorToast(problem);
            return;
        }
        if (pack.images.some((other) => other.shortcode === next)) {
            showErrorToast(t("common.nameTaken"));
            return;
        }
        const stateKey = packKey(pack);
        const before = emotePacks;
        emoteActionPending = `${stateKey}:${item.shortcode}:rename`;
        emotePacks = sortEmotePacks(
            emotePacks.map((p) =>
                !p.inherited &&
                p.roomId === room.roomId &&
                packKey(p) === stateKey
                    ? {
                          ...p,
                          images: p.images.map((image) =>
                              image.shortcode === item.shortcode
                                  ? { ...image, shortcode: next }
                                  : image,
                          ),
                      }
                    : p,
            ),
        );
        renamingKey = null;
        try {
            await renameRoomEmote(room.roomId, stateKey, item.shortcode, next);
            roomsState.roomsTick++;
            onUpdate?.();
        } catch (err: any) {
            emotePacks = before;
            showErrorToast(err?.message ?? t("common.renameFailed"));
        } finally {
            emoteActionPending = null;
        }
    }

    async function doDeletePack(pack: CustomImagePack) {
        if (!pack.roomId) return;
        if (
            !confirm(
                t("imagePackEditor.confirmDeletePack", { name: pack.name }),
            )
        )
            return;
        packBusy = packBusyKey(pack, "delete");
        emoteError = "";
        try {
            await deleteRoomPack(pack.roomId, packKey(pack));
            emotePacks = emotePacks.filter((p) => p.id !== pack.id);
            if (selectedEmotePackKey === packKey(pack)) {
                selectedEmotePackKey = "__new";
            }
            roomsState.roomsTick++;
            onUpdate?.();
        } catch (err: any) {
            emoteError =
                err?.message ?? t("imagePackEditor.failedToUpdatePack");
        } finally {
            packBusy = null;
        }
    }
</script>

<div class="space-y-4">
    {#if canAdd}
        <div class="space-y-2">
            <label
                class="block text-xs font-semibold text-zam-textMuted uppercase tracking-wide"
                for="room-emote-shortcode"
            >
                {t("imagePackEditor.addImage")}
            </label>
            <div class="grid gap-2 sm:grid-cols-[1fr_auto]">
                <div class="grid gap-2 min-w-0">
                    <select
                        bind:value={selectedEmotePackKey}
                        disabled={!canAdd || emoteUploading}
                        class="w-full bg-zam-backgroundTertiary text-zam-textPrimary text-sm rounded px-3 py-2 outline-none border border-transparent focus:border-zam-accent/50 disabled:opacity-50"
                    >
                        {#each editableEmotePacks() as pack (pack.id)}
                            <option value={packKey(pack)}>{pack.name}</option>
                        {/each}
                        {#if canEdit}
                            <option value="__new"
                                >{t("imagePackEditor.newPack")}</option
                            >
                        {/if}
                    </select>
                    {#if selectedEmotePackKey === "__new"}
                        <input
                            bind:value={newEmotePackName}
                            disabled={!canAdd || emoteUploading}
                            placeholder={t("imagePackEditor.packName")}
                            class="w-full min-w-0 text-ellipsis bg-zam-backgroundTertiary text-zam-textPrimary placeholder-zam-textMuted text-sm rounded px-3 py-2 outline-none border border-transparent focus:border-zam-accent/50 disabled:opacity-50"
                        />
                    {/if}
                    <div
                        class="flex items-center bg-zam-backgroundTertiary rounded border border-transparent focus-within:border-zam-accent/50"
                    >
                        <span class="ps-3 text-sm text-zam-textMuted">:</span>
                        <input
                            id="room-emote-shortcode"
                            bind:value={emoteShortcode}
                            disabled={!canAdd || emoteUploading}
                            placeholder={t("imagePackEditor.shortcode")}
                            class="min-w-0 flex-1 bg-transparent text-zam-textPrimary placeholder-zam-textMuted text-sm py-2 outline-none disabled:opacity-50"
                        />
                        <span class="pe-3 text-sm text-zam-textMuted">:</span>
                    </div>
                </div>
                {#if canAdd}
                    <label
                        class="shrink-0 self-start cursor-pointer px-3 py-2 rounded bg-zam-accent hover:bg-zam-accentHover text-white text-sm font-semibold transition-colors text-center {emoteUploading
                            ? 'opacity-50 pointer-events-none'
                            : ''}"
                    >
                        {emoteUploading
                            ? t("common.uploading")
                            : t("common.uploadImage")}
                        <input
                            type="file"
                            accept="image/*"
                            class="hidden"
                            onchange={handleEmoteUpload}
                            disabled={emoteUploading}
                        />
                    </label>
                {/if}
            </div>
            <div
                class="flex items-center gap-3 px-3 py-2 rounded bg-zam-backgroundTertiary"
            >
                <label
                    class="flex items-center gap-1.5 text-xs text-zam-textPrimary"
                >
                    <input
                        type="checkbox"
                        bind:checked={newEmoteAsEmoji}
                        disabled={!canAdd || emoteUploading}
                        class="accent-zam-accent"
                    />
                    {t("imagePackEditor.useAsEmoji")}
                </label>
                <label
                    class="flex items-center gap-1.5 text-xs text-zam-textPrimary"
                >
                    <input
                        type="checkbox"
                        bind:checked={newEmoteAsSticker}
                        disabled={!canAdd || emoteUploading}
                        class="accent-zam-accent"
                    />
                    {t("imagePackEditor.useAsSticker")}
                </label>
            </div>
        </div>
    {/if}

    {#if emoteError}<p class="text-sm text-zam-danger">
            {emoteError}
        </p>{/if}
    {#if notice}<p class="text-sm text-zam-textMuted">{notice}</p>{/if}

    <div class="space-y-3">
        {#each emotePacks as pack (pack.id)}
            <div class="rounded bg-zam-backgroundTertiary overflow-hidden">
                <div
                    class="flex items-center gap-2 px-3 py-2 border-b border-zam-divider"
                >
                    {#if pack.avatarUrl}
                        <img
                            src={pack.avatarUrl}
                            alt=""
                            class="w-5 h-5 rounded object-cover flex-shrink-0"
                        />
                    {/if}
                    <div class="min-w-0 flex-1">
                        <p
                            class="text-sm font-semibold text-zam-textPrimary truncate"
                        >
                            {pack.name}
                        </p>
                        <p class="text-xs text-zam-textMuted truncate">
                            {pack.inherited
                                ? t("imagePackEditor.inheritedFrom", {
                                      sourceName: pack.sourceName,
                                  })
                                : pack.sourceName}
                        </p>
                        {#if pack.attribution}
                            <p
                                class="text-xs text-zam-textMuted truncate"
                                title={pack.attribution}
                            >
                                {t("imagePackEditor.attribution", {
                                    value: pack.attribution,
                                })}
                            </p>
                        {/if}
                    </div>
                    <div class="flex items-center gap-1 flex-shrink-0">
                        <button
                            onclick={() => addToMine(pack)}
                            disabled={packBusy === packBusyKey(pack, "mine")}
                            class="px-2 py-1 rounded text-xs text-zam-textPrimary hover:bg-zam-messageHover disabled:opacity-50"
                            title={t("imagePackEditor.addAllToMyPack")}
                        >
                            {t("imagePackEditor.addToMine")}
                        </button>
                        {#if canEditPack(pack)}
                            <button
                                onclick={() =>
                                    editingKey === pack.id
                                        ? (editingKey = null)
                                        : startEdit(pack)}
                                class="px-2 py-1 rounded text-xs text-zam-textPrimary hover:bg-zam-messageHover"
                            >
                                {t("imagePackEditor.editDetails")}
                            </button>
                            <button
                                onclick={() => doDeletePack(pack)}
                                disabled={packBusy ===
                                    packBusyKey(pack, "delete")}
                                class="px-2 py-1 rounded text-xs text-zam-danger hover:bg-zam-messageHover disabled:opacity-50"
                            >
                                {t("imagePackEditor.deletePack")}
                            </button>
                        {/if}
                    </div>
                </div>
                <label
                    class="flex items-center gap-2 px-3 py-2 border-b border-zam-divider text-xs text-zam-textPrimary"
                >
                    <input
                        type="checkbox"
                        checked={!!pack.global}
                        onchange={(e) =>
                            toggleGlobal(
                                pack,
                                (e.target as HTMLInputElement).checked,
                            )}
                        disabled={packBusy === packBusyKey(pack, "global")}
                        class="accent-zam-accent"
                    />
                    <span class="flex-1 min-w-0">
                        {t("imagePackEditor.useInAllRooms")}
                        <span class="text-zam-textMuted">
                            {t("imagePackEditor.useInAllRoomsHint")}
                        </span>
                    </span>
                </label>
                {#if editingKey === pack.id}
                    <div
                        class="grid gap-2 px-3 py-2 border-b border-zam-divider sm:grid-cols-2"
                    >
                        <input
                            bind:value={editName}
                            placeholder={t("imagePackEditor.packName")}
                            class="min-w-0 bg-zam-backgroundSecondary text-zam-textPrimary placeholder-zam-textMuted text-sm rounded px-3 py-2 outline-none border border-transparent focus:border-zam-accent/50"
                        />
                        <input
                            bind:value={editAttribution}
                            placeholder={t(
                                "imagePackEditor.attributionPlaceholder",
                            )}
                            class="min-w-0 bg-zam-backgroundSecondary text-zam-textPrimary placeholder-zam-textMuted text-sm rounded px-3 py-2 outline-none border border-transparent focus:border-zam-accent/50"
                        />
                        <div class="flex items-center gap-2 sm:col-span-2">
                            <label
                                class="cursor-pointer px-3 py-1.5 rounded bg-zam-backgroundSecondary hover:bg-zam-messageHover text-xs text-zam-textPrimary"
                            >
                                {t("imagePackEditor.uploadPackAvatar")}
                                <input
                                    type="file"
                                    accept="image/*"
                                    class="hidden"
                                    onchange={pickPackAvatar}
                                />
                            </label>
                            {#if editAvatarMxc}
                                <span class="text-xs text-zam-textMuted"
                                    >{t("imagePackEditor.avatarReady")}</span
                                >
                            {/if}
                            {#if pack.avatarUrl || editAvatarMxc}
                                <button
                                    onclick={() => (editAvatarMxc = null)}
                                    class="text-xs text-zam-textMuted hover:text-zam-textPrimary"
                                >
                                    {t("imagePackEditor.removePackAvatar")}
                                </button>
                            {/if}
                            <span class="flex-1"></span>
                            <button
                                onclick={() => saveEdit(pack)}
                                disabled={packBusy ===
                                    packBusyKey(pack, "edit")}
                                class="px-3 py-1.5 rounded bg-zam-accent hover:bg-zam-accentHover text-white text-xs font-semibold disabled:opacity-50"
                            >
                                {t("common.save")}
                            </button>
                        </div>
                    </div>
                {/if}
                <div class="space-y-1 p-2">
                    {#each pack.images as item (pack.id + ":" + item.shortcode)}
                        <div
                            class="flex items-center gap-3 p-2 rounded bg-zam-backgroundSecondary"
                        >
                            <div
                                class="w-12 h-12 rounded bg-zam-backgroundTertiary flex-shrink-0 overflow-hidden flex items-center justify-center"
                            >
                                <img
                                    src={item.url}
                                    alt=""
                                    class="max-w-full max-h-full object-contain"
                                />
                            </div>
                            {#if canEditPack(pack) && renamingKey === renameKey(pack, item)}
                                <RenameInline
                                    value={item.shortcode}
                                    label={t("common.rename")}
                                    busy={emoteActionPending !== null}
                                    onSave={(name) =>
                                        saveRename(pack, item, name)}
                                    onCancel={() => (renamingKey = null)}
                                />
                            {:else}
                                <div class="flex-1 min-w-0">
                                    <p
                                        class="text-sm font-medium text-zam-textPrimary truncate"
                                    >
                                        :{item.shortcode}:
                                    </p>
                                    <p
                                        class="text-xs text-zam-textMuted truncate"
                                    >
                                        {item.mxcUrl}
                                    </p>
                                </div>
                            {/if}
                            <div class="flex items-center gap-3">
                                {#if canEditPack(pack)}
                                    <label
                                        class="flex items-center gap-1.5 text-xs text-zam-textPrimary"
                                    >
                                        <input
                                            type="checkbox"
                                            checked={item.canEmoji}
                                            onchange={(e) =>
                                                setRoomEmoteFlag(
                                                    pack,
                                                    item,
                                                    "emoticon",
                                                    (
                                                        e.target as HTMLInputElement
                                                    ).checked,
                                                )}
                                            disabled={!canEditPack(pack) ||
                                                emoteActionPending ===
                                                    `${packKey(pack)}:${item.shortcode}:emoticon`}
                                            class="accent-zam-accent"
                                        />
                                        {t("common.emoji")}
                                    </label>
                                {:else if item.canEmoji}
                                    <span
                                        class="px-1.5 py-0.5 rounded bg-zam-backgroundTertiary text-xs text-zam-textMuted"
                                        >{t("common.emoji")}</span
                                    >
                                {/if}
                                {#if canEditPack(pack)}
                                    <label
                                        class="flex items-center gap-1.5 text-xs text-zam-textPrimary"
                                    >
                                        <input
                                            type="checkbox"
                                            checked={item.canSticker}
                                            onchange={(e) =>
                                                setRoomEmoteFlag(
                                                    pack,
                                                    item,
                                                    "sticker",
                                                    (
                                                        e.target as HTMLInputElement
                                                    ).checked,
                                                )}
                                            disabled={!canEditPack(pack) ||
                                                emoteActionPending ===
                                                    `${packKey(pack)}:${item.shortcode}:sticker`}
                                            class="accent-zam-accent"
                                        />
                                        {t("imagePackEditor.sticker")}
                                    </label>
                                {:else if item.canSticker}
                                    <span
                                        class="px-1.5 py-0.5 rounded bg-zam-backgroundTertiary text-xs text-zam-textMuted"
                                        >{t("imagePackEditor.sticker")}</span
                                    >
                                {/if}
                            </div>
                            <button
                                onclick={() => addToMine(pack, item)}
                                disabled={packBusy ===
                                    packBusyKey(pack, `mine:${item.shortcode}`)}
                                class="px-2 py-1 rounded text-xs text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover disabled:opacity-50"
                                title={t("imagePackEditor.addImageToMyPack")}
                            >
                                {t("imagePackEditor.addToMine")}
                            </button>
                            {#if canEditPack(pack)}
                                <button
                                    onclick={() => {
                                        renamingKey = renameKey(pack, item);
                                    }}
                                    disabled={emoteActionPending !== null}
                                    class="px-2 py-1 rounded text-xs text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover disabled:opacity-50"
                                >
                                    {t("common.rename")}
                                </button>
                                <button
                                    onclick={() =>
                                        doRemoveEmote(pack, item.shortcode)}
                                    disabled={emoteActionPending ===
                                        `${packKey(pack)}:${item.shortcode}:remove`}
                                    class="p-1 rounded text-zam-textMuted hover:text-zam-danger hover:bg-zam-messageHover transition-colors disabled:opacity-50"
                                    title={t("imagePackEditor.removeImage")}
                                >
                                    <svg
                                        class="w-4 h-4"
                                        fill="currentColor"
                                        viewBox="0 0 24 24"
                                        ><path
                                            d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59z"
                                        /></svg
                                    >
                                </button>
                            {/if}
                        </div>
                    {/each}
                </div>
            </div>
        {/each}
        {#if emotePacks.length === 0}<p
                class="text-sm text-zam-textMuted text-center py-4"
            >
                {t("imagePackEditor.noCustomImages")}
            </p>{/if}
    </div>
</div>

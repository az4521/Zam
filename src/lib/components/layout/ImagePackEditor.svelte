<script lang="ts">
    import ConfirmDialog from "$lib/components/ui/ConfirmDialog.svelte";
    import SearchField from "$lib/components/ui/SearchField.svelte";
    import Select from "$lib/components/ui/Select.svelte";
    import { t } from "$lib/i18n";
    import type { Room } from "matrix-js-sdk";
    import { untrack } from "svelte";
    import { X } from "lucide-svelte";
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
    import { PACK_SEARCH_FROM, packNameMatcher } from "$lib/utils/packSearch";
    import { showErrorToast } from "$lib/stores/toasts.svelte";
    import PackHeader from "$lib/components/ui/PackHeader.svelte";
    import PackImageRow from "$lib/components/ui/PackImageRow.svelte";
    import PackUploadForm from "$lib/components/ui/PackUploadForm.svelte";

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

    // Usage and the new pack's name are checked next to the file; a problem
    // there blocks Add with a message instead of an error after the upload.
    const usageError = $derived(
        usageFromFlags(newEmoteAsEmoji, newEmoteAsSticker).length === 0
            ? t("imagePackEditor.chooseAtLeastOneUsage")
            : "",
    );
    const packNameError = $derived(
        selectedEmotePackKey === "__new" &&
            currentEmotePacks().length > 0 &&
            !newEmotePackName.trim()
            ? t("imagePackEditor.enterAPackName")
            : "",
    );
    const extraError = $derived(usageError || packNameError);
    const takenNames = $derived(
        currentEmotePacks()
            .find((pack) => packKey(pack) === selectedEmotePackKey)
            ?.images.map((item) => item.shortcode) ?? [],
    );

    /** Upload the picked image and add it to the chosen pack under the typed
     *  shortcode. */
    async function addFile(file: File, typed: string) {
        const usage = usageFromFlags(newEmoteAsEmoji, newEmoteAsSticker);
        const stateKey = selectedEmoteStateKey();
        const [mxcUrl, info] = await Promise.all([
            uploadContent(file),
            readImageInfo(file),
        ]);
        const normalized = await addRoomEmote(
            room.roomId,
            stateKey,
            typed,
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
        selectedEmotePackKey = stateKey;
        roomsState.roomsTick++;
        onUpdate?.();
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

    // Asked about first: it goes for everyone who uses the pack.
    let imageToRemove = $state<{
        pack: CustomImagePack;
        item: CustomPackImage;
    } | null>(null);

    // The search field, once there are enough images to look through.
    let query = $state("");
    const searchable = $derived(
        emotePacks.reduce((n, pack) => n + pack.images.length, 0) >
            PACK_SEARCH_FROM,
    );
    // Images renamed during this search stay in view, or they would seem gone
    // when the new name doesn't match.
    let renamedKeys = $state<string[]>([]);
    $effect(() => {
        void query;
        renamedKeys = [];
    });
    // The images to show, next to their whole pack: what is done with a pack
    // must not depend on the search.
    const shownPacks = $derived.by(() => {
        if (!searchable || !query.trim())
            return emotePacks.map((pack) => ({ pack, images: pack.images }));
        const matches = packNameMatcher(query);
        return emotePacks
            .map((pack) => ({
                pack,
                images: pack.images.filter(
                    (item) =>
                        matches(item.shortcode) ||
                        renamedKeys.includes(renameKey(pack, item.shortcode)),
                ),
            }))
            .filter(({ images }) => images.length > 0);
    });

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

    function renameKey(pack: CustomImagePack, shortcode: string): string {
        return `${pack.id}:${shortcode}`;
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
        renamedKeys.push(renameKey(pack, next));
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

    let packToDelete = $state<CustomImagePack | null>(null);

    async function doDeletePack(pack: CustomImagePack) {
        if (!pack.roomId) return;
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
            <h3 class="section-heading block">
                {t("imagePackEditor.addImage")}
            </h3>
            <PackUploadForm
                kind="image"
                {takenNames}
                nameLabel={t("imagePackEditor.shortcode")}
                namePlaceholder={t("imagePackEditor.shortcode")}
                disabled={!canAdd}
                bind:uploading={emoteUploading}
                {extraError}
                onAdd={addFile}
            >
                {#snippet leading()}
                    <div class="grid gap-2 min-w-0">
                        <Select
                            label={t("soundboard.pack")}
                            class="w-full"
                            bind:value={selectedEmotePackKey}
                            disabled={!canAdd || emoteUploading}
                        >
                            {#each editableEmotePacks() as pack (pack.id)}
                                <option value={packKey(pack)}
                                    >{pack.name}</option
                                >
                            {/each}
                            {#if canEdit}
                                <option value="__new"
                                    >{t("imagePackEditor.newPack")}</option
                                >
                            {/if}
                        </Select>
                        {#if selectedEmotePackKey === "__new"}
                            <input
                                enterkeyhint="done"
                                bind:value={newEmotePackName}
                                disabled={!canAdd || emoteUploading}
                                placeholder={t("imagePackEditor.packName")}
                                class="field w-full min-w-0"
                            />
                        {/if}
                    </div>
                {/snippet}
                {#snippet extra()}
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
                {/snippet}
            </PackUploadForm>
        </div>
    {/if}

    {#if emoteError}<p class="text-sm text-zam-danger">
            {emoteError}
        </p>{/if}
    {#if notice}<p class="text-sm text-zam-textMuted">{notice}</p>{/if}

    {#if searchable}
        <SearchField
            bind:value={query}
            placeholder={t("emojiPicker.searchEmoji")}
            class="w-full"
        />
        {#if shownPacks.length === 0}
            <p class="text-sm text-zam-textMuted text-center py-4">
                {t("common.noResults")}
            </p>
        {/if}
    {/if}

    <div class="space-y-4">
        {#each shownPacks as { pack, images } (pack.id)}
            <div>
                <PackHeader
                    name={pack.name}
                    avatarUrl={pack.avatarUrl}
                    subtitle={pack.inherited
                        ? t("imagePackEditor.inheritedFrom", {
                              sourceName: pack.sourceName,
                          })
                        : pack.sourceName}
                >
                    {#snippet details()}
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
                    {/snippet}
                    <div class="flex items-center gap-1 flex-shrink-0">
                        <button
                            onclick={() => addToMine(pack)}
                            disabled={packBusy === packBusyKey(pack, "mine")}
                            class="px-2 py-1 rounded text-xs text-zam-textPrimary hover:bg-hover disabled:opacity-50"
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
                                class="px-2 py-1 rounded text-xs text-zam-textPrimary hover:bg-hover"
                            >
                                {t("imagePackEditor.editDetails")}
                            </button>
                            <button
                                onclick={() => (packToDelete = pack)}
                                disabled={packBusy ===
                                    packBusyKey(pack, "delete")}
                                class="px-2 py-1 rounded text-xs text-zam-danger hover:bg-hover disabled:opacity-50"
                            >
                                {t("imagePackEditor.deletePack")}
                            </button>
                        {/if}
                    </div>
                </PackHeader>
                <label class="setting-row gap-2 text-xs text-zam-textPrimary">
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
                    <div class="setting-row grid gap-2 py-2 sm:grid-cols-2">
                        <input
                            enterkeyhint="next"
                            bind:value={editName}
                            placeholder={t("imagePackEditor.packName")}
                            class="field min-w-0"
                        />
                        <input
                            enterkeyhint="done"
                            bind:value={editAttribution}
                            placeholder={t(
                                "imagePackEditor.attributionPlaceholder",
                            )}
                            class="field min-w-0"
                        />
                        <div class="flex items-center gap-2 sm:col-span-2">
                            <label class="button button-small button-secondary">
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
                                class="button button-small button-primary"
                            >
                                {t("common.save")}
                            </button>
                        </div>
                    </div>
                {/if}
                {#each images as item (pack.id + ":" + item.shortcode)}
                    <PackImageRow
                        image={item}
                        renaming={canEditPack(pack) &&
                            renamingKey === renameKey(pack, item.shortcode)}
                        busy={emoteActionPending !== null}
                        onRename={(name) => saveRename(pack, item, name)}
                        onCancelRename={() => (renamingKey = null)}
                    >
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
                                                (e.target as HTMLInputElement)
                                                    .checked,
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
                                    class="px-1.5 py-0.5 rounded bg-zam-backgroundSecondary text-xs text-zam-textMuted"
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
                                                (e.target as HTMLInputElement)
                                                    .checked,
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
                                    class="px-1.5 py-0.5 rounded bg-zam-backgroundSecondary text-xs text-zam-textMuted"
                                    >{t("imagePackEditor.sticker")}</span
                                >
                            {/if}
                        </div>
                        <button
                            onclick={() => addToMine(pack, item)}
                            disabled={packBusy ===
                                packBusyKey(pack, `mine:${item.shortcode}`)}
                            class="px-2 py-1 rounded text-xs text-zam-textMuted hover:text-zam-textPrimary hover:bg-hover disabled:opacity-50"
                            title={t("imagePackEditor.addImageToMyPack")}
                        >
                            {t("imagePackEditor.addToMine")}
                        </button>
                        {#if canEditPack(pack)}
                            <button
                                onclick={() => {
                                    renamingKey = renameKey(
                                        pack,
                                        item.shortcode,
                                    );
                                }}
                                disabled={emoteActionPending !== null}
                                class="px-2 py-1 rounded text-xs text-zam-textMuted hover:text-zam-textPrimary hover:bg-hover disabled:opacity-50"
                            >
                                {t("common.rename")}
                            </button>
                            <button
                                onclick={() => (imageToRemove = { pack, item })}
                                disabled={emoteActionPending ===
                                    `${packKey(pack)}:${item.shortcode}:remove`}
                                class="icon-button p-1"
                                title={t("imagePackEditor.removeImage")}
                            >
                                <X class="w-4 h-4" aria-hidden="true" />
                            </button>
                        {/if}
                    </PackImageRow>
                {/each}
            </div>
        {/each}
        {#if emotePacks.length === 0}<p
                class="text-sm text-zam-textMuted text-center py-4"
            >
                {t("imagePackEditor.noCustomImages")}
            </p>{/if}
    </div>
</div>

{#if imageToRemove}
    {@const { pack, item } = imageToRemove}
    <ConfirmDialog
        danger
        title={t("common.deleteNamed", { name: `:${item.shortcode}:` })}
        message={t("imagePackEditor.removeImageDetail")}
        confirmLabel={t("common.delete")}
        onConfirm={() => void doRemoveEmote(pack, item.shortcode)}
        onClose={() => (imageToRemove = null)}
    />
{/if}

{#if packToDelete}
    {@const pack = packToDelete}
    <ConfirmDialog
        danger
        title={t("common.deleteNamed", { name: pack.name })}
        message={t("imagePackEditor.deletePackDetail")}
        confirmLabel={t("imagePackEditor.deletePack")}
        onConfirm={() => void doDeletePack(pack)}
        onClose={() => (packToDelete = null)}
    />
{/if}

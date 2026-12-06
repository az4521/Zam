<script lang="ts">
    import { t } from "$lib/i18n";
    import {
        addUserEmoji,
        addUserEmote,
        addUserSticker,
        getUserEmojiPack,
        getUserEmotePack,
        getUserStickerPack,
        mxcToHttp,
        removeUserEmoji,
        removeUserEmoteImage,
        removeUserSticker,
        renameUserEmote,
        setUserEmoteUsage,
        uploadContent,
        validateEmojiShortcode,
        type ImageUsage,
    } from "$lib/matrix/client";
    import { X } from "lucide-svelte";
    import { roomsState } from "$lib/stores/rooms.svelte";
    import { showErrorToast } from "$lib/stores/toasts.svelte";
    import RenameInline from "$lib/components/ui/RenameInline.svelte";
    import { normalizeImageShortcodeName } from "$lib/utils/packRename";
    import PackUploadForm from "$lib/components/ui/PackUploadForm.svelte";
    import TelegramImport from "./TelegramImport.svelte";

    type PackKind = "emotes" | "emojis" | "stickers";
    interface Props {
        kind: PackKind;
    }
    interface PackItem {
        shortcode: string;
        mxcUrl: string;
        url: string;
        canEmoji?: boolean;
        canSticker?: boolean;
    }

    let { kind }: Props = $props();
    let items = $state<PackItem[]>([]);
    let uploading = $state(false);
    let pending = $state<string | null>(null);
    let error = $state("");
    // The shortcode whose rename field is open.
    let renamingShortcode = $state<string | null>(null);
    let asEmoji = $state(true);
    let asSticker = $state(false);

    const singular = $derived(
        kind === "emotes"
            ? t("customPackSettings.image")
            : kind === "emojis"
              ? t("common.emoji")
              : t("customPackSettings.sticker"),
    );

    function sort(values: PackItem[]): PackItem[] {
        return [...values].sort((a, b) =>
            a.shortcode.localeCompare(b.shortcode),
        );
    }

    function load() {
        items = sort(
            kind === "emotes"
                ? getUserEmotePack()
                : kind === "emojis"
                  ? getUserEmojiPack()
                  : getUserStickerPack(),
        );
    }

    function usage(emoji: boolean, sticker: boolean): ImageUsage[] {
        return [
            ...(emoji ? (["emoticon"] as ImageUsage[]) : []),
            ...(sticker ? (["sticker"] as ImageUsage[]) : []),
        ];
    }

    // Usage is chosen next to the file; with none picked the file is refused.
    const usageError = $derived(
        kind === "emotes" && usage(asEmoji, asSticker).length === 0
            ? t("customPackSettings.chooseAtLeastOneUsage")
            : "",
    );
    const takenNames = $derived(items.map((item) => item.shortcode));

    /** Upload the picked file and add it under the typed shortcode. */
    async function addFile(file: File, typed: string) {
        const shortcode = normalizeImageShortcodeName(typed);
        const selectedUsage = usage(asEmoji, asSticker);
        const mxcUrl = await uploadContent(file);
        const normalized =
            kind === "emotes"
                ? await addUserEmote(shortcode, mxcUrl, selectedUsage)
                : kind === "emojis"
                  ? await addUserEmoji(shortcode, mxcUrl)
                  : await addUserSticker(shortcode, mxcUrl);
        const url = mxcToHttp(mxcUrl);
        if (url) {
            items = sort([
                ...items.filter((item) => item.shortcode !== normalized),
                {
                    shortcode: normalized,
                    mxcUrl,
                    url,
                    canEmoji: selectedUsage.includes("emoticon"),
                    canSticker: selectedUsage.includes("sticker"),
                },
            ]);
        }
        roomsState.roomsTick++;
    }

    async function remove(item: PackItem) {
        pending = `${item.shortcode}:remove`;
        error = "";
        try {
            if (kind === "emotes") await removeUserEmoteImage(item.shortcode);
            else if (kind === "emojis") await removeUserEmoji(item.shortcode);
            else await removeUserSticker(item.shortcode);
            items = items.filter(
                (existing) => existing.shortcode !== item.shortcode,
            );
            roomsState.roomsTick++;
        } catch (removeError) {
            error =
                (removeError as Error)?.message ??
                t("customPackSettings.failedToRemove", { singular });
        } finally {
            pending = null;
        }
    }

    /** Rename an item. The new name shows at once; a failure restores the old
     *  one and says why. */
    async function saveRename(item: PackItem, typed: string) {
        const next = normalizeImageShortcodeName(typed);
        if (pending !== null) return;
        if (next === item.shortcode) {
            renamingShortcode = null;
            return;
        }
        const problem = validateEmojiShortcode(next);
        if (problem) {
            showErrorToast(problem);
            return;
        }
        if (items.some((other) => other.shortcode === next)) {
            showErrorToast(t("common.nameTaken"));
            return;
        }
        const before = items;
        pending = `${item.shortcode}:rename`;
        items = sort(
            items.map((existing) =>
                existing.shortcode === item.shortcode
                    ? { ...existing, shortcode: next }
                    : existing,
            ),
        );
        renamingShortcode = null;
        try {
            await renameUserEmote(item.shortcode, next);
            roomsState.roomsTick++;
        } catch (renameError) {
            items = before;
            showErrorToast(
                (renameError as Error)?.message ?? t("common.renameFailed"),
            );
        } finally {
            pending = null;
        }
    }

    async function setUsage(
        item: PackItem,
        changed: ImageUsage,
        enabled: boolean,
    ) {
        const next = usage(
            changed === "emoticon" ? enabled : !!item.canEmoji,
            changed === "sticker" ? enabled : !!item.canSticker,
        );
        if (next.length === 0) {
            error = t("customPackSettings.chooseAtLeastOneUsage");
            return;
        }
        pending = `${item.shortcode}:${changed}`;
        error = "";
        try {
            await setUserEmoteUsage(item.shortcode, next);
            items = items.map((existing) =>
                existing.shortcode === item.shortcode
                    ? {
                          ...existing,
                          canEmoji: next.includes("emoticon"),
                          canSticker: next.includes("sticker"),
                      }
                    : existing,
            );
            roomsState.roomsTick++;
        } catch (usageError) {
            error =
                (usageError as Error)?.message ??
                t("customPackSettings.failedToUpdateUsage");
        } finally {
            pending = null;
        }
    }

    $effect(() => {
        void kind;
        load();
    });
</script>

<div class="space-y-4">
    <section class="space-y-2">
        <h3
            class="block text-xs font-semibold text-zam-textMuted uppercase tracking-wide"
        >
            {t("customPackSettings.add", { singular })}
        </h3>
        <PackUploadForm
            kind="image"
            {takenNames}
            nameLabel={t("customPackSettings.shortcode")}
            namePlaceholder={t("customPackSettings.shortcode")}
            bind:uploading
            extraError={usageError}
            onAdd={addFile}
        >
            {#snippet extra()}
                {#if kind === "emotes"}
                    <div
                        class="flex items-center gap-3 px-3 py-2 rounded bg-zam-backgroundTertiary"
                    >
                        <label
                            class="flex items-center gap-1.5 text-xs text-zam-textPrimary"
                            ><input
                                type="checkbox"
                                bind:checked={asEmoji}
                                disabled={uploading}
                            />
                            {t("common.emoji")}</label
                        >
                        <label
                            class="flex items-center gap-1.5 text-xs text-zam-textPrimary"
                            ><input
                                type="checkbox"
                                bind:checked={asSticker}
                                disabled={uploading}
                            />
                            {t("customPackSettings.sticker")}</label
                        >
                    </div>
                {/if}
            {/snippet}
        </PackUploadForm>
    </section>

    {#if kind !== "emojis"}
        <TelegramImport onImported={load} />
    {/if}

    {#if error}<p class="text-sm text-zam-danger">{error}</p>{/if}
    <div class="space-y-1.5">
        {#each items as item (item.shortcode)}
            <div
                class="flex items-center gap-3 p-2 rounded bg-zam-backgroundTertiary"
            >
                <div
                    class="w-12 h-12 rounded bg-zam-backgroundSecondary flex-shrink-0 overflow-hidden flex items-center justify-center"
                >
                    <img
                        src={item.url}
                        alt=""
                        class="max-w-full max-h-full object-contain"
                    />
                </div>
                {#if renamingShortcode === item.shortcode}
                    <RenameInline
                        value={item.shortcode}
                        label={t("common.rename")}
                        busy={pending !== null}
                        onSave={(name) => saveRename(item, name)}
                        onCancel={() => (renamingShortcode = null)}
                    />
                {:else}
                    <div class="flex-1 min-w-0">
                        <p
                            class="text-sm font-medium text-zam-textPrimary truncate"
                        >
                            :{item.shortcode}:
                        </p>
                        <p class="text-xs text-zam-textMuted truncate">
                            {item.mxcUrl}
                        </p>
                    </div>
                {/if}
                {#if kind === "emotes"}
                    <label
                        class="flex items-center gap-1.5 text-xs text-zam-textPrimary"
                        ><input
                            type="checkbox"
                            checked={item.canEmoji}
                            onchange={(event) =>
                                setUsage(
                                    item,
                                    "emoticon",
                                    (event.currentTarget as HTMLInputElement)
                                        .checked,
                                )}
                            disabled={pending === `${item.shortcode}:emoticon`}
                        />
                        {t("common.emoji")}</label
                    >
                    <label
                        class="flex items-center gap-1.5 text-xs text-zam-textPrimary"
                        ><input
                            type="checkbox"
                            checked={item.canSticker}
                            onchange={(event) =>
                                setUsage(
                                    item,
                                    "sticker",
                                    (event.currentTarget as HTMLInputElement)
                                        .checked,
                                )}
                            disabled={pending === `${item.shortcode}:sticker`}
                        />
                        {t("customPackSettings.sticker")}</label
                    >
                {/if}
                <button
                    onclick={() => (renamingShortcode = item.shortcode)}
                    disabled={pending !== null}
                    class="px-2 py-1 rounded text-xs text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover disabled:opacity-50"
                >
                    {t("common.rename")}
                </button>
                <button
                    onclick={() => remove(item)}
                    disabled={pending === `${item.shortcode}:remove`}
                    class="p-1 rounded text-zam-textMuted hover:text-zam-danger hover:bg-zam-messageHover disabled:opacity-50"
                    title={t("customPackSettings.remove", {
                        toLowerCase: singular.toLowerCase(),
                    })}
                >
                    <X size={14} aria-hidden="true" />
                </button>
            </div>
        {/each}
        {#if items.length === 0}
            <p class="text-sm text-zam-textMuted text-center py-4">
                {kind === "emotes"
                    ? t("customPackSettings.noCustomImages")
                    : kind === "emojis"
                      ? t("customPackSettings.noCustomEmojis")
                      : t("customPackSettings.noCustomStickers")}
            </p>
        {/if}
    </div>
</div>

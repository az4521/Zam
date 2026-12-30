<script lang="ts" module>
    import { loadEmojiPicker } from "$lib/components/ui/loadEmojiPicker";
    import { lazyOnce } from "$lib/utils/lazyOnce";
    const loadSticker = lazyOnce(
        () => import("$lib/components/ui/StickerPicker.svelte"),
    );
    const loadGif = lazyOnce(
        () => import("$lib/components/ui/GifPicker.svelte"),
    );

    /** Load the pickers ahead of the first tap. A failed one is retried when
     *  it is opened. */
    export function preloadPickers() {
        for (const load of [loadEmojiPicker, loadSticker, loadGif])
            void load().catch(() => {});
    }
</script>

<script lang="ts">
    import { onMount } from "svelte";
    import type { Room } from "matrix-js-sdk";
    import { Plus } from "lucide-svelte";
    import PickerPlaceholder, {
        type PickerKind,
    } from "$lib/components/ui/PickerPlaceholder.svelte";
    import { t } from "$lib/i18n";
    import {
        getCustomStickerPacks,
        type CustomEmoji,
        type CustomSticker,
    } from "$lib/matrix/client";
    import { ensurePackSheets, sheetImagesOf } from "$lib/matrix/packSheets";
    import { roomsState } from "$lib/stores/rooms.svelte";
    import { prefetchGifs } from "$lib/stores/gifPrefetch";
    import type { PickerSearchBinding } from "$lib/utils/pickerSearch";

    interface Props {
        tab: PickerKind;
        onTab: (tab: PickerKind) => void;
        room: Room | null;
        onEmoji: (emoji: string, opts?: { keepOpen: boolean }) => void;
        onCustomEmoji: (
            emoji: CustomEmoji,
            opts?: { keepOpen: boolean },
        ) => void;
        onSticker: (sticker: CustomSticker) => void;
        onGif: (url: string) => void;
        onGifFile: (file: File) => void;
        onClose: () => void;
        /** Opens the create-emoji / create-sticker dialog for a tab's kind. */
        onCreate?: (kind: "emoji" | "sticker") => void;
    }

    let {
        tab,
        onTab,
        room,
        onEmoji,
        onCustomEmoji,
        onSticker,
        onGif,
        onGifFile,
        onClose,
        onCreate = undefined,
    }: Props = $props();

    const createLabel = $derived(
        tab === "sticker"
            ? t("packImageCreator.createSticker")
            : t("packImageCreator.createEmoji"),
    );

    const TABS: { kind: PickerKind; label: string; placeholder: string }[] = [
        {
            kind: "emoji",
            label: t("common.emoji"),
            placeholder: t("emojiPicker.searchEmoji"),
        },
        {
            kind: "sticker",
            label: t("common.stickers"),
            placeholder: t("stickerPicker.searchStickers"),
        },
        {
            kind: "gif",
            label: t("common.gifs"),
            placeholder: t("gifPicker.searchKlipy"),
        },
    ];

    let search = $state("");
    // Unset while the picker of this tab is still loading.
    let picker = $state.raw<PickerSearchBinding>();
    const placeholder = $derived(
        picker?.placeholder ?? TABS.find((x) => x.kind === tab)!.placeholder,
    );

    function selectTab(next: PickerKind) {
        if (next === tab) return;
        picker = undefined;
        onTab(next);
    }

    // Get the sticker sheets while the emoji are in view. Without them the
    // stickers load one image at a time.
    function prepareStickers() {
        const packs = getCustomStickerPacks(roomsState.activeSpaceId, room);
        ensurePackSheets(
            "sticker",
            packs.map((pack) => sheetImagesOf(pack.stickers)),
        );
    }

    // Rendering a picker blocks the main thread for a moment, and the slide can
    // only start on a free one. So the panel opens with the placeholder, and the
    // picker follows once the slide runs, two frames later.
    let slideStarted = $state(false);
    onMount(() => {
        preloadPickers();
        // Opening the panel is intent: the GIF tab's first page starts loading
        // now, so it is ready if the user switches to it.
        prefetchGifs();
        requestAnimationFrame(() =>
            requestAnimationFrame(() =>
                setTimeout(() => {
                    slideStarted = true;
                    prepareStickers();
                }),
            ),
        );
    });
</script>

<!-- The phone's emoji, sticker and GIF panel. The handle, tabs and search field
     stay mounted; only the part below them depends on the tab. -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
    class="relative w-full pt-[13px] flex flex-col overflow-hidden rounded-t-2xl bg-zam-backgroundSecondary border-t border-zam-divider shadow-2xl"
    style="height: 50vh; height: 50dvh;"
    onkeydown={(e) => {
        if (e.key === "Escape") onClose();
    }}
>
    <div
        class="absolute top-[7px] inset-x-0 mx-auto w-10 h-1 rounded-full bg-zam-divider"
    ></div>
    <div
        role="tablist"
        class="h-[39px] flex-shrink-0 flex border-b border-zam-divider"
    >
        {#each TABS as { kind, label } (kind)}
            <button
                type="button"
                role="tab"
                aria-selected={tab === kind}
                onclick={() => selectTab(kind)}
                class="flex-1 text-sm border-b-2 {tab === kind
                    ? 'font-semibold text-zam-textPrimary border-zam-accent'
                    : 'font-medium text-zam-textMuted border-transparent'}"
                >{label}</button
            >
        {/each}
    </div>
    <div class="h-[54px] flex-shrink-0 px-3 pt-3 pb-2 flex items-center gap-2">
        <input
            type="search"
            enterkeyhint="search"
            bind:value={search}
            {placeholder}
            onkeydown={(e) => picker?.onkeydown(e)}
            role="combobox"
            aria-label={picker?.label ?? placeholder}
            aria-expanded={picker?.hasOptions ?? false}
            aria-controls={picker?.hasOptions ? picker.listboxId : undefined}
            aria-autocomplete="list"
            aria-activedescendant={picker?.activeOptionId}
            class="field min-w-0 flex-1 !h-[34px]"
        />
        {#if onCreate && (tab === "emoji" || tab === "sticker")}
            <button
                type="button"
                onclick={() =>
                    onCreate(tab === "sticker" ? "sticker" : "emoji")}
                title={createLabel}
                aria-label={createLabel}
                class="icon-button flex h-10 w-10 shrink-0 items-center justify-center rounded text-zam-textMuted hover:text-zam-textPrimary"
            >
                <Plus size={20} aria-hidden="true" />
            </button>
        {/if}
    </div>

    {#if !slideStarted}
        <PickerPlaceholder kind={tab} />
    {:else if tab === "emoji"}
        {#await loadEmojiPicker()}
            <PickerPlaceholder kind="emoji" />
        {:then { default: EmojiPicker }}
            <EmojiPicker
                embedded
                bind:search
                bind:searchBinding={picker}
                {room}
                keepOpenEnabled
                onSelect={onEmoji}
                onSelectCustom={onCustomEmoji}
                {onClose}
                onCreate={onCreate && (() => onCreate("emoji"))}
            />
        {/await}
    {:else if tab === "sticker"}
        {#await loadSticker()}
            <PickerPlaceholder kind="sticker" />
        {:then { default: StickerPicker }}
            <StickerPicker
                embedded
                bind:search
                bind:searchBinding={picker}
                roomId={room?.roomId}
                onSelect={onSticker}
                {onClose}
                onCreate={onCreate && (() => onCreate("sticker"))}
            />
        {/await}
    {:else}
        {#await loadGif()}
            <PickerPlaceholder kind="gif" />
        {:then { default: GifPicker }}
            <GifPicker
                embedded
                bind:search
                bind:searchBinding={picker}
                onSelect={onGif}
                onSelectFile={onGifFile}
                {onClose}
            />
        {/await}
    {/if}
</div>

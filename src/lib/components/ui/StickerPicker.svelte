<script lang="ts">
    import { t } from "$lib/i18n";
    import { untrack } from "svelte";
    import {
        STICKER_ATTACHMENT_EVENT_TYPE,
        canSendEventType,
        getCustomStickerPacks,
        getOwnAvatarUrl,
        getRoom,
        type CustomSticker,
    } from "$lib/matrix/client";
    import {
        startStickerDrag,
        stickerDragState,
    } from "$lib/stores/stickerDrag.svelte";
    import { roomsState } from "$lib/stores/rooms.svelte";

    import {
        interfaceState,
        openAppSettingsTab,
    } from "$lib/stores/interface.svelte";
    import { Plus } from "lucide-svelte";
    import { resizeHandle } from "$lib/actions/resizeHandle";
    import { firstCharacter } from "$lib/utils/colors";
    import type { PickerSearchBinding } from "$lib/utils/pickerSearch";
    import { COMPOSER_PICKER_SIZE } from "$lib/utils/pickerSize";
    import { optionId } from "$lib/utils/listboxNavigation";
    import { stickerOptionKeys } from "$lib/utils/pickerOptionKeys";
    import { createPickerGrid } from "$lib/utils/pickerGrid.svelte";
    import { indexRange, type GridSection } from "$lib/utils/virtualGrid";
    import { isImageHealing } from "$lib/stores/mediaAuth.svelte";
    import { pickerThumbUrl } from "$lib/matrix/media";
    import { settleThumb, thumbLoaded } from "$lib/utils/loadedThumbs.svelte";
    import {
        ensurePackSheets,
        sheetImagesOf,
        spriteFor,
    } from "$lib/matrix/packSheets";
    import { packSheetsState } from "$lib/stores/packSheets.svelte";

    interface Props {
        roomId?: string | null;
        onSelect: (sticker: CustomSticker) => void;
        onClose: () => void;
        /** Inside the phone's PickerPanel, which draws the frame, the tabs and
         *  the search field. */
        embedded?: boolean;
        search?: string;
        /** Reported to the panel's search field. */
        searchBinding?: PickerSearchBinding;
        /** Opens the create-sticker dialog. The button shows only when set. */
        onCreate?: () => void;
    }

    let {
        roomId = null,
        onSelect,
        onClose,
        embedded = false,
        search = $bindable(""),
        searchBinding = $bindable(),
        onCreate = undefined,
    }: Props = $props();

    // The picker reads the room's own sticker packs; resolve the live Room
    // from the id so plugin callers (which only hold a roomId string) work.
    const room = $derived(roomId ? getRoom(roomId) : null);
    const canDragStickers = $derived(
        !!roomId &&
            !!room &&
            canSendEventType(room, STICKER_ATTACHMENT_EVENT_TYPE),
    );

    let searchEl: HTMLInputElement | undefined = $state();

    // Unique per mounted instance: the composer can hold a popover picker while
    // the touch drawer holds another, and duplicate DOM ids would silently aim
    // one instance's aria-controls / aria-activedescendant at the other's
    // elements.
    const listId = $props.id();

    $effect(() => {
        if (!interfaceState.isTouchscreen) searchEl?.focus();
    });

    const stickerPacks = $derived(
        getCustomStickerPacks(roomsState.activeSpaceId, room),
    );

    // Sticker sheets for every pack shown, one group per pack in display
    // order. Untracked ensure: sheet state is read only by stickerSprite.
    $effect(() => {
        const packs = stickerPacks.map((p) => sheetImagesOf(p.stickers));
        untrack(() => ensurePackSheets("sticker", packs));
    });

    // Stickers this picker already shows as an <img>. They stay that way until
    // it closes: changing to a sprite when the sheet arrives would make them
    // blink. Read only when the sheets change, so not reactive.
    const drawnImages = new Set<string>();

    /** The pack sprite for a sticker. Reading the tick here is what makes the
     *  grid re-draw when a sheet loads; it runs during render, not in an
     *  effect. */
    function stickerSprite(mxc: string) {
        void packSheetsState.tick;
        return drawnImages.has(mxc) ? null : spriteFor("sticker", mxc);
    }

    const ownAvatarUrl = $derived(getOwnAvatarUrl());

    const searchResults = $derived(
        search
            ? stickerPacks.flatMap((p) =>
                  p.stickers.filter((s) =>
                      s.shortcode.toLowerCase().includes(search.toLowerCase()),
                  ),
              )
            : [],
    );

    // Flat ordered list for keyboard navigation
    const flatItems = $derived.by((): CustomSticker[] => {
        if (search) return searchResults;
        return stickerPacks.flatMap((p) => p.stickers);
    });

    // Identity of every option, in render order — the anchor's key list.
    const activeKeys = $derived(stickerOptionKeys(flatItems));

    // Start index of each section in the flat list (non-search mode only)
    const sectionOffsets = $derived.by((): Map<string, number> => {
        const offsets = new Map<string, number>();
        if (search) {
            offsets.set("search", 0);
            return offsets;
        }
        let offset = 0;
        for (const pack of stickerPacks) {
            offsets.set(pack.id, offset);
            offset += pack.stickers.length;
        }
        return offsets;
    });

    // True exactly when the box below is really rendering options. The three
    // claims that a popup exists -- the container's `listbox` role and the
    // combobox's aria-expanded / aria-controls -- all read this one value, so
    // they cannot drift apart. It subsumes the old `stickerPacks.length > 0`
    // test (no packs means no stickers) and additionally covers a search that
    // matches nothing, where the container used to keep claiming to be a
    // listbox around a lone "No results" paragraph.
    const hasOptions = $derived(flatItems.length > 0);

    // Stickers are drawn at most 56px (w-14); 192 covers a 3x screen without
    // fetching every original.
    const STICKER_THUMB_PX = 192;

    const sections = $derived.by((): GridSection[] => {
        if (search)
            return [
                {
                    id: "search",
                    label: null,
                    start: 0,
                    count: searchResults.length,
                },
            ];
        return stickerPacks.map((p) => ({
            id: p.id,
            label: p.id === "user" ? t("stickerPicker.myStickers2") : p.name,
            start: sectionOffsets.get(p.id) ?? 0,
            count: p.stickers.length,
        }));
    });

    // Fits as many ~68px cells as the width allows.
    const grid = createPickerGrid({
        listId,
        minimumCellSize: 72,
        minimumColumns: 4,
        search: () => search,
        clearSearch: () => (search = ""),
        firstTabId: () => stickerPacks[0]?.id,
        sections: () => sections,
        optionKeys: () => activeKeys,
        select: (index) => pick(flatItems[index]),
    });

    function pick(sticker: CustomSticker) {
        onSelect(sticker);
        onClose();
    }

    let suppressNextClick = false;
    let cancelPendingDrag: (() => void) | null = null;

    $effect(() => () => {
        cancelPendingDrag?.();
        cancelPendingDrag = null;
    });

    // A blocking touchmove listener has to exist when the touch starts:
    // Chrome decides at touchstart whether it may scroll without asking the
    // page, so the drag's own listeners (added after the hold) come too late
    // to stop the pan that fires pointercancel. Svelte's ontouchmove is
    // passive, hence addEventListener.
    $effect(() => {
        const el = grid.scrollElement;
        if (!el) return;
        const onTouchMove = (e: TouchEvent) => {
            if (stickerDragState.active && e.cancelable) e.preventDefault();
        };
        el.addEventListener("touchmove", onTouchMove, { passive: false });
        return () => el.removeEventListener("touchmove", onTouchMove);
    });

    function handleStickerClick(sticker: CustomSticker) {
        if (suppressNextClick) {
            suppressNextClick = false;
            return;
        }
        pick(sticker);
    }

    function onStickerPointerDown(e: PointerEvent, sticker: CustomSticker) {
        if (!canDragStickers || !roomId || e.button !== 0) return;
        cancelPendingDrag?.();
        suppressNextClick = false;

        const pointerId = e.pointerId;
        const pointerType = e.pointerType;
        const touchTarget = e.target;
        const startX = e.clientX;
        const startY = e.clientY;
        let lastX = startX;
        let lastY = startY;
        let holdTimer: ReturnType<typeof setTimeout> | null = null;

        const cleanup = () => {
            if (holdTimer !== null) {
                clearTimeout(holdTimer);
                holdTimer = null;
            }
            window.removeEventListener("pointermove", onMove);
            window.removeEventListener("pointerup", onEnd);
            window.removeEventListener("pointercancel", onEnd);
            if (cancelPendingDrag === cleanup) cancelPendingDrag = null;
        };

        const engageDrag = () => {
            cleanup();
            suppressNextClick = true;
            if (pointerType === "touch" && typeof navigator !== "undefined") {
                navigator.vibrate?.(15);
            }
            startStickerDrag({
                roomId,
                sticker,
                pointerId,
                pointerType,
                clientX: lastX,
                clientY: lastY,
                touchTarget: pointerType === "touch" ? touchTarget : null,
            });
            onClose();
        };

        const onMove = (mv: PointerEvent) => {
            if (mv.pointerId !== pointerId) return;
            lastX = mv.clientX;
            lastY = mv.clientY;
            const dist = Math.hypot(lastX - startX, lastY - startY);
            if (pointerType === "touch") {
                if (dist > 10) cleanup();
            } else if (dist >= 8) {
                engageDrag();
            }
        };

        const onEnd = (ev: PointerEvent) => {
            if (ev.pointerId !== pointerId) return;
            cleanup();
        };

        cancelPendingDrag = cleanup;
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onEnd);
        window.addEventListener("pointercancel", onEnd);

        if (pointerType === "touch") {
            holdTimer = setTimeout(engageDrag, 260);
        }
    }

    // Close first: the picker's close clears its own slot, and opening the
    // settings modal before that would let the close tear the modal down.
    function openEmoteSettings() {
        onClose();
        openAppSettingsTab("emotes");
    }

    function onKeydown(e: KeyboardEvent) {
        if (e.key === "Escape") {
            onClose();
            return;
        }
        // Ctrl+E/S/G picker switching is handled globally in +page.svelte.
    }

    $effect(() => {
        searchBinding = {
            placeholder: t("stickerPicker.searchStickers"),
            label: t("stickerPicker.searchStickers2"),
            hasOptions,
            listboxId: `${listId}-listbox`,
            activeOptionId: grid.activeOptionId,
            onkeydown: grid.onSearchKeydown,
        };
    });

    const dragTip = $derived(
        interfaceState.isTouchscreen
            ? t("stickerAttachment.pickerDragTipTouch")
            : t("stickerAttachment.pickerDragTip"),
    );
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
    class="relative flex flex-col {embedded
        ? 'flex-1 min-h-0'
        : `bg-zam-backgroundSecondary border border-zam-divider shadow-2xl ${
              interfaceState.isTouchscreen
                  ? 'w-full rounded-t-2xl'
                  : 'rounded-lg'
          }`}"
    style={interfaceState.isTouchscreen && !embedded
        ? "height: 50vh; height: 50dvh;"
        : undefined}
    onkeydown={onKeydown}
>
    {#if !interfaceState.isTouchscreen}
        <button
            type="button"
            use:resizeHandle={COMPOSER_PICKER_SIZE}
            class="icon-button absolute top-0 start-0 z-20 w-4 h-4 cursor-nwse-resize mirror:cursor-nesw-resize opacity-40 hover:opacity-100 focus-visible:opacity-100 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-zam-accent"
            title={t("common.dragOrUseArrowKeysTo")}
            aria-label={t("common.resizePicker")}
        >
            <svg
                viewBox="0 0 16 16"
                fill="currentColor"
                class="w-4 h-4 mirror:-scale-x-100"
            >
                <path d="M2 2h5v1.5H3.5V7H2V2z" />
            </svg>
        </button>
    {/if}
    {#if !embedded}
        <!-- Search -->
        <div class="px-3 pt-3 pb-2 flex-shrink-0">
            <div class="flex items-center gap-2">
                <input
                    bind:this={searchEl}
                    type="text"
                    enterkeyhint="search"
                    bind:value={search}
                    placeholder={t("stickerPicker.searchStickers")}
                    onkeydown={grid.onSearchKeydown}
                    role="combobox"
                    aria-label={t("stickerPicker.searchStickers2")}
                    aria-expanded={hasOptions}
                    aria-controls={hasOptions ? `${listId}-listbox` : undefined}
                    aria-autocomplete="list"
                    aria-activedescendant={grid.activeOptionId}
                    class="search-input min-w-0 flex-1 bg-zam-backgroundTertiary text-zam-textPrimary placeholder-zam-textMuted text-sm rounded px-3 py-1.5 outline-none border border-transparent"
                />
                {#if onCreate}
                    <button
                        type="button"
                        onclick={onCreate}
                        title={t("packImageCreator.createSticker")}
                        aria-label={t("packImageCreator.createSticker")}
                        class="icon-button flex h-8 w-8 shrink-0 items-center justify-center rounded text-zam-textMuted hover:text-zam-textPrimary touch:h-10 touch:w-10"
                    >
                        <Plus size={18} aria-hidden="true" />
                    </button>
                {/if}
            </div>
            {#if canDragStickers && stickerPacks.length > 0}
                <p class="mt-1 px-0.5 text-[11px] text-zam-textMuted truncate">
                    {dragTip}
                </p>
            {/if}
        </div>
    {/if}

    {#if stickerPacks.length === 0}
        <!-- flex-1 so the empty state centres in the now fixed-height touch
             drawer instead of hugging the top of a half-empty box. -->
        <div
            class="flex-1 flex flex-col items-center justify-center gap-3 text-center py-8 px-4"
        >
            <p class="text-zam-textMuted text-sm">
                {t("stickerPicker.noStickerPacksAvailable")}
            </p>
            {#if onCreate}
                <button
                    type="button"
                    onclick={onCreate}
                    class="bg-zam-accent text-white text-sm font-medium px-3 py-1.5 rounded hover:bg-zam-accentHover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zam-accent"
                >
                    {t("packImageCreator.createSticker")}
                </button>
                <button
                    type="button"
                    onclick={openEmoteSettings}
                    class="button button-small button-secondary"
                >
                    {t("stickerPicker.openEmoteSettings")}
                </button>
            {:else}
                <button
                    type="button"
                    onclick={openEmoteSettings}
                    class="bg-zam-accent text-white text-sm font-medium px-3 py-1.5 rounded hover:bg-zam-accentHover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zam-accent"
                >
                    {t("stickerPicker.openEmoteSettings")}
                </button>
            {/if}
        </div>
    {:else}
        <!-- Tab bar. Stays while searching, so the grid does not move. -->
        <div
            bind:this={grid.tabBarElement}
            class="flex items-center gap-0.5 h-9 px-2 pb-1 flex-shrink-0 overflow-x-auto overflow-y-hidden scrollbar-hide"
        >
            {#each stickerPacks as pack (pack.id)}
                <button
                    data-tabid={pack.id}
                    onclick={() => grid.scrollToSection(pack.id)}
                    title={pack.name}
                    class="flex-shrink-0 p-1.5 rounded transition-colors"
                    class:bg-zam-messageHover={!search &&
                        grid.activeTab === pack.id}
                    class:opacity-40={!!search || grid.activeTab !== pack.id}
                >
                    {#if pack.id === "user" && ownAvatarUrl}
                        <img
                            src={ownAvatarUrl}
                            alt={t("stickerPicker.myStickers")}
                            class="w-5 h-5 rounded-full object-cover"
                        />
                    {:else if pack.id === "user"}
                        <svg
                            class="w-5 h-5 text-zam-textPrimary"
                            fill="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path
                                d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z"
                            />
                        </svg>
                    {:else if pack.avatarUrl}
                        <img
                            src={pack.avatarUrl}
                            alt={pack.name}
                            class="w-5 h-5 rounded-full object-cover"
                        />
                    {:else}
                        <span
                            class="w-5 h-5 rounded-full bg-zam-accent flex items-center justify-center text-white text-xs font-bold"
                        >
                            {firstCharacter(pack.name)}
                        </span>
                    {/if}
                </button>
            {/each}
        </div>

        <!-- Scrollable area. One listbox owns every pack: `role="group"` is a
             legal child of a listbox, so the grids stay one navigable list
             instead of several listboxes the virtual cursor could not cross.
             The whole box only exists when there are packs, and it carries the
             role only while it holds options -- a search that matches nothing
             leaves a plain div, so its "No results" line reads as a paragraph
             in the page rather than a stray non-`option` listbox child. The
             combobox's aria-controls is gated on the same value, so it can
             neither dangle nor point at an element that has stopped being a
             listbox. -->
        <div
            bind:this={grid.scrollElement}
            onscroll={grid.onScroll}
            id="{listId}-listbox"
            role={hasOptions ? "listbox" : undefined}
            aria-label={hasOptions ? t("common.stickers") : undefined}
            class="relative flex-1 overflow-y-auto [scrollbar-gutter:stable] min-h-0 px-2 pb-2"
        >
            {#if search && !hasOptions}
                <p class="text-center text-zam-textMuted text-sm py-8">
                    {t("common.noResults")}
                </p>
            {/if}
            <div class="relative" style="height: {grid.totalHeight}px">
                {#each grid.visibleRows as row (row.key)}
                    {#if row.kind === "header"}
                        <p
                            data-section={row.sectionId}
                            class="absolute inset-x-0 overflow-hidden whitespace-nowrap text-ellipsis text-xs font-semibold text-zam-textMuted uppercase tracking-wide px-1 pt-2 pb-1"
                            style="top: {row.top}px; height: {row.h}px"
                        >
                            {row.label}
                        </p>
                    {:else}
                        <div
                            class="absolute inset-x-0 grid gap-y-1 justify-between"
                            style="top: {row.top}px; height: {grid.cellSize}px; grid-template-columns: repeat({grid.columns}, {grid.cellSize}px)"
                        >
                            {#each indexRange(row.start, row.end) as idx (idx)}
                                {@const s = flatItems[idx]}
                                {@const thumb =
                                    pickerThumbUrl(
                                        s.mxcUrl,
                                        STICKER_THUMB_PX,
                                    ) ?? s.url}
                                {@const sprite = stickerSprite(s.mxcUrl)}
                                <button
                                    data-item-index={idx}
                                    draggable={false}
                                    onclick={() => handleStickerClick(s)}
                                    onpointerdown={(e) =>
                                        onStickerPointerDown(e, s)}
                                    title={s.shortcode}
                                    id={optionId(listId, idx)}
                                    role="option"
                                    aria-selected={grid.activeIndex === idx}
                                    aria-label={s.shortcode}
                                    aria-setsize={flatItems.length}
                                    aria-posinset={idx + 1}
                                    tabindex="-1"
                                    class="p-1 rounded hover:bg-hover transition-colors flex items-center justify-center select-none [-webkit-touch-callout:none]"
                                    style="height: {grid.cellSize}px"
                                    class:ring-2={grid.activeIndex === idx}
                                    class:ring-zam-accent={grid.activeIndex ===
                                        idx}
                                >
                                    {#if sprite && !sprite.animated}
                                        <span
                                            class="block w-full h-full max-w-14 max-h-14"
                                            style={sprite.style}
                                            role="img"
                                            aria-label={s.shortcode}
                                        ></span>
                                    {:else}
                                        <span
                                            class="relative block w-full h-full max-w-14 max-h-14"
                                        >
                                            <!-- An animated sprite is a poster under the live image. -->
                                            <img
                                                src={thumb}
                                                alt={s.shortcode}
                                                draggable={false}
                                                onload={() => {
                                                    settleThumb(thumb);
                                                    drawnImages.add(s.mxcUrl);
                                                }}
                                                onerror={(e) => {
                                                    // Still being re-fetched with the token: keep the poster, not a broken glyph.
                                                    if (
                                                        !isImageHealing(
                                                            e.currentTarget,
                                                        )
                                                    )
                                                        settleThumb(thumb);
                                                }}
                                                class="relative w-full h-full object-contain transition-opacity duration-200"
                                                style={thumbLoaded(thumb)
                                                    ? undefined
                                                    : sprite?.style}
                                                class:opacity-0={!sprite &&
                                                    !thumbLoaded(thumb)}
                                                decoding="async"
                                            />
                                        </span>
                                    {/if}
                                </button>
                            {/each}
                        </div>
                    {/if}
                {/each}
            </div>
        </div>
        {#if embedded && canDragStickers}
            <p
                class="px-3 py-1.5 flex-shrink-0 border-t border-zam-divider text-[10px] text-zam-textMuted truncate"
            >
                {dragTip}
            </p>
        {/if}
    {/if}
</div>

<style>
    .search-input:focus {
        outline: none;
        border-color: rgb(var(--zam-accent-rgb) / 0.3);
    }
</style>

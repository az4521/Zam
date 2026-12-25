<script lang="ts">
    import { t } from "$lib/i18n";
    import { tick, untrack } from "svelte";
    import { SvelteSet } from "svelte/reactivity";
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
    import { resizeHandle } from "$lib/actions/resizeHandle";
    import type { PickerSearchBinding } from "$lib/utils/pickerSearch";
    import { COMPOSER_PICKER_SIZE } from "$lib/utils/pickerSize";
    import { scrollBehavior } from "$lib/utils/motionPreference";
    import { nextActiveIndex, optionId } from "$lib/utils/listboxNavigation";
    import { anchoredActiveIndex } from "$lib/utils/listboxAnchor";
    import { stickerOptionKeys } from "$lib/utils/pickerOptionKeys";
    import {
        buildGridLayout,
        visibleRowRange,
        rowAt,
        scrollTopToReveal,
        indexRange,
        type GridSection,
    } from "$lib/utils/virtualGrid";
    import { isImageHealing } from "$lib/stores/mediaAuth.svelte";
    import { pickerThumbUrl } from "$lib/matrix/media";
    import { EMOJI_THUMB_SIZE } from "$lib/utils/pickerThumbCache";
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
    }

    let {
        roomId = null,
        onSelect,
        onClose,
        embedded = false,
        search = $bindable(""),
        searchBinding = $bindable(),
    }: Props = $props();

    // The picker reads the room's own sticker packs; resolve the live Room
    // from the id so plugin callers (which only hold a roomId string) work.
    const room = $derived(roomId ? getRoom(roomId) : null);
    const canDragStickers = $derived(
        !!roomId &&
            !!room &&
            canSendEventType(room, STICKER_ATTACHMENT_EVENT_TYPE),
    );

    let activeTab = $state("");
    let scrollEl: HTMLDivElement | undefined = $state();
    let tabBarEl: HTMLDivElement | undefined = $state();
    let searchEl: HTMLInputElement | undefined = $state();
    let selectedIndex = $state(-1);
    // The identity of the option `selectedIndex` was placed on. See
    // `moveCursor` below and utils/listboxAnchor.ts for why an index alone is
    // not enough.
    let selectedKey = $state<string | null>(null);

    // Unique per mounted instance: the composer can hold a popover picker while
    // the touch drawer holds another, and duplicate DOM ids would silently aim
    // one instance's aria-controls / aria-activedescendant at the other's
    // elements.
    const listId = $props.id();

    // Responsive columns: fit as many ~68px cells as the width allows, so
    // widening the panel shows MORE stickers instead of spreading 4 apart.
    const CELL = 68;
    let cols = $state(4);
    // The grid is virtualized like EmojiPicker's (utils/virtualGrid.ts): only
    // rows near the viewport are in the DOM, positioned from these measurements.
    let gridWidth = $state(0);
    let viewHeight = $state(0);
    let scrollTop = $state(0);
    $effect(() => {
        if (!scrollEl) return;
        const measure = () => {
            const w = scrollEl!.clientWidth - 16; // minus the px-2 padding
            if (w > 0) {
                gridWidth = w;
                cols = Math.max(4, Math.floor(w / CELL));
            }
            viewHeight = scrollEl!.clientHeight;
        };
        measure();
        const ro = new ResizeObserver(measure);
        ro.observe(scrollEl);
        return () => ro.disconnect();
    });

    $effect(() => {
        if (!interfaceState.isTouchscreen) searchEl?.focus();
    });

    $effect(() => {
        if (!activeTab || !tabBarEl) return;
        const btn = tabBarEl.querySelector<HTMLElement>(
            `[data-tabid="${activeTab}"]`,
        );
        btn?.scrollIntoView({
            behavior: scrollBehavior(),
            inline: "nearest",
            block: "nearest",
        });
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

    /** The pack sprite for a sticker. Reading the tick here is what makes the
     *  grid re-draw when a sheet loads; it runs during render, not in an
     *  effect. */
    function stickerSprite(mxc: string) {
        void packSheetsState.tick;
        return spriteFor("sticker", mxc);
    }

    const ownAvatarUrl = $derived(getOwnAvatarUrl());

    $effect(() => {
        if (!activeTab && stickerPacks.length > 0)
            activeTab = stickerPacks[0].id;
    });

    const searchResults = $derived(
        search
            ? stickerPacks.flatMap((p) =>
                  p.stickers.filter((s) =>
                      s.shortcode.toLowerCase().includes(search.toLowerCase()),
                  ),
              )
            : [],
    );

    // Reset selection, and go back to the top, when search changes
    $effect(() => {
        search; // track
        moveCursor(-1);
        untrack(() => {
            if (scrollEl) scrollEl.scrollTop = 0;
            scrollTop = 0;
        });
    });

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

    // The cursor, but only while the option it was placed on is still sitting
    // at that index.
    //
    // A clamp alone rescues a cursor that has fallen OUT of range, which is all
    // a list needs if it only ever shrinks. It cannot see the same list
    // rewritten *within* range: if a sync INSERTS a sticker at the front of a
    // pack, index 12 is still a real option, so aria-activedescendant goes on
    // naming `…-option-12` -- an unchanged reference, so nothing is
    // re-announced -- while aria-selected has quietly slid to a different
    // sticker and Enter sends it. Anchoring on the sticker's identity makes
    // that read as "nothing active" instead, which bounces the cursor to the
    // top of the list on the next arrow key and never sends a stranger.
    //
    // This only holds while EVERY write to `selectedIndex` goes through
    // `moveCursor`, which records the identity next to the index. A missed
    // assignment site leaves a stale key beside a fresh index, which reads as
    // "nothing active": Left, Right, Home, End and Enter all no-op, and the
    // next ArrowDown re-enters at 0, yanking whoever was mid-navigation back
    // to the top of the list. The next `moveCursor` re-keys, so it does heal
    // -- but it heals silently, and no other test in the suite can see it,
    // which is why `pickerCursorFunnel.test.ts` reads this file and fails if
    // a second assignment appears.
    const activeIndex = $derived(
        anchoredActiveIndex(selectedIndex, selectedKey, activeKeys),
    );

    // True exactly when the box below is really rendering options. The three
    // claims that a popup exists -- the container's `listbox` role and the
    // combobox's aria-expanded / aria-controls -- all read this one value, so
    // they cannot drift apart. It subsumes the old `stickerPacks.length > 0`
    // test (no packs means no stickers) and additionally covers a search that
    // matches nothing, where the container used to keep claiming to be a
    // listbox around a lone "No results" paragraph.
    const hasOptions = $derived(flatItems.length > 0);

    // ---- Virtualized layout (utils/virtualGrid.ts) ---------------------------
    const GAP = 4; // gap-1, between cells and between rows
    const HEADER_H = 28; // text-xs line (16) + pt-2 (8) + pb-1 (4)
    const SECTION_GAP = 8; // mb-2 under each pack's grid
    const OVERSCAN = 400; // px rendered above and below the viewport
    // Stickers are drawn at most 56px (w-14); 192 covers a 3x screen without
    // fetching every original.
    const STICKER_THUMB_PX = 192;

    const cellSize = $derived(
        gridWidth > 0 ? (gridWidth - GAP * (cols - 1)) / cols : 0,
    );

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

    const layout = $derived(
        buildGridLayout(sections, flatItems.length, {
            cols,
            cellSize,
            gap: GAP,
            headerHeight: HEADER_H,
            sectionGap: SECTION_GAP,
        }),
    );
    const visibleRange = $derived(
        visibleRowRange(layout.rows, scrollTop, viewHeight, OVERSCAN),
    );
    const visibleRows = $derived(
        layout.rows.slice(visibleRange.from, visibleRange.to),
    );

    // aria-activedescendant may only name an element that is really in the DOM.
    // A selected sticker outside the rendered window has no option element, so
    // report nothing active until the effect below scrolls it into view -- one
    // scroll event later -- rather than emit a dangling reference.
    const activeOptionId = $derived.by(() => {
        if (activeIndex < 0 || activeIndex >= layout.itemRow.length)
            return undefined;
        const r = layout.itemRow[activeIndex];
        if (r < visibleRange.from || r >= visibleRange.to) return undefined;
        return optionId(listId, activeIndex);
    });

    // Scroll the selected sticker into view and follow it with the active tab.
    // Only `activeIndex` is tracked: reading `activeTab` or the scroll position
    // here would re-run this on every scroll and yank the view back.
    $effect(() => {
        const idx = activeIndex;
        untrack(() => {
            if (idx < 0 || idx >= flatItems.length) return;
            const row = layout.rows[layout.itemRow[idx]];
            if (!row) return;
            if (!search && activeTab !== row.sectionId)
                activeTab = row.sectionId;
            if (!scrollEl) return;
            const next = scrollTopToReveal(
                row,
                scrollEl.scrollTop,
                scrollEl.clientHeight,
            );
            if (next !== null) scrollEl.scrollTop = next;
        });
    });

    async function scrollToSection(id: string) {
        // The packs come back once the search is gone.
        if (search) {
            search = "";
            await tick();
        }
        activeTab = id;
        if (!scrollEl) return;
        const row = layout.rows.find((r) => r.sectionId === id);
        if (row)
            scrollEl.scrollTo({
                top: row.top,
                behavior: scrollBehavior(),
            });
    }

    function onScroll() {
        if (!scrollEl) return;
        scrollTop = scrollEl.scrollTop;
        if (search) return;
        const row = layout.rows[rowAt(layout.rows, scrollTop + 8)];
        if (row && row.sectionId !== activeTab) activeTab = row.sectionId;
    }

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
        const el = scrollEl;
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

    // Thumbnails whose full image has loaded (or failed, so the broken image
    // shows as it did before). Until a URL is in here its 16px placeholder
    // stays behind it.
    const loadedThumbs = new SvelteSet<string>();
    function settleThumb(url: string) {
        loadedThumbs.add(url);
    }

    function onKeydown(e: KeyboardEvent) {
        if (e.key === "Escape") {
            onClose();
            return;
        }
        // Ctrl+E/S/G picker switching is handled globally in +page.svelte.
    }

    /** The ONLY place `selectedIndex` may be assigned. See `activeIndex`.
     *
     *  Reads the `activeKeys` `$derived`, so this belongs in event handlers: a
     *  `next >= 0` call from inside a tracked `$effect` would silently give
     *  that effect `activeKeys -> flatItems -> search` as dependencies. (The
     *  search-reset effect gets away with it only because `-1` short-circuits
     *  the read.) Wrap in `untrack` if an effect ever genuinely needs this. */
    function moveCursor(next: number) {
        selectedIndex = next;
        selectedKey = next >= 0 ? (activeKeys[next] ?? null) : null;
    }

    function onSearchKeydown(e: KeyboardEvent) {
        if (e.key === "ArrowDown") {
            e.preventDefault();
            if (activeIndex === -1) {
                if (flatItems.length > 0) moveCursor(0);
            } else {
                moveCursor(Math.min(activeIndex + cols, flatItems.length - 1));
            }
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            if (activeIndex < cols) {
                moveCursor(-1);
            } else {
                moveCursor(activeIndex - cols);
            }
        } else if (e.key === "ArrowRight" && activeIndex >= 0) {
            // A step of one along the flat list is exactly a listbox's
            // ArrowDown, so the horizontal keys borrow that arithmetic --
            // with `loop: false`, because walking off the last sticker has
            // always stopped there rather than wrapping to the first.
            e.preventDefault();
            moveCursor(
                nextActiveIndex(activeIndex, flatItems.length, "ArrowDown", {
                    loop: false,
                }),
            );
        } else if (e.key === "ArrowLeft" && activeIndex >= 0) {
            e.preventDefault();
            moveCursor(
                nextActiveIndex(activeIndex, flatItems.length, "ArrowUp", {
                    loop: false,
                }),
            );
        } else if ((e.key === "Home" || e.key === "End") && activeIndex >= 0) {
            // Only once the user is actually navigating the grid: this is an
            // editable text field, so with nothing selected Home/End still
            // belong to the caret and hijacking them would strand it mid-word.
            e.preventDefault();
            moveCursor(nextActiveIndex(activeIndex, flatItems.length, e.key));
        } else if (e.key === "Enter" && activeIndex >= 0) {
            // `activeIndex`, like every branch above: a raw `selectedIndex`
            // left past the end by a shrinking pack reads `undefined` here, so
            // Enter would silently do nothing on a cursor the ARIA had already
            // reported as gone.
            e.preventDefault();
            const sticker = flatItems[activeIndex];
            if (sticker) pick(sticker);
        }
    }

    $effect(() => {
        searchBinding = {
            placeholder: t("stickerPicker.searchStickers"),
            label: t("stickerPicker.searchStickers2"),
            hasOptions,
            listboxId: `${listId}-listbox`,
            activeOptionId,
            onkeydown: onSearchKeydown,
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
                  ? 'w-full rounded-t-xl'
                  : 'rounded-xl'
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
            class="absolute top-0 start-0 z-20 w-4 h-4 cursor-nwse-resize mirror:cursor-nesw-resize text-zam-textMuted opacity-40 hover:opacity-100 focus-visible:opacity-100 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-zam-accent"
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
            <input
                bind:this={searchEl}
                type="text"
                enterkeyhint="search"
                bind:value={search}
                placeholder={t("stickerPicker.searchStickers")}
                onkeydown={onSearchKeydown}
                role="combobox"
                aria-label={t("stickerPicker.searchStickers2")}
                aria-expanded={hasOptions}
                aria-controls={hasOptions ? `${listId}-listbox` : undefined}
                aria-autocomplete="list"
                aria-activedescendant={activeOptionId}
                class="search-input w-full bg-zam-raised text-zam-textPrimary placeholder-zam-textMuted text-sm rounded px-3 py-1.5 outline-none border border-transparent"
            />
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
            <button
                type="button"
                onclick={openEmoteSettings}
                class="bg-zam-accent text-white text-sm font-medium px-3 py-1.5 rounded-lg hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zam-accent"
            >
                {t("stickerPicker.openEmoteSettings")}
            </button>
        </div>
    {:else}
        <!-- Tab bar. Stays while searching, so the grid does not move. -->
        <div
            bind:this={tabBarEl}
            class="flex items-center gap-0.5 h-9 px-2 pb-1 flex-shrink-0 overflow-x-auto"
            style="scrollbar-width: none;"
        >
            {#each stickerPacks as pack (pack.id)}
                <button
                    data-tabid={pack.id}
                    onclick={() => scrollToSection(pack.id)}
                    title={pack.name}
                    class="flex-shrink-0 p-1.5 rounded transition-colors"
                    class:bg-zam-messageHover={!search && activeTab === pack.id}
                    class:opacity-40={!!search || activeTab !== pack.id}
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
                            {pack.name[0]?.toUpperCase() ?? "?"}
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
            bind:this={scrollEl}
            onscroll={onScroll}
            id="{listId}-listbox"
            role={hasOptions ? "listbox" : undefined}
            aria-label={hasOptions ? t("common.stickers") : undefined}
            class="relative flex-1 overflow-y-auto min-h-0 px-2 pb-2"
        >
            {#if search && !hasOptions}
                <p class="text-center text-zam-textMuted text-sm py-8">
                    {t("common.noResults")}
                </p>
            {/if}
            <div class="relative" style="height: {layout.total}px">
                {#each visibleRows as row (row.key)}
                    {#if row.kind === "header"}
                        <p
                            data-section={row.sectionId}
                            class="absolute inset-x-0 overflow-hidden whitespace-nowrap text-ellipsis text-xs font-semibold text-zam-textMuted uppercase tracking-wide px-1 pt-2 pb-1"
                            style="top: {row.top}px; height: {HEADER_H}px"
                        >
                            {row.label}
                        </p>
                    {:else}
                        <div
                            class="absolute inset-x-0 grid gap-1"
                            style="top: {row.top}px; height: {cellSize}px; grid-template-columns: repeat({cols}, minmax(0, 1fr))"
                        >
                            {#each indexRange(row.start, row.end) as idx (idx)}
                                {@const s = flatItems[idx]}
                                {@const thumb =
                                    pickerThumbUrl(
                                        s.mxcUrl,
                                        STICKER_THUMB_PX,
                                    ) ?? s.url}
                                {@const lqip = pickerThumbUrl(
                                    s.mxcUrl,
                                    EMOJI_THUMB_SIZE,
                                )}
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
                                    aria-selected={activeIndex === idx}
                                    aria-label={s.shortcode}
                                    aria-setsize={flatItems.length}
                                    aria-posinset={idx + 1}
                                    tabindex="-1"
                                    class="p-1 rounded hover:bg-zam-messageHover transition-colors flex items-center justify-center select-none [-webkit-touch-callout:none]"
                                    style="height: {cellSize}px"
                                    class:ring-2={activeIndex === idx}
                                    class:ring-zam-accent={activeIndex === idx}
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
                                            {#if !sprite && lqip && !loadedThumbs.has(thumb)}
                                                <img
                                                    src={lqip}
                                                    alt=""
                                                    draggable={false}
                                                    aria-hidden="true"
                                                    class="absolute inset-0 w-full h-full object-cover blur-md scale-110"
                                                    decoding="async"
                                                />
                                            {/if}
                                            <!-- An animated sprite is a poster under the live image. -->
                                            <img
                                                src={thumb}
                                                alt={s.shortcode}
                                                draggable={false}
                                                onload={() =>
                                                    settleThumb(thumb)}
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
                                                style={loadedThumbs.has(thumb)
                                                    ? undefined
                                                    : sprite?.style}
                                                class:opacity-0={!sprite &&
                                                    !loadedThumbs.has(thumb)}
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

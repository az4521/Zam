<script lang="ts">
    import { renderPlainTextWithTwemoji } from "$lib/utils/twemojiText";
    import { t } from "$lib/i18n";
    import { untrack } from "svelte";
    import type { Room } from "matrix-js-sdk";
    import { scale } from "svelte/transition";
    import Avatar from "$lib/components/ui/Avatar.svelte";
    import BottomSheet from "$lib/components/ui/BottomSheet.svelte";
    import Portal from "$lib/components/ui/Portal.svelte";
    import StickerAttachmentImage from "$lib/components/messages/StickerAttachmentImage.svelte";
    import { focusTrap } from "$lib/actions/focusTrap";
    import {
        STICKER_ATTACHMENT_EVENT_TYPE,
        canSendEventType,
        getMemberAvatar,
        getMemberName,
        getMyPowerLevel,
        getRoomPowerLevels,
        mxcToHttp,
        removeStickerAttachment,
        type CustomSticker,
        type StickerAttachment,
    } from "$lib/matrix/client";
    import { auth } from "$lib/stores/auth.svelte";
    import {
        clearModalIfOwner,
        closeModal,
        interfaceState,
        openModal,
    } from "$lib/stores/interface.svelte";
    import { roomsState } from "$lib/stores/rooms.svelte";
    import {
        isRecentlyLandedSticker,
        isStickerHiddenForMove,
        startStickerDrag,
    } from "$lib/stores/stickerDrag.svelte";
    import { showErrorToast } from "$lib/stores/toasts.svelte";
    import {
        hiddenStickerSenderIds,
        hideStickerSenderWithUndo,
    } from "$lib/stores/hiddenStickerSenders.svelte";
    import { filterHiddenStickers } from "$lib/utils/hiddenStickerSenders";
    import { matrixErrorMessage } from "$lib/utils/knock";
    import { onIosDevice } from "$lib/utils/mobileNative";
    import { motionOK } from "$lib/utils/motionPreference";
    import { mayRedactEvent } from "$lib/utils/redaction";
    import {
        collectObservedAnchorTargets,
        getMessageAnchorRect,
    } from "$lib/utils/stickerAnchor";
    import {
        MAX_OVERHANG_Y,
        resolveStickerLayout,
        type StickerBox,
        type StickerContainerBounds,
    } from "$lib/utils/stickerAttachment";
    import { fullTimestamp } from "$lib/utils/timeFormat";

    interface Props {
        room: Room;
        eventId: string;
        stickers: StickerAttachment[];
        surfaceEl: HTMLElement | undefined;
        alignOwn: boolean;
        hidden: boolean;
        onHide: () => void;
    }

    let {
        room,
        eventId,
        stickers,
        surfaceEl,
        alignOwn,
        hidden,
        onHide,
    }: Props = $props();

    // WebKit draws the shadow again for every frame of an animated sticker, in
    // several buffers of the sticker's full size. At a large scale that is
    // enough memory for iOS to kill the page.
    const shadow = onIosDevice()
        ? ""
        : "filter: drop-shadow(0 3px 6px rgba(0, 0, 0, 0.35));";

    let anchorBox = $state<StickerBox>({
        left: 0,
        top: 0,
        width: 0,
        height: 0,
    });
    let containerBounds = $state<StickerContainerBounds>({
        minX: 0,
        maxX: 0,
        minY: 0,
        maxY: 0,
        width: 0,
    });
    let isRtl = $state(false);
    let measured = $state(false);

    function measure() {
        if (!surfaceEl) return;
        const surfaceRect = surfaceEl.getBoundingClientRect();
        if (surfaceRect.width === 0 && surfaceRect.height === 0) return;
        const rowEl =
            surfaceEl.closest<HTMLElement>("[data-event-id]") ?? surfaceEl;
        const rowRect = rowEl.getBoundingClientRect();
        const anchorViewport = getMessageAnchorRect(surfaceEl);

        anchorBox = {
            left: anchorViewport.left - surfaceRect.left,
            top: anchorViewport.top - surfaceRect.top,
            width: anchorViewport.width,
            height: anchorViewport.height,
        };
        containerBounds = {
            minX: rowRect.left - surfaceRect.left + 4,
            maxX: rowRect.right - surfaceRect.left - 4,
            minY: -MAX_OVERHANG_Y,
            maxY: surfaceRect.height + MAX_OVERHANG_Y,
            width: rowRect.width,
        };
        isRtl = getComputedStyle(surfaceEl).direction === "rtl";
        measured = true;
    }

    $effect(() => {
        const el = surfaceEl;
        void stickers.length;
        void alignOwn;
        void hidden;
        if (!el || hidden) return;

        let raf = 0;
        const scheduleMeasure = () => {
            if (raf) return;
            raf = requestAnimationFrame(() => {
                raf = 0;
                measure();
            });
        };

        const ro = new ResizeObserver(scheduleMeasure);
        const observed = new Set<HTMLElement>();
        const syncObservedChildren = () => {
            const nextTargets = new Set<HTMLElement>([
                el,
                ...collectObservedAnchorTargets(el),
            ]);
            const rowEl = el.closest<HTMLElement>("[data-event-id]");
            if (rowEl && rowEl !== el) nextTargets.add(rowEl);

            for (const target of observed) {
                if (!nextTargets.has(target)) {
                    ro.unobserve(target);
                    observed.delete(target);
                }
            }
            for (const target of nextTargets) {
                if (!observed.has(target)) {
                    ro.observe(target);
                    observed.add(target);
                }
            }
        };

        const isInsideStickerLayer = (node: Node): boolean => {
            const element = node instanceof Element ? node : node.parentElement;
            return !!element?.closest("[data-sticker-layer]");
        };

        const mo = new MutationObserver((records) => {
            const relevant = records.some(
                (r) => !isInsideStickerLayer(r.target),
            );
            if (!relevant) return;
            syncObservedChildren();
            scheduleMeasure();
        });
        mo.observe(el, { childList: true, subtree: true });

        syncObservedChildren();
        measure();
        scheduleMeasure();

        const mediaEvents = [
            "load",
            "loadedmetadata",
            "loadeddata",
            "resize",
        ] as const;
        for (const ev of mediaEvents) {
            el.addEventListener(ev, scheduleMeasure, true);
        }

        return () => {
            if (raf) cancelAnimationFrame(raf);
            mo.disconnect();
            ro.disconnect();
            observed.clear();
            for (const ev of mediaEvents) {
                el.removeEventListener(ev, scheduleMeasure, true);
            }
        };
    });

    // Optimistic removals while awaiting redaction
    let pendingRemovals = $state(new Set<string>());

    $effect(() => {
        if (pendingRemovals.size === 0) return;
        const present = new Set(stickers.map((s) => s.eventId));
        let changed = false;
        const next = new Set<string>();
        for (const id of pendingRemovals) {
            if (present.has(id)) next.add(id);
            else changed = true;
        }
        if (changed) pendingRemovals = next;
    });

    const visibleStickers = $derived(
        filterHiddenStickers(
            stickers.filter(
                (s) =>
                    !pendingRemovals.has(s.eventId) &&
                    !isStickerHiddenForMove(s.eventId),
            ),
            hiddenStickerSenderIds(),
        ),
    );

    const viewerAlign = $derived(alignOwn ? "end" : "start");

    const renderedStickers = $derived.by(() => {
        if (hidden || !measured || visibleStickers.length === 0) return [];
        return visibleStickers.map((sticker) => ({
            sticker,
            layout: resolveStickerLayout(sticker.placement, {
                anchor: anchorBox,
                container: containerBounds,
                viewerAlign,
                isRtl,
            }),
            src: mxcToHttp(sticker.url) ?? "",
        }));
    });

    // Inspect / remove popover
    let selectedStickerId = $state<string | null>(null);
    let popoverX = $state(0);
    let popoverY = $state(0);
    let stickerCenterX = 0;
    let stickerCenterY = 0;
    let slotToken = 0;

    $effect(() => () => clearModalIfOwner(slotToken));

    const activeSticker = $derived(
        selectedStickerId
            ? (visibleStickers.find((s) => s.eventId === selectedStickerId) ??
                  null)
            : null,
    );

    $effect(() => {
        if (selectedStickerId && !activeSticker) {
            untrack(() => closeModal());
        }
    });

    const activeSenderName = $derived.by(() => {
        void roomsState.roomsTick;
        return activeSticker ? getMemberName(room, activeSticker.sender) : "";
    });
    const activeSenderAvatar = $derived.by(() => {
        void roomsState.roomsTick;
        return activeSticker
            ? getMemberAvatar(room, activeSticker.sender)
            : null;
    });
    const canRemoveActive = $derived.by(() => {
        void roomsState.roomsTick;
        if (!activeSticker) return false;
        return mayRedactEvent({
            isOwnEvent: activeSticker.sender === auth.userId,
            myPowerLevel: getMyPowerLevel(room),
            redactLevel: getRoomPowerLevels(room).redact,
        });
    });
    const canMoveActive = $derived.by(() => {
        void roomsState.roomsTick;
        if (!activeSticker || activeSticker.isPending) return false;
        if (activeSticker.sender !== auth.userId || !canRemoveActive) {
            return false;
        }
        return canSendEventType(room, STICKER_ATTACHMENT_EVENT_TYPE);
    });

    function openStickerInfo(e: MouseEvent, sticker: StickerAttachment) {
        e.stopPropagation();
        const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
        popoverX = rect.left + rect.width / 2;
        popoverY = rect.top;
        stickerCenterX = rect.left + rect.width / 2;
        stickerCenterY = rect.top + rect.height / 2;
        slotToken = openModal("sticker-info", () => {
            selectedStickerId = null;
        });
        selectedStickerId = sticker.eventId;
    }

    function toCustomSticker(sticker: StickerAttachment): CustomSticker {
        return {
            shortcode: sticker.body,
            mxcUrl: sticker.url,
            url: mxcToHttp(sticker.url) ?? "",
            body: sticker.body,
            info: sticker.info,
        };
    }

    function handleMove(e: MouseEvent, sticker: StickerAttachment) {
        if (!canMoveActive) return;
        closeModal();
        const useStickerCenter =
            interfaceState.isTouchscreen ||
            (e.clientX === 0 && e.clientY === 0);
        startStickerDrag({
            roomId: room.roomId,
            sticker: toCustomSticker(sticker),
            pointerId: -1,
            pointerType: interfaceState.isTouchscreen ? "touch" : "mouse",
            clientX: useStickerCenter ? stickerCenterX : e.clientX,
            clientY: useStickerCenter ? stickerCenterY : e.clientY,
            mode: "pick",
            initialRotation: sticker.placement.rotation,
            initialScale: sticker.placement.scale,
            replacingEventId: sticker.eventId,
        });
    }

    async function handleRemove(sticker: StickerAttachment) {
        if (sticker.isPending) return;
        closeModal();
        pendingRemovals = new Set([...pendingRemovals, sticker.eventId]);
        try {
            await removeStickerAttachment(room.roomId, sticker.eventId);
        } catch (err) {
            pendingRemovals = new Set(
                [...pendingRemovals].filter((id) => id !== sticker.eventId),
            );
            console.error("[MessageStickerLayer] remove failed", err);
            showErrorToast(
                matrixErrorMessage(err, t("stickerAttachment.couldNotRemove")),
            );
        }
    }

    function handleHide() {
        closeModal();
        onHide();
    }

    function handleHideSender(sticker: StickerAttachment) {
        closeModal();
        hideStickerSenderWithUndo(sticker.sender, activeSenderName);
    }

    function positionCard(node: HTMLElement, pos: { x: number; y: number }) {
        const place = () => {
            node.style.visibility = "hidden";
            node.style.left = "0px";
            node.style.top = "0px";
            requestAnimationFrame(() => {
                const vw = window.innerWidth;
                const vh = window.innerHeight;
                const w = node.offsetWidth;
                const h = node.offsetHeight;
                let left = pos.x - w / 2;
                if (left + w > vw - 8) left = vw - w - 8;
                if (left < 8) left = 8;
                let top = pos.y - h - 8;
                if (top < 8) top = pos.y + 40;
                if (top + h > vh - 8) top = Math.max(8, vh - h - 8);
                node.style.left = `${left}px`;
                node.style.top = `${top}px`;
                node.style.visibility = "";
            });
        };
        place();
        return {
            update(next: { x: number; y: number }) {
                pos = next;
                place();
            },
        };
    }
</script>

{#if renderedStickers.length > 0}
    <div
        data-sticker-layer={eventId}
        aria-label={t("stickerAttachment.attachedStickers")}
        class="pointer-events-none absolute inset-0 z-[15]"
    >
        {#each renderedStickers as item (item.sticker.eventId)}
            {@const { sticker, layout, src } = item}
            {@const landed =
                isRecentlyLandedSticker(sticker.eventId) && motionOK()}
            {#if src}
                <button
                    type="button"
                    draggable={false}
                    data-sticker-event-id={sticker.eventId}
                    onpointerdown={(e) => e.stopPropagation()}
                    onclick={(e) => openStickerInfo(e, sticker)}
                    aria-label={t("stickerAttachment.stickerAlt", {
                        name: sticker.body,
                    })}
                    title={sticker.body}
                    class="pointer-events-auto absolute p-0 border-0 bg-transparent select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zam-accent rounded transition-transform duration-150 hover:z-[18] hover:scale-105"
                    class:opacity-60={sticker.isPending}
                    style="left: {layout.left}px; top: {layout.top}px; width: {layout.size}px; height: {layout.size}px; transform: translate(-50%, -50%) rotate({layout.rotation}deg); {shadow}"
                >
                    <StickerAttachmentImage
                        {src}
                        alt={sticker.body}
                        mimetype={typeof sticker.info?.mimetype === "string"
                            ? sticker.info.mimetype
                            : undefined}
                        class="w-full h-full object-contain pointer-events-none"
                        {landed}
                    />
                </button>
            {/if}
        {/each}
    </div>
{/if}

{#snippet infoBody(sticker: StickerAttachment)}
    {@const imgSrc = mxcToHttp(sticker.url) ?? ""}
    <div class="p-3 flex flex-col gap-2.5">
        <div class="flex items-center gap-3 min-w-0">
            {#if imgSrc}
                <StickerAttachmentImage
                    src={imgSrc}
                    alt={sticker.body}
                    mimetype={typeof sticker.info?.mimetype === "string"
                        ? sticker.info.mimetype
                        : undefined}
                    class="w-12 h-12 object-contain flex-shrink-0 rounded bg-zam-backgroundTertiary p-1"
                />
            {/if}
            <div class="min-w-0 flex-1">
                <p
                    class="text-sm font-semibold text-zam-textPrimary truncate"
                    title={sticker.body}
                >
                    {sticker.body}
                </p>
                <div class="flex items-center gap-1.5 mt-1 min-w-0">
                    <Avatar
                        src={activeSenderAvatar}
                        name={activeSenderName}
                        id={sticker.sender}
                        size={16}
                    />
                    <span class="text-xs text-zam-textSecondary truncate">
                        {@html renderPlainTextWithTwemoji(
                            t("stickerAttachment.stuckBy", {
                                name: activeSenderName,
                            }),
                        )}
                    </span>
                </div>
                {#if sticker.ts > 0}
                    <p class="text-[11px] text-zam-textMuted mt-0.5">
                        {fullTimestamp(sticker.ts)}
                    </p>
                {/if}
            </div>
        </div>
        <div
            class="flex flex-wrap items-center gap-2 pt-1 border-t border-zam-divider"
        >
            {#if canMoveActive}
                <button
                    type="button"
                    disabled={sticker.isPending}
                    onclick={(e) => handleMove(e, sticker)}
                    class="flex-1 px-2.5 py-1.5 rounded text-xs font-medium whitespace-nowrap bg-zam-accent/15 text-zam-accent hover:bg-zam-accent/25 transition-colors disabled:opacity-50"
                >
                    {t("stickerAttachment.move")}
                </button>
            {/if}
            {#if canRemoveActive}
                <button
                    type="button"
                    disabled={sticker.isPending}
                    onclick={() => void handleRemove(sticker)}
                    class="flex-1 px-2.5 py-1.5 rounded text-xs font-medium whitespace-nowrap bg-zam-danger/15 text-zam-danger hover:bg-zam-danger/25 transition-colors disabled:opacity-50"
                >
                    {t("stickerAttachment.remove")}
                </button>
            {/if}
            <button
                type="button"
                onclick={handleHide}
                class="flex-1 px-2.5 py-1.5 rounded text-xs font-medium whitespace-nowrap bg-zam-backgroundTertiary text-zam-textPrimary hover:bg-hover transition-colors"
            >
                {t("stickerAttachment.hideOnMessage")}
            </button>
            {#if sticker.sender !== auth.userId}
                <button
                    type="button"
                    onclick={() => handleHideSender(sticker)}
                    class="w-full px-2.5 py-1.5 rounded text-xs font-medium bg-zam-backgroundTertiary text-zam-textPrimary hover:bg-hover transition-colors"
                >
                    {t("stickerAttachment.hideSender", {
                        name: activeSenderName,
                    })}
                </button>
            {/if}
        </div>
    </div>
{/snippet}

{#if activeSticker && interfaceState.modal === "sticker-info"}
    {#if interfaceState.isTouchscreen}
        <Portal>
            <BottomSheet onClose={closeModal}>
                {@render infoBody(activeSticker)}
            </BottomSheet>
        </Portal>
    {:else}
        <Portal>
            <button
                type="button"
                aria-label={t("common.close")}
                class="fixed inset-0 z-40"
                onclick={closeModal}
            ></button>
            <div
                use:positionCard={{ x: popoverX, y: popoverY }}
                use:focusTrap={{ onEscape: closeModal }}
                in:scale|global={{
                    start: 0.94,
                    duration: motionOK() ? 120 : 0,
                }}
                role="dialog"
                aria-label={activeSticker.body}
                class="fixed z-50 w-64 rounded-lg bg-zam-backgroundSecondary border border-zam-divider shadow-2xl overflow-hidden"
            >
                {@render infoBody(activeSticker)}
            </div>
        </Portal>
    {/if}
{/if}

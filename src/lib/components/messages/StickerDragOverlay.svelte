<script lang="ts">
    import { onIosDevice } from "$lib/utils/mobileNative";
    import { t } from "$lib/i18n";
    import { X } from "lucide-svelte";
    import { mxcToHttp } from "$lib/matrix/client";
    import { interfaceState } from "$lib/stores/interface.svelte";
    import {
        cancelStickerDrag,
        stickerDragState,
    } from "$lib/stores/stickerDrag.svelte";

    const active = $derived(stickerDragState.active);
    const imgSrc = $derived(
        active ? (mxcToHttp(active.sticker.mxcUrl) ?? active.sticker.url) : "",
    );
    const snapped = $derived(!!active?.hoveredEventId);
    const x = $derived(
        active ? (snapped ? active.previewViewportX : active.clientX) : 0,
    );
    const y = $derived(
        active ? (snapped ? active.previewViewportY : active.clientY) : 0,
    );
    const size = $derived(active ? active.previewSize : 64);
    // None on iOS: see MessageStickerLayer.
    const noShadow = onIosDevice();
    const shadow = $derived(
        noShadow
            ? ""
            : snapped
              ? "filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.35));"
              : "filter: drop-shadow(0 10px 18px rgba(0, 0, 0, 0.5));",
    );
    const hintText = $derived(
        active?.mode === "pick"
            ? interfaceState.isTouchscreen
                ? t("stickerAttachment.moveHintTouch")
                : t("stickerAttachment.moveHintDesktop")
            : interfaceState.isTouchscreen
              ? t("stickerAttachment.dropHintTouch")
              : t("stickerAttachment.dropHintDesktop"),
    );
</script>

{#if active}
    <div
        class="fixed inset-0 z-[70] pointer-events-none select-none"
        aria-hidden="true"
    >
        <!-- Top hint pill -->
        <div
            class="fixed top-[calc(1rem_+_env(safe-area-inset-top,0px))] left-1/2 -translate-x-1/2 px-3"
        >
            <div
                class="flex items-center gap-2 rounded-full bg-zam-backgroundSecondary/95 border border-zam-divider px-3.5 py-1.5 text-xs font-medium text-zam-textPrimary shadow-xl backdrop-blur-sm whitespace-nowrap max-w-[92vw] truncate"
            >
                <span class="truncate">{hintText}</span>
                {#if active.rotation !== 0 || active.scale !== 1}
                    <span class="text-zam-textMuted flex-shrink-0">
                        {active.rotation !== 0
                            ? `${active.rotation}°`
                            : ""}{active.rotation !== 0 && active.scale !== 1
                            ? " · "
                            : ""}{active.scale !== 1
                            ? `${Math.round(active.scale * 100)}%`
                            : ""}
                    </span>
                {/if}
                {#if active.mode === "pick"}
                    <button
                        type="button"
                        data-sticker-drag-cancel
                        aria-label={t("common.cancel")}
                        title={t("common.cancel")}
                        onclick={cancelStickerDrag}
                        class="icon-button pointer-events-auto -me-1 p-0.5 rounded-full"
                    >
                        <X size={14} />
                    </button>
                {/if}
            </div>
        </div>

        <!-- Floating sticker ghost -->
        <div
            class="fixed will-change-transform"
            style="left: {x}px; top: {y}px; width: {size}px; height: {size}px; transform: translate(-50%, -50%) rotate({active.rotation}deg) scale({snapped
                ? 1.04
                : 1.12}); opacity: {snapped ? 0.98 : 0.9}; {shadow}"
        >
            <img
                src={imgSrc}
                alt=""
                draggable={false}
                class="w-full h-full object-contain pointer-events-none"
            />
        </div>
    </div>
{/if}

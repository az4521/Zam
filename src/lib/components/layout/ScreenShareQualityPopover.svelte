<script lang="ts">
    import { t } from "$lib/i18n";
    import { onMount } from "svelte";
    import Portal from "$lib/components/ui/Portal.svelte";
    import BottomSheet from "$lib/components/ui/BottomSheet.svelte";
    import { scale } from "svelte/transition";
    import { motionOK } from "$lib/utils/motionPreference";
    import { focusTrap } from "$lib/actions/focusTrap";
    import { dismissOnOutsidePointer } from "$lib/actions/dismissOnOutsidePointer";
    import ScreenShareQualityChips from "./ScreenShareQualityChips.svelte";
    import { setScreenShareQuality } from "$lib/matrix/client";
    import { openModal, clearModalIfOwner } from "$lib/stores/interface.svelte";

    interface Props {
        x: number;
        y: number;
        touch?: boolean;
        onClose: () => void;
    }
    let { x, y, touch = false, onClose }: Props = $props();

    onMount(() => {
        const token = openModal("screen-share-quality", onClose);
        return () => {
            clearModalIfOwner(token);
        };
    });

    // Clamps into the viewport and flips up when the anchor (a share button
    // near the bottom edge) would push the popover off-screen. The content
    // grows after the first layout (the codec list and the OBS section load
    // async), so the height is always capped to the space on the chosen side,
    // a flipped popover is anchored by its bottom edge so growth goes upward,
    // and a content resize re-places it.
    function positionMenu(node: HTMLElement, pos: { x: number; y: number }) {
        const M = 4;
        let raf = 0;
        let current = pos;
        function measure() {
            const vw = window.innerWidth;
            const vh = window.innerHeight;
            node.style.maxHeight = "";
            const w = node.offsetWidth;
            const h = node.offsetHeight;
            const p = current;
            let left = Math.min(p.x, vw - w - M);
            if (left < M) left = M;
            const below = vh - p.y - M;
            const above = p.y - M;
            node.style.left = left + "px";
            if (h <= below || below >= above) {
                node.style.top = Math.max(M, p.y) + "px";
                node.style.bottom = "";
                node.style.maxHeight = Math.max(below, 0) + "px";
            } else {
                node.style.top = "";
                node.style.bottom = vh - p.y + "px";
                node.style.maxHeight = above + "px";
            }
        }
        function place(p: { x: number; y: number }, hide: boolean) {
            current = p;
            if (hide) node.style.visibility = "hidden";
            cancelAnimationFrame(raf);
            raf = requestAnimationFrame(() => {
                measure();
                node.style.visibility = "";
            });
        }
        place(pos, true);
        // Observe the content, not the node: capping the node's own height
        // would otherwise feed back into the observer.
        const ro = new ResizeObserver(() => place(current, false));
        for (const child of Array.from(node.children)) ro.observe(child);
        const onResize = () => place(current, false);
        window.addEventListener("resize", onResize);
        return {
            update(next: { x: number; y: number }) {
                place(next, true);
            },
            destroy() {
                cancelAnimationFrame(raf);
                ro.disconnect();
                window.removeEventListener("resize", onResize);
            },
        };
    }
</script>

<Portal>
    {#if touch}
        <BottomSheet {onClose}>
            <div class="p-4 space-y-4">
                <ScreenShareQualityChips
                    onQualityChange={setScreenShareQuality}
                />
            </div>
        </BottomSheet>
    {:else}
        <div
            use:positionMenu={{ x, y }}
            use:focusTrap={{ onEscape: onClose }}
            use:dismissOnOutsidePointer={{ onDismiss: onClose }}
            in:scale|global={{
                start: 0.92,
                opacity: 0,
                duration: motionOK() ? 120 : 0,
            }}
            class="fixed z-50 w-64 rounded-lg bg-zam-backgroundTertiary border border-zam-divider shadow-xl p-3 space-y-3 overflow-y-auto"
            role="dialog"
            aria-label={t("screenShareQualityPopover.screenShareQuality")}
        >
            <ScreenShareQualityChips onQualityChange={setScreenShareQuality} />
        </div>
    {/if}
</Portal>

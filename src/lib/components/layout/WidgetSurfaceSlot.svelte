<script lang="ts">
    import { untrack } from "svelte";
    import type { Room } from "matrix-js-sdk";
    import type { RoomWidget } from "$lib/utils/widgets";
    import {
        claimWidgetSurface,
        type WidgetSurfaceClaim,
    } from "$lib/stores/widgetSurfaces.svelte";
    import {
        occlusionProbePoints,
        sameSurfaceRect,
        surfaceRectOf,
        type SurfaceRect,
    } from "$lib/utils/widgetSurfaceKeys";
    import WidgetFrame from "$lib/components/layout/WidgetFrame.svelte";

    // Where a room widget shows in the desktop app: the widget's surface
    // (stores/widgetSurfaces.svelte.ts), a view of its own, is laid over this
    // element. The view is native, so it covers anything of the page drawn
    // over the slot. While something does (a menu, a dialog), the view is taken
    // away and a still of it stands in. Falls back to a plain WidgetFrame when
    // the surface cannot be opened.
    interface Props {
        room: Room;
        widget: RoomWidget;
        /** Frame name of the widget window this slot is in; null for the
         *  main window. */
        hostName?: string | null;
    }

    let { room, widget, hostName = null }: Props = $props();

    let el = $state<HTMLDivElement | undefined>();
    let claim = $state.raw<WidgetSurfaceClaim | null>(null);
    let failed = $state(false);
    // The still shown while the view is away; null while it is shown.
    let still = $state<string | null>(null);

    const surfaceKey = $derived(`${room.roomId}\n${widget.id}`);

    // How long a burst of per-frame checks lasts after something that may
    // move the slot (a resize, a transition, a DOM change).
    const BURST_FRAMES = 45;
    // A check every so often catches anything the triggers miss.
    const POLL_MS = 400;

    $effect(() => {
        const node = el;
        void surfaceKey;
        if (!node) return;
        const win = node.ownerDocument.defaultView;
        if (!win) return;
        const doc = node.ownerDocument;

        let lastRect: SurfaceRect | null = null;
        let lastOccluded = false;
        let force = true;
        let captureSeq = 0;
        let burst = 0;
        let raf = 0;
        let disposed = false;

        const occluded = (rect: SurfaceRect): boolean => {
            for (const p of occlusionProbePoints(rect)) {
                const hit = doc.elementFromPoint(p.x, p.y);
                if (hit && hit !== node && !node.contains(hit)) return true;
            }
            return false;
        };

        const check = () => {
            if (disposed || !c) return;
            const rect = node.isConnected
                ? surfaceRectOf(node.getBoundingClientRect())
                : null;
            const covered = rect !== null && occluded(rect);
            if (
                !force &&
                covered === lastOccluded &&
                sameSurfaceRect(rect, lastRect)
            )
                return;
            force = false;
            const wasCovered = lastOccluded;
            lastRect = rect;
            lastOccluded = covered;
            const seq = ++captureSeq;
            if (covered && rect) {
                if (wasCovered) return;
                // Capture first, then take the view away, so the still
                // replaces it without a blank frame.
                void c.capture().then((url) => {
                    if (disposed || seq !== captureSeq) return;
                    still = url;
                    c?.place(hostName, null);
                });
                return;
            }
            still = null;
            c.place(hostName, rect);
        };

        const tick = () => {
            raf = 0;
            check();
            if (--burst > 0) raf = win.requestAnimationFrame(tick);
        };
        const startBurst = () => {
            burst = BURST_FRAMES;
            if (!raf) raf = win.requestAnimationFrame(tick);
        };

        const c = untrack(() =>
            claimWidgetSurface(room, widget, () => {
                force = true;
                startBurst();
            }),
        );
        if (!c) {
            failed = true;
            return;
        }
        claim = c;

        const ro = new ResizeObserver(startBurst);
        ro.observe(node);
        const mo = new MutationObserver(startBurst);
        mo.observe(doc.body, { childList: true, subtree: true });
        win.addEventListener("resize", startBurst);
        doc.addEventListener("transitionrun", startBurst, true);
        doc.addEventListener("animationstart", startBurst, true);
        doc.addEventListener("scroll", startBurst, true);
        doc.addEventListener("fullscreenchange", startBurst);
        const poll = win.setInterval(check, POLL_MS);
        startBurst();

        return () => {
            disposed = true;
            ro.disconnect();
            mo.disconnect();
            win.removeEventListener("resize", startBurst);
            doc.removeEventListener("transitionrun", startBurst, true);
            doc.removeEventListener("animationstart", startBurst, true);
            doc.removeEventListener("scroll", startBurst, true);
            doc.removeEventListener("fullscreenchange", startBurst);
            win.clearInterval(poll);
            if (raf) win.cancelAnimationFrame(raf);
            c.release();
            claim = null;
            still = null;
        };
    });

    // A re-delivered room or widget object reaches the surface's frame.
    $effect(() => {
        const c = claim;
        const r = room;
        const w = widget;
        if (c) untrack(() => c.update(r, w));
    });
</script>

{#if failed}
    <WidgetFrame {room} {widget} />
{:else}
    <div bind:this={el} class="relative flex-1 min-h-0 w-full">
        {#if still}
            <img
                src={still}
                alt=""
                class="absolute inset-0 h-full w-full object-fill pointer-events-none select-none"
            />
        {/if}
    </div>
{/if}

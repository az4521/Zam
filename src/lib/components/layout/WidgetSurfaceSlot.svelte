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
    // over the slot. While something does (a menu, a dialog, a toast), the view
    // is parked out of sight, still running, and a still of it, refreshed a few
    // times a second, stands in. Falls back to a plain WidgetFrame when the
    // surface cannot be opened.
    interface Props {
        room: Room;
        widget: RoomWidget;
        /** Frame name of the widget window this slot is in; null for the
         *  main window. */
        hostName?: string | null;
        /** Set while the slot is shown full screen: leaves it. */
        exitFullscreen?: (() => void) | null;
    }

    let {
        room,
        widget,
        hostName = null,
        exitFullscreen = null,
    }: Props = $props();

    let el = $state<HTMLDivElement | undefined>();
    let claim = $state.raw<WidgetSurfaceClaim | null>(null);
    let failed = $state(false);
    // The still shown while the view is away; null while it is shown.
    let still = $state<string | null>(null);

    const surfaceKey = $derived(`${room.roomId}\n${widget.id}`);

    // How long a burst of per-frame checks lasts after something that may
    // move the slot or cover it (a resize, a transition, a scroll).
    const BURST_FRAMES = 45;
    // A DOM change anywhere in the page gets a short one: what it adds or
    // moves is laid out within a frame or two, and a transition it starts
    // brings its own burst. A busy timeline changes the DOM all the time.
    const MUTATION_FRAMES = 4;
    // How often the still is refreshed while the view is parked, so a game
    // under a menu or a toast keeps moving, if choppily.
    const STILL_REFRESH_MS = 250;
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
        let refreshTimer: number | null = null;
        let disposed = false;

        const occluded = (rect: SurfaceRect): boolean => {
            for (const p of occlusionProbePoints(rect)) {
                const hit = doc.elementFromPoint(p.x, p.y);
                if (hit && hit !== node && !node.contains(hit)) return true;
            }
            return false;
        };

        // Capture the surface and show it as the still. False when the slot
        // stopped being covered (or went away) meanwhile.
        const takeStill = async (seq: number): Promise<boolean> => {
            const url = await c?.capture();
            if (disposed || seq !== captureSeq) return false;
            if (url) {
                // Decoded first, so swapping the image shows no blank frame.
                const img = doc.createElement("img");
                img.src = url;
                await img.decode().catch(() => {});
                if (disposed || seq !== captureSeq) return false;
                still = url;
            }
            return true;
        };

        const stopRefresh = () => {
            if (refreshTimer) win.clearTimeout(refreshTimer);
            refreshTimer = null;
        };
        const scheduleRefresh = (seq: number) => {
            stopRefresh();
            refreshTimer = win.setTimeout(() => {
                refreshTimer = null;
                void takeStill(seq).then((ok) => {
                    if (ok) scheduleRefresh(seq);
                });
            }, STILL_REFRESH_MS);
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
            const forced = force;
            force = false;
            const wasCovered = lastOccluded;
            lastRect = rect;
            lastOccluded = covered;
            if (covered && rect) {
                if (wasCovered && !forced) {
                    // Moved or resized while covered: park it again, at the
                    // new size and the window's new corner.
                    c.place(hostName, rect, true);
                    return;
                }
                // Capture first, then park the view, so the still replaces
                // it without a blank frame.
                const seq = ++captureSeq;
                stopRefresh();
                void takeStill(seq).then((ok) => {
                    if (!ok || !lastRect) return;
                    c?.place(hostName, lastRect, true);
                    scheduleRefresh(seq);
                });
                return;
            }
            ++captureSeq;
            stopRefresh();
            still = null;
            c.place(hostName, rect);
        };

        const tick = () => {
            raf = 0;
            check();
            if (--burst > 0) raf = win.requestAnimationFrame(tick);
        };
        const startBurst = (frames: number) => {
            burst = Math.max(burst, frames);
            if (!raf) raf = win.requestAnimationFrame(tick);
        };
        const longBurst = () => startBurst(BURST_FRAMES);
        const shortBurst = () => startBurst(MUTATION_FRAMES);

        const c = untrack(() =>
            claimWidgetSurface(room, widget, () => {
                force = true;
                longBurst();
            }),
        );
        if (!c) {
            failed = true;
            return;
        }
        claim = c;

        const ro = new ResizeObserver(longBurst);
        ro.observe(node);
        const mo = new MutationObserver(shortBurst);
        mo.observe(doc.body, { childList: true, subtree: true });
        win.addEventListener("resize", longBurst);
        doc.addEventListener("transitionrun", longBurst, true);
        doc.addEventListener("animationstart", longBurst, true);
        doc.addEventListener("scroll", longBurst, true);
        doc.addEventListener("fullscreenchange", longBurst);
        const poll = win.setInterval(check, POLL_MS);
        longBurst();

        return () => {
            disposed = true;
            ro.disconnect();
            mo.disconnect();
            win.removeEventListener("resize", longBurst);
            doc.removeEventListener("transitionrun", longBurst, true);
            doc.removeEventListener("animationstart", longBurst, true);
            doc.removeEventListener("scroll", longBurst, true);
            doc.removeEventListener("fullscreenchange", longBurst);
            win.clearInterval(poll);
            stopRefresh();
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
        const exit = exitFullscreen;
        if (c) untrack(() => c.update(r, w, exit));
    });
</script>

{#if failed}
    <WidgetFrame {room} {widget} {exitFullscreen} />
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

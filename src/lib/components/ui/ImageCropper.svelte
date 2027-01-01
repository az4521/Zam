<script lang="ts">
    import { untrack } from "svelte";
    import { t } from "$lib/i18n";
    import {
        centredCrop,
        moveCrop,
        resizeCrop,
        turnedSize,
        type CropAspect,
        type CropHandle,
        type CropRect,
        type ImageEdit,
    } from "$lib/utils/imageEdit";
    import { paintVisible } from "$lib/utils/imageEditRender";

    interface Props {
        bitmap: ImageBitmap;
        edit: ImageEdit;
        aspect: CropAspect;
        label?: string;
    }

    let { bitmap, edit = $bindable(), aspect, label }: Props = $props();

    /** Longest side of the canvas the picture is drawn on, in device pixels. */
    const MAX_CANVAS_SIDE = 2048;
    /** Smallest crop side, in picture pixels (capped by the picture). */
    const MIN_CROP_PX = 32;
    /** One arrow key press, as a fraction of the picture. */
    const KEY_STEP = 0.01;

    const HANDLES: { handle: CropHandle; left: number; top: number }[] = [
        { handle: "nw", left: 0, top: 0 },
        { handle: "n", left: 50, top: 0 },
        { handle: "ne", left: 100, top: 0 },
        { handle: "e", left: 100, top: 50 },
        { handle: "se", left: 100, top: 100 },
        { handle: "s", left: 50, top: 100 },
        { handle: "sw", left: 0, top: 100 },
        { handle: "w", left: 0, top: 50 },
    ];

    let boxW = $state(0);
    let boxH = $state(0);
    let canvas: HTMLCanvasElement | undefined = $state();

    const turns = $derived(edit.turns);
    const flip = $derived(edit.flip);
    const turned = $derived(turnedSize(bitmap.width, bitmap.height, turns));

    /** Space kept clear round the picture, so the handles are not cut off. */
    const MARGIN_PX = 12;
    // The picture fits the box less the margin, keeping its shape. A box too
    // small for the margin uses its full size instead.
    const fitW = $derived(
        boxW - 2 * MARGIN_PX > 0 ? boxW - 2 * MARGIN_PX : boxW,
    );
    const fitH = $derived(
        boxH - 2 * MARGIN_PX > 0 ? boxH - 2 * MARGIN_PX : boxH,
    );
    const fit = $derived(
        boxW > 0 && boxH > 0 && turned.width > 0 && turned.height > 0
            ? Math.min(fitW / turned.width, fitH / turned.height)
            : 0,
    );
    const dispW = $derived(turned.width * fit);
    const dispH = $derived(turned.height * fit);
    const offX = $derived((boxW - dispW) / 2);
    const offY = $derived((boxH - dispH) / 2);

    // Canvas backing size: device pixels, capped. Changes only with the box.
    const backing = $derived.by(() => {
        const dpr =
            typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
        const w = dispW * dpr;
        const h = dispH * dpr;
        const scale = Math.min(1, MAX_CANVAS_SIDE / Math.max(w, h, 1));
        return {
            w: Math.max(1, Math.round(w * scale)),
            h: Math.max(1, Math.round(h * scale)),
        };
    });

    // Redrawn when the picture, its turn or mirror, or the size changes. Not
    // per pointer move: the crop is an overlay.
    $effect(() => {
        const c = canvas;
        const bm = bitmap;
        const t = turns;
        const f = flip;
        const size = backing;
        if (!c || dispW <= 0 || dispH <= 0) return;
        c.width = size.w;
        c.height = size.h;
        const ctx = c.getContext("2d");
        if (ctx) {
            paintVisible(ctx, bm, bm.width, bm.height, t, f, {
                width: size.w,
                height: size.h,
            });
        }
    });

    const cropHasAspect = (crop: CropRect, a: number, tw: number, th: number) =>
        crop.height > 0 &&
        Math.abs((crop.width * tw) / (crop.height * th) - a) / a < 1e-3;

    // Re-centre when the aspect changes, when a fixed non-square aspect is
    // turned, or when the crop does not have the aspect (on mount too).
    let prevAspect = untrack(() => aspect);
    let prevTurns = untrack(() => turns);
    $effect(() => {
        const a = aspect;
        const t = turns;
        const tw = turned.width;
        const th = turned.height;
        untrack(() => {
            const aspectChanged = a !== prevAspect;
            const turnedNow = t !== prevTurns;
            prevAspect = a;
            prevTurns = t;
            const fits = a === null || cropHasAspect(edit.crop, a, tw, th);
            const reshape = a !== null && a !== 1 && turnedNow;
            if (aspectChanged || reshape || !fits) {
                edit = { ...edit, crop: centredCrop(tw, th, a) };
            }
        });
    });

    // Gesture state. Kept outside reactive state: only the crop is rendered.
    const pointers = new Map<number, { x: number; y: number }>();
    let mode: "none" | "move" | "resize" | "pinch" = "none";
    let primaryId = -1;
    let handle: CropHandle | null = null;
    let startX = 0;
    let startY = 0;
    let startCrop: CropRect = { x: 0, y: 0, width: 1, height: 1 };
    let pinchStartDist = 0;
    let pinchStartCrop: CropRect = startCrop;

    function beginPinch() {
        const [a, b] = [...pointers.values()];
        pinchStartDist = Math.hypot(a.x - b.x, a.y - b.y);
        pinchStartCrop = edit.crop;
        mode = "pinch";
    }

    function applyPinch() {
        const [a, b] = [...pointers.values()];
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        const base = pinchStartCrop;
        if (pinchStartDist <= 0 || base.width <= 0 || base.height <= 0) return;
        const s = dist / pinchStartDist;
        // Scale about the centre. Uniform fraction scaling keeps the pixel
        // aspect, so a fixed aspect survives the pinch.
        const cx = base.x + base.width / 2;
        const cy = base.y + base.height / 2;
        const ratio = base.height / base.width;
        const maxW = Math.min(
            2 * Math.min(cx, 1 - cx),
            (2 * Math.min(cy, 1 - cy)) / ratio,
        );
        const minW = Math.min(
            Math.max(
                MIN_CROP_PX / Math.max(1, turned.width),
                MIN_CROP_PX / Math.max(1, turned.height) / ratio,
            ),
            maxW,
        );
        const w = Math.min(Math.max(base.width * s, minW), maxW);
        const h = w * ratio;
        edit = {
            ...edit,
            crop: { x: cx - w / 2, y: cy - h / 2, width: w, height: h },
        };
    }

    function onPointerDown(e: PointerEvent) {
        const target = e.target as Element;
        const hit = target
            .closest("[data-handle]")
            ?.getAttribute("data-handle") as CropHandle | null;
        const inFrame = !!target.closest("[data-crop-frame]");
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        (e.currentTarget as Element).setPointerCapture(e.pointerId);
        if (pointers.size === 1 && (hit || inFrame)) {
            mode = hit ? "resize" : "move";
            handle = hit;
            primaryId = e.pointerId;
            startX = e.clientX;
            startY = e.clientY;
            startCrop = edit.crop;
        } else if (pointers.size === 2) {
            beginPinch();
        } else {
            mode = "none";
        }
    }

    function onPointerMove(e: PointerEvent) {
        const p = pointers.get(e.pointerId);
        if (!p) return;
        p.x = e.clientX;
        p.y = e.clientY;
        if (mode === "pinch") {
            if (pointers.size >= 2) applyPinch();
            return;
        }
        if (mode === "none" || e.pointerId !== primaryId) return;
        if (dispW <= 0 || dispH <= 0) return;
        const dx = (e.clientX - startX) / dispW;
        const dy = (e.clientY - startY) / dispH;
        if (mode === "move") {
            edit = { ...edit, crop: moveCrop(startCrop, dx, dy) };
        } else if (handle) {
            edit = {
                ...edit,
                crop: resizeCrop(startCrop, handle, dx, dy, {
                    aspect,
                    width: turned.width,
                    height: turned.height,
                    minPx: MIN_CROP_PX,
                }),
            };
        }
    }

    function onPointerEnd(e: PointerEvent) {
        if (!pointers.delete(e.pointerId)) return;
        if (mode === "pinch") {
            mode = "none";
        } else if (e.pointerId === primaryId) {
            mode = "none";
        }
        if (pointers.size === 0) {
            mode = "none";
            primaryId = -1;
        }
    }

    function onFrameKey(e: KeyboardEvent) {
        const dirs: Record<string, [number, number]> = {
            ArrowLeft: [-1, 0],
            ArrowRight: [1, 0],
            ArrowUp: [0, -1],
            ArrowDown: [0, 1],
        };
        const dir = dirs[e.key];
        if (!dir) return;
        e.preventDefault();
        e.stopPropagation();
        let dx = dir[0] * KEY_STEP;
        let dy = dir[1] * KEY_STEP;
        if (e.shiftKey) {
            // Resize from the south-east corner. With a fixed aspect, the
            // other axis follows so that the keys shrink as well as grow.
            if (aspect !== null && aspect > 0) {
                const k = turned.width / (aspect * turned.height);
                if (dx !== 0) dy = dx * k;
                else dx = dy / k;
            }
            edit = {
                ...edit,
                crop: resizeCrop(edit.crop, "se", dx, dy, {
                    aspect,
                    width: turned.width,
                    height: turned.height,
                    minPx: MIN_CROP_PX,
                }),
            };
        } else {
            edit = { ...edit, crop: moveCrop(edit.crop, dx, dy) };
        }
    }

    const frameStyle = $derived(
        `left: ${edit.crop.x * dispW}px; top: ${edit.crop.y * dispH}px; width: ${edit.crop.width * dispW}px; height: ${edit.crop.height * dispH}px;`,
    );
</script>

<div
    class="relative w-full h-full overflow-hidden select-none"
    bind:clientWidth={boxW}
    bind:clientHeight={boxH}
    role="region"
    aria-label={label}
>
    {#if dispW > 0 && dispH > 0}
        <div
            class="crop-surface absolute"
            style="left: {offX}px; top: {offY}px; width: {dispW}px; height: {dispH}px;"
            onpointerdown={onPointerDown}
            onpointermove={onPointerMove}
            onpointerup={onPointerEnd}
            onpointercancel={onPointerEnd}
            role="presentation"
        >
            <canvas
                bind:this={canvas}
                class="block w-full h-full pointer-events-none"
                draggable="false"
                aria-hidden="true"
            ></canvas>

            <!-- The crop frame is a focusable group that takes the arrow keys. -->
            <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
            <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
            <div
                class="crop-frame absolute"
                style={frameStyle}
                data-crop-frame
                role="group"
                tabindex="0"
                aria-label={t("imageEditor.cropArea")}
                onkeydown={onFrameKey}
            >
                <span class="thirds v"></span>
                <span class="thirds v second"></span>
                <span class="thirds h"></span>
                <span class="thirds h second"></span>
                {#each HANDLES as h (h.handle)}
                    <span
                        class="handle {h.handle}"
                        data-handle={h.handle}
                        style="left: {h.left}%; top: {h.top}%;"
                        aria-hidden="true"
                    >
                        <span class="dot"></span>
                    </span>
                {/each}
            </div>
        </div>
    {/if}
</div>

<style>
    .crop-surface {
        touch-action: none;
        -webkit-user-select: none;
        user-select: none;
    }

    .crop-frame {
        border: 2px solid #fff;
        box-shadow: 0 0 0 9999px rgba(0, 0, 0, 0.55);
        cursor: move;
        outline: none;
    }

    .crop-frame:focus-visible {
        outline: 2px solid #fff;
        outline-offset: 2px;
    }

    .thirds {
        position: absolute;
        background: rgba(255, 255, 255, 0.45);
        pointer-events: none;
    }
    .thirds.v {
        top: 0;
        bottom: 0;
        width: 1px;
        left: 33.333%;
    }
    .thirds.v.second {
        left: 66.666%;
    }
    .thirds.h {
        left: 0;
        right: 0;
        height: 1px;
        top: 33.333%;
    }
    .thirds.h.second {
        top: 66.666%;
    }

    /* 40 px hit area on each handle, centred on the edge or corner. */
    .handle {
        position: absolute;
        width: 40px;
        height: 40px;
        transform: translate(-50%, -50%);
        display: flex;
        align-items: center;
        justify-content: center;
        touch-action: none;
    }
    .handle .dot {
        width: 12px;
        height: 12px;
        border-radius: 2px;
        background: #fff;
        border: 1px solid rgba(0, 0, 0, 0.5);
    }
    .handle.n,
    .handle.s {
        cursor: ns-resize;
    }
    .handle.e,
    .handle.w {
        cursor: ew-resize;
    }
    .handle.ne,
    .handle.sw {
        cursor: nesw-resize;
    }
    .handle.nw,
    .handle.se {
        cursor: nwse-resize;
    }
</style>

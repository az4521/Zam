/**
 * Hands one stream of preview frames (an encrypted image painting in as it
 * decrypts, see progressiveImage.ts) to every canvas showing that image: the
 * chat tile and, when it is opened mid-download, the lightbox.
 *
 * A canvas that attaches late is filled from one that already has a frame, so
 * a viewer opened between frames (or while an animation holds on a frame that
 * is still downloading) does not sit empty until the next one. That also works
 * from a canvas that has gone meanwhile: the tile swaps its loading box for the
 * final one, whose canvas carries on with the same picture.
 */
export interface FrameRelay {
    /** Draw `frame` on every attached canvas. Call while the frame is open. */
    draw(frame: VideoFrame): void;
    /** Paint frames onto `canvas` until the returned function is called.
     *  `onFrame` runs after each one lands on it, `onClear` when `discard`
     *  has blanked it. */
    attach(
        canvas: HTMLCanvasElement,
        onFrame?: FrameHandler,
        onClear?: () => void,
    ): () => void;
    /** The real image shows: stop keeping a picture for canvases to come. */
    release(): void;
    /** The frames must not be seen any more (the file failed its integrity
     *  check, or another image follows): blank every canvas. */
    discard(): void;
}

type FrameHandler = (canvas: HTMLCanvasElement) => void;

interface Sink {
    canvas: HTMLCanvasElement;
    onFrame?: FrameHandler;
    onClear?: () => void;
    painted: boolean;
}

export function createFrameRelay(): FrameRelay {
    const sinks = new Set<Sink>();
    // The canvas painted most recently, kept when it detaches.
    let last: HTMLCanvasElement | null = null;

    function paint(
        sink: Sink,
        source: CanvasImageSource,
        w: number,
        h: number,
    ): void {
        const { canvas } = sink;
        if (canvas.width !== w || canvas.height !== h) {
            canvas.width = w;
            canvas.height = h;
        }
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(source, 0, 0, w, h);
        sink.painted = true;
        last = canvas;
        sink.onFrame?.(canvas);
    }

    return {
        draw(frame) {
            for (const sink of sinks) {
                paint(sink, frame, frame.displayWidth, frame.displayHeight);
            }
        },
        attach(canvas, onFrame, onClear) {
            const sink: Sink = { canvas, onFrame, onClear, painted: false };
            let source = last;
            for (const other of sinks) {
                if (!other.painted) continue;
                source = other.canvas;
                break;
            }
            if (source) paint(sink, source, source.width, source.height);
            sinks.add(sink);
            return () => {
                sinks.delete(sink);
            };
        },
        release() {
            last = null;
        },
        discard() {
            last = null;
            for (const sink of sinks) {
                sink.canvas.width = 0;
                sink.canvas.height = 0;
                sink.painted = false;
                sink.onClear?.();
            }
        },
    };
}

/** `use:frameSink={{ relay, onFrame, onClear }}`: attach a canvas to a
 *  FrameRelay for as long as it is mounted. A null relay attaches nothing. */
export function frameSink(
    canvas: HTMLCanvasElement,
    params: {
        relay: FrameRelay | null | undefined;
        onFrame?: FrameHandler;
        onClear?: () => void;
    },
) {
    // Through wrappers so new callbacks don't need a re-attach.
    const onFrame = () => params.onFrame?.(canvas);
    const onClear = () => params.onClear?.();
    let detach = params.relay?.attach(canvas, onFrame, onClear);
    return {
        update(next: typeof params) {
            const relayChanged = next.relay !== params.relay;
            params = next;
            if (!relayChanged) return;
            detach?.();
            detach = next.relay?.attach(canvas, onFrame, onClear);
        },
        destroy() {
            detach?.();
        },
    };
}

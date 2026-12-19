import { demuxWebmVideo, type WebmVideoFile } from "./webmDemux";

/**
 * Plays a WebM GIF on a canvas with WebCodecs, for browsers whose <video>
 * cannot play it or drops its alpha channel (webmPlayback.ts decides which).
 *
 * The colour stream and, when the file has one, the alpha stream (a second
 * bitstream whose luma is the alpha plane) each get their own VideoDecoder.
 * Frames are matched by sequence number, which is stored as the chunk
 * timestamp so the decoders hand it back unchanged; the sequence runs on
 * across loops, so a loop never mixes frames from two passes.
 *
 * The visible canvas always uses its 2D context. Composition runs either in
 * WebGL on a detached canvas (both planes as textures, premultiplied output,
 * then drawn onto the visible canvas) or in 2D directly (colour drawn, alpha
 * copied from the alpha frame's luma into the pixels' alpha). WebGL is
 * self-healing: any setup failure, lost context, GL error or exception while
 * drawing switches this player to 2D for the rest of its life, and the frame
 * that failed is redrawn in 2D, so playback never stops on a WebGL problem.
 * Only MAX_AHEAD frame pairs are ever held, and every VideoFrame is closed
 * once it is drawn.
 */

export interface WebmCanvasPlayer {
    play(): void;
    pause(): void;
    readonly paused: boolean;
    readonly width: number;
    readonly height: number;
    destroy(): void;
}

export interface WebmCanvasPlayerOptions {
    /** Playback failed after the first frame was shown. The player is destroyed when this runs. */
    onError?: (err: unknown) => void;
    /** Compose in 2D only, never WebGL. For tests and for browsers known to misbehave. */
    force2d?: boolean;
}

/** Decoded frame pairs held ahead of the one on screen. */
const MAX_AHEAD = 3;
/** A first frame that does not decode within this long is a failure. */
const FIRST_FRAME_TIMEOUT_MS = 8000;
/** Shown for a frame whose duration the file does not state (GIF-like default). */
const FALLBACK_DURATION_US = 100_000;

const CODEC_STRINGS: Record<WebmVideoFile["codec"], string> = {
    vp8: "vp8",
    vp9: "vp09.00.10.08",
};

interface Pending {
    colour?: VideoFrame;
    /** undefined: alpha not decoded yet. null: this frame is opaque (no alpha data). */
    alpha?: VideoFrame | null;
    durationUs: number;
}

const VERTEX_SHADER = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
    v_uv = vec2((a_pos.x + 1.0) * 0.5, (1.0 - a_pos.y) * 0.5);
    gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

const FRAGMENT_SHADER = `
precision mediump float;
uniform sampler2D u_color;
uniform sampler2D u_alpha;
uniform float u_no_alpha;
varying vec2 v_uv;
void main() {
    vec3 c = texture2D(u_color, v_uv).rgb;
    float a = u_no_alpha > 0.5 ? 1.0 : texture2D(u_alpha, v_uv).r;
    // The canvas is premultiplied, so the colour is multiplied out here.
    gl_FragColor = vec4(c * a, a);
}`;

/** A WebGL compositor on its own detached canvas. Throws on any draw error. */
interface GlComposer {
    readonly canvas: HTMLCanvasElement;
    draw(colour: VideoFrame, alpha: VideoFrame | null): void;
    healthy(): boolean;
    dispose(): void;
}

function compileShader(
    gl: WebGLRenderingContext,
    type: number,
    source: string,
): WebGLShader | null {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
}

function makeTexture(
    gl: WebGLRenderingContext,
    unit: number,
): WebGLTexture | null {
    const tex = gl.createTexture();
    if (!tex) return null;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return tex;
}

/** Null when WebGL is missing or any setup step fails; never throws. */
function createGlComposer(width: number, height: number): GlComposer | null {
    try {
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const gl = canvas.getContext("webgl", {
            premultipliedAlpha: true,
            alpha: true,
            antialias: false,
            depth: false,
            stencil: false,
        }) as WebGLRenderingContext | null;
        if (!gl) return null;

        const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
        const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
        if (!vs || !fs) return null;
        const program = gl.createProgram();
        if (!program) return null;
        gl.attachShader(program, vs);
        gl.attachShader(program, fs);
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
        gl.useProgram(program);

        const quad = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, quad);
        gl.bufferData(
            gl.ARRAY_BUFFER,
            new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
            gl.STATIC_DRAW,
        );
        const posLoc = gl.getAttribLocation(program, "a_pos");
        gl.enableVertexAttribArray(posLoc);
        gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

        gl.uniform1i(gl.getUniformLocation(program, "u_color"), 0);
        gl.uniform1i(gl.getUniformLocation(program, "u_alpha"), 1);
        const noAlphaLoc = gl.getUniformLocation(program, "u_no_alpha");

        const colourTex = makeTexture(gl, 0);
        const alphaTex = makeTexture(gl, 1);
        if (!colourTex || !alphaTex) return null;

        gl.viewport(0, 0, width, height);
        gl.disable(gl.BLEND);
        gl.clearColor(0, 0, 0, 0);

        return {
            canvas,
            draw(colour, alpha) {
                gl.activeTexture(gl.TEXTURE0);
                gl.bindTexture(gl.TEXTURE_2D, colourTex);
                gl.texImage2D(
                    gl.TEXTURE_2D,
                    0,
                    gl.RGBA,
                    gl.RGBA,
                    gl.UNSIGNED_BYTE,
                    colour as unknown as TexImageSource,
                );
                if (alpha) {
                    gl.activeTexture(gl.TEXTURE1);
                    gl.bindTexture(gl.TEXTURE_2D, alphaTex);
                    gl.texImage2D(
                        gl.TEXTURE_2D,
                        0,
                        gl.RGBA,
                        gl.RGBA,
                        gl.UNSIGNED_BYTE,
                        alpha as unknown as TexImageSource,
                    );
                }
                gl.uniform1f(noAlphaLoc, alpha ? 0 : 1);
                gl.clear(gl.COLOR_BUFFER_BIT);
                gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
            },
            healthy() {
                return !gl.isContextLost() && gl.getError() === gl.NO_ERROR;
            },
            dispose() {
                gl.getExtension("WEBGL_lose_context")?.loseContext();
            },
        };
    } catch {
        return null;
    }
}

/**
 * Compose one frame in 2D on a detached scratch canvas, then draw that
 * canvas onto the visible one. Safari 16.4-16.x does not repaint a canvas
 * after drawing a VideoFrame or putImageData straight onto it (WebKit bugs
 * 109100283 and 259584); drawing a plain canvas source does invalidate.
 * The alpha frame's luma (plane 0 of its default layout, which is luma for
 * NV12 as well as I420) is written into the pixels' alpha; copyTo is async.
 */
async function compose2d(
    ctx: CanvasRenderingContext2D,
    scratch: HTMLCanvasElement,
    scratchCtx: CanvasRenderingContext2D,
    colour: VideoFrame,
    alpha: VideoFrame | null,
    width: number,
    height: number,
): Promise<void> {
    scratchCtx.clearRect(0, 0, width, height);
    scratchCtx.drawImage(
        colour as unknown as CanvasImageSource,
        0,
        0,
        width,
        height,
    );
    if (alpha) {
        const out = new Uint8Array(alpha.allocationSize());
        const layout = await alpha.copyTo(out);
        const y = layout[0];
        const img = scratchCtx.getImageData(0, 0, width, height);
        const px = img.data;
        for (let row = 0; row < height; row++) {
            const start = y.offset + row * y.stride;
            for (let x = 0; x < width; x++)
                px[(row * width + x) * 4 + 3] = out[start + x];
        }
        scratchCtx.putImageData(img, 0, 0);
    }
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(scratch, 0, 0, width, height);
}

/**
 * Decode a whole WebM GIF onto `canvas` and loop it. Resolves once the first
 * frame is on the canvas. Rejects when the codec is unsupported, the file
 * cannot be read, or the first frame does not decode in time; the caller then
 * uses a <video> element instead.
 */
export async function createWebmCanvasPlayer(
    canvas: HTMLCanvasElement,
    bytes: Uint8Array,
    options: WebmCanvasPlayerOptions = {},
): Promise<WebmCanvasPlayer> {
    if (
        typeof VideoDecoder === "undefined" ||
        typeof EncodedVideoChunk === "undefined"
    )
        throw new Error("WebCodecs is not available");

    const file = demuxWebmVideo(bytes);
    const config: VideoDecoderConfig = {
        codec: CODEC_STRINGS[file.codec],
        codedWidth: file.width,
        codedHeight: file.height,
        optimizeForLatency: true,
    };
    const useAlpha =
        file.alphaMode && file.frames.some((f) => f.alpha !== undefined);
    const supported = await VideoDecoder.isConfigSupported(config);
    if (!supported.supported) throw new Error(`Unsupported ${file.codec} WebM`);

    const width = file.width;
    const height = file.height;
    canvas.width = width;
    canvas.height = height;
    // The visible canvas only ever gets a 2D context; WebGL draws elsewhere.
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("No 2D canvas context");
    let gl: GlComposer | null = options.force2d
        ? null
        : createGlComposer(width, height);
    let scratch: HTMLCanvasElement | null = null;
    let scratchCtx: CanvasRenderingContext2D | null = null;
    function scratchSurface() {
        if (!scratch) {
            scratch = document.createElement("canvas");
            scratch.width = width;
            scratch.height = height;
            scratchCtx = scratch.getContext("2d");
        }
        if (!scratchCtx) throw new Error("No scratch 2D canvas context");
        return { canvas: scratch, ctx: scratchCtx };
    }

    const frames = file.frames;
    const count = frames.length;
    const pending = new Map<number, Pending>();
    let fedSeq = 0;
    let nextSeq = 0;
    let nextAtMs = 0;
    let paused = true;
    let destroyed = false;
    let started = false;
    let firstQueued = false;
    let rafId: number | null = null;
    let chain: Promise<void> = Promise.resolve();

    let resolveFirst!: () => void;
    let rejectFirst!: (err: unknown) => void;
    const firstReady = new Promise<void>((resolve, reject) => {
        resolveFirst = resolve;
        rejectFirst = reject;
    });

    const durationOf = (seq: number) =>
        frames[seq % count].durationUs ?? FALLBACK_DURATION_US;
    const entryFor = (seq: number): Pending => {
        let entry = pending.get(seq);
        if (!entry) {
            entry = { durationUs: durationOf(seq) };
            pending.set(seq, entry);
        }
        return entry;
    };
    const isComplete = (e: Pending | undefined): boolean =>
        !!e && e.colour !== undefined && (!useAlpha || e.alpha !== undefined);

    function teardown() {
        if (destroyed) return;
        destroyed = true;
        paused = true;
        if (rafId !== null) cancelAnimationFrame(rafId);
        rafId = null;
        for (const d of [colourDec, alphaDec]) {
            if (d && d.state !== "closed") {
                try {
                    d.close();
                } catch {
                    // Already gone.
                }
            }
        }
        for (const p of pending.values()) {
            p.colour?.close();
            p.alpha?.close();
        }
        pending.clear();
        gl?.dispose();
        gl = null;
        scratch = null;
        scratchCtx = null;
    }

    function failWith(err: unknown) {
        if (destroyed) return;
        if (!started) {
            rejectFirst(err);
            teardown();
            return;
        }
        teardown();
        options.onError?.(err);
    }

    function onDecoded(frame: VideoFrame, isAlpha: boolean) {
        if (destroyed) {
            frame.close();
            return;
        }
        const entry = entryFor(frame.timestamp);
        if (isAlpha) entry.alpha = frame;
        else entry.colour = frame;
        checkFirst();
    }

    const colourDec = new VideoDecoder({
        output: (f) => onDecoded(f, false),
        error: (e) => failWith(e),
    });
    const alphaDec = useAlpha
        ? new VideoDecoder({
              output: (f) => onDecoded(f, true),
              error: (e) => failWith(e),
          })
        : null;
    try {
        colourDec.configure(config);
        alphaDec?.configure(config);
    } catch (err) {
        teardown();
        throw err;
    }

    /** Draw one frame pair: WebGL while it works, then 2D for the rest of the session. */
    async function drawFrame(colour: VideoFrame, alpha: VideoFrame | null) {
        if (gl) {
            try {
                gl.draw(colour, alpha);
                if (!gl.healthy()) throw new Error("WebGL draw error");
                ctx!.clearRect(0, 0, width, height);
                ctx!.drawImage(gl.canvas, 0, 0, width, height);
                return;
            } catch {
                // Self-heal: this player composes in 2D from now on.
                gl.dispose();
                gl = null;
            }
        }
        const s = scratchSurface();
        await compose2d(ctx!, s.canvas, s.ctx, colour, alpha, width, height);
    }

    function enqueueDraw(colour: VideoFrame, alpha: VideoFrame | null) {
        chain = chain
            .then(() => drawFrame(colour, alpha))
            .catch((err) => failWith(err))
            .finally(() => {
                colour.close();
                alpha?.close();
            });
    }

    /** Show the next frame if it is decoded. Returns false when it is not yet. */
    function showNext(now: number): boolean {
        const e = pending.get(nextSeq);
        if (!isComplete(e) || !e?.colour) return false;
        pending.delete(nextSeq);
        const durMs = e.durationUs / 1000;
        // On time: the next frame is due one duration after this one was due.
        // Late by more than a frame: restart the clock now rather than bursting.
        const base = now - nextAtMs > durMs ? now : nextAtMs;
        nextAtMs = base + durMs;
        nextSeq++;
        enqueueDraw(e.colour, e.alpha ?? null);
        return true;
    }

    function checkFirst() {
        if (started || destroyed || firstQueued) return;
        if (!isComplete(pending.get(0))) return;
        firstQueued = true;
        showNext(performance.now());
        chain = chain.then(() => {
            if (destroyed) return;
            started = true;
            resolveFirst();
        });
    }

    function feed() {
        while (!destroyed && fedSeq - nextSeq < MAX_AHEAD) {
            const seq = fedSeq;
            const f = frames[seq % count];
            const type = f.key ? "key" : "delta";
            colourDec.decode(
                new EncodedVideoChunk({ type, timestamp: seq, data: f.data }),
            );
            if (alphaDec) {
                if (f.alpha) {
                    alphaDec.decode(
                        new EncodedVideoChunk({
                            type,
                            timestamp: seq,
                            data: f.alpha,
                        }),
                    );
                } else {
                    entryFor(seq).alpha = null;
                }
            }
            fedSeq++;
        }
    }

    function schedule() {
        if (rafId === null && !paused && !destroyed)
            rafId = requestAnimationFrame(tick);
    }

    function tick(now: number) {
        rafId = null;
        if (destroyed || paused) return;
        try {
            feed();
            if (started && now >= nextAtMs) showNext(now);
        } catch (err) {
            failWith(err);
            return;
        }
        schedule();
    }

    const player: WebmCanvasPlayer = {
        play() {
            if (destroyed || !paused) return;
            paused = false;
            schedule();
        },
        pause() {
            if (destroyed) return;
            paused = true;
            if (rafId !== null) cancelAnimationFrame(rafId);
            rafId = null;
        },
        get paused() {
            return paused;
        },
        width,
        height,
        destroy() {
            teardown();
        },
    };

    try {
        feed();
    } catch (err) {
        teardown();
        throw err;
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
        timer = setTimeout(
            () => reject(new Error("First WebM frame timed out")),
            FIRST_FRAME_TIMEOUT_MS,
        );
    });
    try {
        await Promise.race([firstReady, timeout]);
    } catch (err) {
        teardown();
        throw err;
    } finally {
        clearTimeout(timer);
    }
    return player;
}

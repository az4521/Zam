import type { Movie, Sample } from "mp4box";

/**
 * The pictures of a short MP4, decoded with WebCodecs. Seeking a <video> from
 * one frame to the next and reading it back from the GPU took over 100 ms a
 * frame; this takes under 10.
 */

export interface DecodedFrame {
    /** Already scaled to the output size. The caller closes it. */
    bitmap: ImageBitmap;
    delayMs: number;
}

export interface FrameOptions {
    maxSide: number;
    maxFrames: number;
    /** Seconds; a longer clip gives null. */
    maxDuration?: number;
    signal?: AbortSignal;
}

/** Decoded frames waiting to be scaled. Each is a full-size picture. */
const MAX_PENDING = 8;
const MAX_FPS = 30;
const IDENTITY = [0x10000, 0, 0, 0, 0x10000];

/** Keep every how many-th of `count` frames, to stay within both limits. */
export function frameStep(
    count: number,
    seconds: number,
    maxFrames: number,
): number {
    const wanted = Math.min(
        maxFrames,
        Math.max(1, Math.round(seconds * MAX_FPS)),
    );
    return Math.max(1, Math.ceil(count / wanted));
}

/** Null when the file or this browser needs the <video> way instead. */
export async function decodeMp4Frames(
    clip: Blob,
    { maxSide, maxFrames, maxDuration, signal }: FrameOptions,
): Promise<{ frames: DecodedFrame[]; width: number; height: number } | null> {
    if (
        typeof VideoDecoder === "undefined" ||
        typeof createImageBitmap !== "function"
    )
        return null;
    const { createFile, DataStream, Endianness, MP4BoxBuffer } =
        await import("mp4box");
    const file = createFile(true);
    const samples: Sample[] = [];
    let info: Movie | null = null;
    file.onReady = (movie) => {
        info = movie;
        const id = movie.videoTracks[0]?.id;
        if (id === undefined) return;
        file.setExtractionOptions(id, null, { nbSamples: 1000 });
        file.start();
    };
    file.onSamples = (_id, _user, batch) => samples.push(...batch);
    file.appendBuffer(
        MP4BoxBuffer.fromArrayBuffer(await clip.arrayBuffer(), 0),
    );
    file.flush();

    const track = (info as Movie | null)?.videoTracks[0];
    if (!track?.video || samples.length === 0) return null;
    // A rotated or flipped clip: the <video> element applies the matrix.
    const matrix = track.matrix ? [...track.matrix] : IDENTITY;
    if (IDENTITY.some((v, i) => matrix[i] !== v)) return null;
    const seconds =
        samples.reduce((sum, s) => sum + s.duration, 0) / samples[0].timescale;
    if (maxDuration !== undefined && seconds > maxDuration) return null;

    // The decoder's setup data: the codec's own box without its 8-byte header.
    const entry = file.getTrackById(track.id).mdia.minf.stbl.stsd
        .entries[0] as unknown as Record<
        string,
        { write(stream: unknown): void } | undefined
    >;
    const box = entry.avcC ?? entry.hvcC ?? entry.vpcC ?? entry.av1C;
    let description: Uint8Array | undefined;
    if (box) {
        const stream = new DataStream();
        stream.endianness = Endianness.BIG_ENDIAN;
        box.write(stream);
        description = new Uint8Array(stream.buffer).slice(8);
    }
    const config: VideoDecoderConfig = {
        codec: track.codec,
        codedWidth: track.video.width,
        codedHeight: track.video.height,
        description,
        // The pictures are read back on the CPU anyway.
        hardwareAcceleration: "prefer-software",
    };
    const support = await VideoDecoder.isConfigSupported(config).catch(
        () => null,
    );
    if (!support?.supported) return null;

    const step = frameStep(samples.length, seconds, maxFrames);
    const frames: DecodedFrame[] = [];
    let width = 0;
    let height = 0;
    let index = 0;
    let pending = 0;
    let failure: unknown = null;
    let chain: Promise<void> = Promise.resolve();
    const decoder = new VideoDecoder({
        output: (frame) => {
            const at = index++;
            const delayMs = (frame.duration ?? 0) / 1000;
            if (at % step !== 0) {
                const last = Math.floor(at / step);
                frame.close();
                chain = chain.then(() => {
                    if (frames[last]) frames[last].delayMs += delayMs;
                });
                return;
            }
            pending++;
            chain = chain.then(async () => {
                try {
                    if (!width) {
                        const w = frame.displayWidth;
                        const h = frame.displayHeight;
                        const scale = Math.min(1, maxSide / Math.max(w, h));
                        width = Math.max(1, Math.round(w * scale));
                        height = Math.max(1, Math.round(h * scale));
                    }
                    const bitmap = await createImageBitmap(frame, {
                        resizeWidth: width,
                        resizeHeight: height,
                        resizeQuality: "high",
                    });
                    frames.push({ bitmap, delayMs });
                } catch (err) {
                    failure ??= err;
                } finally {
                    frame.close();
                    pending--;
                }
            });
        },
        error: (err) => (failure ??= err),
    });
    try {
        decoder.configure(config);
        for (const s of samples) {
            if (signal?.aborted)
                throw new DOMException("aborted", "AbortError");
            if (failure) throw failure;
            if (!s.data) return null;
            decoder.decode(
                new EncodedVideoChunk({
                    type: s.is_sync ? "key" : "delta",
                    timestamp: (s.cts * 1e6) / s.timescale,
                    duration: (s.duration * 1e6) / s.timescale,
                    data: s.data as BufferSource,
                }),
            );
            // Let the output callbacks run, then catch up with them.
            while (
                !failure &&
                (decoder.decodeQueueSize > MAX_PENDING || pending > MAX_PENDING)
            ) {
                await new Promise((r) => setTimeout(r, 0));
                await chain;
            }
        }
        await decoder.flush();
        await chain;
        if (failure) throw failure;
        return frames.length ? { frames, width, height } : null;
    } catch (err) {
        await chain;
        for (const f of frames) f.bitmap.close();
        throw err;
    } finally {
        if (decoder.state !== "closed") decoder.close();
    }
}

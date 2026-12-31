// Plays short built-in clips and reads the picture back, so a broken GPU video
// path (black, wrong colours, stops after some frames) shows as text in a
// report. Every clip is three bars, red, green and blue, under a white strip.

export interface TestClip {
    name: string;
    file: string;
    type: string;
    frames: number;
}

export const TEST_CLIPS: TestClip[] = [
    ["H.264 1080p", "h264-8.mp4", 'video/mp4; codecs="avc1.640028"'],
    ["HEVC 10-bit 4K", "hevc-10.mp4", 'video/mp4; codecs="hvc1.2.4.L150.90"'],
    [
        "HEVC 10-bit 4K HDR",
        "hevc-10-hdr.mp4",
        'video/mp4; codecs="hvc1.2.4.L150.90"',
    ],
    ["VP9 10-bit 1080p", "vp9-10.webm", 'video/webm; codecs="vp09.02.40.10"'],
    ["AV1 10-bit 1080p", "av1-10.mp4", 'video/mp4; codecs="av01.0.08M.10"'],
].map(([name, file, type]) => ({ name, file, type, frames: 90 }));

export type Rgb = [number, number, number];
export type Picture = "ok" | "black" | "wrong";

export interface ClipResult {
    /** The media element's error, or that it never finished. */
    error: string | null;
    /** What the three bars look like; null when no frame was shown. */
    picture: Picture | null;
    bars: Rgb[];
    frames: number;
    dropped: number;
}

/** Whether the bars read back from left to right are red, green and blue. HDR
 *  and drivers shift the shades, so only the strongest channel counts. */
export function judgeBars(bars: Rgb[]): Picture {
    if (bars.every((bar) => Math.max(...bar) < 24)) return "black";
    const right = bars.every((bar, i) =>
        bar.every((v, channel) => channel === i || bar[i] > v + 40),
    );
    return bars.length === 3 && right ? "ok" : "wrong";
}

export const clipPassed = (clip: TestClip, r: ClipResult): boolean =>
    !r.error && r.picture === "ok" && r.frames >= clip.frames * 0.9;

function readBars(video: HTMLVideoElement): Rgb[] {
    const canvas = document.createElement("canvas");
    canvas.width = 30;
    canvas.height = 20;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return [];
    ctx.drawImage(video, 0, 0, 30, 20);
    return [5, 15, 25].map((x) => {
        const [r, g, b] = ctx.getImageData(x, 12, 1, 1).data;
        return [r, g, b];
    });
}

/** Plays `clip` in `video` from start to end. */
export async function playTestClip(
    clip: TestClip,
    video: HTMLVideoElement,
    timeoutMs = 15_000,
): Promise<ClipResult> {
    const result: ClipResult = {
        error: null,
        picture: null,
        bars: [],
        frames: 0,
        dropped: 0,
    };
    let url = "";
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
        const response = await fetch(`/debug-video/${clip.file}`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        url = URL.createObjectURL(
            new Blob([await response.arrayBuffer()], { type: clip.type }),
        );
        const ended = new Promise<void>((resolve, reject) => {
            video.onended = () => resolve();
            video.onerror = () =>
                reject(
                    new Error(
                        video.error?.message ||
                            `MediaError ${video.error?.code ?? "?"}`,
                    ),
                );
            timer = setTimeout(
                () =>
                    reject(
                        new Error(
                            `stopped at ${video.currentTime.toFixed(2)} s`,
                        ),
                    ),
                timeoutMs,
            );
        });
        // A play() refused by an error rejects as well; report the error.
        ended.catch(() => {});
        video.muted = true;
        video.src = url;
        void video.play().catch(() => {});
        await ended;
    } catch (e) {
        result.error = (e as Error)?.message ?? String(e);
    } finally {
        clearTimeout(timer);
        video.onended = video.onerror = null;
    }
    const quality = video.getVideoPlaybackQuality?.();
    result.frames = quality?.totalVideoFrames ?? 0;
    result.dropped = quality?.droppedVideoFrames ?? 0;
    try {
        if (video.videoWidth && video.readyState >= 2) {
            result.bars = readBars(video);
            result.picture = judgeBars(result.bars);
        }
    } catch (e) {
        result.error ??= (e as Error)?.message ?? String(e);
    }
    // The last picture stays up, to compare with what was read back.
    if (url) setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return result;
}

export function describeResult(clip: TestClip, r: ClipResult): string {
    return [
        clipPassed(clip, r) ? "OK" : "FAILED",
        `${r.frames} frames, ${r.dropped} dropped`,
        r.picture ? `picture ${r.picture}` : "no picture",
        r.bars.map((bar) => bar.join(",")).join(" / "),
        r.error,
    ]
        .filter(Boolean)
        .join("; ");
}

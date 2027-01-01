<script lang="ts">
    import { t } from "$lib/i18n";
    import { touchReveal } from "$lib/actions/touchReveal";
    import { untrack, type ComponentProps, type Snippet } from "svelte";
    import {
        mxcToHttp,
        saveAttachment,
        fetchDecryptedAttachmentBlob,
        fetchRawAttachment,
        fetchRawDecryptedAttachment,
        explainMediaFailure,
    } from "$lib/matrix/client";
    import {
        mediaFailureLabel,
        type MediaFailure,
    } from "$lib/utils/mediaFailure";
    import { saveErrorText, saveObjectUrl } from "$lib/utils/saveFile";
    import { showErrorToast } from "$lib/stores/toasts.svelte";
    import { settingsState } from "$lib/stores/settings.svelte";
    import {
        videoSource,
        videoPoster,
        formatMediaDuration,
    } from "$lib/utils/roomMedia";
    import { videoBoxAspect, videoBoxStyle } from "$lib/utils/videoBox";
    import {
        learnMediaSize,
        learnedMediaSize,
    } from "$lib/utils/learnedMediaSize";
    import { pauseOffscreen } from "$lib/actions/pauseOffscreen";
    import { parkOffscreen } from "$lib/actions/parkOffscreen";
    import { cancelOffscreenImage } from "$lib/actions/cancelOffscreenImage";
    import { authedVideoSrc } from "$lib/actions/authedVideoSrc";
    import { releaseDecoder } from "$lib/actions/releaseDecoder";
    import { rememberVolume } from "$lib/actions/rememberVolume";
    import { videoNeedsAuthedStream } from "$lib/matrix/videoStream";
    import LoadingRim from "$lib/components/ui/LoadingRim.svelte";
    import { rimFraction } from "$lib/utils/mediaRim";
    import type { DownloadProgress } from "$lib/utils/downloadProgress";
    import { safeAttachmentMimeType } from "$lib/utils/attachmentMime";
    import { isGifVideoInfo, isSequenceContent } from "$lib/utils/gifVideo";
    import { reducedMotionActive } from "$lib/utils/motionPreference";
    import { playWhenVisible, whenNear } from "$lib/actions/playWhenVisible";
    import { STREAM_KEEP_MAX_BYTES } from "$lib/utils/streamThresholds";
    import {
        needsCanvasWebmPlayer,
        skipVideoElementForWebm,
    } from "$lib/utils/webmPlayback";
    import { webmCanvasGif } from "$lib/actions/webmCanvasGif";
    import WebmMediaPlayer from "./WebmMediaPlayer.svelte";
    import LazyLightbox from "$lib/components/ui/LazyLightbox.svelte";

    interface Props {
        /** An m.video event's content. */
        content: Record<string, unknown>;
        /** The original file name (MSC2530), shown on the play card. */
        filename: string;
        /** Extra control drawn over the video (the favourite star), told
         *  whether it sits on the unplayed poster or the playing video. The
         *  box it sits in is `relative group/vid`. */
        overlay?: Snippet<["poster" | "player"]>;
        /** The star in the Lightbox a GIF opens in, as MessageItem saves it.
         *  Unset when the file gets no star, here or in `overlay`. */
        favourite?: ComponentProps<typeof LazyLightbox>["favourite"];
    }
    let { content, filename, overlay, favourite }: Props = $props();

    // Video: nothing is requested until the user clicks play, and then the
    // <video> element streams the media URL itself rather than us buffering the
    // whole file into a blob first. The service worker (static/sw.js) injects
    // the access token into every element-initiated request under
    // /_matrix/client/v1/media/, which is the same path every <img> in this
    // timeline already depends on, so a bare `src` is authenticated.
    //
    // Buffering first was actively harmful: continuwuity/tuwunel send no
    // Content-Length and ignore Range on a media download (verified: a ranged
    // request gets a plain 200 of the whole file), so a blob fetch has
    // no progress to report AND cannot start playback early — a 20 MB clip sat
    // on a bare spinner until every byte had landed, by which point the click's
    // user-activation window had expired, `autoplay` was refused, and the video
    // mounted paused on a black first frame. That reads as "it does not play".
    let videoAttempt = $state(0);
    let videoFailed = $state(false);
    let videoThumbFailed = $state(false);
    // Video source and state
    const videoSrc = $derived(videoSource(content));
    let encryptedVideoUrl = $state<string | null>(null);
    let videoDecrypting = $state(false);
    // Why the encrypted video could not be loaded, when it could not.
    let videoDecryptFailure = $state<MediaFailure | null>(null);
    let videoDecryptAttempt = $state(0);
    let videoPlayRequested = $state(false);
    // An encrypted video plays while it downloads: the bytes are decrypted on
    // the fly instead of waiting for the whole file
    // (see videoStream.ts for what that does to integrity checking).
    let videoStreamEncrypted = $state(false);
    // True once the element has enough data to start; until then a streamed
    // video shows download progress over its black box.
    let videoStreamReady = $state(false);
    // A plain (unencrypted) stream that broke retries once as a full download.
    let videoForceBlob = $state(false);
    let videoProgress = $state<DownloadProgress | null>(null);
    const videoFraction = $derived(rimFraction(videoProgress));
    const videoSize = $derived.by(() => {
        const size = (content?.info as Record<string, unknown> | undefined)
            ?.size;
        return typeof size === "number" && Number.isFinite(size) && size > 0
            ? size
            : null;
    });
    const encryptedStreamUrl = $derived(
        videoStreamEncrypted && videoSrc?.kind === "encrypted"
            ? mxcToHttp(videoSrc.file.url)
            : null,
    );

    // Without a controlling service worker (Tor Browser has none; a hard
    // reload starts uncontrolled) that bare `src` 401s, so the plain video is
    // instead streamed with the token through MediaSource (videoStream.ts).
    // Chosen up front when there's no worker, and as a one-shot retry when the
    // bare `src` fails anyway (a worker that hasn't received the token yet).
    let videoUseStream = $state(false);
    const videoStreamUrl = $derived(
        videoUseStream && videoSrc?.kind === "plain"
            ? mxcToHttp(videoSrc.mxc)
            : null,
    );
    const videoMimetype = $derived(
        typeof (content?.info as Record<string, unknown> | undefined)
            ?.mimetype === "string"
            ? ((content?.info as Record<string, unknown>).mimetype as string)
            : null,
    );
    // The URL the player's <video> is given: the plain media URL, nothing while
    // the stream route feeds it, or the decrypted blob.
    const playerSrc = $derived(
        videoSrc?.kind === "plain"
            ? videoStreamUrl
                ? undefined
                : mxcToHttp(videoSrc.mxc)
            : encryptedStreamUrl
              ? undefined
              : encryptedVideoUrl,
    );
    // Options for the authed source action on the player's <video>.
    const authedVideoParams = $derived({
        url: videoStreamUrl ?? encryptedStreamUrl,
        mimetype: videoMimetype,
        decrypt:
            encryptedStreamUrl && videoSrc?.kind === "encrypted"
                ? videoSrc.file
                : undefined,
        expectedSize: videoSize,
        forceBlob: videoForceBlob,
        onProgress: (p: DownloadProgress) => (videoProgress = p),
        onData: keepStreamedChunk,
        onDownloaded: keepStreamedVideo,
        onError: () =>
            encryptedStreamUrl
                ? fallBackToVerifiedDownload()
                : onPlainStreamBroke(),
    });

    // The bytes of a small encrypted video being streamed, kept so it does not
    // have to download again (see STREAM_KEEP_MAX_BYTES). They only become a
    // blob once the whole file has passed its integrity check. Null: not kept.
    let streamedChunks: Uint8Array<ArrayBuffer>[] | null = null;
    let streamedBytes = 0;
    let streamedBlobUrl: string | null = null;
    function keepStreamedChunk(chunk: Uint8Array) {
        if (!streamedChunks) return;
        streamedBytes += chunk.length;
        if (streamedBytes > STREAM_KEEP_MAX_BYTES) streamedChunks = null;
        else streamedChunks.push(chunk.slice());
    }
    function keepStreamedVideo() {
        const chunks = streamedChunks;
        streamedChunks = null;
        if (!chunks || encryptedVideoUrl) return;
        streamedBlobUrl = URL.createObjectURL(
            new Blob(chunks, {
                type: safeAttachmentMimeType(videoMimetype),
            }),
        );
        encryptedVideoUrl = streamedBlobUrl;
    }

    function onVideoError() {
        if (videoSrc?.kind === "plain" && !videoUseStream) {
            videoUseStream = true;
            videoAttempt += 1;
            return;
        }
        if (videoStreamEncrypted) return fallBackToVerifiedDownload();
        onPlainStreamBroke();
    }

    // The MediaSource route can fail on a file the browser would still play
    // whole (e.g. an audio+video WebM whose blocks are not strictly ordered).
    // Try once more as a plain download before giving up.
    function onPlainStreamBroke() {
        if (videoUseStream && !videoForceBlob) {
            videoForceBlob = true;
            videoAttempt += 1;
            return;
        }
        // A plain (non-GIF) WebM this <video> cannot play: draw it on the
        // canvas player instead (muted and looping, it has no audio).
        if (
            !gifCandidate &&
            !webmFallback &&
            !gifCanvasFailed &&
            needsCanvasWebmPlayer(videoMimetype)
        ) {
            webmFallback = true;
            gifCanvasReady = false;
            videoStreamReady = false;
            videoAttempt += 1;
            return;
        }
        videoFailed = true;
    }

    // A streamed encrypted video that could not be played (hash mismatch at the
    // end, a network error, a codec MediaSource refuses) drops back to the
    // download-verify-play path, which either plays it or says it is corrupt.
    function fallBackToVerifiedDownload() {
        if (!videoStreamEncrypted) return;
        videoStreamEncrypted = false;
        videoStreamReady = false;
        // A sequence was already downloaded whole and checked, and the bytes
        // that path would play are not relabelled as a video.
        if (isSequence) {
            videoFailed = true;
            return;
        }
        // The file did arrive whole and verified: play that copy.
        if (encryptedVideoUrl) {
            videoAttempt += 1;
            return;
        }
        videoPlayRequested = true;
        videoDecrypting = true;
    }

    // A played clip that is paused (or over) and scrolled well away is
    // unmounted, which frees its decoder's video memory; playing it again
    // picks up at `resumeAt`. See actions/parkOffscreen.
    let parked = $state(false);
    let resumeAt = $state(0);
    function parkVideo(at: number) {
        resumeAt = at;
        parked = true;
    }

    function playVideo() {
        parked = false;
        videoFailed = false;
        if (!gifCandidate) gifCanvasFailed = false;
        // A WebM GIF drawn by the canvas player fetches its whole file itself
        // (no MediaSource stream, no separate decrypt): just remount the player.
        if (useGifCanvas) {
            gifCanvasReady = false;
            videoAttempt += 1;
            return;
        }
        // The stream route is also what relabels a sequence as a video.
        if (videoNeedsAuthedStream() || isSequence) videoUseStream = true;
        videoAttempt += 1;
        if (
            videoSrc?.kind === "encrypted" &&
            !encryptedVideoUrl &&
            (typeof MediaSource !== "undefined" || isSequence)
        ) {
            videoStreamEncrypted = true;
            videoStreamReady = false;
            videoProgress = null;
            // The kept copy is what Download saves and the Lightbox plays, and
            // a sequence's own bytes don't play.
            streamedChunks = isSequence ? null : [];
            streamedBytes = 0;
            return;
        }
        // Streamed to the end earlier and kept: play the copy.
        if (streamedBlobUrl && encryptedVideoUrl === streamedBlobUrl) {
            videoStreamEncrypted = false;
            return;
        }
        if (videoSrc?.kind === "encrypted") {
            videoPlayRequested = true;
            // Show the spinner from this frame on, not an empty <video> until
            // the decrypt effect runs. Only when there is no blob yet: a retry
            // after a playback error reuses the blob and the effect won't re-run.
            if (!encryptedVideoUrl) videoDecrypting = true;
        }
    }

    // Decrypt video when play is requested. Keyed on the ciphertext mxc, not
    // the `videoSrc` object: `content` re-derives on every timeline tick, and
    // a fresh object here would revoke the blob URL under a playing <video>.
    const encryptedVideoKey = $derived(
        videoSrc?.kind === "encrypted" ? videoSrc.file.url : null,
    );
    $effect(() => {
        if (encryptedVideoKey === null || !videoPlayRequested) return;
        // Depend on attempt counter for retry
        void videoDecryptAttempt;
        const src = untrack(() => videoSrc);
        if (src?.kind !== "encrypted") return;

        videoDecrypting = true;
        videoDecryptFailure = null;
        videoProgress = null;
        let capturedUrl: string | null = null;
        // A decrypt that resolves after cleanup (unmount, retry, new source)
        // must revoke its own URL instead of publishing it.
        let cancelled = false;
        const abort = new AbortController();

        fetchDecryptedAttachmentBlob(src.file, src.mimetype ?? undefined, {
            expectedSize: untrack(() => videoSize),
            signal: abort.signal,
            onProgress: (p) => {
                if (!cancelled) videoProgress = p;
            },
        })
            .then((url) => {
                if (cancelled) {
                    URL.revokeObjectURL(url);
                    return;
                }
                capturedUrl = url;
                encryptedVideoUrl = url;
                videoDecrypting = false;
            })
            .catch(async (err: unknown) => {
                if (cancelled) return;
                console.warn("Failed to load encrypted video", err);
                const failure = await explainMediaFailure(
                    err,
                    src.file.url,
                    untrack(() => videoSize),
                );
                if (cancelled) return;
                videoDecrypting = false;
                videoDecryptFailure = failure;
            });

        return () => {
            cancelled = true;
            abort.abort();
            if (capturedUrl) URL.revokeObjectURL(capturedUrl);
            encryptedVideoUrl = null;
        };
    });

    // The kept copy of a streamed video goes with the source it came from.
    $effect(() => {
        void encryptedVideoKey;
        return () => {
            streamedChunks = null;
            if (!streamedBlobUrl) return;
            URL.revokeObjectURL(streamedBlobUrl);
            if (encryptedVideoUrl === streamedBlobUrl) encryptedVideoUrl = null;
            streamedBlobUrl = null;
        };
    });

    /**
     * Save the video as sent. The element's own download control can't do it:
     * the player holds a MediaSource or blob URL, which mobile browsers fail to
     * save, so that control is hidden (`nodownload`) and this stands in.
     */
    async function downloadVideo(e: MouseEvent) {
        e.stopPropagation();
        const quiet = e.shiftKey;
        const src = videoSrc;
        if (!src) return;
        try {
            const name = filename || "video";
            // The held copy is owned by the effects above.
            if (src.kind === "encrypted" && encryptedVideoUrl) {
                await saveObjectUrl(encryptedVideoUrl, name, { quiet });
                return;
            }
            await saveAttachment(
                src.kind === "encrypted" ? src.file : mxcToHttp(src.mxc)!,
                name,
                {
                    quiet,
                    mime:
                        (src.kind === "encrypted" ? src.mimetype : null) ??
                        videoMimetype ??
                        undefined,
                },
            );
        } catch (err) {
            console.error("Failed to download video", err);
            showErrorToast(
                saveErrorText(
                    err,
                    t("roomMediaPanel.failedToDownloadAttachment"),
                ),
            );
        }
    }

    function retryVideoDecrypt() {
        videoDecryptAttempt += 1;
    }

    // Poster for the unplayed video body: decrypt encrypted thumbnail on mount,
    // or use plain mxcToHttp for unencrypted. Never the video's own url — see
    // comment in roomMedia.ts videoPoster.
    const posterSrc = $derived(videoPoster(content));
    let encryptedPosterUrl = $state<string | null>(null);
    const videoThumbnailUrl = $derived(
        !posterSrc
            ? null
            : posterSrc.kind === "plain"
              ? mxcToHttp(posterSrc.mxc)
              : encryptedPosterUrl,
    );

    // What a streaming player shows until its first frame is in.
    const streamPoster = $derived(
        encryptedStreamUrl && !videoThumbFailed
            ? (videoThumbnailUrl ?? undefined)
            : undefined,
    );

    // Decrypt the encrypted poster on mount (a small thumbnail). Keyed on the
    // thumbnail's mxc for the same reason as the video decrypt above.
    const encryptedPosterKey = $derived(
        posterSrc?.kind === "encrypted" ? posterSrc.file.url : null,
    );
    $effect(() => {
        if (encryptedPosterKey === null) return;
        const src = untrack(() => posterSrc);
        if (src?.kind !== "encrypted") return;

        let capturedUrl: string | null = null;
        let cancelled = false;

        fetchDecryptedAttachmentBlob(src.file, src.mimetype ?? undefined)
            .then((url) => {
                if (cancelled) {
                    URL.revokeObjectURL(url);
                    return;
                }
                capturedUrl = url;
                encryptedPosterUrl = url;
            })
            .catch(() => {
                // No poster: the placeholder card below carries the play
                // affordance instead.
                if (!cancelled) encryptedPosterUrl = null;
            });

        return () => {
            cancelled = true;
            if (capturedUrl) URL.revokeObjectURL(capturedUrl);
            encryptedPosterUrl = null;
        };
    });
    // GIF-like clips (mautrix fi.mau.gif and friends) play muted and looping,
    // with no controls, so they never make sound (see playWhenVisible). They
    // load exactly like any other video (same source, streamed) and
    // start by themselves near the viewport, except under reduced motion or
    // with the "Autoplay GIF videos" setting off, where a click starts them as
    // for every video. The setting is read when the tile comes near, so a
    // change applies to tiles that have not started yet.
    // A HEIF image sequence (.avcs, .heics) plays the same way.
    const isSequence = $derived(isSequenceContent(content));
    const gifCandidate = $derived(isGifVideoInfo(content?.info) || isSequence);
    // One that failed waits for a click: starting it again by itself would fail
    // and restart without end, which crashes the page on phones.
    function startGifNearViewport() {
        if (settingsState.autoplayGifVideos && !reducedMotionActive())
            playVideo();
    }
    // With `loop` the element restarts itself and `ended` never fires; this
    // only restarts a clip that ended anyway (a streamed source that did not loop).
    // A sequence says itself how often it plays (see videoStream.ts).
    function onGifEnded(e: Event) {
        if (isSequence) return;
        const el = e.currentTarget as HTMLVideoElement;
        el.currentTime = 0;
        void el.play()?.catch(() => {});
    }
    // Click or Enter/Space on a playing GIF opens it full size in the
    // Lightbox, like a linked GIF. The inline copy pauses while the viewer is
    // up (playWhenVisible leaves it paused) and resumes when it closes. Stops
    // the event here so MessageItem's own click handling does not also see it.
    let gifLightboxOpen = $state(false);
    let gifEl = $state<HTMLVideoElement | null>(null);
    function gifHeld(): boolean {
        return gifLightboxOpen || gifFinished();
    }
    /** A sequence that has played as often as it should stays on its last
     *  picture when it is scrolled back into view. */
    function gifFinished(): boolean {
        return isSequence && gifEl?.ended === true;
    }
    function openGifLightbox(e: Event) {
        e.stopPropagation();
        gifEl?.pause();
        gifLightboxOpen = true;
    }
    function closeGifLightbox() {
        gifLightboxOpen = false;
        if (gifFinished()) return;
        void gifEl?.play()?.catch(() => {});
    }
    function onGifKey(e: KeyboardEvent) {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        openGifLightbox(e);
    }
    // A WebM GIF on a browser whose <video> cannot play it, or drops its alpha
    // (webmPlayback.ts), is drawn by the canvas player instead. It fetches the
    // whole file, so it never goes through the MediaSource stream. If the canvas
    // cannot play it, the <video> element takes over.
    const gifWebm = $derived(
        gifCandidate && needsCanvasWebmPlayer(videoMimetype),
    );
    let gifCanvasFailed = $state(false);
    let gifCanvasReady = $state(false);
    // Set when a non-GIF WebM failed in <video> (see onPlainStreamBroke).
    let webmFallback = $state(false);
    // A browser known to lack WebM (iOS before 17.4): its <video> can stall
    // with no error, so do not wait for it to fail.
    const webmPreemptiveSkip = $derived(
        !gifCandidate &&
            !gifCanvasFailed &&
            skipVideoElementForWebm(videoMimetype),
    );
    const useGifCanvas = $derived(
        (gifWebm && !gifCanvasFailed) || webmFallback || webmPreemptiveSkip,
    );
    async function fetchGifWebmBytes(): Promise<Uint8Array> {
        const src = videoSrc;
        if (!src) throw new Error("No video source");
        const { blob } =
            src.kind === "encrypted"
                ? await fetchRawDecryptedAttachment(
                      src.file,
                      src.mimetype ?? undefined,
                  )
                : await fetchRawAttachment(mxcToHttp(src.mxc)!);
        return new Uint8Array(await blob.arrayBuffer());
    }
    function onGifCanvasReady() {
        gifCanvasReady = true;
    }
    function onGifCanvasFail(err: unknown) {
        // A GIF has a <video> path to fall back to; a plain WebM's <video>
        // either already failed or is known not to play WebM at all.
        const fallsBackToVideo = gifCandidate;
        console.error(
            fallsBackToVideo
                ? "WebM GIF canvas failed, using the video element"
                : "WebM canvas player failed",
            err,
        );
        gifCanvasFailed = true;
        gifCanvasReady = false;
        if (!fallsBackToVideo) {
            videoFailed = true;
            return;
        }
        // Plays the <video> path from the start (it decrypts or streams as usual).
        playVideo();
    }

    // What the viewer plays: the decrypted blob when there is one, else the
    // media itself (an encrypted one decrypted by the viewer).
    const gifLightboxSrc = $derived(
        encryptedVideoUrl
            ? encryptedVideoUrl
            : videoSrc?.kind === "encrypted"
              ? mxcToHttp(videoSrc.file.url)
              : videoSrc?.kind === "plain"
                ? mxcToHttp(videoSrc.mxc)
                : null,
    );
    const videoDuration = $derived(
        formatMediaDuration((content?.info as any)?.duration),
    );
    // `info.w`/`info.h` come off the wire, so they are whatever the sender put
    // there. They only ever reach style text through videoBoxAspect, which
    // yields `<int> / <int>` or the 16/9 default (see utils/videoBox.ts).
    const videoSizeKey = $derived(
        ((content?.url ?? (content?.file as any)?.url) as string | undefined) ??
            null,
    );
    // The decoded size of this video (videoWidth/videoHeight, rotation applied),
    // learned for this session and persisted per account. Starts from what this
    // video measured earlier, so a row the timeline mounts again keeps its shape.
    let measuredVideoSize = $state<{ width: number; height: number } | null>(
        untrack(() => {
            const s = learnedMediaSize(videoSizeKey);
            return s ? { width: s.width, height: s.height } : null;
        }),
    );
    // The aspect the box is drawn at. The decoded size wins over the sender's
    // info.w/info.h: senders routinely describe the coded frame, not the shown
    // one, and a box drawn at the wrong shape letterboxes the video.
    const effectiveVideoAspect = $derived(
        videoBoxAspect(
            measuredVideoSize,
            (content?.info as any)?.w,
            (content?.info as any)?.h,
        ),
    );
    // The one box every video is drawn in (played, poster, decrypting and
    // parked alike), so swapping between them does not move the timeline.
    const boxStyle = $derived(videoBoxStyle(effectiveVideoAspect));
    // Learn the decoded size once metadata loads, whatever the sender said, so
    // the box settles to the shape the video is actually drawn at. The rest of
    // the box is bounded, so the change is gentle.
    function onVideoMetadata(e: Event) {
        const el = e.currentTarget as HTMLVideoElement;
        if (resumeAt > 0) {
            el.currentTime = resumeAt;
            resumeAt = 0;
        }
        if (el.videoWidth > 0 && el.videoHeight > 0) {
            learnMediaSize(videoSizeKey, el.videoWidth, el.videoHeight);
            measuredVideoSize = {
                width: el.videoWidth,
                height: el.videoHeight,
            };
        }
    }
</script>

{#snippet player(extraClass: string)}
    <!-- svelte-ignore a11y_media_has_caption -->
    <!-- The played box is drawn identically to the poster: same
     `aspect-ratio` and `max-height`, plus object-contain and
     a black backdrop. The wrapper takes the box (boxStyle) and
     shrink-wraps the video, so the download and favourite
     overlays sit on the video itself, not on the full column
     width of a thin clip. Without an explicit box the <video>
     sizes to its intrinsic dimensions, which (a) jumps the
     box vs the poster on play and (b) lets a wide clip's
     min-content width push past the column and overflow. -->
    <div
        class="relative group/vid max-w-lg {extraClass}"
        style={boxStyle}
        use:touchReveal
    >
        {#if useGifCanvas && !gifCandidate}
            <!-- A plain WebM <video> cannot play: sound and controls included
             (see webmMediaPlayer.ts). -->
            <WebmMediaPlayer
                fetchBytes={fetchGifWebmBytes}
                aspect={effectiveVideoAspect}
                poster={videoThumbnailUrl && !videoThumbFailed
                    ? videoThumbnailUrl
                    : null}
                label={filename || t("messageItem.video")}
                pauseOffscreenEnabled={settingsState.pauseVideoOnScrollOff}
                onPark={parkVideo}
                {resumeAt}
                onResume={() => (resumeAt = 0)}
                onFail={onGifCanvasFail}
                onSize={(w, h) => {
                    learnMediaSize(videoSizeKey, w, h);
                    measuredVideoSize = { width: w, height: h };
                }}
            />
        {:else if useGifCanvas}
            <!-- The same GIF drawn by the canvas player (see webmCanvasPlayer.ts).
             The poster holds the box until the first frame is on the canvas. -->
            {#if videoThumbnailUrl && !videoThumbFailed && !gifCanvasReady}
                <img
                    src={videoThumbnailUrl}
                    use:cancelOffscreenImage={videoThumbnailUrl}
                    alt=""
                    class="absolute inset-0 w-full h-full object-cover rounded-lg"
                    onerror={() => (videoThumbFailed = true)}
                />
            {/if}
            <canvas
                use:webmCanvasGif={{
                    fetchBytes: fetchGifWebmBytes,
                    paused: gifLightboxOpen,
                    onReady: onGifCanvasReady,
                    onFail: onGifCanvasFail,
                }}
                role={gifCandidate ? "button" : undefined}
                tabindex={gifCandidate ? 0 : undefined}
                aria-label={gifCandidate ? t("messageItem.gifOpen") : undefined}
                onclick={gifCandidate ? openGifLightbox : undefined}
                onkeydown={gifCandidate ? onGifKey : undefined}
                class="w-full h-full rounded-lg block {gifCandidate
                    ? 'object-cover cursor-zoom-in'
                    : 'object-contain bg-black'} {gifCanvasReady
                    ? ''
                    : 'hidden'}"
                style={`aspect-ratio: ${effectiveVideoAspect};`}
            ></canvas>
            {#if gifCandidate}
                <span
                    class="absolute bottom-2 start-2 px-1.5 py-0.5 rounded bg-black/60 text-white text-[10px] font-semibold tracking-wide pointer-events-none opacity-0 group-hover/vid:opacity-100 group-data-[touched]/vid:opacity-100 transition-opacity"
                    >{t("messageItem.gifBadge")}</span
                >
            {/if}
        {:else if gifCandidate}
            <!-- A GIF-like clip: muted and looping, with no controls, so nothing
             can unmute it (see playWhenVisible). -->
            <video
                bind:this={gifEl}
                src={playerSrc}
                poster={streamPoster}
                use:authedVideoSrc={authedVideoParams}
                use:releaseDecoder
                muted
                loop
                autoplay
                playsinline
                disablepictureinpicture
                role="button"
                tabindex="0"
                aria-label={t("messageItem.gifOpen")}
                onclick={openGifLightbox}
                onkeydown={onGifKey}
                preload="auto"
                class="w-full h-full rounded-lg block object-cover cursor-zoom-in"
                style={`aspect-ratio: ${effectiveVideoAspect};`}
                onloadedmetadata={onVideoMetadata}
                oncanplay={() => (videoStreamReady = true)}
                onerror={onVideoError}
                onended={onGifEnded}
                use:playWhenVisible={gifHeld}
            ></video>
            <span
                class="absolute bottom-2 start-2 px-1.5 py-0.5 rounded bg-black/60 text-white text-[10px] font-semibold tracking-wide pointer-events-none opacity-0 group-hover/vid:opacity-100 group-data-[touched]/vid:opacity-100 transition-opacity"
                >{t("messageItem.gifBadge")}</span
            >
        {:else}
            <video
                src={playerSrc}
                poster={streamPoster}
                use:authedVideoSrc={authedVideoParams}
                use:releaseDecoder
                use:rememberVolume
                controls
                controlsList="nodownload"
                autoplay
                playsinline
                preload="auto"
                class="w-full h-full rounded-lg block object-contain bg-black"
                style={`aspect-ratio: ${effectiveVideoAspect};`}
                onloadedmetadata={onVideoMetadata}
                oncanplay={() => (videoStreamReady = true)}
                onerror={onVideoError}
                use:pauseOffscreen={{
                    enabled: settingsState.pauseVideoOnScrollOff,
                }}
                use:parkOffscreen={parkVideo}
            ></video>
        {/if}
        <button
            type="button"
            onclick={downloadVideo}
            title={t("messageItem.download")}
            aria-label={t("messageItem.download")}
            class="absolute top-1.5 {favourite
                ? 'end-9'
                : 'end-1.5'} p-1 rounded-full bg-black/50 text-white hover:bg-black/70 transition-opacity duration-200 opacity-0 group-hover/vid:opacity-100 group-data-[touched]/vid:opacity-100 focus-visible:opacity-100"
        >
            <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"
                ><path d="M5 20h14v-2H5v2zM19 9h-4V3H9v6H5l7 7 7-7z" /></svg
            >
        </button>
        {@render overlay?.("player")}
    </div>
{/snippet}

{#if videoDecrypting}
    <!-- The poster (or a neutral frame) keeps its place and stays visible; the
     download and decrypt progress is a rim round the box's border. -->
    <div
        class="relative max-w-lg mt-1 rounded-lg overflow-hidden bg-black {gifCandidate
            ? ''
            : videoThumbnailUrl && !videoThumbFailed
              ? 'w-full'
              : 'w-64 max-w-full bg-zam-backgroundSecondary'}"
        style={boxStyle}
        aria-busy="true"
    >
        {#if videoThumbnailUrl && !videoThumbFailed}
            <img
                src={videoThumbnailUrl}
                use:cancelOffscreenImage={videoThumbnailUrl}
                alt=""
                class="w-full h-full object-cover"
                onerror={() => (videoThumbFailed = true)}
            />
        {/if}
        <span class="sr-only">{t("messageItem.decryptingVideo")}</span>
        <LoadingRim progress={videoFraction} />
    </div>
{:else if videoDecryptFailure}
    <div
        class="flex items-center gap-3 px-4 py-3 mt-1 max-w-sm w-full bg-zam-backgroundTertiary rounded-lg"
    >
        <svg
            class="w-4 h-4 text-zam-danger"
            fill="currentColor"
            viewBox="0 0 24 24"
        >
            <path
                d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"
            />
        </svg>
        <div class="flex-1 min-w-0">
            <span class="text-xs text-zam-danger"
                >{mediaFailureLabel(videoDecryptFailure, "video")}</span
            >
        </div>
        <button
            class="px-2 py-1 text-xs font-medium text-zam-textPrimary bg-zam-backgroundSecondary hover:bg-hover rounded transition-colors"
            onclick={retryVideoDecrypt}
        >
            {t("common.retry")}
        </button>
    </div>
{:else if videoSrc === null}
    <!-- Nothing this client can play: a malformed url. Deliberately NOT
     clickable — a play affordance that can never resolve a
     source is a dead click, which is exactly how this gets
     reported as "videos cannot be played at all". -->
    <div
        class="flex items-center gap-3 px-4 py-3 mt-1 max-w-sm w-full bg-zam-backgroundTertiary rounded-lg"
    >
        <div
            class="w-10 h-10 rounded-full bg-zam-backgroundSecondary flex items-center justify-center flex-shrink-0"
        >
            <svg
                class="w-5 h-5 text-zam-textMuted"
                fill="currentColor"
                viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg
            >
        </div>
        <div class="min-w-0">
            <p class="text-sm font-medium text-zam-textPrimary truncate">
                {filename || t("messageItem.video")}
            </p>
            <p class="text-xs text-zam-textMuted">
                {t("messageItem.canTBePlayedHere")}
            </p>
        </div>
    </div>
{:else if parked}
    <!-- Drawn at the player's own size so the rows around it don't move. -->
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <div
        data-tap-target
        class="relative max-w-lg mt-1 rounded-lg overflow-hidden group group/vid bg-black {gifCandidate
            ? ''
            : 'w-full'}"
        style={boxStyle}
        onclick={playVideo}
        title={filename || undefined}
    >
        {@render overlay?.("poster")}
        {#if videoThumbnailUrl && !videoThumbFailed}
            <img
                src={videoThumbnailUrl}
                use:cancelOffscreenImage={videoThumbnailUrl}
                alt=""
                class="w-full h-full object-contain"
                onerror={() => (videoThumbFailed = true)}
            />
        {/if}
        <div
            class="absolute inset-0 flex items-center justify-center bg-black/30 group-hover:bg-black/40 transition-colors"
        >
            <div
                class="w-14 h-14 rounded-full bg-black/60 flex items-center justify-center"
            >
                <svg
                    class="w-7 h-7 text-white ms-1"
                    fill="currentColor"
                    viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg
                >
            </div>
        </div>
    </div>
{:else if videoAttempt > 0 && !videoFailed}
    <!-- Keyed so a retry after a failure remounts the element: the
     src is unchanged, so without this Svelte would patch
     nothing and the browser would never re-attempt the load. -->
    {#key videoAttempt}
        {#if encryptedStreamUrl}
            <div
                class="relative max-w-lg mt-1 rounded-lg"
                style={boxStyle}
                aria-busy={!videoStreamReady}
            >
                {@render player("")}
                {#if !videoStreamReady}
                    <!-- Streaming: the box holds the poster until the first
                     seconds are in, so the download shows as a rim round it. -->
                    <span class="sr-only"
                        >{t("messageItem.decryptingVideo")}</span
                    >
                    <LoadingRim progress={videoFraction} />
                {/if}
            </div>
        {:else}
            {@render player("mt-1")}
        {/if}
    {/key}
{:else}
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <div
        data-tap-target
        class="relative max-w-lg mt-1 rounded-lg overflow-hidden group group/vid bg-black {gifCandidate &&
        videoThumbnailUrl &&
        !videoThumbFailed
            ? ''
            : 'w-full'}"
        style={videoThumbnailUrl && !videoThumbFailed ? boxStyle : ""}
        onclick={playVideo}
        use:whenNear={gifCandidate && !videoFailed
            ? startGifNearViewport
            : null}
    >
        {@render overlay?.("poster")}
        {#if gifCandidate}
            <span
                class="absolute bottom-2 start-2 px-1.5 py-0.5 rounded bg-black/60 text-white text-[10px] font-semibold tracking-wide pointer-events-none"
                >{t("messageItem.gifBadge")}</span
            >
        {/if}
        {#if videoThumbnailUrl && !videoThumbFailed}
            <img
                src={videoThumbnailUrl}
                use:cancelOffscreenImage={videoThumbnailUrl}
                alt=""
                class="w-full h-full object-cover"
                onerror={() => (videoThumbFailed = true)}
            />
            <div
                class="absolute inset-0 flex flex-col items-center justify-center bg-black/30 group-hover:bg-black/40 transition-colors"
            >
                <div
                    class="w-14 h-14 rounded-full bg-black/60 flex items-center justify-center"
                >
                    <svg
                        class="w-7 h-7 text-white ms-1"
                        fill="currentColor"
                        viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg
                    >
                </div>
                <p
                    class="mt-2 text-xs text-white font-medium drop-shadow px-2 py-1 text-center truncate max-w-[90%] rounded-full bg-black/60"
                    title={filename}
                >
                    {filename}
                </p>
            </div>
        {:else}
            <!-- No sender-uploaded thumbnail: a deliberate neutral
             card carrying the play affordance, the filename and
             the duration when the sender gave one. Nothing is
             requested from the server until it is clicked —
             asking /media/thumbnail for the video itself would
             download the whole file (see videoThumbnailUrl). -->
            <div
                class="flex items-center gap-3 px-4 py-3 bg-zam-backgroundTertiary group-hover:bg-hover transition-colors rounded-lg"
            >
                <div
                    class="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 {videoFailed
                        ? 'bg-zam-danger'
                        : 'bg-zam-accent'}"
                >
                    <svg
                        class="w-5 h-5 text-white ms-0.5"
                        fill="currentColor"
                        viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg
                    >
                </div>
                <div class="min-w-0">
                    <p
                        class="text-sm font-medium text-zam-textPrimary truncate"
                    >
                        {filename || t("messageItem.video")}
                    </p>
                    <!-- A failed load has to SAY so. Silently
                     dropping back to "Click to play" is
                     indistinguishable from the click having
                     done nothing at all. -->
                    <p
                        class="text-xs {videoFailed
                            ? 'text-zam-danger'
                            : 'text-zam-textMuted'}"
                    >
                        {videoFailed
                            ? t("messageItem.playbackFailedClickToRetry")
                            : videoDuration
                              ? t("messageItem.clickToPlay", {
                                    videoDuration,
                                })
                              : t("messageItem.clickToPlay2")}
                    </p>
                </div>
            </div>
        {/if}
    </div>
{/if}

{#if gifLightboxOpen && gifLightboxSrc}
    <LazyLightbox
        src={gifLightboxSrc}
        kind="video"
        loop
        silent
        poster={videoThumbnailUrl && !videoThumbFailed
            ? videoThumbnailUrl
            : null}
        alt={filename}
        filename={filename || undefined}
        encryptedFile={!encryptedVideoUrl && videoSrc?.kind === "encrypted"
            ? videoSrc.file
            : undefined}
        mimetype={videoMimetype}
        sizeHint={videoSize}
        {favourite}
        onClose={closeGifLightbox}
    />
{/if}

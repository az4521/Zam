<script lang="ts">
    import { t } from "$lib/i18n";
    interface Props {
        src: string;
        alt?: string;
        /** What `src` points at. "video" swaps the zoomable <img> for a single
         *  native player; anything else is shown as an image. */
        kind?: "image" | "video";
        /** Still shown behind a video until its data arrives. Ignored for
         *  images, which are their own poster. */
        poster?: string | null;
        /** Loop the video: for GIF-style media (a tweet's GIF mp4), never for
         *  a real video. */
        loop?: boolean;
        /** Never play sound: muted at zero volume, kept so (a video sent as
         *  a GIF). The remembered volume is left alone. */
        silent?: boolean;
        /** Name to save as. Falls back to the last path segment of `src`, which
         *  is a bare media id (no extension) on Matrix download URLs. */
        filename?: string;
        onClose: () => void;
        /** When set, a favourite (star) button is shown that toggles this gif
         *  in the favourite gif picker. Pass only for gif-like media. */
        favourite?: {
            url: string;
            previewUrl: string;
            /** A moving tile for the picker (a GIF site's video). */
            previewVideoUrl?: string;
            /** Pointer to the message, for an encrypted gif (see favouriteFile.ts). */
            source?: { roomId: string; eventId: string };
            /** The image's media mxc: a favourite holding that media counts as
             *  this one, and an encrypted gif is saved with it. */
            mxc?: string;
            /** The file name, saved with an unencrypted gif so the picker sends
             *  it under that name. Not stored for an encrypted one: its name is
             *  read from its message. */
            name?: string;
            /** A video (a GIF sent as video): saved as one, so the picker
             *  plays it and resends it as m.video. */
            video?: boolean;
            /** A GIF video (m.video with fi.mau.* flags): resent with GIF
             *  playback flags enabled by default. */
            gif?: boolean;
            /** The size it was sent with, when the viewer has none of its own
             *  (a video, which has no `dims`). */
            size?: { width?: number; height?: number };
        };
        /** Gallery navigation. When supplied, a chevron and the matching arrow
         *  key step to the neighbouring item; omit at the ends of the list. */
        onPrev?: () => void;
        onNext?: () => void;
        /** When set, a button that closes the viewer's context and shows the
         *  message this media was sent in (the room media panel). */
        onJumpToMessage?: () => void;
        /** Called when the pointer rests on or presses a jump button, so the
         *  jump can start loading before the click (see jumpIntent). */
        onJumpIntent?: () => void;
        /** Gallery position text ("2 of 5") from galleryPositionLabel. Shown
         *  as a chip and announced politely on every step; omit it (or pass
         *  null) for a single item. */
        position?: string | null;
        /** For an ENCRYPTED video: `src` is then the ciphertext URL and this is
         *  its EncryptedFile. The viewer decrypts it itself, playing while it
         *  downloads when the file is big enough to be worth it. */
        encryptedFile?: EncryptedFileInfo & { url: string };
        /** Mimetype and size of the attachment, from the event. */
        mimetype?: string | null;
        sizeHint?: number | null;
        /** Images only: stand-ins painted behind `src` until it loads, best
         *  first (a server thumbnail, then the sender's tiny one). `src` may
         *  be "" while an encrypted original is still decrypting. */
        placeholders?: readonly (string | null | undefined)[];
        /** Images only: the full image's (untrusted) size, so its box is laid
         *  out before it loads and the stand-ins have somewhere to show. */
        dims?: { w: unknown; h: unknown } | null;
        /** Images only: frames of the image drawn as it arrives (an encrypted
         *  original painting in while it decrypts), shown over the stand-ins
         *  until `src` loads. */
        preview?: FrameRelay | null;
        /** Images only: the items either side of this one in the gallery. A
         *  swipe slides the neighbour in alongside the finger, and each
         *  neighbour's `src` is fetched ahead so the step lands on a loaded
         *  image. Omit a side at the ends of the list. */
        neighbours?: {
            prev?: LightboxNeighbour | null;
            next?: LightboxNeighbour | null;
        };
    }

    /** A neighbouring image: its full `src` ("" while still decrypting), and
     *  the same stand-ins and size the viewer would show for it. */
    interface LightboxNeighbour {
        src: string;
        placeholders?: readonly (string | null | undefined)[];
        dims?: { w: unknown; h: unknown } | null;
    }

    import {
        interfaceState,
        openModal,
        clearModalIfOwner,
        openSubPage,
        clearSubPageIfOwner,
    } from "$lib/stores/interface.svelte";
    import { settingsState } from "$lib/stores/settings.svelte";
    import {
        isFavouriteGif,
        addFavouriteGif,
        removeFavouriteGif,
        favouriteSize,
        favouriteUrlForMxc,
    } from "$lib/stores/favourites.svelte";
    import {
        fetchRawAttachment,
        fetchRawDecryptedAttachment,
        NotMediaError,
        saveAttachment,
        getHomeserverBaseUrl,
    } from "$lib/matrix/client";
    import { fullImage, type FullImageSource } from "$lib/actions/fullImage";
    import { isRtl, placeMenu } from "$lib/actions/placeMenu";
    import { isSameOrigin } from "$lib/utils/mxcUri";
    import { authedVideoSrc } from "$lib/actions/authedVideoSrc";
    import { mediaVolume } from "$lib/actions/rememberVolume";
    import { releaseDecoder } from "$lib/actions/releaseDecoder";
    import { webmCanvasGif } from "$lib/actions/webmCanvasGif";
    import { needsCanvasWebmPlayer } from "$lib/utils/webmPlayback";
    import {
        holdVideoDecoders,
        lightboxHoldsDecoders,
    } from "$lib/stores/videoDecoderHold";
    import {
        authedMediaBlobUrl,
        fallbackDecodedUrl,
        isAuthedMediaUrl,
    } from "$lib/stores/mediaAuth.svelte";
    import { isSvg } from "$lib/utils/attachmentMime";
    import { jumpIntent } from "$lib/utils/jumpIntent";
    import type { EncryptedFileInfo } from "$lib/utils/decryptAttachment";
    import {
        saveBlob,
        saveErrorText,
        saveObjectUrl,
    } from "$lib/utils/saveFile";
    import { StorageFullError } from "$lib/utils/nativeFileSink";
    import { showErrorToast, showToast } from "$lib/stores/toasts.svelte";
    import { copyContextImage } from "$lib/desktopContextMenu";
    import {
        hasTextSelection,
        lastPointerWasMouse,
        noteMenuRightDismiss,
        takeMenuRightDismiss,
    } from "$lib/utils/messageContextMenu";
    import { isTextOrJsonMime } from "$lib/utils/attachmentMime";
    import { placeholderStyle } from "$lib/utils/imagePlaceholder";
    import { frameSink, type FrameRelay } from "$lib/utils/frameRelay";
    import { whenDecoded } from "$lib/utils/whenDecoded";
    import { safeDimension } from "$lib/utils/mediaDimensions";
    import { focusTrap } from "$lib/actions/focusTrap";
    import { dismissOnOutsidePointer } from "$lib/actions/dismissOnOutsidePointer";
    import Portal from "$lib/components/ui/Portal.svelte";
    import MediaProgress from "$lib/components/ui/MediaProgress.svelte";
    import type { DownloadProgress } from "$lib/utils/downloadProgress";
    import { fade, scale as scaleTransition } from "svelte/transition";
    import { motionOK } from "$lib/utils/motionPreference";
    import { panLimit } from "$lib/utils/lightboxPan";
    import { swipeCommits, swipeSettleMs } from "$lib/utils/lightboxSwipe";
    import { onMount, untrack } from "svelte";
    import {
        Copy,
        Download,
        ExternalLink,
        Link,
        Maximize2,
        MessageSquare,
        Minimize2,
        RotateCcw,
        Star,
    } from "lucide-svelte";

    // Dynamic viewport units (dvw/dvh) are Safari 15.4+; before that a style
    // using them is dropped whole, so fall back to plain vw/vh there.
    const vu =
        typeof CSS !== "undefined" && CSS.supports("height", "1dvh") ? "d" : "";

    let {
        src,
        alt = "",
        kind = "image",
        poster = null,
        loop = false,
        silent = false,
        filename,
        onClose,
        favourite,
        onPrev,
        onNext,
        onJumpToMessage,
        onJumpIntent,
        position = null,
        encryptedFile,
        mimetype = null,
        sizeHint = null,
        placeholders = [],
        dims = null,
        preview = null,
        neighbours,
    }: Props = $props();

    const isVideo = $derived(kind === "video");
    // An SVG is a vector: it is sized to the viewport rather than to its
    // declared pixels, which are often a tiny icon-sized hint.
    const vector = $derived(!isVideo && isSvg(mimetype, filenameFromSrc()));
    const mediaNoun = $derived(isVideo ? "video" : "image");
    const MediaNoun = $derived(
        isVideo ? t("lightbox.video") : t("lightbox.image"),
    );
    // `mediaNoun` above is also compared against file names, so it stays
    // English; this is the word shown to people.
    const mediaNounLabel = $derived(
        isVideo ? t("lightbox.videoNoun") : t("lightbox.imageNoun"),
    );

    /** The favourite this image is saved as, by its URL or else by its media,
     *  or undefined. Reads favouritesState, so callers stay reactive. */
    function savedFavouriteUrl(f: NonNullable<typeof favourite>) {
        if (isFavouriteGif(f.url)) return f.url;
        return f.mxc ? favouriteUrlForMxc(f.mxc) : undefined;
    }

    // Reactively tracks favourite state (reads favouritesState.gifs $state).
    const favourited = $derived(
        favourite ? savedFavouriteUrl(favourite) !== undefined : false,
    );

    function toggleFavourite(e: MouseEvent) {
        e.stopPropagation();
        if (!favourite) return;
        const saved = savedFavouriteUrl(favourite);
        if (saved !== undefined) {
            removeFavouriteGif(saved);
        } else {
            // The loaded file's own size, else the size it was sent with.
            const natural =
                imgLoaded && imgEl
                    ? favouriteSize(imgEl.naturalWidth, imgEl.naturalHeight)
                    : {};
            addFavouriteGif({
                url: favourite.url,
                previewUrl: favourite.previewUrl,
                ...(favourite.previewVideoUrl
                    ? { previewVideoUrl: favourite.previewVideoUrl }
                    : {}),
                source: favourite.source,
                // Only an encrypted gif is stored with its mxc: a plain one
                // already matches through the media its URL names.
                ...(favourite.source && favourite.mxc
                    ? { mxc: favourite.mxc }
                    : {}),
                ...(!favourite.source && favourite.name
                    ? { name: favourite.name }
                    : {}),
                ...(favourite.video ? { video: true } : {}),
                ...(favourite.gif ? { gif: true } : {}),
                ...(natural.width
                    ? natural
                    : dims
                      ? favouriteSize(dims.w, dims.h)
                      : (favourite.size ?? {})),
            });
        }
    }

    /** The filename to display, or null when only the generic fallback
     *  ("image" / "video") is known. */
    const shownName = $derived.by(() => {
        const name = filenameFromSrc();
        return name === mediaNoun ? null : name;
    });

    function filenameFromSrc(): string {
        if (filename) return filename;
        // Gallery callers pass the filename as alt text; use it when it
        // looks like one (has an extension).
        const a = alt.trim();
        if (/\.[a-z0-9]{2,5}$/i.test(a) && !/[\\/]/.test(a)) return a;
        try {
            const u = new URL(src, location.href);
            const last = u.pathname.split("/").filter(Boolean).pop();
            if (last && /\.[a-z0-9]+$/i.test(last)) return last;
        } catch {
            /* ignore */
        }
        return mediaNoun;
    }

    async function download(e: MouseEvent) {
        e.stopPropagation();
        // An encrypted original still decrypting: nothing to save yet.
        if (!src && !encryptedFile) return;
        const name = filenameFromSrc();
        const quiet = e.shiftKey;
        try {
            // A playing video has already been pulled down in full — save that
            // copy instead of fetching the whole file a second time. Ownership
            // stays with the effect below, so this path must NOT revoke it.
            if (videoBlobUrl) {
                await saveObjectUrl(videoBlobUrl, name, { quiet });
                return;
            }
            if (encryptedFile) {
                // Already decrypted: save that copy. Reading a blob URL back
                // can fail, and then the file is downloaded again.
                const held =
                    !vector && src.startsWith("blob:")
                        ? await fetch(src)
                              .then((res) => res.blob())
                              .catch(() => null)
                        : null;
                if (held) {
                    await saveBlob(held, name, {
                        quiet,
                        mime: held.type || mimetype || undefined,
                    });
                    return;
                }
                await saveAttachment(encryptedFile, name, {
                    quiet,
                    mime: mimetype || undefined,
                });
                return;
            }
            try {
                // Homeserver media uses authenticated media endpoints — the
                // token must be attached, and saveAttachment refuses to
                // send it anywhere but the homeserver (throws on foreign URLs).
                await saveAttachment(src, name, {
                    quiet,
                    mime: mimetype || undefined,
                    refuseText: true,
                });
            } catch (err) {
                if (
                    err instanceof NotMediaError ||
                    err instanceof StorageFullError
                )
                    throw err;
                // Non-homeserver media (e.g. an embedded tweet photo or an
                // already-decrypted non-SVG blob URL): fetch it directly.
                // A failed response or an error body is not the media: say
                // so rather than saving the error.
                const res = await fetch(src);
                const resMime = res.headers.get("content-type") ?? "";
                if (!res.ok || isTextOrJsonMime(resMime)) {
                    console.error(
                        "Refusing to save a failed media response",
                        res.status,
                        resMime,
                    );
                    showErrorToast(
                        t("roomMediaPanel.failedToDownloadAttachment"),
                    );
                    return;
                }
                const raw = await res.blob();
                await saveBlob(raw, name, {
                    quiet,
                    mime: raw.type || mimetype || undefined,
                });
            }
        } catch (err) {
            console.error("Failed to download media", err);
            if (
                err instanceof NotMediaError ||
                err instanceof StorageFullError ||
                encryptedFile ||
                !/^https?:/i.test(src) ||
                isAuthedMediaUrl(src) ||
                // Opened as a page, an SVG loads whatever it links to.
                isSvg(mimetype, name)
            ) {
                showErrorToast(
                    saveErrorText(
                        err,
                        t("roomMediaPanel.failedToDownloadAttachment"),
                    ),
                );
                return;
            }
            // Last resort (e.g. a CORS-blocked foreign image): open it.
            window.open(src, "_blank", "noopener,noreferrer");
        }
    }

    // ── Video playback ──────────────────────────────────────────────────────
    // Matrix media sits behind the authenticated download endpoint, so a plain
    // <video src={http}> 401s on a server that enforces it. The element is
    // instead fed by the authedVideoSrc action (videoStream.ts): it fetches
    // with the token, decrypts an encrypted file on the fly, and starts playing
    // while the rest downloads where the container allows. A `blob:` src (an
    // already-decrypted attachment, owned by the caller) is just played.
    let videoEl = $state<HTMLVideoElement | null>(null);
    let videoBlobUrl = $state<string | null>(null);
    let videoFailed = $state(false);
    let videoReady = $state(false);
    let videoProgress = $state<DownloadProgress | null>(null);
    // A stream that broke retries once as a full, verified download.
    let videoStreamBroke = $state(false);

    // gif mode: `silent && loop` is how a GIF-like clip opens (MessageVideo).
    // It is shown like the inline GIF, so it has no controls: a click or
    // Enter/Space toggles it. A WebM one on a browser whose <video> cannot keep
    // its alpha is drawn by the canvas player instead (webmPlayback.ts).
    const gifMode = $derived(isVideo && silent && loop);
    let gifUserPaused = $state(false);
    // A GIF has no controls to share its gestures with, so it zooms and pans
    // like an image; a video with controls does not.
    const zoomable = $derived(!isVideo || gifMode);
    // The WebM GIF's canvas, and a GIF's pixel width (for the zoom label).
    let gifCanvasEl = $state<HTMLCanvasElement | null>(null);
    let gifNaturalW = $state(0);
    let webmCanvasFailed = $state(false);
    let webmCanvasReady = $state(false);
    const webmCanvas = $derived(
        gifMode && !webmCanvasFailed && needsCanvasWebmPlayer(mimetype),
    );

    /** The whole file's bytes for the canvas player (decrypted when encrypted). */
    async function loadWebmBytes(): Promise<Uint8Array> {
        if (encryptedFile) {
            const { blob } = await fetchRawDecryptedAttachment(
                encryptedFile,
                mimetype ?? undefined,
            );
            return new Uint8Array(await blob.arrayBuffer());
        }
        if (src.startsWith("blob:") || isDirectVideo(src)) {
            const res = await fetch(src);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            return new Uint8Array(await res.arrayBuffer());
        }
        const { blob } = await fetchRawAttachment(src);
        return new Uint8Array(await blob.arrayBuffer());
    }
    function onWebmReady() {
        webmCanvasReady = true;
        if (gifCanvasEl) gifNaturalW = gifCanvasEl.width;
    }
    function onWebmFail(err: unknown) {
        console.error("WebM GIF canvas failed, using the video element", err);
        webmCanvasReady = false;
        webmCanvasFailed = true;
    }
    function toggleGifPlayback() {
        if (swallowDismissClick) {
            swallowDismissClick = false;
            return;
        }
        // The click that ends a pan or pinch on the GIF is not a toggle.
        if (performance.now() - gestureEndedAt < 400) return;
        if (webmCanvas) {
            gifUserPaused = !gifUserPaused;
            return;
        }
        if (!videoEl) return;
        if (videoEl.paused) void videoEl.play()?.catch(() => {});
        else videoEl.pause();
    }
    function onGifKey(e: KeyboardEvent) {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        toggleGifPlayback();
    }

    // Third-party video (e.g. a tweet's GIF mp4 on video.twimg.com) needs no
    // token, and the authed streamer refuses to fetch it (and CORS would block
    // it anyway), so the element loads it directly, like the inline player.
    function isDirectVideo(url: string): boolean {
        if (url.startsWith("blob:")) return true;
        if (encryptedFile) return false;
        const hs = getHomeserverBaseUrl();
        return !!hs && /^https?:/i.test(url) && !isSameOrigin(url, hs);
    }

    // The URL the action streams, or null when the element has a direct src /
    // is not a video / has given up.
    const videoStreamUrl = $derived(
        isVideo && !videoFailed && !isDirectVideo(src) ? src : null,
    );
    // An encrypted file in a browser with no MediaSource, or whose stream broke,
    // takes the download-verify-play route.
    const videoForceBlob = $derived(
        videoStreamBroke ||
            (!!encryptedFile && typeof MediaSource === "undefined"),
    );

    function onVideoBroke() {
        if (!videoStreamUrl) {
            // A directly loaded third-party video has no fallback.
            if (videoBlobUrl && !videoBlobUrl.startsWith("blob:")) {
                console.error("Failed to load video");
                videoFailed = true;
            }
            return;
        }
        if (!videoStreamBroke && !videoForceBlob) {
            videoStreamBroke = true;
            videoReady = false;
            return;
        }
        console.error("Failed to load video");
        videoFailed = true;
    }

    // ⚠ Exactly ONE video element is ever live (this viewer is a singleton in
    // the modal slot) and it is only ever created after the user clicked a
    // tile. It must have NO onpause handler that calls play(): that pattern
    // fights the browser's own load-shedding forever and pegged the main
    // thread when it lived in LinkPreview. Do not add one back. (`loop` is a
    // different thing and is fine: the browser just seeks to 0 at the end and
    // can still pause it. Only GIF-style media sets it.)
    //
    // `src` and `kind` are this effect's only dependencies; the state writes
    // are untracked so they cannot re-enter it (effect_update_depth_exceeded).
    // Stepping through a gallery swaps `src` on this same instance, so the
    // per-video state is reset here and the element is remounted by the #key
    // in the template.
    $effect(() => {
        const target = kind === "video" ? src : null;
        untrack(() => {
            videoBlobUrl = null;
            videoFailed = false;
            videoReady = false;
            videoProgress = null;
            videoStreamBroke = false;
            gifUserPaused = false;
            gifNaturalW = 0;
            webmCanvasFailed = false;
            webmCanvasReady = false;
        });
        // A `blob:` src is already local bytes. The caller owns it, so play it
        // as is and never revoke it here. A third-party URL is played as is too.
        if (target && untrack(() => isDirectVideo(target))) {
            untrack(() => (videoBlobUrl = target));
            return () => {
                if (videoEl) videoEl.pause();
                videoBlobUrl = null;
            };
        }
    });

    // While this viewer plays a video, the timeline's own videos drop their
    // decoders so the hardware pool is left to it (see stores/videoDecoderHold).
    // Only then: an image needs no video decoder, and the timeline shows
    // through the translucent backdrop, so unloading its GIFs for an image
    // just freezes them in plain sight. Gallery stepping between an image and
    // a video re-runs this, and the parent mounts the viewer only while open,
    // so the teardown also covers the close.
    $effect(() => {
        if (lightboxHoldsDecoders(kind)) return holdVideoDecoders();
    });

    // ── Zoom & pan ──────────────────────────────────────────────────────────
    let imgEl = $state<HTMLImageElement | null>(null);
    // The whole viewer, which takes the wheel (the backdrop is under the image).
    let viewerEl = $state<HTMLDivElement | null>(null);
    let scale = $state(1);
    // What the zoom transform moves: the image, or a GIF's video or canvas.
    const zoomEl = $derived<HTMLElement | null>(
        !isVideo ? imgEl : !gifMode ? null : webmCanvas ? gifCanvasEl : videoEl,
    );
    let tx = $state(0);
    let ty = $state(0);

    // Gallery stepping swaps `src` on the SAME instance, so without this the
    // next image opens at the previous one's zoom, panned to coordinates
    // clamped against the previous one's dimensions. `src` is read outside
    // untrack so it is the only dependency; the writes are untracked so they
    // cannot re-enter this effect (effect_update_depth_exceeded).
    $effect(() => {
        void src;
        untrack(() => {
            closeContextMenu();
            scale = 1;
            tx = 0;
            ty = 0;
            // The new item lands at the centre without animating. After a
            // swipe it is already sitting there under the neighbour overlay
            // (see finishSettle), so nothing moves.
            holdStill();
            swipeDx = 0;
            renderScale = 1;
            loadedRatio = null;
            imgLoaded = false;
            authedSrc = null;
            authedFallbackTried = false;
            retrying = false;
        });
    });

    // A failed <img> (usually a 401 when the media service worker isn't
    // authenticating it) is retried once with the token, as a blob URL this
    // viewer owns and revokes. Encrypted originals and blob: sources never
    // take this path, and a blob URL that also fails doesn't retry again.
    let authedSrc = $state<string | null>(null);
    let authedFallbackTried = false;
    // Until the retry is in, the failed <img> shows its stand-in without the
    // browser's broken-image icon and frame over it (app.css).
    let retrying = $state(false);
    $effect(() => {
        const url = authedSrc;
        return () => {
            if (url) URL.revokeObjectURL(url);
        };
    });
    function lightboxOriginal(): FullImageSource | null {
        const name = filenameFromSrc();
        if (encryptedFile) {
            if (src.startsWith("blob:") && !vector) {
                return { kind: "url", url: src, name };
            }
            return {
                kind: "encrypted",
                file: encryptedFile,
                mimetype: mimetype ?? undefined,
                name,
            };
        }
        return src ? { kind: "url", url: src, name } : null;
    }

    async function onImgError() {
        retrying = false;
        if (authedFallbackTried || !src) return;
        const want = src;
        const local = want.startsWith("blob:") || want.startsWith("data:");
        if (encryptedFile && !local) return;
        authedFallbackTried = true;
        retrying = true;
        const url = local
            ? await fallbackDecodedUrl(want)
            : await authedMediaBlobUrl(want, mimetype ?? undefined);
        // The gallery may have stepped on while the fetch was in flight.
        if (src !== want) {
            if (url) URL.revokeObjectURL(url);
            return;
        }
        if (!url) {
            retrying = false;
            return;
        }
        authedSrc = url;
    }

    // ── Progressive stand-ins ──────────────────────────────────────────────
    // Until `src` loads, the <img> shows `placeholders` as background layers
    // in a box sized from `dims` (otherwise an unloaded <img> is 0×0). They
    // are dropped once it loads so a transparent image doesn't show them.
    let imgLoaded = $state(false);
    // A vector sent without a size takes its ratio from the loaded file, so
    // its box hugs the drawing instead of spanning the whole viewport width.
    let loadedRatio = $state<{ w: number; h: number } | null>(null);
    // Fit mode: an image smaller than the screen is enlarged to fill it,
    // like a vector, instead of shown at its own size. Starts from the
    // setting; the fit button flips it for as long as this viewer is open
    // (stepping through a gallery keeps it).
    let fitToScreen = $state(untrack(() => settingsState.lightboxFitToScreen));
    function toggleFit() {
        fitToScreen = !fitToScreen;
        resetZoom();
    }
    // The <img>'s laid-out width (before the zoom transform), so the zoom
    // label can show the real pixel scale: a large image shrunk to fit is
    // below 100%, a small one enlarged by fit mode above it.
    let layoutW = $state(0);
    $effect(() => {
        const el = zoomEl;
        if (!el || typeof ResizeObserver === "undefined") return;
        const ro = new ResizeObserver(() => (layoutW = el.offsetWidth));
        ro.observe(el);
        return () => ro.disconnect();
    });
    const zoomPercent = $derived.by(() => {
        const natural = isVideo
            ? gifNaturalW
            : imgLoaded
              ? (loadedRatio?.w ?? 0)
              : 0;
        // A vector has no pixel size: its zoom is relative to its fit.
        if (vector || !natural || !layoutW) return Math.round(scale * 100);
        return Math.round(((scale * layoutW) / renderScale / natural) * 100);
    });
    const viewGutter = $derived(interfaceState.isMobile ? "6em" : "2em");
    const imgBoxStyle = $derived.by(() => {
        // Without a declared size, a fitted image takes its ratio from the
        // loaded file, as a vector does.
        const ratioFromFile = vector || fitToScreen;
        const w =
            safeDimension(dims?.w) ??
            (ratioFromFile ? (loadedRatio?.w ?? null) : null);
        const h =
            safeDimension(dims?.h) ??
            (ratioFromFile ? (loadedRatio?.h ?? null) : null);
        const fitViewport = `calc(100${vu}vw - ${viewGutter})`;
        if (fitToScreen && !vector) {
            // Until its ratio is known the image shows at its own size (the
            // max caps still keep it on screen).
            if (w === null || h === null) return "";
            return (
                `width: min(${fitViewport}, ` +
                `calc((100${vu}vh - ${viewGutter}) * ${w} / ${h})); ` +
                `height: auto; aspect-ratio: ${w} / ${h};`
            );
        }
        if (vector) {
            // A vector has no pixel size to cap at, so it fills the viewport
            // width, or as much of it as its ratio allows, whatever its declared
            // size. Without a ratio the file's own ratio sets the height.
            if (w === null || h === null)
                return `width: ${fitViewport}; height: auto;`;
            return (
                `width: min(${fitViewport}, ` +
                `calc((100${vu}vh - ${viewGutter}) * ${w} / ${h})); ` +
                `height: auto; aspect-ratio: ${w} / ${h};`
            );
        }
        if (w === null || h === null) return "";
        // What the loaded image would get from the max-width/max-height caps
        // below: never past its own size, never past the viewport.
        return (
            `width: min(${w}px, ${fitViewport}, ` +
            `calc((100${vu}vh - ${viewGutter}) * ${w} / ${h})); ` +
            `height: auto; aspect-ratio: ${w} / ${h};`
        );
    });
    // No size to lay out a box with and no original yet: show the best
    // stand-in as the image itself rather than nothing.
    const shownSrc = $derived(
        authedSrc ??
            (src || (imgBoxStyle ? "" : (placeholders.find((p) => !!p) ?? ""))),
    );
    const imgPlaceholderStyle = $derived(
        imgLoaded || !imgBoxStyle ? "" : placeholderStyle(placeholders),
    );
    // Set once `preview` has drawn a frame on the canvas over the image. With
    // a box to lay it over, the canvas covers the <img> (which keeps the
    // gestures); without one, it stands in for the <img>, which would be 0×0
    // or thumbnail-sized.
    let previewDrawn = $state(false);
    const previewShown = $derived(!!preview && previewDrawn && !imgLoaded);

    async function onImgLoad() {
        if (!src) return;
        retrying = false;
        if (previewShown && imgEl) {
            // The canvas stays up until the image behind it can be painted.
            const loadedSrc = shownSrc;
            await whenDecoded(imgEl);
            if (shownSrc !== loadedSrc) return;
        }
        imgLoaded = true;
        if (overlay?.phase === "handoff") overlay = null;
        if (imgEl) layoutW = imgEl.offsetWidth;
        if (imgEl?.naturalWidth && imgEl.naturalHeight)
            loadedRatio = {
                w: imgEl.naturalWidth,
                h: imgEl.naturalHeight,
            };
    }

    // Active pointers for pinch/pan.
    const pointers = new Map<number, { x: number; y: number }>();
    let lastDist = 0; // last two-finger distance
    let panStartX = 0;
    let panStartY = 0;
    let panBaseTx = 0;
    let panBaseTy = 0;
    let downX = 0;
    let downY = 0;
    let moved = false; // distinguishes a tap from a drag/pinch

    // ── Swipe between gallery items ─────────────────────────────────────────
    // A one-finger horizontal drag steps to the neighbouring item, as long as
    // the image has no room to pan that way: it is not zoomed wider than the
    // screen, or it is already panned to the edge the drag pulls away from.
    // A drag that pans up to an edge stops there; the next drag swipes.
    // Touch and pen only: a mouse has the chevrons and arrow keys.
    //
    // The drag shows the neighbour sliding in beside the finger (`overlay`).
    // A release that steps animates both off and on in one ease-out motion;
    // only when that motion has ended is the parent told to step (its src
    // swap then lands on the neighbour already in place). Below threshold the
    // image animates back and the overlay goes.
    let swipeDx = $state(0); // how far the item follows the finger
    let swipeEligible = false; // this gesture may still become a swipe
    // Which way this gesture's finger may swipe (the image can't pan there).
    let swipeLeftOK = false;
    let swipeRightOK = false;
    let swiping = $state(false); // this gesture is a swipe
    let downTime = 0;
    const SWIPE_LOCK = 10; // px before the drag picks an axis
    const SWIPE_EASE = "cubic-bezier(0.22, 1, 0.36, 1)"; // ease-out

    type SwipeOverlay = {
        /** 1: the neighbour comes from the right; -1: from the left. */
        side: -1 | 1;
        item: LightboxNeighbour;
        /** "drag": follows the finger. "settle": animating with the item. "handoff":
         *  parked at the centre until the stepped-to image has loaded, so the
         *  swap shows no gap or stale frame. */
        phase: "drag" | "settle" | "handoff";
    };
    let overlay = $state<SwipeOverlay | null>(null);
    // Length of the release animation in ms; 0 when nothing is animating.
    let swipeAnimMs = $state(0);
    // A release that has been decided but whose animation has not yet ended.
    let pendingSettle: {
        commit: boolean;
        target: () => void;
        timer: ReturnType<typeof setTimeout>;
    } | null = null;
    let handoffTimer: ReturnType<typeof setTimeout> | undefined;

    // Warm the neighbours' full images through the same <img> request the
    // viewer makes for its own, so a step lands on an image already loaded.
    // Nothing is decoded or copied into an object URL here; the Image refs
    // only hold the request, and are released when the neighbours change.
    $effect(() => {
        const urls = [neighbours?.prev?.src, neighbours?.next?.src].filter(
            (u): u is string => !!u && !u.startsWith("blob:"),
        );
        const warm = urls.map((u) => {
            const img = new Image();
            img.src = u;
            return img;
        });
        return () => {
            for (const img of warm) img.src = "";
        };
    });

    /** How far the image may pan sideways either way from centre (see
     *  `panLimit`). 0 at fit; always 0 for a video. */
    function maxPanX(): number {
        if (!zoomable || !zoomEl) return 0;
        const w = (zoomEl.offsetWidth * scale) / renderScale;
        return panLimit(w, window.innerWidth, scale, true);
    }

    /** A leftward drag goes forwards, mirrored in a right-to-left layout. */
    function swipeTarget(dx: number): (() => void) | undefined {
        const rtl =
            !!viewerEl && getComputedStyle(viewerEl).direction === "rtl";
        return dx < 0 !== rtl ? onNext : onPrev;
    }

    /** The neighbour a drag of `dx` steps to, if the gallery has one there. */
    function neighbourFor(dx: number): LightboxNeighbour | null {
        if (!swipeTarget(dx)) return null;
        const rtl =
            !!viewerEl && getComputedStyle(viewerEl).direction === "rtl";
        return (dx < 0 !== rtl ? neighbours?.next : neighbours?.prev) ?? null;
    }

    /** The neighbour's box, sized the way the viewer sizes its own image so
     *  the handoff lands on the same spot. "" when its size is unknown; then
     *  there is no overlay and the swap is a plain one. */
    function boxStyleFor(dims: LightboxNeighbour["dims"]): string {
        const w = safeDimension(dims?.w);
        const h = safeDimension(dims?.h);
        if (w === null || h === null) return "";
        const fitViewport = `calc(100${vu}vw - ${viewGutter})`;
        const byHeight = `calc((100${vu}vh - ${viewGutter}) * ${w} / ${h})`;
        if (fitToScreen)
            return `width: min(${fitViewport}, ${byHeight}); height: auto; aspect-ratio: ${w} / ${h};`;
        return `width: min(${w}px, ${fitViewport}, ${byHeight}); height: auto; aspect-ratio: ${w} / ${h};`;
    }

    const overlayShown = $derived(
        overlay !== null && (overlay.phase !== "handoff" || !imgLoaded),
    );
    const overlayBox = $derived(overlay ? boxStyleFor(overlay.item.dims) : "");
    const overlayPlaceholder = $derived(
        overlay ? placeholderStyle(overlay.item.placeholders ?? []) : "",
    );
    // The neighbour starts one viewport off the SCREEN's edge, not the
    // image's: a zoomed image panned to its edge has its centre far to one
    // side, and a neighbour placed beside that centre showed up on screen the
    // moment the swipe began. A swipe only starts once the image's edge is in
    // view, so moving both by one viewport also carries the image fully off.
    const overlayX = $derived(
        overlay && overlay.phase !== "handoff"
            ? overlay.side * window.innerWidth + swipeDx
            : 0,
    );
    const overlayTransition = $derived(
        overlay?.phase === "settle" && swipeAnimMs
            ? `transform ${swipeAnimMs}ms ${SWIPE_EASE}`
            : "none",
    );

    // Frames in which the transform must not animate: an instant re-place.
    // Each call holds for two frames; a later call keeps the hold alive.
    let stillToken = 0;
    function holdStill(): void {
        rebasing = true;
        const id = ++stillToken;
        requestAnimationFrame(() =>
            requestAnimationFrame(() => {
                if (id === stillToken) rebasing = false;
            }),
        );
    }

    /** The release animation has ended (or was cut short): step if it was a
     *  commit, then hand the viewer to the neighbour. Idempotent. */
    function finishSettle(): void {
        const p = pendingSettle;
        if (!p) return;
        pendingSettle = null;
        clearTimeout(p.timer);
        swipeAnimMs = 0;
        if (!p.commit) {
            overlay = null;
            return;
        }
        // The track is already off-screen. The new item must appear at the
        // centre without animating in from there; the overlay covers it until
        // its image has loaded.
        holdStill();
        swipeDx = 0;
        if (overlay) {
            overlay = { ...overlay, phase: "handoff" };
            clearTimeout(handoffTimer);
            handoffTimer = setTimeout(() => {
                if (overlay?.phase === "handoff") overlay = null;
            }, 4000);
        }
        p.target();
    }

    /** Decide a released drag and animate it: a step carries the image off
     *  one way and the neighbour in, a cancel sends the image back. */
    function releaseSwipe(dx: number, elapsedMs: number, allowed: boolean) {
        const width = window.innerWidth;
        const target = swipeTarget(dx);
        const commit =
            allowed && !!target && swipeCommits(dx, elapsedMs, width);
        if (!motionOK()) {
            overlay = null;
            swipeDx = 0;
            if (commit && target) target();
            return;
        }
        const side: -1 | 1 = dx < 0 ? 1 : -1;
        // Where the image's own track ends: off-screen, or back at the centre.
        const end = commit ? -side * width : 0;
        const ms = swipeSettleMs(Math.abs(end - swipeDx), width);
        swipeAnimMs = ms;
        swipeDx = end;
        if (overlay) overlay = { ...overlay, phase: "settle" };
        pendingSettle = {
            commit,
            target: target ?? (() => {}),
            // transitionend normally ends it; this covers a transition that
            // never runs (no distance to cover, or the event is missed).
            timer: setTimeout(finishSettle, ms + 80),
        };
    }

    function onSwipeEnd(e: TransitionEvent): void {
        if (e.propertyName === "transform" && pendingSettle) finishSettle();
    }

    // Double-tap (mihon/tachiyomi style): the first double-tap zooms in at the
    // point, the next resets. A single tap does nothing. The old code toggled on
    // every single tap, so a quick double tap zoomed in then straight back out.
    let lastTapTime = 0;
    let lastTapX = 0;
    let lastTapY = 0;
    const DOUBLE_TAP_MS = 300;
    const DOUBLE_TAP_DIST = 40;

    // Below 1 the image shrinks inside its fitted size.
    const MIN_SCALE = 0.1;
    const MAX_SCALE = 16;
    // One +/- press, button or key, multiplies the zoom by this.
    const ZOOM_STEP = 1.25;
    // Kind of the last pointer down ("mouse", "touch", "pen"): a mouse
    // double-click zooms through dblclick, a touch double-tap through
    // onPointerUp below.
    let lastPointerType = "";

    // ── Sharp vectors ───────────────────────────────────────────────────────
    // A CSS transform scales the bitmap the browser drew at layout size, so a
    // zoomed SVG came out as blurry as a placeholder. Once the zoom settles,
    // the vector is laid out at `renderScale` times its fitted size (and the
    // transform scaled down by as much), which makes the browser draw it again
    // at that resolution. Capped: past 8x the layers get large on phones.
    const MAX_RENDER_SCALE = 8;
    let renderScale = $state(1);
    // Fitted layout size, measured while renderScale is 1.
    let baseW = 0;
    let baseH = 0;
    // True for the frames in which renderScale changes, so the transform
    // swaps without the transition animating it from the old ratio.
    let rebasing = $state(false);
    // The image's transform, for a GIF (its box already follows a swipe).
    const gifZoomStyle = $derived(
        gifMode
            ? `transform: translate(${tx}px, ${ty}px) scale(${scale}); ` +
                  `transition: ${pointers.size === 0 && !rebasing ? "transform 0.2s ease" : "none"}; ` +
                  `cursor: ${scale > 1 ? "grab" : "pointer"}; touch-action: none;`
            : "",
    );
    function setRenderScale(next: number) {
        holdStill();
        renderScale = next;
    }
    $effect(() => {
        if (!vector || !imgLoaded) return;
        const target = Math.min(MAX_RENDER_SCALE, Math.max(1, scale));
        if (target === renderScale) return;
        const timer = setTimeout(() => {
            if (!imgEl) return;
            if (renderScale === 1) {
                baseW = imgEl.offsetWidth;
                baseH = imgEl.offsetHeight;
            }
            setRenderScale(target);
        }, 250);
        return () => clearTimeout(timer);
    });
    // The fitted size changes with the window; measure it again.
    onMount(() => {
        const onResize = () => {
            if (renderScale !== 1) setRenderScale(1);
        };
        window.addEventListener("resize", onResize);
        return () => {
            window.removeEventListener("resize", onResize);
            clearTimeout(handoffTimer);
            if (pendingSettle) clearTimeout(pendingSettle.timer);
            pendingSettle = null;
        };
    });
    const renderSizeStyle = $derived(
        renderScale > 1
            ? `width: ${baseW * renderScale}px; height: ${baseH * renderScale}px; max-width: none; max-height: none;`
            : "",
    );

    /** Whether the vector draws nothing at (x,y), give or take a few pixels,
     *  so a click there closes the viewer like one on the backdrop: much of
     *  an SVG's box is often empty. False when it can't tell (a cross-origin
     *  image taints the canvas). */
    function vectorEmptyAt(x: number, y: number): boolean {
        if (!imgEl) return false;
        const r = imgEl.getBoundingClientRect();
        if (x < r.left || x >= r.right || y < r.top || y >= r.bottom)
            return true;
        const PAD = 4;
        try {
            const c = document.createElement("canvas");
            c.width = c.height = PAD * 2 + 1;
            const ctx = c.getContext("2d", { willReadFrequently: true });
            if (!ctx) return false;
            ctx.drawImage(
                imgEl,
                PAD - (x - r.left),
                PAD - (y - r.top),
                r.width,
                r.height,
            );
            const px = ctx.getImageData(0, 0, c.width, c.height).data;
            for (let i = 3; i < px.length; i += 4) if (px[i] > 0) return false;
            return true;
        } catch {
            return false;
        }
    }

    /** Clamp the pan to `panLimit`: the image's overhang past each visible
     *  edge plus a slack margin while zoomed, so edge text can be brought
     *  clear of the toolbar and caption overlays. */
    function clampPan() {
        if (!zoomEl) return;
        const w = (zoomEl.offsetWidth * scale) / renderScale;
        const h = (zoomEl.offsetHeight * scale) / renderScale;
        const maxX = panLimit(w, window.innerWidth, scale, true);
        const maxY = panLimit(h, window.innerHeight, scale);
        tx = Math.min(maxX, Math.max(-maxX, tx));
        ty = Math.min(maxY, Math.max(-maxY, ty));
    }

    /** Scale by `factor` keeping the point (px,py) in screen space fixed. */
    function zoomAt(factor: number, px: number, py: number) {
        const next = Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale * factor));
        const f = next / scale;
        const mx = px - window.innerWidth / 2;
        const my = py - window.innerHeight / 2;
        tx = mx - f * (mx - tx);
        ty = my - f * (my - ty);
        scale = next;
        clampPan();
    }

    /** Zoom about the middle of the viewport (keys and the zoom buttons). */
    function zoomCentre(factor: number) {
        zoomAt(factor, window.innerWidth / 2, window.innerHeight / 2);
    }

    function resetZoom() {
        scale = 1;
        tx = 0;
        ty = 0;
    }

    /** Mouse wheel and trackpad zoom about the cursor. Non-passive, attached
     *  by the $effect below, so the page behind the viewer doesn't scroll. */
    function onWheel(e: WheelEvent) {
        if (!zoomEl) return;
        e.preventDefault();
        // Line and page wheels report small deltas; scale them to pixels.
        const dy =
            e.deltaMode === 1
                ? e.deltaY * 16
                : e.deltaMode === 2
                  ? e.deltaY * window.innerHeight
                  : e.deltaY;
        zoomAt(Math.exp(-dy * 0.002), e.clientX, e.clientY);
    }

    // Desktop double-click: fit to 2x at the cursor, or back to fit. Mouse
    // only; a touch double-tap that also fires dblclick is ignored here.
    function onImgDblClick(e: MouseEvent) {
        if (lastPointerType !== "mouse") return;
        if (scale !== 1) resetZoom();
        else zoomAt(2, e.clientX, e.clientY);
    }

    $effect(() => {
        const el = viewerEl;
        if (!el || !zoomable) return;
        el.addEventListener("wheel", onWheel, { passive: false });
        return () => el.removeEventListener("wheel", onWheel);
    });

    function dist(a: { x: number; y: number }, b: { x: number; y: number }) {
        return Math.hypot(a.x - b.x, a.y - b.y);
    }
    function midpoint(
        a: { x: number; y: number },
        b: { x: number; y: number },
    ) {
        return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    }

    // When a drag or pinch last ended. The backdrop is a button, so the
    // pointer-up that ends a gesture started on it would otherwise click it
    // and close the viewer.
    let gestureEndedAt = -Infinity;
    function onBackdropClick() {
        if (swallowDismissClick) {
            swallowDismissClick = false;
            return;
        }
        if (performance.now() - gestureEndedAt < 400) return;
        onClose();
    }

    function onPointerDown(e: PointerEvent) {
        if (e.pointerId === menuDismissPointerId) return;
        if (e.pointerType === "mouse" && e.button !== 0) return;
        // A video's own controls take its gestures; only a swipe on the
        // backdrop around it is handled.
        if (!zoomable && e.pointerType === "mouse") return;
        // A new touch lands mid-animation: finish the release it interrupts.
        finishSettle();
        (e.target as Element).setPointerCapture?.(e.pointerId);
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        lastPointerType = e.pointerType;
        downX = e.clientX;
        downY = e.clientY;
        downTime = e.timeStamp;
        moved = false;
        if (pointers.size === 2) {
            const [a, b] = [...pointers.values()];
            lastDist = dist(a, b);
            // A second finger turns a swipe into a pinch.
            swipeEligible = false;
            swiping = false;
            swipeDx = 0;
            if (overlay?.phase === "drag") overlay = null;
        } else if (pointers.size === 1) {
            panStartX = e.clientX;
            panStartY = e.clientY;
            panBaseTx = tx;
            panBaseTy = ty;
            swiping = false;
            // A finger moving left pans the image left (tx falls), so it may
            // swipe only once the image's right edge is already in view.
            const max = maxPanX();
            swipeLeftOK = tx <= -max + 1;
            swipeRightOK = tx >= max - 1;
            swipeEligible =
                e.pointerType !== "mouse" &&
                !!(onPrev || onNext) &&
                (swipeLeftOK || swipeRightOK);
        }
    }

    function onPointerMove(e: PointerEvent) {
        if (!pointers.has(e.pointerId)) return;
        e.preventDefault();
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

        if (pointers.size >= 2) {
            const [a, b] = [...pointers.values()];
            const d = dist(a, b);
            if (lastDist > 0 && zoomable) {
                const m = midpoint(a, b);
                zoomAt(d / lastDist, m.x, m.y);
            }
            lastDist = d;
            moved = true;
            return;
        }

        // Single pointer: a sideways swipe steps the gallery, otherwise pan
        // when zoomed in.
        const dx = e.clientX - downX;
        const dy = e.clientY - downY;
        if (Math.hypot(dx, dy) > 8) moved = true;
        if (swipeEligible && !swiping) {
            if (Math.abs(dx) > SWIPE_LOCK && Math.abs(dx) > Math.abs(dy)) {
                // Towards a side the image can still pan to: pan instead.
                if (dx < 0 ? swipeLeftOK : swipeRightOK) swiping = true;
                else swipeEligible = false;
            } else if (Math.abs(dy) > SWIPE_LOCK) swipeEligible = false;
        }
        if (swiping) {
            // Pulling towards a side with nothing there only gives a little.
            swipeDx = swipeTarget(dx) ? dx : dx * 0.3;
            const item = neighbourFor(dx);
            if (item && boxStyleFor(item.dims)) {
                overlay = {
                    side: dx < 0 ? 1 : -1,
                    item,
                    phase: "drag",
                };
            } else if (overlay?.phase === "drag") {
                overlay = null;
            }
            return;
        }
        if (scale > 1 && zoomable) {
            tx = panBaseTx + (e.clientX - panStartX);
            ty = panBaseTy + (e.clientY - panStartY);
            clampPan();
        }
    }

    function onPointerUp(e: PointerEvent) {
        if (!pointers.has(e.pointerId)) return;
        const wasPinch = pointers.size >= 2;
        pointers.delete(e.pointerId);
        if (pointers.size === 1) {
            // Lifted one finger of a pinch — resume panning from the other.
            const [p] = [...pointers.values()];
            panStartX = p.x;
            panStartY = p.y;
            panBaseTx = tx;
            panBaseTy = ty;
        }
        if (pointers.size > 0) return;
        lastDist = 0;

        // A click or tap on an empty part of a vector's box is a click on
        // the backdrop.
        if (moved) gestureEndedAt = performance.now();

        if (!swiping && overlay?.phase === "drag") overlay = null;
        if (swiping) {
            swiping = false;
            swipeEligible = false;
            releaseSwipe(
                e.clientX - downX,
                e.timeStamp - downTime,
                e.type === "pointerup",
            );
            return;
        }
        if (!zoomable) return;
        if (
            e.type === "pointerup" &&
            e.target === imgEl &&
            !moved &&
            !wasPinch &&
            vector &&
            vectorEmptyAt(e.clientX, e.clientY)
        ) {
            onClose();
            return;
        }

        // Zoom only on a DOUBLE tap: the first zooms in at the tap point, the
        // next resets. A single tap does nothing, so the gesture no longer
        // zooms-in-then-out on a quick double tap.
        if (!moved && !wasPinch && e.pointerType !== "mouse") {
            const now = e.timeStamp;
            const isDoubleTap =
                now - lastTapTime < DOUBLE_TAP_MS &&
                Math.hypot(e.clientX - lastTapX, e.clientY - lastTapY) <
                    DOUBLE_TAP_DIST;
            if (isDoubleTap) {
                if (scale !== 1) {
                    scale = 1;
                    tx = 0;
                    ty = 0;
                } else {
                    zoomAt(2, e.clientX, e.clientY);
                }
                lastTapTime = 0; // consumed — a third tap starts a new pair
            } else {
                lastTapTime = now;
                lastTapX = e.clientX;
                lastTapY = e.clientY;
            }
        }
    }

    // Lightbox is rendered INSIDE the message DOM subtree (MessageItem /
    // LinkPreview); `fixed` positioning does not change DOM ancestry, so a tap
    // on the backdrop or image would otherwise bubble to the message row's
    // onclick (toggling mobile selection on touch). This contains every click
    // within the viewer.
    //
    // ⚠ This MUST stay a Svelte `onclick={…}` on the root element. Do NOT
    // "clean it up" into an action that does `node.addEventListener("click",
    // …)` — that breaks the whole viewer. Svelte 5 DELEGATES `click`: the only
    // real DOM listener is one at the mount root, and Svelte replays handlers
    // down `composedPath` itself. A directly-attached listener that calls
    // stopPropagation runs during real bubbling and stops the event before it
    // ever reaches that root listener, so NONE of the delegated handlers inside
    // the viewer (backdrop close, download, favourite, prev/next) ever fire —
    // and the full-screen backdrop then hit-tests the whole viewport, leaving
    // the app mouse-dead until reload. As a delegated handler it works
    // correctly instead: Svelte's replay walks target→root and honours
    // `if (event.cancelBubble) break;`
    // (internal/client/dom/elements/events.js), so the inner handlers run
    // FIRST and the walk still stops here, before the message row's own
    // delegated onclick.
    //
    // The same containment is needed for `dblclick` (desktop) and `touchend`
    // (mobile): MessageItem runs its "double-tap to react/like" action off those
    // two events, and Svelte 5 delegates both, so a tap in the viewer would
    // otherwise bubble up and like the message underneath. Wired as delegated
    // ondblclick/ontouchend on the same root so the replay walk stops here too.
    function containClicks(e: Event) {
        e.stopPropagation();
    }

    // Non-native HTML context menu (matches MessageActionsPopover / RoomList).
    let contextMenu = $state<{ x: number; y: number } | null>(null);
    let menuDismissPointerId: number | null = null;
    let swallowDismissClick = false;

    const externalUrl = $derived(
        !encryptedFile && /^https?:\/\//i.test(src) ? src : null,
    );
    const canOpenInBrowser = $derived.by(() => {
        if (!externalUrl) return false;
        const hs = getHomeserverBaseUrl();
        return !hs || !isSameOrigin(externalUrl, hs);
    });

    function closeContextMenu() {
        contextMenu = null;
        clearSubPageIfOwner(closeContextMenu);
    }

    function onViewerContextMenu(e: MouseEvent) {
        // Lightbox mounts inside MessageItem's DOM subtree; always contain
        // contextmenu so parent rows never steal the right-click or close us.
        e.stopPropagation();
        const desktopBridge = !!window.desktop?.contextMenu;
        if (
            interfaceState.isTouchscreen &&
            (desktopBridge || !lastPointerWasMouse())
        ) {
            e.preventDefault();
            return;
        }
        if (e.shiftKey || hasTextSelection(window.getSelection())) return;
        if (
            desktopBridge &&
            (settingsState.nativeMessageMenuOnDesktop || takeMenuRightDismiss())
        ) {
            return;
        }
        if (e.button !== 2 && !e.ctrlKey) return;
        e.preventDefault();
        contextMenu = { x: e.clientX, y: e.clientY };
        openSubPage(closeContextMenu);
    }

    function onMenuOutsidePointer(e: PointerEvent) {
        if (e.button === 2) noteMenuRightDismiss();
        if (e.button === 0) {
            menuDismissPointerId = e.pointerId;
            swallowDismissClick = true;
            window.addEventListener(
                "pointerup",
                () => {
                    menuDismissPointerId = null;
                    setTimeout(() => (swallowDismissClick = false), 0);
                },
                { once: true, capture: true },
            );
        }
        closeContextMenu();
    }

    function onMenuContextMenu(e: MouseEvent) {
        e.stopPropagation();
        closeContextMenu();
    }

    async function copyExternalLink() {
        if (!externalUrl) return;
        try {
            await navigator.clipboard.writeText(externalUrl);
            showToast(t("messageItem.linkCopied2"), { tone: "accent" });
        } catch {
            showErrorToast(t("messageActionsMenu.couldnTCopyLinkAddress"));
        }
    }

    function copyMenuImage() {
        if (!imgEl) return;
        copyContextImage(imgEl).catch((err) => {
            console.error("Failed to copy image", err);
            showErrorToast(t("messageActionsMenu.couldnTCopyImage"));
        });
    }

    onMount(() => {
        // Register in the shared modal slot so Escape/back close it centrally.
        // The store mirrors `interfaceState.lightboxOpen` off this claim, and
        // the token keeps a superseded viewer's teardown from stealing the slot
        // back from the viewer that replaced it.
        const token = openModal("lightbox", onClose);
        return () => {
            clearSubPageIfOwner(closeContextMenu);
            clearModalIfOwner(token);
        };
    });

    // Gallery arrow keys and the zoom keys (+ - 0). Kept in its own onMount so the listener's lifecycle is
    // independent of the modal-slot registration above. Escape is NOT handled
    // here — `use:focusTrap={{ onEscape: onClose }}` owns it.
    onMount(() => {
        const onKey = (e: KeyboardEvent) => {
            if (contextMenu !== null) return;
            // Alt+ArrowLeft is the browser-back chord; hijacking (and
            // preventDefault-ing) it would swallow the popstate the app's back
            // guard depends on. Leave every modified arrow to the browser.
            if (e.altKey || e.ctrlKey || e.metaKey) return;
            if (zoomable) {
                if (e.key === "+" || e.key === "=") {
                    e.preventDefault();
                    zoomCentre(ZOOM_STEP);
                    return;
                }
                if (e.key === "-") {
                    e.preventDefault();
                    zoomCentre(1 / ZOOM_STEP);
                    return;
                }
                if (e.key === "0") {
                    e.preventDefault();
                    resetZoom();
                    return;
                }
            }
            if (e.key === "ArrowLeft" && onPrev) {
                e.preventDefault();
                onPrev();
            } else if (e.key === "ArrowRight" && onNext) {
                e.preventDefault();
                onNext();
            }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    });
</script>

<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
    bind:this={viewerEl}
    class="group fixed inset-0 z-[9998] overflow-hidden"
    style="touch-action: none;"
    onclick={containClicks}
    oncontextmenu={onViewerContextMenu}
    ondblclick={containClicks}
    ontouchend={containClicks}
>
    <!-- Backdrop: clicking outside the media closes the viewer. -->
    <button
        type="button"
        aria-label={t("lightbox.closeViewer", { mediaNoun: mediaNounLabel })}
        in:fade={{ duration: motionOK() ? 150 : 0 }}
        class="absolute inset-0 bg-black/80"
        style="touch-action: none;"
        onclick={onBackdropClick}
        onpointerdown={onPointerDown}
        onpointermove={onPointerMove}
        onpointerup={onPointerUp}
        onpointercancel={onPointerUp}
    ></button>

    <!-- Dialog: full-screen flex-centered layer. pointer-events-none lets clicks
         on the empty area fall through to the backdrop button; the image and the
         controls re-enable pointer events. -->
    <div
        class="absolute inset-0 z-10 flex items-center justify-center pointer-events-none"
        role="dialog"
        aria-modal="true"
        aria-label={t("lightbox.viewer", {
            MediaNoun,
            value: position ? `, ${position}` : "",
        })}
        in:scaleTransition={{
            start: 0.97,
            opacity: 0,
            duration: motionOK() ? 150 : 0,
        }}
        use:focusTrap={{ onEscape: onClose }}
    >
        <!-- Top-left: the gallery position chip, then the file's name. The row
             leaves room for the action buttons on the right; the chip keeps
             its size and the name truncates. -->
        {#if position || shownName}
            <div
                class="absolute top-[calc(0.75rem_+_env(safe-area-inset-top,0px))] start-3 z-10 flex items-center gap-2 max-w-[calc(100%-10rem)]"
            >
                {#if position}
                    <!-- aria-hidden: the live region below carries the same
                         text for screen readers. -->
                    <div
                        class="shrink-0 px-3 py-1.5 rounded-full bg-black/50 text-white text-sm tabular-nums select-none"
                        aria-hidden="true"
                    >
                        {position}
                    </div>
                {/if}
                <!-- The file's name, when known (selectable, full name on
                     hover). -->
                {#if shownName}
                    <div
                        class="min-w-0 px-3 py-1.5 rounded-full bg-black/50 text-white text-sm truncate select-text pointer-events-auto"
                        title={shownName}
                    >
                        {shownName}
                    </div>
                {/if}
            </div>
        {/if}
        <!-- Mounted for the viewer's whole lifetime, so each step's new text
             is announced. -->
        <p class="sr-only" aria-live="polite" aria-atomic="true">
            {position ? `${MediaNoun} ${position}` : ""}
        </p>
        <!-- Top-right action buttons; the star is always the last one,
             as on the timeline's media. -->
        <div
            class="absolute top-[calc(0.75rem_+_env(safe-area-inset-top,0px))] end-3 z-10 flex items-center gap-2 pointer-events-auto"
        >
            {#if onJumpToMessage}
                <button
                    use:jumpIntent={() => onJumpIntent?.()}
                    onclick={onJumpToMessage}
                    title={t("lightbox.jumpToMessage")}
                    aria-label={t("lightbox.jumpToMessage")}
                    class="p-2 rounded-full bg-black/50 text-white hover:bg-black/70 transition-colors"
                >
                    <svg
                        class="w-5 h-5"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                        viewBox="0 0 24 24"
                    >
                        <path
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"
                        />
                    </svg>
                </button>
            {/if}
            <button
                onclick={download}
                title={t("lightbox.download")}
                aria-label={t("lightbox.download")}
                class="p-2 rounded-full bg-black/50 text-white hover:bg-black/70 transition-colors"
            >
                <svg
                    class="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    viewBox="0 0 24 24"
                >
                    <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        d="M12 3v12m0 0l-4-4m4 4l4-4M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2"
                    />
                </svg>
            </button>
            {#if favourite}
                <button
                    onclick={toggleFavourite}
                    title={favourited
                        ? t("common.removeFromFavourites")
                        : t("common.addToFavourites")}
                    aria-label={favourited
                        ? t("common.removeFromFavourites")
                        : t("common.addToFavourites")}
                    class="p-2 rounded-full bg-black/50 text-white hover:bg-black/70 transition-colors"
                >
                    {#if favourited}
                        <svg
                            class="w-5 h-5 text-zam-warning"
                            fill="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path
                                d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
                            />
                        </svg>
                    {:else}
                        <svg
                            class="w-5 h-5"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="2"
                            viewBox="0 0 24 24"
                        >
                            <path
                                stroke-linecap="round"
                                stroke-linejoin="round"
                                d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
                            />
                        </svg>
                    {/if}
                </button>
            {/if}
        </div>

        {#if onPrev}
            <button
                onclick={onPrev}
                title={t("lightbox.previous")}
                aria-label={t("lightbox.previous2", {
                    mediaNoun: mediaNounLabel,
                })}
                class="absolute start-3 top-1/2 -translate-y-1/2 z-10 p-2 rounded-full bg-black/50 text-white hover:bg-black/70 transition-colors pointer-events-auto"
            >
                <svg
                    class="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    viewBox="0 0 24 24"
                >
                    <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        d="M15 19l-7-7 7-7"
                    />
                </svg>
            </button>
        {/if}
        {#if onNext}
            <button
                onclick={onNext}
                title={t("lightbox.next")}
                aria-label={t("lightbox.next2", { mediaNoun: mediaNounLabel })}
                class="absolute end-3 top-1/2 -translate-y-1/2 z-10 p-2 rounded-full bg-black/50 text-white hover:bg-black/70 transition-colors pointer-events-auto"
            >
                <svg
                    class="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    viewBox="0 0 24 24"
                >
                    <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        d="M9 5l7 7-7 7"
                    />
                </svg>
            </button>
        {/if}

        {#if isVideo}
            <!-- One player, mounted only once its bytes are here. Native
                 controls are browser-internal, so they are unaffected by
                 Svelte's click delegation and by the root's containClicks. -->
            <div
                class="relative pointer-events-auto flex items-center justify-center"
                style="max-width: calc(100{vu}vw - {interfaceState.isMobile
                    ? '6em'
                    : '2em'}); max-height: calc(100{vu}vh - {interfaceState.isMobile
                    ? '6em'
                    : '2em'}); transform: translateX({swipeDx}px); transition: {swiping ||
                rebasing
                    ? 'none'
                    : 'transform 0.2s ease'};"
            >
                {#if webmCanvas}
                    <!-- A WebM GIF drawn by the canvas player. The poster holds
                         the box, and a progress bar shows until the first frame. -->
                    <div class="relative">
                        {#if poster && !webmCanvasReady}
                            <img
                                src={poster}
                                alt=""
                                class="max-w-full max-h-[70dvh] rounded-lg opacity-60"
                            />
                        {/if}
                        <canvas
                            bind:this={gifCanvasEl}
                            use:webmCanvasGif={{
                                fetchBytes: loadWebmBytes,
                                paused: gifUserPaused,
                                onReady: onWebmReady,
                                onFail: onWebmFail,
                            }}
                            role="button"
                            tabindex="0"
                            aria-label={alt}
                            onclick={toggleGifPlayback}
                            onkeydown={onGifKey}
                            onpointerdown={onPointerDown}
                            onpointermove={onPointerMove}
                            onpointerup={onPointerUp}
                            onpointercancel={onPointerUp}
                            ondblclick={onImgDblClick}
                            class="max-w-full max-h-full rounded-lg {webmCanvasReady
                                ? ''
                                : 'hidden'}"
                            style="max-height: calc(100{vu}vh - {interfaceState.isMobile
                                ? '6em'
                                : '2em'}); {gifZoomStyle}"
                        ></canvas>
                        {#if !webmCanvasReady}
                            <div
                                class="absolute inset-x-0 bottom-[calc(0.75rem_+_env(safe-area-inset-bottom,0px))] flex justify-center px-4 pointer-events-none"
                            >
                                <MediaProgress
                                    label={t("common.loading")}
                                    progress={null}
                                />
                            </div>
                        {/if}
                    </div>
                {:else if (videoBlobUrl || videoStreamUrl) && !videoFailed}
                    <div class="relative">
                        {#key `${src}|${videoForceBlob}`}
                            <!-- svelte-ignore a11y_media_has_caption -->
                            <video
                                bind:this={videoEl}
                                src={videoBlobUrl ?? undefined}
                                use:authedVideoSrc={{
                                    url: videoStreamUrl,
                                    mimetype,
                                    decrypt: encryptedFile,
                                    expectedSize: sizeHint,
                                    forceBlob: videoForceBlob,
                                    onProgress: (p) => (videoProgress = p),
                                    onError: onVideoBroke,
                                }}
                                poster={poster ?? undefined}
                                use:mediaVolume={silent}
                                use:releaseDecoder
                                controls={!gifMode}
                                {loop}
                                tabindex={gifMode ? 0 : undefined}
                                role={gifMode ? "button" : undefined}
                                aria-label={gifMode ? alt : undefined}
                                onclick={gifMode
                                    ? toggleGifPlayback
                                    : undefined}
                                onkeydown={gifMode ? onGifKey : undefined}
                                onpointerdown={gifMode
                                    ? onPointerDown
                                    : undefined}
                                onpointermove={gifMode
                                    ? onPointerMove
                                    : undefined}
                                onpointerup={gifMode ? onPointerUp : undefined}
                                onpointercancel={gifMode
                                    ? onPointerUp
                                    : undefined}
                                ondblclick={gifMode ? onImgDblClick : undefined}
                                onloadedmetadata={() => {
                                    if (videoEl)
                                        gifNaturalW = videoEl.videoWidth;
                                }}
                                muted={silent}
                                autoplay
                                preload="metadata"
                                playsinline
                                oncanplay={() => (videoReady = true)}
                                onerror={onVideoBroke}
                                class="max-w-full max-h-full rounded-lg {gifMode
                                    ? ''
                                    : 'bg-black'}"
                                style="max-height: calc(100{vu}vh - {interfaceState.isMobile
                                    ? '6em'
                                    : '2em'}); {gifZoomStyle}"
                            ></video>
                        {/key}
                        {#if videoStreamUrl && !videoReady}
                            <div
                                class="absolute inset-x-0 bottom-[calc(0.75rem_+_env(safe-area-inset-bottom,0px))] flex justify-center px-4 pointer-events-none"
                            >
                                <MediaProgress
                                    label={t("common.loading")}
                                    progress={videoProgress}
                                />
                            </div>
                        {/if}
                    </div>
                {:else}
                    <div
                        class="relative flex items-center justify-center rounded-lg bg-black/60 min-w-[12rem] min-h-[8rem]"
                    >
                        {#if poster}
                            <img
                                src={poster}
                                {alt}
                                class="max-w-full max-h-[70dvh] rounded-lg opacity-60"
                            />
                        {/if}
                        <div
                            class="absolute inset-0 flex items-center justify-center"
                        >
                            {#if videoFailed}
                                <p class="px-4 text-sm text-white text-center">
                                    {t("lightbox.couldNotLoadThisVideoUse")}
                                </p>
                            {:else}
                                <div class="px-4 w-full max-w-sm">
                                    <MediaProgress
                                        label={t("common.loading")}
                                        progress={videoProgress}
                                    />
                                </div>
                            {/if}
                        </div>
                    </div>
                {/if}
            </div>
        {:else}
            <!-- The image is a genuine pinch/pan/zoom gesture surface driven by
                 pointer events; it cannot be cleanly keyboard-operated within
                 this a11y sweep, so
                 a11y_no_noninteractive_element_interactions stays. (No
                 per-image stopPropagation shim is needed: the backdrop is a
                 sibling button, and the root's DELEGATED containClicks handler
                 stops any image tap from bubbling to the surrounding message
                 row.) -->
            <!-- The wrapper is sized by the <img> so a preview canvas can lie
                 exactly over it. -->
            <div class="relative flex pointer-events-none">
                <!-- Keyed on the source: an <img> whose src changes keeps
                     painting the old picture until the new one has loaded, so
                     on a slow connection a step (or the next swipe, dragging
                     this one aside) showed the previous image instead of the
                     stand-ins. A fresh element starts empty. -->
                {#key shownSrc}
                    <!-- Keep alt="" while shownSrc is unset so Blink does not
                         create an alttext-image ViewportChangeListener that
                         retains the detached <img> in MediaQueryMatcher. -->
                    <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
                    <img
                        bind:this={imgEl}
                        src={shownSrc || undefined}
                        alt={shownSrc ? alt : ""}
                        use:fullImage={lightboxOriginal}
                        class="pointer-events-auto"
                        data-own-retry
                        data-img-broken={retrying ? "" : undefined}
                        onload={onImgLoad}
                        onerror={onImgError}
                        onpointerdown={onPointerDown}
                        onpointermove={onPointerMove}
                        onpointerup={onPointerUp}
                        onpointercancel={onPointerUp}
                        ondblclick={onImgDblClick}
                        ondragstart={(e) => e.preventDefault()}
                        ontransitionend={onSwipeEnd}
                        style="max-width: calc(100{vu}vw - {interfaceState.isMobile
                            ? '6em'
                            : '2em'}); max-height: calc(100{vu}vh - {interfaceState.isMobile
                            ? '6em'
                            : '2em'}); object-fit: contain; border-radius: var(--zam-radius-lg); touch-action: none; transform: translate({tx +
                            swipeDx}px, {ty}px) scale({scale /
                            renderScale}); transition: {pointers.size === 0 &&
                        !rebasing
                            ? swipeAnimMs
                                ? `transform ${swipeAnimMs}ms ${SWIPE_EASE}`
                                : 'transform 0.2s ease'
                            : 'none'}; cursor: {scale > 1
                            ? 'grab'
                            : 'zoom-in'}; {imgBoxStyle} {renderSizeStyle} {imgPlaceholderStyle}"
                        class:hidden={previewShown && !imgBoxStyle}
                    />
                {/key}
                {#if preview && !imgLoaded}
                    <!-- Same box and transform as the <img>, so it pans and
                         zooms with it; the <img> underneath takes the
                         pointer events. -->
                    <canvas
                        use:frameSink={{
                            relay: preview,
                            onFrame: () => (previewDrawn = true),
                            onClear: () => (previewDrawn = false),
                        }}
                        class={imgBoxStyle
                            ? "absolute inset-0 w-full h-full pointer-events-none"
                            : "block"}
                        class:hidden={!previewShown}
                        style="max-width: calc(100{vu}vw - {viewGutter}); max-height: calc(100{vu}vh - {viewGutter}); object-fit: contain; border-radius: var(--zam-radius-lg); transform: translate({tx +
                            swipeDx}px, {ty}px) scale({scale}); transition: {pointers.size ===
                            0 && !rebasing
                            ? 'transform 0.2s ease'
                            : 'none'};"
                    ></canvas>
                {/if}
            </div>
            <!-- The neighbour, one viewport to the side, moving with the finger
                 during a swipe. Sits on top of the image until it has loaded
                 after a step. Decorative: the gallery's own position label
                 announces the change. -->
            {#if overlay && overlayShown && overlayBox}
                <div
                    class="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden"
                    aria-hidden="true"
                >
                    <div
                        class="relative"
                        style="{overlayBox} {overlayPlaceholder} border-radius: var(--zam-radius-lg); transform: translateX({overlayX}px); transition: {overlayTransition};"
                        ontransitionend={onSwipeEnd}
                    >
                        <!-- Keyed for the same reason as the viewer's <img>: a
                             swipe started while the last one's overlay is still
                             parked here reuses this block, and a reused <img>
                             would slide in the previous neighbour until the new
                             one loads. -->
                        {#key overlay.item.src}
                            <img
                                src={overlay.item.src || undefined}
                                alt=""
                                class="block w-full h-full"
                                style="object-fit: contain; border-radius: var(--zam-radius-lg);"
                            />
                        {/key}
                    </div>
                </div>
            {/if}
        {/if}
        {#if zoomable}
            <!-- Zoom controls, shown while the viewer is hovered or has focus.
                 Only the buttons take pointer events, so the rest of this
                 strip still reaches the backdrop and closes the viewer. -->
            <div
                class="absolute bottom-[calc(0.75rem_+_env(safe-area-inset-bottom,0px))] left-1/2 -translate-x-1/2 z-10 flex items-center gap-1 p-1 rounded-full bg-black/50 text-white pointer-events-auto opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100"
            >
                <button
                    type="button"
                    onclick={() => zoomCentre(1 / ZOOM_STEP)}
                    disabled={scale <= MIN_SCALE}
                    title={t("lightbox.zoomOut")}
                    aria-label={t("lightbox.zoomOut")}
                    class="p-2 rounded-full hover:bg-black/70 transition-colors disabled:opacity-40"
                >
                    <svg
                        class="w-5 h-5"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                        viewBox="0 0 24 24"
                    >
                        <path stroke-linecap="round" d="M5 12h14" />
                    </svg>
                </button>
                <button
                    type="button"
                    onclick={resetZoom}
                    title={t("lightbox.zoomReset")}
                    aria-label={t("lightbox.zoomReset")}
                    class="min-w-[3.5rem] px-2 py-1 rounded-full text-sm tabular-nums hover:bg-black/70 transition-colors"
                >
                    {zoomPercent}%
                </button>
                <button
                    type="button"
                    onclick={() => zoomCentre(ZOOM_STEP)}
                    disabled={scale >= MAX_SCALE}
                    title={t("lightbox.zoomIn")}
                    aria-label={t("lightbox.zoomIn")}
                    class="p-2 rounded-full hover:bg-black/70 transition-colors disabled:opacity-40"
                >
                    <svg
                        class="w-5 h-5"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                        viewBox="0 0 24 24"
                    >
                        <path stroke-linecap="round" d="M12 5v14M5 12h14" />
                    </svg>
                </button>
                {#if !isVideo}
                    <button
                        type="button"
                        onclick={toggleFit}
                        aria-pressed={fitToScreen}
                        title={fitToScreen
                            ? t("lightbox.actualSize")
                            : t("lightbox.fitToScreen")}
                        aria-label={t("lightbox.fitToScreen")}
                        class="p-2 rounded-full hover:bg-black/70 transition-colors {fitToScreen
                            ? 'bg-white/20'
                            : ''}"
                    >
                        <svg
                            class="w-5 h-5"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="2"
                            viewBox="0 0 24 24"
                        >
                            {#if fitToScreen}
                                <!-- Arrows pointing in: back to actual size. -->
                                <path
                                    stroke-linecap="round"
                                    stroke-linejoin="round"
                                    d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"
                                />
                            {:else}
                                <!-- Arrows pointing out: fill the screen. -->
                                <path
                                    stroke-linecap="round"
                                    stroke-linejoin="round"
                                    d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"
                                />
                            {/if}
                        </svg>
                    </button>
                {/if}
            </div>
        {/if}
    </div>
</div>

{#if contextMenu}
    {@const cm = contextMenu}
    <Portal>
        <div
            role="menu"
            tabindex="-1"
            aria-label={MediaNoun}
            use:placeMenu={{ x: cm.x, y: cm.y, endAtX: isRtl() }}
            use:focusTrap={{ onEscape: closeContextMenu }}
            use:dismissOnOutsidePointer={{ onDismiss: onMenuOutsidePointer }}
            oncontextmenu={onMenuContextMenu}
            style:visibility="hidden"
            class="fixed z-[9999] bg-zam-backgroundTertiary border border-zam-divider rounded-lg shadow-xl py-1 min-w-48 max-w-64 overflow-y-auto"
        >
            {#if !isVideo && imgEl && (shownSrc || encryptedFile)}
                <button
                    type="button"
                    role="menuitem"
                    onclick={() => {
                        closeContextMenu();
                        copyMenuImage();
                    }}
                    class="w-full flex items-center gap-2.5 px-3 py-1.5 text-start text-sm transition-colors hover:bg-hover text-zam-textSecondary hover:text-zam-textPrimary"
                >
                    <Copy size={16} class="flex-shrink-0 text-zam-textMuted" />
                    <span class="flex-1 truncate"
                        >{t("messageActionsMenu.copyImage")}</span
                    >
                </button>
            {/if}
            {#if src || encryptedFile}
                <button
                    type="button"
                    role="menuitem"
                    onclick={(e) => {
                        closeContextMenu();
                        void download(e);
                    }}
                    class="w-full flex items-center gap-2.5 px-3 py-1.5 text-start text-sm transition-colors hover:bg-hover text-zam-textSecondary hover:text-zam-textPrimary"
                >
                    <Download
                        size={16}
                        class="flex-shrink-0 text-zam-textMuted"
                    />
                    <span class="flex-1 truncate"
                        >{isVideo
                            ? t("lightbox.download")
                            : t("messageActionsMenu.saveImage")}</span
                    >
                </button>
            {/if}
            {#if externalUrl}
                <button
                    type="button"
                    role="menuitem"
                    onclick={() => {
                        closeContextMenu();
                        void copyExternalLink();
                    }}
                    class="w-full flex items-center gap-2.5 px-3 py-1.5 text-start text-sm transition-colors hover:bg-hover text-zam-textSecondary hover:text-zam-textPrimary"
                >
                    <Link size={16} class="flex-shrink-0 text-zam-textMuted" />
                    <span class="flex-1 truncate"
                        >{t("messageActionsMenu.copyLinkAddress")}</span
                    >
                </button>
            {/if}
            {#if canOpenInBrowser && externalUrl}
                <button
                    type="button"
                    role="menuitem"
                    onclick={() => {
                        closeContextMenu();
                        window.open(
                            externalUrl,
                            "_blank",
                            "noopener,noreferrer",
                        );
                    }}
                    class="w-full flex items-center gap-2.5 px-3 py-1.5 text-start text-sm transition-colors hover:bg-hover text-zam-textSecondary hover:text-zam-textPrimary"
                >
                    <ExternalLink
                        size={16}
                        class="flex-shrink-0 text-zam-textMuted"
                    />
                    <span class="flex-1 truncate"
                        >{t("widgets.openInBrowser")}</span
                    >
                </button>
            {/if}
            {#if favourite}
                <button
                    type="button"
                    role="menuitem"
                    onclick={(e) => {
                        closeContextMenu();
                        toggleFavourite(e);
                    }}
                    class="w-full flex items-center gap-2.5 px-3 py-1.5 text-start text-sm transition-colors hover:bg-hover text-zam-textSecondary hover:text-zam-textPrimary"
                >
                    <Star
                        size={16}
                        class="flex-shrink-0 {favourited
                            ? 'text-zam-warning fill-current'
                            : 'text-zam-textMuted'}"
                    />
                    <span class="flex-1 truncate"
                        >{favourited
                            ? t("common.removeFromFavourites")
                            : t("common.addToFavourites")}</span
                    >
                </button>
            {/if}
            {#if zoomable && (!isVideo || scale !== 1)}
                <div class="h-px bg-zam-divider my-1"></div>
                {#if !isVideo}
                    <button
                        type="button"
                        role="menuitem"
                        onclick={() => {
                            closeContextMenu();
                            toggleFit();
                        }}
                        class="w-full flex items-center gap-2.5 px-3 py-1.5 text-start text-sm transition-colors hover:bg-hover text-zam-textSecondary hover:text-zam-textPrimary"
                    >
                        {#if fitToScreen}
                            <Minimize2
                                size={16}
                                class="flex-shrink-0 text-zam-textMuted"
                            />
                            <span class="flex-1 truncate"
                                >{t("lightbox.actualSize")}</span
                            >
                        {:else}
                            <Maximize2
                                size={16}
                                class="flex-shrink-0 text-zam-textMuted"
                            />
                            <span class="flex-1 truncate"
                                >{t("lightbox.fitToScreen")}</span
                            >
                        {/if}
                    </button>
                {/if}
                {#if scale !== 1}
                    <button
                        type="button"
                        role="menuitem"
                        onclick={() => {
                            closeContextMenu();
                            resetZoom();
                        }}
                        class="w-full flex items-center gap-2.5 px-3 py-1.5 text-start text-sm transition-colors hover:bg-hover text-zam-textSecondary hover:text-zam-textPrimary"
                    >
                        <RotateCcw
                            size={16}
                            class="flex-shrink-0 text-zam-textMuted"
                        />
                        <span class="flex-1 truncate"
                            >{t("lightbox.zoomReset")}</span
                        >
                    </button>
                {/if}
            {/if}
            {#if onJumpToMessage}
                <div class="h-px bg-zam-divider my-1"></div>
                <button
                    type="button"
                    role="menuitem"
                    use:jumpIntent={() => onJumpIntent?.()}
                    onclick={() => {
                        closeContextMenu();
                        onJumpToMessage();
                    }}
                    class="w-full flex items-center gap-2.5 px-3 py-1.5 text-start text-sm transition-colors hover:bg-hover text-zam-textSecondary hover:text-zam-textPrimary"
                >
                    <MessageSquare
                        size={16}
                        class="flex-shrink-0 text-zam-textMuted"
                    />
                    <span class="flex-1 truncate"
                        >{t("lightbox.jumpToMessage")}</span
                    >
                </button>
            {/if}
        </div>
    </Portal>
{/if}

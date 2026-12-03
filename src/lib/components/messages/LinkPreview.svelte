<script lang="ts" module>
    // What each link resolved to this session. The timeline unmounts rows
    // away from the viewport (utils/timelineWindow); a row mounted again
    // shows its preview at once from here instead of growing from nothing
    // when a fresh request comes back, which shoved the timeline on scroll.
    type Resolved = {
        preview: import("$lib/matrix/client").UrlPreview | null;
        tweet: unknown;
        gifHostHeld: boolean;
    };
    const RESOLVED_MAX = 2000;
    const resolvedPreviews = new Map<string, Resolved>();
    function rememberPreview(key: string, r: Resolved) {
        resolvedPreviews.delete(key);
        if (resolvedPreviews.size >= RESOLVED_MAX) {
            resolvedPreviews.delete(resolvedPreviews.keys().next().value!);
        }
        resolvedPreviews.set(key, r);
    }

    // YouTube oEmbed titles per video id, null for a failed lookup so a broken
    // link is not asked for again on every mount.
    const YOUTUBE_OEMBED_MAX = 1000;
    const youtubeOembeds = new Map<string, YoutubeOembedMeta | null>();
    function rememberYoutubeOembed(id: string, meta: YoutubeOembedMeta | null) {
        youtubeOembeds.delete(id);
        if (youtubeOembeds.size >= YOUTUBE_OEMBED_MAX) {
            youtubeOembeds.delete(youtubeOembeds.keys().next().value!);
        }
        youtubeOembeds.set(id, meta);
    }
</script>

<script lang="ts">
    import { untrack } from "svelte";
    import { t } from "$lib/i18n";
    import { getHomeserverBaseUrl, type UrlPreview } from "$lib/matrix/client";
    import LazyLightbox from "$lib/components/ui/LazyLightbox.svelte";
    import {
        favouritesState,
        isFavouriteGif,
        addFavouriteGif,
        removeFavouriteGif,
    } from "$lib/stores/favourites.svelte";
    import { settingsState } from "$lib/stores/settings.svelte";
    import {
        isAuthedMediaUrl,
        thumbnailUrl,
        videoFrameUrl,
        holdMediaUrl,
    } from "$lib/stores/mediaAuth.svelte";
    import { pauseOffscreen } from "$lib/actions/pauseOffscreen";
    import { rememberVolume } from "$lib/actions/rememberVolume";
    import { unloadOffscreen } from "$lib/actions/unloadOffscreen";
    import { parkOffscreen } from "$lib/actions/parkOffscreen";
    import { parkYoutubeOffscreen } from "$lib/actions/parkYoutubeOffscreen";
    import {
        cancelOffscreenImage,
        onceNear,
    } from "$lib/actions/cancelOffscreenImage";
    import {
        allowsMediaAutoLoad,
        allowsThirdPartyEmbed,
    } from "$lib/utils/linkPreviewPolicy";
    import { isGifHostMediaUrl } from "$lib/utils/gifEmbed";
    import { isDirectPbsImageUrl } from "$lib/utils/pbsTwimgUrl";
    import {
        fetchLinkPreview,
        homeserverPreviewUrl,
        isGifSiteUrl,
    } from "$lib/utils/linkPreviewFetch";
    import { reservedMediaBox } from "$lib/utils/mediaDimensions";
    import {
        learnImageSize,
        learnedMediaSize,
        learnMediaSize,
    } from "$lib/utils/learnedMediaSize";
    import {
        fxStatusApiUrl,
        parseFxStatusResponse,
        type TweetEmbed,
    } from "$lib/utils/tweetEmbed";
    import TweetCard from "./TweetCard.svelte";
    import { isInstagramUrl } from "$lib/utils/instagramUrl";
    import { linkPreviewFavourite } from "$lib/utils/linkPreviewFavourite";
    import { pluginRegistry } from "$lib/stores/plugins.svelte";
    import type { BundledPreview } from "$lib/utils/bundledPreview";
    import { isGifHostLink } from "$lib/utils/gifEmbed";
    import { fetchDecryptedAttachment, mxcToHttp } from "$lib/matrix/media";
    import {
        decryptedBlobs,
        type HeldBlob,
    } from "$lib/utils/decryptedBlobCache";
    import { resolveEmbed, mountEmbed } from "$lib/plugins/embeds";
    import {
        parseYoutubeUrl,
        youtubeWatchUrl,
        youtubeOembedUrl,
        parseOembedTitle,
        type YoutubeOembedMeta,
    } from "$lib/utils/youtube";

    interface Props {
        url: string;
        /** The preview the sender bundled for this link (MSC4095), if any. */
        bundled?: BundledPreview | null;
    }

    let { url, bundled = null }: Props = $props();
    // The bundled preview is rebuilt from the event on every timeline tick;
    // the preview reloads only when what it says changes.
    const bundledKey = $derived(bundled ? JSON.stringify(bundled) : "");

    // The homeserver we would proxy media through. Read once: the app hard-
    // reloads on account switch, so this cannot go stale under us.
    const hsBaseUrl = getHomeserverBaseUrl();

    // "Load media" is remembered against the URL it was pressed for, NOT as a
    // bare boolean reset from an $effect: an effect that both reads the policy
    // and resets the flag would either loop or race the fetching effect, and a
    // lost race means the third-party request we are trying to prevent fires
    // anyway. Deriving it makes a URL change reset the reveal with no effect
    // at all.
    let revealedFor = $state<string | null>(null);
    const revealed = $derived(revealedFor === url);
    const policy = $derived(
        revealed ? ("all" as const) : settingsState.linkPreviewMedia,
    );
    const embedsAllowed = $derived(allowsThirdPartyEmbed(policy));

    // A plugin-registered custom embed for THIS url, if any. ADDITIVE: null → the
    // normal preview chain runs unchanged; the inbound message body/link is
    // rendered in MessageItem and never touched here (interop, spec §2). Reads the
    // registry tick so enabling/disabling an embed plugin re-derives live.
    const matchedEmbed = $derived.by(() => {
        void pluginRegistry.tick;
        return resolveEmbed(pluginRegistry.embeds, url);
    });

    // A bundled encrypted image, decrypted into an object URL. It is loaded
    // under the same rule as its ciphertext on the homeserver.
    let bundledImage = $state<{ held: HeldBlob; source: string } | null>(null);
    function releaseBundledImage() {
        bundledImage?.held.release();
        bundledImage = null;
    }
    $effect(() => releaseBundledImage);

    function canLoad(mediaUrl: string | null | undefined): boolean {
        if (bundledImage && mediaUrl === bundledImage.held.url)
            return canLoad(bundledImage.source);
        return (
            allowsMediaAutoLoad(policy, mediaUrl, hsBaseUrl) ||
            (embedsAllowed && isGifHostMediaUrl(mediaUrl))
        );
    }

    let preview = $state<UrlPreview | null>(null);
    // A request for this link is in flight: a placeholder the shape the
    // preview most likely takes holds its space meanwhile.
    let pending = $state(true);
    // A GIF-site link the homeserver couldn't preview, held back by the policy.
    let gifHostHeld = $state(false);
    let imageError = $state(false);
    let lightboxOpen = $state(false);
    // Video previews load the poster first; the <video> is only mounted once
    // the user clicks play (mirrors uploaded m.video behaviour).
    let videoPlaying = $state(false);
    let videoThumbError = $state(false);
    // The row's anchor (a zero-size element at the top of the markup). Its
    // near-viewport moment gates the preview's network requests: a row that
    // is flicked past never asks, and cache hits still show at once.
    let rowAnchor = $state<HTMLElement | null>(null);
    let rowReached = false;
    let whenRowReached: (() => void) | null = null;
    $effect(() => {
        const el = rowAnchor;
        if (!el || rowReached) return;
        return onceNear(el, () => {
            rowReached = true;
            const go = whenRowReached;
            whenRowReached = null;
            go?.();
        });
    });

    type DirectEmbed =
        | {
              type: "youtube";
              embedUrl: string;
              watchUrl: string;
              short: boolean;
              start: number;
          }
        | { type: "video"; videoUrl: string }
        | { type: "image"; imageUrl: string };

    let directEmbed = $state<DirectEmbed | null>(null);
    // Title and channel of the YouTube video, from oEmbed. Null until known
    // (and for good when the lookup fails): the preview works without it.
    let youtubeTitle = $state<YoutubeOembedMeta | null>(null);

    // A YouTube embed shows its thumbnail until played: each player is a
    // whole YouTube page in its own frame (tens of MB before it plays, plus a
    // decoder after), and the timeline never unmounts rows. Once played and
    // then paused and scrolled well away it goes back to the thumbnail
    // (actions/parkYoutubeOffscreen) and resumes from where it was.
    let youtubePlaying = $state(false);
    let youtubeResumeAt = 0;
    function youtubePlayerUrl(embedUrl: string): string {
        const u = new URL(embedUrl);
        u.searchParams.set("autoplay", "1");
        u.searchParams.set("enablejsapi", "1");
        if (/^https?:$/.test(location.protocol))
            u.searchParams.set("origin", location.origin);
        if (youtubeResumeAt > 0)
            u.searchParams.set("start", String(Math.floor(youtubeResumeAt)));
        return u.toString();
    }
    function youtubeThumbnail(embedUrl: string): string {
        const id = new URL(embedUrl).pathname.split("/").pop() ?? "";
        return `https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault.jpg`;
    }

    let tweetEmbed = $state<TweetEmbed | null>(null);

    // Reactively track favourite state — isFavouriteGif reads favouritesState.gifs ($state) so this auto-tracks
    const favourited = $derived(isFavouriteGif(url));

    function toggleFavourite(e: MouseEvent) {
        e.stopPropagation();
        if (isFavouriteGif(url)) {
            removeFavouriteGif(url);
        } else {
            const entry =
                linkPreviewFavourite(url, preview, { gifSite: isGifSite }) ??
                (directEmbed?.type === "image"
                    ? { url, previewUrl: directEmbed.imageUrl }
                    : null);
            if (entry) addFavouriteGif(entry);
        }
    }

    function getYoutubeEmbedUrl(rawUrl: string): string | null {
        const yt = parseYoutubeUrl(rawUrl);
        return yt ? `https://www.youtube.com/embed/${yt.id}` : null;
    }

    function showBundled(
        b: BundledPreview,
        currentUrl: string,
        isCancelled: () => boolean,
    ) {
        const base: UrlPreview = {
            title: b.title,
            description: b.description,
            siteName: b.siteName,
            canonicalUrl: b.canonicalUrl ?? currentUrl,
            imageWidth: b.imageWidth,
            imageHeight: b.imageHeight,
            imageUrl: b.imageMxc
                ? (mxcToHttp(b.imageMxc) ?? undefined)
                : undefined,
        };
        preview = base;
        pending = false;
        const file = b.imageFile;
        const source = file ? mxcToHttp(file.url) : null;
        if (!file || !source || !untrack(() => canLoad(source))) return;
        const show = (held: HeldBlob) => {
            if (isCancelled()) {
                held.release();
                return;
            }
            releaseBundledImage();
            bundledImage = { held, source };
            preview = { ...base, imageUrl: held.url };
        };
        const hit = decryptedBlobs.get(file.url);
        if (hit) {
            show(hit);
            return;
        }
        fetchDecryptedAttachment(file, b.imageType ?? "image/jpeg")
            .then((blob) => show(decryptedBlobs.hold(file.url, blob)))
            .catch((err) =>
                console.warn("Bundled preview image failed to decrypt:", err),
            );
    }

    $effect(() => {
        const currentUrl = url;
        const allowEmbeds = embedsAllowed;
        void bundledKey;
        const currentBundled = untrack(() => bundled);
        preview = null;
        pending = true;
        gifHostHeld = false;
        imageError = false;
        directEmbed = null;
        tweetEmbed = null;
        videoPlaying = false;
        videoParked = false;
        videoThumbError = false;
        youtubePlaying = false;
        youtubeResumeAt = 0;
        youtubeTitle = null;
        untrack(releaseBundledImage);

        // A response that lands after the URL or the policy moved on must not
        // write itself back into state — otherwise flipping the setting to a
        // stricter value could be undone by the request it just cancelled.
        let cancelled = false;
        // Aborts the fetch() requests below, and the homeserver preview request,
        // when the effect re-runs or the row goes away.
        const ac = new AbortController();
        const teardown = () => {
            cancelled = true;
            ac.abort();
            whenRowReached = null;
        };
        // Starts a request once the row has been near the viewport, at once if
        // it already has been.
        const whenRowNear = (start: () => void) => {
            if (rowReached) start();
            else
                whenRowReached = () => {
                    if (!cancelled) start();
                };
        };

        const yt = allowEmbeds ? parseYoutubeUrl(currentUrl) : null;
        if (yt) {
            const watchUrl = youtubeWatchUrl(yt.id);
            // The first play starts at the link's own offset (?t= / ?start=).
            youtubeResumeAt = yt.start;
            directEmbed = {
                type: "youtube",
                embedUrl: `https://www.youtube.com/embed/${yt.id}`,
                watchUrl,
                short: yt.short,
                start: yt.start,
            };
            pending = false;

            // Title via oEmbed, behind the same consent as the embed above.
            // Cached per id, failures included.
            if (youtubeOembeds.has(yt.id)) {
                youtubeTitle = youtubeOembeds.get(yt.id) ?? null;
            } else {
                const id = yt.id;
                whenRowNear(() => {
                    fetch(youtubeOembedUrl(watchUrl), {
                        referrerPolicy: "no-referrer",
                        signal: ac.signal,
                    })
                        .then(async (r) =>
                            r.ok ? parseOembedTitle(await r.json()) : null,
                        )
                        .catch(() => null)
                        .then((meta) => {
                            // An aborted lookup is not a failure to remember.
                            if (cancelled) return;
                            rememberYoutubeOembed(id, meta);
                            youtubeTitle = meta;
                        });
                });
            }
            return teardown;
        }

        // A direct image on X's CDN (pbs.twimg.com), shown inline the way a
        // YouTube link is. Needs the same consent as any third-party request.
        if (allowEmbeds && isDirectPbsImageUrl(currentUrl)) {
            directEmbed = { type: "image", imageUrl: currentUrl };
            pending = false;
            return teardown;
        }

        // The homeserver's own preview endpoint, shared with the Discord
        // favourites import (utils/linkPreviewFetch). Only its MEDIA is gated.
        const loadHomeserverPreview = () => {
            // The sender's bundled preview (MSC4095) is preferred over asking
            // the homeserver, except for GIF sites while their own embeds are
            // allowed, which have one of their own.
            if (currentBundled && !(allowEmbeds && isGifHostLink(currentUrl))) {
                whenRowNear(() =>
                    showBundled(currentBundled, currentUrl, () => cancelled),
                );
                return;
            }
            const previewUrl = homeserverPreviewUrl(currentUrl);
            const cacheKey = `${allowEmbeds ? 1 : 0} ${currentUrl} ${previewUrl}`;
            const known = resolvedPreviews.get(cacheKey);
            if (known) {
                preview = known.preview;
                gifHostHeld = known.gifHostHeld;
                pending = false;
                return;
            }
            whenRowNear(() => {
                fetchLinkPreview(currentUrl, allowEmbeds, ac.signal)
                    .then((result) => {
                        if (cancelled) return;
                        preview = result.preview;
                        gifHostHeld = result.gifHostHeld;
                        // fetchLinkPreview answers null for a failed request too, which
                        // is worth asking again.
                        if (preview || gifHostHeld) {
                            rememberPreview(cacheKey, {
                                preview,
                                tweet: null,
                                gifHostHeld,
                            });
                        }
                    })
                    .catch((err) => {
                        // An aborted request is not a failure: nothing to log or
                        // remember, and the row has moved on (cancelled is set).
                        if (cancelled || (err as Error)?.name === "AbortError")
                            return;
                        console.error("URL preview fetch failed:", err);
                    })
                    .finally(() => {
                        if (!cancelled) pending = false;
                    });
            });
        };

        // Twitter/X: built from FxTwitter's status API (it sends CORS
        // headers; see utils/tweetEmbed). This is a request straight to a
        // third party, so it needs the same consent as the media itself.
        // When FxTwitter fails or gives nothing usable, the homeserver's
        // preview is used instead. A failure is cached under the same key a
        // success is, so it is not asked for again on every mount.
        const twitterApiUrl = allowEmbeds ? fxStatusApiUrl(currentUrl) : null;
        if (twitterApiUrl) {
            const known = resolvedPreviews.get(twitterApiUrl);
            if (known?.tweet) {
                tweetEmbed = known.tweet as TweetEmbed;
                pending = false;
                return teardown;
            }
            if (known) {
                // A remembered failure: straight to the homeserver preview.
                loadHomeserverPreview();
                return teardown;
            }
            whenRowNear(() => {
                fetch(twitterApiUrl, {
                    headers: { Accept: "application/json" },
                    referrerPolicy: "no-referrer",
                    signal: ac.signal,
                })
                    .then((r) => r.json())
                    .then((data: unknown) => parseFxStatusResponse(data))
                    .catch((err) => {
                        if (ac.signal.aborted) return null;
                        console.error("Twitter preview fetch failed:", err);
                        return null;
                    })
                    .then((embed) => {
                        if (cancelled) return;
                        rememberPreview(twitterApiUrl, {
                            preview: null,
                            tweet: embed,
                            gifHostHeld: false,
                        });
                        if (embed) {
                            tweetEmbed = embed;
                            pending = false;
                        } else {
                            loadHomeserverPreview();
                        }
                    });
            });
            return teardown;
        }

        loadHomeserverPreview();

        return teardown;
    });

    // Whether the preview carries page metadata (title/description/site name) as
    // opposed to being a raw image or video with none.
    const hasMeta = $derived(
        !!(preview?.title || preview?.description || preview?.siteName),
    );

    // Reserved display box (px) for preview images, from og:image:width/height
    // when the site supplies them. Rendered as the <img> width/height so the
    // browser holds the space before load and the image can't shove the timeline
    // on scroll. Null when dimensions are absent → markup keeps its CSS bounds.
    // Direct embed matches uploaded-image bounds (512×384); the card thumbnail
    // uses the narrower card column (max-w-full / max-h-72 ≈ 480×288).
    // Without og dims, the size the image loaded at earlier this session.
    const learnedImage = $derived(learnedMediaSize(preview?.imageUrl));
    const embedImageBox = $derived(
        reservedMediaBox(
            preview?.imageWidth ?? learnedImage?.width,
            preview?.imageHeight ?? learnedImage?.height,
            512,
            384,
        ),
    );
    // The homeserver's preview image is the site's full-size og:image, drawn
    // at most 512×384 here, so the server is asked for a thumbnail that size
    // (2× for high-DPI), animated where it can.
    const previewImageSrc = $derived.by(() => {
        const src = preview?.imageUrl ?? null;
        return src && isAuthedMediaUrl(src)
            ? thumbnailUrl(src, 1024, 768, "scale")
            : src;
    });
    // Low-quality placeholder: a 32 px thumbnail of the same media, drawn
    // blurred under the full image while it loads. Only for authed mxc media,
    // where the full image is a thumbnail URL too.
    const lqipSrc = $derived.by(() => {
        const src = preview?.imageUrl ?? null;
        return src && isAuthedMediaUrl(src)
            ? thumbnailUrl(src, 32, 32, "scale")
            : null;
    });
    // Load state is keyed by the src it was for, so a new preview image
    // starts unloaded without an effect to reset it.
    let loadedSrc = $state<string | null>(null);
    let lqipGoneSrc = $state<string | null>(null);
    let lqipFailedSrc = $state<string | null>(null);
    const imageLoaded = $derived(
        previewImageSrc !== null && loadedSrc === previewImageSrc,
    );
    // Drives the rim: indeterminate while the full image is in flight.
    const imageLoading = $derived(
        !!previewImageSrc && !imageError && !imageLoaded,
    );
    const showLqip = $derived(
        !!lqipSrc &&
            lqipFailedSrc !== lqipSrc &&
            lqipGoneSrc !== previewImageSrc,
    );

    // A video preview with no poster used to mount its <video> unplayed to
    // show the first frame, which holds a decoder and buffered frames in
    // video memory for as long as the row exists. Its first frame is grabbed
    // once instead and shown on the play button; the <video> only mounts on
    // play (or if no frame could be had).
    // A played preview video that is paused and scrolled well away goes back
    // to its play button, freeing its decoder (actions/parkOffscreen), and
    // resumes from where it was.
    let videoParked = $state(false);
    let videoResumeAt = 0;

    let videoFrame = $state<string | null>(null);
    let videoFrameDone = $state(false);
    // Size of the grabbed frame, for a video whose preview gave no dimensions
    // (the poster would otherwise be cropped into a guessed 16/9 box).
    let frameSize = $state<{ width: number; height: number } | null>(null);
    const videoAspect = $derived.by(() => {
        const w = preview?.videoWidth ?? frameSize?.width;
        const h = preview?.videoHeight ?? frameSize?.height;
        return w && h ? `${w}/${h}` : "16/9";
    });
    $effect(() => {
        const src = preview?.videoUrl;
        const needsFrame =
            !!src &&
            !isGifSite &&
            !canLoad(preview?.videoThumbnailUrl) &&
            canLoad(src);
        videoFrame = null;
        frameSize = learnedMediaSize(src) ?? null;
        videoFrameDone = !needsFrame;
        if (!needsFrame || !src) return;
        let live = true;
        let release = () => {};
        void videoFrameUrl(src, 1024, 768).then((url) => {
            if (!live) return;
            release = holdMediaUrl(url);
            videoFrame = url;
            videoFrameDone = true;
        });
        return () => {
            live = false;
            release();
        };
    });

    // In a card, an image the site gives no size for is drawn in a fixed
    // box the shape of the usual og:image (1200×630), so every such card is
    // the same size before and after it loads, and matches the placeholder.
    const cardImageBox = $derived(
        reservedMediaBox(preview?.imageWidth, preview?.imageHeight, 480, 288),
    );
    // The frame (sized box, clips the LQIP) and the image inside it. The
    // frame takes the margin so the LQIP covers exactly the image.
    const cardFrameClass = $derived(
        cardImageBox
            ? "block w-fit max-w-full self-start mt-1 rounded overflow-hidden"
            : "block w-full max-w-[480px] mt-1 rounded overflow-hidden",
    );
    const cardImgClass = $derived(
        cardImageBox
            ? "relative block max-w-full h-auto max-h-72 rounded object-contain cursor-pointer"
            : "relative block w-full aspect-[1200/630] bg-black/10 rounded object-contain cursor-pointer",
    );

    // What the preview most likely is, for the placeholder: media on its own
    // for a link to a media file or a GIF site, otherwise a card.
    const likelyMedia = $derived.by(() => {
        if (isGifSite) return true;
        try {
            return /\.(png|jpe?g|gif|webp|avif|mp4|webm|mov)$/i.test(
                new URL(url).pathname,
            );
        } catch {
            return false;
        }
    });

    // GIF-sharing sites (Tenor/Giphy/Klipy) have page metadata but should embed
    // inline. Their previews expose the animation as a *video* URL, which we play
    // back gif-style (muted, looped, no controls) so it behaves like a real GIF.
    const isGifSite = $derived(isGifSiteUrl(url));

    const isInstagram = $derived(isInstagramUrl(url));

    // A direct embed we declined to mount (YouTube/X) — known without fetching
    // anything, so the button can appear immediately.
    const blockedEmbed = $derived(
        !embedsAllowed &&
            (getYoutubeEmbedUrl(url) !== null ||
                fxStatusApiUrl(url) !== null ||
                isDirectPbsImageUrl(url)),
    );
    // Preview media the policy suppressed. `preview` is homeserver-sourced, so
    // reading it here costs nothing.
    const blockedMedia = $derived(
        !!preview &&
            ((!!preview.videoUrl && !canLoad(preview.videoUrl)) ||
                (!!preview.imageUrl && !canLoad(preview.imageUrl))),
    );
    const showReveal = $derived(
        !revealed && (blockedEmbed || blockedMedia || gifHostHeld),
    );
</script>

<span bind:this={rowAnchor} class="absolute" aria-hidden="true"></span>
{#if directEmbed?.type === "youtube"}
    <!-- Shorts are vertical, so they get a narrow 9:16 column. The title sits
         under the player or thumbnail and stays put while it plays. -->
    <div
        class="mt-1 w-full {directEmbed.short
            ? 'max-w-[min(100%,18rem)]'
            : 'max-w-lg'}"
    >
        {#if youtubePlaying}
            <iframe
                src={youtubePlayerUrl(directEmbed.embedUrl)}
                class="w-full {directEmbed.short
                    ? 'max-w-[min(100%,18rem)] aspect-[9/16]'
                    : 'max-w-lg aspect-video'} rounded-lg block"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowfullscreen
                title={youtubeTitle?.title ?? t("linkPreview.youtubeVideo")}
                use:parkYoutubeOffscreen={{
                    pause: settingsState.pauseVideoOnScrollOff,
                    onPark: (at) => {
                        youtubeResumeAt = at;
                        youtubePlaying = false;
                    },
                }}
            ></iframe>
        {:else}
            <button
                type="button"
                aria-label={t("linkPreview.playVideo")}
                title={youtubeTitle?.title ?? t("linkPreview.youtubeVideo")}
                class="group/media relative w-full {directEmbed.short
                    ? 'max-w-[min(100%,18rem)] aspect-[9/16]'
                    : 'max-w-lg aspect-video'} rounded-lg overflow-hidden cursor-pointer bg-black block p-0 border-0"
                onclick={() => (youtubePlaying = true)}
            >
                <img
                    src={youtubeThumbnail(directEmbed.embedUrl)}
                    use:cancelOffscreenImage={youtubeThumbnail(
                        directEmbed.embedUrl,
                    )}
                    alt=""
                    class="w-full h-full object-cover"
                    loading="lazy"
                    referrerpolicy="no-referrer"
                />
                <div
                    class="absolute inset-0 flex items-center justify-center bg-black/30 group-hover/media:bg-black/40 transition-colors"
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
            </button>
        {/if}
        {#if youtubeTitle}
            <div class="mt-1.5 min-w-0">
                <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    class="block text-sm font-semibold text-zam-accent leading-snug line-clamp-2 no-underline hover:underline"
                >
                    {youtubeTitle.title}
                </a>
                {#if youtubeTitle.author}
                    <p class="text-xs text-zam-textMuted mt-0.5 truncate">
                        {youtubeTitle.author}
                    </p>
                {/if}
            </div>
        {/if}
    </div>
{:else if directEmbed?.type === "video"}
    <!-- svelte-ignore a11y_media_has_caption -->
    <video
        src={directEmbed.videoUrl}
        class="max-w-[min(100%,32rem)] max-h-96 rounded-lg mt-1 block"
        use:rememberVolume
        controls
        preload="metadata"
    ></video>
{:else if directEmbed?.type === "image" && !imageError}
    <!-- A direct X/Twitter CDN image: the same card as an image preview. -->
    <div class="relative inline-block group/media mt-1">
        <a
            href={directEmbed.imageUrl}
            target="_blank"
            rel="noopener noreferrer"
            onclick={(e) => {
                e.preventDefault();
                lightboxOpen = true;
            }}
        >
            <img
                src={directEmbed.imageUrl}
                use:cancelOffscreenImage={directEmbed.imageUrl}
                alt=""
                class="max-w-[min(100%,32rem)] max-h-96 rounded-lg object-contain cursor-pointer block"
                loading="lazy"
                referrerpolicy="no-referrer"
                onerror={() => (imageError = true)}
            />
        </a>
        <button
            onclick={toggleFavourite}
            title={favourited
                ? t("common.removeFromFavourites")
                : t("common.addToFavourites")}
            class="absolute top-1.5 end-1.5 p-1 rounded-full bg-black/50 text-white opacity-0 group-hover/media:opacity-100 transition-opacity hover:bg-black/70"
        >
            <svg
                class="w-4 h-4"
                fill={favourited ? "currentColor" : "none"}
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
        </button>
    </div>
    {#if lightboxOpen}
        <LazyLightbox
            src={directEmbed.imageUrl}
            alt=""
            favourite={{ url, previewUrl: directEmbed.imageUrl }}
            onClose={() => (lightboxOpen = false)}
        />
    {/if}
{:else if tweetEmbed}
    <TweetCard tweet={tweetEmbed} />
{:else if matchedEmbed}
    <!-- Plugin custom embed: renders a nicer card for a matching URL. ADDITIVE
         and host-sanitized — see src/lib/plugins/embeds.ts. Keyed so a change
         of matched embed (plugin toggled/reordered) or url forces a re-mount. -->
    {#key `${matchedEmbed.entryId}:${url}`}
        <div
            class="mt-1"
            use:mountEmbed={{ embed: matchedEmbed.value, url }}
        ></div>
    {/key}
{:else if pending && !preview}
    {#if likelyMedia}
        <div
            class="embed-rim skeleton-delay mt-1 w-full max-w-[min(100%,32rem)] aspect-video rounded-lg bg-zam-backgroundSecondary"
            aria-hidden="true"
        ></div>
    {:else}
        <!-- The card below with one line of title, two of description and
             the fixed image box. -->
        <div class="skeleton-delay mt-2" aria-hidden="true">
            <div
                class="embed-rim flex max-w-lg rounded overflow-hidden border border-zam-divider bg-zam-backgroundSecondary"
            >
                <div class="w-1 flex-shrink-0 bg-zam-divider"></div>
                <div class="flex flex-1 min-w-0 flex-col p-3 gap-3">
                    <div class="flex-1 min-w-0 animate-pulse">
                        <p class="text-xs mb-0.5">
                            <span
                                class="inline-block w-24 h-2.5 rounded bg-zam-divider"
                            ></span>
                        </p>
                        <p class="text-sm leading-snug">
                            <span
                                class="inline-block w-3/5 h-3 rounded bg-zam-divider"
                            ></span>
                        </p>
                        <p class="text-xs mt-1 leading-relaxed">
                            <span
                                class="inline-block w-full h-2.5 rounded bg-zam-divider"
                            ></span><br /><span
                                class="inline-block w-4/5 h-2.5 rounded bg-zam-divider"
                            ></span>
                        </p>
                    </div>
                    <div
                        class="w-full max-w-[480px] aspect-[1200/630] rounded mt-1 bg-black/10"
                    ></div>
                </div>
            </div>
        </div>
    {/if}
{:else if preview}
    {#if isGifSite && preview.videoUrl && canLoad(preview.videoUrl)}
        <!-- GIF-sharing sites: bare inline gif-style video -->
        {@render videoMedia()}
    {:else if preview.videoUrl && hasMeta && canLoad(preview.videoUrl)}
        <!-- Rich video card: title/description alongside an embedded player
             (e.g. an fxtwitter/fixvx preview that carries og:video + og:title). -->
        <div class="mt-2">
            <div
                class="flex max-w-lg rounded overflow-hidden border border-zam-divider bg-zam-backgroundSecondary"
            >
                <!-- Left accent bar -->
                <div class="w-1 flex-shrink-0 bg-zam-accent"></div>
                <div class="flex flex-1 min-w-0 flex-col p-3 gap-2">
                    {#if preview.siteName}
                        <p class="text-xs text-zam-textMuted truncate">
                            {preview.siteName}
                        </p>
                    {/if}
                    {#if preview.title}
                        <a
                            href={preview.canonicalUrl || url}
                            target="_blank"
                            rel="noopener noreferrer"
                            class="text-sm font-semibold text-zam-accent leading-snug line-clamp-2 no-underline hover:underline"
                        >
                            {preview.title}
                        </a>
                    {/if}
                    {#if preview.description}
                        <p
                            class="text-xs text-zam-textSecondary leading-relaxed line-clamp-4 whitespace-pre-wrap"
                        >
                            {preview.description}
                        </p>
                    {/if}
                    {@render videoMedia()}
                </div>
            </div>
        </div>
    {:else if preview.videoUrl && canLoad(preview.videoUrl)}
        <!-- Direct video embed (no page metadata) -->
        {@render videoMedia()}
    {:else if preview.imageUrl && !imageError && canLoad(preview.imageUrl) && (!hasMeta || isGifSite)}
        <!-- Direct image embed — same style as uploaded images -->
        <div
            class="relative inline-block group/media mt-1 rounded-lg"
            class:embed-rim={imageLoading}
        >
            <a
                href={preview.imageUrl}
                target="_blank"
                rel="noopener noreferrer"
                onclick={(e) => {
                    e.preventDefault();
                    lightboxOpen = true;
                }}
            >
                {#if embedImageBox}
                    {@render previewImage(
                        "block w-fit max-w-full rounded-lg",
                        "max-w-full h-auto rounded-lg object-contain cursor-pointer",
                        "",
                        embedImageBox.width,
                        embedImageBox.height,
                    )}
                {:else}
                    {@render previewImage(
                        "block w-fit max-w-[min(100%,32rem)] max-h-96 rounded-lg",
                        "max-w-[min(100%,32rem)] max-h-96 rounded-lg object-contain cursor-pointer",
                        "",
                    )}
                {/if}
            </a>
            <button
                onclick={toggleFavourite}
                title={favourited
                    ? t("common.removeFromFavourites")
                    : t("common.addToFavourites")}
                class="absolute top-1.5 end-1.5 p-1 rounded-full bg-black/50 text-white opacity-0 group-hover/media:opacity-100 transition-opacity hover:bg-black/70"
            >
                {#if favourited}
                    <svg
                        class="w-4 h-4 text-zam-warning"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path
                            d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
                        />
                    </svg>
                {:else}
                    <svg
                        class="w-4 h-4"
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
        </div>
        {#if lightboxOpen}
            <LazyLightbox
                src={preview.imageUrl}
                alt=""
                favourite={{ url, previewUrl: preview.imageUrl }}
                onClose={() => (lightboxOpen = false)}
            />
        {/if}
    {:else if hasMeta}
        <!-- Regular link preview card -->
        <div class="mt-2">
            <a
                href={preview.canonicalUrl || url}
                target="_blank"
                rel="noopener noreferrer"
                class="flex max-w-lg rounded overflow-hidden border border-zam-divider bg-zam-backgroundSecondary hover:bg-zam-messageHover transition-colors no-underline"
                class:embed-rim={imageLoading}
            >
                <!-- Left accent bar -->
                <div class="w-1 flex-shrink-0 bg-zam-accent"></div>

                <div class="flex flex-1 min-w-0 flex-col p-3 gap-3">
                    <!-- Text content -->
                    <div class="flex-1 min-w-0">
                        {#if preview.siteName}
                            <p
                                class="text-xs text-zam-textMuted mb-0.5 truncate"
                            >
                                {preview.siteName}
                            </p>
                        {/if}
                        {#if preview.title}
                            <p
                                class="text-sm font-semibold text-zam-accent leading-snug line-clamp-2"
                            >
                                {preview.title}
                            </p>
                        {/if}
                        {#if preview.description}
                            <p
                                class="text-xs text-zam-textSecondary mt-1 leading-relaxed line-clamp-3"
                            >
                                {preview.description}
                            </p>
                        {/if}
                    </div>

                    <!-- Preview image -->
                    {#if preview.imageUrl && !imageError && canLoad(preview.imageUrl)}
                        {#if isInstagram}
                            <!-- w-fit + self-start so the wrapper shrink-wraps
                                 the reserved-width thumbnail instead of stretching
                                 to the flex column's full width; otherwise the
                                 absolute play overlay would centre over empty card
                                 space beside a narrow (portrait reel) poster. -->
                            <div
                                class="relative {cardImageBox
                                    ? 'w-fit self-start'
                                    : 'w-full max-w-[480px]'}"
                            >
                                {@render previewImage(
                                    cardFrameClass,
                                    cardImgClass,
                                    preview.title ?? "",
                                    cardImageBox?.width,
                                    cardImageBox?.height,
                                )}
                                <div
                                    class="absolute inset-0 flex items-center justify-center pointer-events-none"
                                >
                                    <div
                                        class="w-10 h-10 rounded-full bg-black/60 flex items-center justify-center"
                                    >
                                        <svg
                                            class="w-5 h-5 text-white ms-0.5"
                                            fill="currentColor"
                                            viewBox="0 0 24 24"
                                            ><path d="M8 5v14l11-7z" /></svg
                                        >
                                    </div>
                                </div>
                            </div>
                        {:else}
                            <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
                            <!-- svelte-ignore a11y_click_events_have_key_events -->
                            {@render previewImage(
                                cardFrameClass,
                                cardImgClass,
                                preview.title ?? "",
                                cardImageBox?.width,
                                cardImageBox?.height,
                                (e) => {
                                    e.preventDefault();
                                    lightboxOpen = true;
                                },
                            )}
                        {/if}
                    {/if}
                </div>
            </a>
            {#if lightboxOpen && preview.imageUrl && canLoad(preview.imageUrl)}
                <LazyLightbox
                    src={preview.imageUrl}
                    alt=""
                    onClose={() => (lightboxOpen = false)}
                />
            {/if}
        </div>
    {/if}
{/if}

{#if showReveal}
    <button
        type="button"
        onclick={() => (revealedFor = url)}
        class="mt-1 inline-flex items-center gap-1.5 rounded border border-zam-divider bg-zam-backgroundSecondary px-2 py-1 text-xs text-zam-textSecondary transition-colors hover:text-zam-textPrimary hover:border-zam-accent/50"
        title={t("linkPreview.loadingItContactsTheSiteHosting")}
    >
        <svg
            class="w-3.5 h-3.5"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            viewBox="0 0 24 24"
            aria-hidden="true"
        >
            <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M2.036 12.322a1 1 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178a1 1 0 010 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z"
            />
            <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
            />
        </svg>
        {t("linkPreview.loadPreviewMedia")}
    </button>
{/if}

{#snippet videoMedia()}
    {#if preview?.videoUrl && canLoad(preview.videoUrl)}
        {@const posterUrl = canLoad(preview.videoThumbnailUrl)
            ? preview.videoThumbnailUrl
            : (videoFrame ?? undefined)}
        <div class="relative inline-block group/media mt-1">
            {#if isGifSite}
                <!-- GIF-sharing sites: play the video like a GIF — muted, looped,
                     autoplaying, and with no controls so it can't be paused/seeked.
                     `pointer-events-none` + no controls already make it unpausable
                     by the user, so we do NOT re-play on pause: the only thing that
                     pauses this element is the browser shedding load, and answering
                     that with play() is an unterminating main-thread ping-pong.
                     Its src is owned by unloadOffscreen, which drops it once the
                     row is well out of view: the timeline keeps every row
                     mounted, so a looping embed otherwise holds its media and
                     decoder for the life of the room. -->
                <!-- svelte-ignore a11y_media_has_caption -->
                <video
                    use:unloadOffscreen={preview.videoUrl}
                    poster={posterUrl}
                    class="max-w-[min(100%,32rem)] max-h-96 rounded-lg block pointer-events-none"
                    autoplay
                    muted
                    loop
                    playsinline
                    disablepictureinpicture
                    preload="metadata"
                ></video>
            {:else if videoPlaying || (!posterUrl && videoFrameDone && !videoParked) || videoThumbError}
                <!-- No usable thumbnail (or the user clicked play): show the video
                     itself rather than a placeholder card. -->
                <!-- svelte-ignore a11y_media_has_caption -->
                <video
                    src={preview.videoUrl}
                    poster={posterUrl}
                    class="max-w-lg w-full max-h-96 rounded-lg block"
                    style={`aspect-ratio: ${videoAspect}; max-height: 24rem;`}
                    use:rememberVolume
                    controls
                    autoplay={videoPlaying}
                    preload={videoPlaying ? "auto" : "metadata"}
                    use:pauseOffscreen={{
                        enabled: settingsState.pauseVideoOnScrollOff,
                    }}
                    use:parkOffscreen={(at) => {
                        if (!videoPlaying) return;
                        videoResumeAt = at;
                        videoParked = true;
                        videoPlaying = false;
                    }}
                    onloadedmetadata={(e) => {
                        if (videoResumeAt > 0) {
                            e.currentTarget.currentTime = videoResumeAt;
                            videoResumeAt = 0;
                        }
                    }}
                ></video>
            {:else}
                <button
                    type="button"
                    aria-label={t("linkPreview.playVideo")}
                    class="relative max-w-lg w-full max-h-96 rounded-lg overflow-hidden cursor-pointer bg-black block p-0 border-0"
                    style={`aspect-ratio: ${videoAspect}; max-height: 24rem;`}
                    onclick={() => (videoPlaying = true)}
                >
                    <img
                        src={posterUrl ?? null}
                        use:cancelOffscreenImage={posterUrl ?? null}
                        alt=""
                        class="w-full h-full object-cover"
                        loading="lazy"
                        referrerpolicy="no-referrer"
                        onload={(e) => {
                            const img = e.currentTarget as HTMLImageElement;
                            if (!img.naturalWidth || !img.naturalHeight) return;
                            if (preview?.videoThumbnailUrl === posterUrl)
                                return;
                            frameSize = {
                                width: img.naturalWidth,
                                height: img.naturalHeight,
                            };
                            learnMediaSize(
                                preview?.videoUrl,
                                img.naturalWidth,
                                img.naturalHeight,
                            );
                        }}
                        onerror={() => (videoThumbError = true)}
                    />
                    <div
                        class="absolute inset-0 flex items-center justify-center bg-black/30 group-hover/media:bg-black/40 transition-colors"
                    >
                        <div
                            class="w-14 h-14 rounded-full bg-black/60 flex items-center justify-center"
                        >
                            <svg
                                class="w-7 h-7 text-white ms-1"
                                fill="currentColor"
                                viewBox="0 0 24 24"
                                ><path d="M8 5v14l11-7z" /></svg
                            >
                        </div>
                    </div>
                </button>
            {/if}
            <button
                onclick={toggleFavourite}
                title={favourited
                    ? t("common.removeFromFavourites")
                    : t("common.addToFavourites")}
                class="absolute top-1.5 end-1.5 p-1 rounded-full bg-black/50 text-white opacity-0 group-hover/media:opacity-100 transition-opacity hover:bg-black/70"
            >
                {#if favourited}
                    <svg
                        class="w-4 h-4 text-zam-warning"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path
                            d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
                        />
                    </svg>
                {:else}
                    <svg
                        class="w-4 h-4"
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
        </div>
    {/if}
{/snippet}

{#snippet previewImage(
    frameClass: string,
    imgClass: string,
    alt: string,
    width?: number,
    height?: number,
    onclick?: (e: MouseEvent) => void,
)}
    <!-- A preview image in a frame sized to the image. Under it, when the
         media is authed mxc, a blurred 32 px thumbnail; the full image fades
         in over it, and the thumbnail is dropped once the fade has run. -->
    <span class="relative overflow-hidden {frameClass}">
        {#if showLqip && lqipSrc}
            <img
                src={lqipSrc}
                alt=""
                aria-hidden="true"
                class="embed-lqip absolute inset-0 w-full h-full object-cover pointer-events-none"
                loading="lazy"
                referrerpolicy="no-referrer"
                onerror={() => (lqipFailedSrc = lqipSrc)}
            />
        {/if}
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
        <img
            src={previewImageSrc}
            use:cancelOffscreenImage={previewImageSrc}
            {alt}
            {width}
            {height}
            class="embed-full {imgClass}"
            class:embed-pending={!imageLoaded}
            loading="lazy"
            referrerpolicy="no-referrer"
            {onclick}
            onerror={() => (imageError = true)}
            onload={(e) => {
                const src = previewImageSrc;
                loadedSrc = src;
                learnImageSize(preview?.imageUrl)(e);
                setTimeout(() => (lqipGoneSrc = src), 160);
            }}
        />
    </span>
{/snippet}

<style>
    /* Space is reserved at once, but the placeholder stays invisible for the
       first 500ms so a preview that resolves quickly never flashes it. */
    .skeleton-delay {
        animation: skeleton-delay-in 150ms ease-out 500ms backwards;
    }
    @keyframes skeleton-delay-in {
        from {
            opacity: 0;
        }
    }

    /* Blurred 32 px placeholder under a preview image. The scale hides the
       blurred edges; the frame clips them. */
    .embed-lqip {
        filter: blur(12px);
        transform: scale(1.1);
    }
    /* The full image fades in over the placeholder. The app-wide
       reduced-motion rule in app.css collapses this duration. */
    .embed-full {
        transition: opacity 150ms ease-out;
    }
    .embed-full.embed-pending {
        opacity: 0;
    }

    /* Indeterminate rim while an image loads: a 2 px conic highlight that
       travels round the box's border, masked to the ring so the layout is
       untouched. The pseudo-element is absolute, so no size changes. Angle
       animates through a registered property; without it the ring is static. */
    @property --embed-rim-angle {
        syntax: "<angle>";
        inherits: false;
        initial-value: 0deg;
    }
    .embed-rim {
        position: relative;
    }
    .embed-rim::before {
        content: "";
        position: absolute;
        inset: 0;
        z-index: 1;
        padding: 2px;
        border-radius: inherit;
        pointer-events: none;
        background: conic-gradient(
            from var(--embed-rim-angle),
            transparent 0deg,
            rgb(var(--zam-accent-rgb)) 80deg,
            transparent 150deg
        );
        -webkit-mask:
            linear-gradient(#000 0 0) content-box,
            linear-gradient(#000 0 0);
        -webkit-mask-composite: xor;
        mask:
            linear-gradient(#000 0 0) content-box exclude,
            linear-gradient(#000 0 0);
        mask-composite: exclude;
        animation: embed-rim-spin 1.4s linear infinite;
    }
    @keyframes embed-rim-spin {
        to {
            --embed-rim-angle: 360deg;
        }
    }
    /* Reduced motion (OS or in-app toggle): no sweep, a faint static ring. */
    @media (prefers-reduced-motion: reduce) {
        .embed-rim::before {
            animation: none;
            background: rgb(var(--zam-accent-rgb) / 0.35);
        }
    }
    :global(:root[data-reduce-motion="true"]) .embed-rim::before {
        animation: none;
        background: rgb(var(--zam-accent-rgb) / 0.35);
    }
</style>

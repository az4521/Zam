<script lang="ts" module>
    import { createYoutubeMetaResolver } from "$lib/utils/youtubeMeta";
    import { canFetchLinkPages, fetchLinkPage } from "$lib/linkPageFetch";
    import { getUrlPreview } from "$lib/matrix/client";
    import { touchReveal } from "$lib/actions/touchReveal";
    import { homeserverPreviewUrl } from "$lib/utils/linkPreviewFetch";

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

    // YouTube titles and channel names per video id (oEmbed with page/bundled/
    // homeserver fallbacks; transient failures are not cached).
    const youtubeMetaResolver = createYoutubeMetaResolver({
        fetchOembed: (oembedUrl, signal) =>
            fetch(oembedUrl, { referrerPolicy: "no-referrer", signal }),
        fetchPage: async (watchUrl) => {
            if (!canFetchLinkPages()) return null;
            const r = await fetchLinkPage(watchUrl, "page");
            return r?.kind === "html" ? r.html : null;
        },
        fetchHomeserver: (watchUrl, signal) =>
            getUrlPreview(homeserverPreviewUrl(watchUrl), signal),
    });
</script>

<script lang="ts">
    import { untrack } from "svelte";
    import { t } from "$lib/i18n";
    import { saveBlob } from "$lib/utils/saveFile";
    import { saveRemoteMedia } from "$lib/utils/saveRemoteMedia";
    import { fetchRawAttachment } from "$lib/matrix/media";
    import { isSameOrigin } from "$lib/utils/mxcUri";
    import { isTextOrJsonMime } from "$lib/utils/attachmentMime";
    import { showErrorToast } from "$lib/stores/toasts.svelte";
    import { authedVideoSrc } from "$lib/actions/authedVideoSrc";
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
        authedMediaBlobUrl,
        fallbackDecodedUrl,
        isAuthedMediaUrl,
        isImageHealing,
        thumbnailUrl,
        videoFrameUrl,
        holdMediaUrl,
    } from "$lib/stores/mediaAuth.svelte";
    import { pauseOffscreen } from "$lib/actions/pauseOffscreen";
    import { rememberVolume } from "$lib/actions/rememberVolume";
    import { unloadOffscreen } from "$lib/actions/unloadOffscreen";
    import { parkOffscreen } from "$lib/actions/parkOffscreen";
    import { releaseDecoder } from "$lib/actions/releaseDecoder";
    import YouTubeEmbedCard from "./YouTubeEmbedCard.svelte";
    import {
        cancelOffscreenImage,
        onceNear,
    } from "$lib/actions/cancelOffscreenImage";
    import {
        allowsMediaAutoLoad,
        allowsThirdPartyEmbed,
    } from "$lib/utils/linkPreviewPolicy";
    import { isMeteredConnection } from "$lib/utils/networkMetered";
    import { isGifHostMediaUrl } from "$lib/utils/gifEmbed";
    import { isDirectPbsImageUrl } from "$lib/utils/pbsTwimgUrl";
    import {
        fetchLinkPreview,
        isGifSiteUrl,
    } from "$lib/utils/linkPreviewFetch";
    import { reservedMediaBox } from "$lib/utils/mediaDimensions";
    import { videoBoxAspect } from "$lib/utils/videoBox";
    import {
        learnImageSize,
        learnedMediaPreview,
        learnedMediaSize,
        learnMediaSize,
    } from "$lib/utils/learnedMediaSize";
    import { rememberImagePreview } from "$lib/utils/mediaPreview";
    import { mediaPreviewUrl } from "$lib/utils/mediaPreviewFormat";
    import { placeholderStyle } from "$lib/utils/imagePlaceholder";
    import { fadesIn, previewViewerProps } from "$lib/utils/linkPreviewImage";
    import {
        fxStatusApiUrl,
        parseFxStatusResponse,
        type TweetEmbed,
    } from "$lib/utils/tweetEmbed";
    import {
        bskyPostApiUrl,
        parseBskyThreadResponse,
    } from "$lib/utils/bskyEmbed";
    import TweetCard from "./TweetCard.svelte";
    import HiddenMediaPlaceholder from "./HiddenMediaPlaceholder.svelte";
    import {
        isMediaRevealed,
        revealMedia,
        shouldShowMediaInRoom,
    } from "$lib/stores/mediaPreview.svelte";
    import { isInstagramUrl } from "$lib/utils/instagramUrl";
    import {
        parseSocialEmbed,
        socialEmbedPlaysOn,
    } from "$lib/utils/socialEmbed";
    import SocialEmbedCard from "./SocialEmbedCard.svelte";
    import { linkPreviewFavourite } from "$lib/utils/linkPreviewFavourite";
    import { pluginRegistry } from "$lib/stores/plugins.svelte";
    import type { BundledPreview } from "$lib/utils/bundledPreview";
    import { isGifHostLink } from "$lib/utils/gifEmbed";
    import {
        fetchAttachmentBlob,
        fetchDecryptedAttachment,
        mxcToHttp,
    } from "$lib/matrix/media";
    import LoadingRim from "$lib/components/ui/LoadingRim.svelte";
    import { rimFraction } from "$lib/utils/mediaRim";
    import type { DownloadProgress } from "$lib/utils/downloadProgress";
    import {
        decryptedBlobs,
        type HeldBlob,
    } from "$lib/utils/decryptedBlobCache";
    import { resolveEmbed, mountEmbed } from "$lib/plugins/embeds";
    import {
        parseYoutubeUrl,
        youtubeWatchUrl,
        youtubeMetaFromTitle,
        type YoutubeOembedMeta,
    } from "$lib/utils/youtube";

    interface Props {
        url: string;
        /** The preview the sender bundled for this link (MSC4095), if any. */
        bundled?: BundledPreview | null;
        /** The message this link is in, for the media preview setting
         *  (MSC4278). Without an eventId the media is not held. */
        roomId?: string | null;
        eventId?: string | null;
        /** The sender is the user: their own media always shows. */
        own?: boolean;
    }

    let {
        url,
        bundled = null,
        roomId = null,
        eventId = null,
        own = false,
    }: Props = $props();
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
    // The media preview key (MSC4278): one message can hold several links.
    const mediaKey = $derived(`${eventId ?? ""}|${url}`);
    // The room holds this link's media back until it is revealed. Derived,
    // so a reveal (or a setting change) re-derives the policy below.
    const roomHeld = $derived(
        !!eventId &&
            !own &&
            !shouldShowMediaInRoom(roomId) &&
            !isMediaRevealed(mediaKey),
    );
    const revealed = $derived(
        revealedFor === url || (!!eventId && isMediaRevealed(mediaKey)),
    );
    const policy = $derived(
        revealed
            ? ("all" as const)
            : roomHeld
              ? ("none" as const)
              : settingsState.linkPreviewMedia,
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

    // The tweet API URL for a status link on X, a known mirror or a host a
    // plugin added. Derived to a string so that unrelated registry changes
    // don't reload the preview.
    const tweetApiUrl = $derived.by(() => {
        void pluginRegistry.tick;
        return fxStatusApiUrl(
            url,
            pluginRegistry.tweetHosts.flatMap((e) => e.value),
        );
    });
    // The same for a Bluesky post. A plugin's own embed for the link stays.
    const bskyApiUrl = $derived(matchedEmbed ? null : bskyPostApiUrl(url));
    const postApiUrl = $derived(tweetApiUrl ?? bskyApiUrl);

    // A bundled encrypted image, decrypted into an object URL. It is loaded
    // under the same rule as its ciphertext on the homeserver.
    let bundledImage = $state<{ held: HeldBlob; source: string } | null>(null);
    function releaseBundledImage() {
        bundledImage?.held.release();
        bundledImage = null;
    }
    $effect(() => releaseBundledImage);
    // The ciphertext's URL while it downloads and decrypts: the preview holds
    // the picture's box from the start, so it doesn't grow when it is in.
    let bundledPending = $state<string | null>(null);
    const holdsBundledBox = $derived(
        bundledPending !== null && canLoad(bundledPending),
    );

    function canLoad(mediaUrl: string | null | undefined): boolean {
        if (bundledImage && mediaUrl === bundledImage.held.url)
            return canLoad(bundledImage.source);
        return (
            allowsMediaAutoLoad(policy, mediaUrl, hsBaseUrl) ||
            (embedsAllowed && isGifHostMediaUrl(mediaUrl))
        );
    }

    let preview = $state<UrlPreview | null>(null);
    // The held placeholder replaces the "load media" button for this link.
    const roomPlaceholder = $derived(
        roomHeld && !!preview && (!!preview.imageUrl || !!preview.videoUrl),
    );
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
    // Reactive twin of rowReached, for the image fetch effect below.
    let rowNear = $state(false);
    $effect(() => {
        const el = rowAnchor;
        if (!el || rowReached) return;
        return onceNear(el, () => {
            rowReached = true;
            rowNear = true;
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
    let youtubeResumeAt = $state(0);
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

    // An embedded video on our homeserver is authenticated: a bare src only
    // works through the service worker, so without one it streams through
    // MediaSource with the token (same fallback as MessageVideo).
    let videoUseStream = $state(false);
    const videoOnHomeserver = $derived(
        !!preview?.videoUrl &&
            !!hsBaseUrl &&
            isSameOrigin(preview.videoUrl, hsBaseUrl),
    );
    const videoAuthedParams = $derived({
        url:
            videoUseStream && videoOnHomeserver
                ? (preview?.videoUrl ?? null)
                : null,
    });

    /** Save an embedded link-preview video. The native menu would request it
     *  without auth and save the error JSON, so the bytes are fetched here. */
    async function downloadLinkVideo(e: MouseEvent) {
        e.preventDefault();
        e.stopPropagation();
        const src = preview?.videoUrl;
        if (!src) return;
        const quiet = e.shiftKey;
        try {
            let blob: Blob;
            let mime: string;
            if (videoOnHomeserver) {
                ({ blob, mimetype: mime } = await fetchRawAttachment(src));
            } else {
                const res = await fetch(src, {
                    referrerPolicy: "no-referrer",
                });
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                blob = await res.blob();
                mime = res.headers.get("content-type") ?? blob.type;
            }
            // An error body (JSON or text) is not a video: never save it.
            if (isTextOrJsonMime(mime)) {
                throw new Error(`Refusing to save a ${mime} body as a video`);
            }
            let name = "video";
            try {
                const last = new URL(src).pathname
                    .split("/")
                    .filter(Boolean)
                    .pop();
                if (last && /\.[a-z0-9]+$/i.test(last)) name = last;
            } catch {
                /* keep the fallback */
            }
            await saveBlob(blob, name, { quiet, mime: mime || undefined });
        } catch (err) {
            console.error("Failed to download link video", err);
            showErrorToast(t("roomMediaPanel.failedToDownloadAttachment"));
        }
    }

    /** Save a GIF site's media (its mp4 or image) as it is served. These
     *  hosts send CORS headers; if one does not, open the file instead. */
    async function downloadGifSiteMedia(e: MouseEvent, src: string) {
        e.preventDefault();
        e.stopPropagation();
        let name = "gif";
        try {
            const last = new URL(src).pathname.split("/").filter(Boolean).pop();
            if (last && /\.[a-z0-9]+$/i.test(last)) name = last;
        } catch {
            /* keep the fallback */
        }
        try {
            if (await saveRemoteMedia(src, name, { quiet: e.shiftKey })) return;
        } catch (err) {
            console.error("Failed to download GIF", err);
        }
        window.open(src, "_blank", "noopener,noreferrer");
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
            bundledPending = null;
            preview = { ...base, imageUrl: held.url };
        };
        const hit = decryptedBlobs.get(file.url);
        if (hit) {
            show(hit);
            return;
        }
        bundledPending = source;
        fetchDecryptedAttachment(file, b.imageType ?? "image/jpeg")
            .then((blob) => show(decryptedBlobs.hold(file.url, blob)))
            .catch((err) => {
                console.warn("Bundled preview image failed to decrypt:", err);
                if (!isCancelled()) bundledPending = null;
            });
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
        healedImage = null;
        healTriedSrc = "";
        directEmbed = null;
        tweetEmbed = null;
        videoPlaying = false;
        videoThumbError = false;
        youtubePlaying = false;
        youtubeResumeAt = 0;
        youtubeTitle = null;
        bundledPending = null;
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

            // Title via oEmbed (with device page, bundled and homeserver
            // fallbacks), behind the same consent as the embed above.
            const bundledMeta = youtubeMetaFromTitle(currentBundled?.title);
            const hit = youtubeMetaResolver.peek(yt.id);
            if (hit.hit) {
                youtubeTitle = hit.meta ?? bundledMeta;
                return teardown;
            }
            if (bundledMeta) {
                youtubeTitle = bundledMeta;
            }
            const id = yt.id;
            const bundledTitle = currentBundled?.title;
            let removeOnlineListener: (() => void) | null = null;
            const runLookup = () => {
                youtubeMetaResolver
                    .resolve(id, { bundledTitle, signal: ac.signal })
                    .then((result) => {
                        if (cancelled) return;
                        if (result.meta) {
                            youtubeTitle = result.meta;
                        }
                        if (
                            result.transientFailure &&
                            (!result.meta || !result.meta.author) &&
                            typeof window !== "undefined"
                        ) {
                            const onOnline = () => {
                                removeOnlineListener = null;
                                if (!cancelled) runLookup();
                            };
                            removeOnlineListener?.();
                            window.addEventListener("online", onOnline, {
                                once: true,
                            });
                            removeOnlineListener = () =>
                                window.removeEventListener("online", onOnline);
                        }
                    });
            };
            whenRowNear(runLookup);
            return () => {
                removeOnlineListener?.();
                teardown();
            };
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

        // Twitter/X and Bluesky: built from FxTwitter's status API and from
        // Bluesky's own (both send CORS headers; see utils/tweetEmbed and
        // utils/bskyEmbed). This is a request straight to a third party, so
        // it needs the same consent as the media itself. When it fails or
        // gives nothing usable, the homeserver's preview is used instead. A
        // failure is cached under the same key a success is, so it is not
        // asked for again on every mount.
        const apiUrl = allowEmbeds ? postApiUrl : null;
        if (apiUrl) {
            const parse =
                apiUrl === tweetApiUrl
                    ? parseFxStatusResponse
                    : parseBskyThreadResponse;
            const known = resolvedPreviews.get(apiUrl);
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
                fetch(apiUrl, {
                    headers: { Accept: "application/json" },
                    referrerPolicy: "no-referrer",
                    signal: ac.signal,
                })
                    .then((r) => (r.ok ? r.json() : null))
                    .then((data: unknown) => parse(data))
                    .catch((err) => {
                        if (ac.signal.aborted) return null;
                        console.error("Post preview fetch failed:", err);
                        return null;
                    })
                    .then((embed) => {
                        if (cancelled) return;
                        rememberPreview(apiUrl, {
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
    // Without og dims, the size the image loaded at earlier.
    //
    // What a loaded picture is remembered under: the media it is on our
    // homeserver, which outlives a decrypted picture's blob URL. Null for
    // other sites' pictures, whose pixels can't be read.
    const imageKey = $derived(
        bundledImage?.source ??
            bundledPending ??
            (preview?.imageUrl && isAuthedMediaUrl(preview.imageUrl)
                ? preview.imageUrl
                : null),
    );
    const keptPreview = $derived(
        imageKey ? mediaPreviewUrl(learnedMediaPreview(imageKey)) : null,
    );
    // Fills the frame the way the 32 px thumbnail does: in a card without og
    // dims the frame's shape is not the picture's.
    const keptStyle = $derived(
        keptPreview
            ? `${placeholderStyle([keptPreview])} background-size: cover; background-position: center;`
            : "",
    );
    const learnedImage = $derived(
        learnedMediaSize(imageKey ?? preview?.imageUrl),
    );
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
    // Authed mxc previews are fetched by the app, not by <img>, so their bytes
    // can be counted for the rim. The fetch sends the same Bearer token as the
    // other media fetches (fetchAttachmentBlob), and starts only once the row
    // has been near the viewport, as the lazy <img> did. Other hosts' images
    // cannot be counted from the page, so they load as before with no rim.
    const imageFetched = $derived(
        !!preview?.imageUrl && isAuthedMediaUrl(preview.imageUrl),
    );
    let imageBlob = $state<{ src: string; url: string } | null>(null);
    let imageBlobFailedSrc = $state<string | null>(null);
    let imageFetchProgress = $state<DownloadProgress | null>(null);
    // Object URL held for the displayed image: the fetched blob once it is in,
    // the plain src when the fetch is not used, null while it is pending.
    const displayedImageSrc = $derived.by(() => {
        if (!previewImageSrc) return null;
        if (!imageFetched || imageBlobFailedSrc === previewImageSrc)
            return preview?.imageUrl ?? previewImageSrc;
        return imageBlob?.src === previewImageSrc ? imageBlob.url : null;
    });
    let healedImage = $state<{ src: string; url: string } | null>(null);
    let healTriedSrc = "";
    $effect(() => {
        const u = healedImage?.url;
        return () => {
            if (u) URL.revokeObjectURL(u);
        };
    });
    const imgSrc = $derived(
        healedImage && healedImage.src === displayedImageSrc
            ? healedImage.url
            : displayedImageSrc,
    );
    async function onPreviewImgError() {
        const current = displayedImageSrc;
        if (!current || healTriedSrc === current) {
            imageError = true;
            return;
        }
        healTriedSrc = current;
        const local =
            current.startsWith("blob:") || current.startsWith("data:");
        const url = local
            ? await fallbackDecodedUrl(current)
            : isAuthedMediaUrl(current)
              ? await authedMediaBlobUrl(current)
              : null;
        if (displayedImageSrc !== current) {
            // Another src took over meanwhile; its own load decides.
            if (url) URL.revokeObjectURL(url);
        } else if (url) {
            healedImage = { src: current, url };
        } else {
            imageError = true;
        }
    }
    const imageFetching = $derived(
        imageFetched &&
            !!previewImageSrc &&
            rowNear &&
            !roomHeld &&
            !imageError &&
            imageBlob?.src !== previewImageSrc &&
            imageBlobFailedSrc !== previewImageSrc,
    );
    // Determinate from the byte counter; null (travelling arc) without a
    // Content-Length. Nothing before the row is near, so no spinner while the
    // preview JSON is still pending either.
    const imageRimFraction = $derived(rimFraction(imageFetchProgress));
    $effect(() => {
        const src = previewImageSrc;
        if (!src || !imageFetched || !rowNear || roomHeld) return;
        if (untrack(() => imageBlobFailedSrc === src)) return;
        const fullSrc = untrack(() => preview?.imageUrl ?? null);
        const ac = new AbortController();
        let live = true;
        let made: string | null = null;
        imageFetchProgress = null;
        const fetchOpts = {
            signal: ac.signal,
            onProgress: (p: DownloadProgress) => {
                if (live) imageFetchProgress = p;
            },
        };
        fetchAttachmentBlob(src, fetchOpts)
            .catch((err) => {
                if (!live || ac.signal.aborted) throw err;
                if (fullSrc && fullSrc !== src) {
                    return fetchAttachmentBlob(fullSrc, fetchOpts);
                }
                throw err;
            })
            .then((url) => {
                if (!live) {
                    URL.revokeObjectURL(url);
                    return;
                }
                made = url;
                imageBlob = { src, url };
            })
            .catch(() => {
                if (live) imageBlobFailedSrc = src;
            });
        return () => {
            live = false;
            ac.abort();
            if (made) {
                // Forget it too, or the same preview coming back would show
                // the revoked URL until its new fetch is in.
                URL.revokeObjectURL(made);
                imageBlob = null;
            }
            made = null;
        };
    });
    const showLqip = $derived(
        !!lqipSrc &&
            lqipFailedSrc !== lqipSrc &&
            lqipGoneSrc !== previewImageSrc,
    );

    // The <video> only mounts on play: one mounted unplayed downloads many
    // megabytes from a server that ignores Range, and holds a decoder and its
    // buffered frames for as long as the row exists. A preview with no poster
    // shows the video's first frame on the play button when the start of the
    // file gives one, else a plain play card.
    // A played preview video that is paused and scrolled well away goes back
    // to its play button, freeing its decoder (actions/parkOffscreen), and
    // resumes from where it was.
    let videoResumeAt = 0;

    let videoFrame = $state<string | null>(null);
    // Size of the grabbed frame, for a video whose preview gave no dimensions
    // (the poster would otherwise be cropped into a guessed 16/9 box).
    let frameSize = $state<{ width: number; height: number } | null>(null);
    const videoAspect = $derived.by(() => {
        const w = preview?.videoWidth ?? frameSize?.width;
        const h = preview?.videoHeight ?? frameSize?.height;
        return videoBoxAspect(
            w && h ? { width: w, height: h } : null,
            undefined,
            undefined,
        );
    });
    $effect(() => {
        const src = preview?.videoUrl;
        const needsFrame =
            !!src &&
            !isGifSite &&
            !canLoad(preview?.videoThumbnailUrl) &&
            canLoad(src) &&
            !isMeteredConnection();
        videoFrame = null;
        frameSize = learnedMediaSize(src) ?? null;
        if (!needsFrame || !src) return;
        let live = true;
        let release = () => {};
        void videoFrameUrl(src, 1024, 768).then((url) => {
            if (!live) return;
            release = holdMediaUrl(url);
            videoFrame = url;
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
            ? "block max-w-full h-auto max-h-72 rounded object-contain"
            : "block w-full aspect-[1200/630] bg-black/10 rounded object-contain",
    );

    // What the preview most likely is, for the placeholder: media on its own
    // for a link to a media file or a GIF site, otherwise a card.
    const likelyMedia = $derived.by(() => {
        if (isGifSite) return true;
        try {
            return /\.(png|jpe?g|gif|webp|avif|heic|heif|jxl|mp4|webm|mov)$/i.test(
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

    // An Instagram or TikTok post, played in the site's own frame. TikTok's
    // short links only name the video once the homeserver has followed them.
    // A preview that brought its own video (a mirror set up in the link preview
    // rewriter) plays that instead.
    const socialEmbed = $derived.by(() => {
        if (!embedsAllowed || pending || preview?.videoUrl) return null;
        const embed =
            parseSocialEmbed(url) ??
            (preview?.canonicalUrl
                ? parseSocialEmbed(preview.canonicalUrl)
                : null);
        return embed && socialEmbedPlaysOn(embed, location.origin)
            ? embed
            : null;
    });

    // A direct embed we declined to mount (YouTube/X/Bluesky) — known without
    // fetching anything, so the button can appear immediately.
    const blockedEmbed = $derived(
        !embedsAllowed &&
            (getYoutubeEmbedUrl(url) !== null ||
                postApiUrl !== null ||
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
        !revealed &&
            !roomPlaceholder &&
            (blockedEmbed || blockedMedia || gifHostHeld),
    );
</script>

<span
    bind:this={rowAnchor}
    class="absolute w-px h-px pointer-events-none"
    aria-hidden="true"
    data-sticker-anchor-ignore
></span>
{#if directEmbed?.type === "youtube"}
    <YouTubeEmbedCard
        {url}
        short={directEmbed.short}
        meta={youtubeTitle}
        playing={youtubePlaying}
        playerSrc={youtubePlayerUrl(directEmbed.embedUrl)}
        thumbnail={youtubeThumbnail(directEmbed.embedUrl)}
        pause={settingsState.pauseVideoOnScrollOff}
        onplay={() => (youtubePlaying = true)}
        onpark={(at) => {
            youtubeResumeAt = at;
            youtubePlaying = false;
        }}
    />
{:else if socialEmbed}
    {#key socialEmbed.playerUrl}
        <SocialEmbedCard
            {url}
            embed={socialEmbed}
            title={preview?.title}
            description={preview?.description}
            poster={preview?.imageUrl && canLoad(preview.imageUrl)
                ? preview.imageUrl
                : undefined}
            posterPending={holdsBundledBox}
        />
    {/key}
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
    <!-- A direct X/Twitter CDN image: the same card as an image preview.
         The width cap is on this box so it hugs the image (see videoMedia). -->
    <div class="relative inline-block group/media mt-1 max-w-[min(100%,32rem)]">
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
                data-tap-target
                src={directEmbed.imageUrl}
                use:cancelOffscreenImage={directEmbed.imageUrl}
                alt=""
                class="max-w-full max-h-96 rounded-lg object-contain block"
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
            class="absolute top-1.5 end-1.5 p-1 rounded-full bg-black/50 text-white opacity-0 group-hover/media:opacity-100 group-data-[touched]/media:opacity-100 transition-opacity hover:bg-black/70"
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
            class="skeleton-delay zam-sk-blur mt-1 w-full max-w-[min(100%,32rem)] aspect-video rounded-lg bg-zam-backgroundSecondary"
            aria-hidden="true"
        ></div>
    {:else}
        <!-- The card below with one line of title, two of description and
             the fixed image box. -->
        <div class="skeleton-delay mt-2" aria-hidden="true">
            <div
                class="flex max-w-lg rounded-lg overflow-hidden border border-zam-divider bg-zam-backgroundSecondary"
            >
                <div class="w-1 flex-shrink-0 bg-zam-divider"></div>
                <div class="flex flex-1 min-w-0 flex-col p-3 gap-3">
                    <div class="flex-1 min-w-0 animate-pulse zam-sk-blur">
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
                        class="w-full max-w-[480px] aspect-[1200/630] rounded mt-1 bg-black/10 zam-sk-blur"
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
                class="flex max-w-lg rounded-lg overflow-hidden border border-zam-divider bg-zam-backgroundSecondary"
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
            class="relative inline-block group/media mt-1 rounded-lg {embedImageBox
                ? ''
                : 'max-w-[min(100%,32rem)]'}"
            aria-busy={imageFetching}
            use:touchReveal
        >
            {#if imageFetching}
                <LoadingRim progress={imageRimFraction} />
            {/if}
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
                        "max-w-full h-auto rounded-lg object-contain",
                        "",
                        embedImageBox.width,
                        embedImageBox.height,
                    )}
                {:else}
                    {@render previewImage(
                        "block w-fit max-w-full max-h-96 rounded-lg",
                        "max-w-full max-h-96 rounded-lg object-contain",
                        "",
                    )}
                {/if}
            </a>
            {#if isGifSite}
                {@render gifSiteOverlays(preview.imageUrl)}
            {/if}
            <button
                onclick={toggleFavourite}
                title={favourited
                    ? t("common.removeFromFavourites")
                    : t("common.addToFavourites")}
                class="absolute top-1.5 end-1.5 p-1 rounded-full bg-black/50 text-white opacity-0 group-hover/media:opacity-100 group-data-[touched]/media:opacity-100 transition-opacity hover:bg-black/70"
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
                {...previewViewerProps({
                    shown: imgSrc,
                    full: preview.imageUrl,
                    kept: keptPreview,
                    width: preview.imageWidth,
                    height: preview.imageHeight,
                })}
                onClose={() => (lightboxOpen = false)}
            />
        {/if}
    {:else if holdsBundledBox && (!hasMeta || isGifSite)}
        <!-- Only a picture, still being decrypted: the box of the embed above. -->
        <div
            class="relative inline-block mt-1 rounded-lg {embedImageBox
                ? ''
                : 'w-full max-w-[min(100%,32rem)]'}"
        >
            {@render pendingImage(
                embedImageBox
                    ? "block w-fit max-w-full rounded-lg"
                    : "block w-full rounded-lg",
                embedImageBox,
                "aspect-video",
            )}
        </div>
    {:else if hasMeta}
        <!-- Regular link preview card -->
        <div class="mt-2">
            <a
                href={preview.canonicalUrl || url}
                target="_blank"
                rel="noopener noreferrer"
                class="relative flex max-w-lg rounded overflow-hidden border border-zam-divider bg-zam-backgroundSecondary hover:bg-hover transition-colors no-underline"
                aria-busy={imageFetching}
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
                                    undefined,
                                    true,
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
                                true,
                            )}
                        {/if}
                    {:else if holdsBundledBox}
                        {@render pendingImage(
                            cardFrameClass,
                            cardImageBox,
                            "aspect-[1200/630]",
                        )}
                    {/if}
                </div>
            </a>
            {#if lightboxOpen && preview.imageUrl && canLoad(preview.imageUrl)}
                <LazyLightbox
                    src={preview.imageUrl}
                    alt=""
                    {...previewViewerProps({
                        shown: imgSrc,
                        full: preview.imageUrl,
                        kept: keptPreview,
                        width: preview.imageWidth,
                        height: preview.imageHeight,
                    })}
                    onClose={() => (lightboxOpen = false)}
                />
            {/if}
        </div>
    {/if}
{/if}

{#if roomPlaceholder}
    <HiddenMediaPlaceholder
        kind="link"
        onreveal={() => {
            revealedFor = url;
            revealMedia(mediaKey);
        }}
    />
{:else if showReveal}
    <button
        type="button"
        onclick={() => {
            revealedFor = url;
            if (eventId) revealMedia(mediaKey);
        }}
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
        <!-- The width cap sits on this box, not only the video: a percentage
             max-width on the video cannot shrink a shrink-to-fit parent, which
             then keeps the video's natural width and pushes the corner buttons
             off the picture. -->
        <div
            class="relative inline-block group/media mt-1 {isGifSite
                ? 'max-w-[min(100%,32rem)]'
                : ''}"
            use:touchReveal
        >
            {#if !isGifSite}
                <!-- Spreads the box to 32rem, or to the column where that is
                     narrower. A width on the box itself would not shrink: only
                     a replaced element with a percentage cap does. It stays
                     once the picture is in: WebKit takes no width from that. -->
                <svg class="block w-[32rem] max-w-full h-0" aria-hidden="true"
                ></svg>
            {/if}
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
                    class="max-w-full max-h-96 rounded-lg block pointer-events-none"
                    autoplay
                    muted
                    loop
                    playsinline
                    disablepictureinpicture
                    preload="metadata"
                ></video>
                <!-- The video takes no pointer events (see above), so this
                     covers it to open the GIF full size, like an uploaded one. -->
                <button
                    type="button"
                    aria-label={t("messageItem.gifOpen")}
                    class="absolute inset-0 w-full h-full rounded-lg cursor-zoom-in bg-transparent p-0 border-0"
                    onclick={(e) => {
                        e.stopPropagation();
                        lightboxOpen = true;
                    }}
                ></button>
                {@render gifSiteOverlays(preview.videoUrl)}
            {:else if videoPlaying}
                <!-- svelte-ignore a11y_media_has_caption -->
                <video
                    src={videoAuthedParams.url ? undefined : preview.videoUrl}
                    use:authedVideoSrc={videoAuthedParams}
                    onerror={() => {
                        if (videoOnHomeserver) videoUseStream = true;
                    }}
                    poster={posterUrl}
                    class="max-w-lg w-full max-h-96 rounded-lg block"
                    style={`aspect-ratio: ${videoAspect}; max-height: 24rem;`}
                    use:releaseDecoder
                    use:rememberVolume
                    controls
                    controlsList="nodownload"
                    autoplay
                    preload="auto"
                    use:pauseOffscreen={{
                        enabled: settingsState.pauseVideoOnScrollOff,
                    }}
                    use:parkOffscreen={(at) => {
                        videoResumeAt = at;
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
                    class="relative max-w-lg w-full max-h-96 rounded-lg overflow-hidden bg-black block p-0 border-0"
                    style={`aspect-ratio: ${videoAspect}; max-height: 24rem;`}
                    onclick={() => (videoPlaying = true)}
                >
                    {#if posterUrl && !videoThumbError}
                        <img
                            src={posterUrl}
                            use:cancelOffscreenImage={posterUrl}
                            alt=""
                            class="w-full h-full object-cover"
                            loading="lazy"
                            referrerpolicy="no-referrer"
                            onload={(e) => {
                                const img = e.currentTarget as HTMLImageElement;
                                if (!img.naturalWidth || !img.naturalHeight)
                                    return;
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
                            onerror={(e) => {
                                // Being fetched again or converted: keep the
                                // element for the result.
                                if (!isImageHealing(e.currentTarget))
                                    videoThumbError = true;
                            }}
                        />
                    {/if}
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
            {#if preview?.videoUrl && !isGifSite}
                <button
                    type="button"
                    onclick={downloadLinkVideo}
                    title={t("messageItem.download")}
                    aria-label={t("messageItem.download")}
                    class="absolute top-1.5 end-9 p-1 rounded-full bg-black/50 text-white hover:bg-black/70 transition-opacity duration-200 opacity-0 group-hover/media:opacity-100 group-data-[touched]/media:opacity-100 focus-visible:opacity-100"
                >
                    <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"
                        ><path
                            d="M5 20h14v-2H5v2zM19 9h-4V3H9v6H5l7 7 7-7z"
                        /></svg
                    >
                </button>
            {/if}
            <button
                onclick={toggleFavourite}
                title={favourited
                    ? t("common.removeFromFavourites")
                    : t("common.addToFavourites")}
                class="absolute top-1.5 end-1.5 p-1 rounded-full bg-black/50 text-white opacity-0 group-hover/media:opacity-100 group-data-[touched]/media:opacity-100 transition-opacity hover:bg-black/70"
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
        {#if isGifSite && lightboxOpen}
            <LazyLightbox
                src={preview.videoUrl}
                kind="video"
                loop
                silent
                poster={posterUrl ?? null}
                alt=""
                favourite={{
                    url,
                    previewUrl: posterUrl ?? preview.videoUrl,
                    previewVideoUrl: preview.videoUrl,
                }}
                onClose={() => (lightboxOpen = false)}
            />
        {/if}
    {/if}
{/snippet}

{#snippet gifSiteOverlays(src: string)}
    <span
        class="absolute bottom-2 start-2 px-1.5 py-0.5 rounded bg-black/60 text-white text-[10px] font-semibold tracking-wide pointer-events-none opacity-0 group-hover/media:opacity-100 group-data-[touched]/media:opacity-100 transition-opacity"
        >{t("messageItem.gifBadge")}</span
    >
    <button
        type="button"
        onclick={(e) => downloadGifSiteMedia(e, src)}
        title={t("messageItem.download")}
        aria-label={t("messageItem.download")}
        class="absolute top-1.5 end-9 p-1 rounded-full bg-black/50 text-white hover:bg-black/70 transition opacity-0 group-hover/media:opacity-100 group-data-[touched]/media:opacity-100 focus-visible:opacity-100"
    >
        <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"
            ><path d="M5 20h14v-2H5v2zM19 9h-4V3H9v6H5l7 7 7-7z" /></svg
        >
    </button>
{/snippet}

{#snippet pendingImage(
    frameClass: string,
    box: { width: number; height: number } | null,
    unsizedClass: string,
)}
    <!-- The space of previewImage with the same classes, while the picture is
         being decrypted. -->
    <span
        class="relative overflow-hidden {frameClass}"
        aria-hidden="true"
        data-pending-image
    >
        {#if box}
            <!-- An <img> without a source: only a replaced element shrinks
                 with a shrink-to-fit parent, as the picture itself will. -->
            <img
                alt=""
                width={box.width}
                height={box.height}
                class="block max-w-full h-auto bg-black/10"
                style="aspect-ratio: {box.width} / {box.height}; {keptStyle}"
            />
        {:else}
            <span
                class="block bg-black/10 w-full {unsizedClass}"
                style={keptStyle}
            ></span>
        {/if}
        <LoadingRim progress={null} />
    </span>
{/snippet}

{#snippet previewImage(
    frameClass: string,
    imgClass: string,
    alt: string,
    width?: number,
    height?: number,
    onclick?: (e: MouseEvent) => void,
    rim: boolean = false,
)}
    <!-- A preview image in a frame sized to the image. Under it the tiny copy
         this device kept, if any, and when the media is authed mxc a blurred
         32 px thumbnail. A fetched image fades in over them, and they are
         dropped once the fade has run. -->
    <span
        class="relative overflow-hidden {frameClass}"
        style={lqipGoneSrc === previewImageSrc ? "" : keptStyle}
    >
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
        {#if rim && imageFetching}
            <!-- In a card the rim rings the image, not the whole card, so it
                 does not draw over the card's left accent bar. -->
            <LoadingRim progress={imageRimFraction} />
        {/if}
        <!-- Keep alt="" until loaded: in Chromium/Electron, an onscreen <img>
             with no src and non-empty alt mounts the alttext-image shadow tree
             and registers a strong ViewportChangeListener on MediaQueryMatcher
             that is never released on detach, pinning the entire row. -->
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
        <img
            src={imgSrc}
            use:cancelOffscreenImage={imgSrc}
            alt={imageLoaded ? alt : ""}
            {width}
            {height}
            class="embed-full {imgClass}"
            class:embed-pending={fadesIn(imgSrc, imageLoaded)}
            loading="lazy"
            referrerpolicy="no-referrer"
            data-own-retry
            {onclick}
            onerror={onPreviewImgError}
            onload={(e) => {
                const src = previewImageSrc;
                loadedSrc = src;
                learnImageSize(imageKey ?? preview?.imageUrl)(e);
                rememberImagePreview(
                    imageKey,
                    e.currentTarget as HTMLImageElement,
                );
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
       reduced-motion rule in app.css collapses this duration. Positioned,
       because an unpositioned image is painted under the absolute one. */
    .embed-full {
        position: relative;
        transition: opacity 150ms ease-out;
    }
    .embed-full.embed-pending {
        opacity: 0;
    }
</style>

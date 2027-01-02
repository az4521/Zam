<script lang="ts">
    import { untrack } from "svelte";
    import type { MatrixEvent } from "matrix-js-sdk";
    import { mxcToHttp, fetchDecryptedAttachment } from "$lib/matrix/media";
    import { createMediaRetry } from "$lib/stores/mediaAuth.svelte";
    import { messagesState } from "$lib/stores/messages.svelte";
    import LazyLightbox from "$lib/components/ui/LazyLightbox.svelte";
    import { cancelOffscreenImage } from "$lib/actions/cancelOffscreenImage";
    import { fullImage, type FullImageSource } from "$lib/actions/fullImage";
    import {
        displayMsgtype,
        imageMimeHint,
        shouldSkipServerThumbnail,
    } from "$lib/utils/attachmentMime";
    import { isAnimatedImageInfo } from "$lib/utils/imageThumbnail";
    import { isOversizedImage } from "$lib/utils/oversizedImage";
    import { currentImageLimits } from "$lib/stores/settings.svelte";
    import { thumbnailPrefixLength } from "$lib/utils/thumbnailPrefix";
    import { originalBeatsServerThumb } from "$lib/utils/serverThumb";
    import { createTileImage } from "$lib/utils/tileImage";
    import {
        encryptedFileRef,
        videoPoster,
        type EncryptedFileRef,
        type MediaSource as MediaRef,
    } from "$lib/utils/roomMedia";

    interface Props {
        event: MatrixEvent;
    }

    let { event }: Props = $props();

    // Reads timelineTick: an encrypted image decrypts in place on the same
    // MatrixEvent, and the decryption bumps the tick. An edit that comes after
    // the message bumps only reactionTick.
    const content = $derived.by((): Record<string, unknown> => {
        void messagesState.timelineTick;
        void messagesState.reactionTick;
        return (event.getContent() ?? {}) as Record<string, unknown>;
    });

    type Kind = "image" | "sticker" | "video" | null;
    const kind = $derived.by((): Kind => {
        void messagesState.timelineTick;
        if (event.getType() === "m.sticker") return "sticker";
        const msgtype = displayMsgtype(
            content.msgtype,
            objectOf(content.info).mimetype,
            content.filename ?? content.body,
        );
        if (msgtype === "m.image") return "image";
        if (msgtype === "m.video") return "video";
        return null;
    });

    function objectOf(v: unknown): Record<string, unknown> {
        return v && typeof v === "object" ? (v as Record<string, unknown>) : {};
    }

    /** The image to show in the chat row: the sender's thumbnail when there is
     *  one, else the picture itself; a video shows its poster, never the file. */
    function previewSource(
        c: Record<string, unknown>,
        k: Kind,
    ): MediaRef | null {
        if (k === "video") return videoPoster(c);
        const info = objectOf(c.info);
        if (k === "image" && isOversizedImage(info, currentImageLimits())) {
            // Too big to decode for a preview (utils/oversizedImage): only a
            // sender thumbnail will do, and not a prefix thumbnail, which is
            // the original at full resolution. Unencrypted, the server's
            // thumbnail is fine where it can make one.
            const mime = typeof info.mimetype === "string" ? info.mimetype : "";
            const name =
                typeof c.filename === "string"
                    ? c.filename
                    : typeof c.body === "string"
                      ? c.body
                      : undefined;
            const serverThumb =
                !encryptedFileRef(c.file) &&
                mime.trim().toLowerCase() !== "image/gif" &&
                !isAnimatedImageInfo(info) &&
                !shouldSkipServerThumbnail(mime, name);
            if (!serverThumb) {
                return thumbnailPrefixLength(info) === null
                    ? videoPoster(c)
                    : null;
            }
        }
        if (k === "image") {
            const thumb = encryptedFileRef(info.thumbnail_file);
            if (thumb) {
                return {
                    kind: "encrypted",
                    file: thumb,
                    mimetype:
                        typeof objectOf(info.thumbnail_info).mimetype ===
                        "string"
                            ? (objectOf(info.thumbnail_info).mimetype as string)
                            : null,
                };
            }
        }
        const file = encryptedFileRef(c.file);
        if (file) {
            return {
                kind: "encrypted",
                file,
                mimetype:
                    typeof info.mimetype === "string" ? info.mimetype : null,
            };
        }
        if (typeof c.url === "string") return { kind: "plain", mxc: c.url };
        return null;
    }

    const source = $derived(kind ? previewSource(content, kind) : null);

    // An encrypted source is decrypted once per file, not once per tick: the
    // effect keys on the file's identity and reads the source untracked.
    const encryptedKey = $derived(
        source?.kind === "encrypted"
            ? `${source.file.url}\0${source.file.iv ?? ""}`
            : null,
    );
    let decryptedThumb = $state<string | null>(null);
    let decryptFailed = $state(false);
    $effect(() => {
        if (encryptedKey === null) return;
        const s = untrack(() => source);
        if (s?.kind !== "encrypted") return;
        const file = s.file;
        const mimetype = s.mimetype ?? undefined;
        const isImage = untrack(() => kind) === "image";
        decryptFailed = false;
        const ac = new AbortController();
        let url: string | null = null;
        fetchDecryptedAttachment(file, mimetype, { signal: ac.signal })
            .then(async (blob) => {
                // A photo, or its prefix thumbnail (utils/thumbnailPrefix), has
                // the camera's full size. The row is at most 200 px high.
                const tile = isImage
                    ? await createTileImage(blob, ac.signal)
                    : null;
                if (ac.signal.aborted) return;
                url = URL.createObjectURL(tile ?? blob);
                decryptedThumb = url;
            })
            .catch(() => {
                if (!ac.signal.aborted) decryptFailed = true;
            });
        return () => {
            ac.abort();
            if (url) URL.revokeObjectURL(url);
            url = null;
            decryptedThumb = null;
        };
    });

    const contentInfo = $derived(objectOf(content.info));
    const mediaMime = $derived(
        typeof contentInfo.mimetype === "string"
            ? contentInfo.mimetype
            : undefined,
    );
    const mediaName = $derived(
        typeof content.filename === "string"
            ? content.filename
            : typeof content.body === "string"
              ? content.body
              : undefined,
    );

    const plainSrc = $derived.by((): string | null => {
        const s = source;
        if (s?.kind !== "plain") return null;
        // A GIF is shown at full size so it keeps animating; a server thumbnail
        // would drop the animation. Stickers are small, so they are never scaled.
        const isGif = mediaMime?.trim().toLowerCase() === "image/gif";
        if (
            kind === "image" &&
            !isGif &&
            !isAnimatedImageInfo(contentInfo) &&
            !shouldSkipServerThumbnail(mediaMime, mediaName) &&
            (!originalBeatsServerThumb(contentInfo) ||
                isOversizedImage(contentInfo, currentImageLimits()))
        ) {
            return (
                mxcToHttp(s.mxc, 800, 600, "scale") ?? mxcToHttp(s.mxc) ?? null
            );
        }
        return mxcToHttp(s.mxc);
    });

    const mediaSrc = $derived(decryptedThumb ?? plainSrc);
    // Authed media that 401s (the media service worker not yet controlling the
    // page) heals through the same retry the timeline uses.
    const retry = createMediaRetry(
        () => mediaSrc,
        () => imageMimeHint(mediaMime, mediaName),
    );

    // Full-size viewer. Images only: a sticker or video poster is not opened.
    let viewerSrc = $state<string | null>(null);
    let fullBlobUrl: string | null = null;
    let openingFull = $state(false);
    $effect(() => () => {
        if (fullBlobUrl) URL.revokeObjectURL(fullBlobUrl);
        fullBlobUrl = null;
    });

    async function openViewer(): Promise<void> {
        if (kind !== "image" || openingFull) return;
        const c = content;
        const file = encryptedFileRef(c.file);
        if (!file) {
            const full = typeof c.url === "string" ? mxcToHttp(c.url) : null;
            if (full) viewerSrc = full;
            return;
        }
        if (!fullBlobUrl) {
            openingFull = true;
            try {
                const blob = await fetchDecryptedAttachment(
                    file,
                    typeof objectOf(c.info).mimetype === "string"
                        ? (objectOf(c.info).mimetype as string)
                        : undefined,
                );
                fullBlobUrl = URL.createObjectURL(blob);
            } catch (err) {
                console.warn("Pinned image failed to decrypt:", err);
                return;
            } finally {
                openingFull = false;
            }
        }
        viewerSrc = fullBlobUrl;
    }

    function pinnedOriginal(): FullImageSource | null {
        if (kind !== "image") return null;
        const name = mediaName;
        const file = encryptedFileRef(content.file);
        if (file) {
            return { kind: "encrypted", file, mimetype: mediaMime, name };
        }
        const full =
            typeof content.url === "string" ? mxcToHttp(content.url) : null;
        return full ? { kind: "url", url: full, name } : null;
    }

    const body = $derived(
        typeof content.body === "string" ? content.body : null,
    );
    // For media the body is the file name unless the sender wrote a caption
    // (MSC2530: `filename` is then the name and `body` the caption).
    const caption = $derived(
        kind &&
            typeof content.filename === "string" &&
            content.filename !== body
            ? body
            : null,
    );
    const fallbackText = $derived(
        body ??
            (typeof content.msgtype === "string"
                ? content.msgtype
                : "(message)"),
    );
    const showVisual = $derived(
        !!kind && !!source && !decryptFailed && !retry.failed,
    );
    const alt = $derived(body ?? "");
    const visualClass =
        "block max-w-full max-h-[200px] w-auto h-auto object-contain rounded-lg";
</script>

{#if showVisual}
    {#if retry.src}
        {#if kind === "image"}
            <button
                type="button"
                class="block max-w-full rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zam-accent cursor-zoom-in"
                onclick={openViewer}
                disabled={openingFull}
            >
                <img
                    src={retry.src}
                    {alt}
                    loading="lazy"
                    class={visualClass}
                    use:fullImage={pinnedOriginal}
                    use:cancelOffscreenImage={retry.src}
                    data-own-retry
                    onerror={retry.onError}
                />
            </button>
        {:else}
            <img
                src={retry.src}
                alt={kind === "sticker" ? (body ?? "sticker") : alt}
                loading="lazy"
                class={visualClass}
                use:cancelOffscreenImage={retry.src}
                data-own-retry
                onerror={retry.onError}
            />
        {/if}
    {:else}
        <div
            class="w-40 h-24 max-w-full rounded-lg bg-zam-backgroundTertiary animate-pulse zam-sk-blur"
            aria-hidden="true"
        ></div>
    {/if}
    {#if caption}
        <p class="text-xs text-zam-textMuted line-clamp-3 break-words mt-1">
            {caption}
        </p>
    {/if}
{:else}
    <p class="text-xs text-zam-textMuted line-clamp-3 break-words">
        {fallbackText}
    </p>
{/if}

{#if viewerSrc}
    <LazyLightbox
        src={viewerSrc}
        alt={body ?? ""}
        filename={typeof content.filename === "string"
            ? content.filename
            : (body ?? undefined)}
        encryptedFile={encryptedFileRef(content.file) ?? undefined}
        mimetype={mediaMime ?? null}
        onClose={() => (viewerSrc = null)}
    />
{/if}

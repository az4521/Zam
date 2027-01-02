<script lang="ts">
    import { t } from "$lib/i18n";
    import { untrack } from "svelte";
    import {
        Download,
        File as FileIcon,
        Film,
        Image as ImageIcon,
        Music,
        Play,
    } from "lucide-svelte";
    import { currentImageLimits } from "$lib/stores/settings.svelte";
    import {
        mxcToHttp,
        fetchDecryptedAttachment,
        fetchDecryptedAttachmentBlob,
        saveAttachment,
    } from "$lib/matrix/client";
    import { saveErrorText } from "$lib/utils/saveFile";
    import { GALLERY_MSGTYPE_UNSTABLE } from "$lib/utils/gallery";
    import {
        mediaItemKey,
        mediaItemsFromEvent,
        mediaThumbnailMxc,
        mediaTileSource,
        imageTooLargeForTile,
        formatMediaDuration,
        formatMediaSize,
        type RoomMediaItem,
    } from "$lib/utils/roomMedia";
    import { galleryNav, galleryPositionLabel } from "$lib/utils/mediaGallery";
    import GalleryAudioPlayer from "$lib/components/messages/GalleryAudioPlayer.svelte";
    import {
        justifyGallery,
        layoutAspect,
        thumbnailBox,
    } from "$lib/utils/galleryLayout";
    import {
        originalBeatsServerThumb,
        serverThumbBox,
    } from "$lib/utils/serverThumb";
    import { isAnimatedAttachment } from "$lib/utils/imageThumbnail";
    import { createTileImage, isAnimatedImage } from "$lib/utils/tileImage";
    import { showErrorToast } from "$lib/stores/toasts.svelte";
    import LazyLightbox from "$lib/components/ui/LazyLightbox.svelte";
    import { fullImage, type FullImageSource } from "$lib/actions/fullImage";
    import { keepParsedSvg } from "$lib/utils/parsedSvgCache";
    import {
        imageMimeHint,
        isSvg,
        shouldSkipServerThumbnail,
    } from "$lib/utils/attachmentMime";
    import {
        authedMediaBlobUrl,
        fallbackDecodedUrl,
    } from "$lib/stores/mediaAuth.svelte";

    interface Props {
        /** The gallery's valid items, from galleryItems(content). */
        items: Record<string, unknown>[];
        eventId: string;
        sender: string;
        ts: number;
    }

    let { items, eventId, sender, ts }: Props = $props();

    interface Entry {
        /** Stable per item within this event: the event id plus its position. */
        key: string;
        media: RoomMediaItem;
        /** The item's `info` block, for its intrinsic dimensions. */
        info: Record<string, unknown>;
        /** The item's whole content block, for an audio entry's player. */
        raw: Record<string, unknown>;
    }

    // `items` is already galleryItems() output, so passing it back as the
    // gallery's itemtypes keeps every itemIndex aligned with it.
    const entries = $derived.by((): Entry[] =>
        mediaItemsFromEvent({
            eventId,
            sender,
            ts,
            type: "m.room.message",
            content: {
                msgtype: GALLERY_MSGTYPE_UNSTABLE,
                itemtypes: items,
            },
        }).map((media) => {
            const raw = items[media.itemIndex ?? -1];
            const info =
                typeof raw?.info === "object" && raw.info !== null
                    ? (raw.info as Record<string, unknown>)
                    : {};
            return { key: mediaItemKey(media), media, info, raw: raw ?? {} };
        }),
    );

    // Images and videos form the grid and the lightbox sequence; audio and
    // files are listed below it as rows.
    const visual = $derived(
        entries.filter(
            (e) => e.media.kind === "image" || e.media.kind === "video",
        ),
    );
    const others = $derived(
        entries.filter(
            (e) => e.media.kind === "audio" || e.media.kind === "file",
        ),
    );

    // Measured width of the visual section; 0 until the first measurement,
    // when the first paint lays out at 400px instead.
    let containerWidth = $state(0);
    // Aspect ratios learned from loaded tiles that carried no w/h in info. A
    // video's tile is its thumbnail, which has the video's shape.
    let loadedAspects = $state<Record<string, number>>({});

    // Aspect for each visual entry: declared info.w/h, else the loaded
    // tile's natural size, else 1 (a video is never assumed 16/9).
    const aspects = $derived(
        visual.map((e) => {
            const w = Number(e.info.w);
            const h = Number(e.info.h);
            if (w > 0 && h > 0) return layoutAspect(w, h);
            return loadedAspects[e.key] ?? 1;
        }),
    );
    const rows = $derived(
        justifyGallery(aspects, containerWidth > 0 ? containerWidth : 400, {
            gap: 4,
        }),
    );

    function learnAspect(key: string, img: HTMLImageElement): void {
        if (!img.naturalWidth || !img.naturalHeight) return;
        const a = layoutAspect(img.naturalWidth, img.naturalHeight);
        if (loadedAspects[key] !== a) loadedAspects[key] = a;
    }

    function devicePixelRatioOrOne(): number {
        return typeof window === "undefined" ? 1 : window.devicePixelRatio;
    }

    // Decrypted encrypted thumbnails, keyed by entry key.
    let decryptedThumbs = $state<Record<string, string>>({});
    let healedThumbs = $state<Record<string, string>>({});
    let thumbFailed = $state<Record<string, boolean>>({});
    let thumbUseFull = $state<Record<string, boolean>>({});
    // Decrypted full media for the lightbox, keyed by entry key.
    let decryptedFull = $state<Record<string, string>>({});
    // Encrypted images either side of the viewed one, decrypted ahead so a
    // swipe lands on a loaded image. Handed over to decryptedFull when the
    // viewer steps onto one; revoked once they are no longer neighbours.
    let prefetchedFull = $state<Record<string, string>>({});
    const prefetchPending = new Set<string>();
    let viewerIndex = $state<number | null>(null);

    // Bumped on teardown (a plain let, never reactive) so a decrypt still in
    // flight revokes its own URL instead of writing into dead state.
    let blobGen = 0;
    const thumbPending = new Set<string>();
    const healTried = new Set<string>();
    function releaseDecryptedBlobs(): void {
        blobGen++;
        thumbPending.clear();
        prefetchPending.clear();
        healTried.clear();
        for (const url of Object.values(decryptedThumbs))
            URL.revokeObjectURL(url);
        for (const url of Object.values(healedThumbs)) URL.revokeObjectURL(url);
        for (const url of Object.values(decryptedFull))
            URL.revokeObjectURL(url);
        for (const url of Object.values(prefetchedFull))
            URL.revokeObjectURL(url);
        decryptedThumbs = {};
        healedThumbs = {};
        decryptedFull = {};
        prefetchedFull = {};
    }
    $effect(() => () => releaseDecryptedBlobs());

    /** An image that animates: its tile must not be a still thumbnail. */
    function isAnimatedEntry(entry: Entry): boolean {
        return (
            entry.media.kind === "image" &&
            isAnimatedAttachment(entry.info, entry.media.name)
        );
    }

    /** Whether an image's tile loads the original: the server's thumbnail
     *  would fail, drop the animation, or be bigger than a small photo. */
    function tileNeedsOriginal(entry: Entry): boolean {
        const media = entry.media;
        return (
            shouldSkipServerThumbnail(media.mimetype, media.name) ||
            isAnimatedEntry(entry) ||
            (media.kind === "image" &&
                !media.encrypted &&
                originalBeatsServerThumb(entry.info) &&
                !imageTooLargeForTile(media, currentImageLimits()))
        );
    }

    /** A blob URL for an encrypted animation's tile, owned by the caller: the
     *  sender's thumbnail when that animates too, else a tile-sized copy of
     *  the original. */
    async function animatedTileUrl(media: RoomMediaItem): Promise<string> {
        if (media.encryptedThumbnailFile) {
            const thumb = await fetchDecryptedAttachment(
                media.encryptedThumbnailFile,
                media.thumbnailMimetype ?? undefined,
            ).catch(() => null);
            if (
                thumb &&
                isAnimatedImage(new Uint8Array(await thumb.arrayBuffer()))
            )
                return URL.createObjectURL(thumb);
        }
        const original = await fetchDecryptedAttachment(
            media.encryptedFile!,
            imageMimeHint(media.mimetype, media.name),
            { expectedSize: media.size },
        );
        return URL.createObjectURL(
            (await createTileImage(original)) ?? original,
        );
    }

    // Decrypt each encrypted tile once: an image's own file, a video's
    // thumbnail_file (never the video itself; see mediaTileSource).
    $effect(() => {
        const wanted = visual.flatMap((e) => {
            // An encrypted image's own thumbnail_file when it has one: a
            // gallery of 40 photos must not download 40 full-size files just
            // to draw the grid.
            const source =
                e.media.kind === "image" &&
                e.media.encryptedThumbnailFile &&
                !(
                    imageTooLargeForTile(e.media, currentImageLimits()) &&
                    e.media.thumbnailPrefix
                )
                    ? {
                          kind: "encrypted" as const,
                          file: e.media.encryptedThumbnailFile,
                          mimetype: e.media.thumbnailMimetype ?? null,
                      }
                    : mediaTileSource(e.media, currentImageLimits());
            if (source?.kind !== "encrypted") return [];
            const animated =
                isAnimatedEntry(e) &&
                !!e.media.encryptedFile &&
                !imageTooLargeForTile(e.media, currentImageLimits());
            return [
                { key: e.key, source, animated: animated ? e.media : null },
            ];
        });
        untrack(() => {
            const gen = blobGen;
            for (const { key, source, animated } of wanted) {
                if (decryptedThumbs[key] || thumbPending.has(key)) continue;
                thumbPending.add(key);
                (animated
                    ? animatedTileUrl(animated)
                    : fetchDecryptedAttachmentBlob(
                          source.file,
                          source.mimetype ?? undefined,
                      )
                )
                    .then((url) => {
                        if (gen !== blobGen) {
                            URL.revokeObjectURL(url);
                            return;
                        }
                        decryptedThumbs[key] = url;
                    })
                    .catch(() => {
                        if (gen === blobGen) thumbFailed[key] = true;
                    })
                    .finally(() => {
                        if (gen === blobGen) thumbPending.delete(key);
                    });
            }
        });
    });

    const viewerEntry = $derived(
        viewerIndex === null ? null : (visual[viewerIndex] ?? null),
    );
    const viewerKey = $derived(viewerEntry?.key ?? null);
    const nav = $derived(
        viewerIndex === null ? null : galleryNav(visual.length, viewerIndex),
    );

    // Decrypt the viewed item when it is an encrypted image. An encrypted
    // video is decrypted by the Lightbox itself. Keyed on the key alone so a
    // re-render with equal content does not cancel and restart the decrypt.
    $effect(() => {
        const key = viewerKey;
        if (key === null) return;
        const entry = untrack(() => viewerEntry);
        if (!entry) return;
        const media = entry.media;
        if (!media.encrypted || !media.encryptedFile) return;
        if (media.kind === "video") return;
        if (untrack(() => decryptedFull[key])) return;
        // Already decrypted ahead as a neighbour: take that copy over.
        const ahead = untrack(() => prefetchedFull[key]);
        if (ahead) {
            untrack(() => {
                decryptedFull[key] = ahead;
                delete prefetchedFull[key];
            });
            return;
        }
        // The lightbox is up already: its tile stand-in shows until this lands.
        const gen = blobGen;
        fetchDecryptedAttachmentBlob(
            media.encryptedFile,
            media.mimetype ?? undefined,
            { expectedSize: media.size },
        )
            .then((decrypted) => {
                if (gen !== blobGen) {
                    URL.revokeObjectURL(decrypted);
                    return;
                }
                decryptedFull[key] = decrypted;
            })
            .catch(() => {
                if (gen !== blobGen) return;
                viewerIndex = null;
                showErrorToast(t("roomMediaPanel.couldNotLoadThisMedia"));
            });
    });

    const viewerSrc = $derived.by((): string | null => {
        const entry = viewerEntry;
        if (!entry) return null;
        const media = entry.media;
        // "" while an encrypted image decrypts: the lightbox shows its tile then.
        if (media.encrypted && media.kind !== "video")
            return decryptedFull[entry.key] ?? "";
        return mxcToHttp(media.url);
    });

    const viewerPoster = $derived.by((): string | null => {
        const entry = viewerEntry;
        if (!entry || entry.media.kind !== "video") return null;
        if (entry.media.encrypted) return decryptedThumbs[entry.key] ?? null;
        // "scale" so the poster matches the video's own aspect ratio.
        return mxcToHttp(mediaThumbnailMxc(entry.media), 800, 600, "scale");
    });

    // Decrypt the encrypted images either side of the viewed one, through the
    // same helper the viewer uses, and release any blob that no longer belongs
    // to a neighbour. Closing the viewer empties `wanted`, which releases all.
    $effect(() => {
        const idx = viewerIndex;
        const wanted =
            idx === null
                ? []
                : [visual[idx - 1], visual[idx + 1]].filter(
                      (e): e is Entry =>
                          !!e &&
                          e.media.kind === "image" &&
                          !!e.media.encrypted &&
                          !!e.media.encryptedFile,
                  );
        untrack(() => {
            const keep = new Set(wanted.map((e) => e.key));
            for (const key of Object.keys(prefetchedFull)) {
                if (keep.has(key)) continue;
                URL.revokeObjectURL(prefetchedFull[key]);
                delete prefetchedFull[key];
            }
            const gen = blobGen;
            for (const entry of wanted) {
                const key = entry.key;
                if (
                    decryptedFull[key] ||
                    prefetchedFull[key] ||
                    prefetchPending.has(key)
                )
                    continue;
                prefetchPending.add(key);
                fetchDecryptedAttachmentBlob(
                    entry.media.encryptedFile!,
                    entry.media.mimetype ?? undefined,
                    { expectedSize: entry.media.size },
                )
                    .then((url) => {
                        // Stale (torn down, or the viewer has since decrypted
                        // it itself): nothing will own this URL, so release it.
                        if (gen !== blobGen || decryptedFull[key]) {
                            URL.revokeObjectURL(url);
                            return;
                        }
                        prefetchedFull[key] = url;
                    })
                    .catch(() => {
                        /* a failed prefetch just means no warm copy */
                    })
                    .finally(() => {
                        if (gen === blobGen) prefetchPending.delete(key);
                    });
            }
        });
    });

    /** The tile thumbnail for an entry, as the grid shows it (decrypted for an
     *  encrypted one). Null until it is ready or if it failed. */
    function thumbSrc(entry: Entry, box: number): string | null {
        if (thumbFailed[entry.key]) return null;
        if (healedThumbs[entry.key]) return healedThumbs[entry.key];
        const media = entry.media;
        if (media.encrypted) return decryptedThumbs[entry.key] ?? null;
        const mxc = mediaThumbnailMxc(media);
        if (
            media.kind === "image" &&
            (thumbUseFull[entry.key] || tileNeedsOriginal(entry))
        ) {
            // Too big to decode for a tile: the sender's thumbnail, if any.
            if (imageTooLargeForTile(media, currentImageLimits()))
                return media.thumbnailUrl
                    ? mxcToHttp(media.thumbnailUrl)
                    : null;
            return mxcToHttp(mxc);
        }
        const { width, height } = serverThumbBox(box);
        return mxcToHttp(mxc, width, height, "scale");
    }

    /** Stand-ins and size for the lightbox, sized for the viewer rather than a tile. */
    const VIEWER_THUMB_PX = 800;
    function viewerStandIn(entry: Entry) {
        return {
            placeholders: [thumbSrc(entry, VIEWER_THUMB_PX)],
            dims: { w: entry.info.w, h: entry.info.h },
        };
    }

    /** A swipe neighbour: its full src (or "" while it is not ready, or for a
     *  video, which the viewer does not preload), plus its stand-ins. */
    function neighbourOf(entry: Entry | undefined) {
        if (!entry) return null;
        const media = entry.media;
        const src =
            media.kind !== "image"
                ? ""
                : media.encrypted
                  ? (decryptedFull[entry.key] ??
                    prefetchedFull[entry.key] ??
                    "")
                  : (mxcToHttp(media.url) ?? "");
        return { src, ...viewerStandIn(entry) };
    }

    const viewerNeighbours = $derived(
        viewerIndex === null
            ? undefined
            : {
                  prev: neighbourOf(visual[viewerIndex - 1]),
                  next: neighbourOf(visual[viewerIndex + 1]),
              },
    );

    function step(delta: number): void {
        if (viewerIndex === null) return;
        const next = viewerIndex + delta;
        if (next < 0 || next >= visual.length) return;
        viewerIndex = next;
    }

    /** The original behind an image tile, for the desktop right-click "Copy
     *  image" / "Save image as". None for a video: its tile is a poster. */
    function tileOriginal(entry: Entry): FullImageSource | null {
        const media = entry.media;
        if (media.kind !== "image") return null;
        const name = media.name;
        if (media.encrypted && media.encryptedFile) {
            const done = decryptedFull[entry.key];
            if (done && !isSvg(media.mimetype, name))
                return { kind: "url", url: done, name };
            return {
                kind: "encrypted",
                file: media.encryptedFile,
                mimetype: media.mimetype ?? undefined,
                name,
            };
        }
        const url = mxcToHttp(media.url);
        return url ? { kind: "url", url, name } : null;
    }

    async function download(media: RoomMediaItem): Promise<void> {
        try {
            await saveAttachment(
                media.encrypted && media.encryptedFile
                    ? media.encryptedFile
                    : mxcToHttp(media.url)!,
                media.name,
                { mime: media.mimetype || undefined },
            );
        } catch (e) {
            console.error("Failed to download attachment", e);
            showErrorToast(
                saveErrorText(
                    e,
                    t("roomMediaPanel.failedToDownloadAttachment"),
                ),
            );
        }
    }
</script>

<div
    role="group"
    aria-label={t("messageItem.galleryLabel", { n: items.length })}
    class="mt-1 max-w-full space-y-1"
>
    {#if entries.length === 0}
        <p class="text-sm text-zam-textMuted">
            {t("messageItem.galleryEmpty")}
        </p>
    {/if}

    {#if visual.length > 0}
        <div class="w-full max-w-[480px]" bind:clientWidth={containerWidth}>
            {#each rows as row, r (row.tiles[0]?.index)}
                <div class="flex gap-1 {r > 0 ? 'mt-1' : ''}">
                    {#each row.tiles as tile (visual[tile.index].key)}
                        {@const entry = visual[tile.index]}
                        {@const media = entry.media}
                        {@const box = thumbnailBox(
                            tile.width,
                            tile.height,
                            devicePixelRatioOrOne(),
                        )}
                        {@const thumb = thumbSrc(entry, box)}
                        {@const duration = formatMediaDuration(
                            media.durationMs,
                        )}
                        <button
                            type="button"
                            onclick={() => (viewerIndex = tile.index)}
                            aria-label={t("messageItem.galleryOpenItem", {
                                name: media.name,
                            })}
                            title={media.name}
                            class="relative block shrink-0 overflow-hidden rounded-lg bg-zam-background hover:opacity-80 transition-opacity"
                            style:width="{tile.width}px"
                            style:height="{tile.height}px"
                        >
                            {#if thumb}
                                <img
                                    src={thumb}
                                    alt=""
                                    loading="lazy"
                                    data-own-retry
                                    use:fullImage={() => tileOriginal(entry)}
                                    class="w-full h-full object-contain bg-zam-backgroundTertiary"
                                    onload={(e) => {
                                        const img =
                                            e.currentTarget as HTMLImageElement;
                                        if (
                                            isSvg(
                                                entry.media.mimetype,
                                                entry.media.name,
                                            )
                                        )
                                            keepParsedSvg(img);
                                        learnAspect(entry.key, img);
                                    }}
                                    onerror={() => {
                                        if (
                                            !media.encrypted &&
                                            media.kind === "image" &&
                                            !thumbUseFull[entry.key] &&
                                            !tileNeedsOriginal(entry)
                                        ) {
                                            thumbUseFull[entry.key] = true;
                                            return;
                                        }
                                        if (
                                            !healTried.has(entry.key) &&
                                            thumb
                                        ) {
                                            healTried.add(entry.key);
                                            const gen = blobGen;
                                            const local =
                                                thumb.startsWith("blob:") ||
                                                thumb.startsWith("data:");
                                            const heal = local
                                                ? fallbackDecodedUrl(thumb)
                                                : authedMediaBlobUrl(
                                                      thumb,
                                                      imageMimeHint(
                                                          media.mimetype,
                                                          media.name,
                                                      ),
                                                  );
                                            void heal.then((url) => {
                                                if (!url) {
                                                    if (gen === blobGen)
                                                        thumbFailed[entry.key] =
                                                            true;
                                                    return;
                                                }
                                                if (gen !== blobGen) {
                                                    URL.revokeObjectURL(url);
                                                    return;
                                                }
                                                healedThumbs[entry.key] = url;
                                            });
                                            return;
                                        }
                                        thumbFailed[entry.key] = true;
                                    }}
                                />
                            {:else}
                                <span
                                    class="absolute inset-0 flex items-center justify-center bg-zam-backgroundTertiary text-zam-textMuted"
                                >
                                    {#if media.kind === "video"}
                                        <Film class="w-6 h-6" />
                                    {:else}
                                        <ImageIcon class="w-6 h-6" />
                                    {/if}
                                </span>
                            {/if}
                            {#if media.kind === "video"}
                                <span
                                    class="absolute inset-0 flex items-center justify-center"
                                >
                                    <span
                                        class="w-9 h-9 rounded-full bg-black/60 flex items-center justify-center"
                                    >
                                        <Play
                                            class="w-4 h-4 text-white ms-0.5"
                                            fill="currentColor"
                                        />
                                    </span>
                                </span>
                                {#if duration}
                                    <span
                                        class="absolute bottom-1 end-1 px-1 rounded bg-black/60 text-white text-[0.625rem]"
                                        >{duration}</span
                                    >
                                {/if}
                            {/if}
                        </button>
                    {/each}
                </div>
            {/each}
        </div>
    {/if}

    {#if others.length > 0}
        <ul class="space-y-1">
            {#each others as entry (entry.key)}
                {@const media = entry.media}
                {@const sizeLabel = formatMediaSize(media.size)}
                <li
                    class="flex flex-col gap-2 p-2 rounded-lg bg-zam-backgroundSecondary max-w-sm min-w-0"
                >
                    <div class="flex items-center gap-2 min-w-0">
                        {#if media.kind === "audio"}
                            <Music
                                class="w-5 h-5 shrink-0 text-zam-textMuted"
                            />
                        {:else}
                            <FileIcon
                                class="w-5 h-5 shrink-0 text-zam-textMuted"
                            />
                        {/if}
                        <div class="min-w-0 flex-1">
                            <p class="text-sm text-zam-textPrimary truncate">
                                {media.name}
                            </p>
                            {#if sizeLabel}
                                <p class="text-xs text-zam-textMuted">
                                    {sizeLabel}
                                </p>
                            {/if}
                        </div>
                        <button
                            type="button"
                            onclick={() => download(media)}
                            aria-label={t("messageItem.galleryDownload", {
                                name: media.name,
                            })}
                            class="icon-button shrink-0 p-1.5"
                        >
                            <Download class="w-4 h-4" />
                        </button>
                    </div>
                    {#if media.kind === "audio"}
                        <GalleryAudioPlayer item={entry.raw} />
                    {/if}
                </li>
            {/each}
        </ul>
    {/if}
</div>

{#if viewerEntry}
    {#if viewerSrc !== null}
        <LazyLightbox
            src={viewerSrc}
            alt={viewerEntry.media.name}
            kind={viewerEntry.media.kind === "video" ? "video" : "image"}
            poster={viewerPoster}
            filename={viewerEntry.media.name}
            encryptedFile={viewerEntry.media.encrypted
                ? viewerEntry.media.encryptedFile
                : undefined}
            mimetype={viewerEntry.media.mimetype}
            sizeHint={viewerEntry.media.size}
            onClose={() => (viewerIndex = null)}
            onPrev={nav && nav.prevIndex !== null ? () => step(-1) : undefined}
            onNext={nav && nav.nextIndex !== null ? () => step(1) : undefined}
            position={galleryPositionLabel(visual.length, viewerIndex ?? -1)}
            placeholders={viewerStandIn(viewerEntry).placeholders}
            dims={viewerStandIn(viewerEntry).dims}
            neighbours={viewerNeighbours}
        />
    {/if}
{/if}

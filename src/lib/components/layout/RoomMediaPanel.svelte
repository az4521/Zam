<script lang="ts">
    import { t } from "$lib/i18n";
    import { Image as ImageIcon, MessageSquare, Puzzle } from "lucide-svelte";
    import {
        currentImageLimits,
        settingsState,
        setHideWidgetLaunchesInMedia,
    } from "$lib/stores/settings.svelte";
    import { untrack } from "svelte";
    import type { Room } from "matrix-js-sdk";
    import {
        fetchRoomMediaPage,
        getIndexedMedia,
        isEventIndexActive,
        fetchDecryptedAttachmentBlob,
        saveAttachment,
        prefetchJump,
        mxcToHttp,
        type RoomMediaPage,
    } from "$lib/matrix/client";
    import {
        fetchDecryptedAttachment,
        fetchDecryptedAttachmentFromPrefix,
        fetchThumbnailPrefix,
    } from "$lib/matrix/media";
    import {
        decryptedBlobs,
        type HeldBlob,
    } from "$lib/utils/decryptedBlobCache";
    import { createPanelTileImage } from "$lib/utils/tileImage";
    import { jumpIntent } from "$lib/utils/jumpIntent";
    import { saveErrorText } from "$lib/utils/saveFile";
    import { fullImage, type FullImageSource } from "$lib/actions/fullImage";
    import { onceNear } from "$lib/actions/cancelOffscreenImage";
    import { scrollParent } from "$lib/actions/unloadOffscreen";
    import { aheadMargin, mayAutoLoad } from "$lib/utils/loadAhead";
    import { isMeteredConnection } from "$lib/utils/networkMetered";
    import { observeShared } from "$lib/utils/sharedIntersection";
    import {
        mergeMediaPages,
        splitMediaItems,
        formatMediaSize,
        formatMediaDuration,
        mediaThumbnailMxc,
        mediaTileSource,
        imageTooLargeForTile,
        mediaViewerItem,
        mediaItemKey,
        withoutWidgetLaunches,
        type RoomMediaItem,
    } from "$lib/utils/roomMedia";
    import { galleryPositionLabel } from "$lib/utils/mediaGallery";
    import { interfaceState } from "$lib/stores/interface.svelte";
    import { showErrorToast } from "$lib/stores/toasts.svelte";
    import LazyLightbox from "$lib/components/ui/LazyLightbox.svelte";
    import Portal from "$lib/components/ui/Portal.svelte";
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
        room: Room;
        onClose: () => void;
        /** Shows a message in the timeline (MessageArea's scrollToMessage). */
        onJumpTo: (eventId: string) => void;
    }

    let { room, onClose, onJumpTo }: Props = $props();

    let items = $state<RoomMediaItem[]>([]);
    let nextToken = $state<string | null>(null);
    let loading = $state(true);
    let loadingMore = $state(false);
    let error = $state<string | null>(null);
    // Kept apart from `error`: a failed "Load more" must NOT replace an already
    // populated grid with the full-panel error branch (and its "Try again",
    // which re-fetches from scratch). Shown as an inline strip instead.
    let loadMoreError = $state<string | null>(null);
    let exhausted = $state(false);
    let tab = $state<"media" | "files">("media");
    let viewerIndex = $state<number | null>(null);
    // Event ids whose tile thumbnail 404'd or otherwise failed to decode. Most
    // videos carry no info.thumbnail_url and most servers cannot thumbnail a
    // video, so this is the ORDINARY path for them, not an error case: the tile
    // swaps to a placeholder instead of showing a broken-image glyph.
    let thumbFailed = $state<Record<string, boolean>>({});
    let thumbUseFull = $state<Record<string, boolean>>({});
    // Decrypted encrypted thumbnails, keyed by mediaItemKey.
    let decryptedThumbs = $state<Record<string, string>>({});
    let healedThumbs = $state<Record<string, string>>({});
    // Decrypted full image for the viewer and its neighbours, keyed by
    // mediaItemKey. Each URL is held in `heldFull` from the shared cache.
    let decryptedFull = $state<Record<string, string>>({});
    const prefetchPending = new Set<string>();
    // Encrypted tiles that have come near the viewport: only these decrypt.
    let nearIds = $state<Record<string, boolean>>({});
    // The holds on full images, by item key (see decryptedBlobCache.ts).
    const heldFull = new Map<string, HeldBlob>();
    // The items the viewer shows or steps to. A decrypt that lands for any
    // other item lets go of it at once.
    let liveIds = new Set<string>();

    // Every count, grid and empty state below reads the visible set, so
    // hiding widget invites shrinks them all at once.
    const split = $derived(splitMediaItems(visibleItems(items)));
    const visible = $derived(tab === "media" ? split.visual : split.files);
    const hasMore = $derived(!exhausted);

    // "…in this room yet." would assert something the Load-more button directly
    // beneath it contradicts, so only claim it once history is exhausted.
    const emptyMessage = $derived(
        hasMore
            ? tab === "media"
                ? t("roomMediaPanel.noMediaFoundInTheLast")
                : t("roomMediaPanel.noFilesFoundInTheLast")
            : tab === "media"
              ? t("roomMediaPanel.noImagesOrVideosInThis")
              : t("roomMediaPanel.noFilesInThisRoomYet"),
    );

    // Everything in the Media tab is viewable: the Lightbox renders an image or
    // a native player depending on `kind`, so prev/next steps across a mixed
    // image/video set in the order the grid shows them.
    const gallery = $derived(split.visual);

    // Each load keeps paging until the open tab gained about a screenful (a
    // 3-wide grid, 8 rows) or history runs out. Stopping at the first page
    // with anything in it showed one or two tiles per click: in an encrypted
    // room a page is 100 messages of any kind, and media is a few of them.
    // Capped so a media-less room cannot spin forever on one load.
    const FILL_TARGET = 24;
    const MAX_PAGES_PER_LOAD = 10;

    // Identifies the pull that currently owns the panel's state. A plain `let`,
    // deliberately NOT $state: pull() both reads and increments it, and pull()
    // is called from the room-change $effect, so a reactive read there would
    // register a dependency that pull's own `++` immediately invalidates.
    let pullGen = 0;

    // What limits the loads that start on their own (see mayAutoLoad).
    let lastGain = $state<number | null>(null);
    let autoSinceScroll = $state(0);
    function resetAutoLoad(): void {
        lastGain = null;
        autoSinceScroll = 0;
    }
    // Only scrolling down counts. The browser moves the list up by itself when
    // a shorter tab replaces a longer one.
    let lastScrollTop = 0;
    function onPanelScroll(e: Event & { currentTarget: HTMLElement }): void {
        const top = e.currentTarget.scrollTop;
        if (top > lastScrollTop && autoSinceScroll !== 0) autoSinceScroll = 0;
        lastScrollTop = top;
    }

    async function pull(reset: boolean): Promise<void> {
        const gen = ++pullGen;
        loadMoreError = null;
        if (reset) {
            resetAutoLoad();
            items = [];
            nextToken = null;
            exhausted = false;
            error = null;
            // A viewer left open over the old room's images would otherwise
            // re-mount on whatever lands at that index next.
            viewerIndex = null;
            thumbFailed = {};
            thumbUseFull = {};
            releaseDecryptedBlobs();
            loading = true;
        } else {
            loadingMore = true;
        }
        const roomId = room.roomId;
        try {
            // Encrypted room with the on-device index: show what it holds at
            // once, then page the server only from where its crawler stopped.
            if (
                reset &&
                isEventIndexActive() &&
                room.hasEncryptionStateEvent()
            ) {
                const indexed = await getIndexedMedia(roomId);
                if (gen !== pullGen || room.roomId !== roomId) return;
                items = mergeMediaPages(items, indexed.items);
                if (indexed.complete) {
                    exhausted = true;
                    return;
                }
                if (indexed.resumeFrom !== null) {
                    nextToken = indexed.resumeFrom;
                    if (tabCount() >= FILL_TARGET) return;
                    reset = false;
                }
            }
            const startTab = tab;
            const startCount = tabCount();
            for (let page = 0; page < MAX_PAGES_PER_LOAD; page++) {
                const res: RoomMediaPage = await fetchRoomMediaPage(
                    roomId,
                    reset && page === 0 ? null : nextToken,
                );
                // Superseded while awaiting — the panel lives in a shared
                // sidebar slot, so a room switch REPLACES the prop instead of
                // remounting us, and an A→B→A switch leaves roomId equal. Only
                // the generation counter reliably says "someone else owns the
                // state now"; bail without touching any of it.
                if (gen !== pullGen || room.roomId !== roomId) return;
                items = mergeMediaPages(items, res.items);
                nextToken = res.nextToken;
                if (res.nextToken === null) {
                    exhausted = true;
                    break;
                }
                // Count what landed in the tab being looked at: duplicates and
                // the other tab's items don't fill the screen.
                if (tabCount() - startCount >= FILL_TARGET) break;
            }
            // The counts of two tabs do not compare.
            lastGain = tab === startTab ? tabCount() - startCount : null;
        } catch (e) {
            // SDK errors read like `MatrixError: [403] …` — log the real one,
            // show the user something they can act on.
            console.error("Failed to load room media", e);
            if (gen === pullGen) {
                if (reset) error = t("roomMediaPanel.couldNotLoadMedia");
                else loadMoreError = t("roomMediaPanel.couldNotLoadMoreMedia");
            }
        } finally {
            // Never clear a flag a newer pull set: the guard above `return`s
            // through this block, and without the check a late response from
            // the previous room would drop the current room's spinner.
            if (gen === pullGen) {
                loading = false;
                loadingMore = false;
            }
        }
    }

    /** The items the panel shows: widget launches dropped when the user has
     *  hidden them. Reads the setting, so call it inside a $derived or untracked
     *  code path. */
    function visibleItems(list: RoomMediaItem[]): RoomMediaItem[] {
        return settingsState.hideWidgetLaunchesInMedia
            ? withoutWidgetLaunches(list)
            : list;
    }

    function tabCount(): number {
        const s = splitMediaItems(visibleItems(items));
        return (tab === "media" ? s.visual : s.files).length;
    }

    function showTab(next: typeof tab): void {
        if (tab === next) return;
        tab = next;
        resetAutoLoad();
    }

    // Load more on its own while the end of the list is still below the view.
    // An observer reports only changes, and after a load the end is often still
    // near: the effect runs again after every load, and the new observer starts
    // with the state it finds. Without IntersectionObserver the button remains.
    let loadMoreEl = $state<HTMLElement | null>(null);
    $effect(() => {
        const el = loadMoreEl;
        const allowed = mayAutoLoad({
            hasMore,
            loading: loading || loadingMore,
            failed: !!loadMoreError,
            lastGain,
            autoSinceScroll,
        });
        if (!el || !allowed || typeof IntersectionObserver !== "function")
            return;
        const margin = aheadMargin(isMeteredConnection());
        return observeShared(el, scrollParent(el), margin, (entry) => {
            untrack(() => {
                // A second report can arrive before this effect has stopped it.
                if (!entry.isIntersecting || loadingMore) return;
                autoSinceScroll++;
                void pull(false);
            });
        });
    });

    // Reload from scratch whenever the panel is pointed at a different room.
    // `room.roomId` is read OUTSIDE untrack so the prop is the effect's one and
    // only dependency; pull() is untracked because it writes items/nextToken/
    // loading/exhausted synchronously and calls into the SDK boundary, and a
    // dependency picked up in there would make those writes re-enter the effect
    // (effect_update_depth_exceeded).
    $effect(() => {
        void room.roomId;
        untrack(() => {
            void pull(true);
        });
    });

    function openViewer(item: RoomMediaItem): void {
        const key = mediaItemKey(item);
        const index = gallery.findIndex((i) => mediaItemKey(i) === key);
        if (index === -1) return;
        viewerIndex = index;
    }

    /** Shows the message an item was sent in. On a phone the panel covers the
     *  chat, so it closes; on desktop it stays open beside it. */
    function jumpTo(item: RoomMediaItem): void {
        viewerIndex = null;
        onJumpTo(item.eventId);
        if (interfaceState.isMobile) onClose();
    }

    function step(delta: number): void {
        if (viewerIndex === null) return;
        const next = viewerIndex + delta;
        if (next < 0 || next >= gallery.length) return;
        viewerIndex = next;
    }

    function tileOriginal(media: RoomMediaItem): FullImageSource | null {
        if (media.kind !== "image") return null;
        const name = media.name;
        if (media.encrypted && media.encryptedFile) {
            const done = decryptedFull[mediaItemKey(media)];
            if (done && !isSvg(media.mimetype, name)) {
                return { kind: "url", url: done, name };
            }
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

    async function download(item: RoomMediaItem, quiet = false): Promise<void> {
        try {
            await saveAttachment(
                item.encrypted && item.encryptedFile
                    ? item.encryptedFile
                    : mxcToHttp(item.url)!,
                item.name,
                { quiet, mime: item.mimetype || undefined },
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

    // Blob URLs this panel makes for its tiles are released together when the
    // panel switches room or unmounts. Bumping `blobGen` (a plain let, never
    // reactive) orphans any decrypt still in flight: its result is released
    // instead of written into the new room's maps. Full images are held from
    // the shared decryptedBlobs cache, which keeps them warm for the next view.
    let blobGen = 0;
    let tileAbort = new AbortController();
    // Ciphertext URLs of full images this panel put in the shared cache only to
    // cut tiles. Dropped when the panel goes, unless someone else wanted them.
    const tileOnly = new Set<string>();
    const thumbPending = new Set<string>();
    const healTried = new Set<string>();
    function releaseDecryptedBlobs(): void {
        blobGen++;
        tileAbort.abort();
        tileAbort = new AbortController();
        thumbPending.clear();
        prefetchPending.clear();
        healTried.clear();
        for (const url of Object.values(decryptedThumbs))
            URL.revokeObjectURL(url);
        for (const url of Object.values(healedThumbs)) URL.revokeObjectURL(url);
        for (const held of heldFull.values()) held.release();
        heldFull.clear();
        for (const url of tileOnly) decryptedBlobs.drop(url);
        tileOnly.clear();
        liveIds = new Set();
        nearIds = {};
        decryptedThumbs = {};
        healedThumbs = {};
        decryptedFull = {};
    }
    $effect(() => () => {
        releaseDecryptedBlobs();
        // Stop a load still paging once the panel has closed.
        pullGen++;
    });

    /** Marks an encrypted tile as near the view, which lets it decrypt. Once
     *  near it stays marked: a tile is a small copy, not the full file. */
    function nearViewport(node: HTMLElement, id: string) {
        const destroy = onceNear(
            node,
            () => (nearIds[id] = true),
            aheadMargin(isMeteredConnection()),
        );
        return { destroy };
    }

    /** The decrypted full image of an encrypted item: held from the shared
     *  cache when it is there, else decrypted now and cached. The caller owns
     *  the hold and must release it or keep it (keepFull). */
    function heldFullOf(media: RoomMediaItem): Promise<HeldBlob> {
        const file = media.encryptedFile!;
        const hit = decryptedBlobs.get(file.url);
        if (hit) return Promise.resolve(hit);
        return fullBlobOf(media).then((blob) =>
            decryptedBlobs.hold(file.url, blob),
        );
    }

    /** The decrypted prefix thumbnail of an item (thumbnailPrefix.ts): the whole
     *  thumbnail for decoding, and the shared prefix for the resume. Null when it
     *  has none, or it does not check out as the declared shape. */
    function prefixOf(
        media: RoomMediaItem,
    ): Promise<{ thumb: Uint8Array; prefix: Uint8Array } | null> {
        const thumb = media.encryptedThumbnailFile;
        if (!media.thumbnailPrefix || !thumb) return Promise.resolve(null);
        return fetchThumbnailPrefix(
            { thumbnail_file: thumb },
            media.thumbnailPrefix,
        ).catch(() => null);
    }

    /** The full image of an encrypted item, fetched from where its prefix
     *  thumbnail ends when it has one. */
    async function fullBlobOf(media: RoomMediaItem): Promise<Blob> {
        const file = media.encryptedFile!;
        const got = await prefixOf(media);
        if (got) {
            return fetchDecryptedAttachmentFromPrefix(
                file,
                got.prefix,
                media.mimetype ?? undefined,
                { expectedSize: media.size },
            );
        }
        return fetchDecryptedAttachment(file, media.mimetype ?? undefined, {
            expectedSize: media.size,
        });
    }

    /** A blob URL for an encrypted tile, owned by the caller. An image sent with
     *  a thumbnail decrypts that thumbnail; one sent without gets a tile cut from
     *  its full image, so the grid never holds a full-size decode. A video uses
     *  its thumbnail_file (never the video itself; see mediaTileSource). */
    async function tileUrlOf(media: RoomMediaItem): Promise<string> {
        const { signal } = tileAbort;
        // A prefix thumbnail is the top of a full-size JPEG: cut it down to a
        // tile, never show it as it is. The tile decodes the whole thumbnail.
        const got =
            media.kind === "image" && media.thumbnailPrefix
                ? await prefixOf(media)
                : null;
        if (got) {
            const blob = new Blob([got.thumb as BlobPart], {
                type: "image/jpeg",
            });
            const tile =
                (await createPanelTileImage(blob, signal).catch(() => null)) ??
                blob;
            return URL.createObjectURL(tile);
        }
        if (
            media.kind === "image" &&
            !imageTooLargeForTile(media, currentImageLimits()) &&
            (!media.encryptedThumbnailFile || media.thumbnailPrefix)
        ) {
            const url = media.encryptedFile!.url;
            const cached = decryptedBlobs.has(url);
            const held = await heldFullOf(media);
            // A full image this panel cached only to cut the tile goes with the
            // panel. If the panel closed during the decrypt, drop it now.
            if (!cached) {
                if (signal.aborted) decryptedBlobs.drop(url);
                else tileOnly.add(url);
            }
            try {
                const tile =
                    (await createPanelTileImage(held.blob, signal)) ??
                    held.blob;
                return URL.createObjectURL(tile);
            } finally {
                held.release();
            }
        }
        const source = mediaTileSource(media, currentImageLimits());
        if (source?.kind !== "encrypted") throw new Error("no encrypted tile");
        return fetchDecryptedAttachmentBlob(
            source.file,
            source.mimetype ?? undefined,
        );
    }

    // Decrypt each encrypted tile once, and only once it is near the viewport.
    // Re-runs as tiles scroll in and on "Load more"; skips anything already
    // decrypted or in flight.
    $effect(() => {
        const wanted = split.visual.filter(
            (m) =>
                !!nearIds[mediaItemKey(m)] &&
                !!m.encrypted &&
                mediaTileSource(m, currentImageLimits())?.kind === "encrypted",
        );
        untrack(() => {
            const gen = blobGen;
            for (const media of wanted) {
                const id = mediaItemKey(media);
                if (
                    decryptedThumbs[id] ||
                    thumbPending.has(id) ||
                    thumbFailed[id]
                )
                    continue;
                thumbPending.add(id);
                tileUrlOf(media)
                    .then((url) => {
                        if (gen !== blobGen) {
                            URL.revokeObjectURL(url);
                            return;
                        }
                        decryptedThumbs[id] = url;
                    })
                    .catch(() => {
                        if (gen === blobGen) thumbFailed[id] = true;
                    })
                    .finally(() => {
                        if (gen === blobGen) thumbPending.delete(id);
                    });
            }
        });
    });

    /** Keeps a decrypted full image for the viewer or a neighbour, or lets go of
     *  it when nothing wants it any more (stale, or not on screen). */
    function keepFull(id: string, gen: number, held: HeldBlob): void {
        if (gen !== blobGen || !liveIds.has(id)) {
            held.release();
            return;
        }
        const have = heldFull.get(id);
        if (have) held.release();
        else heldFull.set(id, held);
        decryptedFull[id] = (have ?? held).url;
    }

    // Decrypt the full image when the viewer opens on an encrypted image. Until
    // it lands the viewer shows the tile as its stand-in (see the template).
    $effect(() => {
        if (viewerIndex === null) return;
        const item = gallery[viewerIndex];
        if (!item || !item.encrypted || !item.encryptedFile) return;
        // An encrypted video is decrypted by the viewer itself, which can
        // start playing while it is still downloading.
        if (item.kind === "video") return;
        const id = mediaItemKey(item);
        if (untrack(() => decryptedFull[id])) return;
        const gen = blobGen;
        heldFullOf(item)
            .then((held) => keepFull(id, gen, held))
            .catch(() => {
                /* the stand-in stays up; nothing else to show */
            });
    });

    // Decrypt the encrypted images either side of the viewed one, so a swipe
    // lands on a loaded image, and let go of every full image that is no longer
    // the viewed one or a neighbour. Closing the viewer keeps none of them.
    $effect(() => {
        const idx = viewerIndex;
        const current = idx === null ? null : gallery[idx];
        const near =
            idx === null
                ? []
                : [gallery[idx - 1], gallery[idx + 1]].filter(
                      (m): m is RoomMediaItem => !!m,
                  );
        const wanted = near.filter(
            (m) => m.kind === "image" && !!m.encrypted && !!m.encryptedFile,
        );
        untrack(() => {
            const keep = new Set(
                [current, ...near]
                    .filter((m): m is RoomMediaItem => !!m)
                    .map((m) => mediaItemKey(m)),
            );
            liveIds = keep;
            for (const [id, held] of heldFull) {
                if (keep.has(id)) continue;
                held.release();
                heldFull.delete(id);
            }
            for (const id of Object.keys(decryptedFull))
                if (!keep.has(id)) delete decryptedFull[id];
            const gen = blobGen;
            for (const media of wanted) {
                const id = mediaItemKey(media);
                if (decryptedFull[id] || prefetchPending.has(id)) continue;
                prefetchPending.add(id);
                heldFullOf(media)
                    .then((held) => keepFull(id, gen, held))
                    .catch(() => {
                        /* a failed prefetch just means no warm copy */
                    })
                    .finally(() => {
                        if (gen === blobGen) prefetchPending.delete(id);
                    });
            }
        });
    });

    /** The tile thumbnail the grid shows for an item: the same URL, so the
     *  viewer's stand-in comes from the browser cache. */
    function tileThumb(item: RoomMediaItem): string | null {
        const id = mediaItemKey(item);
        if (thumbFailed[id]) return null;
        if (healedThumbs[id]) return healedThumbs[id];
        if (item.encrypted) return decryptedThumbs[id] ?? null;
        const mxc = mediaThumbnailMxc(item);
        if (
            item.kind === "image" &&
            (thumbUseFull[id] ||
                shouldSkipServerThumbnail(item.mimetype, item.name))
        ) {
            // Too big to decode for a tile: the sender's thumbnail, if any.
            if (imageTooLargeForTile(item, currentImageLimits()))
                return item.thumbnailUrl ? mxcToHttp(item.thumbnailUrl) : null;
            return mxcToHttp(mxc);
        }
        return mxcToHttp(mxc, 160, 160);
    }

    /** The viewer's stand-in for an item. The grid tile is a 160px crop, which
     *  stretched over the viewer's box looks wrong, so a server thumbnail is
     *  asked for at viewer size and scaled, as the timeline gallery does. */
    function viewerThumb(item: RoomMediaItem): string | null {
        const id = mediaItemKey(item);
        if (thumbFailed[id] || healedThumbs[id] || item.encrypted)
            return tileThumb(item);
        if (
            item.kind === "image" &&
            (thumbUseFull[id] ||
                shouldSkipServerThumbnail(item.mimetype, item.name))
        )
            return tileThumb(item);
        return mxcToHttp(mediaThumbnailMxc(item), 800, 600, "scale");
    }

    /** The item's sent size, so the viewer lays out its box (and a swipe's
     *  neighbour) before the full image has loaded. */
    function dimsOf(item: RoomMediaItem) {
        return item.w !== undefined && item.h !== undefined
            ? { w: item.w, h: item.h }
            : null;
    }

    /** A swipe neighbour: its full src ("" while not ready, or for a video,
     *  which the viewer does not preload), its stand-in and size. */
    function neighbourOf(item: RoomMediaItem | undefined) {
        if (!item) return null;
        const id = mediaItemKey(item);
        const src =
            item.kind !== "image"
                ? ""
                : item.encrypted
                  ? (decryptedFull[id] ?? "")
                  : (mxcToHttp(item.url) ?? "");
        return { src, placeholders: [viewerThumb(item)], dims: dimsOf(item) };
    }

    // Warm the neighbours' stand-ins too: a swipe shows the neighbour's
    // stand-in under its full image, and an unwarmed one is a blank box.
    $effect(() => {
        const n = viewerNeighbours;
        const urls = [
            n?.prev?.placeholders[0],
            n?.next?.placeholders[0],
        ].filter((u): u is string => !!u && !u.startsWith("blob:"));
        const warm = urls.map((u) => {
            const img = new Image();
            img.src = u;
            return img;
        });
        return () => {
            for (const img of warm) img.src = "";
        };
    });

    const viewerNeighbours = $derived(
        viewerIndex === null
            ? undefined
            : {
                  prev: neighbourOf(gallery[viewerIndex - 1]),
                  next: neighbourOf(gallery[viewerIndex + 1]),
              },
    );
</script>

<div
    class="{interfaceState.isMobile
        ? ''
        : 'w-72'} h-full flex flex-col bg-zam-backgroundSecondary border-l border-zam-divider"
>
    <div
        class="h-12 flex items-center gap-2 px-4 py-3 border-b border-zam-divider flex-shrink-0"
    >
        <h3
            class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide flex-1"
        >
            {t("roomMediaPanel.media")}
        </h3>
        <button
            onclick={onClose}
            class="icon-button p-1 -m-1"
            title={t("common.close")}
            aria-label={t("roomMediaPanel.closeMediaPanel")}
        >
            <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"
                ><path
                    d="M18.3 5.71 12 12.01l-6.3-6.3-1.42 1.42 6.3 6.3-6.3 6.3 1.42 1.42 6.3-6.3 6.3 6.3 1.42-1.42-6.3-6.3 6.3-6.3z"
                /></svg
            >
        </button>
    </div>

    <div
        class="flex items-center gap-1 px-2 py-2 border-b border-zam-divider flex-shrink-0"
    >
        <div class="flex flex-1 items-center gap-1" role="tablist">
            <button
                id="room-media-tab-media"
                role="tab"
                aria-selected={tab === "media"}
                aria-controls="room-media-tabpanel"
                onclick={() => showTab("media")}
                class="flex-1 py-1 text-xs rounded transition-colors {tab ===
                'media'
                    ? 'bg-zam-messageHover text-zam-textPrimary'
                    : 'text-zam-textMuted hover:text-zam-textPrimary'}"
            >
                {t("roomMediaPanel.media2", {
                    length: split.visual.length,
                    value: hasMore ? "+" : "",
                })}
            </button>
            <button
                id="room-media-tab-files"
                role="tab"
                aria-selected={tab === "files"}
                aria-controls="room-media-tabpanel"
                onclick={() => showTab("files")}
                class="flex-1 py-1 text-xs rounded transition-colors {tab ===
                'files'
                    ? 'bg-zam-messageHover text-zam-textPrimary'
                    : 'text-zam-textMuted hover:text-zam-textPrimary'}"
            >
                {t("roomMediaPanel.files", {
                    length: split.files.length,
                    value: hasMore ? "+" : "",
                })}
            </button>
        </div>
        <button
            type="button"
            onclick={() =>
                setHideWidgetLaunchesInMedia(
                    !settingsState.hideWidgetLaunchesInMedia,
                )}
            aria-pressed={settingsState.hideWidgetLaunchesInMedia}
            title={settingsState.hideWidgetLaunchesInMedia
                ? t("roomMediaPanel.showWidgetInvites")
                : t("roomMediaPanel.hideWidgetInvites")}
            aria-label={settingsState.hideWidgetLaunchesInMedia
                ? t("roomMediaPanel.showWidgetInvites")
                : t("roomMediaPanel.hideWidgetInvites")}
            class="flex-shrink-0 p-1 rounded transition-colors {settingsState.hideWidgetLaunchesInMedia
                ? 'bg-zam-messageHover text-zam-textPrimary'
                : 'text-zam-textMuted hover:text-zam-textPrimary'}"
        >
            <Puzzle class="w-4 h-4" />
        </button>
    </div>

    <div
        id="room-media-tabpanel"
        role="tabpanel"
        aria-labelledby={tab === "media"
            ? "room-media-tab-media"
            : "room-media-tab-files"}
        onscroll={onPanelScroll}
        class="flex-1 overflow-y-auto"
    >
        {#if loading}
            <div class="flex justify-center mt-8">
                <div
                    class="w-5 h-5 border-2 border-zam-accent border-t-transparent rounded-full animate-spin"
                ></div>
            </div>
        {:else if error}
            <p class="text-sm text-zam-danger text-center mt-8 px-4">
                {error}
            </p>
            <div class="px-2 pt-2">
                <button
                    onclick={() => pull(true)}
                    class="w-full py-1.5 text-xs text-zam-accent hover:underline disabled:opacity-50"
                >
                    {t("roomMediaPanel.tryAgain")}
                </button>
            </div>
        {:else if visible.length === 0}
            <p class="text-sm text-zam-textMuted text-center mt-8 px-4">
                {emptyMessage}
            </p>
        {:else if tab === "media"}
            <div class="grid grid-cols-3 gap-1 p-2">
                {#each split.visual as media (mediaItemKey(media))}
                    {@const thumb = tileThumb(media)}
                    {@const duration = formatMediaDuration(media.durationMs)}
                    <div class="relative group">
                        <button
                            onclick={() => openViewer(media)}
                            use:nearViewport={mediaItemKey(media)}
                            class="relative block w-full aspect-square rounded overflow-hidden bg-zam-background hover:opacity-80 transition-opacity"
                            title={media.kind === "video"
                                ? t("roomMediaPanel.play", { name: media.name })
                                : media.name}
                        >
                            {#if thumb}
                                <!-- Decrypted or unencrypted thumbnail -->
                                <img
                                    src={thumb}
                                    alt={media.name}
                                    loading="lazy"
                                    use:fullImage={() => tileOriginal(media)}
                                    data-own-retry
                                    class="w-full h-full object-cover"
                                    onerror={() => {
                                        const id = mediaItemKey(media);
                                        if (
                                            !media.encrypted &&
                                            media.kind === "image" &&
                                            !thumbUseFull[id] &&
                                            !shouldSkipServerThumbnail(
                                                media.mimetype,
                                                media.name,
                                            )
                                        ) {
                                            thumbUseFull[id] = true;
                                            return;
                                        }
                                        if (!healTried.has(id) && thumb) {
                                            healTried.add(id);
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
                                                        thumbFailed[id] = true;
                                                    return;
                                                }
                                                if (gen !== blobGen) {
                                                    URL.revokeObjectURL(url);
                                                    return;
                                                }
                                                healedThumbs[id] = url;
                                            });
                                            return;
                                        }
                                        thumbFailed[id] = true;
                                    }}
                                />
                            {:else if media.kind === "video"}
                                <!-- Nothing to show: a flat tile that lets the play
                                 badge below carry the meaning on its own. -->
                                <div
                                    class="w-full h-full bg-zam-backgroundTertiary"
                                ></div>
                            {:else if media.kind === "image" && imageTooLargeForTile(media, currentImageLimits())}
                                <!-- Too big to preview (utils/oversizedImage); the
                                 viewer loads it. -->
                                <span
                                    class="w-full h-full flex items-center justify-center bg-zam-backgroundTertiary text-zam-textMuted"
                                >
                                    <ImageIcon class="w-6 h-6" />
                                </span>
                            {/if}
                            {#if media.kind === "video"}
                                <!-- Play affordance: a still tile that reads as
                                 playable, with no media element behind it. -->
                                <span
                                    class="absolute inset-0 flex items-center justify-center"
                                >
                                    <span
                                        class="w-9 h-9 rounded-full bg-black/60 flex items-center justify-center"
                                    >
                                        <svg
                                            class="w-4 h-4 text-white ms-0.5"
                                            fill="currentColor"
                                            viewBox="0 0 24 24"
                                            ><path d="M8 5v14l11-7z" /></svg
                                        >
                                    </span>
                                </span>
                                <span
                                    class="absolute bottom-1 end-1 px-1 rounded bg-black/60 text-white text-[0.625rem]"
                                    >{duration ||
                                        t("roomMediaPanel.video")}</span
                                >
                            {/if}
                        </button>
                        <!-- A sibling, not inside the tile: a button cannot hold a
                         button. Always shown on touch, on hover elsewhere. -->
                        <button
                            use:jumpIntent={() =>
                                prefetchJump(room.roomId, media.eventId)}
                            onclick={() => jumpTo(media)}
                            title={t("roomMediaPanel.jumpToMessage")}
                            aria-label={t("roomMediaPanel.jumpToMessage")}
                            class="absolute top-1 start-1 p-1 rounded bg-black/60 text-white hover:bg-black/80 transition-opacity {interfaceState.isMobile
                                ? ''
                                : 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100'}"
                        >
                            <MessageSquare class="w-3.5 h-3.5" />
                        </button>
                    </div>
                {/each}
            </div>
        {:else}
            <div class="p-2 space-y-1">
                {#each split.files as file (mediaItemKey(file))}
                    <div
                        class="flex items-center rounded hover:bg-hover transition-colors group"
                    >
                        <button
                            onclick={(e) => download(file, e.shiftKey)}
                            class="flex-1 min-w-0 text-start p-2"
                        >
                            <p
                                class="text-xs font-semibold text-zam-textPrimary truncate"
                            >
                                {file.name}
                            </p>
                            <p class="text-xs text-zam-textMuted">
                                {formatMediaSize(file.size) ||
                                    (file.kind === "audio"
                                        ? t("roomMediaPanel.audio")
                                        : t("roomMediaPanel.file"))}
                            </p>
                        </button>
                        <button
                            use:jumpIntent={() =>
                                prefetchJump(room.roomId, file.eventId)}
                            onclick={() => jumpTo(file)}
                            title={t("roomMediaPanel.jumpToMessage")}
                            aria-label={t("roomMediaPanel.jumpToMessage")}
                            class="icon-button p-2 me-1 transition-opacity {interfaceState.isMobile
                                ? ''
                                : 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100'}"
                        >
                            <MessageSquare class="w-4 h-4" />
                        </button>
                    </div>
                {/each}
            </div>
        {/if}

        {#if loadMoreError}
            <!-- Inline, not the full-panel error branch: whatever already
                 loaded stays on screen and "Load more" can simply be retried. -->
            <p class="text-xs text-zam-danger text-center px-2 pb-1">
                {loadMoreError}
            </p>
        {/if}

        {#if !loading && !error && hasMore}
            <div class="px-2 pb-2" bind:this={loadMoreEl}>
                <button
                    onclick={() => pull(false)}
                    disabled={loadingMore}
                    class="w-full py-1.5 text-xs text-zam-accent hover:underline disabled:opacity-50"
                >
                    {loadingMore ? t("common.loading") : t("common.loadMore")}
                </button>
            </div>
        {/if}
    </div>
</div>

{#if viewerIndex !== null && gallery[viewerIndex]}
    <!-- Portalled to <body>: on mobile this panel lives in a transformed
         drawer, which would make the viewer's fixed inset-0 cover only the
         drawer instead of the whole screen. -->
    <Portal>
        {@const item = gallery[viewerIndex]}
        {@const view = mediaViewerItem(item, {
            // An encrypted item resolves only once decrypted: its mxc holds
            // ciphertext, which the viewer would download and fail to show. Until
            // then "" (not null, which would drop the viewer): the tile stands in.
            full: (mxc) =>
                item.encrypted && item.kind !== "video"
                    ? (decryptedFull[mediaItemKey(item)] ?? "")
                    : mxcToHttp(mxc),
            // "scale" rather than the default crop: a poster must match the video's
            // own aspect ratio or the player letterboxes a distorted still.
            poster: (mxc) =>
                item.encrypted && decryptedThumbs[mediaItemKey(item)]
                    ? decryptedThumbs[mediaItemKey(item)]
                    : mxcToHttp(mxc, 800, 600, "scale"),
        })}
        {#if view}
            <!-- Shown at once: an encrypted image's src is "" until its full copy
             has decrypted, and the tile stands in behind it (placeholders). -->
            <LazyLightbox
                src={view.src}
                alt={view.filename}
                kind={view.kind}
                poster={item.encrypted
                    ? // An encrypted video has no thumbnail_url, so mediaViewerItem
                      // never asks for one: use the decrypted thumbnail_file tile.
                      view.kind === "video"
                        ? (decryptedThumbs[mediaItemKey(item)] ?? null)
                        : null
                    : view.poster}
                filename={view.filename}
                encryptedFile={item.encrypted ? item.encryptedFile : undefined}
                mimetype={item.mimetype}
                sizeHint={item.size}
                onClose={() => (viewerIndex = null)}
                onJumpToMessage={() => jumpTo(item)}
                onJumpIntent={() => prefetchJump(room.roomId, item.eventId)}
                onPrev={viewerIndex > 0 ? () => step(-1) : undefined}
                onNext={viewerIndex < gallery.length - 1
                    ? () => step(1)
                    : undefined}
                position={galleryPositionLabel(
                    gallery.length,
                    viewerIndex,
                    hasMore,
                )}
                placeholders={[viewerThumb(item)]}
                dims={dimsOf(item)}
                loop={item.gif}
                silent={item.gif}
                neighbours={viewerNeighbours}
            />
        {:else}
            <!-- mediaViewerItem resolved to nothing (bad mxc / signed-out media
             endpoint): without this branch the tile click set viewerIndex but
             nothing rendered, so the click looked dead. Show a dismissable
             notice instead of silently no-op'ing. -->
            <div
                class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
                role="dialog"
                aria-modal="true"
                aria-label={t("roomMediaPanel.mediaCouldNotBeLoaded")}
            >
                <div
                    class="bg-zam-backgroundSecondary rounded-lg p-6 max-w-sm text-center shadow-lg"
                >
                    <p class="text-sm text-zam-textPrimary mb-4">
                        {t("roomMediaPanel.couldNotLoadThisMedia")}
                    </p>
                    <button
                        onclick={() => (viewerIndex = null)}
                        class="px-4 py-1.5 text-sm rounded bg-zam-accent text-white hover:bg-zam-accentHover"
                    >
                        {t("common.close")}
                    </button>
                </div>
            </div>
        {/if}
    </Portal>
{/if}

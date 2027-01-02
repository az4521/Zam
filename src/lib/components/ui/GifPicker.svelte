<script lang="ts" module>
    import { SvelteMap, SvelteSet } from "svelte/reactivity";
    import { fetchKlipyEmbed, type KlipyEmbed } from "$lib/utils/klipy";
    import { localEmbed } from "$lib/utils/gifEmbed";
    import { directTile, wantsDirectTile } from "$lib/utils/gifPickerMedia";

    /** GIF-site favourites whose link preview was already fetched again this
     *  session (see refreshStaleFavourites), refreshed or not. */
    const refreshedFavouriteLinks = new Set<string>();
    /** KLIPY page favourites' media from KLIPY's API, by link (null: none). */
    const klipyTiles = new SvelteMap<string, KlipyEmbed | null>();
    /** Favourites whose site media failed to load this session: their stored
     *  copy is shown instead. */
    const directTileFailed = new SvelteSet<string>();
    /** The grid's last measured width. A reopened picker starts from it, so its
     *  first tiles land in their final columns instead of one column that
     *  then re-flows. */
    let lastMasonryWidth = 0;
</script>

<script lang="ts">
    import LoadingMessage from "$lib/components/ui/LoadingMessage.svelte";
    import { t } from "$lib/i18n";
    import FavouriteChatMedia from "$lib/components/ui/FavouriteChatMedia.svelte";
    import {
        eventFavouriteFile,
        isHomeserverPictureUrl,
        favouriteTileUrl,
        isMatrixMediaUrl,
        mediaUrlFavouriteFile,
        parseEventFavouriteSource,
        reusableMediaOfFile,
    } from "$lib/matrix/favouriteFile";
    import {
        favouritesState,
        addFavouriteGif,
        removeFavouriteGif,
        isFavouriteGif,
        setFavouriteGifMxc,
        setFavouriteGifTags,
        unlockFavourites,
        upgradeFavouriteGifs,
        refreshFavouriteGifMedia,
        type FavouriteGif,
    } from "$lib/stores/favourites.svelte";
    import { interfaceState } from "$lib/stores/interface.svelte";
    import { setGifSite, settingsState } from "$lib/stores/settings.svelte";
    import { tenorEnabled } from "$lib/utils/tenor";
    import {
        gifSendUrl,
        type GifKind,
        type GifResult,
        type GifSite,
    } from "$lib/utils/klipy";
    import {
        gifSearchState,
        loadGifs,
        queueSearch,
        loadMore,
        loadMoreWouldTrim,
        TENOR_SOURCE,
        type GifSource,
    } from "$lib/stores/gifSearch.svelte";
    import { pluginRegistry } from "$lib/stores/plugins.svelte";
    import { normalizeProviderPage } from "$lib/plugins/pluginGifs";
    import { fetchLinkPreview } from "$lib/utils/linkPreviewFetch";
    import {
        gifSiteRefresh,
        needsGifSiteRefresh,
        type FavouriteMediaRefresh,
    } from "$lib/utils/linkPreviewFavourite";
    import { tick, untrack } from "svelte";
    import { Film, Star } from "lucide-svelte";
    import { resizeHandle } from "$lib/actions/resizeHandle";
    import { gifTileSlot, gifTileVideo } from "$lib/actions/gifTileVideo";
    import PickerPlaceholder from "$lib/components/ui/PickerPlaceholder.svelte";
    import type { PickerSearchBinding } from "$lib/utils/pickerSearch";
    import { COMPOSER_PICKER_SIZE } from "$lib/utils/pickerSize";
    import {
        favouriteAspectStyle,
        knownAspectStyle,
        learnedGifAspect,
        learnGifAspect,
    } from "$lib/utils/gifAspect.svelte";
    import { overlayActionClass } from "$lib/utils/touchTargets";
    import { scrollBehavior } from "$lib/utils/motionPreference";
    import { nearEnd } from "$lib/utils/loadAhead";
    import { isMeteredConnection } from "$lib/utils/networkMetered";
    import {
        nextActiveIndex,
        optionId,
        type NavKey,
    } from "$lib/utils/listboxNavigation";
    import { anchoredActiveIndex } from "$lib/utils/listboxAnchor";
    import { masonryColumnCount } from "$lib/utils/masonry";
    import { createColumnMemory, placeStably } from "$lib/utils/gifColumns";
    import { tileAspectRatio, tileHeightRatio } from "$lib/utils/gifTileBox";
    import { getClient } from "$lib/matrix/runtime";
    import {
        favouriteStillViews,
        forgetFavouriteStills,
        listStoredStillUrls,
        loadFavouriteStillViews,
        rememberFavouriteStill,
    } from "$lib/matrix/favouriteStillStore";
    import {
        captureStill,
        runWhenIdle,
    } from "$lib/utils/favouriteStillCapture";
    import {
        FAVOURITE_STILL_MAX_COUNT,
        staleStillUrls,
        stillCaptureAllowed,
    } from "$lib/utils/favouriteStillRules";
    import { corsModeFor } from "$lib/utils/gifCorsHosts";

    interface Props {
        onSelect: (url: string) => void;
        /** Picked a favourite that has no URL (an encrypted GIF): attach it. */
        onSelectFile?: (file: File) => void;
        onClose: () => void;
        /** Inside the phone's PickerPanel, which draws the frame, the tabs and
         *  the search field. */
        embedded?: boolean;
        search?: string;
        /** Reported to the panel's search field. */
        searchBinding?: PickerSearchBinding;
    }

    let {
        onSelect,
        onSelectFile,
        onClose,
        embedded = false,
        search = $bindable(""),
        searchBinding = $bindable(),
    }: Props = $props();

    // "gifs" is KLIPY or Tenor, by the switch under the results; `plugin:<entryId>` is a plugin's GIF provider.
    type Tab = string;

    const providerTabs = $derived.by(() => {
        void pluginRegistry.tick;
        return pluginRegistry.gifProviders.map((e) => ({
            value: `plugin:${e.entryId}`,
            label: e.value.label,
            source: {
                key: `plugin:${e.pluginId}:${e.value.id}`,
                fetch: async (query: string, page: number) =>
                    normalizeProviderPage(
                        await e.value.search(query.trim(), page),
                    ),
            } satisfies GifSource,
        }));
    });
    const providerTab = $derived(providerTabs.find((p) => p.value === tab));
    const hasTenor = tenorEnabled();
    const site = $derived(hasTenor ? settingsState.gifSite : "klipy");

    // Land on the configured tab.
    let tab = $state<Tab>(settingsState.gifDefaultTab);

    const gifSource = $derived<GifSource | undefined>(
        tab === "gifs" && site === "tenor" ? TENOR_SOURCE : providerTab?.source,
    );
    const searchPlaceholder = $derived(
        tab === "favourites"
            ? t("gifPicker.searchFavourites")
            : tab === "gifs" && site === "tenor"
              ? t("gifPicker.searchTenor")
              : t("gifPicker.searchKlipy"),
    );

    let searchEl: HTMLInputElement | undefined = $state();
    let gridEl: HTMLDivElement | undefined = $state();

    $effect(() => {
        if (!interfaceState.isTouchscreen) searchEl?.focus();
    });

    // Tab change → immediate KLIPY load. `search` is read untracked so
    // typing does NOT retrigger this effect; typing is debounced in
    // the effect below instead. This avoids a wasted request on switch.
    $effect(() => {
        const t = tab;
        void site;
        if (t === "favourites") return;
        // A provider whose plugin was disabled while its tab was open.
        if (t !== "gifs" && !providerTab) {
            tab = "gifs";
            return;
        }
        const kind: GifKind = "gifs";
        untrack(() => loadGifs(kind, search, gifSource));
    });

    // Typing is text editing, not list navigation: drop the cursor so the caret
    // gets Left/Right/Home/End back, and so the KLIPY results that land 350ms
    // later cannot inherit a selection made against the ones they replace.
    let queriedSearch = untrack(() => search);
    $effect(() => {
        const query = search;
        if (query === queriedSearch) return;
        queriedSearch = query;
        untrack(() => {
            moveCursor(-1);
            if (tab !== "favourites") queueSearch("gifs", query, gifSource);
        });
    });

    // Favourites tab: local text filter over the URL and the user's tags.
    const favourites = $derived(favouritesState.gifs);
    const visibleFavourites = $derived.by(() => {
        const q = search.trim().toLowerCase();
        if (!q) return favourites;
        return favourites.filter(
            (g) =>
                g.url.toLowerCase().includes(q) ||
                (g.tags ?? []).some((t) => t.includes(q)),
        );
    });

    // Masonry columns (see utils/masonry). Favourites round-robin so the top
    // row is always the newest few and nothing but the list itself decides
    // where a tile sits; KLIPY results carry dimensions, so they balance by
    // height, and appending a page never moves the tiles already shown.
    let masonryWidth = $state(lastMasonryWidth);
    $effect(() => {
        if (masonryWidth > 0) lastMasonryWidth = masonryWidth;
    });
    // Read synchronously as the grid mounts, before the first paint, so the
    // columns are placed for their real width. bind:clientWidth keeps it
    // current after that. Columns are not drawn until there is a width (see
    // the grids below), so no tile lands in a one-column guess first.
    function seedMasonryWidth(node: HTMLElement) {
        masonryWidth = node.clientWidth;
    }
    // The first tiles' stills load first; the rest wait their turn.
    const EAGER_STILLS = 8;
    const columnCount = $derived(masonryColumnCount(masonryWidth, 165, 4));
    // Columns persist across renders (utils/gifColumns): a tile keeps its
    // column when the list around it changes, so it is not remounted and its
    // media is not reloaded.
    const favouriteMemory = createColumnMemory();
    const resultMemory = createColumnMemory();
    // No columns until the grid is measured: a guessed single column would be
    // torn down and rebuilt in the real ones a frame later.
    const favouriteColumns = $derived(
        masonryWidth > 0
            ? placeStably(
                  visibleFavourites,
                  columnCount,
                  (g) => g.url,
                  () => 1,
                  favouriteMemory,
              )
            : [],
    );
    const resultColumns = $derived(
        masonryWidth > 0
            ? placeStably(
                  gifSearchState.items,
                  columnCount,
                  (r) => r.id,
                  (r) => tileHeightRatio(r.width, r.height),
                  resultMemory,
              )
            : [],
    );
    // Starred check per tile, without a scan of the favourites per tile.
    const favouriteUrls = $derived(new Set(favourites.map((g) => g.url)));

    // --- On-device still cache of favourites (see favouriteStillStore) -----
    // A favourite's stored still is its tile's still until its own media is
    // there. A still is captured from a tile that has already painted, once.
    const stillsPending = new Set<string>();
    // A video is tried again on later frames while its picture is blank. The
    // count is bounded, so one that can never be read stops costing anything.
    const MAX_STILL_TRIES = 16;
    const stillTries = new Map<string, number>();

    function storedStillOf(url: string): string | undefined {
        return favouriteStillViews.get(url)?.src;
    }

    /** The box of a favourite tile before its image: its own size, else the
     *  size its stored still was captured at, else "" (not known yet). */
    function knownBox(gif: FavouriteGif): string {
        const own = knownAspectStyle(gif);
        if (own) return own;
        const view = favouriteStillViews.get(gif.url);
        return view && view.width > 0 && view.height > 0
            ? `aspect-ratio: ${view.width} / ${view.height}`
            : "";
    }
    /** The same, square until the size is known. */
    function favouriteBox(gif: FavouriteGif): string {
        return knownBox(gif) || favouriteAspectStyle(gif);
    }

    function accountId(): string | null {
        return getClient()?.getUserId() ?? null;
    }

    /** Capture a favourite's still from what its tile shows. `els` are tried
     *  in order (a video's decoded frame, then its still). Runs once per
     *  favourite, when idle. Stored only if the same account is still signed
     *  in when the encode finishes, and the favourite is still starred and
     *  within the cap then. */
    function rememberStill(
        url: string,
        els: (HTMLImageElement | HTMLVideoElement)[],
        isVideo = false,
    ) {
        const account = accountId();
        if (!account || favouriteStillViews.has(url) || stillsPending.has(url))
            return;
        const tries = stillTries.get(url) ?? 0;
        if (tries >= MAX_STILL_TRIES) return;
        stillTries.set(url, tries + 1);
        stillsPending.add(url);
        runWhenIdle(async () => {
            try {
                const still = await captureStill(els, {
                    readable: isHomeserverPictureUrl,
                    skipBlank: isVideo,
                });
                if (!still || accountId() !== account) return;
                const rank = favouritesState.gifs.findIndex(
                    (g) => g.url === url,
                );
                if (
                    !stillCaptureAllowed(
                        favouriteStillViews.size,
                        FAVOURITE_STILL_MAX_COUNT,
                        rank,
                    )
                )
                    return;
                rememberFavouriteStill(
                    account,
                    url,
                    still.mime,
                    still.bytes,
                    still.width,
                    still.height,
                );
            } finally {
                stillsPending.delete(url);
            }
        });
    }

    /** Elements that can give a still of a tile: its video, then its images. */
    function stillSources(
        el: HTMLElement,
    ): (HTMLImageElement | HTMLVideoElement)[] {
        const out: (HTMLImageElement | HTMLVideoElement)[] = [];
        if (el instanceof HTMLVideoElement) out.push(el);
        for (const img of el.parentElement?.querySelectorAll("img") ?? [])
            out.push(img);
        return out;
    }

    // Hosts that send CORS headers get crossorigin; a load that fails with it
    // is retried once without it before the tile gives up.
    const noCorsUrls = new SvelteSet<string>();
    function corsFor(url: string | undefined): "anonymous" | undefined {
        return url && !noCorsUrls.has(url) ? corsModeFor(url) : undefined;
    }
    /** True when a retry without CORS has started (the caller then does not
     *  count the load as failed). */
    function retryWithoutCors(e: Event, url: string | undefined): boolean {
        const el = e.currentTarget as HTMLImageElement | HTMLVideoElement;
        if (!url || !el.hasAttribute("crossorigin") || noCorsUrls.has(url))
            return false;
        noCorsUrls.add(url);
        el.removeAttribute("crossorigin");
        el.src = url;
        return true;
    }

    // Load the account's stills once (local reads), and drop the stored stills
    // of favourites that are gone. Nothing is dropped before the list has
    // loaded, or while it is locked.
    $effect(() => {
        void favouriteUrls;
        untrack(() => {
            const account = accountId();
            if (!account) return;
            void loadFavouriteStillViews(account).then(async () => {
                const stored = await listStoredStillUrls(account);
                // Read the list now, not the one this effect ran with: a star
                // made meanwhile must not lose its still.
                const current = new Set(favouritesState.gifs.map((g) => g.url));
                const stale = staleStillUrls(
                    stored,
                    current,
                    favouritesState.loaded,
                    favouritesState.locked,
                );
                if (stale.length) forgetFavouriteStills(account, stale);
            });
        });
    });

    // --- Keyboard navigation over the results ------------------------------
    //
    // Modelled as a ONE-DIMENSIONAL listbox, not a grid. The results are a
    // masonry, so which tile is "above" which depends on rendered heights, not
    // on anything the list knows. A listbox is allowed to be one-dimensional,
    // so all four arrows step by one in list order (left to right across the
    // rows) and Home/End jump to the ends.
    // Claiming role="grid" would promise assistive tech a row/column geometry
    // that nothing here can deliver, and AT users would have to navigate around
    // the lie.
    const listId = $props.id();

    // Where the arrow keys have put the virtual cursor, plus the URL of the GIF
    // it was put on. Both, because the index alone is not enough here: this
    // list is replaced wholesale by a debounced KLIPY response or a tab flip,
    // and reordered by removing a favourite -- each of which can leave the
    // index in range but pointing at a different GIF, with the same option id,
    // so aria-activedescendant never moves and nothing is re-announced. Enter
    // would then send a GIF the user never saw.
    let selectedIndex = $state(-1);
    let selectedUrl = $state<string | null>(null);

    // The flat list of options actually on screen -- whichever tab is
    // rendering. The URL is both an option's identity and the thing Enter
    // sends, so the keys are the whole payload and there is nothing else to
    // carry alongside them.
    const activeKeys: string[] = $derived(
        tab === "favourites"
            ? visibleFavourites.map((g) => g.url)
            : gifSearchState.items.map(gifSendUrl),
    );

    // Re-clamped (anchoredActiveIndex defers to clampActiveIndex) AND anchored,
    // so a cursor is only ever active while it still sits on the GIF it was put
    // on. Everything downstream -- the ARIA, the ring, Enter -- reads this
    // rather than `selectedIndex`.
    const activeIndex = $derived(
        anchoredActiveIndex(selectedIndex, selectedUrl, activeKeys),
    );

    // True exactly when the box below is really rendering options. The three
    // claims that a popup exists -- the container's `listbox` role and the
    // combobox's aria-expanded / aria-controls -- all read this one value, so
    // they cannot drift apart. With no options the container is a plain div,
    // which is what lets its empty states ("No favourite GIFs yet…", "No
    // results", the KLIPY error retry button) be read as ordinary page content
    // instead of non-`option` children of a listbox that browse mode routinely
    // drops.
    const hasOptions = $derived(activeKeys.length > 0);

    // `undefined`, never `""`: an empty aria-activedescendant is a dangling
    // reference rather than an absent one. Every option is rendered eagerly
    // (this picker has no lazily revealed sections), so an in-range index
    // always names an element that is really in the document.
    const activeOptionId = $derived(
        activeIndex >= 0 ? optionId(listId, activeIndex) : undefined,
    );

    function moveCursor(next: number) {
        selectedIndex = next;
        selectedUrl = next >= 0 ? (activeKeys[next] ?? null) : null;
    }

    // Tag editor: the URL of the favourite currently being edited, plus its
    // draft (comma-separated) tag text.
    let editingUrl = $state<string | null>(null);
    let tagDraft = $state("");
    let tagInputEl: HTMLInputElement | undefined = $state();

    function startEditing(gif: FavouriteGif) {
        editingUrl = gif.url;
        tagDraft = (gif.tags ?? []).join(", ");
        // Focus once the input has been rendered.
        queueMicrotask(() => tagInputEl?.select());
    }

    async function saveTags() {
        const url = editingUrl;
        if (!url) return;
        editingUrl = null;
        await setFavouriteGifTags(url, tagDraft.split(","));
    }

    function onTagKeydown(e: KeyboardEvent) {
        // The picker closes on Escape; while editing, Escape only cancels.
        e.stopPropagation();
        if (e.key === "Enter") saveTags();
        else if (e.key === "Escape") editingUrl = null;
    }

    // These sit on top of the full-bleed "send this GIF" button, so anything
    // missed by a fat finger sends the GIF instead of acting on it. Sized to
    // the WCAG target-size minimums rather than by eye.
    const favBtnClass = $derived(
        overlayActionClass(interfaceState.isTouchscreen),
    );

    function pickUrl(url: string) {
        onSelect(url);
        onClose();
    }

    async function pickFavourite(gif: FavouriteGif) {
        const source = parseEventFavouriteSource(gif.source);
        if (source) {
            const file = await eventFavouriteFile(source, !!gif.gif).catch(
                () => null,
            );
            if (!file) return;
            // Favourites starred before the mxc was stored learn it now, so a
            // message sent from this pick can be matched back to the star.
            const mxc = reusableMediaOfFile(file)?.file?.url;
            if (mxc && !gif.mxc) void setFavouriteGifMxc(gif.url, mxc);
            onSelectFile?.(file);
            onClose();
            return;
        }
        // An upload starred from an unencrypted room is keyed by its Matrix
        // media URL. That needs the access token, so it cannot be previewed
        // from the URL; attach the bytes, as for an encrypted favourite, and it
        // is sent as an image. A URL naming another homeserver is routed
        // through ours.
        if (onSelectFile && isMatrixMediaUrl(gif.url)) {
            const file = await mediaUrlFavouriteFile(
                gif.url,
                gif.width,
                gif.height,
                gif.name,
                gif.video ? gif.previewUrl : undefined,
                !!gif.gif,
            ).catch(() => null);
            if (file) {
                onSelectFile(file);
                onClose();
                return;
            }
        }
        pickUrl(gif.url);
    }

    // The tile's box is reserved before its image arrives: KLIPY's reported
    // size (untrusted third-party JSON, validated by tileAspectRatio), else
    // what an earlier load of this preview taught us, else square. Matches the
    // height the column balance assumes, so nothing changes size on load.
    function resultTileStyle(r: GifResult): string {
        return `aspect-ratio: ${tileAspectRatio(r.width, r.height, learnedGifAspect(r.previewUrl))}`;
    }

    // Favourites starred before the picker sent klipy.com page links are keyed
    // by the static CDN URL, which carries no slug. When one of them turns up
    // in the results, move it onto the page link so it is sent as one too.
    $effect(() => {
        const upgrades = gifSearchState.items
            .filter((r) => r.pageUrl && isFavouriteGif(r.url))
            .map((r) => ({
                from: r.url,
                to: r.pageUrl!,
                previewVideoUrl: r.previewVideoUrl,
            }));
        if (upgrades.length) untrack(() => upgradeFavouriteGifs(upgrades));
    });

    // GIF-site favourites load their tile from the site itself unless the
    // picker is set to the stored (homeserver) copy, or the site's media
    // failed. Tenor and GIPHY links give their media without a request;
    // KLIPY pages are looked up once per session.
    const directTiles = $derived(settingsState.gifPickerMedia === "direct");
    function tileOf(gif: FavouriteGif): FavouriteGif {
        if (
            !directTiles ||
            directTileFailed.has(gif.url) ||
            !wantsDirectTile(gif)
        )
            return gif;
        const embed = localEmbed(gif.url) ?? klipyTiles.get(gif.url);
        return directTile(gif, embed) ?? gif;
    }
    function directFailed(gif: FavouriteGif, tile: FavouriteGif) {
        if (tile !== gif) directTileFailed.add(gif.url);
    }
    $effect(() => {
        if (tab !== "favourites" || !directTiles) return;
        const links = favourites
            .filter(
                (g) =>
                    wantsDirectTile(g) &&
                    !localEmbed(g.url) &&
                    !klipyTiles.has(g.url),
            )
            .map((g) => g.url);
        if (!links.length) return;
        untrack(() => {
            for (const url of links) {
                klipyTiles.set(url, null);
                fetchKlipyEmbed(url)
                    .then((embed) => klipyTiles.set(url, embed))
                    .catch(() => klipyTiles.delete(url));
            }
        });
    });

    // Old GIF-site favourites have a still server thumbnail as their tile.
    // Fetch their link preview again (a few at a time, once a session) and
    // give them the video a new star gets.
    const REFRESH_CONCURRENCY = 3;
    async function refreshStaleFavourites(links: string[]) {
        const refreshes = new Map<string, FavouriteMediaRefresh>();
        let next = 0;
        async function worker() {
            while (next < links.length) {
                const url = links[next++];
                const { preview } = await fetchLinkPreview(url, false).catch(
                    () => ({ preview: null }),
                );
                const refresh = gifSiteRefresh(url, preview);
                if (refresh) refreshes.set(url, refresh);
            }
        }
        await Promise.all(
            Array.from(
                { length: Math.min(REFRESH_CONCURRENCY, links.length) },
                worker,
            ),
        );
        await refreshFavouriteGifMedia(refreshes);
    }

    $effect(() => {
        if (tab !== "favourites" || directTiles) return;
        const links = favourites
            .filter(
                (g) =>
                    needsGifSiteRefresh(g) &&
                    !refreshedFavouriteLinks.has(g.url),
            )
            .map((g) => g.url);
        if (!links.length) return;
        for (const url of links) refreshedFavouriteLinks.add(url);
        untrack(() => void refreshStaleFavourites(links));
    });

    function toggleStar(r: GifResult) {
        const url = gifSendUrl(r);
        if (isFavouriteGif(url)) removeFavouriteGif(url);
        else
            addFavouriteGif({
                url,
                previewUrl: r.previewUrl,
                ...(r.previewVideoUrl
                    ? { previewVideoUrl: r.previewVideoUrl }
                    : {}),
                ...(r.width > 0 && r.height > 0
                    ? { width: r.width, height: r.height }
                    : {}),
            });
        // The tile on screen already shows this GIF: keep its still.
        const shown = Array.from(
            document.querySelectorAll<HTMLImageElement | HTMLVideoElement>(
                `[data-tile="${CSS.escape(r.id)}"] video, [data-tile="${CSS.escape(r.id)}"] [data-still]`,
            ),
        ).sort(
            (a, b) =>
                Number(!(a instanceof HTMLVideoElement)) -
                Number(!(b instanceof HTMLVideoElement)),
        );
        if (shown.length) {
            const els = shown;
            queueMicrotask(() => rememberStill(url, els));
        }
    }

    // Favourite videos that are granted playback (in or near view, or hovered).
    // Keyed by URL; a video that is not in here has no source at all.
    const playing = new SvelteSet<string>();
    function setPlaying(url: string, on: boolean) {
        if (on) playing.add(url);
        else playing.delete(url);
    }

    function onGridScroll() {
        if (!gridEl || tab === "favourites") return;
        if (nearEnd(gridEl, isMeteredConnection())) void loadMoreKeepingPlace();
    }

    // The old list stays up until a search answers, so the new one would
    // otherwise appear at the old scroll position.
    $effect(() => {
        void gifSearchState.listVersion;
        untrack(() => {
            if (gridEl && tab !== "favourites") gridEl.scrollTop = 0;
        });
    });

    // Dropping the oldest page removes tiles above the viewport, which moves
    // everything below them up. Pin the tile at the top of the view to its old
    // place on screen, so the list does not jump under the user's finger.
    async function loadMoreKeepingPlace() {
        const grid = gridEl;
        if (!grid || !loadMoreWouldTrim()) {
            loadMore();
            return;
        }
        const anchor = topVisibleTile(grid);
        const dropped = loadMore();
        if (!dropped || !anchor) return;
        await tick();
        const el = grid.querySelector<HTMLElement>(
            `[data-tile="${CSS.escape(anchor.id)}"]`,
        );
        if (el) {
            const gridTop = grid.getBoundingClientRect().top;
            const now = el.getBoundingClientRect().top - gridTop;
            grid.scrollTop += now - anchor.top;
        }
    }

    function topVisibleTile(
        grid: HTMLElement,
    ): { id: string; top: number } | null {
        const gridTop = grid.getBoundingClientRect().top;
        let best: { id: string; top: number } | null = null;
        for (const el of grid.querySelectorAll<HTMLElement>("[data-tile]")) {
            const rect = el.getBoundingClientRect();
            if (rect.bottom - gridTop <= 0) continue; // scrolled past
            const top = rect.top - gridTop;
            if (!best || top < best.top) best = { id: el.dataset.tile!, top };
        }
        return best;
    }

    // Keep the grid filled. If the results don't overflow the scroll area (few
    // results, or the panel was resized bigger / wider = more columns = shorter
    // content), there's nothing to scroll, so scroll-based pagination never
    // fires and you're stuck on page 1. Load more until it overflows or KLIPY
    // is exhausted. A ResizeObserver bumps `fillTick` so resizing re-triggers.
    let fillTick = $state(0);
    $effect(() => {
        if (!gridEl) return;
        const ro = new ResizeObserver(() => fillTick++);
        ro.observe(gridEl);
        return () => ro.disconnect();
    });
    $effect(() => {
        // re-run when results change or the panel resizes
        void gifSearchState.items.length;
        void gifSearchState.loading;
        void fillTick;
        if (tab === "favourites" || !gridEl) return;
        untrack(() => {
            if (
                !gifSearchState.loading &&
                !gifSearchState.exhausted &&
                gridEl!.scrollHeight <= gridEl!.clientHeight + 8
            ) {
                loadMore();
            }
        });
    });

    // Keep the arrow-selected GIF in view. `block: "nearest"` leaves an option
    // that is already fully visible alone, so arrowing around inside the
    // viewport never touches scrollTop; `behavior` comes from scrollBehavior()
    // because scrollIntoView animates from JS and never consults the
    // reduced-motion media query the stylesheet relies on.
    $effect(() => {
        const index = activeIndex;
        if (index < 0) return;
        document
            .getElementById(optionId(listId, index))
            ?.scrollIntoView({ block: "nearest", behavior: scrollBehavior() });
    });

    function onSearchKeydown(e: KeyboardEvent) {
        // On a one-dimensional list ArrowLeft/ArrowRight are the same single
        // step as ArrowUp/ArrowDown, so they map onto the two keys the shared
        // navigation helper knows about.
        let key: NavKey | null = null;
        if (e.key === "ArrowDown" || e.key === "ArrowRight") key = "ArrowDown";
        else if (e.key === "ArrowUp" || e.key === "ArrowLeft") key = "ArrowUp";
        else if (e.key === "Home" || e.key === "End") key = e.key;

        if (key) {
            // ArrowUp/ArrowDown enter the list from the text field the way any
            // combobox does. The rest only steer it once the user is already
            // navigating: this is an editable field, so with nothing selected
            // Left/Right/Home/End still belong to the text caret and hijacking
            // them would strand it mid-word.
            const entersList = e.key === "ArrowDown" || e.key === "ArrowUp";
            if (!entersList && activeIndex < 0) return;
            if (!activeKeys.length) return;
            e.preventDefault();
            // `loop: false`. The KLIPY tab is an infinitely paginated list, so
            // its end is provisional: stopping there scrolls the last tile to
            // the bottom edge, which is precisely what onGridScroll reads as
            // "load the next page", so walking off the end grows the list
            // instead of ending it. Wrapping -- the ARIA authoring practices
            // default, and this helper's -- would teleport the cursor back to
            // tile 1 and leave those pages unreachable by keyboard. It also
            // keeps all three composer pickers stopping at the same place.
            moveCursor(
                nextActiveIndex(activeIndex, activeKeys.length, key, {
                    loop: false,
                }),
            );
            return;
        }

        // `activeIndex`, never `selectedIndex`: the anchor check is the thing
        // that stops Enter firing on a GIF the list moved out from under the
        // cursor. Escape is deliberately not handled here -- it bubbles to the
        // panel's own onkeydown, which closes the picker.
        if (e.key === "Enter" && activeIndex >= 0) {
            e.preventDefault();
            if (tab === "favourites") {
                const gif = visibleFavourites[activeIndex];
                if (gif) void pickFavourite(gif);
            } else {
                pickUrl(activeKeys[activeIndex]);
            }
        }
    }

    function onKeydown(e: KeyboardEvent) {
        if (e.key === "Escape") onClose();
    }

    function selectTab(next: Tab) {
        // The two tabs are different lists, so a cursor carried across would
        // land on an unrelated GIF that happens to share its index.
        moveCursor(-1);
        // The $effect above performs the immediate load when `tab` changes.
        tab = next;
    }

    function selectSite(next: GifSite) {
        if (next === site) return;
        // Another site is another list, so the cursor would point at a stray GIF.
        moveCursor(-1);
        setGifSite(next);
    }

    $effect(() => {
        searchBinding = {
            placeholder: searchPlaceholder,
            label:
                tab === "favourites"
                    ? t("gifPicker.searchFavourites2")
                    : t("gifPicker.searchGifs"),
            hasOptions,
            listboxId: `${listId}-listbox`,
            activeOptionId,
            onkeydown: onSearchKeydown,
        };
    });
</script>

{#snippet sourceTabs()}
    <div
        class="flex gap-1 px-2 flex-shrink-0 {embedded ? 'h-9 pb-1.5' : 'pt-2'}"
    >
        {#each [["gifs", "GIFs"], ...providerTabs.map( (p) => [p.value, p.label] ), ["favourites", "Favourites"]] as [value, label] (value)}
            <button
                onclick={() => selectTab(value as Tab)}
                class="flex-1 {embedded
                    ? ''
                    : 'py-1.5'} text-xs font-semibold rounded transition-colors {tab ===
                value
                    ? 'bg-zam-backgroundTertiary text-zam-textPrimary'
                    : 'text-zam-textMuted hover:text-zam-textPrimary'}"
            >
                <span class="flex items-center justify-center gap-1">
                    {#if value === "favourites"}<Star size={14} />{/if}
                    {label}
                </span>
            </button>
        {/each}
    </div>
{/snippet}

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
    class="relative flex flex-col {embedded
        ? 'flex-1 min-h-0'
        : `bg-zam-backgroundSecondary border border-zam-divider shadow-2xl ${
              interfaceState.isTouchscreen
                  ? 'w-full rounded-t-2xl'
                  : 'rounded-lg'
          }`}"
    style={interfaceState.isTouchscreen && !embedded
        ? "height: 50vh; height: 50dvh;"
        : undefined}
    onkeydown={onKeydown}
>
    {#if !interfaceState.isTouchscreen}
        <!-- Resize grip (top-left; panel grows up-and-left from the composer) -->
        <button
            type="button"
            use:resizeHandle={COMPOSER_PICKER_SIZE}
            class="icon-button absolute top-0 start-0 z-20 w-4 h-4 cursor-nwse-resize mirror:cursor-nesw-resize opacity-40 hover:opacity-100 focus-visible:opacity-100 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-zam-accent"
            title={t("common.dragOrUseArrowKeysTo")}
            aria-label={t("common.resizePicker")}
        >
            <svg
                viewBox="0 0 16 16"
                fill="currentColor"
                class="w-4 h-4 mirror:-scale-x-100"
            >
                <path d="M2 2h5v1.5H3.5V7H2V2z" />
            </svg>
        </button>
    {/if}
    <!-- The phone panel has its search field above this. -->
    {@render sourceTabs()}
    {#if !embedded}
        <!-- Search -->
        <div class="px-3 pt-3 pb-2 flex-shrink-0">
            <input
                bind:this={searchEl}
                type="text"
                enterkeyhint="search"
                bind:value={search}
                onkeydown={onSearchKeydown}
                placeholder={searchPlaceholder}
                role="combobox"
                aria-label={tab === "favourites"
                    ? t("gifPicker.searchFavourites2")
                    : t("gifPicker.searchGifs")}
                aria-expanded={hasOptions}
                aria-controls={hasOptions ? `${listId}-listbox` : undefined}
                aria-autocomplete="list"
                aria-activedescendant={activeOptionId}
                class="search-input w-full bg-zam-backgroundTertiary text-zam-textPrimary placeholder-zam-textMuted text-sm rounded px-3 py-1.5 outline-none border border-transparent"
            />
        </div>
    {/if}

    {#if tab === "favourites" && favouritesState.locked}
        <div
            class="mx-3 mb-2 flex items-center gap-2 rounded-lg bg-zam-backgroundTertiary px-3 py-2 text-xs text-zam-textMuted flex-shrink-0"
        >
            <span class="flex-1">{t("favourites.lockedHint")}</span>
            <button
                type="button"
                onclick={() => unlockFavourites()}
                class="font-semibold text-zam-textPrimary hover:underline whitespace-nowrap"
                >{t("favourites.unlock")}</button
            >
        </div>
    {/if}

    <!-- Grid. This scroll box is the element the search field points into. It
         is rendered on both tabs and in every empty state, and it carries
         role="listbox" only while it is really holding options, with the
         combobox's aria-controls gated on the very same value -- so that
         reference either resolves to a real listbox or is absent. It can
         neither dangle nor name a div that has stopped being a listbox.

         Being honest about what is inside it: the masonry is a role="group"
         naming where the results came from, and group is a legal listbox
         child, so the tiles themselves stay one navigable list. But they are
         not the only descendants. The "Loading…" status line and the
         load-more retry button sit next to the group, and each tile wraps its
         role="option" button together with the star / edit-tags /
         remove-favourite buttons and (while editing) a tag <input>. None of
         those are `option` or `group`. They are ordinary focusable controls --
         no tabindex="-1" -- so they stay Tab-reachable, but a screen reader
         browsing the listbox may not announce them at all.

         The structurally correct shape for that is a one-column role="grid":
         each tile a `row`, the GIF and its overlay controls `gridcell`s. It is
         deferred because it means adding wrapper elements inside the
         masonry columns -- a layout change that has to be seen in a
         real browser, not reasoned about.

         What this link added to that estimate: every element that would need
         a role already exists. The masonry div becomes `rowgroup`, each tile
         wrapper becomes `row`, the option button becomes `gridcell`. Counting
         the rest of the cells, because the first pass under-counted them: a
         favourites tile has THREE more direct children, not one -- the overlay
         div of edit/remove buttons, the tags caption, and (while editing) the
         tag-editor div wrapping the <input> -- so a favourites row is a
         four-cell row, at most three of them present at once, since the
         caption and the editor are mutually exclusive. A KLIPY tile is a
         two-cell row, and its star button is a direct child with no wrapper,
         so the button itself would carry the `gridcell`. Unhoused either way:
         the "Loading…" status line and the load-more retry button flagged
         above. They sit beside the group, not in it, and `grid` owns only
         `row` / `rowgroup`, so the move leaves them exactly as homeless as the
         listbox does -- they would have to become rows of their own or move
         outside the container. So the layout risk is still smaller than
         "adding wrapper elements" suggests -- no new DOM, just more roles than
         first counted -- but `role` changes cannot be verified by a test
         here, and whether a browse-mode reader really does better with a
         one-column grid than with the current listbox needs a real screen
         reader, not a browser. -->
    <div
        bind:this={gridEl}
        onscroll={onGridScroll}
        id="{listId}-listbox"
        role={hasOptions ? "listbox" : undefined}
        aria-label={hasOptions ? t("gifPicker.gifResults") : undefined}
        class="flex-1 overflow-y-auto [scrollbar-gutter:stable] min-h-0 px-2 pb-2"
    >
        {#if tab === "favourites"}
            {#if visibleFavourites.length === 0}
                <p class="text-center text-zam-textMuted text-sm py-8 px-4">
                    {favourites.length === 0
                        ? t("gifPicker.noFavouriteGifsYetStarA")
                        : t("common.noResults")}
                </p>
            {:else}
                <div
                    class="flex items-start gap-x-1 mt-1"
                    role="group"
                    aria-label={t("gifPicker.favourites")}
                    bind:clientWidth={masonryWidth}
                    use:seedMasonryWidth
                >
                    {#each favouriteColumns as column, c (c)}
                        <div class="flex-1 min-w-0">
                            {#each column as placed (placed.item.url)}
                                {@const gif = placed.item}
                                {@const idx = placed.idx}
                                {@const tile = tileOf(gif)}
                                <div class="relative group/gif mb-1">
                                    <!-- The <img> is alt="", so without a label this
                                 button announces as bare "button". The user's
                                 own tags are the only human-readable thing a
                                 favourite carries; the URL in `title` would be
                                 a terrible name to hear read out. -->
                                    <button
                                        onclick={() => void pickFavourite(gif)}
                                        title={(gif.tags ?? []).length
                                            ? `${gif.url}\n${(gif.tags ?? []).join(", ")}`
                                            : gif.url}
                                        id={optionId(listId, idx)}
                                        role="option"
                                        aria-selected={activeIndex === idx}
                                        aria-label={(gif.tags ?? []).length
                                            ? t("gifPicker.gifTagged", {
                                                  join: (gif.tags ?? []).join(
                                                      ", ",
                                                  ),
                                              })
                                            : t("gifPicker.favouriteGif", {
                                                  value: idx + 1,
                                              })}
                                        tabindex="-1"
                                        class:ring-2={activeIndex === idx}
                                        class:ring-inset={activeIndex === idx}
                                        class:ring-zam-accent={activeIndex ===
                                            idx}
                                        class="relative block w-full rounded overflow-hidden hover:opacity-80 transition-opacity"
                                    >
                                        {#if gif.video || parseEventFavouriteSource(gif.source)}
                                            <FavouriteChatMedia
                                                source={parseEventFavouriteSource(
                                                    gif.source,
                                                )}
                                                url={gif.url}
                                                posterUrl={gif.previewUrl}
                                                video={!!gif.video}
                                                active={!gif.video ||
                                                    playing.has(gif.url)}
                                                still={storedStillOf(gif.url)}
                                                box={knownBox(gif)}
                                                onready={(el) =>
                                                    rememberStill(
                                                        gif.url,
                                                        [el],
                                                        !!gif.video,
                                                    )}
                                            />
                                        {:else if tile.previewVideoUrl}
                                            <!-- A still under the video, which
                                             shows once it has a frame: the box
                                             is never blank. -->
                                            <div
                                                class="relative w-full rounded overflow-hidden bg-zam-backgroundTertiary pointer-events-none"
                                                style={favouriteBox(gif) ||
                                                    "aspect-ratio: 1"}
                                            >
                                                {#if storedStillOf(gif.url) || tile.previewUrl !== tile.previewVideoUrl}
                                                    <img
                                                        src={storedStillOf(
                                                            gif.url,
                                                        ) ??
                                                            favouriteTileUrl(
                                                                tile.previewUrl,
                                                            )}
                                                        alt=""
                                                        class="absolute inset-0 w-full h-full block"
                                                        loading={idx <
                                                        EAGER_STILLS
                                                            ? "eager"
                                                            : "lazy"}
                                                        fetchpriority={idx <
                                                        EAGER_STILLS
                                                            ? "high"
                                                            : "auto"}
                                                        decoding="async"
                                                    />
                                                {/if}
                                                <video
                                                    use:gifTileVideo={favouriteTileUrl(
                                                        tile.previewVideoUrl,
                                                    )}
                                                    crossorigin={corsFor(
                                                        favouriteTileUrl(
                                                            tile.previewVideoUrl,
                                                        ),
                                                    )}
                                                    onerror={(e) => {
                                                        const u =
                                                            favouriteTileUrl(
                                                                tile.previewVideoUrl,
                                                            );
                                                        if (
                                                            !retryWithoutCors(
                                                                e,
                                                                u,
                                                            )
                                                        )
                                                            directFailed(
                                                                gif,
                                                                tile,
                                                            );
                                                    }}
                                                    onloadeddata={(e) =>
                                                        rememberStill(
                                                            gif.url,
                                                            stillSources(
                                                                e.currentTarget,
                                                            ),
                                                            true,
                                                        )}
                                                    ontimeupdate={(e) =>
                                                        rememberStill(
                                                            gif.url,
                                                            stillSources(
                                                                e.currentTarget,
                                                            ),
                                                            true,
                                                        )}
                                                    class="gif-tile-video absolute inset-0 w-full h-full block"
                                                    autoplay
                                                    muted
                                                    loop
                                                    playsinline
                                                    disablepictureinpicture
                                                    aria-hidden="true"
                                                ></video>
                                            </div>
                                        {:else}
                                            {@const realSrc = favouriteTileUrl(
                                                tile.previewUrl,
                                            )}
                                            <!-- The stored still sits under the real image,
                                             which is drawn on top once it has loaded, so an
                                             animated GIF keeps animating. -->
                                            <div
                                                class="relative w-full rounded bg-zam-backgroundTertiary"
                                                style={favouriteBox(gif) ||
                                                    undefined}
                                            >
                                                {#if storedStillOf(gif.url)}
                                                    <img
                                                        src={storedStillOf(
                                                            gif.url,
                                                        )}
                                                        alt=""
                                                        class="absolute inset-0 w-full h-full block rounded"
                                                        decoding="async"
                                                    />
                                                {/if}
                                                <img
                                                    src={realSrc}
                                                    crossorigin={corsFor(
                                                        realSrc,
                                                    )}
                                                    onerror={(e) => {
                                                        if (
                                                            !retryWithoutCors(
                                                                e,
                                                                realSrc,
                                                            )
                                                        )
                                                            directFailed(
                                                                gif,
                                                                tile,
                                                            );
                                                    }}
                                                    alt=""
                                                    class="block w-full rounded {favouriteBox(
                                                        gif,
                                                    )
                                                        ? 'absolute inset-0 h-full'
                                                        : 'h-auto'}"
                                                    loading={idx < EAGER_STILLS
                                                        ? "eager"
                                                        : "lazy"}
                                                    fetchpriority={idx <
                                                    EAGER_STILLS
                                                        ? "high"
                                                        : "auto"}
                                                    decoding="async"
                                                    onload={(e) => {
                                                        const img =
                                                            e.currentTarget as HTMLImageElement;
                                                        learnGifAspect(
                                                            gif.previewUrl,
                                                            img.naturalWidth,
                                                            img.naturalHeight,
                                                        );
                                                        rememberStill(gif.url, [
                                                            img,
                                                        ]);
                                                    }}
                                                />
                                            </div>
                                        {/if}
                                        {#if gif.video}
                                            <span
                                                class="absolute bottom-1 start-1 p-0.5 rounded bg-black/60 text-white pointer-events-none"
                                                aria-hidden="true"
                                            >
                                                <Film size={12} />
                                            </span>
                                        {/if}
                                    </button>
                                    {#if gif.video}
                                        <!-- Invisible overlay that gates this
                                         tile's video (view or hover). -->
                                        <span
                                            class="absolute inset-0 pointer-events-none"
                                            aria-hidden="true"
                                            use:gifTileSlot={(on) =>
                                                setPlaying(gif.url, on)}
                                        ></span>
                                    {/if}
                                    <!-- Touchscreens have no hover, so the controls stay
                                 visible there instead of revealing on hover.
                                 focus-within matters too: these stay focusable
                                 while transparent, so without it a keyboard
                                 user focuses a control they cannot see.
                                 Arrow navigation moves aria-activedescendant,
                                 NOT DOM focus (options are tabindex="-1"), so
                                 neither variant fires for it -- the selected
                                 tile has to reveal its controls explicitly or a
                                 keyboard user gets a selection ring and nothing
                                 to act on. -->
                                    <div
                                        class="absolute top-1 end-1 flex gap-1 transition-opacity {interfaceState.isTouchscreen ||
                                        activeIndex === idx
                                            ? 'opacity-100'
                                            : 'opacity-0 group-hover/gif:opacity-100 group-focus-within/gif:opacity-100'}"
                                    >
                                        <button
                                            onclick={(e) => {
                                                e.stopPropagation();
                                                startEditing(gif);
                                            }}
                                            title={t("gifPicker.editTags")}
                                            class="text-white {favBtnClass}"
                                        >
                                            <svg
                                                class="w-3.5 h-3.5"
                                                fill="currentColor"
                                                viewBox="0 0 24 24"
                                            >
                                                <path
                                                    d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"
                                                />
                                            </svg>
                                        </button>
                                        <button
                                            onclick={(e) => {
                                                e.stopPropagation();
                                                removeFavouriteGif(gif.url);
                                            }}
                                            title={t(
                                                "common.removeFromFavourites",
                                            )}
                                            class="text-zam-warning {favBtnClass}"
                                        >
                                            <svg
                                                class="w-3.5 h-3.5"
                                                fill="currentColor"
                                                viewBox="0 0 24 24"
                                            >
                                                <path
                                                    d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
                                                />
                                            </svg>
                                        </button>
                                    </div>
                                    {#if (gif.tags ?? []).length && editingUrl !== gif.url}
                                        <div
                                            class="absolute bottom-0 inset-x-0 px-1 py-0.5 rounded-b bg-black/60 text-[10px] text-white truncate pointer-events-none"
                                        >
                                            {(gif.tags ?? []).join(", ")}
                                        </div>
                                    {/if}
                                    {#if editingUrl === gif.url}
                                        <div
                                            class="absolute inset-0 rounded bg-black/80 flex flex-col justify-center gap-1 p-1.5"
                                        >
                                            <!-- svelte-ignore a11y_autofocus -->
                                            <input
                                                enterkeyhint="done"
                                                bind:this={tagInputEl}
                                                bind:value={tagDraft}
                                                onkeydown={onTagKeydown}
                                                onblur={saveTags}
                                                autofocus
                                                placeholder={t(
                                                    "gifPicker.catFunny",
                                                )}
                                                class="search-input w-full bg-zam-backgroundTertiary text-zam-textPrimary placeholder-zam-textMuted text-xs rounded px-1.5 py-1 outline-none border border-transparent"
                                            />
                                            <p
                                                class="text-[10px] text-zam-textMuted"
                                            >
                                                {t(
                                                    "gifPicker.commaSeparatedEnterToSave",
                                                )}
                                            </p>
                                        </div>
                                    {/if}
                                </div>
                            {/each}
                        </div>
                    {/each}
                </div>
            {/if}
        {:else}
            <!-- Search results -->
            {#if gifSearchState.loading && gifSearchState.items.length === 0}
                <div class="-mx-2 mt-1">
                    <PickerPlaceholder kind="gif" gridOnly />
                </div>
            {:else if gifSearchState.error && gifSearchState.items.length === 0}
                <button
                    onclick={() => loadGifs("gifs", search, gifSource)}
                    class="w-full text-center text-zam-textMuted text-sm py-8 px-4 hover:text-zam-textPrimary transition-colors"
                >
                    {gifSearchState.error}
                </button>
            {:else if gifSearchState.items.length === 0}
                <p class="text-center text-zam-textMuted text-sm py-8 px-4">
                    {t("common.noResults")}
                </p>
            {:else}
                <div
                    class="flex items-start gap-x-1 mt-1"
                    role="group"
                    aria-label={search.trim()
                        ? t("common.searchResults")
                        : t("gifPicker.trending")}
                    bind:clientWidth={masonryWidth}
                    use:seedMasonryWidth
                >
                    {#each resultColumns as column, c (c)}
                        <div class="flex-1 min-w-0">
                            {#each column as placed (placed.item.id)}
                                {@const r = placed.item}
                                {@const idx = placed.idx}
                                {@const starred = favouriteUrls.has(
                                    gifSendUrl(r),
                                )}
                                <div
                                    class="relative group/gif mb-1"
                                    data-tile={r.id}
                                >
                                    <!-- The <img> is alt="", so without a label this
                                 button announces as bare "button". A normalized
                                 KLIPY result carries no title, slug or tags to
                                 name it with (see utils/klipy.ts), so the
                                 position is the only honest name available --
                                 which still beats nameless. -->
                                    <button
                                        onclick={() => pickUrl(gifSendUrl(r))}
                                        id={optionId(listId, idx)}
                                        role="option"
                                        aria-selected={activeIndex === idx}
                                        aria-label={t("gifPicker.gifResult", {
                                            value: idx + 1,
                                        })}
                                        tabindex="-1"
                                        class:ring-2={activeIndex === idx}
                                        class:ring-inset={activeIndex === idx}
                                        class:ring-zam-accent={activeIndex ===
                                            idx}
                                        class="block w-full rounded overflow-hidden hover:opacity-80 transition-opacity"
                                    >
                                        <!-- The box is sized first, then layered:
                                         KLIPY's blurred preview (when it sent
                                         one), the still, and for a video tile the
                                         video on top, shown once it has a frame.
                                         So the tile is never blank. -->
                                        <div
                                            class="relative w-full rounded overflow-hidden bg-zam-backgroundTertiary pointer-events-none"
                                            style={resultTileStyle(r)}
                                        >
                                            {#if r.blurPreviewUrl}
                                                <img
                                                    src={r.blurPreviewUrl}
                                                    alt=""
                                                    class="absolute inset-0 w-full h-full block"
                                                    decoding="async"
                                                />
                                            {/if}
                                            {#if r.previewVideoUrl}
                                                {@const still =
                                                    r.previewPosterUrl ??
                                                    (r.previewUrl !==
                                                    r.previewVideoUrl
                                                        ? r.previewUrl
                                                        : undefined)}
                                                {#if still}
                                                    <img
                                                        src={still}
                                                        crossorigin={corsFor(
                                                            still,
                                                        )}
                                                        onerror={(e) =>
                                                            retryWithoutCors(
                                                                e,
                                                                still,
                                                            )}
                                                        data-still
                                                        alt=""
                                                        class="absolute inset-0 w-full h-full block"
                                                        loading={idx <
                                                        EAGER_STILLS
                                                            ? "eager"
                                                            : "lazy"}
                                                        fetchpriority={idx <
                                                        EAGER_STILLS
                                                            ? "high"
                                                            : "auto"}
                                                        decoding="async"
                                                    />
                                                {/if}
                                                <!-- Video, not the animated webp: webp only
                                                 starts animating once fully downloaded,
                                                 mp4 plays while it streams. -->
                                                <video
                                                    use:gifTileVideo={r.previewVideoUrl}
                                                    crossorigin={corsFor(
                                                        r.previewVideoUrl,
                                                    )}
                                                    onerror={(e) =>
                                                        retryWithoutCors(
                                                            e,
                                                            r.previewVideoUrl,
                                                        )}
                                                    class="gif-tile-video absolute inset-0 w-full h-full block"
                                                    autoplay
                                                    muted
                                                    loop
                                                    playsinline
                                                    disablepictureinpicture
                                                    aria-hidden="true"
                                                ></video>
                                            {:else}
                                                <img
                                                    src={r.previewUrl}
                                                    crossorigin={corsFor(
                                                        r.previewUrl,
                                                    )}
                                                    onerror={(e) =>
                                                        retryWithoutCors(
                                                            e,
                                                            r.previewUrl,
                                                        )}
                                                    data-still
                                                    alt=""
                                                    class="absolute inset-0 w-full h-full block"
                                                    loading={idx < EAGER_STILLS
                                                        ? "eager"
                                                        : "lazy"}
                                                    fetchpriority={idx <
                                                    EAGER_STILLS
                                                        ? "high"
                                                        : "auto"}
                                                    decoding="async"
                                                    onload={(e) => {
                                                        if (
                                                            r.width > 0 &&
                                                            r.height > 0
                                                        )
                                                            return;
                                                        const img =
                                                            e.currentTarget as HTMLImageElement;
                                                        learnGifAspect(
                                                            r.previewUrl,
                                                            img.naturalWidth,
                                                            img.naturalHeight,
                                                        );
                                                    }}
                                                />
                                            {/if}
                                        </div>
                                    </button>
                                    <button
                                        onclick={(e) => {
                                            e.stopPropagation();
                                            toggleStar(r);
                                        }}
                                        title={starred
                                            ? t("common.removeFromFavourites")
                                            : t("common.addToFavourites")}
                                        aria-label={t("gifPicker.favourite")}
                                        aria-pressed={starred}
                                        class="absolute top-1 end-1 transition-opacity {favBtnClass} {starred
                                            ? 'text-zam-warning opacity-100'
                                            : activeIndex === idx
                                              ? 'text-white opacity-100'
                                              : 'text-white opacity-0 touch:opacity-100 group-hover/gif:opacity-100 group-focus-within/gif:opacity-100'}"
                                    >
                                        <svg
                                            class="w-3.5 h-3.5"
                                            fill="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path
                                                d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
                                            />
                                        </svg>
                                    </button>
                                </div>
                            {/each}
                        </div>
                    {/each}
                </div>
                {#if gifSearchState.loading}
                    <LoadingMessage size="xs" class="justify-center py-3" />
                {/if}
                {#if gifSearchState.error}
                    <button
                        onclick={() => loadMore()}
                        class="w-full text-center text-zam-textMuted text-xs py-3 hover:text-zam-textPrimary transition-colors"
                    >
                        {gifSearchState.error}
                    </button>
                {/if}
            {/if}
        {/if}
    </div>

    {#if tab !== "favourites"}
        <div
            class="flex items-center justify-between gap-2 px-3 py-1.5 flex-shrink-0 border-t border-zam-divider text-[10px] text-zam-textMuted"
        >
            {#if hasTenor && tab === "gifs"}
                <div
                    class="flex rounded bg-zam-backgroundTertiary p-0.5"
                    role="group"
                    aria-label={t("gifPicker.searchGifsOn")}
                >
                    {#each [["klipy", "KLIPY"], ["tenor", "Tenor"]] as const as [value, label] (value)}
                        <button
                            type="button"
                            aria-pressed={site === value}
                            onclick={() => selectSite(value)}
                            class="rounded font-semibold transition-colors {interfaceState.isTouchscreen
                                ? 'px-4 py-1.5 text-xs'
                                : 'px-2.5 py-0.5 text-[11px]'} {site === value
                                ? 'bg-zam-accent text-white'
                                : 'text-zam-textMuted hover:text-zam-textPrimary'}"
                        >
                            {label}
                        </button>
                    {/each}
                </div>
            {/if}
            <span class="ms-auto">
                {tab === "gifs" && site === "tenor"
                    ? t("gifPicker.poweredByTenor")
                    : t("gifPicker.poweredByKlipy")}
            </span>
        </div>
    {/if}
</div>

<style>
    .search-input:focus {
        outline: none;
        border-color: rgb(var(--zam-accent-rgb) / 0.3);
    }

    /* A tile's video sits over its still and stays transparent until gifTileVideo
       marks it as having a frame. Opacity changes at once, with no fade. */
    .gif-tile-video:not([data-frame]) {
        opacity: 0;
    }
</style>

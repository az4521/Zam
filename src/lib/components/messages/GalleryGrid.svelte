<script lang="ts">
    import { onMount } from "svelte";
    import { Check, Loader2, Play } from "lucide-svelte";
    import { t } from "$lib/i18n";
    import { onceNear } from "$lib/actions/cancelOffscreenImage";
    import { aheadMargin } from "$lib/utils/loadAhead";
    import { isMeteredConnection } from "$lib/utils/networkMetered";
    import { formatMediaDuration } from "$lib/utils/roomMedia";
    import {
        appendGalleryPage,
        galleryAccess,
        galleryThumbnail,
        listGallery,
        openGallerySettings,
        requestGalleryAccess,
        type GalleryAccess,
        type GalleryItem,
        type GalleryPickState,
    } from "$lib/nativeGallery";

    interface Props {
        pickState: (uri: string) => GalleryPickState | undefined;
        /** Attach the item, or take it off again. */
        onToggle: (item: GalleryItem, thumbnailUrl?: string) => void;
    }
    let { pickState, onToggle }: Props = $props();

    const PAGE = 90;

    let access = $state<GalleryAccess | null>(null);
    // The system stops showing its dialog after a refusal; then only the app's
    // settings page can grant access.
    let blocked = $state(false);
    let items = $state.raw<GalleryItem[]>([]);
    let loaded = $state(false);
    let failed = $state(false);
    let atEnd = false;
    let loading = false;
    let offset = 0;
    let generation = 0;

    let thumbnails = $state<Record<string, string>>({});

    async function loadMore() {
        if (loading || atEnd) return;
        const mine = generation;
        loading = true;
        try {
            const page = await listGallery(offset, PAGE);
            if (mine !== generation) return;
            offset += page.length;
            atEnd = page.length < PAGE;
            items = appendGalleryPage(items, page);
            failed = false;
        } catch (err) {
            if (mine !== generation) return;
            console.error("[zam] could not list photos", err);
            failed = items.length === 0;
        } finally {
            if (mine === generation) {
                loading = false;
                loaded = true;
            }
        }
    }

    function reload() {
        generation++;
        loading = false;
        atEnd = false;
        offset = 0;
        items = [];
        void loadMore();
    }

    async function checkAccess() {
        try {
            const now = await galleryAccess();
            if (now === access) return;
            access = now;
            if (now !== "denied") reload();
        } catch (err) {
            console.error("[zam] could not check photo access", err);
            access = "denied";
        }
    }

    async function ask() {
        if (blocked) return void openGallerySettings();
        const before = access;
        access = await requestGalleryAccess();
        blocked = access === "denied" && before === "denied";
        if (access !== "denied") reload();
    }

    onMount(() => {
        void checkAccess();
        // Back from the settings page.
        const onVisible = () => {
            if (!document.hidden) void checkAccess();
        };
        document.addEventListener("visibilitychange", onVisible);
        return () => {
            generation++;
            document.removeEventListener("visibilitychange", onVisible);
        };
    });

    function onScroll(event: Event) {
        const el = event.currentTarget as HTMLElement;
        if (el.scrollHeight - el.scrollTop - el.clientHeight < 800)
            void loadMore();
    }

    /** Load the tile's thumbnail once it comes near the view. */
    function lazyThumbnail(node: HTMLElement, uri: string) {
        if (thumbnails[uri]) return;
        const destroy = onceNear(
            node,
            () => {
                galleryThumbnail(uri).then(
                    (url) => (thumbnails[uri] = url),
                    // The tile stays empty; its name is still read out.
                    () => {},
                );
            },
            aheadMargin(isMeteredConnection()),
        );
        return { destroy };
    }
</script>

{#if access === "denied"}
    <div
        class="h-full px-8 pb-20 flex flex-col items-center justify-center gap-2 text-center"
    >
        <p class="text-base font-semibold text-zam-textPrimary">
            {t("gallery.allowTitle")}
        </p>
        <p class="text-sm text-zam-textMuted">{t("gallery.allowBody")}</p>
        <button
            type="button"
            onclick={ask}
            class="mt-2 h-11 px-5 rounded bg-zam-accent text-white text-sm font-medium active:brightness-125"
        >
            {blocked ? t("gallery.openSettings") : t("gallery.allow")}
        </button>
    </div>
{:else if access !== null}
    <!-- The bottom padding clears the sheet's bar and its Done button. -->
    <div
        class="h-full overflow-y-auto overscroll-contain scrollbar-hide px-1.5 pb-36"
        onscroll={onScroll}
    >
        {#if access === "limited"}
            <div
                class="flex items-center gap-3 px-2 pb-1.5 text-xs text-zam-textMuted"
            >
                <span class="flex-1 min-w-0">{t("gallery.limited")}</span>
                <button
                    type="button"
                    onclick={ask}
                    class="h-9 px-2 flex-shrink-0 font-medium text-zam-accent"
                    >{t("gallery.change")}</button
                >
            </div>
        {/if}
        {#if loaded && items.length === 0}
            <p class="py-16 text-center text-sm text-zam-textMuted">
                {failed ? t("gallery.loadFailed") : t("gallery.empty")}
            </p>
        {/if}
        <div class="grid grid-cols-3 gap-1.5">
            {#each items as item (item.uri)}
                {@const pick = pickState(item.uri)}
                <button
                    type="button"
                    use:lazyThumbnail={item.uri}
                    onclick={() => onToggle(item, thumbnails[item.uri])}
                    aria-pressed={!!pick}
                    aria-label={item.name ??
                        t(item.video ? "roomMedia.video" : "roomMedia.image")}
                    class="relative aspect-square overflow-hidden rounded bg-zam-backgroundSecondary"
                >
                    {#if thumbnails[item.uri]}
                        <img
                            src={thumbnails[item.uri]}
                            alt=""
                            draggable="false"
                            class="w-full h-full object-cover {pick
                                ? 'scale-90 rounded'
                                : ''}"
                        />
                    {/if}
                    {#if item.video}
                        <span
                            class="absolute bottom-1 start-1 flex items-center gap-1 rounded bg-black/60 px-1.5 py-0.5 text-xs text-white"
                        >
                            <Play size={10} fill="currentColor" />
                            {formatMediaDuration(item.durationMs)}
                        </span>
                    {/if}
                    {#if pick}
                        <span
                            class="absolute top-1 end-1 w-6 h-6 grid place-items-center rounded-full bg-zam-accent text-white"
                        >
                            {#if pick === "reading"}
                                <Loader2 size={16} class="animate-spin" />
                            {:else}
                                <Check size={16} strokeWidth={3} />
                            {/if}
                        </span>
                    {/if}
                </button>
            {/each}
        </div>
    </div>
{/if}

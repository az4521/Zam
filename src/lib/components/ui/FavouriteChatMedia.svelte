<script lang="ts">
    // The picker tile of a favourite starred from a chat message: an encrypted
    // image or video, or a plaintext video. A still always lies under the
    // media (the stored one, else the message's own thumbnail, fetched whole
    // so it never paints half-loaded), and a video stays hidden until it has a
    // frame, so the tile is never blank once anything is known about it.
    import { untrack } from "svelte";
    import { authedVideoSrc } from "$lib/actions/authedVideoSrc";
    import { releaseDecoder } from "$lib/actions/releaseDecoder";
    import {
        cachedEventFavouriteUrl,
        favouriteMediaHttpUrl,
        resolveEventFavouritePoster,
        resolveEventFavouriteUrl,
        resolveMediaPoster,
        type EventFavouriteSource,
    } from "$lib/matrix/favouriteFile";

    interface Props {
        /** The message, for an encrypted favourite; else `url` is streamed. */
        source?: EventFavouriteSource;
        url: string;
        /** A plaintext video's poster URL, if it has one. */
        posterUrl?: string;
        video?: boolean;
        /** The video may play (in or near view, or hovered). */
        active?: boolean;
        /** The stored still of this favourite. */
        still?: string;
        /** The tile's aspect-ratio style, or "" when its size is unknown. */
        box?: string;
        /** Called with decoded media a still can be captured from. */
        onready?: (el: HTMLImageElement | HTMLVideoElement) => void;
    }

    let {
        source,
        url,
        posterUrl,
        video = false,
        active = true,
        still,
        box = "",
        onready,
    }: Props = $props();

    // Keyed by the event, not the object: a parent rebuilds `source` whenever
    // its item changes (a tag edit, a refreshed list), and a new object must
    // not blank an image that is already showing.
    const key = $derived(source ? `${source.roomId}\n${source.eventId}` : url);

    let resolved = $state<{ key: string; url: string } | null>(null);
    const src = $derived.by(() => {
        if (resolved && resolved.key === key) return resolved.url;
        return source ? cachedEventFavouriteUrl(source) : null;
    });

    $effect(() => {
        const k = key;
        if (video && !active) return;
        const s = untrack(() => source);
        if (!s || cachedEventFavouriteUrl(s)) return;
        let live = true;
        void resolveEventFavouriteUrl(s).then((u) => {
            if (live && u) resolved = { key: k, url: u };
        });
        return () => {
            live = false;
        };
    });

    // The message's own thumbnail stands in until a still is stored. Asked for
    // once the tile has been near view, and kept after it scrolls away.
    let seen = $state(false);
    $effect(() => {
        if (active) seen = true;
    });
    let poster = $state<string | null>(null);
    const wantPoster = $derived(video && seen && !still);
    $effect(() => {
        void key;
        if (!wantPoster) return;
        let live = true;
        let loaded: string | null = null;
        const from = untrack(() =>
            source
                ? resolveEventFavouritePoster(source)
                : resolveMediaPoster(posterUrl),
        );
        void from.then((u) => {
            if (!u) return;
            if (!live) {
                URL.revokeObjectURL(u);
                return;
            }
            loaded = u;
            poster = u;
        });
        return () => {
            live = false;
            poster = null;
            if (loaded) URL.revokeObjectURL(loaded);
        };
    });

    let hasFrame = $state(false);
    let natural = $state("");
    function learnSize(width: number, height: number) {
        if (width > 0 && height > 0)
            natural = `aspect-ratio: ${width} / ${height}`;
    }
    const under = $derived(still ?? poster);

    function onFrame(e: Event) {
        const el = e.currentTarget as HTMLVideoElement;
        hasFrame = true;
        learnSize(el.videoWidth, el.videoHeight);
        onready?.(el);
    }
    function onTime(e: Event) {
        // Later frames too: the first can be a blank fade-in.
        if (!still) onready?.(e.currentTarget as HTMLVideoElement);
    }
    function onImage(e: Event) {
        const el = e.currentTarget as HTMLImageElement;
        learnSize(el.naturalWidth, el.naturalHeight);
        onready?.(el);
    }
    /** A new element starts with no frame. */
    function freshVideo(_node: HTMLVideoElement) {
        hasFrame = false;
        return {
            destroy() {
                hasFrame = false;
            },
        };
    }
</script>

<div
    class="relative w-full rounded overflow-hidden bg-zam-backgroundTertiary pointer-events-none"
    style={box || natural || "aspect-ratio: 1"}
>
    {#if under}
        <img
            src={under}
            alt=""
            data-still
            class="absolute inset-0 w-full h-full block object-cover"
            decoding="sync"
            onload={(e) => {
                if (!still) onImage(e);
            }}
        />
    {/if}
    {#if video && active && source}
        {#if src}
            <video
                {src}
                use:freshVideo
                use:releaseDecoder
                class="absolute inset-0 w-full h-full block object-cover"
                class:opacity-0={!hasFrame}
                autoplay
                muted
                loop
                playsinline
                disablepictureinpicture
                aria-hidden="true"
                onloadeddata={onFrame}
                ontimeupdate={onTime}
            ></video>
        {/if}
    {:else if video && active}
        <!-- A plaintext video: streamed with the session's token. -->
        <video
            use:freshVideo
            use:authedVideoSrc={{ url: favouriteMediaHttpUrl(url) }}
            class="absolute inset-0 w-full h-full block object-cover"
            class:opacity-0={!hasFrame}
            autoplay
            muted
            loop
            playsinline
            disablepictureinpicture
            aria-hidden="true"
            onloadeddata={onFrame}
            ontimeupdate={onTime}
        ></video>
    {:else if !video && src}
        <img
            {src}
            alt=""
            class="absolute inset-0 w-full h-full block object-cover"
            decoding="async"
            onload={onImage}
        />
    {/if}
</div>

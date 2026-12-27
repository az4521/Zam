<script lang="ts">
    import { untrack } from "svelte";
    import { releaseDecoder } from "$lib/actions/releaseDecoder";
    import {
        cachedEventFavouriteUrl,
        resolveEventFavouriteUrl,
        type EventFavouriteSource,
    } from "$lib/matrix/favouriteFile";

    interface Props {
        source: EventFavouriteSource;
        class?: string;
        style?: string;
        /** The favourite is a video: shown as a muted looping clip. */
        video?: boolean;
        /** A stored still of this favourite, shown until its file is decoded. */
        still?: string;
        /** Called once the image or the video's first frame is decoded. */
        onready?: (el: HTMLImageElement | HTMLVideoElement) => void;
    }

    let {
        source,
        class: className = "",
        style,
        video = false,
        still,
        onready,
    }: Props = $props();

    // Keyed by the event, not the object. A parent rebuilds `source` whenever
    // its item changes (a tag edit, a refreshed list), and a new object must
    // not blank an image that is already showing.
    const key = $derived(`${source.roomId}\n${source.eventId}`);

    // The image this element has resolved, tagged with the event it belongs
    // to. It is only ever shown for that same event, so a result that arrives
    // late for a previous file can never stand in for the current one.
    let resolved = $state<{ key: string; url: string } | null>(null);

    // Shown at once when the event is already loaded this session (no wait
    // for the decrypt), else whatever this event has resolved to.
    const src = $derived.by(() => {
        if (resolved && resolved.key === key) return resolved.url;
        return cachedEventFavouriteUrl(source);
    });

    $effect(() => {
        const k = key;
        const s = untrack(() => source);
        let live = true;
        if (!cachedEventFavouriteUrl(s)) {
            void resolveEventFavouriteUrl(s).then((u) => {
                if (live && u) resolved = { key: k, url: u };
            });
        }
        return () => {
            live = false;
        };
    });
</script>

{#if video}
    <video
        src={src ?? undefined}
        poster={src ? undefined : still}
        use:releaseDecoder
        class={className}
        {style}
        autoplay
        muted
        loop
        playsinline
        disablepictureinpicture
        aria-hidden="true"
        onloadeddata={(e) => {
            // Only the real file counts: the still is shown before it.
            if (src) onready?.(e.currentTarget as HTMLVideoElement);
        }}
    ></video>
{:else}
    <img
        src={src ?? still ?? undefined}
        alt=""
        class={className}
        {style}
        decoding="async"
        onload={(e) => {
            if (src) onready?.(e.currentTarget as HTMLImageElement);
        }}
    />
{/if}

<script lang="ts">
    import { untrack } from "svelte";
    import { releaseDecoder } from "$lib/actions/releaseDecoder";
    import {
        resolveEventFavouriteUrl,
        type EventFavouriteSource,
    } from "$lib/matrix/favouriteFile";

    interface Props {
        source: EventFavouriteSource;
        class?: string;
        style?: string;
        /** The favourite is a video: shown as a muted looping clip. */
        video?: boolean;
    }

    let {
        source,
        class: className = "",
        style,
        video = false,
    }: Props = $props();

    let src = $state<string | null>(null);

    // Keyed by the event, not the object. A parent rebuilds `source` whenever
    // its item changes (a tag edit, a refreshed list), and a new object must
    // not blank an image that is already showing.
    const key = $derived(`${source.roomId}\n${source.eventId}`);

    $effect(() => {
        void key;
        const s = untrack(() => source);
        let live = true;
        src = null;
        void resolveEventFavouriteUrl(s).then((u) => {
            if (live) src = u;
        });
        return () => {
            live = false;
        };
    });
</script>

{#if video}
    <video
        src={src ?? undefined}
        use:releaseDecoder
        class={className}
        {style}
        autoplay
        muted
        loop
        playsinline
        disablepictureinpicture
        aria-hidden="true"
    ></video>
{:else}
    <img
        src={src ?? undefined}
        alt=""
        class={className}
        {style}
        decoding="async"
    />
{/if}

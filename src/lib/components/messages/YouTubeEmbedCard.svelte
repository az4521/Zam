<script lang="ts">
    import { t } from "$lib/i18n";
    import { parkYoutubeOffscreen } from "$lib/actions/parkYoutubeOffscreen";
    import { cancelOffscreenImage } from "$lib/actions/cancelOffscreenImage";
    import type { YoutubeOembedMeta } from "$lib/utils/youtube";

    interface Props {
        /** The watch link the user pasted; the title links here. */
        url: string;
        short: boolean;
        /** oEmbed title and channel, null until known (or for a failed lookup). */
        meta: YoutubeOembedMeta | null;
        /** True once the thumbnail has been swapped for the player. */
        playing: boolean;
        playerSrc: string;
        thumbnail: string;
        /** Pause the player when it scrolls well off screen. */
        pause: boolean;
        onplay: () => void;
        onpark: (at: number) => void;
    }

    let {
        url,
        short,
        meta,
        playing,
        playerSrc,
        thumbnail,
        pause,
        onplay,
        onpark,
    }: Props = $props();

    const sizeClass = $derived(
        short
            ? "max-w-[min(100%,18rem)] aspect-[9/16]"
            : "max-w-lg aspect-video",
    );
    const label = $derived(meta?.title ?? t("linkPreview.youtubeVideo"));
</script>

<!-- Provider, channel and title sit above the thumbnail, like Discord's
     YouTube embed. Width is capped the same way as the player, so a Short
     stays a narrow column and a long title wraps inside the card. -->
<div class="mt-1 w-full {short ? 'max-w-[min(100%,18rem)]' : 'max-w-lg'}">
    <div class="mb-1.5 min-w-0">
        <p class="text-xs text-zam-textMuted truncate">YouTube</p>
        {#if meta?.author}
            <p class="text-xs text-zam-textMuted truncate">{meta.author}</p>
        {/if}
        {#if meta}
            <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                class="block mt-0.5 text-sm font-semibold text-zam-accent leading-snug line-clamp-2 break-words no-underline hover:underline"
            >
                {meta.title}
            </a>
        {/if}
    </div>
    {#if playing}
        <!-- YouTube refuses to play without a Referer (error 153), so send one
             even where the server that hosts Zam sets Referrer-Policy:
             no-referrer. Before src, so it applies to the first load. -->
        <iframe
            referrerpolicy="strict-origin-when-cross-origin"
            src={playerSrc}
            class="w-full {sizeClass} rounded-lg block"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowfullscreen
            title={label}
            use:parkYoutubeOffscreen={{ pause, onPark: onpark }}
        ></iframe>
    {:else}
        <button
            type="button"
            aria-label={t("linkPreview.playVideo")}
            title={label}
            class="youtube-play group relative w-full {sizeClass} rounded-lg overflow-hidden cursor-pointer bg-black block p-0 border-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zam-accent"
            onclick={onplay}
        >
            <img
                src={thumbnail}
                use:cancelOffscreenImage={thumbnail}
                alt=""
                class="w-full h-full object-cover"
                loading="lazy"
                referrerpolicy="no-referrer"
            />
            <svg
                class="absolute left-1/2 top-1/2 w-[68px] h-[48px] -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                viewBox="0 0 68 48"
                aria-hidden="true"
                focusable="false"
            >
                <path
                    class="yt-play-bg"
                    d="M66.52 7.74c-.78-2.93-2.49-5.41-5.42-6.19C55.79.13 34 0 34 0S12.21.13 6.9 1.55C3.97 2.33 2.27 4.81 1.48 7.74.06 13.05 0 24 0 24s.06 10.95 1.48 16.26c.78 2.93 2.49 5.41 5.42 6.19C12.21 47.87 34 48 34 48s21.79-.13 27.1-1.55c2.93-.78 4.64-3.26 5.42-6.19C67.94 34.95 68 24 68 24s-.06-10.95-1.48-16.26z"
                />
                <path fill="#ffffff" d="M45 24 27 14v20z" />
            </svg>
        </button>
    {/if}
</div>

<style>
    /* YouTube's own embed control: dark translucent by default, red on hover
       and keyboard focus. */
    .yt-play-bg {
        fill: rgb(33 33 33 / 0.8);
        transition: fill 0.15s ease;
    }
    .youtube-play:hover .yt-play-bg,
    .youtube-play:focus-visible .yt-play-bg {
        fill: #ff0000;
    }
</style>

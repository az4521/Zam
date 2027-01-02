<script lang="ts">
    import { t } from "$lib/i18n";
    import type { SocialEmbed } from "$lib/utils/socialEmbed";

    interface Props {
        /** The link in the message; the header opens it. */
        url: string;
        embed: SocialEmbed;
        /** From the homeserver's preview, where it has one. */
        title?: string;
        description?: string;
        /** A poster that may be loaded (the link preview policy is the
         *  caller's to check). */
        poster?: string;
        /** A poster is on its way: the card takes its shape already. */
        posterPending?: boolean;
    }

    let {
        url,
        embed,
        title,
        description,
        poster,
        posterPending = false,
    }: Props = $props();

    // Nothing is asked of the site until Play: its player is a whole page with
    // the site's own scripts and cookies.
    let playing = $state(false);
    let posterFailed = $state(false);
    let frame = $state<HTMLIFrameElement>();
    // Instagram's page says how tall it is, captions and all.
    let measured = $state(0);

    const site = $derived(embed.site === "instagram" ? "Instagram" : "TikTok");
    const ratio = $derived(embed.tall ? "aspect-[9/16]" : "aspect-[4/5]");

    function onMessage(e: MessageEvent) {
        if (!frame || e.source !== frame.contentWindow) return;
        if (e.origin !== "https://www.instagram.com") return;
        try {
            const m = typeof e.data === "string" ? JSON.parse(e.data) : e.data;
            const height = Number(m?.details?.height);
            if (m?.type === "MEASURE" && height > 0)
                measured = Math.min(Math.max(height, 200), 900);
        } catch {
            // Some other message.
        }
    }
</script>

<svelte:window onmessage={playing ? onMessage : undefined} />

<div
    class="mt-2 w-full max-w-[min(100%,20rem)] overflow-hidden rounded-lg border border-zam-divider bg-zam-backgroundSecondary"
>
    <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        class="group block px-3 py-2 no-underline"
    >
        <p class="truncate text-xs text-zam-textMuted">{site}</p>
        {#if title}
            <p
                class="line-clamp-2 break-words text-sm font-semibold leading-snug text-zam-accent group-hover:underline"
            >
                {title}
            </p>
        {/if}
        {#if description}
            <p
                class="mt-0.5 line-clamp-2 break-words text-xs text-zam-textSecondary"
            >
                {description}
            </p>
        {/if}
    </a>
    {#if playing}
        <!-- TikTok's player failed more often when told which site it is on,
             so it isn't. "Watch this video on TikTok" in place of the player
             means TikTok is limiting requests (HTTP 429), not that this page
             may not embed it: it plays on local addresses too. -->
        <iframe
            bind:this={frame}
            referrerpolicy={embed.site === "tiktok"
                ? "no-referrer"
                : "strict-origin-when-cross-origin"}
            src={embed.playerUrl}
            class="block w-full border-0 {embed.site === 'instagram'
                ? 'bg-white'
                : 'bg-black'} {measured ? '' : ratio}"
            style:height={measured ? `${measured}px` : undefined}
            allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
            allowfullscreen
            title={title ?? site}
        ></iframe>
    {:else}
        <button
            type="button"
            aria-label={t("linkPreview.showPostFrom", { site })}
            title={t("linkPreview.showPostFrom", { site })}
            class="relative block w-full border-0 bg-zam-backgroundTertiary p-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-zam-accent {(poster ||
                posterPending) &&
            !posterFailed
                ? ratio
                : 'h-28'}"
            onclick={() => (playing = true)}
        >
            {#if poster && !posterFailed}
                <img
                    src={poster}
                    alt=""
                    class="h-full w-full object-cover"
                    loading="lazy"
                    referrerpolicy="no-referrer"
                    onerror={() => (posterFailed = true)}
                />
            {/if}
            <span
                class="pointer-events-none absolute inset-0 flex items-center justify-center"
            >
                <span
                    class="flex h-12 w-12 items-center justify-center rounded-full bg-black/60"
                >
                    <svg
                        class="ms-0.5 h-6 w-6 text-white"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                        aria-hidden="true"><path d="M8 5v14l11-7z" /></svg
                    >
                </span>
            </span>
        </button>
    {/if}
</div>

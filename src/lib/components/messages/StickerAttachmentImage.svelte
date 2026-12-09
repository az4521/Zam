<script lang="ts">
    import { createMediaRetry } from "$lib/stores/mediaAuth.svelte";

    interface Props {
        src: string | null | undefined;
        alt: string;
        mimetype?: string;
        class?: string;
        landed?: boolean;
    }

    let {
        src,
        alt,
        mimetype,
        class: className = "",
        landed = false,
    }: Props = $props();

    const retry = createMediaRetry(
        () => src || null,
        () => mimetype,
    );
</script>

{#if retry.src && !retry.failed}
    <img
        src={retry.src}
        {alt}
        draggable={false}
        data-own-retry
        onerror={retry.onError}
        class={className}
        class:sticker-land={landed}
    />
{/if}

<style>
    .sticker-land {
        animation: sticker-land 280ms cubic-bezier(0.34, 1.56, 0.64, 1);
    }
    @keyframes sticker-land {
        0% {
            transform: scale(1.35);
            opacity: 0.6;
        }
        100% {
            transform: scale(1);
            opacity: 1;
        }
    }
</style>

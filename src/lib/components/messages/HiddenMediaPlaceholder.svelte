<script lang="ts">
    import { t } from "$lib/i18n";

    interface Props {
        /** Natural size of the hidden media, for the reserved box. */
        width?: number;
        height?: number;
        kind?: "image" | "video" | "sticker" | "link";
        onreveal: () => void;
    }

    let { width, height, kind = "image", onreveal }: Props = $props();

    // The largest box each kind is drawn at, the same bounds as the image
    // tiles, so a revealed item does not jump the timeline.
    const bounds = $derived(
        kind === "sticker"
            ? { w: 192, h: 192 }
            : kind === "link"
              ? { w: 480, h: 288 }
              : { w: 512, h: 384 },
    );
    const box = $derived.by(() => {
        if (!width || !height || width <= 0 || height <= 0)
            return kind === "sticker"
                ? { w: 128, h: 128 }
                : { w: Math.min(320, bounds.w), h: Math.min(180, bounds.h) };
        const scale = Math.min(1, bounds.w / width, bounds.h / height);
        return {
            w: Math.max(96, Math.round(width * scale)),
            h: Math.max(64, Math.round(height * scale)),
        };
    });
</script>

<div
    class="inline-flex max-w-full flex-col items-center justify-center gap-2 rounded-lg border border-zam-divider bg-zam-backgroundSecondary p-3 text-center text-zam-textMuted mt-1"
    style="width: {box.w}px; height: {box.h}px;"
    data-media-hidden
>
    <svg
        class="w-6 h-6 flex-shrink-0"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        viewBox="0 0 24 24"
        aria-hidden="true"
    >
        <path
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88"
        />
    </svg>
    <span class="text-xs">{t("mediaPreview.hidden")}</span>
    <button
        type="button"
        class="rounded px-2.5 py-1 text-xs font-medium text-zam-textPrimary bg-zam-backgroundTertiary transition-colors hover:bg-zam-accent/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zam-accent"
        aria-label={t("mediaPreview.show")}
        onclick={(e) => {
            e.stopPropagation();
            e.preventDefault();
            onreveal();
        }}>{t("mediaPreview.show")}</button
    >
</div>

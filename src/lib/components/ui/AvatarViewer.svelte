<script lang="ts">
    // A room or person's picture, full size, over whatever opened it. It stays
    // out of the modal slot on purpose: claiming it would close the card or
    // settings underneath.
    import { t } from "$lib/i18n";
    import { X } from "lucide-svelte";
    import Portal from "$lib/components/ui/Portal.svelte";
    import { focusTrap } from "$lib/actions/focusTrap";

    interface Props {
        src: string;
        alt: string;
        onClose: () => void;
    }
    let { src, alt, onClose }: Props = $props();
</script>

<Portal>
    <div
        class="fixed inset-0 z-[9998] flex items-center justify-center p-6"
        role="dialog"
        aria-modal="true"
        aria-label={alt}
        use:focusTrap={{ onEscape: onClose }}
    >
        <button
            type="button"
            tabindex="-1"
            aria-label={t("common.close")}
            onclick={onClose}
            class="absolute inset-0 w-full h-full cursor-default bg-black/80"
        ></button>
        <img
            {src}
            {alt}
            class="relative w-[min(32rem,90vw,80dvh)] aspect-square object-contain rounded-lg shadow-2xl"
        />
        <button
            type="button"
            onclick={onClose}
            aria-label={t("common.close")}
            title={t("common.close")}
            class="absolute top-[max(1rem,env(safe-area-inset-top,0px))] end-4 rounded-full bg-black/60 p-2 text-white hover:bg-black/80"
        >
            <X size={22} />
        </button>
    </div>
</Portal>

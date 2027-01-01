<script lang="ts">
    import { FlipHorizontal, RotateCcw, RotateCw } from "lucide-svelte";
    import { t } from "$lib/i18n";
    import {
        flipEdit,
        rotateEdit,
        type CropAspect,
        type ImageEdit,
    } from "$lib/utils/imageEdit";

    interface Props {
        edit: ImageEdit;
        aspect: CropAspect;
        aspects: { value: CropAspect; label: string }[];
        onReset: () => void;
        disabled?: boolean;
    }

    let {
        edit = $bindable(),
        aspect = $bindable(),
        aspects,
        onReset,
        disabled = false,
    }: Props = $props();
</script>

<!-- Rotate, mirror, crop shape and reset for the photo editor. Wraps on a
     320 px screen. -->
<div class="flex flex-wrap items-center gap-2">
    <button
        type="button"
        class="icon-button flex h-9 w-9 items-center justify-center"
        title={t("imageEditor.rotateLeft")}
        aria-label={t("imageEditor.rotateLeft")}
        {disabled}
        onclick={() => (edit = rotateEdit(edit, false))}
    >
        <RotateCcw size={18} />
    </button>
    <button
        type="button"
        class="icon-button flex h-9 w-9 items-center justify-center"
        title={t("imageEditor.rotateRight")}
        aria-label={t("imageEditor.rotateRight")}
        {disabled}
        onclick={() => (edit = rotateEdit(edit, true))}
    >
        <RotateCw size={18} />
    </button>
    <button
        type="button"
        class="icon-button flex h-9 w-9 items-center justify-center"
        title={t("imageEditor.flip")}
        aria-label={t("imageEditor.flip")}
        {disabled}
        onclick={() => (edit = flipEdit(edit))}
    >
        <FlipHorizontal size={18} />
    </button>

    <span class="mx-1 h-6 w-px bg-zam-divider" aria-hidden="true"></span>

    {#each aspects as option (option.label)}
        <button
            type="button"
            class="min-h-9 rounded border px-3 text-sm transition-colors disabled:opacity-50 {aspect ===
            option.value
                ? 'border-zam-accent bg-zam-accent text-white'
                : 'border-zam-divider bg-zam-backgroundTertiary text-zam-textPrimary'}"
            aria-pressed={aspect === option.value}
            {disabled}
            onclick={() => (aspect = option.value)}
        >
            {option.label}
        </button>
    {/each}

    <button
        type="button"
        class="ms-auto min-h-9 px-2 text-sm text-zam-accent disabled:opacity-50"
        {disabled}
        onclick={onReset}
    >
        {t("imageEditor.reset")}
    </button>
</div>

<script lang="ts">
    // A key combination: Ctrl + Shift + M.
    import { bindingParts, type Binding } from "$lib/keybinds/keybinds";
    import { IS_MAC } from "$lib/stores/keybinds.svelte";

    interface Props {
        binding: Binding;
    }
    let { binding }: Props = $props();
    const parts = $derived(bindingParts(binding, IS_MAC));
</script>

<span class="inline-flex items-center gap-1.5 text-[13px]" dir="ltr">
    {#each parts as part, i (i)}
        {#if i > 0}<span class="text-zam-textMuted" aria-hidden="true">+</span
            >{/if}
        <kbd class="font-sans text-zam-textPrimary">{part}</kbd>
    {/each}
</span>

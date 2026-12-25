<script lang="ts">
    import ToggleSwitch from "$lib/components/ui/ToggleSwitch.svelte";

    interface Props {
        label: string;
        hint?: string;
        checked: boolean;
    }

    let { label, hint, checked = $bindable() }: Props = $props();
</script>

<!-- An on/off choice in a form. A tap anywhere on it flips the switch. -->
<label
    class="flex items-center gap-3 min-h-9 py-0.5 text-sm text-zam-textPrimary cursor-pointer"
>
    <span class="flex-1 min-w-0">
        {label}
        {#if hint}
            <span class="block text-xs text-zam-textMuted">{hint}</span>
        {/if}
    </span>
    <ToggleSwitch
        {checked}
        onChange={(next) => (checked = next)}
        label={hint ? `${label}. ${hint}` : label}
    />
</label>

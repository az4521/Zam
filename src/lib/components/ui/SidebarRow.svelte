<script lang="ts">
    import type { IconComponent } from "$lib/utils/settingsIcons";

    interface Props {
        label: string;
        icon: IconComponent;
        selected: boolean;
        onclick: () => void;
        element?: HTMLButtonElement | null;
    }

    let {
        label,
        icon: Icon,
        selected,
        onclick,
        element = $bindable(),
    }: Props = $props();
</script>

<!-- A category in the desktop settings sidebar. -->
<button
    bind:this={element}
    type="button"
    {onclick}
    aria-current={selected ? "page" : undefined}
    class="flex-shrink-0 w-full h-8 flex items-center gap-2 px-2 rounded text-sm font-medium text-start transition-colors {selected
        ? 'bg-zam-messageHover text-zam-textPrimary'
        : 'text-zam-textMuted hover:text-zam-textPrimary'}"
>
    <Icon size={18} class="flex-shrink-0" />
    <span class="min-w-0 truncate">{label}</span>
</button>

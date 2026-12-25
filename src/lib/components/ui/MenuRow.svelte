<script lang="ts">
    import { ChevronRight } from "lucide-svelte";
    import { interfaceState } from "$lib/stores/interface.svelte";
    import type { IconComponent } from "$lib/utils/settingsIcons";

    interface Props {
        icon: IconComponent;
        label: string;
        /** The current value; adds a chevron, because the row opens a list. */
        value?: string;
        onclick: () => void;
        role?: "menuitem";
    }

    let { icon: Icon, label, value, onclick, role }: Props = $props();
</script>

<!-- One action of a menu, in a dropdown on desktop and in a sheet on phones. -->
<button
    type="button"
    {role}
    {onclick}
    class="menu-row w-full flex items-center text-start transition-colors {interfaceState.isMobile
        ? 'min-h-11 gap-3 text-zam-textPrimary active:bg-zam-messageHover'
        : 'gap-2 text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover'}"
>
    <Icon
        size={interfaceState.isMobile ? 20 : 16}
        class="flex-shrink-0 {interfaceState.isMobile
            ? 'text-zam-textMuted'
            : 'opacity-70'}"
    />
    <span class="flex-1 truncate">{label}</span>
    {#if value !== undefined}
        <span
            class="flex-shrink-0 max-w-[50%] truncate text-sm text-zam-textMuted"
            >{value}</span
        >
        <ChevronRight
            size={16}
            class="mirror:-scale-x-100 flex-shrink-0 text-zam-textMuted"
        />
    {/if}
</button>

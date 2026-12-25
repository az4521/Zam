<script lang="ts">
    import { Search } from "lucide-svelte";

    interface Props {
        value: string;
        placeholder: string;
        /** Take focus when the surrounding dialog opens. */
        autofocus?: boolean;
        class?: string;
    }

    let {
        value = $bindable(),
        placeholder,
        autofocus = false,
        class: className = "",
    }: Props = $props();
</script>

<label
    class="field flex items-center gap-2 text-zam-textMuted focus-within:border-zam-accent {className}"
>
    <Search size={16} class="flex-shrink-0" />
    <input
        type="search"
        enterkeyhint="search"
        data-autofocus={autofocus ? "" : undefined}
        bind:value
        {placeholder}
        aria-label={placeholder}
        class="flex-1 min-w-0 bg-transparent text-zam-textPrimary placeholder:text-zam-textMuted outline-none focus-visible:outline-none"
    />
</label>

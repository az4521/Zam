<script lang="ts">
    import { Loader2 } from "lucide-svelte";
    import { t } from "$lib/i18n";

    interface Props {
        /** What is being loaded; "Loading…" when omitted. */
        message?: string;
        size?: "xs" | "sm";
        class?: string;
    }

    let {
        message = t("common.loading"),
        size = "sm",
        class: className = "",
    }: Props = $props();
</script>

<!-- A spinner and a line of text, where content is still being loaded. -->
<p
    role="status"
    class="flex items-center gap-2 text-zam-textMuted {size === 'xs'
        ? 'text-xs'
        : 'text-sm'} {className}"
>
    <Loader2
        size={size === "xs" ? 14 : 16}
        class="animate-spin flex-shrink-0"
        aria-hidden="true"
    />
    {message}
</p>

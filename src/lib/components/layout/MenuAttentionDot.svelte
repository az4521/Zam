<script lang="ts">
    // The red dot on the phone's menu button: the room list behind it holds a
    // mention, an unread DM or an invite. The button must be `relative`.
    import { t } from "$lib/i18n";
    import { hasAttention } from "$lib/stores/attention.svelte";

    let { class: className = "top-0.5 end-0.5" }: { class?: string } = $props();
    const shown = $derived(hasAttention());
</script>

{#if shown}
    <span
        class="absolute w-2.5 h-2.5 rounded-full bg-zam-danger border border-zam-background pointer-events-none {className}"
        role="img"
        aria-label={t("messageArea.unreadNotifications")}
    ></span>
{/if}

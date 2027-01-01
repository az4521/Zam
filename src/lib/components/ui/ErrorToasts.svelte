<script lang="ts">
    import { renderPlainTextWithTwemoji } from "$lib/utils/twemojiText";
    import { t } from "$lib/i18n";
    import { fly } from "svelte/transition";
    import { X } from "lucide-svelte";
    import { toastsState, dismissToast } from "$lib/stores/toasts.svelte";
    import { motionOK } from "$lib/utils/motionPreference";
    import { watchDockedHeight } from "$lib/actions/toastDock.svelte";

    const showing = $derived(toastsState.toasts.length > 0);
    // Above the composer, so that a toast never covers what you type into.
    let docked = $state(0);
    $effect(() => {
        if (showing) return watchDockedHeight((height) => (docked = height));
    });
</script>

{#if showing}
    <div
        style:bottom={docked
            ? `calc(${docked}px + 0.25rem)`
            : "calc(1.5rem + env(safe-area-inset-bottom, 0px))"}
        class="fixed left-1/2 -translate-x-1/2 z-[100] flex flex-col items-center gap-2 pointer-events-none"
    >
        {#each toastsState.toasts as toast (toast.id)}
            <!-- Definite width on mobile (w-[90vw]) so the toast never shrink-
                 wraps to a long action button and starves the message; desktop
                 keeps shrink-to-fit capped at max-w-md. The action sits on its
                 own row below the message, so any label length is safe. -->
            <div
                transition:fly={{ y: 12, duration: motionOK() ? 150 : 0 }}
                role={toast.tone === "accent" ? "status" : "alert"}
                class="pointer-events-auto w-[90vw] sm:w-auto sm:max-w-md rounded-lg border-s-4 {toast.tone ===
                'accent'
                    ? 'border-zam-accent'
                    : 'border-zam-danger'} bg-zam-backgroundTertiary text-zam-textPrimary text-sm shadow-lg px-4 py-2.5"
            >
                <div class="flex items-start gap-3">
                    <span class="min-w-0 flex-1 break-words">
                        {@html renderPlainTextWithTwemoji(toast.message)}
                    </span>
                    <button
                        class="icon-button -me-1 shrink-0 p-1 -m-1"
                        onclick={() => dismissToast(toast.id)}
                        aria-label={t("errorToasts.dismiss")}
                    >
                        <X size={16} />
                    </button>
                </div>
                {#if toast.action}
                    <div class="mt-2 flex justify-end">
                        <button
                            type="button"
                            class="shrink-0 px-2 py-1 rounded bg-zam-messageHover text-zam-textPrimary text-xs hover:bg-hover transition-colors"
                            onclick={() => {
                                const action = toast.action;
                                dismissToast(toast.id);
                                action?.run();
                            }}>{toast.action.label}</button
                        >
                    </div>
                {/if}
            </div>
        {/each}
    </div>
{/if}

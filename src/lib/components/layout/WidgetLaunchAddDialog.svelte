<script lang="ts">
    import { t } from "$lib/i18n";
    import { onDestroy } from "svelte";
    import ModalDialog from "$lib/components/ui/ModalDialog.svelte";
    import { closeModal } from "$lib/stores/interface.svelte";
    import { showErrorToast } from "$lib/stores/toasts.svelte";
    import { installRepoWidget } from "$lib/plugins/widgetRepo";
    import { matrixErrorMessage } from "$lib/utils/knock";
    import {
        showLaunchedWidget,
        widgetLaunchOffer,
    } from "$lib/stores/widgetLaunch.svelte";

    // Asks before adding the repo widget a widget launch message opens, in a
    // room that does not have it. Adding it puts it in the room for everyone,
    // then opens it with the message's data. Mounted by AppShell from the
    // "widget-launch-add" modal slot.
    const offer = $derived(widgetLaunchOffer.current);
    let adding = $state(false);
    let mounted = true;
    onDestroy(() => {
        mounted = false;
    });

    async function addOffer(o: NonNullable<typeof widgetLaunchOffer.current>) {
        if (adding) return;
        adding = true;
        try {
            const widgetId = await installRepoWidget(
                o.repoRef,
                o.entry.id,
                o.roomId,
            );
            if (mounted && widgetLaunchOffer.current === o) {
                closeModal();
            }
            showLaunchedWidget(o.roomId, widgetId, o.data);
        } catch (err) {
            showErrorToast(
                matrixErrorMessage(err, t("widgetLaunch.addFailed")),
                {
                    label: t("common.retry"),
                    run: () => void addOffer(o),
                },
            );
        } finally {
            adding = false;
        }
    }

    function add() {
        if (offer) void addOffer(offer);
    }
</script>

{#if offer}
    <ModalDialog
        onClose={() => !adding && closeModal()}
        labelledBy="widget-launch-add-title"
        panelClass="relative z-10 w-[min(28rem,calc(100vw-2rem))] rounded-lg bg-zam-backgroundSecondary p-5 shadow-xl"
    >
        <h2
            id="widget-launch-add-title"
            class="mb-2 text-lg font-semibold text-zam-textPrimary"
        >
            {t("widgetLaunch.addTitle", { name: offer.entry.name })}
        </h2>
        <p class="mb-3 text-sm text-zam-textMuted">
            {t("widgetLaunch.addBody", {
                name: offer.entry.name,
                repo: offer.repoRef,
            })}
        </p>
        <div class="mt-4 flex justify-end gap-2">
            <button
                type="button"
                disabled={adding}
                onclick={closeModal}
                class="rounded px-4 py-2 text-sm font-medium text-zam-textSecondary hover:text-zam-textPrimary hover:underline transition-colors disabled:opacity-50"
            >
                {t("common.cancel")}
            </button>
            <button
                type="button"
                disabled={adding}
                onclick={add}
                class="rounded bg-zam-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
            >
                {adding ? t("widgetLaunch.adding") : t("widgetLaunch.add")}
            </button>
        </div>
    </ModalDialog>
{/if}

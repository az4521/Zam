<script lang="ts">
    import { t } from "$lib/i18n";
    // Ctrl+/: every keyboard shortcut as currently bound, as in Discord.
    import { KEYBIND_CATEGORIES, KEYBIND_DEFS } from "$lib/keybinds/keybinds";
    import { keybindCategoryLabel, keybindLabel } from "$lib/keybinds/labels";
    import { bindingFor, keybindsState } from "$lib/stores/keybinds.svelte";
    import ModalDialog from "$lib/components/ui/ModalDialog.svelte";
    import KeyCaps from "./KeyCaps.svelte";
    import { pluginRegistry } from "$lib/stores/plugins.svelte";
    import { activeShortcuts } from "$lib/plugins/pluginShortcuts";

    interface Props {
        onClose: () => void;
        /** Opens Settings > Keybinds. */
        onCustomize: () => void;
    }
    let { onClose, onCustomize }: Props = $props();

    const groups = $derived.by(() => {
        void keybindsState.overrides;
        return KEYBIND_CATEGORIES.map((c) => ({
            category: c,
            rows: KEYBIND_DEFS.filter((d) => d.category === c)
                .map((d) => ({ id: d.id, binding: bindingFor(d.id) }))
                .filter((r) => r.binding !== null),
        })).filter((g) => g.rows.length > 0);
    });

    // Shortcuts plugins registered (zam.shortcuts.register), the ones that
    // can fire, labelled with their description.
    const pluginRows = $derived.by(() => {
        void pluginRegistry.tick;
        return activeShortcuts(pluginRegistry.shortcuts.map((e) => e.value));
    });
</script>

<ModalDialog
    {onClose}
    labelledBy="keyboard-shortcuts-title"
    layerClass="z-50 flex items-center justify-center p-4"
    panelClass="relative w-full max-w-3xl max-h-[85vh] flex flex-col bg-zam-backgroundSecondary rounded-lg shadow-xl"
>
    <div
        class="flex items-center gap-3 px-6 pt-5 pb-3 border-b border-zam-divider"
    >
        <h2
            id="keyboard-shortcuts-title"
            class="flex-1 text-lg font-bold text-zam-textPrimary"
        >
            {t("keybinds.helpTitle")}
        </h2>
        <button
            type="button"
            onclick={onCustomize}
            class="px-3 py-1.5 rounded text-sm font-medium bg-zam-accent hover:bg-zam-accentHover text-white"
            >{t("keybinds.customize")}</button
        >
        <button
            type="button"
            onclick={onClose}
            aria-label={t("common.closeDialog")}
            class="p-1.5 rounded text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover"
        >
            <svg class="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"
                ><path
                    d="M18.3 5.71a1 1 0 0 0-1.41 0L12 10.59 7.11 5.7A1 1 0 0 0 5.7 7.11L10.59 12 5.7 16.89a1 1 0 1 0 1.41 1.41L12 13.41l4.89 4.89a1 1 0 0 0 1.41-1.41L13.41 12l4.89-4.89a1 1 0 0 0 0-1.4z"
                /></svg
            >
        </button>
    </div>
    <div class="overflow-y-auto px-6 py-4 grid gap-6 md:grid-cols-2">
        {#each groups as g (g.category)}
            <section>
                <h3
                    class="mb-2 text-xs font-semibold text-zam-textMuted uppercase tracking-wide"
                >
                    {keybindCategoryLabel(g.category)}
                </h3>
                {#each g.rows as row (row.id)}
                    <div
                        class="flex items-center gap-3 py-1.5 border-b border-zam-divider"
                    >
                        <span class="flex-1 text-sm text-zam-textPrimary"
                            >{keybindLabel(row.id)}</span
                        >
                        <KeyCaps binding={row.binding!} />
                    </div>
                {/each}
            </section>
        {/each}
        {#if pluginRows.length > 0}
            <section>
                <h3
                    class="mb-2 text-xs font-semibold text-zam-textMuted uppercase tracking-wide"
                >
                    {t("keybinds.category.plugins")}
                </h3>
                {#each pluginRows as row, i (i)}
                    <div
                        class="flex items-center gap-3 py-1.5 border-b border-zam-divider"
                    >
                        <span class="flex-1 text-sm text-zam-textPrimary"
                            >{row.description}</span
                        >
                        <KeyCaps binding={row.chord} />
                    </div>
                {/each}
            </section>
        {/if}
    </div>
</ModalDialog>

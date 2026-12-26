<script lang="ts">
    import { t } from "$lib/i18n";
    import { Check, ChevronDown } from "lucide-svelte";
    import LayerSheet from "$lib/components/ui/LayerSheet.svelte";
    import type { RoleChoice } from "$lib/utils/powerLevelTags";

    interface Props {
        label: string;
        level: number;
        roles: RoleChoice[];
        onChange: (level: number) => void;
        /** The row covers several permissions with different levels. */
        mixed?: boolean;
        /** Go back to the room's default level. Leave out when it is in use. */
        onUseDefault?: () => void;
        /** One line below the label. */
        hint?: string | null;
        disabled?: boolean;
    }

    let {
        label,
        level,
        roles,
        onChange,
        mixed = false,
        onUseDefault,
        hint = null,
        disabled = false,
    }: Props = $props();

    let open = $state(false);
    let customLevel = $state<number | null>(null);

    const role = $derived(roles.find((choice) => choice.level === level));
    const customText = $derived(t("roomSettings.customLevel", { level }));
    const valueText = $derived(
        mixed ? t("roomSettings.perm.mixedValue") : (role?.label ?? customText),
    );

    function close() {
        open = false;
        customLevel = null;
    }

    function choose(next: number) {
        close();
        onChange(next);
    }
</script>

<!-- One permission on phones: the role it needs, picked from a sheet. -->
<button
    type="button"
    {disabled}
    onclick={() => (open = true)}
    aria-haspopup="dialog"
    class="w-full min-h-10 flex items-center gap-3 px-3 py-0.5 text-start text-sm text-zam-textPrimary"
>
    <span class="flex-1 min-w-0">
        <span class="block truncate">{label}</span>
        {#if hint}
            <span class="block text-xs text-zam-textMuted">{hint}</span>
        {/if}
    </span>
    <span
        class="flex-shrink-0 max-w-[45%] flex items-center gap-1 text-zam-textMuted"
    >
        <span class="truncate">{valueText}</span>
        {#if !disabled}
            <ChevronDown size={16} class="flex-shrink-0" />
        {/if}
    </span>
</button>

{#snippet option(text: string, selected: boolean, onclick: () => void)}
    <button
        type="button"
        role="option"
        aria-selected={selected}
        {onclick}
        class="menu-row w-full min-h-11 flex items-center gap-3 text-start text-zam-textPrimary active:bg-zam-messageHover"
    >
        <span class="flex-1 min-w-0">{text}</span>
        {#if selected}
            <Check size={20} class="flex-shrink-0 text-zam-accent" />
        {/if}
    </button>
{/snippet}

{#if open}
    <LayerSheet title={label} onClose={close}>
        {#if mixed}
            <p class="px-4 pb-2 text-xs text-zam-textMuted">
                {t("roomSettings.perm.mixedHint")}
            </p>
        {/if}
        <div role="listbox" aria-label={label}>
            {#each roles as choice (choice.level)}
                {@render option(
                    choice.label,
                    !mixed && choice.level === level,
                    () => choose(choice.level),
                )}
            {/each}
            {@render option(
                role || mixed ? t("roomSettings.perm.customLevel") : customText,
                !mixed && !role,
                () => (customLevel = level),
            )}
            {#if onUseDefault}
                {@render option(
                    t("roomSettings.perm.useDefault"),
                    false,
                    () => {
                        close();
                        onUseDefault();
                    },
                )}
            {/if}
        </div>
        {#if customLevel !== null}
            <form
                class="flex gap-2 px-4 pt-1 pb-3"
                onsubmit={(e) => {
                    e.preventDefault();
                    if (customLevel !== null) choose(customLevel);
                }}
            >
                <!-- svelte-ignore a11y_autofocus -->
                <input
                    autofocus
                    type="number"
                    inputmode="numeric"
                    enterkeyhint="done"
                    min="0"
                    max="100"
                    required
                    aria-label={t("roomSettings.perm.customLevel")}
                    bind:value={customLevel}
                    class="field flex-1 min-w-0"
                />
                <button type="submit" class="button button-primary"
                    >{t("roomSettings.set")}</button
                >
            </form>
        {/if}
    </LayerSheet>
{/if}

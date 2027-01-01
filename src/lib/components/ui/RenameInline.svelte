<script lang="ts">
    import { t } from "$lib/i18n";
    import { untrack } from "svelte";

    interface Props {
        /** The name being changed; the field starts with it. */
        value: string;
        /** Names the field for assistive tech, e.g. the item's name. */
        label: string;
        busy?: boolean;
        /** The name is a shortcode: phone keyboards must not correct it. */
        code?: boolean;
        onSave: (name: string) => void;
        onCancel: () => void;
    }
    let {
        value,
        label,
        busy = false,
        code = false,
        onSave,
        onCancel,
    }: Props = $props();

    let draft = $state(untrack(() => value));

    function focusOnMount(node: HTMLInputElement) {
        node.focus();
    }

    function onKeydown(event: KeyboardEvent) {
        if (event.key === "Enter") {
            event.preventDefault();
            onSave(draft);
        } else if (event.key === "Escape") {
            event.preventDefault();
            onCancel();
        }
    }
</script>

<!-- The buttons go below the field where it would get too narrow beside them. -->
<div
    class="flex flex-wrap items-center justify-end gap-2 min-w-0 flex-[1_1_12rem]"
>
    <input
        enterkeyhint="done"
        bind:value={draft}
        onkeydown={onKeydown}
        disabled={busy}
        use:focusOnMount
        aria-label={label}
        autocapitalize={code ? "off" : undefined}
        autocorrect={code ? "off" : undefined}
        spellcheck={code ? false : undefined}
        class="field min-w-0 flex-[1_1_14rem]"
    />
    <div class="flex items-center gap-2">
        <button
            type="button"
            onclick={() => onSave(draft)}
            disabled={busy}
            class="button button-small button-primary"
        >
            {t("common.save")}
        </button>
        <button
            type="button"
            onclick={onCancel}
            disabled={busy}
            class="px-2 py-1 rounded text-xs text-zam-textMuted hover:text-zam-textPrimary hover:bg-hover disabled:opacity-50 touch:min-h-9"
        >
            {t("common.cancel")}
        </button>
    </div>
</div>

<script lang="ts" module>
    import type { ActionIcon as TargetIcon } from "./messageActionIcons";

    /** A row for what was right-clicked (a link, an image), above the
     *  message's own actions. */
    export interface ContextTargetRow {
        key: string;
        label: string;
        icon: TargetIcon;
        run: () => void;
    }
</script>

<script lang="ts">
    // Desktop "⋯" menu on the message hover bar: a small popup under the
    // button listing the actions the bar leaves out (the full list, as the
    // right-click menu and the touch sheet have it). Touch uses
    // MessageActionsSheet instead.
    import { t } from "$lib/i18n";
    import Portal from "$lib/components/ui/Portal.svelte";
    import { focusTrap } from "$lib/actions/focusTrap";
    import { dismissOnOutsidePointer } from "$lib/actions/dismissOnOutsidePointer";
    import type {
        MessageActionKey,
        MessageActionRow,
    } from "$lib/utils/messageActionsMenu";
    import {
        MESSAGE_ACTION_ICONS,
        type ActionIcon,
    } from "./messageActionIcons";
    import type { PluginMessageActionView } from "$lib/utils/pluginMessageActions";
    import { noteMenuRightDismiss } from "$lib/utils/messageContextMenu";
    import { SquareCheckBig } from "lucide-svelte";

    interface Props {
        rows: MessageActionRow[];
        targetRows?: ContextTargetRow[];
        pluginRows?: PluginMessageActionView[];
        /** The ⋯ button: the menu hangs under it, and clicking it again
         *  closes the menu rather than reopening it. Omitted when the menu
         *  opens at `point` instead (a right-click). */
        anchor?: HTMLElement | null;
        /** Viewport point to open at (a right-click); used when no anchor. */
        point?: { x: number; y: number } | null;
        onChoose: (key: MessageActionKey) => void;
        onChoosePlugin?: (key: string) => void;
        /** Enter multi-select mode with this message. Unset hides the row. */
        onSelectMessages?: () => void;
        onClose: () => void;
        /** A right-click on the menu itself (desktop: hand over to the
         *  native menu). Unset: the browser's own menu. */
        onContextMenu?: (e: MouseEvent) => void;
    }
    let {
        rows,
        targetRows = [],
        pluginRows = [],
        anchor = null,
        point = null,
        onChoose,
        onChoosePlugin,
        onSelectMessages,
        onClose,
        onContextMenu,
    }: Props = $props();

    const safeRows = $derived(rows.filter((r) => !r.danger));
    const dangerRows = $derived(rows.filter((r) => r.danger));

    // End-aligned under the anchor; flipped above it when there is no room
    // below, and clamped to the viewport. A pointer point opens at its
    // top-left corner instead.
    function place(node: HTMLElement) {
        const raf = requestAnimationFrame(() => {
            const vw = window.innerWidth;
            const vh = window.innerHeight;
            const w = node.offsetWidth;
            const h = node.offsetHeight;
            const rtl = getComputedStyle(node).direction === "rtl";
            let left: number;
            let top: number;
            if (anchor) {
                const a = anchor.getBoundingClientRect();
                left = rtl ? a.left : a.right - w;
                top = a.bottom + 4;
                if (top + h > vh - 4 && a.top - h - 4 >= 4) top = a.top - h - 4;
            } else {
                const p = point ?? { x: 0, y: 0 };
                left = rtl ? p.x - w : p.x;
                top = p.y;
                if (top + h > vh - 4 && p.y - h >= 4) top = p.y - h;
            }
            left = Math.max(4, Math.min(left, vw - w - 4));
            top = Math.max(4, top);
            if (top + h > vh - 4) node.style.maxHeight = vh - top - 4 + "px";
            node.style.left = left + "px";
            node.style.top = top + "px";
            node.style.visibility = "";
        });
        return { destroy: () => cancelAnimationFrame(raf) };
    }

    function run(key: MessageActionKey) {
        // Close first: an action that opens a dialog claims the modal slot.
        onClose();
        onChoose(key);
    }

    function selectMessages() {
        onClose();
        onSelectMessages?.();
    }

    function runPlugin(key: string) {
        onClose();
        onChoosePlugin?.(key);
    }
</script>

{#snippet item(
    label: string,
    icon: ActionIcon | string | undefined,
    danger: boolean,
    onclick: () => void,
)}
    <button
        role="menuitem"
        {onclick}
        class="w-full flex items-center gap-2.5 px-3 py-1.5 text-start text-sm transition-colors hover:bg-zam-messageHover {danger
            ? 'text-zam-danger'
            : 'text-zam-textSecondary hover:text-zam-textPrimary'}"
    >
        {#if icon && typeof icon !== "string"}
            {@const Icon = icon}
            <Icon
                size={16}
                class="flex-shrink-0 {danger
                    ? 'text-zam-danger'
                    : 'text-zam-textMuted'}"
            />
        {:else if icon}
            <!-- A plugin's icon: an SVG path in a 24x24 box. -->
            <svg
                class="w-4 h-4 flex-shrink-0 {danger
                    ? 'text-zam-danger'
                    : 'text-zam-textMuted'}"
                fill="currentColor"
                viewBox="0 0 24 24"><path d={icon} /></svg
            >
        {:else}
            <span
                class="initials-glyph w-4 h-4 flex-shrink-0 grid place-items-center text-xs font-semibold text-zam-textMuted"
                >{label.slice(0, 1)}</span
            >
        {/if}
        <span class="flex-1 truncate">{label}</span>
    </button>
{/snippet}

<Portal>
    <div
        role="menu"
        tabindex="-1"
        aria-label={t("messageActionsSheet.messageActions")}
        use:place
        use:focusTrap={{ onEscape: onClose }}
        use:dismissOnOutsidePointer={{
            onDismiss: (e) => {
                if (e.button === 2) noteMenuRightDismiss();
                onClose();
            },
            ignore: anchor ?? undefined,
        }}
        oncontextmenu={(e) => onContextMenu?.(e)}
        style:visibility="hidden"
        class="fixed z-50 bg-zam-backgroundTertiary border border-zam-divider rounded-lg shadow-xl py-1 min-w-48 max-w-64 overflow-y-auto"
    >
        {#if targetRows.length > 0}
            {#each targetRows as row (row.key)}
                {@render item(row.label, row.icon, false, () => {
                    onClose();
                    row.run();
                })}
            {/each}
            <div class="h-px bg-zam-divider my-1"></div>
        {/if}
        {#each safeRows as row (row.key)}
            {@render item(row.label, MESSAGE_ACTION_ICONS[row.key], false, () =>
                run(row.key),
            )}
        {/each}
        {#if onSelectMessages}
            {@render item(
                t("messageActionsMenu.selectMessages"),
                SquareCheckBig,
                false,
                selectMessages,
            )}
        {/if}
        {#if pluginRows.length > 0}
            <div class="h-px bg-zam-divider my-1"></div>
            {#each pluginRows as row (row.entryId)}
                {@render item(row.label, row.icon, false, () =>
                    runPlugin(row.key),
                )}
            {/each}
        {/if}
        {#if dangerRows.length > 0}
            <div class="h-px bg-zam-divider my-1"></div>
            {#each dangerRows as row (row.key)}
                {@render item(
                    row.label,
                    MESSAGE_ACTION_ICONS[row.key],
                    true,
                    () => run(row.key),
                )}
            {/each}
        {/if}
    </div>
</Portal>

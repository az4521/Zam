<script lang="ts">
    import { renderPlainTextWithTwemoji } from "$lib/utils/twemojiText";
    import type { Snippet } from "svelte";
    import { t } from "$lib/i18n";
    import Portal from "$lib/components/ui/Portal.svelte";
    import BottomSheet from "$lib/components/ui/BottomSheet.svelte";
    import Avatar from "$lib/components/ui/Avatar.svelte";
    import type {
        MessageActionKey,
        MessageActionRow,
    } from "$lib/utils/messageActionsMenu";
    import { MESSAGE_ACTION_ICONS } from "./messageActionIcons";
    import type { PluginMessageActionView } from "$lib/utils/pluginMessageActions";
    import type { RecentEmoji } from "$lib/utils/recentEmoji";
    import QuickReactionGlyph from "./QuickReactionGlyph.svelte";
    import { Smile, SquareCheckBig } from "lucide-svelte";

    interface Props {
        /** Ordered rows from `messageActionsMenu`. */
        rows: MessageActionRow[];
        /**
         * Plain text of the message, shown large and selectable above the rows
         * so part of it can be picked out and copied. Empty hides the preview.
         */
        preview?: string;
        /**
         * The message body as the chat log renders it (formatting, emoji,
         * links, spoilers). Shown in place of the plain `preview` text.
         */
        previewBody?: Snippet;
        /**
         * Who sent the message and when. With it, the preview box is laid out
         * like a chat-log message: avatar, name and time, then the body.
         */
        sender?: {
            id: string;
            name: string;
            avatarSrc?: string | null;
            colour?: string;
            /** Already formatted for display, as in the chat log header. */
            time: string;
            /** Full date and time, for the time's tooltip. */
            fullTime?: string;
        };
        /**
         * Recently used emoji shown as one-tap reactions above the rows, with
         * a button for the full picker that replaces the "Add reaction" row.
         * Undefined when the message can't be reacted to.
         */
        quickReactions?: RecentEmoji[];
        /** React with a quick reaction. The sheet closes itself first. */
        onQuickReact?: (item: RecentEmoji) => void;
        /** Plugin-contributed action rows (appended after core rows). */
        pluginRows?: PluginMessageActionView[];
        /** Run the chosen core action. The sheet closes itself first. */
        onChoose: (key: MessageActionKey) => void;
        /** Run the chosen plugin action. The sheet closes itself first. */
        onChoosePlugin?: (key: string) => void;
        /**
         * Enter multi-select mode with this message. Undefined hides the row
         * (the message can't be selected). The sheet closes itself first.
         */
        onSelectMessages?: () => void;
        /** Dismiss the sheet (backdrop tap / Escape / after a choice). */
        onClose: () => void;
    }
    let {
        rows,
        preview = "",
        previewBody,
        sender,
        pluginRows = [],
        quickReactions,
        onQuickReact,
        onChoose,
        onChoosePlugin,
        onSelectMessages,
        onClose,
    }: Props = $props();

    // A row flagged `confirm` swaps the menu for an inline "are you sure?" step
    // instead of running straight away — today only Delete, which has no
    // follow-up dialog of its own.
    let pending = $state<MessageActionRow | null>(null);

    const ICONS = MESSAGE_ACTION_ICONS;

    // With the quick-reaction row up top, its + button is the way to the
    // picker, so the list drops its own "Add reaction" row.
    const actionRows = $derived(
        quickReactions ? rows.filter((r) => r.key !== "react") : rows,
    );

    /** The everyday actions, as tiles with a short label. */
    const TILE_LABELS: Partial<Record<MessageActionKey, string>> = {
        reply: t("messageItem.reply"),
        thread: t("threadPanel.thread"),
        forward: t("forwardMessageDialog.forward"),
        edit: t("messageActionsMenu.edit"),
    };
    const tiles = $derived(actionRows.filter((r) => r.key in TILE_LABELS));
    const listRows = $derived(
        actionRows.filter((r) => !(r.key in TILE_LABELS) && !r.danger),
    );
    const dangerRows = $derived(actionRows.filter((r) => r.danger));

    function quickReact(item: RecentEmoji) {
        onClose();
        onQuickReact?.(item);
    }

    function pick(row: MessageActionRow) {
        if (row.confirm) {
            pending = row;
            return;
        }
        run(row.key);
    }

    function run(key: MessageActionKey) {
        // Close FIRST, mirroring RoomHeaderOverflowMenu: an action that opens
        // its own dialog (report/redact) claims the single modal slot, so the
        // sheet must release it before the action runs.
        onClose();
        onChoose(key);
    }

    function selectMessages() {
        onClose();
        onSelectMessages?.();
    }

    function runPlugin(key: string) {
        // Close FIRST (release the single modal slot), mirroring core rows:
        // a plugin action may open its own popover/modal.
        onClose();
        onChoosePlugin?.(key);
    }
</script>

{#snippet actionRow(row: MessageActionRow)}
    {@const Icon = ICONS[row.key]}
    <button
        role="menuitem"
        onclick={() => pick(row)}
        class="w-full h-11 flex items-center gap-3 px-4 text-start text-sm transition-colors hover:bg-hover {row.danger
            ? 'text-zam-danger'
            : 'text-zam-textPrimary'}"
    >
        <Icon
            size={20}
            class="flex-shrink-0 {row.danger
                ? 'text-zam-danger'
                : 'text-zam-textMuted'}"
        />
        <span class="flex-1 truncate">{row.label}</span>
    </button>
{/snippet}

<Portal>
    <BottomSheet {onClose}>
        {#if pending}
            <div class="px-4 py-3 select-none">
                <p class="text-sm text-zam-textPrimary mb-3">
                    {t("messageActionsSheet.thisMessage", {
                        label: pending.label,
                    })}
                </p>
                <div class="flex justify-end gap-2">
                    <button
                        onclick={() => (pending = null)}
                        class="px-4 min-h-11 rounded text-sm font-semibold text-zam-textMuted hover:text-zam-textPrimary hover:bg-hover transition-colors"
                        >{t("common.cancel")}</button
                    >
                    <button
                        onclick={() => run(pending!.key)}
                        class="px-4 min-h-11 rounded text-sm font-semibold text-white bg-zam-danger hover:bg-zam-dangerHover transition-colors"
                        >{pending.label}</button
                    >
                </div>
            </div>
        {:else}
            <!--
                Only the message body is selectable. A selection that starts
                out of view in the preview scroller used to jump to the nearest
                selectable content above, the quick-reaction emoji row, so every
                other part of the sheet is select-none.
            -->
            <div class="select-none">
                {#if quickReactions}
                    <div
                        class="flex items-center justify-between gap-2 px-4 pb-3"
                        role="group"
                        aria-label={t("messageItem.quickReact")}
                    >
                        {#each quickReactions as item, i (i)}
                            {@const label =
                                item.kind === "unicode"
                                    ? item.emoji
                                    : `:${item.shortcode}:`}
                            <button
                                onclick={() => quickReact(item)}
                                class="w-12 h-12 flex-shrink-0 rounded-full bg-zam-backgroundSecondary hover:bg-hover grid place-items-center overflow-hidden transition-colors"
                                aria-label={t("messageItem.reactWith", {
                                    emoji: label,
                                })}
                            >
                                <QuickReactionGlyph {item} size={24} />
                            </button>
                        {/each}
                        {#if quickReactions.length < 5}
                            <span class="flex-1"></span>
                        {/if}
                        <button
                            onclick={() => run("react")}
                            class="w-12 h-12 flex-shrink-0 rounded-full bg-zam-backgroundSecondary hover:bg-hover grid place-items-center text-zam-textMuted hover:text-zam-textPrimary transition-colors"
                            aria-label={t("messageItem.addReaction")}
                        >
                            <Smile size={24} />
                        </button>
                    </div>
                {/if}
                {#if sender || preview}
                    <!--
                    The message as the chat log shows it: avatar, name and time,
                    then the body. Long-press on the message lands here, so this
                    is also where text gets selected: selectable, and opted out
                    of the sheet's swipe-down so dragging a selection can't
                    dismiss it.
                -->
                    <div class="px-3 pb-2" data-sheet-no-drag>
                        <div
                            class="max-h-[22vh] overflow-y-auto overscroll-contain rounded-lg bg-zam-backgroundSecondary px-3 py-2 flex gap-3 min-w-0"
                        >
                            {#if sender}
                                <div class="w-8 flex-shrink-0 mt-0.5">
                                    <Avatar
                                        src={sender.avatarSrc}
                                        name={sender.name}
                                        id={sender.id}
                                        size={32}
                                    />
                                </div>
                            {/if}
                            <div class="flex-1 min-w-0">
                                {#if sender}
                                    <div
                                        class="flex items-baseline gap-2 mb-0.5 min-w-0"
                                    >
                                        <span
                                            class="min-w-0 truncate font-semibold text-sm text-zam-textPrimary"
                                            style:color={sender.colour}
                                            >{@html renderPlainTextWithTwemoji(
                                                sender.name,
                                            )}</span
                                        >
                                        <span
                                            class="text-xs text-zam-textMuted whitespace-nowrap flex-shrink-0"
                                            title={sender.fullTime}
                                            >{sender.time}</span
                                        >
                                    </div>
                                {/if}
                                {#if previewBody && preview}
                                    <div class="select-text">
                                        {@render previewBody()}
                                    </div>
                                {:else if preview}
                                    <p
                                        class="text-sm leading-relaxed text-zam-textPrimary whitespace-pre-wrap break-words select-text"
                                    >
                                        {preview}
                                    </p>
                                {/if}
                            </div>
                        </div>
                    </div>
                {/if}
                <div
                    role="menu"
                    aria-label={t("messageActionsSheet.messageActions")}
                >
                    {#if tiles.length > 0}
                        <div class="tile-group mx-3 mb-1.5">
                            {#each tiles as row (row.key)}
                                {@const Icon = ICONS[row.key]}
                                <button
                                    role="menuitem"
                                    onclick={() => pick(row)}
                                    aria-label={row.label}
                                    class="flex-1 min-w-0 h-14 flex flex-col items-center justify-center gap-1 rounded bg-zam-backgroundSecondary text-xs font-medium text-zam-textPrimary hover:bg-hover"
                                >
                                    <Icon size={20} />
                                    <span class="max-w-full truncate px-1"
                                        >{TILE_LABELS[row.key]}</span
                                    >
                                </button>
                            {/each}
                        </div>
                    {/if}
                    {#each listRows as row (row.key)}
                        {@render actionRow(row)}
                    {/each}
                    {#if onSelectMessages}
                        <button
                            role="menuitem"
                            onclick={selectMessages}
                            class="w-full h-11 flex items-center gap-3 px-4 text-start text-sm transition-colors hover:bg-hover text-zam-textPrimary"
                        >
                            <SquareCheckBig
                                size={20}
                                class="flex-shrink-0 text-zam-textMuted"
                            />
                            <span class="flex-1 truncate"
                                >{t("messageActionsMenu.selectMessages")}</span
                            >
                        </button>
                    {/if}
                    {#each pluginRows as row (row.entryId)}
                        <button
                            role="menuitem"
                            onclick={() => runPlugin(row.key)}
                            class="w-full h-11 flex items-center gap-3 px-4 text-start text-sm transition-colors hover:bg-hover text-zam-textPrimary"
                        >
                            {#if row.icon}
                                <svg
                                    class="w-5 h-5 flex-shrink-0 text-zam-textMuted"
                                    fill="currentColor"
                                    viewBox="0 0 24 24"
                                    ><path d={row.icon} /></svg
                                >
                            {:else}
                                <span
                                    class="initials-glyph w-5 h-5 flex-shrink-0 grid place-items-center text-xs font-semibold text-zam-textMuted"
                                    >{row.label.slice(0, 1)}</span
                                >
                            {/if}
                            <span class="flex-1 truncate">{row.label}</span>
                        </button>
                    {/each}
                    {#each dangerRows as row (row.key)}
                        {@render actionRow(row)}
                    {/each}
                </div>
            </div>
        {/if}
    </BottomSheet>
</Portal>

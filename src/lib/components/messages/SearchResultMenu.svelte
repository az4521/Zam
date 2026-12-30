<script lang="ts">
    // Right-click menu of a message search result: the actions of a message's
    // own menu that need no row in the timeline. The rest (reply, edit, react)
    // are there after jumping to the message.
    import type { MatrixEvent } from "matrix-js-sdk";
    import { t } from "$lib/i18n";
    import {
        getMessageShareLink,
        resolveIndexedEventId,
    } from "$lib/matrix/client";
    import { publishMessageMenu } from "$lib/desktopMessageMenu";
    import {
        clearModalIfOwner,
        closeModal,
        interfaceState,
        openModal,
    } from "$lib/stores/interface.svelte";
    import { settingsState } from "$lib/stores/settings.svelte";
    import { hiddenSenderText } from "$lib/stores/softIgnore.svelte";
    import { showErrorToast, showToast } from "$lib/stores/toasts.svelte";
    import { isIndexPlaceholderId } from "$lib/utils/eventIndex";
    import {
        messageActionsMenu,
        type MessageActionKey,
        type MessageActionRow,
    } from "$lib/utils/messageActionsMenu";
    import {
        installPointerTypeTracker,
        lastPointerWasMouse,
        takeMenuRightDismiss,
    } from "$lib/utils/messageContextMenu";
    import MessageActionsPopover from "./MessageActionsPopover.svelte";

    interface Target {
        event: MatrixEvent;
        roomId: string;
        /** May be an index placeholder: resolved when a link is copied. */
        eventId: string;
        text: string;
    }

    installPointerTypeTracker();

    const TEXT_TYPES = ["m.text", "m.notice", "m.emote"];

    let target = $state.raw<Target | null>(null);
    let point = $state.raw({ x: 0, y: 0 });
    let showing = $state<"menu" | "forward" | "source" | null>(null);
    let slotToken = 0;
    let clearPublished: (() => void) | null = null;
    $effect(() => () => {
        clearModalIfOwner(slotToken);
        clearPublished?.();
    });

    function rowsFor(m: Target): MessageActionRow[] {
        const type = m.event.getType();
        // A blocked sender's text is hidden here, so it is not offered either.
        const hidden = hiddenSenderText(m.event.getSender()) !== null;
        return messageActionsMenu({
            canReact: false,
            canReply: false,
            canEdit: false,
            thread: null,
            canForward:
                !hidden && (type === "m.room.message" || type === "m.sticker"),
            canCopyText:
                !hidden &&
                TEXT_TYPES.includes(m.event.getContent().msgtype ?? "") &&
                m.text.trim().length > 0,
            canPin: false,
            isPinned: false,
            hasLink: true,
            canViewSource: true,
            canReport: false,
            canRedact: false,
            canDelete: false,
        });
    }

    function show(what: "menu" | "forward" | "source") {
        slotToken = openModal(
            what === "menu"
                ? "message-actions"
                : what === "forward"
                  ? "forward-message"
                  : "view-source",
            () => (showing = null),
        );
        showing = what;
    }

    /** Handle a right-click on a result, as a message row does. */
    export function open(e: MouseEvent, m: Target) {
        const desktop = !!window.desktop?.contextMenu;
        if (interfaceState.isTouchscreen && (desktop || !lastPointerWasMouse()))
            return;
        if (e.button !== 2 && !e.ctrlKey) return;
        const again = takeMenuRightDismiss();
        if (desktop && (settingsState.nativeMessageMenuOnDesktop || again)) {
            clearPublished?.();
            clearPublished = publishMessageMenu(rowsFor(m), (key) => {
                target = m;
                choose(key as MessageActionKey);
            });
            return;
        }
        // Shift keeps the browser's own menu.
        if (e.shiftKey) return;
        e.preventDefault();
        target = m;
        point = { x: e.clientX, y: e.clientY };
        show("menu");
    }

    async function copy(text: string, done: string, failed: string) {
        try {
            await navigator.clipboard.writeText(text);
            showToast(done, { tone: "accent" });
        } catch {
            showErrorToast(failed);
        }
    }

    async function copyLink(m: Target) {
        const failed = t("messageItem.couldnTCopyTheMessageLink");
        const id = isIndexPlaceholderId(m.eventId)
            ? await resolveIndexedEventId(m.roomId, m.eventId).catch(() => null)
            : m.eventId;
        if (!id) {
            showErrorToast(failed);
            return;
        }
        await copy(
            getMessageShareLink(m.roomId, id),
            t("messageItem.linkCopied"),
            failed,
        );
    }

    function choose(key: MessageActionKey) {
        const m = target;
        if (!m) return;
        if (key === "forward") show("forward");
        else if (key === "view-source") show("source");
        else if (key === "copy-link") void copyLink(m);
        else if (key === "copy-text")
            void copy(
                m.text.trim(),
                t("messageActionsMenu.textCopied"),
                t("messageActionsMenu.couldnTCopyText"),
            );
    }
</script>

{#if target && showing === "menu"}
    <MessageActionsPopover
        rows={rowsFor(target)}
        {point}
        onChoose={choose}
        onClose={closeModal}
    />
{:else if target && showing === "forward"}
    {#await import("./ForwardMessageDialog.svelte") then { default: ForwardMessageDialog }}
        <ForwardMessageDialog event={target.event} />
    {/await}
{:else if target && showing === "source"}
    {#await import("./ViewSourceDialog.svelte") then { default: ViewSourceDialog }}
        <ViewSourceDialog event={target.event} />
    {/await}
{/if}

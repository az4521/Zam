<script lang="ts">
    import { renderPlainTextWithTwemoji } from "$lib/utils/twemojiText";
    import { hiddenSenderText } from "$lib/stores/softIgnore.svelte";
    import { t } from "$lib/i18n";
    import type { MatrixEvent, Room } from "matrix-js-sdk";
    import Avatar from "$lib/components/ui/Avatar.svelte";
    import LinkPreview from "$lib/components/messages/LinkPreview.svelte";
    import {
        fetchSingleEvent,
        findEventById,
        getMemberAvatar,
        getMemberName,
        getRoom,
        getRoomDisplayName,
        getRoomIdForAlias,
    } from "$lib/matrix/client";
    import { messagesState } from "$lib/stores/messages.svelte";
    import { roomsState } from "$lib/stores/rooms.svelte";
    import { settingsState } from "$lib/stores/settings.svelte";
    import { auth } from "$lib/stores/auth.svelte";
    import { eventPreviewText } from "$lib/utils/eventPreviewText";
    import { readBundledPreview } from "$lib/utils/bundledPreview";
    import {
        parseMatrixLink,
        type EventPermalink,
    } from "$lib/utils/matrixLinks";
    import { urlsToPreview } from "$lib/utils/urlPreviews";
    import { fullTimestamp, messageTimestamp } from "$lib/utils/timeFormat";

    interface Props {
        link: EventPermalink;
        /** The room the linking message is in; its name is not repeated. */
        currentRoomId: string;
        onOpen: () => void;
    }

    let { link, currentRoomId, onOpen }: Props = $props();

    // The linked message, from the loaded timeline when we have it, else
    // fetched on its own. A room we are not in (and that is not world-readable)
    // refuses the fetch: then nothing renders and the link stays a plain link.
    let roomId = $state<string | null>(null);
    let target = $state<MatrixEvent | null>(null);
    $effect(() => {
        const l = link;
        roomId = null;
        target = null;
        let cancelled = false;
        (async () => {
            const id =
                l.kind === "room"
                    ? l.roomId
                    : (await getRoomIdForAlias(l.alias)).roomId;
            if (cancelled) return;
            roomId = id;
            const local = getRoom(id);
            const ev =
                (local && findEventById(local, l.eventId)) ??
                (await fetchSingleEvent(id, l.eventId));
            if (!cancelled) target = ev;
        })().catch((err) => {
            if (!cancelled) console.warn("Could not load linked message:", err);
        });
        return () => {
            cancelled = true;
        };
    });

    const room = $derived.by((): Room | null => {
        void roomsState.roomsTick;
        return roomId ? getRoom(roomId) : null;
    });
    const sender = $derived(target?.getSender() ?? "");
    const senderName = $derived.by(() => {
        void roomsState.roomsTick;
        return room ? getMemberName(room, sender) : sender;
    });
    const senderAvatar = $derived.by(() => {
        void roomsState.roomsTick;
        return room ? getMemberAvatar(room, sender) : null;
    });
    const roomLabel = $derived.by(() => {
        if (!roomId || roomId === currentRoomId) return null;
        if (room) return getRoomDisplayName(room);
        return link.kind === "alias" ? link.alias : null;
    });
    // Reads timelineTick: an encrypted message decrypts in place on the same
    // MatrixEvent, and the decryption bumps the tick (as for reply quotes).
    // An edit that comes after the message bumps only reactionTick.
    const text = $derived.by(() => {
        void messagesState.timelineTick;
        void messagesState.reactionTick;
        if (!target) return null;
        if (target.isRedacted()) return t("messageEmbed.deleted");
        return hiddenSenderText(sender) ?? eventPreviewText(target);
    });

    // The linked message's clear content, read on the same tick as `text`.
    const targetContent = $derived.by((): Record<string, unknown> => {
        void messagesState.timelineTick;
        void messagesState.reactionTick;
        if (!target || target.isRedacted() || hiddenSenderText(sender))
            return {};
        return (target.getContent() ?? {}) as Record<string, unknown>;
    });

    // At most one URL preview, for a plain text message's first http(s) link,
    // the same rule the timeline applies to text messages. Message permalinks
    // are left out, and no embed is nested inside this one: the preview card
    // is a LinkPreview, which never renders a MessageEmbed.
    const previewUrl = $derived.by((): string | null => {
        if (!settingsState.linkPreviewsEnabled) return null;
        const c = targetContent;
        if (c.msgtype !== "m.text") return null;
        const body = typeof c.body === "string" ? c.body : "";
        const formatted =
            typeof c.formatted_body === "string" ? c.formatted_body : null;
        const urls = urlsToPreview(c, body, formatted).filter((url) => {
            const found = parseMatrixLink(url);
            return !(found && found.kind !== "user" && found.eventId);
        });
        return urls[0] ?? null;
    });
</script>

{#if target && text}
    <div
        class="mt-2 flex w-full max-w-lg rounded-lg overflow-hidden border border-zam-divider bg-zam-backgroundSecondary"
    >
        <div class="w-1 flex-shrink-0 bg-zam-accent"></div>
        <div class="flex flex-1 min-w-0 flex-col">
            <button
                type="button"
                class="flex w-full min-w-0 flex-col p-2.5 gap-1 text-start hover:bg-hover transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zam-accent"
                onclick={(e) => {
                    e.preventDefault();
                    onOpen();
                }}
            >
                <span class="sr-only">{t("messageEmbed.jumpToMessage")}</span>
                <div class="flex items-center gap-1.5 min-w-0">
                    <Avatar
                        src={senderAvatar}
                        name={senderName}
                        id={sender}
                        size={18}
                    />
                    <span
                        class="text-xs font-semibold text-zam-textPrimary truncate"
                        >{@html renderPlainTextWithTwemoji(senderName)}</span
                    >
                    {#if roomLabel}
                        <span class="text-xs text-zam-textMuted truncate"
                            >{@html renderPlainTextWithTwemoji(
                                t("messageEmbed.inRoom", {
                                    room: roomLabel,
                                }),
                            )}</span
                        >
                    {/if}
                    <span
                        class="text-xs text-zam-textMuted flex-shrink-0 ms-auto"
                        title={fullTimestamp(target.getTs())}
                        >{messageTimestamp(target.getTs())}</span
                    >
                </div>
                <p
                    dir="auto"
                    class="text-sm text-zam-textSecondary leading-snug line-clamp-4 whitespace-pre-wrap break-words"
                    class:italic={target.isRedacted()}
                >
                    {text}
                </p>
            </button>
            {#if previewUrl}
                <div class="px-2.5 pb-2.5 min-w-0">
                    <LinkPreview
                        url={previewUrl}
                        bundled={readBundledPreview(targetContent, previewUrl)}
                        roomId={roomId ?? currentRoomId}
                        eventId={link.eventId}
                        own={sender === auth.userId}
                    />
                </div>
            {/if}
        </div>
    </div>
{/if}

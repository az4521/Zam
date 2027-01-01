<script lang="ts">
    import { renderPlainTextWithTwemoji } from "$lib/utils/twemojiText";
    import { hiddenSender } from "$lib/stores/softIgnore.svelte";
    import { roomLabel } from "$lib/utils/roomLabel";
    import { t } from "$lib/i18n";
    import { displayContent } from "$lib/utils/displayContent";
    import { eventPreviewText } from "$lib/utils/eventPreviewText";
    import type { MatrixEvent } from "matrix-js-sdk";
    import {
        getRoom,
        getRoomDisplayName,
        getMemberName,
        getMemberAvatar,
        fetchServerNotifications,
        onTimelineEvent,
        type ServerNotification,
        getDirectRoomIds,
    } from "$lib/matrix/client";
    import {
        getAllNotifications,
        notificationsState,
        clearAllForRoom,
        type LoudNotification,
    } from "$lib/stores/notifications.svelte";
    import { navigateToRoom, roomsState } from "$lib/stores/rooms.svelte";
    import { interfaceState } from "$lib/stores/interface.svelte";
    import Avatar from "$lib/components/ui/Avatar.svelte";
    import { groupByDay } from "$lib/utils/notificationGroups";
    import { daySeparator, timeOnly } from "$lib/utils/timeFormat";

    interface Props {
        onClose: () => void;
        onJumpTo: (roomId: string, eventId: string) => void;
    }

    let { onClose, onJumpTo }: Props = $props();

    let serverSupport = $state<"unknown" | "yes" | "no" | "error">("unknown");
    let serverNotifications = $state<ServerNotification[]>([]);
    let loading = $state(true);
    let refreshTimer: ReturnType<typeof setTimeout> | null = null;
    let refreshInFlight = false;
    let refreshQueued = false;
    let refreshGeneration = 0;

    async function refresh() {
        if (refreshInFlight) {
            refreshQueued = true;
            return;
        }
        refreshInFlight = true;
        const generation = ++refreshGeneration;
        loading = true;
        const res = await fetchServerNotifications(100);
        if (generation !== refreshGeneration) return;
        if (res.status === "unsupported") {
            serverSupport = "no";
        } else if (res.status === "error") {
            console.warn("[notifications] fetch failed", res.error);
            serverSupport = "error";
        } else {
            serverSupport = "yes";
            // Keep anything that actually notifies — both "loud" (has a sound
            // tweak) and "silent" (notify with no sound). Drop dont_notify rows.
            serverNotifications = res.notifications.filter((n) =>
                (n.actions ?? []).includes("notify"),
            );
        }
        loading = false;
        refreshInFlight = false;
        if (refreshQueued) {
            refreshQueued = false;
            scheduleRefresh();
        }
    }

    function scheduleRefresh() {
        if (refreshTimer) clearTimeout(refreshTimer);
        refreshTimer = setTimeout(() => {
            refreshTimer = null;
            refresh();
        }, 250);
    }

    $effect(() => {
        refresh();
        const unsub = onTimelineEvent(scheduleRefresh);
        return () => {
            unsub();
            refreshGeneration++;
            if (refreshTimer) clearTimeout(refreshTimer);
        };
    });

    interface DisplayItem {
        roomId: string;
        eventId: string;
        ts: number;
        sender: string;
        body: string;
        read: boolean;
        isInvite: boolean;
    }

    function fromServer(n: ServerNotification): DisplayItem {
        const e = n.event as MatrixEvent;
        const content = displayContent(e) as any;
        return {
            roomId: n.room_id,
            eventId: e.getId() ?? "",
            ts: n.ts,
            sender: e.getSender() ?? "",
            body:
                typeof content?.body === "string"
                    ? content.body
                    : (eventPreviewText(e) ?? ""),
            read: n.read,
            isInvite:
                e.getType() === "m.room.member" &&
                content?.membership === "invite",
        };
    }
    function fromLocal(n: LoudNotification): DisplayItem {
        return { ...n, read: false, isInvite: false };
    }

    const items = $derived.by(() => {
        void notificationsState.tick;
        if (serverSupport === "yes") {
            return serverNotifications
                .map(fromServer)
                .filter((n) => !hiddenSender(n.sender));
        }
        return getAllNotifications()
            .map(fromLocal)
            .filter((n) => !hiddenSender(n.sender));
    });

    const days = $derived(groupByDay(items, (ts) => daySeparator(ts)));

    const directRoomIds = $derived(
        (void roomsState.roomsTick, getDirectRoomIds()),
    );

    /** The room, for the line with the sender. A chat with only the sender in it
     *  would repeat the name. */
    function placeLabel(roomId: string, roomName: string, senderName: string) {
        const isDirect = directRoomIds.has(roomId);
        if (isDirect && roomName === senderName) return "";
        return roomLabel(roomName, isDirect);
    }

    function jump(roomId: string, eventId: string) {
        // Queued like a notification tap: MessageArea runs it once its room
        // is this one. Calling onJumpTo straight after the room switch ran it
        // against the room still on screen, so a mention elsewhere never
        // jumped. A thread reply opens its thread (MessageArea.scrollToMessage).
        if (eventId) navigateToRoom(roomId, eventId);
        else {
            navigateToRoom(roomId);
            onJumpTo(roomId, eventId);
        }
        onClose();
    }

    function clearLocal() {
        for (const roomId of Object.keys(notificationsState.byRoom)) {
            clearAllForRoom(roomId);
        }
    }

    // Read roomsTick so the rows fill in when a missing member is fetched.
    function senderName(n: DisplayItem): string {
        void roomsState.roomsTick;
        const room = getRoom(n.roomId);
        return room ? getMemberName(room, n.sender) : n.sender;
    }
    function senderAvatar(n: DisplayItem): string | null {
        void roomsState.roomsTick;
        const room = getRoom(n.roomId);
        return room ? getMemberAvatar(room, n.sender) : null;
    }
</script>

<div
    class="{interfaceState.isMobile
        ? ''
        : 'w-80'} h-full flex flex-col bg-zam-backgroundSecondary border-l border-zam-divider"
>
    <div
        class="h-12 flex items-center gap-2 px-4 py-3 border-b border-zam-divider flex-shrink-0"
    >
        <h3
            class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide flex-1"
        >
            {t("common.notifications")}
        </h3>
        {#if (serverSupport === "no" || serverSupport === "error") && items.length > 0}
            <button
                onclick={clearLocal}
                class="text-xs text-zam-textMuted hover:text-zam-textPrimary"
                title={t("notificationsPanel.clearAll")}
            >
                {t("notificationsPanel.clearAll")}
            </button>
        {/if}
    </div>

    <div class="flex-1 overflow-y-auto">
        {#if serverSupport === "error"}
            <button
                type="button"
                onclick={refresh}
                class="w-full px-4 py-2 text-start text-xs text-zam-textMuted bg-zam-backgroundTertiary hover:text-zam-textPrimary"
            >
                {t("notificationsPanel.couldNotRefreshServerNotificationsTap")}
            </button>
        {/if}
        {#if loading && serverSupport === "unknown"}
            <div class="flex justify-center mt-8">
                <div
                    class="w-5 h-5 border-2 border-zam-accent border-t-transparent rounded-full animate-spin"
                ></div>
            </div>
        {:else if items.length === 0}
            <p class="text-sm text-zam-textMuted text-center mt-8 px-4">
                {t("notificationsPanel.noNotifications")}
            </p>
        {:else}
            {#each days as day (day.label)}
                <h4
                    class="mx-3 mt-2.5 mb-1 text-xs font-semibold text-zam-textMuted uppercase tracking-wide"
                >
                    {day.label}
                </h4>
                {#each day.items as n (n.eventId)}
                    {@render notification(n)}
                {/each}
            {/each}
        {/if}
    </div>
</div>

{#snippet notification(n: DisplayItem)}
    {@const room = getRoom(n.roomId)}
    {@const roomName = room ? getRoomDisplayName(room) : n.roomId}
    {@const name = senderName(n)}
    <!--
        A real <button>, not a role: activation is the browser's (Enter and Space
        both reach the same `onclick`), and the row renders only text, spans and an
        avatar image, so there is no nested link or control to swallow.

        The purpose is an sr-only span INSIDE the button, never `aria-label`:
        aria-label (accname step 2C) outranks name-from-content (2F), so labelling
        the button would suppress the sender, time, room and message. As a child it
        *prefixes* the content instead.
    -->
    <button
        type="button"
        onclick={() => jump(n.roomId, n.eventId)}
        class="w-full flex gap-2.5 px-3 py-[7px] text-start hover:bg-hover transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-zam-accent"
    >
        <span class="sr-only">{t("notificationsPanel.jumpToMessage")}</span>
        <Avatar src={senderAvatar(n)} {name} id={n.sender} size={32} />
        <span class="flex-1 min-w-0">
            <span class="flex items-baseline gap-1.5 leading-5">
                <span class="flex-1 min-w-0 truncate">
                    <span class="text-sm font-semibold text-zam-textPrimary"
                        >{@html renderPlainTextWithTwemoji(name)}</span
                    >
                    {#if !n.isInvite}
                        <span class="text-xs text-zam-textMuted"
                            >{@html renderPlainTextWithTwemoji(
                                placeLabel(n.roomId, roomName, name),
                            )}</span
                        >
                    {/if}
                </span>
                <span class="flex-shrink-0 text-xs text-zam-textMuted"
                    >{timeOnly(n.ts)}</span
                >
            </span>
            <span
                class="line-clamp-3 break-words text-[13px] leading-[18px] text-zam-textSecondary"
            >
                {n.isInvite
                    ? t("notificationsPanel.invitedYouTo", { roomName })
                    : n.body || t("notificationsPanel.message")}
            </span>
        </span>
        {#if !n.read}
            <span
                role="img"
                aria-label={t("notificationsPanel.unread")}
                class="self-center w-2 h-2 flex-shrink-0 rounded-full bg-zam-textPrimary"
            ></span>
        {/if}
    </button>
{/snippet}

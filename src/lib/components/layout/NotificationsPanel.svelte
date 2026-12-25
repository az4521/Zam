<script lang="ts">
    import { roomLabel } from "$lib/utils/roomLabel";
    import { t } from "$lib/i18n";
    import { displayContent } from "$lib/utils/displayContent";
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
    import { compactDateTime } from "$lib/utils/timeFormat";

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
    }

    function fromServer(n: ServerNotification): DisplayItem {
        const e = n.event as MatrixEvent;
        const content = displayContent(e) as any;
        return {
            roomId: n.room_id,
            eventId: e.getId() ?? "",
            ts: n.ts,
            sender: e.getSender() ?? "",
            body: typeof content?.body === "string" ? content.body : "",
            read: n.read,
        };
    }
    function fromLocal(n: LoudNotification): DisplayItem {
        return { ...n, read: false };
    }

    const items = $derived.by(() => {
        void notificationsState.tick;
        if (serverSupport === "yes") {
            return serverNotifications.map(fromServer);
        }
        return getAllNotifications().map(fromLocal);
    });

    const directRoomIds = $derived(
        (void roomsState.roomsTick, getDirectRoomIds()),
    );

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
            <div class="p-2 space-y-1">
                {#each items as n (n.eventId)}
                    {@const room = getRoom(n.roomId)}
                    {@const roomName = room
                        ? getRoomDisplayName(room)
                        : n.roomId}
                    {@const avatarUrl = room
                        ? getMemberAvatar(room, n.sender)
                        : null}
                    {@const name = room
                        ? getMemberName(room, n.sender)
                        : n.sender}
                    <!--
                        A real <button>, not a role: activation is the browser's
                        (Enter and Space both reach the same `onclick`), and the
                        card renders only text, spans and an avatar image — no
                        nested link or control to swallow.
                        `block w-full text-start` restores the <div>'s layout,
                        which the UA button styles would otherwise shrink-wrap
                        and centre.

                        The purpose is an sr-only span INSIDE the button, never
                        `aria-label`: aria-label (accname step 2C) outranks
                        name-from-content (2F), so labelling the button would
                        suppress the sender, timestamp, room and body preview
                        entirely — a screen reader would hear the purpose and
                        nothing else. As a child it *prefixes* the content
                        instead. Same pattern as RoomHeaderOverflowMenu's badge
                        announcements. `sr-only` is position:absolute, so it is
                        out of flow and cannot disturb the card's layout.
                    -->
                    <button
                        type="button"
                        onclick={() => jump(n.roomId, n.eventId)}
                        class="block w-full text-start p-2 rounded-lg hover:bg-zam-messageHover transition-colors cursor-pointer border-s-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-zam-accent {n.read
                            ? 'border-zam-warning/30 opacity-60'
                            : 'border-zam-warning/70'}"
                    >
                        <span class="sr-only"
                            >{t("notificationsPanel.jumpToMessage")}</span
                        >
                        <div class="flex items-center gap-2 mb-1">
                            <Avatar
                                src={avatarUrl}
                                {name}
                                id={n.sender}
                                size={18}
                            />
                            <span
                                class="text-xs font-semibold text-zam-textPrimary truncate"
                                >{name}</span
                            >
                            <span
                                class="text-xs text-zam-textMuted ms-auto flex-shrink-0"
                                >{compactDateTime(n.ts)}</span
                            >
                        </div>
                        <p class="text-xs text-zam-textMuted truncate mb-1">
                            {t("notificationsPanel.in", {
                                roomName: roomLabel(
                                    roomName,
                                    directRoomIds.has(n.roomId),
                                ),
                            })}
                        </p>
                        <p
                            class="text-xs text-zam-textPrimary line-clamp-3 break-words"
                        >
                            {n.body || t("notificationsPanel.message")}
                        </p>
                    </button>
                {/each}
            </div>
        {/if}
    </div>
</div>

<script lang="ts">
    import { renderPlainTextWithTwemoji } from "$lib/utils/twemojiText";
    import { floatOverChat } from "$lib/actions/floatOverChat";
    import { settingsState } from "$lib/stores/settings.svelte";
    import { toastDock } from "$lib/actions/toastDock.svelte";
    import HiddenMessagesHeader from "$lib/components/messages/HiddenMessagesHeader.svelte";
    import { hiddenSender } from "$lib/stores/softIgnore.svelte";
    import { roomLabel } from "$lib/utils/roomLabel";
    import { t } from "$lib/i18n";
    import { tick, untrack } from "svelte";
    import type { Room, MatrixEvent } from "matrix-js-sdk";
    import MessageItem from "$lib/components/messages/MessageItem.svelte";
    import { auth } from "$lib/stores/auth.svelte";
    import { sedEditLastMessage } from "$lib/matrix/editMessage";
    import { lastEditableOwnMessage } from "$lib/utils/editableMessage";
    import {
        getThreadMessages,
        paginateThreadBack,
        onThreadEvent,
        onLocalEchoUpdated,
        findEventById,
        markThreadRead,
        getThreadName,
        canNameThread,
        setThreadName,
        getDirectRoomIds,
    } from "$lib/matrix/client";
    import { Pencil } from "lucide-svelte";
    import PageHeader from "$lib/components/ui/PageHeader.svelte";
    import RenameThreadDialog from "$lib/components/layout/RenameThreadDialog.svelte";
    import {
        interfaceState,
        openModal,
        closeModal,
    } from "$lib/stores/interface.svelte";
    import { roomsState, bumpUnreadTick } from "$lib/stores/rooms.svelte";
    import MessageInput from "$lib/components/messages/MessageInput.svelte";
    import { composerThreadKey } from "$lib/utils/threadContent";
    import { canSendReceipt } from "$lib/utils/receiptGate";
    import { getLastInputTs, onReturnFromIdle } from "$lib/utils/userActivity";
    import { hiddenRuns, timelineKey } from "$lib/utils/timelineDisplay";

    interface Props {
        room: Room;
        rootEventId: string;
        onClose: () => void;
        /** Fill the container (thread replaces the timeline) instead of the w-80 side panel. */
        fullscreen?: boolean;
        /** Desktop only: show an expand/collapse toggle that flips fullscreen. */
        onToggleFullscreen?: () => void;
        /** A reply to scroll to and highlight once it loads (a notification
         *  tap or an inbox click on a thread message). */
        jumpToEventId?: string | null;
        /** Called once the jump landed or was given up, so it runs once. */
        onJumped?: () => void;
    }

    let {
        room,
        rootEventId,
        onClose,
        fullscreen = false,
        onToggleFullscreen,
        jumpToEventId = null,
        onJumped,
    }: Props = $props();

    // Messages of blocked and ignored users the user chose to show, by id.
    let revealedHiddenIds = $state<Record<string, boolean>>({});

    let scrollEl: HTMLDivElement | undefined = $state(undefined);
    let threadTick = $state(0);
    let loadingOlder = $state(false);
    let noMoreOlder = $state(false);
    let replyToEvent = $state<MatrixEvent | null>(null);
    // The message being edited in this thread's composer (edit mode).
    let editEvent = $state<MatrixEvent | null>(null);
    let messageInputEl:
        { focus: () => void; addFiles: (files: File[]) => void } | undefined =
        $state();

    /** Queue files in this thread's composer (MessageArea's drop handler). */
    export function addFiles(files: File[]) {
        messageInputEl?.addFiles(files);
    }
    // Plain (non-reactive) scroll bookkeeping for the auto-scroll effect below.
    let atBottom = true;
    let lastLatestId: string | null = null;

    function bump() {
        threadTick++;
    }

    async function loadOlder() {
        if (loadingOlder || noMoreOlder) return;
        // The panel is reused (no {#key}) when rootEventId changes, so it can
        // change while paginateThreadBack awaits. Capture it and drop a stale
        // result so thread A's "no more replies" verdict / lock is never applied
        // to thread B (F4).
        const rid = rootEventId;
        loadingOlder = true;
        try {
            const more = await paginateThreadBack(room, rootEventId);
            if (rootEventId !== rid) return;
            if (!more) noMoreOlder = true;
            // Keep the reader where they were: older replies land above, so
            // hold the distance from the bottom across the re-render.
            const fromBottom = scrollEl
                ? scrollEl.scrollHeight - scrollEl.scrollTop
                : 0;
            bump();
            await tick();
            if (scrollEl && rootEventId === rid)
                scrollEl.scrollTop = scrollEl.scrollHeight - fromBottom;
        } catch (err) {
            console.error("Failed to paginate thread:", err);
        } finally {
            if (rootEventId === rid) loadingOlder = false;
        }
    }

    // Re-read thread messages whenever tick changes
    const messages = $derived.by(() => {
        threadTick;
        return getThreadMessages(room, rootEventId);
    });

    // threadTick dependency is load-bearing for the "Create thread" flow: the
    // panel opens on a root whose remote echo hasn't landed in the timeline
    // yet, so the first lookup is null — without the tick this derived never
    // re-runs (stable room + id) and the header stays blank forever. The
    // localEchoUpdated subscription bumps the tick when the echo reconciles.
    const rootEvent = $derived.by(() => {
        threadTick;
        return findEventById(room, rootEventId);
    });

    // Blocks of messages from blocked and ignored people, by row.
    const hiddenBlocks = $derived(
        hiddenRuns(
            messages,
            (e) => hiddenSender(e.getSender()),
            (id) => !!revealedHiddenIds[id],
        ),
    );
    const rootHidden = $derived(
        rootEvent ? hiddenSender(rootEvent.getSender()) : null,
    );
    const rootShown = $derived(!rootHidden || !!revealedHiddenIds[rootEventId]);
    function setHiddenShown(ids: string[], shown: boolean) {
        for (const id of ids) revealedHiddenIds[id] = shown;
    }
    // Thread name (AppShell bumps roomsTick when one changes).
    const threadName = $derived.by(() => {
        void roomsState.roomsTick;
        return getThreadName(room, rootEventId);
    });
    const mayName = $derived.by(() => {
        void roomsState.roomsTick;
        return canNameThread(room, rootEventId);
    });
    // The thread being renamed: pinned when the dialog opens, so a retarget
    // of the panel underneath can't redirect the save.
    let renaming = $state<{ rootId: string; name: string | null } | null>(null);
    function openRename() {
        openModal("rename-thread", () => (renaming = null));
        renaming = { rootId: rootEventId, name: threadName };
    }

    // Subscribe to thread events
    $effect(() => {
        const unsub = onThreadEvent(bump);
        return unsub;
    });

    // Subscribe to local echo updates so pending sends appear immediately
    $effect(() => {
        const unsub = onLocalEchoUpdated((eventRoom: Room) => {
            if (eventRoom.roomId === room.roomId) bump();
        });
        return unsub;
    });

    // Mark the thread read when opened and whenever a new reply lands while it
    // is open. Threaded receipt only (⚑6) — does not touch main-timeline unread.
    // untrack() is load-bearing: sendReadReceipt fires every receipt listener
    // SYNCHRONOUSLY (bumpUnreadTick etc.), so any reactive read inside that
    // cascade would become a dependency of this effect while the cascade's
    // writes retrigger it — an infinite loop (effect_update_depth_exceeded)
    // that froze the whole panel. Track only the open thread + latest reply.
    // Only claim the thread "read" when the user could actually see it —
    // window focused, tab visible and recent input — mirroring the
    // main-timeline gate (receiptGate.ts / MessageArea markAsReadIfDisplayable).
    // Without this a threaded receipt fires while the window is hidden or
    // unattended (S-A2), and the phone drops the push as already read.
    function markThreadReadIfDisplayable() {
        if (
            canSendReceipt({
                hasFocus: document.hasFocus(),
                visible: document.visibilityState === "visible",
                lastInputTs: getLastInputTs(),
                now: Date.now(),
            })
        ) {
            markThreadRead(room, rootEventId)
                .then((cleared) => {
                    if (cleared) bumpUnreadTick();
                })
                .catch(() => {});
        }
    }
    $effect(() => {
        void rootEventId;
        void messages.length;
        untrack(markThreadReadIfDisplayable);
    });
    // Replies that landed while nobody was at the window were held unread:
    // read them on the first input back. A plain listener, not a tracked
    // scope, for the same reason as the effect above.
    $effect(() => onReturnFromIdle(markThreadReadIfDisplayable));

    // Reset pagination flags when the panel retargets to a different thread root.
    // The panel is reused (no {#key}) across a rootEventId change, so without this
    // thread A's noMoreOlder hides "Load older replies" for thread B, and a
    // stranded loadingOlder leaves B's button disabled forever (F4).
    $effect(() => {
        void rootEventId;
        noMoreOlder = false;
        loadingOlder = false;
        replyToEvent = null;
        editEvent = null;
        atBottom = true;
        lastLatestId = null;
    });

    // Follow the newest reply, but only when a new one actually arrives and
    // the reader is already at the bottom (or sent it). `messages` is re-read
    // on every thread/edit/redaction event in ANY room and when older replies
    // load, and none of those may yank someone reading further up.
    $effect(() => {
        const latest = messages[messages.length - 1];
        const latestId = latest?.getId() ?? null;
        if (latestId === lastLatestId) return;
        const first = lastLatestId === null;
        lastLatestId = latestId;
        const mine = !!latest && latest.getSender() === auth.userId;
        if (!first && !atBottom && !mine) return;
        tick().then(() => {
            if (scrollEl) scrollEl.scrollTop = scrollEl.scrollHeight;
        });
    });

    function onScroll() {
        if (!scrollEl) return;
        atBottom =
            scrollEl.scrollHeight - scrollEl.scrollTop - scrollEl.clientHeight <
            80;
    }

    function jumpToReply(eventId: string) {
        const el = scrollEl?.querySelector<HTMLElement>(
            `[data-event-id="${CSS.escape(eventId)}"], [data-collapsed-event-id="${CSS.escape(eventId)}"]`,
        );
        if (!el) return;
        el.scrollIntoView({ block: "center" });
        el.classList.remove("message-highlight");
        void el.offsetWidth;
        el.classList.add("message-highlight");
        setTimeout(() => el.classList.remove("message-highlight"), 2000);
    }

    // Jump to a requested reply: wait for it to render, loading older replies
    // until it is there (bounded), after the open-at-bottom scroll has run.
    let jumpPages = 0;
    $effect(() => {
        const target = jumpToEventId;
        void messages;
        if (!target) {
            jumpPages = 0;
            return;
        }
        untrack(() => {
            void (async () => {
                await tick();
                await tick();
                if (jumpToEventId !== target) return;
                const found = scrollEl?.querySelector(
                    `[data-event-id="${CSS.escape(target)}"], [data-collapsed-event-id="${CSS.escape(target)}"]`,
                );
                if (found) {
                    // After the bottom scroll queued by the effect above.
                    setTimeout(() => {
                        jumpToReply(target);
                        atBottom = false;
                    }, 50);
                    jumpPages = 0;
                    onJumped?.();
                } else if (!noMoreOlder && !loadingOlder && jumpPages < 20) {
                    jumpPages++;
                    await loadOlder();
                } else if (noMoreOlder || jumpPages >= 20) {
                    jumpPages = 0;
                    onJumped?.();
                }
            })();
        });
    });

    function shouldShowHeader(events: MatrixEvent[], index: number): boolean {
        if (index === 0) return true;
        const prev = events[index - 1];
        const curr = events[index];
        if (prev.getSender() !== curr.getSender()) return true;
        return curr.getTs() - prev.getTs() > 5 * 60 * 1000;
    }

    const threadTitle = $derived(threadName ?? t("threadPanel.thread"));
    const renameLabel = $derived(
        threadName
            ? t("renameThreadDialog.renameThread")
            : t("renameThreadDialog.nameThread"),
    );
</script>

<div
    data-thread-panel
    class="{fullscreen
        ? 'w-full'
        : 'w-80 border-l'} h-full flex-shrink-0 relative flex flex-col border-zam-divider bg-zam-background overflow-hidden"
>
    {#if interfaceState.isMobile}
        {#snippet renameButton()}
            {#if mayName}
                <button
                    type="button"
                    onclick={openRename}
                    aria-label={renameLabel}
                    class="icon-button w-11 h-11 flex-shrink-0 grid place-items-center"
                >
                    <Pencil size={18} />
                </button>
            {/if}
        {/snippet}
        <PageHeader
            title={threadTitle}
            onBack={onClose}
            actions={renameButton}
        />
    {:else}
        <!-- Header -->
        <div
            class="h-12 px-4 flex items-center justify-between border-b border-zam-divider flex-shrink-0"
        >
            <span
                class="font-semibold text-zam-textPrimary text-sm truncate min-w-0"
                title={threadName ?? undefined}
                >{@html renderPlainTextWithTwemoji(threadTitle)}</span
            >
            <div class="flex items-center gap-1 flex-shrink-0">
                {#if mayName}
                    <button
                        onclick={openRename}
                        class="icon-button p-1.5"
                        title={renameLabel}
                        aria-label={renameLabel}
                    >
                        <svg
                            class="w-4 h-4"
                            fill="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path
                                d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"
                            />
                        </svg>
                    </button>
                {/if}
                {#if onToggleFullscreen}
                    <button
                        onclick={onToggleFullscreen}
                        class="icon-button p-1.5"
                        title={fullscreen
                            ? t("threadPanel.collapseThread")
                            : t("threadPanel.expandThread")}
                    >
                        {#if fullscreen}
                            <svg
                                class="w-4 h-4"
                                fill="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    d="M22 3.41 16.71 8.7 20 12h-8V4l3.29 3.29L20.59 2 22 3.41zM3.41 22l5.29-5.29L12 20v-8H4l3.29 3.29L2 20.59 3.41 22z"
                                />
                            </svg>
                        {:else}
                            <svg
                                class="w-4 h-4"
                                fill="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    d="M21 11V3h-8l3.29 3.29-10 10L3 13v8h8l-3.29-3.29 10-10L21 11z"
                                />
                            </svg>
                        {/if}
                    </button>
                {/if}
                <button
                    onclick={onClose}
                    class="icon-button p-1.5"
                    title={t("threadPanel.closeThread")}
                >
                    <svg
                        class="w-4 h-4"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path
                            d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"
                        />
                    </svg>
                </button>
            </div>
        </div>
    {/if}

    <!-- Thread root message, rendered like any other message (media,
         formatting, reactions) but capped so a long root can't push the
         replies off screen. -->
    {#if rootEvent}
        <div
            class="py-1 border-b border-zam-divider flex-shrink-0 bg-zam-backgroundSecondary max-h-60 overflow-y-auto"
        >
            {#if rootHidden}
                <HiddenMessagesHeader
                    reason={rootHidden}
                    count={1}
                    open={rootShown}
                    onToggle={() => setHiddenShown([rootEventId], !rootShown)}
                />
            {/if}
            {#if rootShown}
                <MessageItem
                    event={rootEvent}
                    {room}
                    showHeader={true}
                    onStartEdit={(ev) => (editEvent = ev)}
                    isBeingEdited={!!editEvent &&
                        editEvent.getId() === rootEvent.getId()}
                    onReply={(e) => {
                        replyToEvent = e;
                        messageInputEl?.focus();
                    }}
                    {jumpToReply}
                />
            {/if}
        </div>
    {/if}

    <!-- Replies -->
    <div
        bind:this={scrollEl}
        data-thread-scroll="true"
        onscroll={onScroll}
        class="chat-behind-box flex-1 overflow-y-auto py-2 floating:pb-0"
    >
        {#if messages.length === 0}
            <p class="text-xs text-zam-textMuted text-center mt-4 px-4">
                {t("threadPanel.noRepliesYetStartTheThread")}
            </p>
        {/if}
        {#if messages.length > 0 && !noMoreOlder}
            <div class="px-4 pb-2 text-center">
                <button
                    onclick={loadOlder}
                    disabled={loadingOlder}
                    class="text-xs text-zam-textMuted hover:text-zam-textPrimary disabled:opacity-40 transition-colors"
                >
                    {loadingOlder
                        ? t("common.loading")
                        : t("threadPanel.loadOlderReplies")}
                </button>
            </div>
        {/if}
        {#each messages as event, i (timelineKey(event))}
            {@const hidden = hiddenBlocks[i]}
            {#if hidden?.start === i}
                <HiddenMessagesHeader
                    reason={hidden.reason}
                    count={hidden.ids.length}
                    open={hidden.open}
                    onToggle={() => setHiddenShown(hidden.ids, !hidden.open)}
                />
            {/if}
            {#if hidden && !hidden.open}
                <!-- Lets a jump find a collapsed message. -->
                <div data-collapsed-event-id={event.getId()}></div>
            {:else}
                <MessageItem
                    {event}
                    {room}
                    showHeader={shouldShowHeader(messages, i) ||
                        hidden?.start === i}
                    timelineEvents={messages}
                    timelineIndex={i}
                    onStartEdit={(ev) => (editEvent = ev)}
                    isBeingEdited={!!editEvent &&
                        editEvent.getId() === event.getId()}
                    onReply={(e) => {
                        replyToEvent = e;
                        messageInputEl?.focus();
                    }}
                    {jumpToReply}
                />
            {/if}
        {/each}
    </div>

    <!-- Reply input; the "Floating message box" setting puts it over the
         end of the replies -->
    <div
        use:toastDock
        use:floatOverChat={{
            chat: () => scrollEl,
            floats: () => settingsState.floatingComposer,
        }}
        class="flex-shrink-0 floating:absolute floating:bottom-0 floating:start-0 floating:end-0 floating:z-20 floating:pointer-events-none"
    >
        <MessageInput
            bind:this={messageInputEl}
            roomId={room.roomId}
            roomName={roomLabel(
                room.name ?? "",
                getDirectRoomIds().has(room.roomId),
            )}
            {room}
            threadRootId={rootEventId}
            {replyToEvent}
            {editEvent}
            onCancelEdit={() => {
                editEvent = null;
            }}
            onRequestEditLast={() => {
                const last = lastEditableOwnMessage(messages, auth.userId);
                if (last) editEvent = last;
            }}
            onCancelReply={() => {
                replyToEvent = null;
            }}
            onRestoreReply={(eventId) => {
                replyToEvent ??= findEventById(room, eventId);
            }}
            composerKey={composerThreadKey(room.roomId, rootEventId)}
            onSedEdit={(cmd) =>
                sedEditLastMessage(room, messages, auth.userId, cmd)}
        />
    </div>
</div>

{#if renaming && interfaceState.modal === "rename-thread"}
    {@const target = renaming}
    <RenameThreadDialog
        name={target.name}
        onSave={(name) => setThreadName(room, target.rootId, name)}
        onClose={closeModal}
    />
{/if}

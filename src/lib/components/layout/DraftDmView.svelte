<script lang="ts">
    import { toastDock } from "$lib/actions/toastDock.svelte";
    import MenuAttentionDot from "$lib/components/layout/MenuAttentionDot.svelte";
    import { t } from "$lib/i18n";
    import { tick, untrack } from "svelte";
    import { Lock, X } from "lucide-svelte";
    import {
        createDirectMessage,
        fetchUserProfile,
        getRoom,
        hasExistingDirectMessage,
        retryRoomFollowUp,
    } from "$lib/matrix/client";
    import { isRoomEncrypted } from "$lib/matrix/crypto";
    import { sendInvitePreview } from "$lib/matrix/invitePreview";
    import {
        roomsState,
        setActiveRoom,
        closeDraftDm,
    } from "$lib/stores/rooms.svelte";
    import { showErrorToast } from "$lib/stores/toasts.svelte";
    import type { RoomFollowUp } from "$lib/utils/roomCreationOutcome";
    import {
        shouldWarnPlaintextDmReuse,
        PLAINTEXT_DM_REUSE_WARNING,
    } from "$lib/utils/roomEncryption";
    import { matrixErrorMessage } from "$lib/utils/knock";
    import { renderPlainTextWithTwemoji } from "$lib/utils/twemojiText";
    import Avatar from "$lib/components/ui/Avatar.svelte";
    import RoomlessTools from "$lib/components/layout/RoomlessTools.svelte";
    import MessageInput from "$lib/components/messages/MessageInput.svelte";

    interface Props {
        userId: string;
        encrypt: boolean;
        isMobile?: boolean;
        onMenuOpen?: () => void;
    }

    let { userId, encrypt, isMobile = false, onMenuOpen }: Props = $props();

    let sending = $state(false);
    let error = $state("");
    let dragOver = $state(false);
    let profile = $state<{
        displayName: string | null;
        avatarUrl: string | null;
    }>({ displayName: null, avatarUrl: null });
    let scrollEl = $state<HTMLDivElement>();
    let messageInputEl = $state<ReturnType<typeof MessageInput>>();
    let createdRoom: { userId: string; roomId: string } | null = null;
    let creatingPromise: {
        userId: string;
        promise: Promise<string | null>;
    } | null = null;

    // Whom each room was made for. By the time something is sent there the props
    // may show someone else, or can't be read because the pane is closed.
    const roomTargets = new Map<string, string>();

    const name = $derived(profile.displayName || userId);

    // The pane is not remounted when the draft is retargeted to someone else,
    // so the profile, any error and any in-flight creation all belong to one userId.
    $effect(() => {
        const target = userId;
        untrack(() => {
            profile = { displayName: null, avatarUrl: null };
            error = "";
            sending = false;
            createdRoom = null;
            creatingPromise = null;
        });
        let stale = false;
        void fetchUserProfile(target).then((p) => {
            if (!stale) profile = p;
        });
        void tick().then(() => {
            if (!stale) messageInputEl?.focus();
        });
        return () => {
            stale = true;
        };
    });

    // A DM with this person can appear while the draft is open: they messaged
    // first, or another session of this account opened one. Move onto it
    // rather than leave a draft that would create a second room.
    $effect(() => {
        void roomsState.roomsTick;
        const target = userId;
        untrack(() => {
            if (!sending && hasExistingDirectMessage(target))
                void openExisting(target);
        });
    });

    async function openExisting(target: string) {
        try {
            const { roomId } = await createDirectMessage(target, encrypt);
            if (roomsState.draftDm?.userId === target) setActiveRoom(roomId);
        } catch {
            /* the draft stays usable; sending retries the same lookup */
        }
    }

    // Same recovery the other DM entry points offer: the room is real, so only
    // the failed m.direct write is retried (TX-01).
    function surfaceFollowUp(followUp: RoomFollowUp) {
        if (followUp.status === "none" || followUp.status === "ok") return;
        const task = followUp.task;
        showErrorToast(followUp.message, {
            label: t("common.retry"),
            run: () => void retryRoomFollowUp(task).then(surfaceFollowUp),
        });
    }

    async function ensureDmRoom(): Promise<string | null> {
        const target = userId;
        // Read now: the pane can be closed while the room is being created.
        const wantEncrypted = encrypt;
        const stillOpen = () => roomsState.draftDm?.userId === target;
        if (createdRoom?.userId === target) return createdRoom.roomId;
        if (creatingPromise?.userId === target) return creatingPromise.promise;
        sending = true;
        error = "";
        const entry: { userId: string; promise: Promise<string | null> } = {
            userId: target,
            promise: Promise.resolve(null),
        };
        creatingPromise = entry;
        entry.promise = (async () => {
            try {
                // The room, and the invite, only come into being on first send.
                const { roomId, followUp } = await createDirectMessage(
                    target,
                    wantEncrypted,
                );
                surfaceFollowUp(followUp);
                if (
                    shouldWarnPlaintextDmReuse({
                        followUpStatus: followUp.status,
                        wantEncrypted,
                        roomEncrypted: isRoomEncrypted(getRoom(roomId)),
                    })
                ) {
                    showErrorToast(PLAINTEXT_DM_REUSE_WARNING);
                }
                if (stillOpen()) createdRoom = { userId: target, roomId };
                roomTargets.set(roomId, target);
                return roomId;
            } catch (e) {
                if (stillOpen()) {
                    error = matrixErrorMessage(e, t("draftDm.couldNotStart"));
                    sending = false;
                }
                return null;
            } finally {
                if (creatingPromise === entry) creatingPromise = null;
            }
        })();
        return entry.promise;
    }

    function handleRoomSent(
        roomId: string,
        text?: string,
        eventId?: Promise<string | undefined>,
    ) {
        const target = roomTargets.get(roomId);
        if (!target) return;
        // They can't read the room until they accept the invite, so their Zam
        // gets the text to show on it.
        if (text && eventId)
            void sendInvitePreview(roomId, target, text, eventId);
        if (roomsState.draftDm?.userId !== target) return;
        sending = false;
        setActiveRoom(roomId);
    }

    function onDragOver(e: DragEvent) {
        if (!e.dataTransfer?.types.includes("Files")) return;
        e.preventDefault();
        dragOver = true;
    }

    function onDragLeave(e: DragEvent) {
        if (e.currentTarget === e.target) dragOver = false;
    }

    function onDrop(e: DragEvent) {
        dragOver = false;
        const files = e.dataTransfer?.files;
        if (!files || files.length === 0) return;
        e.preventDefault();
        messageInputEl?.addFiles([...files]);
    }
</script>

<div
    class="flex-1 flex flex-col min-w-0 overflow-hidden relative"
    data-chat-area
    role="region"
    ondragover={onDragOver}
    ondragleave={onDragLeave}
    ondrop={onDrop}
>
    {#if dragOver}
        <div
            class="absolute inset-2 z-30 rounded-lg border-2 border-dashed border-zam-accent bg-zam-backgroundPrimary/80 pointer-events-none"
        ></div>
    {/if}

    <div
        class="h-12 px-4 flex items-center gap-3 border-b border-zam-divider shadow-sm flex-shrink-0"
    >
        {#if isMobile}
            <button
                onclick={onMenuOpen}
                class="icon-button relative p-1.5 -ms-1 flex-shrink-0"
                title={t("common.openRoomList")}
                aria-label={t("common.openRoomList")}
            >
                <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z" />
                </svg>
                <MenuAttentionDot />
            </button>
        {/if}
        <Avatar src={profile.avatarUrl} {name} id={userId} size={24} />
        <h2 class="font-semibold text-zam-textPrimary truncate" title={name}>
            {@html renderPlainTextWithTwemoji(name)}
        </h2>
        {#if encrypt}
            <span
                class="text-zam-textMuted flex-shrink-0"
                title={t("draftDm.encrypted")}
                aria-label={t("draftDm.encrypted")}
            >
                <Lock size={16} />
            </span>
        {/if}
        <RoomlessTools />
        <button
            onclick={closeDraftDm}
            class="icon-button p-1.5 flex-shrink-0"
            title={t("draftDm.discard")}
            aria-label={t("draftDm.discard")}
        >
            <X size={18} />
        </button>
    </div>

    <div
        bind:this={scrollEl}
        class="flex-1 overflow-y-auto flex flex-col justify-end px-4 pb-4"
    >
        <div class="max-w-xl">
            <Avatar src={profile.avatarUrl} {name} id={userId} size={80} />
            <h3
                class="mt-3 text-2xl font-bold text-zam-textPrimary break-words"
            >
                {@html renderPlainTextWithTwemoji(name)}
            </h3>
            {#if profile.displayName}
                <p class="text-zam-textMuted text-sm break-all">{userId}</p>
            {/if}
            <p class="mt-3 text-zam-textSecondary">
                {@html renderPlainTextWithTwemoji(t("draftDm.intro", { name }))}
            </p>
            <p class="mt-1 text-sm text-zam-textMuted">
                {@html renderPlainTextWithTwemoji(
                    t("draftDm.lazyNote", { name }),
                )}
            </p>
        </div>
    </div>

    <div use:toastDock class="flex-shrink-0">
        {#if error}
            <p role="alert" class="px-4 mb-1 text-sm text-zam-danger">
                {error}
            </p>
        {/if}
        <MessageInput
            bind:this={messageInputEl}
            roomId=""
            roomName={name}
            composerKey={`draft-dm:${userId}`}
            draftPeerUserId={userId}
            {scrollEl}
            ensureRoom={ensureDmRoom}
            onRoomSent={handleRoomSent}
        />
    </div>
</div>

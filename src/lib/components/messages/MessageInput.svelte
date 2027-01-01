<script lang="ts">
    import { renderPlainTextWithTwemoji } from "$lib/utils/twemojiText";
    import { hiddenSender } from "$lib/stores/softIgnore.svelte";
    import {
        galleryAvailable,
        readGalleryFile,
        type GalleryItem,
        type GalleryPickState,
    } from "$lib/nativeGallery";
    import { isIos, isMobileNative } from "$lib/utils/mobileNative";
    import { watchKeyboardInset } from "$lib/actions/aboveKeyboard";
    import Portal from "$lib/components/ui/Portal.svelte";
    import BottomSheet from "$lib/components/ui/BottomSheet.svelte";
    import { guardInertImages } from "$lib/stores/mediaAuth.svelte";
    import { t } from "$lib/i18n";
    import { keybindsState, pickerForKey } from "$lib/stores/keybinds.svelte";
    import { onMount, tick, untrack, type Snippet } from "svelte";
    import type { MatrixEvent, Room } from "matrix-js-sdk";
    import {
        getRooms,
        getSpaces,
        getSpaceRoomIds,
        getDirectRoomIds,
        getRoomMentionLink,
        sendComposerContent,
        sendTextMessage,
        sendFormattedMessage,
        sendSticker,
        sendSoundMessage,
        getRoom,
        sendFile,
        sendExistingMedia,
        getMediaUploadSizeLimit,
        getMemberName,
        getMemberAvatar,
        getRoomMembers,
        loadRoomMembersIfNeeded,
        isLargeRoom,
        ensureRoomMembers,
        searchUserDirectory,
        getCustomEmojis,
        getCustomEmojiIndex,
        onRoomMembersChanged,
        mxcToHttp,
        sendTyping,
        onTypingEvent,
        getOwnUserId,
        sendEmote,
        leaveRoom,
        inviteUser,
        setRoomTopic,
        kickUser,
        banUser,
        setOwnDisplayName,
        setUserPowerLevel,
        getOwnServerName,
        canSendMessages,
        getMyPowerLevel,
        getRoomPowerLevels,
        sendThreadReply,
        isRoomCachedOnly,
        type CustomEmoji,
        type CustomSticker,
        type MediaCaption,
        type MediaRelation,
    } from "$lib/matrix/client";
    import {
        filePlayAsGif,
        reusableMediaOfFile,
    } from "$lib/matrix/favouriteFile";
    import { addRoomWidget, canManageWidgets } from "$lib/matrix/widgetState";
    import { parseAddWidgetArg } from "$lib/utils/widgetAdd";
    import { composerThreadKey } from "$lib/utils/threadContent";
    import {
        buildFormattedBody as buildBody,
        mentionsFromFormatted,
        mentionsFromHtml,
    } from "$lib/utils/messageBody";
    import {
        buildInlineTimestampToken,
        convertInlineTimestampsInBody,
        localDateTimeToUnix,
        unixToLocalDateTimeValue,
        type TimestampStyle,
    } from "$lib/utils/inlineTimestamp";
    import TimestampPicker from "./TimestampPicker.svelte";
    import {
        editableBody,
        isEmptyEdit,
        sendMessageEdit,
    } from "$lib/matrix/editMessage";
    import {
        buildReplyContent,
        withReplyMention,
    } from "$lib/utils/replyContent";
    import {
        buildTextContent,
        buildFormattedContent,
    } from "$lib/utils/messageContent";
    import { withUrlPreviewHints } from "$lib/utils/urlPreviews";
    import {
        collectBundledPreviews,
        prepareComposerPreviews,
        readyBundledPreviews,
    } from "$lib/matrix/previewBundling";
    import {
        composerInsertText,
        insertAtSelection,
        type ComposerSelection,
    } from "$lib/utils/composerInsert";
    import {
        applyTextTransforms,
        applyContentTransforms,
    } from "$lib/plugins/outgoingTransforms";
    import { hostBridge } from "$lib/plugins/hostBridge";
    import { shouldQueueSend } from "$lib/utils/sendGating";
    import { queueMessage } from "$lib/stores/outbox.svelte";
    import { textSymbolPresentation } from "$lib/utils/twemoji";
    import {
        convertTrailingShortcode,
        replaceEmojiShortcodes,
    } from "$lib/data/emojiShortcodes";
    import EmojiPicker from "$lib/components/ui/LazyEmojiPicker.svelte";
    import { recordRecentEmoji } from "$lib/stores/recentEmoji.svelte";
    import EmojiSuggestions from "$lib/components/messages/EmojiSuggestions.svelte";
    import { SUGGESTION_LIST_CLASS } from "$lib/components/messages/suggestionList";
    import { keepSelectedVisible } from "$lib/utils/keepSelectedVisible";
    import {
        caretOffset,
        editorText,
        pastedPlainText,
        replaceKeepingImages,
        selectedLength,
        selectionOffsets,
        setCaretOffset as setCaretOffsetIn,
    } from "$lib/utils/composerDom";
    import { emojiToken } from "$lib/utils/imageShortcode";
    import {
        createMemberIndex,
        type MemberIndex,
    } from "$lib/utils/memberIndex";
    import { decorateComposerText } from "$lib/utils/composerDecorate";
    import { TextUndoHistory, diffCaret, undoKind } from "$lib/utils/textUndo";
    import {
        applyEmojiCandidate,
        findEmojiQuery,
        rankEmojiCandidates,
        type EmojiCandidate,
    } from "$lib/utils/emojiAutocomplete";
    import {
        loadEmojiData,
        loadedEmojiData,
        type EmojiEntry,
    } from "$lib/data/emojis";
    import { lazyOnce } from "$lib/utils/lazyOnce";
    import { prefetchGifs } from "$lib/stores/gifPrefetch";
    // Loaded the first time a picker opens, then reused (lazyOnce).
    const loadGifPicker = lazyOnce(
        () => import("$lib/components/ui/GifPicker.svelte"),
    );
    // Pointing at the GIF button is the first sign that GIFs are wanted. Nothing
    // is asked of the GIF provider before that.
    function warmGifPicker() {
        prefetchGifs();
        void loadGifPicker().catch(() => {});
    }
    const loadSoundPicker = lazyOnce(
        () => import("$lib/components/ui/SoundPicker.svelte"),
    );
    const loadStickerPicker = lazyOnce(
        () => import("$lib/components/ui/StickerPicker.svelte"),
    );
    import PickerPanel, {
        preloadPickers,
    } from "$lib/components/messages/PickerPanel.svelte";
    import PickerDock, {
        markPickerSwitch,
    } from "$lib/components/messages/PickerDock.svelte";
    import Avatar from "$lib/components/ui/Avatar.svelte";
    import TypingDots from "$lib/components/ui/TypingDots.svelte";
    import { roomsState } from "$lib/stores/rooms.svelte";
    import { getAvailableSoundPacks } from "$lib/matrix/soundboard";
    import type { Sound } from "$lib/utils/soundboard";
    import { mentionGroupsFor } from "$lib/stores/mentionGroups.svelte";
    import { auth } from "$lib/stores/auth.svelte";
    import { settingsState } from "$lib/stores/settings.svelte";
    import {
        interfaceState,
        openModal,
        closeModal,
        openAddWidgetDialog,
        openComposerPicker,
        openComposerActions,
        releaseComposerActions,
    } from "$lib/stores/interface.svelte";
    import { pluginRegistry } from "$lib/stores/plugins.svelte";
    import ComposerActionsMenu from "$lib/components/messages/ComposerActionsMenu.svelte";
    import SchedulePicker from "$lib/components/messages/SchedulePicker.svelte";
    import ScheduledMessagesBar from "$lib/components/messages/ScheduledMessagesBar.svelte";
    import {
        ensureScheduleSupport,
        scheduledForRoom,
        scheduleMessage,
        scheduledState,
    } from "$lib/stores/scheduledMessages.svelte";
    import { compactDateTime } from "$lib/utils/timeFormat";
    import RenameAttachmentDialog from "$lib/components/messages/RenameAttachmentDialog.svelte";
    import VoiceRecorder from "$lib/components/messages/VoiceRecorder.svelte";
    import OutboxStrip from "$lib/components/messages/OutboxStrip.svelte";
    import { pickAudioMimeType } from "$lib/utils/voiceMessage";
    import { openCreatePollDialog } from "$lib/stores/pollDialog.svelte";
    import { openGameInviteDialog } from "$lib/stores/gameInviteDialog.svelte";
    import { openShareLocationDialog } from "$lib/stores/locationDialog.svelte";
    import {
        getDraft,
        setDraft,
        clearDraft,
        registerLiveComposer,
        registerDraftFlusher,
    } from "$lib/stores/composerDrafts.svelte";
    import {
        getFileQueue,
        addQueuedFile,
        removeQueuedFile,
        renameQueuedFile,
        markQueuedFilesDirect,
        setQueuedFileDirect,
        setQueuedFileGif,
        dropQueuedFilePreview,
        previewUrlFor,
        clearFileQueue,
        replaceQueuedFile,
        type QueuedFile,
    } from "$lib/stores/composerFileQueue.svelte";
    import { openPackImageCreator } from "$lib/stores/packImageCreator.svelte";
    import EditImageDialog from "$lib/components/messages/EditImageDialog.svelte";
    import { canEditImage } from "$lib/utils/imageEditRender";
    import type { ImageEdit } from "$lib/utils/imageEdit";
    import { SvelteMap } from "svelte/reactivity";
    import { composerVideoPreview } from "$lib/actions/composerVideoPreview";
    import { isAbortError, sendQueuedFiles } from "$lib/utils/queuedFileSend";
    import { filesToRestoreAfterSend } from "$lib/utils/composerFileRestore";
    import { chunkGalleryItems } from "$lib/utils/gallery";
    import {
        sendGallery,
        startPreUpload,
        detachPreUpload,
        cancelPreUpload,
        claimPreUpload,
        leftFailedEcho,
        type PreparedMedia,
    } from "$lib/matrix/media";
    import { preUploadFor } from "$lib/stores/preUploads.svelte";
    import type { PreUploadEntry } from "$lib/utils/preUploadCache";
    import {
        composerTextAfterSend,
        storedDraftAfterSend,
    } from "$lib/utils/composerClear";
    import { insertMention, appendMention } from "$lib/utils/mentionInsert";
    import {
        expandGroupMentions,
        type MentionGroup,
    } from "$lib/utils/mentionGroups";
    import {
        parseSlashCommand,
        matchSlashCommands,
        usageFor,
        parseNickArg,
        parseOpArg,
        parseDeopArg,
        resolveMentionTokens,
        pluginCommandToSlash,
        type SlashCommand,
    } from "$lib/utils/slashCommands";
    import { parseSedCommand, type SedCommand } from "$lib/utils/sedEdit";
    import { enablePacksUsed } from "$lib/stores/packAutoEnable";
    import type { SedEditResult } from "$lib/matrix/editMessage";
    import { pluginComposerButtons } from "$lib/utils/pluginComposer";
    import { resolveUserArg } from "$lib/utils/userSearch";
    import {
        dismissToast,
        showErrorToast,
        showToast,
        toastsState,
    } from "$lib/stores/toasts.svelte";
    import { offerFile } from "$lib/matrix/fileTransfer";
    import { isFileTooLargeError } from "$lib/utils/uploadLimits";
    import { discardRoomSession } from "$lib/matrix/crypto";
    import { matrixErrorMessage } from "$lib/utils/knock";
    import { parseJoinAddress } from "$lib/utils/joinProgress";
    import { startJoin } from "$lib/stores/joins.svelte";
    import { policyErrorText } from "$lib/utils/policyRejection";
    import { isInviteBlockedError } from "$lib/utils/inviteBlocking";
    import { scrollBehavior } from "$lib/utils/motionPreference";
    import {
        Loader2,
        Pencil,
        Plus,
        ImagePlay,
        Sticker,
        Smile,
        SendHorizontal,
        Users,
        Hash,
    } from "lucide-svelte";
    import { parentSpaceMap, spacePathIds } from "$lib/utils/spaceTree";
    import {
        rankRoomSuggestions,
        roomTokenLabel,
        type RoomSuggestion,
    } from "$lib/utils/roomAutocomplete";

    interface Props {
        roomId: string;
        roomName: string;
        room?: Room;
        disabled?: boolean;
        replyToEvent?: MatrixEvent | null;
        onCancelReply?: () => void;
        /** The message being edited in this composer (edit mode). Its text
         *  replaces the composer's until the edit is saved or cancelled. */
        editEvent?: MatrixEvent | null;
        onCancelEdit?: () => void;
        onRequestEditLast?: () => void;
        /** `s/old/new/`: apply it to the user's last message here (the
         *  caller knows which messages that means). */
        onSedEdit?: (cmd: SedCommand) => Promise<SedEditResult>;
        /** "Create thread" (+ menu): the next sent message becomes a thread
         *  root and this fires with its event id so the caller can open it. */
        onThreadCreated?: (rootEventId: string) => void;
        scrollEl?: HTMLElement;
        /** Leave the timeline where it is after a send. Set while viewing a
         *  jumped-to context window: snapping to its bottom paged it forward
         *  all the way to live. */
        keepScrollOnSend?: boolean;
        /** Go to the newest message after a send. Defaults to scrolling
         *  `scrollEl` there. */
        onSnapToBottom?: () => void;
        /** A page key in the composer is about to scroll `scrollEl`. */
        onPageScroll?: () => void;
        threadRootId?: string | null;
        composerKey?: string;
        /** Bound out to the parent: true while a mention/emoji/slash suggestion
         *  list is showing, so it can hide the "jump to present" pill under it
         *  (Discord-style). */
        autocompleteOpen?: boolean;
        /** Peer user id when composing a lazy draft DM before its room exists. */
        draftPeerUserId?: string | null;
        /** Lazily create/resolve the room on first send when `roomId` is empty. */
        ensureRoom?: () => Promise<string | null>;
        /** Fired once a message in a lazily-created room has been sent. */
        onRoomSent?: (
            roomId: string,
            text?: string,
            /** The text's event id, once the server has it. */
            eventId?: Promise<string | undefined>,
        ) => void;
    }

    let {
        roomId,
        roomName,
        room,
        disabled: disabledProp = false,
        replyToEvent = null,
        onCancelReply,
        editEvent = null,
        onCancelEdit,
        onRequestEditLast,
        onSedEdit,
        onThreadCreated,
        scrollEl,
        keepScrollOnSend = false,
        onSnapToBottom,
        onPageScroll,
        threadRootId = null,
        composerKey,
        autocompleteOpen = $bindable(false),
        draftPeerUserId = null,
        ensureRoom,
        onRoomSent,
    }: Props = $props();

    let destroyed = false;
    onMount(() => () => {
        destroyed = true;
    });

    function snapTimelineToBottom() {
        if (destroyed || keepScrollOnSend) return;
        try {
            const el = scrollEl;
            if (!(el instanceof HTMLElement) || !el.isConnected) return;
            if (onSnapToBottom) onSnapToBottom();
            else el.scrollTop = el.scrollHeight;
        } catch {
            // A parent unmounted mid-send turns destructured props into Svelte's
            // internal uninitialized symbol; ignore rather than failing the send.
        }
    }

    const effComposerKey = $derived(composerKey ?? roomId);
    const isThread = $derived(threadRootId != null);

    let text = $state("");
    let isSending = $state(false);
    // Scheduled send: when set, the next text message is held by the server
    // until this time instead of being sent now.
    let scheduleAt = $state<number | null>(null);
    // Checks once per session whether the homeserver can hold scheduled sends.
    onMount(() => {
        void ensureScheduleSupport();
    });
    // Edit mode. `activeEdit` is the edit target when it belongs to this room
    // (a target from another room is ignored). While editing, the composer
    // holds the edit text and the draft the user had typed waits in
    // `editStash`. Not reactive: only the edit effect and draft saves read it.
    const activeEdit = $derived(
        editEvent && editEvent.getRoomId() === roomId ? editEvent : null,
    );
    // Links being typed are prepared for bundling (MSC4095) in the
    // background, image upload included, so Send can attach them without
    // waiting (matrix/previewBundling.ts). Not while editing: edits carry no
    // bundled previews.
    $effect(() => {
        const current = text;
        const target = roomId;
        if (!target || activeEdit || !/https?:\/\//i.test(current)) return;
        const timer = setTimeout(
            () => untrack(() => prepareComposerPreviews(current, target)),
            800,
        );
        return () => clearTimeout(timer);
    });
    let editStash: {
        key: string;
        text: string;
        mentions: Map<string, string>;
    } | null = null;
    let isSavingEdit = $state(false);
    // What to persist as this composer's draft: the stashed draft while
    // editing, so an edit never overwrites the real draft.
    function draftTextNow(): string {
        return editStash ? editStash.text : text;
    }
    function draftMentionsNow(): Map<string, string> {
        return editStash ? editStash.mentions : pendingMentions;
    }
    // In-flight attachment send, scoped to the room the send targeted so a
    // room switch mid-upload doesn't show room A's "sending" note in room B.
    let sendingFileCount = $state(0);
    // Percent of the batch's bytes sent; null before the first progress event.
    // Shows whether a slow send is the upload or what follows. Files upload in
    // parallel, so this sums every file, each counted at its own size until
    // its upload reports a real total.
    let uploadPercent = $state<number | null>(null);
    let uploadLoaded: number[] = [];
    let uploadTotal: number[] = [];
    const onUploadProgress = (i: number) => (loaded: number, total: number) => {
        if (total <= 0) return;
        uploadLoaded[i] = loaded;
        uploadTotal[i] = total;
        const sum = (a: number[]) => a.reduce((s, n) => s + n, 0);
        const all = sum(uploadTotal);
        if (all > 0)
            uploadPercent = Math.floor((sum(uploadLoaded) / all) * 100);
    };
    let sendingRoomId = $state<string | null>(null);
    // Cancels the attachment send in flight (the Cancel button on the sending
    // note): uploads are aborted, events not yet posted are not, and a local
    // echo still queued or encrypting is taken back. Nothing can then hold the
    // composer, whatever the send was stuck on.
    let sendAbort: AbortController | null = null;
    function cancelAttachmentSend() {
        sendAbort?.abort();
    }
    // Queued attachments live in a per-room store, not here: this component
    // stays mounted across room switches, so a local queue followed the user
    // into the next room and Send posted the file there (audit UX-01).
    const fileQueue = $derived(getFileQueue(effComposerKey));
    let textareaEl: HTMLDivElement | undefined = $state();
    let renderingComposer = false;

    // Voice messages: only offer the recorder when the browser can actually
    // record audio (feature-detected once — codec support doesn't change).
    const voiceSupported = pickAudioMimeType() !== "";
    let voiceRecorderOpen = $state(false);

    // "+ → Create thread": armed until the next plain message is sent, which
    // becomes the thread root (a Matrix thread needs a root event, so
    // "create" means "start a thread on what I'm about to say").
    let createThreadArmed = $state(false);

    // Expose a focus hook so the global "type to focus" shortcut (+page) can
    // focus this composer. Only the main composer claims the global hook.
    $effect(() => {
        if (!isThread) {
            interfaceState.focusComposer = () => textareaEl?.focus();
            interfaceState.composerUpload = () => fileInputEl?.click();
            return () => {
                if (interfaceState.focusComposer)
                    interfaceState.focusComposer = null;
                interfaceState.composerUpload = null;
            };
        }
    });

    // Background text restores (a failed notification quick reply) reach the
    // composer that is open for this draft key, main or thread. Same shape as
    // the insertText hook below: `text` is read inside the callback, so the
    // effect depends only on the key.
    $effect(() => {
        const key = effComposerKey;
        return registerLiveComposer(key, (t) =>
            setComposerText(composerInsertText(text, t)),
        );
    });

    // Lets a reload the app triggers itself keep what's typed here
    // (backgroundRelease.ts). `text` is read when flushed, not now.
    $effect(() => {
        const key = effComposerKey;
        return registerDraftFlusher(key, () =>
            setDraft(key, draftTextNow(), draftMentionsNow()),
        );
    });

    // Images committed by the Android keyboard (Gboard stickers, Emoji
    // Kitchen) arrive through AppShell's __matrixKeyboardContent bridge. Only
    // the composer that has focus takes them.
    $effect(() => {
        const onKeyboardContent = (e: Event) => {
            if (!textareaEl || document.activeElement !== textareaEl) return;
            enqueueFile((e as CustomEvent<File>).detail);
        };
        window.addEventListener("matrix-keyboard-content", onKeyboardContent);
        return () => {
            window.removeEventListener(
                "matrix-keyboard-content",
                onKeyboardContent,
            );
            if (textareaEl && document.activeElement === textareaEl)
                setKeyboardImageTarget(false);
        };
    });

    // Tell ComposerWebView (Android) whether the keyboard may insert images:
    // only while a composer has focus. Only changes are sent: each report the
    // native side has not seen can restart the keyboard's input connection.
    let keyboardImageTarget = false;
    function setKeyboardImageTarget(focused: boolean) {
        if (focused === keyboardImageTarget) return;
        keyboardImageTarget = focused;
        (window as any).MatrixKeyboard?.setComposerFocused(focused);
    }

    // Plugin composer.insertText → insert at THIS (main) composer's caret
    // (appends when it has none).
    // Only the main composer claims the global slot (mirrors focusComposer).
    // roomId-guarded so a stale handler from a previous room drops silently.
    // `text` is read inside the handler (a user-action callback), NOT the
    // effect body, so the effect depends only on roomId — no re-register per
    // keystroke, no effect_update_depth issues.
    $effect(() => {
        if (isThread) return;
        const rid = roomId;
        const handler = (ctx: { roomId: string; text: string }) => {
            if (ctx.roomId !== rid) return false;
            insertIntoComposer(ctx.text, true);
            textareaEl?.focus();
            return true;
        };
        hostBridge.insertText = handler;
        return () => {
            if (hostBridge.insertText === handler) hostBridge.insertText = null;
        };
    });

    // Plugin/call-menu insertMention → append an @mention to THIS (main) composer.
    // Same structure as insertText: main composer only, roomId-guarded, no effect
    // deps on `text`/`pendingMentions` — the handler reads+writes them, but those
    // reads are inside the handler callback (not the effect body) so they don't
    // become reactive dependencies. The mount-time drain is wrapped in untrack()
    // to ensure reading pendingMention and writing text/pendingMentions inside the
    // handler does not trigger effect_update_depth_exceeded.
    $effect(() => {
        if (isThread) return;
        const rid = roomId;
        const handler = (ctx: { roomId: string; userId: string }) => {
            if (ctx.roomId !== rid) return;
            const member = (room &&
                getRoomMembers(room).find((m) => m.userId === ctx.userId)) || {
                userId: ctx.userId,
                rawDisplayName: undefined,
            };
            const label = mentionLabelFor(member);
            const inserted = appendMention(text, label);
            text = inserted.text;
            pendingMentions = new Map([
                ...pendingMentions,
                ["@" + label, ctx.userId],
            ]);
            if (
                hostBridge.pendingMention &&
                hostBridge.pendingMention.roomId === ctx.roomId &&
                hostBridge.pendingMention.userId === ctx.userId
            ) {
                hostBridge.pendingMention = null;
            }
            tick().then(() => {
                renderComposer(inserted.caret);
                textareaEl?.focus();
            });
        };
        hostBridge.insertMention = handler;
        // Drain a mention queued before this composer mounted (call→chat flip).
        // Deferred one tick so it runs AFTER the per-room draft-restore effect's
        // synchronous body (which sets `text = draft.text`) — otherwise draft
        // restore clobbers the just-inserted mention. Re-checked at drain time
        // so it stays idempotent (the direct-call path may have cleared it).
        untrack(() => {
            const q = hostBridge.pendingMention;
            if (q && q.roomId === rid) {
                void tick().then(() => {
                    const q2 = hostBridge.pendingMention;
                    if (q2 && q2.roomId === rid && q2.userId === q.userId) {
                        handler(q2);
                    }
                });
            }
        });
        return () => {
            if (hostBridge.insertMention === handler)
                hostBridge.insertMention = null;
        };
    });

    let fileInputEl: HTMLInputElement | undefined = $state();
    // Touch web only (not the desktop app): Zam offers Camera / Photos / Files
    // itself instead of the OS chooser a bare file input would raise.
    let cameraInputEl: HTMLInputElement | undefined = $state();
    let videoCameraInputEl: HTMLInputElement | undefined = $state();
    // Android opens its camera for either a photo or a video, never for both.
    const separateVideoCamera = isMobileNative() && !isIos();
    let photoInputEl: HTMLInputElement | undefined = $state();
    const mobileMediaPicker = $derived(
        interfaceState.isTouchscreen &&
            typeof window !== "undefined" &&
            !window.desktop,
    );
    const cameraSupported =
        typeof HTMLInputElement !== "undefined" &&
        "capture" in HTMLInputElement.prototype;
    let directFileInputEl: HTMLInputElement | undefined = $state();
    let typingUsers = $state<string[]>([]);
    let typingStopTimer: ReturnType<typeof setTimeout> | null = null;
    let lastTypingSentAt = 0;

    // Mention autocomplete
    let mentionQuery = $state<string | null>(null); // null = picker closed
    let mentionStart = $state(0); // index of the @ in `text`
    let mentionSelectedIdx = $state(0);
    // "@" picks people, "#" picks rooms; both share the query/selection state.
    let mentionSigil = $state<"@" | "#">("@");
    // Map of displayName → userId for mentions inserted in the current message
    let pendingMentions = $state(new Map<string, string>());
    // Bumped once the room's full member list is loaded so the autocomplete can
    // re-derive with it. With lazy-loaded members, getRoomMembers only returns
    // members already seen in sync (e.g. anyone who has spoken) — so a bridge
    // ghost or quiet member is missing from @-autocomplete until we ask the SDK
    // to load the rest. Idempotent: loadMembersIfNeeded no-ops once loaded.
    let memberTick = $state(0);
    // The room's members, prepared for the lookups that run on every key. Built
    // on first use; membersChanged() drops it.
    type JoinedMember = ReturnType<typeof getRoomMembers>[number];
    let builtMembers: { room: Room; index: MemberIndex<JoinedMember> } | null =
        null;
    function memberIndex(r: Room): MemberIndex<JoinedMember> {
        if (builtMembers?.room !== r)
            builtMembers = {
                room: r,
                index: createMemberIndex(getRoomMembers(r)),
            };
        return builtMembers.index;
    }
    function membersChanged(): void {
        builtMembers = null;
        memberTick++;
    }
    $effect(() => {
        if (!room) return;
        const off = onRoomMembersChanged(room, membersChanged);
        return () => {
            off();
            // Nothing reports changes from here on.
            builtMembers = null;
        };
    });
    // The room whose full list has arrived. Later changes to it come through
    // onRoomMembersChanged, so each further key of a name keeps the index.
    let membersLoadedIn: Room | null = null;
    $effect(() => {
        if (mentionQuery === null || mentionSigil !== "@" || !room) return;
        const r = room;
        if (membersLoadedIn === r) return;
        // Large rooms never load the full roster; the directory search below
        // fetches just the matches instead.
        if (isLargeRoom(r)) return;
        loadRoomMembersIfNeeded(r)
            .then(() => {
                if (membersLoadedIn === r) return;
                membersLoadedIn = r;
                membersChanged();
            })
            .catch(() => {});
    });

    // Large rooms: after a short pause, search the user directory for the
    // typed text and load any hits as members. Hits that are not in the room
    // are filtered out by mentionCandidates, so only real members show.
    let mentionSearchTimer: ReturnType<typeof setTimeout> | null = null;
    $effect(() => {
        const q = mentionQuery;
        const r = room;
        if (mentionSearchTimer !== null) {
            clearTimeout(mentionSearchTimer);
            mentionSearchTimer = null;
        }
        if (
            q === null ||
            mentionSigil !== "@" ||
            !r ||
            q.length < 2 ||
            !isLargeRoom(r)
        )
            return;
        const timer = setTimeout(() => {
            if (mentionSearchTimer === timer) mentionSearchTimer = null;
            untrack(() => {
                if (mentionQuery !== q || room !== r) return;
                if (mentionCandidates.length >= 8) return;
                searchUserDirectory(q, 10)
                    .then(({ users }) =>
                        ensureRoomMembers(
                            r,
                            users.map((u) => u.userId),
                        ),
                    )
                    .then(() => {
                        if (mentionQuery !== q || room !== r) return;
                        membersChanged();
                    })
                    .catch(() => {});
            });
        }, 300);
        mentionSearchTimer = timer;
        return () => {
            clearTimeout(timer);
            if (mentionSearchTimer === timer) mentionSearchTimer = null;
        };
    });

    // A row in the @ picker: a room member, or a mention group (role ping).
    // Groups come first, at most MENTION_GROUP_LIMIT of them; the whole list
    // stays capped at MENTION_LIST_LIMIT.
    type MentionCandidate =
        | { kind: "user"; member: JoinedMember }
        | { kind: "group"; group: MentionGroup }
        | { kind: "room"; room: RoomSuggestion };
    const MENTION_LIST_LIMIT = 8;
    const MENTION_GROUP_LIMIT = 3;

    // Joined rooms (not spaces, not DMs) the "#" picker offers, each with the
    // names of the joined spaces above it. Built only while "#" is open.
    const roomSuggestionSource = $derived.by((): RoomSuggestion[] => {
        if (mentionQuery === null || mentionSigil !== "#") return [];
        void roomsState.roomsTick;
        const spaces = getSpaces().filter(
            (s) => s.getMyMembership() === "join",
        );
        const spaceNames = new Map(spaces.map((s) => [s.roomId, s.name]));
        const parents = parentSpaceMap(
            spaces.map((s) => s.roomId),
            getSpaceRoomIds,
        );
        const direct = getDirectRoomIds();
        const active = roomsState.activeSpaceId;
        return getRooms()
            .filter(
                (r) =>
                    r.getMyMembership() === "join" &&
                    !r.isSpaceRoom() &&
                    !direct.has(r.roomId),
            )
            .map((r) => {
                const pathIds = spacePathIds(r.roomId, (id) => parents.get(id));
                return {
                    roomId: r.roomId,
                    name: r.name,
                    alias: r.getCanonicalAlias(),
                    path: pathIds.map((id) => spaceNames.get(id) ?? id),
                    inActiveSpace: !!active && pathIds.includes(active),
                };
            });
    });

    const mentionCandidates = $derived.by((): MentionCandidate[] => {
        void memberTick;
        // Group state is room/space state: re-derive when it changes.
        void roomsState.roomsTick;
        if (mentionQuery === null) return [];
        if (mentionSigil === "#")
            return rankRoomSuggestions(mentionQuery, roomSuggestionSource).map(
                (r) => ({ kind: "room", room: r }),
            );
        if (!room) return [];
        const q = mentionQuery.toLowerCase();
        const groups: MentionCandidate[] = (
            roomId ? mentionGroupsFor(roomId) : []
        )
            .filter(
                (g) =>
                    g.handle.toLowerCase().includes(q) ||
                    g.name.toLowerCase().includes(q),
            )
            .slice(0, MENTION_GROUP_LIMIT)
            .map((group) => ({ kind: "group", group }));
        const users: MentionCandidate[] = memberIndex(room)
            .search(q, MENTION_LIST_LIMIT - groups.length, getOwnUserId())
            .map((member) => ({ kind: "user", member }));
        return [...groups, ...users];
    });

    $effect(() => {
        // Clamp selection when candidate list changes
        if (mentionSelectedIdx >= mentionCandidates.length)
            mentionSelectedIdx = 0;
    });

    function getComposerText(): string {
        return textareaEl ? editorText(textareaEl) : "";
    }

    function getCaretOffset(): number {
        return textareaEl ? caretOffset(textareaEl, text.length) : text.length;
    }

    // The composer's last selection while it had focus. Opening a picker moves
    // focus (and the selection) away, so picker inserts land here instead of
    // the end. Tagged with the text it was taken on; any later change to the
    // text (draft load, send) makes it stale and inserts fall back to appending.
    let savedSelection: (ComposerSelection & { text: string }) | null = null;

    // Recorded on selectionchange, keyup, pointerup and blur: selectionchange
    // alone was seen to miss caret moves. During blur activeElement has
    // already left the composer, so blur skips the focus check.
    function rememberSelection(requireFocus = true): void {
        if (!textareaEl) return;
        if (requireFocus && document.activeElement !== textareaEl) return;
        const sel = selectionOffsets(textareaEl);
        if (sel) savedSelection = { ...sel, text };
    }

    onMount(() => {
        const onChange = () => rememberSelection();
        document.addEventListener("selectionchange", onChange);
        return () => document.removeEventListener("selectionchange", onChange);
    });

    function insertionSelection(): ComposerSelection | null {
        if (textareaEl && document.activeElement === textareaEl) {
            const live = selectionOffsets(textareaEl);
            if (live) return live;
        }
        return savedSelection?.text === text ? savedSelection : null;
    }

    // Insert at the caret (or over the selection) the composer last had.
    // Returns the caret offset just after the insert.
    function insertIntoComposer(insert: string, pad = false): number {
        const next = insertAtSelection(text, insert, insertionSelection(), pad);
        savedSelection = null;
        setComposerText(next.text, next.caret);
        return next.caret;
    }

    function setCaretOffset(offset: number): void {
        if (!textareaEl) return;
        // Creating a selection inside an unfocused contenteditable can make
        // mobile browsers focus it and reopen the soft keyboard. An unfocused
        // mobile composer does not need a programmatic caret; the user's next
        // tap will place it naturally.
        if (interfaceState.isMobile && document.activeElement !== textareaEl)
            return;
        setCaretOffsetIn(textareaEl, offset);
    }

    function detectMentionQuery() {
        const pos = getCaretOffset();
        const before = text.slice(0, pos);
        const match = before.match(/@(\S*)$/);
        // "#" only at a word start, so "C#" or a URL fragment stays quiet;
        // "##" (a heading) never opens it.
        const hash = before.match(/(?:^|\s)#([^\s#]*)$/);
        if (match) {
            mentionSigil = "@";
            mentionQuery = match[1];
            mentionStart = pos - match[0].length;
        } else if (hash) {
            mentionSigil = "#";
            mentionQuery = hash[1];
            mentionStart = pos - hash[1].length - 1;
        } else {
            mentionQuery = null;
        }
    }

    // The text shown after "@" for a mention. Normally the display name, but if
    // another member in the room shares that display name (e.g. same username on
    // a different homeserver) it's ambiguous, so fall back to the full Matrix ID
    // — that way the inserted "@<token>" uniquely identifies the right person.
    function mentionLabelFor(member: {
        userId: string;
        rawDisplayName?: string;
    }): string {
        const name = member.rawDisplayName?.trim();
        if (name && room) {
            const sharing = getRoomMembers(room).filter(
                (m) =>
                    (m.rawDisplayName ?? "").trim().toLowerCase() ===
                    name.toLowerCase(),
            );
            if (sharing.length <= 1) return name;
        } else if (name) {
            return name;
        }
        // Ambiguous (or no display name): use the MXID without its leading "@",
        // since the caller prepends one.
        return member.userId.replace(/^@/, "");
    }

    function commitCandidate(candidate: MentionCandidate) {
        if (candidate.kind === "group") commitGroupMention(candidate.group);
        else if (candidate.kind === "room") commitRoomLink(candidate.room);
        else commitMention(candidate.member);
    }

    // A picked room becomes "#Name" text, recorded like a mention pill but
    // mapped to the room's link (matrix.to, or matrix: with the debug toggle);
    // buildFormattedBody turns it into an anchor, never a ping.
    function commitRoomLink(target: RoomSuggestion) {
        const label = roomTokenLabel(target, roomSuggestionSource);
        const inserted = insertMention({
            text,
            mentionStart,
            queryLength: mentionQuery?.length ?? 0,
            label,
            sigil: "#",
        });
        text = inserted.text;
        pendingMentions = new Map([
            ...pendingMentions,
            [
                "#" + label,
                getRoomMentionLink(
                    target.roomId,
                    settingsState.matrixUriRoomLinks,
                ),
            ],
        ]);
        mentionQuery = null;
        tick().then(() => {
            renderComposer(inserted.caret);
            textareaEl?.focus();
        });
    }

    // A group ping is plain "@handle" text: no pill, no pendingMentions entry.
    // The user IDs are expanded from the text at send time (see buildFormattedBody).
    function commitGroupMention(group: MentionGroup) {
        const inserted = insertMention({
            text,
            mentionStart,
            queryLength: mentionQuery?.length ?? 0,
            label: group.handle,
        });
        text = inserted.text;
        mentionQuery = null;
        tick().then(() => {
            renderComposer(inserted.caret);
            textareaEl?.focus();
        });
    }

    function commitMention(member: {
        userId: string;
        rawDisplayName?: string;
    }) {
        const label = mentionLabelFor(member);
        // Splice the pill in, consuming the partly-typed name and keeping exactly
        // one space before any following text (no double space mid-sentence).
        const inserted = insertMention({
            text,
            mentionStart,
            queryLength: mentionQuery?.length ?? 0,
            label,
        });
        text = inserted.text;
        // Record keyed by the full inserted token (incl. "@") so distinct users
        // who happen to share a display name map to distinct, unambiguous keys.
        pendingMentions = new Map([
            ...pendingMentions,
            ["@" + label, member.userId],
        ]);
        mentionQuery = null;
        tick().then(() => {
            renderComposer(inserted.caret);
            textareaEl?.focus();
        });
    }

    // Emoji autocomplete
    let emojiQuery = $state<string | null>(null);
    let emojiStart = $state(0);
    let emojiSelectedIdx = $state(0);

    // The standard emoji set loads once a :query opens (emojis.ts). Custom
    // emotes match at once; unicode candidates appear when the set resolves.
    let emojiAll = $state.raw<readonly EmojiEntry[]>(
        loadedEmojiData()?.all ?? [],
    );
    $effect(() => {
        if (emojiQuery === null || emojiAll.length > 0) return;
        let alive = true;
        void loadEmojiData().then((d) => {
            if (alive) emojiAll = d.all;
        });
        return () => {
            alive = false;
        };
    });

    // The custom emoji a typed `:name:` can mean here. The tick is read
    // untracked: what is drawn from this must not redraw on every sync.
    function emojiIndex() {
        return getCustomEmojiIndex(
            room,
            roomsState.activeSpaceId,
            untrack(() => roomsState.roomsTick),
        );
    }

    const emojiCandidates = $derived.by((): EmojiCandidate[] =>
        emojiQuery === null
            ? []
            : rankEmojiCandidates(emojiQuery, emojiIndex().list, emojiAll),
    );

    $effect(() => {
        if (emojiSelectedIdx >= emojiCandidates.length) emojiSelectedIdx = 0;
    });

    // Slash-command autocomplete
    let slashQuery = $state<string | null>(null); // null = popup closed
    let slashSelectedIdx = $state(0);

    // Plugin-contributed slash commands, adapted to SlashCommand and re-derived
    // whenever the registry mutates (enable/disable). void the tick so the
    // $derived tracks registry changes (see plugins.svelte.ts reactivity note).
    const pluginSlashCommands = $derived.by((): SlashCommand[] => {
        void pluginRegistry.tick;
        return pluginRegistry.commands.map((e) =>
            pluginCommandToSlash(e.value, e.pluginId),
        );
    });

    const pluginComposerButtonViews = $derived.by(() => {
        void pluginRegistry.tick;
        if (!roomId) return [];
        return pluginComposerButtons(
            pluginRegistry.composerButtons,
            roomId,
            isThread ? (threadRootId ?? null) : null,
        );
    });

    const slashCandidates = $derived.by((): SlashCommand[] =>
        slashQuery === null
            ? []
            : matchSlashCommands(slashQuery, pluginSlashCommands),
    );

    $effect(() => {
        if (slashSelectedIdx >= slashCandidates.length) slashSelectedIdx = 0;
    });

    // True while any suggestion list (mention/emoji/slash) is actually showing.
    // Bound out so the parent hides the "jump to present" pill under it.
    const anyAutocompleteOpen = $derived(
        (mentionQuery !== null && mentionCandidates.length > 0) ||
            (emojiQuery !== null && emojiCandidates.length > 0) ||
            (slashQuery !== null && slashCandidates.length > 0),
    );
    $effect(() => {
        autocompleteOpen = anyAutocompleteOpen;
    });

    function detectSlashQuery() {
        // The popup shows only while the whole composer is one "/word" token (the
        // command name, no space yet) and nothing is queued — never for a
        // mid-message slash or a pending caption.
        if (fileQueue.length > 0) {
            slashQuery = null;
            return;
        }
        const match = text.match(/^\/(\w*)$/);
        slashQuery = match ? match[1] : null;
    }

    function commitSlashCommand(command: SlashCommand) {
        setComposerText(`/${command.name} `);
        slashQuery = null;
        textareaEl?.focus();
    }

    function detectEmojiQuery() {
        const q = findEmojiQuery(text, getCaretOffset());
        emojiQuery = q?.query ?? null;
        emojiStart = q?.start ?? 0;
    }

    function commitEmoji(candidate: EmojiCandidate) {
        if (emojiQuery === null) return;
        // Record the use for "Recently Used". A custom candidate carries only
        // the http url, so find its live copy for the mxc url the list keys on.
        if (candidate.kind === "unicode") {
            recordRecentEmoji({ kind: "unicode", emoji: candidate.emoji });
        } else {
            const live = getCustomEmojis(room, roomsState.activeSpaceId).find(
                (e) =>
                    e.shortcode === candidate.shortcode &&
                    e.url === candidate.url,
            );
            if (live)
                recordRecentEmoji({
                    kind: "custom",
                    shortcode: live.shortcode,
                    url: live.mxcUrl,
                });
        }
        const next = applyEmojiCandidate(
            text,
            { query: emojiQuery, start: emojiStart },
            candidate,
        );
        text = next.text;
        tick().then(() => {
            renderComposer(next.caret);
            textareaEl?.focus();
        });
        emojiQuery = null;
    }

    // Subscribe to typing events for the current room
    $effect(() => {
        if (!room) return;
        const currentRoom = room;
        typingUsers = [];
        return onTypingEvent(currentRoom, (userIds) => {
            typingUsers = userIds.filter((id) => !hiddenSender(id));
        });
    });

    // Stop broadcasting our own typing when the composer unmounts or the room
    // switches. With the 25s server timeout a missed stop leaves a stale "…is
    // typing" indicator lingering for other users, so this is required. The
    // stop is sent from the effect teardown (untracked context), so it can't
    // form a reactive loop.
    $effect(() => {
        const currentRoom = room;
        if (!currentRoom) return;
        return () => {
            if (typingStopTimer) {
                clearTimeout(typingStopTimer);
                typingStopTimer = null;
            }
            lastTypingSentAt = 0;
            sendTyping(currentRoom.roomId, false);
        };
    });

    function typingText(): string {
        if (!room || typingUsers.length === 0) return "";
        const names = typingUsers
            .slice(0, 3)
            .map((id) => getMemberName(room!, id));
        if (typingUsers.length === 1)
            return t("messageInput.isTyping", { value: names[0] });
        if (typingUsers.length === 2)
            return t("messageInput.andAreTyping", {
                value: names[0],
                value2: names[1],
            });
        if (typingUsers.length === 3)
            return t("messageInput.andAreTyping2", {
                value: names[0],
                value2: names[1],
                value3: names[2],
            });
        return t("messageInput.severalPeopleAreTyping");
    }

    export function focus() {
        textareaEl?.focus();
    }

    export function addFiles(files: File[]) {
        if (disabled) return;
        for (const file of files) enqueueFile(file);
    }
    // Composer pickers share the single interfaceState.modal "composer-picker"
    // slot; pickerKind says which one is shown.
    const composerPickerOpen = $derived(
        interfaceState.modal === "composer-picker",
    );
    const showActionsMenu = $derived(
        interfaceState.modal === "composer-actions" &&
            interfaceState.composerActionsOwner === effComposerKey,
    );
    // The "+" menu's Add widget item. Re-derives when power levels change.
    const canAddWidget = $derived.by(() => {
        void roomsState.roomsTick;
        return roomId ? canManageWidgets(roomId) : false;
    });
    // Release our "+" menu when this composer unmounts (thread panel closed)
    // or its key changes (room switch). The teardown is untracked, so the
    // effect depends only on effComposerKey.
    $effect(() => {
        const key = effComposerKey;
        return () => untrack(() => releaseComposerActions(key));
    });
    const showEmojiPicker = $derived(
        composerPickerOpen &&
            interfaceState.composerPicker === "emoji" &&
            interfaceState.composerPickerOwner === effComposerKey,
    );
    const showStickerPicker = $derived(
        composerPickerOpen &&
            interfaceState.composerPicker === "sticker" &&
            interfaceState.composerPickerOwner === effComposerKey,
    );
    const showSoundPicker = $derived(
        composerPickerOpen &&
            interfaceState.composerPicker === "sound" &&
            interfaceState.composerPickerOwner === effComposerKey,
    );
    // Sound packs this room offers; the sound button is hidden when there are none.
    const soundPackCount = $derived.by(() => {
        void roomsState.roomsTick;
        return getAvailableSoundPacks(roomId ? getRoom(roomId) : null).length;
    });
    const showGifPicker = $derived(
        composerPickerOpen &&
            interfaceState.composerPicker === "gif" &&
            interfaceState.composerPickerOwner === effComposerKey,
    );
    // The tab of the touch panel, which holds all three.
    const panelTab = $derived(
        showEmojiPicker
            ? "emoji"
            : showStickerPicker
              ? "sticker"
              : showGifPicker
                ? "gif"
                : null,
    );
    const showTimestampPicker = $derived(
        composerPickerOpen &&
            interfaceState.composerPicker === "timestamp" &&
            interfaceState.composerPickerOwner === effComposerKey,
    );
    // Scheduled send: the schedule picker shares the composer picker slot.
    const showSchedulePicker = $derived(
        composerPickerOpen &&
            interfaceState.composerPicker === "schedule" &&
            interfaceState.composerPickerOwner === effComposerKey,
    );
    // Scheduling needs server support and a plain composer (not a thread or edit).
    const scheduleAvailable = $derived(
        scheduledState.supported === true && !isThread && !activeEdit,
    );
    const scheduledCount = $derived(
        isThread || !roomId ? 0 : scheduledForRoom(roomId).length,
    );
    function openSchedulePicker() {
        openComposerPicker("schedule", effComposerKey);
    }
    function pickSchedule(at: number) {
        scheduleAt = at;
        closeModal();
        textareaEl?.focus();
    }

    // Read-only room: the user's power level is below what posting needs
    // (announcement channels). Locks the composer like `disabled` does.
    const noSendPermission = $derived(
        !!room && (void roomsState.roomsTick, !canSendMessages(room)),
    );
    const disabled = $derived(disabledProp || noSendPermission);

    // Mirrors the send button's own disabled condition so the button can go
    // accent-coloured the moment the message becomes sendable.
    // An edit can be saved once it has text (or a caption, for media) and no
    // save is already in flight.
    const editSaveBlocked = $derived(
        !!activeEdit && (isSavingEdit || isEmptyEdit(activeEdit, text)),
    );
    const canSend = $derived(
        activeEdit
            ? !editSaveBlocked && !disabled
            : (text.trim().length > 0 || fileQueue.length > 0) &&
                  !isSending &&
                  !disabled,
    );
    // 44px touch areas on phones; the box keeps its height.
    const composerButton = $derived(
        interfaceState.isMobile
            ? "w-11 h-11 grid place-items-center rounded"
            : "p-1.5 rounded",
    );
    let textareaFocusedBeforePicker = false;

    // Load the pickers once the room has settled, so that the first tap on the
    // emoji button does not wait for them.
    $effect(() => {
        if (!interfaceState.isTouchscreen) return;
        const timer = setTimeout(preloadPickers, 3000);
        return () => clearTimeout(timer);
    });

    // Track keyboard height on mobile so pickers stay above it
    let keyboardOffset = $state(0);
    $effect(() => {
        if (!interfaceState.isTouchscreen) {
            keyboardOffset = 0;
            return;
        }
        return watchKeyboardInset((inset) => (keyboardOffset = inset));
    });

    function anyPickerOpen() {
        return composerPickerOpen;
    }

    function openPicker(which: "emoji" | "sticker" | "sound" | "gif") {
        if (!anyPickerOpen()) {
            textareaFocusedBeforePicker = document.activeElement === textareaEl;
        } else {
            markPickerSwitch();
        }
        openComposerPicker(which, effComposerKey);
    }

    function closePicker(
        _which: "emoji" | "sticker" | "sound" | "gif",
        refocus: boolean,
    ) {
        closeModal();
        if (refocus && textareaFocusedBeforePicker) textareaEl?.focus();
    }

    function openTimestampPicker() {
        openComposerPicker("timestamp", effComposerKey);
    }

    function insertTimestamp(token: string) {
        insertIntoComposer(token, true);
        closeModal();
        textareaEl?.focus();
    }

    const replyTargetName = $derived.by(() => {
        // roomsTick so a late member load / display-name change re-resolves the
        // name — a live Room mutation in place won't otherwise re-run this and
        // the preview would be stuck on the raw @mxid.
        void roomsState.roomsTick;
        if (!replyToEvent) return null;
        const sender = replyToEvent.getSender() ?? "";
        return room ? getMemberName(room, sender) : sender;
    });
    const composerPlaceholder = $derived(
        noSendPermission
            ? t("messageInput.noPermissionToSend")
            : disabled
              ? t("messageInput.selectARoomToStartChatting")
              : isThread
                ? t("messageInput.replyInThread")
                : replyToEvent && !activeEdit
                  ? t("messageInput.replyTo", { replyTargetName })
                  : t("messageInput.message", { roomName }),
    );

    // Whether this reply pings the author. Starts from the setting each time a
    // different message is picked to reply to; the reply bar toggles it.
    let replyPing = $state(true);
    $effect(() => {
        void replyToEvent?.getId();
        replyPing = untrack(() => settingsState.replyPingDefault);
    });

    // Focus textarea when reply is set
    $effect(() => {
        if (replyToEvent) {
            textareaEl?.focus();
        }
    });

    // The one helper every outgoing send path uses: the rich body plus the
    // mention set. Members of any "@handle" group in the text are unioned into
    // mentionedUserIds, so mentionsFromFormatted() carries them as m.mentions.
    function buildFormattedBody(plain: string): {
        html: string | null;
        mentionedUserIds: string[];
        mentionsRoom: boolean;
    } {
        const built = buildBody(plain, {
            mentions: pendingMentions,
            customEmojis: getCustomEmojis(room, roomsState.activeSpaceId),
            memberIds: room
                ? new Set(getRoomMembers(room).map((m) => m.userId))
                : draftPeerUserId
                  ? new Set([draftPeerUserId])
                  : undefined,
        });
        enablePacksUsed(built.html, room);
        const groupIds = roomId
            ? expandGroupMentions(plain, mentionGroupsFor(roomId))
            : [];
        if (!groupIds.length) return built;
        return {
            ...built,
            mentionedUserIds: [
                ...new Set([...built.mentionedUserIds, ...groupIds]),
            ],
        };
    }

    function isMentionToken(token: string): boolean {
        if (token.startsWith("#")) return pendingMentions.has(token);
        if (!token.startsWith("@") || token.length < 2) return false;
        // Keys include the leading "@" (e.g. "@alice" or "@alice:hs").
        if (pendingMentions.has(token)) return true;
        const name = token.slice(1).replace(/[.,!?;:]$/, "");
        if (!room) return false;
        const handle = name.toLowerCase();
        if (
            roomId &&
            mentionGroupsFor(roomId).some(
                (g) => g.handle.toLowerCase() === handle,
            )
        )
            return true;
        return memberIndex(room).names(name);
    }

    function decorateInline(plain: string): string {
        const emojis = plain.includes(":") ? emojiIndex().byToken : null;
        return decorateComposerText(plain, {
            emojiSrc: (shortcode) => {
                const emoji = emojis?.get(shortcode);
                return emoji ? mxcToHttp(emoji.mxcUrl) : null;
            },
            isMention: isMentionToken,
            mentionTokens: pendingMentions.keys(),
            hideEmojiCodes: settingsState.hideEmojiCodes,
        });
    }

    function drawComposer(): void {
        if (!textareaEl) return;
        renderingComposer = true;
        replaceKeepingImages(
            textareaEl,
            decorateInline(text),
            guardInertImages,
        );
        renderingComposer = false;
    }

    function renderComposer(caretOffset = getCaretOffset()): void {
        if (!textareaEl) return;
        drawComposer();
        setCaretOffset(caretOffset);
    }

    // Redraw a draft when "Hide emoji codes" changes. The caret is left alone:
    // focus is in the settings then.
    $effect(() => {
        void settingsState.hideEmojiCodes;
        untrack(() => {
            if (text.includes(":")) drawComposer();
        });
    });

    function setComposerText(next: string, caretOffset = next.length): void {
        text = next;
        tick().then(() => renderComposer(caretOffset));
    }

    // Undo/redo history, driven from the model (see textUndo.ts). A watcher
    // records every change however it happened (typing, paste, picker
    // inserts, mention commits).
    const undo = new TextUndoHistory();
    // inputType of the in-flight native edit (set in onBeforeInput, consumed
    // by the watcher). null → a programmatic change.
    let pendingInputKind: string | null = null;

    function resetUndoHistory(current: string): void {
        undo.reset(current);
    }

    $effect(() => {
        const t = text;
        untrack(() => {
            const kind = pendingInputKind;
            pendingInputKind = null;
            undo.record(t, kind);
        });
    });

    function stepUndo(delta: -1 | 1): void {
        const to = undo.step(delta);
        if (to === null) return;
        const from = text;
        text = to;
        renderComposer(diffCaret(from, to));
        detectMentionQuery();
        detectEmojiQuery();
        detectSlashQuery();
    }

    // Per-room draft. Keyed on effComposerKey so it re-runs both when the room switches
    // (this component stays mounted) and when it unmounts/remounts (flipping to
    // the call view unmounts MessageArea), AND when switching between main/thread.
    // The body loads the incoming composer instance's draft; the cleanup saves the
    // outgoing instance's draft (Svelte runs cleanup before the re-run, so leaving
    // A saves A before B loads, and destroy saves the current instance).
    // untrack() keeps the effect tracking only effComposerKey — never `text` or
    // the drafts store — so it never reloads what the user is typing.
    $effect(() => {
        const key = effComposerKey;
        // A channel switch should close the mobile keyboard. The same
        // contenteditable stays mounted across rooms, so otherwise it can
        // retain focus while the incoming room's draft is restored.
        // Untracked as a whole: reading textareaEl here made this effect
        // re-run when the recorder replaced the composer (textareaEl goes
        // null), which closed the recorder the moment it opened on mobile.
        untrack(() => {
            if (interfaceState.isMobile) textareaEl?.blur();
        });
        // Close any open voice recorder when the room changes — this component
        // stays mounted across room switches, so an open recorder would otherwise
        // persist and send its audio to the newly-selected room.
        voiceRecorderOpen = false;
        // An armed "create thread" must not carry over to another room either.
        createThreadArmed = false;
        // Nor a scheduled send: it was picked for the room being left.
        scheduleAt = null;
        untrack(() => {
            const draft = getDraft(key);
            text = draft?.text ?? "";
            resetUndoHistory(text);
            pendingMentions = new Map(draft?.mentions ?? []);
            tick().then(() => renderComposer(text.length));
        });
        return () => {
            setDraft(key, draftTextNow(), draftMentionsNow());
            // The stash was saved as this room's draft just above. The next
            // body run loads the incoming draft, so the edit session ends here.
            editStash = null;
        };
    });

    // Edit mode: entering an edit swaps the composer to that message's text
    // (stashing the draft), and leaving it restores the draft. Tracks only the
    // target id, so re-rendering the same target never resets the text.
    $effect(() => {
        const id = activeEdit?.getId() ?? null;
        void id;
        untrack(() => {
            const ev = activeEdit;
            if (ev) {
                // Switching from one edit to another keeps the original draft.
                if (!editStash)
                    editStash = {
                        key: effComposerKey,
                        text,
                        mentions: new Map(pendingMentions),
                    };
                text = editableBody(ev);
                pendingMentions = mentionsFromHtml(
                    ev.getContent().formatted_body as string | undefined,
                );
                mentionQuery = null;
                emojiQuery = null;
                slashQuery = null;
                resetUndoHistory(text);
                if (
                    showActionsMenu ||
                    showEmojiPicker ||
                    showGifPicker ||
                    showStickerPicker ||
                    showTimestampPicker
                )
                    closeModal();
                tick().then(() => {
                    textareaEl?.focus();
                    renderComposer(text.length);
                });
                return;
            }
            // Edit ended: saved, cancelled, or its room was left. A stash from
            // another room is left for the draft effect to save.
            const stash = editStash;
            if (!stash || stash.key !== effComposerKey) return;
            editStash = null;
            text = stash.text;
            pendingMentions = new Map(stash.mentions);
            resetUndoHistory(text);
            tick().then(() => {
                renderComposer(text.length);
                // Back to typing after a save or cancel. Not on touch, where
                // focusing would open the keyboard unasked.
                if (!interfaceState.isMobile) textareaEl?.focus();
            });
        });
    });

    function splitUserAndReason(arg: string): {
        user: string;
        reason?: string;
    } {
        const trimmed = arg.trim();
        const idx = trimmed.search(/\s/);
        if (idx === -1) return { user: trimmed };
        return {
            user: trimmed.slice(0, idx),
            reason: trimmed.slice(idx + 1).trim() || undefined,
        };
    }

    // A user token from a slash command: a full mxid, a mention pill's
    // display name (unique members only), or a localpart for our homeserver.
    function resolveUserOrThrow(token: string): string {
        const userId = resolveUserArg(
            token,
            getOwnServerName(),
            room ? getRoomMembers(room) : [],
        );
        if (!userId)
            throw new Error(t("messageInput.isNotAValidUser", { token }));
        return userId;
    }

    async function applyPowerLevel(token: string, level: number) {
        if (!room) throw new Error(t("messageInput.noRoomSelected"));
        const userId = resolveUserOrThrow(token);
        if (!room.getMember(userId))
            throw new Error(t("messageInput.isNotInThisRoom", { userId }));
        const pl = getRoomPowerLevels(room);
        const required = pl.events["m.room.power_levels"] ?? pl.state_default;
        if (getMyPowerLevel(room) < required)
            throw new Error(t("messageInput.youDonTHavePermissionTo"));
        await setUserPowerLevel(room, userId, level);
    }

    async function runSlashAction(command: SlashCommand, arg: string) {
        switch (command.name) {
            case "join": {
                const target = parseJoinAddress(arg);
                if (!target)
                    throw new Error(
                        t("quickActions.enterARoomAddressRoomServer"),
                    );
                // Not awaited: the join runs on in the room list, and a
                // toast offers to open the room once it is in.
                void startJoin({
                    address: target.address,
                    via: target.via,
                    attached: false,
                });
                break;
            }
            case "part":
                await leaveRoom(roomId);
                break;
            case "invite": {
                const invitee = resolveUserOrThrow(arg.trim());
                try {
                    await inviteUser(roomId, invitee);
                } catch (err) {
                    // The caller shows an Error's message as is.
                    if (isInviteBlockedError(err))
                        throw new Error(
                            t("inviteBlocking.userNotAccepting", {
                                user: invitee,
                            }),
                        );
                    throw err;
                }
                break;
            }
            case "topic":
                await setRoomTopic(roomId, arg);
                break;
            case "kick": {
                const { user, reason } = splitUserAndReason(arg);
                await kickUser(roomId, resolveUserOrThrow(user), reason);
                break;
            }
            case "ban": {
                const { user, reason } = splitUserAndReason(arg);
                await banUser(roomId, resolveUserOrThrow(user), reason);
                break;
            }
            case "nick": {
                const r = parseNickArg(arg);
                if ("error" in r) throw new Error(r.error);
                await setOwnDisplayName(r.name);
                break;
            }
            case "op": {
                const r = parseOpArg(arg);
                if ("error" in r) throw new Error(r.error);
                await applyPowerLevel(r.user, r.level);
                break;
            }
            case "deop": {
                const r = parseDeopArg(arg);
                if ("error" in r) throw new Error(r.error);
                await applyPowerLevel(r.user, 0);
                break;
            }
            case "discardsession":
                await discardRoomSession(roomId);
                showToast(t("crypto.roomKeyDiscarded"), { tone: "accent" });
                break;
            case "addwidget": {
                // A failed command throws, and dispatch shows the message.
                if (!canManageWidgets(roomId))
                    throw new Error(t("widgets.slash.noPermission"));
                const parsed = parseAddWidgetArg(arg);
                if (!parsed) throw new Error(t("widgets.slash.invalidUrl"));
                await addRoomWidget(roomId, {
                    url: parsed.url,
                    name: parsed.name || new URL(parsed.url).host,
                });
                showToast(t("widgets.addDialog.added"), { tone: "accent" });
                break;
            }
            default:
                throw new Error(
                    t("messageInput.unhandledCommand", { name: command.name }),
                );
        }
    }

    async function dispatchSlashCommand(command: SlashCommand, arg: string) {
        if (command.requiresArg && !arg) {
            showErrorToast(usageFor(command));
            return;
        }

        // Mention pills put display names in the text ("@Ann"), not mxids —
        // swap them back before a user-arg command parses its argument.
        if (command.argKind === "user")
            arg = resolveMentionTokens(arg, pendingMentions);

        // Stop our typing indicator — send() does this too, but command dispatch
        // returns before reaching that point.
        if (typingStopTimer) {
            clearTimeout(typingStopTimer);
            typingStopTimer = null;
        }
        if (room) sendTyping(room.roomId, false);
        // Reset the refresh gate so the next keystroke re-broadcasts typing
        // immediately rather than waiting out the 20s window.
        lastTypingSentAt = 0;

        // Plugin-provided command: run its handler instead of the core switch.
        // Mirrors the action branch — no local echo, clear on success only.
        if (command.pluginRun) {
            if (!roomId) {
                showErrorToast(t("messageInput.noRoomSelected"));
                return;
            }
            isSending = true;
            try {
                await command.pluginRun({ roomId, arg });
                text = "";
                slashQuery = null;
                mentionQuery = null;
                pendingMentions = new Map();
                clearDraft(effComposerKey);
                renderComposer(0);
            } catch (err) {
                console.error(`Plugin command /${command.name} failed:`, err);
                showErrorToast(
                    matrixErrorMessage(err, t("messageInput.commandFailed")),
                );
            } finally {
                isSending = false;
                textareaEl?.focus();
            }
            return;
        }

        // Action commands call a client.ts wrapper; they aren't messages, so no
        // local echo. Clear the composer only on success.
        if (command.kind === "action") {
            const globalAction =
                command.name === "join" || command.name === "nick";
            if (!roomId && !globalAction) {
                showErrorToast(t("messageInput.noRoomSelected"));
                return;
            }
            isSending = true;
            try {
                await runSlashAction(command, arg);
                text = "";
                slashQuery = null;
                mentionQuery = null;
                pendingMentions = new Map();
                clearDraft(effComposerKey);
                renderComposer(0);
            } catch (err) {
                showErrorToast(
                    matrixErrorMessage(err, t("messageInput.commandFailed")),
                );
            } finally {
                isSending = false;
                textareaEl?.focus();
            }
            return;
        }

        // Dialog commands open a modal instead of sending anything; clear the
        // "/poll" text out of the composer first.
        if (command.kind === "dialog") {
            if (!roomId) {
                showErrorToast(t("messageInput.noRoomSelected"));
                return;
            }
            text = "";
            slashQuery = null;
            clearDraft(effComposerKey);
            renderComposer(0);
            if (command.name === "poll") openCreatePollDialog(roomId);
            else if (command.name === "location")
                openShareLocationDialog(roomId);
            textareaEl?.focus();
            return;
        }

        // emote + text-transform both produce a message body sent like a normal
        // message (markdown + mentions), except /plain which bypasses markdown.
        // The transform is pure app code for core commands, but the transform
        // command flavor is public (plugins), so guard a throwing transform.
        let body: string;
        try {
            body = command.kind === "emote" ? arg : command.transform!(arg);
        } catch (err) {
            console.error(`Command /${command.name} transform threw:`, err);
            showErrorToast(
                matrixErrorMessage(err, t("messageInput.commandFailed")),
            );
            return;
        }
        const usePlain = command.kind === "text-transform" && !!command.plain;
        // The plain body of a message that also has a formatted body: tokens
        // read as UTC text. /plain stays literal (no formatted body either).
        const plainBody = usePlain ? body : convertInlineTimestampsInBody(body);
        // Resolve formatting before clearing the composer (buildFormattedBody
        // reads pendingMentions, reset below).
        const formatted = usePlain ? null : buildFormattedBody(body);
        const replyTarget = replyToEvent;
        // A text command (/shrug, /tableflip, /plain…) answers the open reply
        // like a normal message would; /me still goes out on its own.
        const replyId =
            command.kind === "emote"
                ? undefined
                : (replyTarget?.getId() ?? undefined);

        isSending = true;
        let targetRoomId: string | null = null;
        try {
            targetRoomId = await resolveTargetRoomId();
            if (!targetRoomId) return;
            text = "";
            mentionQuery = null;
            emojiQuery = null;
            slashQuery = null;
            pendingMentions = new Map();
            clearDraft(effComposerKey);
            renderComposer(0);

            const baseMentions = formatted
                ? mentionsFromFormatted(formatted)
                : undefined;
            const mentions =
                command.kind === "emote"
                    ? baseMentions
                    : withReplyMention(
                          baseMentions,
                          replyTarget?.getSender(),
                          replyPing,
                          auth.userId,
                      );
            let sentId: string | undefined;
            if (command.kind === "emote") {
                sentId = await sendEmote(
                    targetRoomId,
                    plainBody,
                    formatted?.html ?? undefined,
                    mentions,
                    isThread ? { rootEventId: threadRootId! } : undefined,
                );
            } else if (isThread) {
                // In a thread, every message-producing slash command must land
                // in the thread — otherwise /plain, /shrug, /spoiler etc. would
                // silently escape to the main timeline. usePlain bypasses
                // markdown (no formatted body).
                await sendThreadReply(
                    targetRoomId,
                    threadRootId!,
                    plainBody,
                    mentions,
                    usePlain ? undefined : (formatted?.html ?? undefined),
                    undefined,
                    replyId,
                );
            } else if (replyId) {
                const replyContent = buildReplyContent({
                    replyEventId: replyId,
                    text: plainBody,
                    formattedText: usePlain
                        ? undefined
                        : (formatted?.html ?? undefined),
                    mentions,
                }) as unknown as Record<string, unknown>;
                sentId = await sendComposerContent(
                    targetRoomId,
                    usePlain ? replyContent : withUrlPreviewHints(replyContent),
                );
            } else if (usePlain) {
                sentId = await sendTextMessage(targetRoomId, body);
            } else if (formatted?.html) {
                sentId = await sendFormattedMessage(
                    targetRoomId,
                    plainBody,
                    formatted.html,
                    mentions,
                );
            } else {
                sentId = await sendTextMessage(targetRoomId, plainBody);
            }
            // The reply was used (or, for /me, dropped) — clear it so the
            // banner doesn't leak onto the user's next message.
            if (replyTarget) onCancelReply?.();
            if (!roomId)
                onRoomSent?.(targetRoomId, plainBody, Promise.resolve(sentId));
            await tick();
            snapTimelineToBottom();
        } catch (err) {
            console.error("Slash command failed:", err);
            showErrorToast(
                matrixErrorMessage(err, t("messageInput.failedToSend")),
            );
        } finally {
            isSending = false;
            if (!destroyed && textareaEl instanceof HTMLElement)
                textareaEl.focus();
        }
    }

    /** Clear the composer after a send lands. `forRoomId` is the room the send
     *  targeted and `textAtSend` is the text it captured at entry — a caption
     *  resolves when its upload finishes, which can be long after Send with the
     *  composer still editable in the meantime.
     *
     *  Both halves are conditional, for the same reason: neither the stored
     *  draft nor the visible buffer is ours to wipe once the user has moved on
     *  from the text we sent. Only the sent prefix is removed; see
     *  storedDraftAfterSend and composerTextAfterSend. */
    async function sendSedEdit(sed: SedCommand) {
        const forKey = effComposerKey;
        const textAtSend = text;
        isSending = true;
        try {
            const result = await onSedEdit!(sed);
            if (result === "edited") clearComposerAfterSend(forKey, textAtSend);
            else if (result === "no-message")
                showErrorToast(t("messageInput.sedNoMessage"));
            else if (result === "no-match")
                showErrorToast(
                    t("messageInput.sedNoMatch", { pattern: sed.pattern }),
                );
            else showErrorToast(t("messageInput.sedEmpty"));
        } catch (err) {
            console.error("Failed to edit message:", err);
            showErrorToast(policyErrorText(err) ?? t("messageInput.sedFailed"));
        } finally {
            isSending = false;
        }
    }

    function clearComposerAfterSend(forKey: string, textAtSend: string) {
        // `forKey` is the composer INSTANCE key (roomId for the main composer,
        // the thread key for a thread composer): drafts are stored per instance,
        // and the "did the user move on" identity check compares the current
        // instance key against the one the send captured. For the main composer
        // effComposerKey === roomId, so this is identical to keying on roomId.
        //
        // Both halves remove only the sent prefix: text the user typed after the
        // caption survives (see composerTextAfterSend / storedDraftAfterSend).
        const stored = getDraft(forKey);
        const storedNext = storedDraftAfterSend({
            storedText: stored?.text ?? null,
            textAtSend,
        });
        if (storedNext === "") clearDraft(forKey);
        else if (storedNext !== null && stored)
            setDraft(
                forKey,
                storedNext,
                new Map(
                    stored.mentions.filter(([tok]) => storedNext.includes(tok)),
                ),
            );

        const currentText = text;
        const next = composerTextAfterSend({
            currentRoomId: effComposerKey,
            targetRoomId: forKey,
            currentText,
            textAtSend,
        });
        if (next === null) return;
        if (next === "") {
            text = "";
            mentionQuery = null;
            emojiQuery = null;
            pendingMentions = new Map();
            renderComposer(0);
            return;
        }
        // Keep the caret where the user is typing: it moves back by the number
        // of characters removed in front of it (never before the start).
        const removed = currentText.length - next.length;
        const caret = Math.max(0, getCaretOffset() - removed);
        pendingMentions = new Map(
            [...pendingMentions].filter(([tok]) => next.includes(tok)),
        );
        text = next;
        renderComposer(caret);
    }

    // The unknown `/word` the last send refused, while its toast is up: sending
    // the same text again (Enter, or the send button) posts it as a message.
    let heldUnknown: { text: string; key: string; toastId: number } | null =
        null;

    // Sends one queued file as media. A starred GIF re-uses its existing media
    // instead of uploading the bytes again; when the room can't take that media
    // (an encrypted one in a plaintext room) the bytes are uploaded as usual.
    async function sendQueuedMedia(
        item: QueuedFile,
        roomId: string,
        caption: MediaCaption | undefined,
        relation: MediaRelation | undefined,
        transform:
            | ((c: Record<string, unknown>) => Record<string, unknown>)
            | undefined,
        onProgress: ((loaded: number, total: number) => void) | undefined,
        ready: () => Promise<void>,
        pre: PreUploadEntry<PreparedMedia> | undefined,
        signal: AbortSignal,
    ): Promise<string> {
        if (item.reuse) {
            const isVideo =
                item.file.type.startsWith("video/") ||
                (typeof item.reuse.info.mimetype === "string" &&
                    item.reuse.info.mimetype.startsWith("video/"));
            const reusedId = await sendExistingMedia(
                roomId,
                item.reuse,
                item.name,
                caption,
                relation,
                transform,
                ready,
                signal,
                isVideo ? !!item.gif : undefined,
            );
            if (reusedId) return reusedId;
        }
        // A pre-upload that is still the upload Send would make is used as is
        // (its progress still shows); otherwise the file is uploaded now.
        const prepared = await claimPreUpload(
            pre,
            roomId,
            item.file,
            item.name,
            onProgress,
            item.gif,
        );
        return sendFile(
            roomId,
            item.file,
            caption,
            relation,
            transform,
            onProgress,
            ready,
            prepared ?? undefined,
            signal,
            item.gif,
        );
    }

    // Save the edit in progress: the composer's text becomes the message's new
    // content. The caller's onCancelEdit ends edit mode (which restores the
    // draft). On failure the text stays so the user can retry.
    async function submitEdit(ev: MatrixEvent) {
        if (isSavingEdit || !room || isEmptyEdit(ev, text)) return;
        isSavingEdit = true;
        try {
            await sendMessageEdit(room, ev, text, pendingMentions);
            if (editEvent === ev) onCancelEdit?.();
        } catch (err) {
            console.error("Failed to edit message:", err);
            showErrorToast(
                policyErrorText(err) ?? t("messageInput.editFailed"),
            );
        } finally {
            isSavingEdit = false;
        }
    }

    function getEditPreview(): string {
        if (!activeEdit) return "";
        const body = editableBody(activeEdit);
        return body.length > 80 ? body.slice(0, 80) + "…" : body;
    }

    async function resolveTargetRoomId(): Promise<string | null> {
        if (roomId) return roomId;
        return (await ensureRoom?.()) ?? null;
    }

    /** Hold a text message for the server to send at `at` (scheduled send).
     *  The composer keeps its text until the server accepts the schedule, so a
     *  failure loses nothing, and the schedule stays set so the user can retry. */
    async function scheduleText(sourceText: string, plain: string, at: number) {
        const targetComposerKey = effComposerKey;
        const textAtSend = text;
        const formatted = buildFormattedBody(sourceText);
        const { html } = formatted;
        const mentions = withReplyMention(
            mentionsFromFormatted(formatted),
            replyToEvent?.getSender(),
            replyPing,
            auth.userId,
        );
        const replyId = replyToEvent?.getId() ?? undefined;
        const baseContent: Record<string, unknown> = replyId
            ? (buildReplyContent({
                  replyEventId: replyId,
                  text: plain,
                  formattedText: html ?? undefined,
                  mentions,
              }) as unknown as Record<string, unknown>)
            : html
              ? buildFormattedContent(plain, html, mentions)
              : buildTextContent(plain, mentions);
        // Set before resolving/waiting for bundled previews, so a second Enter
        // in the meantime cannot schedule the message twice.
        isSending = true;
        try {
            const targetRoomId = await resolveTargetRoomId();
            if (!targetRoomId) return;
            const content = applyContentTransforms(
                withUrlPreviewHints(
                    baseContent,
                    await collectBundledPreviews(baseContent, targetRoomId),
                ),
                pluginRegistry.outgoingContentTransforms.map((e) => e.value),
                { roomId: targetRoomId },
            );
            await scheduleMessage(targetRoomId, content, at, plain);
            if (scheduleAt === at) scheduleAt = null;
            clearComposerAfterSend(targetComposerKey, textAtSend);
            if (replyId) onCancelReply?.();
            showToast(
                t("messageInput.messageScheduled", {
                    when: compactDateTime(at),
                }),
                { tone: "accent" },
            );
            if (!roomId) onRoomSent?.(targetRoomId);
        } catch (err) {
            console.error("Failed to schedule message:", err);
            showErrorToast(
                err instanceof Error
                    ? err.message
                    : t("messageInput.failedToSchedule"),
            );
        } finally {
            isSending = false;
        }
        textareaEl?.focus();
    }

    // A room that exists only in the saved room list (sync has not delivered
    // it yet) takes plain text only: it is held in the outbox and goes out when
    // the room arrives. Everything else needs the live room.
    const roomLive = $derived(
        !room ||
            (void auth.syncState,
            void roomsState.roomsTick,
            !isRoomCachedOnly(roomId)),
    );

    async function send() {
        if (
            !roomLive &&
            (activeEdit ||
                isThread ||
                fileQueue.length > 0 ||
                scheduleAt !== null ||
                /^\s*(\/(?!\/)|s\/)/.test(text))
        ) {
            showErrorToast(t("messageInput.roomNotLoadedYet"));
            return;
        }
        // Edit mode: Enter and the send button save the edit. Nothing else
        // (commands, sed, attachments, replies, threads) applies to it.
        if (activeEdit) {
            await submitEdit(activeEdit);
            return;
        }
        // `s/old/new/` edits the last message instead of sending one. Not with
        // files queued: then the text is a caption.
        if (!isSending && !disabled && fileQueue.length === 0 && onSedEdit) {
            const sed = parseSedCommand(text);
            if (sed) {
                await sendSedEdit(sed);
                return;
            }
        }

        // Slash-command dispatch — only when no files are queued (with files the
        // text is a caption, not a command).
        if (!isSending && !disabled && fileQueue.length === 0) {
            const parsed = parseSlashCommand(text, pluginSlashCommands);
            // A command this client does not implement may be a typo of one it
            // does, or a bot's own (`/model`, `/new`, ...), which the composer
            // cannot know. The first send only warns, so a typo never posts by
            // accident; sending the same text again posts it. Editing the text
            // or switching room/thread starts over.
            const held = heldUnknown;
            heldUnknown = null;
            if (parsed && "unknown" in parsed) {
                if (
                    held?.text === text &&
                    held.key === effComposerKey &&
                    toastsState.toasts.some(
                        (toast) => toast.id === held.toastId,
                    )
                ) {
                    dismissToast(held.toastId);
                } else {
                    const toastId = showToast(
                        t(
                            interfaceState.isMobile
                                ? "messageInput.unknownCommandTapAgain"
                                : "messageInput.unknownCommandEnterAgain",
                            { unknown: parsed.unknown },
                        ),
                        { tone: "danger" },
                    );
                    heldUnknown = { text, key: effComposerKey, toastId };
                    return;
                }
            }
            if (parsed && "command" in parsed) {
                await dispatchSlashCommand(parsed.command, parsed.arg);
                return;
            }
            // A bare "/" (popup dismissed, no command name typed) is not a
            // message — don't post a literal slash via the send button.
            if (/^\s*\/\s*$/.test(text)) return;
            // "//text" escape → strip one leading slash and send as a literal
            // message that starts with a single slash.
            if (/^\s*\/\//.test(text)) {
                text = text.replace("/", "");
            }
        }

        if ((!text.trim() && fileQueue.length === 0) || isSending || disabled)
            return;

        if (typingStopTimer) {
            clearTimeout(typingStopTimer);
            typingStopTimer = null;
        }
        if (room) sendTyping(room.roomId, false);
        // Reset the refresh gate so the next keystroke re-broadcasts typing
        // immediately rather than waiting out the 20s window.
        lastTypingSentAt = 0;

        // Scheduled send: the server holds the text instead of sending it now.
        // Attachments cannot be scheduled, so they stop here, before the queue
        // or the composer text is touched.
        if (scheduleAt !== null) {
            if (fileQueue.length > 0) {
                showErrorToast(t("messageInput.cannotScheduleAttachments"));
                return;
            }
            const preText = applyTextTransforms(
                replaceEmojiShortcodes(text, isCustomShortcode),
                pluginRegistry.outgoingTextTransforms.map((e) => e.value),
                { roomId },
            ).trim();
            const prePlain = convertInlineTimestampsInBody(preText);
            if (!prePlain) return;
            await scheduleText(preText, prePlain, scheduleAt);
            return;
        }

        isSending = true;
        // Everything below targets the room the user pressed Send in — a room
        // or thread switch mid-upload must not retarget a send, a queue removal,
        // or a draft write.
        const targetRoomId = await resolveTargetRoomId();
        if (!targetRoomId) {
            isSending = false;
            return;
        }
        const targetComposerKey = effComposerKey;

        // Sender-side text transforms (plugins, e.g. the text-replacer). Applied
        // to a LOCAL copy so the composer text and the draft-restore snapshot
        // (textAtSend) stay what the user typed; `trimmed` and the formatted body
        // built below both derive from the transformed text.
        // Unicode `:shortcode:`s that weren't converted while typing (pasted,
        // restored drafts) still go out as emoji.
        const outgoingText = applyTextTransforms(
            replaceEmojiShortcodes(text, isCustomShortcode),
            pluginRegistry.outgoingTextTransforms.map((e) => e.value),
            { roomId: targetRoomId },
        );
        // `sourceText` keeps the typed <t:...> tokens for the formatted body;
        // `trimmed` is the plain body, where each token reads as UTC text.
        const sourceText = outgoingText.trim();
        const trimmed = convertInlineTimestampsInBody(sourceText);
        if (!trimmed && fileQueue.length === 0) {
            isSending = false;
            return;
        }
        // Sender-side content transforms (plugins), run over each fully-built
        // event this send produces: text, reply, thread reply, caption.
        const transformOutgoingContent = (content: Record<string, unknown>) =>
            applyContentTransforms(
                withUrlPreviewHints(
                    content,
                    readyBundledPreviews(content, targetRoomId),
                ),
                pluginRegistry.outgoingContentTransforms.map((e) => e.value),
                { roomId: targetRoomId },
            );
        // Snapshot the composer text too, before anything can mutate it: a
        // caption commit that lands after the user typed on must not wipe the
        // new sentence (nor yank the caret back to 0).
        const textAtSend = text;
        const filesToSend = fileQueue.slice();
        // Pre-uploads of these files are detached before clearFileQueue (below)
        // drops the queue's entries. Each send claims its file's pre-upload, or
        // the leftovers are cancelled when the send ends.
        const preUploaded = new Map<string, PreUploadEntry<PreparedMedia>>();
        for (const item of filesToSend) {
            const entry = detachPreUpload(item.id);
            if (entry) preUploaded.set(item.id, entry);
        }
        // Every pre-upload of this send, claimed or not, so a cancel can
        // abort the ones still uploading.
        const allPreUploads = [...preUploaded.values()];
        const abort = new AbortController();
        const signal = abort.signal;
        signal.addEventListener("abort", () => {
            for (const entry of allPreUploads) cancelPreUpload(entry);
        });
        // Files whose event is already in the timeline as a failed local echo
        // (with its own Retry/Delete, e.g. refused by the room's policy
        // server): they must not also come back to the drawer.
        const echoedIds = new Set<string>();
        const noteEcho = (item: QueuedFile) => (err: unknown) => {
            if (leftFailedEcho(err)) echoedIds.add(item.id);
            throw err;
        };
        const claimPreUploaded = (item: QueuedFile) => {
            const entry = preUploaded.get(item.id);
            preUploaded.delete(item.id);
            return entry;
        };
        // Clear the drawer up front so in-flight attachments don't look
        // attached to the next message the user starts composing. The files
        // are already snapshotted in filesToSend; a failure restores only the
        // unsent ones below. clearFileQueue revokes the preview URLs it owns —
        // restore recreates fresh ones.
        if (filesToSend.length > 0) {
            // Key on the COMPOSER (thread or room), matching getFileQueue above —
            // a thread send must clear the thread's drawer, not the room's.
            clearFileQueue(targetComposerKey);
            sendAbort = abort;
            sendingRoomId = targetComposerKey;
            sendingFileCount = filesToSend.length;
            uploadPercent = null;
            uploadLoaded = filesToSend.map(() => 0);
            // A direct file reports no upload progress, so it can't count here.
            uploadTotal = filesToSend.map((item) =>
                item.direct ? 0 : item.file.size,
            );
        }
        // Resolve mentions before clearing the composer below (buildFormattedBody
        // reads pendingMentions, which we reset up front).
        const formatted = trimmed ? buildFormattedBody(sourceText) : null;

        // When files are queued alongside text, attach the text to the first
        // file as a caption (MSC2530) rather than sending it as a separate
        // message. A direct file's offer can't carry formatted text, so there
        // it does go as a message, just ahead of the offer.
        const firstIsDirect = filesToSend[0]?.direct ?? false;
        const useCaption =
            !!trimmed &&
            !!formatted &&
            filesToSend.length > 0 &&
            !firstIsDirect;
        // A reply rides on the first file whenever no separate text message
        // carries it (caption, or attachments alone). Snapshotted so a reply
        // picked mid-upload isn't retargeted or cancelled by this send.
        const replyTarget = replyToEvent;
        const fileReplyToId =
            replyTarget &&
            filesToSend.length > 0 &&
            !firstIsDirect &&
            (useCaption || !trimmed)
                ? (replyTarget.getId() ?? undefined)
                : undefined;
        const captionMentions = formatted
            ? withReplyMention(
                  mentionsFromFormatted(formatted),
                  fileReplyToId ? replyTarget?.getSender() : undefined,
                  replyPing,
                  auth.userId,
              )
            : undefined;
        const fileRelation = (i: number) =>
            isThread || (i === 0 && fileReplyToId)
                ? {
                      rootEventId: isThread ? threadRootId! : undefined,
                      replyToEventId: i === 0 ? fileReplyToId : undefined,
                  }
                : undefined;

        // MSC4274 galleries (unless the debug setting disableGallerySend is
        // on): the files that
        // are neither direct offers nor reused media, in queue order, chunked
        // to the per-event limit. A gallery needs two or more files; one file
        // goes as before. Direct and reused files are never gallery items.
        // A "Play as GIF" video is never a gallery item: a gallery item has no
        // per-item info, so the GIF flags would be lost.
        const galleryCandidates = !settingsState.disableGallerySend
            ? filesToSend.filter(
                  (item) => !item.direct && !item.reuse && !item.gif,
              )
            : [];
        const galleryChunks: QueuedFile[][] =
            galleryCandidates.length >= 2
                ? chunkGalleryItems(galleryCandidates)
                : [];
        const inGallery = galleryChunks.length > 0;
        const galleried = new Set(galleryChunks.flat());
        // Everything not in a gallery: the per-file path. With galleries off
        // this is the whole queue, unchanged.
        const rest = inGallery
            ? filesToSend.filter((item) => !galleried.has(item))
            : filesToSend;
        // The thread relation alone, for a file that is not the first of a
        // gallery's chunks (the reply rides on that first chunk only).
        const threadOnlyRelation = isThread
            ? { rootEventId: threadRootId!, replyToEventId: undefined }
            : undefined;

        // The SDK creates the local echo synchronously, so a text message shows
        // in the timeline the moment we send it — with a retry/delete affordance
        // there if it fails (see MessageItem). Clear the composer up front so the
        // message isn't shown in two places and can't be sent twice by accident.
        // A caption has no local echo until its upload finishes, so that case
        // clears on success instead (below) and the text survives a failure.
        if (trimmed && !useCaption)
            clearComposerAfterSend(targetComposerKey, textAtSend);

        const sentIds = new Set<string>();

        // Offline: queue the text message in the app-level outbox instead of
        // letting the SDK create a room-blocking NOT_SENT echo. Non-thread,
        // no-attachment text/reply only (threads + files keep their existing
        // paths). The composer was already cleared up front (above), matching a
        // normal send's UX.
        if (
            trimmed &&
            formatted &&
            !useCaption &&
            filesToSend.length === 0 &&
            !isThread &&
            shouldQueueSend({
                syncState: auth.syncState,
                online: navigator.onLine,
                roomLive,
            })
        ) {
            const { html } = formatted;
            const mentions = withReplyMention(
                mentionsFromFormatted(formatted),
                replyToEvent?.getSender(),
                replyPing,
                auth.userId,
            );
            const baseContent: Record<string, unknown> = replyToEvent
                ? (buildReplyContent({
                      replyEventId: replyToEvent.getId()!,
                      text: trimmed,
                      formattedText: html ?? undefined,
                      mentions,
                  }) as unknown as Record<string, unknown>)
                : html
                  ? buildFormattedContent(trimmed, html, mentions)
                  : buildTextContent(trimmed, mentions);
            const content = transformOutgoingContent(baseContent);
            const sentId = new Promise<string>((resolve) =>
                queueMessage(targetRoomId, content, resolve),
            );
            if (replyToEvent) onCancelReply?.();
            createThreadArmed = false;
            if (!roomId) onRoomSent?.(targetRoomId, trimmed, sentId);
            isSending = false;
            textareaEl?.focus();
            return;
        }

        // Plain text (no attachments: text + files always goes out as a
        // caption). The SDK puts the local echo in the timeline synchronously,
        // with its own retry/delete affordance on failure, so the composer must
        // NOT wait for the server's ack: on a slow homeserver (matrix.org) or a
        // first send that has to share room keys, that ack takes seconds and
        // blocked the next message behind a spinner. Reported in issue #40.
        if (trimmed && formatted && !useCaption) {
            const { html } = formatted;
            const mentions = withReplyMention(
                mentionsFromFormatted(formatted),
                replyToEvent?.getSender(),
                replyPing,
                auth.userId,
            );
            const replyId = replyToEvent?.getId() ?? undefined;
            const threadArmed = createThreadArmed;
            createThreadArmed = false;
            let sent: Promise<string | undefined>;
            if (isThread) {
                // Thread replies always route via sendThreadReply; a reply to
                // a specific thread message rides along as its quote target.
                sent = sendThreadReply(
                    targetRoomId,
                    threadRootId!,
                    trimmed,
                    mentions,
                    html ?? undefined,
                    transformOutgoingContent,
                    replyId,
                ).then(() => undefined);
            } else {
                // Build the content in-component (byte-identical to the
                // sendReply/sendFormattedMessage/sendTextMessage wrappers, see
                // utils/messageContent.ts), apply plugin content transforms,
                // then send. Thread replies + captions keep their own send
                // paths, which apply the same transforms.
                const baseContent: Record<string, unknown> = replyId
                    ? (buildReplyContent({
                          replyEventId: replyId,
                          text: trimmed,
                          formattedText: html ?? undefined,
                          mentions,
                      }) as unknown as Record<string, unknown>)
                    : html
                      ? buildFormattedContent(trimmed, html, mentions)
                      : buildTextContent(trimmed, mentions);
                const content = transformOutgoingContent(baseContent);
                sent = sendComposerContent(targetRoomId, content).then(
                    (sentEventId) => {
                        if (threadArmed) onThreadCreated?.(sentEventId);
                        return sentEventId;
                    },
                );
            }
            if (replyToEvent) onCancelReply?.();
            sent.catch((err) => {
                console.error("Failed to send:", err);
                showErrorToast(
                    matrixErrorMessage(err, t("messageInput.failedToSend")),
                );
            });
            if (filesToSend.length === 0) {
                if (!roomId) onRoomSent?.(targetRoomId, trimmed, sent);
                isSending = false;
                await tick();
                snapTimelineToBottom();
                if (!destroyed && textareaEl instanceof HTMLElement)
                    textareaEl.focus();
                return;
            }
        }

        try {
            // Upload in parallel, post in queue order, and commit each file as
            // it lands. A failed file doesn't stop the rest (their uploads
            // would be orphaned); only the failed files are restored below,
            // so a retry sends just those (audit MEDIA-03).
            // Galleries first (MSC4274, when the setting is on): the gallery
            // files go out as chunks in queue order, and the caption and reply
            // ride on the first chunk. Every other file then takes the per-file
            // path below, in queue order, so a direct offer or reused media
            // posts after the galleries rather than between them. Each phase
            // keeps its own ordering gate. A failure in one phase doesn't stop
            // the other; the first failure (galleries first) is rethrown after
            // both, so the restore below covers every unsent file.
            let captionId: string | undefined;
            let galleryFailure: { error: unknown } | null = null;
            if (inGallery) {
                try {
                    await sendQueuedFiles(
                        galleryChunks,
                        async (chunk, i, ready) => {
                            const prepared = await Promise.all(
                                chunk.map((item) =>
                                    claimPreUpload(
                                        claimPreUploaded(item),
                                        targetRoomId,
                                        item.file,
                                        item.name,
                                        onUploadProgress(
                                            filesToSend.indexOf(item),
                                        ),
                                    ),
                                ),
                            );
                            const galleryId = await sendGallery(
                                targetRoomId,
                                chunk.map((item) => item.file),
                                useCaption && i === 0 && formatted
                                    ? {
                                          body: trimmed,
                                          formattedBody:
                                              formatted.html ?? undefined,
                                          mentions: captionMentions,
                                      }
                                    : undefined,
                                i === 0 ? fileRelation(0) : threadOnlyRelation,
                                transformOutgoingContent,
                                (local, loaded, total) =>
                                    onUploadProgress(
                                        filesToSend.indexOf(chunk[local]),
                                    )(loaded, total),
                                ready,
                                prepared,
                                signal,
                            ).catch((err: unknown) => {
                                if (leftFailedEcho(err))
                                    for (const item of chunk)
                                        echoedIds.add(item.id);
                                throw err;
                            });
                            if (i === 0) captionId = galleryId;
                        },
                        (chunk, i) => {
                            for (const item of chunk) sentIds.add(item.id);
                            // The caption and the reply both ride on the first
                            // chunk, so they are only safely sent once it is.
                            if (i !== 0) return;
                            if (fileReplyToId && replyToEvent === replyTarget)
                                onCancelReply?.();
                            if (useCaption)
                                clearComposerAfterSend(
                                    targetComposerKey,
                                    textAtSend,
                                );
                        },
                        3,
                        signal,
                    );
                } catch (error) {
                    galleryFailure = { error };
                }
            }

            let restFailure: { error: unknown } | null = null;
            try {
                await sendQueuedFiles(
                    rest,
                    (item, i, ready) => {
                        if (item.direct)
                            return ready().then(() => {
                                if (signal.aborted)
                                    throw new DOMException(
                                        "Send cancelled",
                                        "AbortError",
                                    );
                                return offerFile(targetRoomId, item.file);
                            });
                        if (!inGallery && useCaption && i === 0 && formatted) {
                            const { html } = formatted;
                            return sendQueuedMedia(
                                item,
                                targetRoomId,
                                {
                                    body: trimmed,
                                    formattedBody: html ?? undefined,
                                    mentions: captionMentions,
                                },
                                fileRelation(i),
                                transformOutgoingContent,
                                onUploadProgress(filesToSend.indexOf(item)),
                                ready,
                                claimPreUploaded(item),
                                signal,
                            )
                                .then((id) => (captionId = id))
                                .catch(noteEcho(item));
                        }
                        return sendQueuedMedia(
                            item,
                            targetRoomId,
                            undefined,
                            inGallery ? threadOnlyRelation : fileRelation(i),
                            undefined,
                            onUploadProgress(filesToSend.indexOf(item)),
                            ready,
                            claimPreUploaded(item),
                            signal,
                        ).catch(noteEcho(item));
                    },
                    (item, i) => {
                        // The drawer was already cleared optimistically; just record
                        // the success so a later failure won't restore this file.
                        sentIds.add(item.id);
                        if (
                            !inGallery &&
                            i === 0 &&
                            fileReplyToId &&
                            replyToEvent === replyTarget
                        )
                            onCancelReply?.();
                        // The caption rode on the first file — it's only safely
                        // sent once that file is.
                        if (!inGallery && useCaption && i === 0)
                            clearComposerAfterSend(
                                targetComposerKey,
                                textAtSend,
                            );
                    },
                    3,
                    signal,
                );
            } catch (error) {
                restFailure = { error };
            }
            const failure = galleryFailure ?? restFailure;
            if (failure) throw failure.error;
            if (!roomId)
                onRoomSent?.(targetRoomId, trimmed, Promise.resolve(captionId));
            // Snap scroll to bottom after input shrinks — prevents content from drifting up
            await tick();
            snapTimelineToBottom();
        } catch (err) {
            // A cancel is the user's own doing: no error toast. The unsent
            // files still come back to the drawer below, like the caption.
            const cancelled = signal.aborted && isAbortError(err);
            if (!cancelled) console.error("Failed to send:", err);
            if (!cancelled)
                showErrorToast(
                    matrixErrorMessage(err, t("messageInput.failedToSend")),
                    isFileTooLargeError(err) && !isThread
                        ? {
                              label: t("messageInput.sendDirectly"),
                              run: () =>
                                  markQueuedFilesDirect(
                                      targetComposerKey,
                                      (q) => q.file.size > err.limit,
                                  ),
                          }
                        : undefined,
                );
            // Restore ONLY the files that were not successfully sent — an
            // already-sent file must never come back (would duplicate on the
            // next send: audit MEDIA-03). The optimistic clear revoked the
            // originals' preview URLs, so recreate them the same way enqueueFile
            // does. Restore targets the COMPOSER the send was for (thread or
            // room), not the one the user may have switched to. A file whose
            // event is in the timeline as a failed echo stays there instead,
            // and so do the caption and reply it carried.
            const captionCarrier = inGallery ? galleryChunks[0]?.[0] : rest[0];
            if (captionCarrier && echoedIds.has(captionCarrier.id)) {
                if (fileReplyToId && replyToEvent === replyTarget)
                    onCancelReply?.();
                if (useCaption)
                    clearComposerAfterSend(targetComposerKey, textAtSend);
            }
            const toRestore = filesToRestoreAfterSend(
                filesToSend,
                new Set([...sentIds, ...echoedIds]),
            );
            for (const item of toRestore) {
                addQueuedFile(
                    targetComposerKey,
                    item.file,
                    item.name,
                    previewUrlFor(item.file),
                    item.direct,
                    item.reuse,
                    item.gif,
                );
            }
        } finally {
            for (const entry of preUploaded.values()) cancelPreUpload(entry);
            if (sendAbort === abort) sendAbort = null;
            isSending = false;
            sendingFileCount = 0;
            uploadPercent = null;
            sendingRoomId = null;
            textareaEl?.focus();
        }
    }

    function onKeydown(e: KeyboardEvent) {
        // Ctrl/Cmd chords: undo/redo through the model history, and the
        // picker shortcuts. Handled here (not only in AppShell) so they open
        // THIS composer's picker, e.g. the thread composer's when focused;
        // AppShell skips events already defaultPrevented.
        if ((e.ctrlKey || e.metaKey) && !e.altKey) {
            const k = e.key.toLowerCase();
            if (k === "z" || (k === "y" && !e.shiftKey)) {
                e.preventDefault();
                stepUndo(k === "z" && !e.shiftKey ? -1 : 1);
                return;
            }
        }
        // Picker shortcuts (Settings > Keybinds).
        if (!keybindsState.recording) {
            const picker = pickerForKey(e);
            if (picker) {
                e.preventDefault();
                openPicker(picker);
                return;
            }
        }

        if (
            (e.key === "PageUp" || e.key === "PageDown") &&
            !e.shiftKey &&
            scrollEl instanceof HTMLElement &&
            scrollEl.isConnected
        ) {
            e.preventDefault();
            // The composer covers the end of the view.
            const covered =
                parseFloat(scrollEl.style.getPropertyValue("--covered-end")) ||
                0;
            const page = (scrollEl.clientHeight - covered) * 0.85;
            onPageScroll?.();
            scrollEl.scrollBy({
                top: e.key === "PageUp" ? -page : page,
                behavior: scrollBehavior(),
            });
        }

        // Slash-command picker navigation
        if (slashQuery !== null && slashCandidates.length > 0) {
            if (e.key === "ArrowUp") {
                e.preventDefault();
                slashSelectedIdx =
                    (slashSelectedIdx - 1 + slashCandidates.length) %
                    slashCandidates.length;
                return;
            }
            if (e.key === "ArrowDown") {
                e.preventDefault();
                slashSelectedIdx =
                    (slashSelectedIdx + 1) % slashCandidates.length;
                return;
            }
            if (e.key === "Tab" || (e.key === "Enter" && !e.shiftKey)) {
                e.preventDefault();
                const command = slashCandidates[slashSelectedIdx];
                if (command) commitSlashCommand(command);
                return;
            }
            if (e.key === "Escape") {
                slashQuery = null;
                return;
            }
        }

        // Mention picker navigation
        if (mentionQuery !== null && mentionCandidates.length > 0) {
            if (e.key === "ArrowUp") {
                e.preventDefault();
                mentionSelectedIdx =
                    (mentionSelectedIdx - 1 + mentionCandidates.length) %
                    mentionCandidates.length;
                return;
            }
            if (e.key === "ArrowDown") {
                e.preventDefault();
                mentionSelectedIdx =
                    (mentionSelectedIdx + 1) % mentionCandidates.length;
                return;
            }
            if (e.key === "Tab" || (e.key === "Enter" && !e.shiftKey)) {
                e.preventDefault();
                const candidate = mentionCandidates[mentionSelectedIdx];
                if (candidate) commitCandidate(candidate);
                return;
            }
            if (e.key === "Escape") {
                mentionQuery = null;
                return;
            }
        }

        // Emoji picker navigation
        if (emojiQuery !== null && emojiCandidates.length > 0) {
            if (e.key === "ArrowUp") {
                e.preventDefault();
                emojiSelectedIdx =
                    (emojiSelectedIdx - 1 + emojiCandidates.length) %
                    emojiCandidates.length;
                return;
            }
            if (e.key === "ArrowDown") {
                e.preventDefault();
                emojiSelectedIdx =
                    (emojiSelectedIdx + 1) % emojiCandidates.length;
                return;
            }
            if (e.key === "Tab" || (e.key === "Enter" && !e.shiftKey)) {
                e.preventDefault();
                const candidate = emojiCandidates[emojiSelectedIdx];
                if (candidate) commitEmoji(candidate);
                return;
            }
            if (e.key === "Escape") {
                emojiQuery = null;
                return;
            }
        }

        // Insert line breaks through the model rather than letting the
        // browser mutate the contenteditable: the browser's own <br>
        // insertions (and their placeholder quirks) drift out of sync with
        // the canonical form renderComposer produces.
        if (e.key === "Enter" && e.shiftKey && !e.isComposing) {
            e.preventDefault();
            insertLineBreakAtCaret();
            return;
        }

        // Send on a *physical* Enter. Virtual/soft keyboards (Android) and IME
        // composition report keyCode 229 / isComposing — treat those as a
        // newline. Phones always treat Enter as newline (use the send button).
        const physicalEnter =
            e.key === "Enter" &&
            !e.shiftKey &&
            !e.isComposing &&
            (e as KeyboardEvent & { keyCode: number }).keyCode !== 229;
        if (physicalEnter && !interfaceState.isMobile) {
            e.preventDefault();
            send();
        }
        // Picker dismissal is handled centrally (+page Escape/back). Here we
        // only cancel an in-progress edit or reply, and only when nothing else
        // is open. An edit is cancelled before a reply.
        if (
            e.key === "Escape" &&
            !interfaceState.modal &&
            !interfaceState.sidebar &&
            (activeEdit || replyToEvent)
        ) {
            if (activeEdit) onCancelEdit?.();
            else onCancelReply?.();
        }
        // Ctrl+E / Ctrl+S (open pickers) are global shortcuts handled
        // centrally in AppShell.
        if (
            e.key === "ArrowUp" &&
            !activeEdit &&
            !text &&
            !e.altKey &&
            !e.ctrlKey &&
            !e.metaKey &&
            !e.shiftKey
        ) {
            e.preventDefault();
            onRequestEditLast?.();
        }
    }

    // Shift-pick (keepOpen) leaves the picker open for another emoji. The
    // picker keeps keyboard focus, so the textarea is not focused here; the
    // caret is remembered just after the insert so the next pick appends
    // after it (insertionSelection reads savedSelection while unfocused).
    function finishEmojiInsert(caret: number, opts?: { keepOpen: boolean }) {
        if (opts?.keepOpen) {
            savedSelection = { start: caret, end: caret, text };
            return;
        }
        closeModal();
        textareaEl?.focus();
    }

    function insertEmoji(emoji: string, opts?: { keepOpen: boolean }) {
        const caret = insertIntoComposer(textSymbolPresentation(emoji));
        finishEmojiInsert(caret, opts);
    }

    function insertCustomEmoji(
        emoji: CustomEmoji,
        opts?: { keepOpen: boolean },
    ) {
        // The composer's copy knows whether the name needs its pack's too.
        const live = getCustomEmojis(room, roomsState.activeSpaceId).find(
            (e) => e.mxcUrl === emoji.mxcUrl && e.shortcode === emoji.shortcode,
        );
        const caret = insertIntoComposer(`:${emojiToken(live ?? emoji)}:`);
        finishEmojiInsert(caret, opts);
    }

    function insertGif(url: string) {
        insertIntoComposer(url, true);
        closeModal();
        textareaEl?.focus();
    }

    async function sendStickerMessage(sticker: CustomSticker) {
        if (isSending || disabled) return;
        isSending = true;
        const replyTarget = replyToEvent;
        try {
            const targetRoomId = await resolveTargetRoomId();
            if (!targetRoomId) return;
            await sendSticker(
                targetRoomId,
                sticker,
                isThread ? { rootEventId: threadRootId! } : undefined,
                replyTarget?.getId() ?? undefined,
            );
            if (replyTarget) onCancelReply?.();
            if (!roomId) onRoomSent?.(targetRoomId);
        } catch (err) {
            console.error("Failed to send sticker:", err);
        } finally {
            isSending = false;
            if (!destroyed && textareaEl instanceof HTMLElement)
                textareaEl.focus();
        }
    }

    async function sendSoundFromPicker(sound: Sound) {
        if (isSending || disabled) return;
        isSending = true;
        const replyTarget = replyToEvent;
        try {
            const targetRoomId = await resolveTargetRoomId();
            if (!targetRoomId) return;
            await sendSoundMessage(
                targetRoomId,
                sound,
                isThread ? { rootEventId: threadRootId! } : undefined,
                replyTarget?.getId() ?? undefined,
            );
            if (replyTarget) onCancelReply?.();
            if (!roomId) onRoomSent?.(targetRoomId);
        } catch (err) {
            console.error("Failed to send sound:", err);
            showErrorToast(t("soundPicker.sendFailed"));
        } finally {
            isSending = false;
            if (!destroyed && textareaEl instanceof HTMLElement)
                textareaEl.focus();
        }
    }

    // The photos picked in the attachment sheet, by address: their queue id, or
    // null while the file is still being read.
    let galleryPicks = $state<Record<string, string | null>>({});

    function galleryPickState(uri: string): GalleryPickState | undefined {
        const id = galleryPicks[uri];
        if (id === undefined) return undefined;
        if (id === null) return "reading";
        const queued = getFileQueue(effComposerKey).some((q) => q.id === id);
        return queued ? "picked" : undefined;
    }

    const galleryPickCount = $derived(
        Object.keys(galleryPicks).filter((uri) => galleryPickState(uri)).length,
    );

    async function toggleGalleryItem(item: GalleryItem, thumbnailUrl?: string) {
        const { uri } = item;
        if (galleryPickState(uri)) {
            const id = galleryPicks[uri];
            delete galleryPicks[uri];
            if (id) removeFromQueue(id);
            return;
        }

        const key = effComposerKey;
        galleryPicks[uri] = null;
        try {
            const file = await readGalleryFile(item);
            // taken off again (or already added by another tap) meanwhile
            if (galleryPicks[uri] !== null) return;
            delete galleryPicks[uri];
            if (key !== effComposerKey) return;
            // The sheet stays open for more, so the keyboard must not come up.
            const queued = enqueueFile(
                file,
                undefined,
                false,
                false,
                thumbnailUrl,
            );
            if (queued) galleryPicks[uri] = queued.id;
        } catch (err) {
            if (galleryPicks[uri] !== null) return;
            delete galleryPicks[uri];
            console.error("[zam] could not read a photo", err);
            showErrorToast(t("gallery.readFailed", { name: item.name ?? "" }));
        }
    }

    function enqueueFile(
        file: File,
        defaultName?: string,
        direct = false,
        focus = true,
        thumbnailUrl?: string,
    ): QueuedFile | undefined {
        // Attachments are not offered while editing a message.
        if (activeEdit) return;
        const name = file.name || defaultName || "file";
        const reuse = reusableMediaOfFile(file);
        const gif = !direct && filePlayAsGif(file) ? true : undefined;
        const queued = addQueuedFile(
            effComposerKey,
            file,
            name,
            previewUrlFor(file),
            direct,
            reuse,
            gif,
            thumbnailUrl,
        );
        startUploadOf(queued);
        // Look up the upload size limit now, while the user is still writing,
        // so its round trip isn't added to the send (slow links: Tor).
        void getMediaUploadSizeLimit();
        if (focus) textareaEl?.focus();
        return queued;
    }

    /** Upload a queued file now, so Send only posts the event (see
     *  startPreUpload). A direct offer and reused media never upload. The upload
     *  is abandoned once the item is gone or its file has been replaced. */
    function startUploadOf(item: QueuedFile): void {
        if (item.direct || item.reuse || !roomId) return;
        const composerKey = effComposerKey;
        const { id, file, name } = item;
        startPreUpload(id, roomId, file, name, () =>
            getFileQueue(composerKey).some(
                (q) => q.id === id && q.file === file,
            ),
        );
    }

    /** Percent of a queued file's pre-upload sent so far (0 before the first
     *  progress event). */
    function preUploadPercent(id: string): number {
        const { progress } = preUploadFor(id);
        if (!progress || progress.total <= 0) return 0;
        return Math.floor((progress.loaded / progress.total) * 100);
    }

    function removeFromQueue(id: string) {
        removeQueuedFile(effComposerKey, id);
    }

    // Tap a queued attachment to rename it before sending.
    let renamingItem = $state<QueuedFile | null>(null);
    function openRename(item: QueuedFile) {
        openModal("rename-attachment", () => (renamingItem = null));
        renamingItem = item;
    }

    // Crop, rotate or flip a queued photo. The queue key is captured on open,
    // so a save lands on the room the photo was queued for.
    let editingItem = $state<QueuedFile | null>(null);
    let editingKey = "";
    function editImage(item: QueuedFile) {
        editingKey = effComposerKey;
        openModal("edit-image", () => (editingItem = null));
        editingItem = item;
    }

    /** Swap a queued photo for its edited file and upload that instead. */
    function applyImageEdit(
        id: string,
        source: File,
        file: File,
        state: ImageEdit,
    ) {
        const replaced = replaceQueuedFile(editingKey, id, file, {
            source,
            state,
        });
        closeModal();
        if (replaced) startUploadOf(replaced);
    }

    /** Save with no change. An edited photo goes back to its untouched original,
     *  under the name the user gave it; an unedited one is left alone. */
    function revertImageEdit(id: string) {
        const item = getFileQueue(editingKey).find((q) => q.id === id);
        if (item?.edit) {
            const { source } = item.edit;
            const dot = source.name.lastIndexOf(".");
            const ext = dot > 0 ? source.name.slice(dot) : "";
            const cut = item.name.lastIndexOf(".");
            const stem = cut > 0 ? item.name.slice(0, cut) : item.name;
            const file = new File([source], stem + ext, {
                type: source.type,
                lastModified: source.lastModified,
            });
            const replaced = replaceQueuedFile(editingKey, id, file);
            if (replaced) startUploadOf(replaced);
        }
        closeModal();
    }

    // Which queued files can be opened in the editor, keyed by the File the
    // check ran on. Filled in the background; a miss just hides the button.
    const editable = new SvelteMap<File, boolean>();
    const editChecks = new Set<File>();
    $effect(() => {
        for (const item of fileQueue) {
            const source = item.edit?.source ?? item.file;
            if (editable.has(source) || editChecks.has(source)) continue;
            editChecks.add(source);
            canEditImage(source).then(
                (ok) => editable.set(source, ok),
                () => editable.set(source, false),
            );
        }
    });
    function canEditItem(item: QueuedFile): boolean {
        return editable.get(item.edit?.source ?? item.file) === true;
    }

    // The create-emoji / create-sticker dialog, opened from a picker. Closing
    // the picker is the dialog opening (one modal slot), and finishing it
    // reopens the same picker for this composer.
    function createPackImage(kind: "emoji" | "sticker") {
        openPackImageCreator({
            kind,
            roomId: roomId ?? null,
            onDone: () => openPicker(kind),
        });
    }

    /** Model length of the current selection ("" when collapsed). */
    function getSelectedLength(): number {
        return textareaEl ? selectedLength(textareaEl) : 0;
    }

    function insertLineBreakAtCaret(): void {
        const end = getCaretOffset();
        const selected = getSelectedLength();
        const start = end - selected;
        const next = text.slice(0, start) + "\n" + text.slice(end);
        setComposerText(next, start + 1);
    }

    // Soft keyboards and IMEs insert newlines via input events, not an Enter
    // keydown — route those through the model too.
    function onBeforeInput(e: InputEvent) {
        // Undo/Redo from the native context menu (the keyboard path is
        // handled in onKeydown).
        if (e.inputType === "historyUndo" || e.inputType === "historyRedo") {
            e.preventDefault();
            stepUndo(e.inputType === "historyUndo" ? -1 : 1);
            return;
        }
        // Group consecutive typing / deleting into single undo steps.
        pendingInputKind = undoKind(e.inputType);
        if (
            e.inputType === "insertLineBreak" ||
            e.inputType === "insertParagraph"
        ) {
            e.preventDefault();
            pendingInputKind = null;
            insertLineBreakAtCaret();
        }
    }

    function onPaste(e: ClipboardEvent) {
        const file = [...(e.clipboardData?.items ?? [])]
            .find(
                (item) =>
                    item.kind === "file" && item.type.startsWith("image/"),
            )
            ?.getAsFile();
        if (file) {
            e.preventDefault();
            const ts = new Date()
                .toISOString()
                .replace(/[:.]/g, "-")
                .slice(0, 19);
            enqueueFile(file, `pasted-image-${ts}.png`);
            return;
        }

        // Always take over the paste so raw clipboard HTML is never inserted
        // into the contenteditable. If only text/html is available, project it
        // down to plain text via textContent (parsing does not execute scripts).
        e.preventDefault();
        const pastedText = pastedPlainText(e.clipboardData);
        if (!pastedText) return;
        const end = getCaretOffset();
        const selected = getSelectedLength();
        const start = end - selected;
        const next = text.slice(0, start) + pastedText + text.slice(end);
        setComposerText(next, start + pastedText.length);
    }

    // The browser would copy an emoji image as an image; copy its shortcode.
    function onCopy(e: ClipboardEvent) {
        if (!settingsState.hideEmojiCodes) return;
        const sel = textareaEl && selectionOffsets(textareaEl);
        if (!sel || sel.start === sel.end || !e.clipboardData) return;
        e.preventDefault();
        e.clipboardData.setData("text/plain", text.slice(sel.start, sel.end));
        if (e.type !== "cut") return;
        pendingInputKind = undoKind("deleteByCut");
        setComposerText(
            text.slice(0, sel.start) + text.slice(sel.end),
            sel.start,
        );
    }

    function onDirectFileSelected(e: Event) {
        const files = (e.target as HTMLInputElement).files;
        if (!files) return;
        for (const file of files) enqueueFile(file, undefined, true);
        if (directFileInputEl) directFileInputEl.value = "";
    }

    function onFileSelected(e: Event) {
        const input = e.target as HTMLInputElement;
        const files = input.files;
        if (!files) return;
        for (const file of files) enqueueFile(file);
        input.value = "";
    }

    // Custom emotes keep their `:shortcode:` token (sent as an <img>), so a
    // unicode shortcode with the same name must not replace them.
    function isCustomShortcode(code: string): boolean {
        return emojiIndex().shortcodes.has(code);
    }

    // True while an IME is composing: Japanese, Chinese and Korean input, and
    // also every word typed on Android's Gboard. The browser owns the
    // contenteditable's DOM during that window, so rewriting it from the model
    // is deferred until the composition commits.
    let composing = false;

    function onInput() {
        // Every keystroke inside a composition fires an input event (inputType
        // "insertCompositionText"). Re-rendering on those would replace the
        // node holding the preedit text, so the composition is dropped and
        // conversion never converges. The model still follows the DOM: the
        // send button keeps focus with preventDefault, so on Android a tap
        // sends mid-composition and must not lose the word being typed.
        syncFromEditor(!composing);
    }

    /** Make the soft keyboard commit its pending word before a send. The send
     *  button keeps focus (so the keyboard stays up), which leaves the IME
     *  composition / iOS autocorrect candidate open: the send then read the
     *  uncorrected word, and once the composer was cleared the keyboard
     *  re-inserted the word (a second send posted it again on Android, and iOS
     *  showed it still sitting in the composer). A synchronous blur()+focus()
     *  inside the tap commits it without dismissing the keyboard. */
    async function commitPendingComposition() {
        if (
            !textareaEl ||
            !interfaceState.isMobile ||
            document.activeElement !== textareaEl
        )
            return;
        textareaEl.blur();
        textareaEl.focus({ preventScroll: true });
        // WebKit delivers the committed text (and compositionend) after the
        // blur returns; wait a task so the model reads the final word.
        await new Promise((r) => setTimeout(r, 0));
        composing = false;
        syncFromEditor();
    }

    async function sendFromButton() {
        await commitPendingComposition();
        await send();
    }

    function onCompositionEnd() {
        composing = false;
        // WebKit (Safari, and the Android WebView Zam ships in) fires
        // compositionend before the DOM holds the committed text, and Chrome
        // fires it after. The microtask runs after that trailing input event
        // and before any click that follows, so both orders end up synced.
        queueMicrotask(() => {
            if (!composing) syncFromEditor();
        });
    }

    /** Read the editor into the model. `redraw` false (mid-composition) leaves
     *  the DOM alone: no re-decoration and no shortcode conversion. */
    function syncFromEditor(redraw = true) {
        if (!textareaEl || renderingComposer) return;
        let caret = getCaretOffset();
        text = getComposerText();
        if (redraw) {
            // Typing the closing colon of a unicode shortcode converts it, like
            // Discord (":tm:" → ™️).
            const converted = convertTrailingShortcode(
                text.slice(0, caret),
                isCustomShortcode,
            );
            if (converted !== null) {
                text = converted + text.slice(caret);
                caret = converted.length;
            }
            renderComposer(caret);
        }
        detectMentionQuery();
        detectEmojiQuery();
        detectSlashQuery();

        if (room) {
            const now = Date.now();
            // Refresh the typing notification 5s before the 25s server timeout
            // (see sendTyping in client.ts) so the indicator never flickers off
            // between keystrokes.
            if (now - lastTypingSentAt >= 20_000) {
                lastTypingSentAt = now;
                sendTyping(room.roomId, true);
            }
            // Idle-stop timer (UX): stop showing typing ~5s after the user
            // pauses. Separate from the wire timeout above.
            if (typingStopTimer) clearTimeout(typingStopTimer);
            typingStopTimer = setTimeout(() => {
                if (room) sendTyping(room.roomId, false);
                lastTypingSentAt = 0;
            }, 5000);
        }
    }

    function getReplyPreview(): string {
        if (!replyToEvent) return "";
        const content = replyToEvent.getContent();
        const body: string = content?.body ?? "";
        // Strip nested fallback quote prefix if present
        const parts = body.split("\n\n");
        const actual =
            parts.length >= 2 && parts[0].startsWith(">")
                ? parts.slice(1).join("\n\n")
                : body;
        return actual.length > 80 ? actual.slice(0, 80) + "…" : actual;
    }
</script>

<!-- A desktop picker above its button; a click outside closes it. -->
{#snippet pickerPopover(content: Snippet)}
    <!-- svelte-ignore a11y_no_static_element_interactions a11y_click_events_have_key_events -->
    <div
        class="fixed inset-0 z-40"
        onclick={closeModal}
        onkeydown={closeModal}
    ></div>
    <div class="absolute bottom-full end-0 mb-2 z-50">
        {@render content()}
    </div>
{/snippet}

{#snippet actionsMenu(layout: "menu" | "sheet")}
    <ComposerActionsMenu
        {layout}
        {roomId}
        onClose={closeModal}
        onUpload={() => fileInputEl?.click()}
        onPickPhotos={mobileMediaPicker
            ? () => photoInputEl?.click()
            : undefined}
        onTakePhoto={mobileMediaPicker && cameraSupported
            ? () => cameraInputEl?.click()
            : undefined}
        onRecordVideo={mobileMediaPicker &&
        cameraSupported &&
        separateVideoCamera
            ? () => videoCameraInputEl?.click()
            : undefined}
        onSendDirectly={isThread ? undefined : () => directFileInputEl?.click()}
        onCreatePoll={roomId ? () => openCreatePollDialog(roomId) : undefined}
        onSendSound={soundPackCount > 0 ? () => openPicker("sound") : undefined}
        onRecordVoice={voiceSupported && !isThread
            ? () => {
                  closeModal();
                  voiceRecorderOpen = true;
              }
            : undefined}
        onShareLocation={roomId
            ? () => openShareLocationDialog(roomId)
            : undefined}
        onCreateThread={roomId && onThreadCreated && !isThread
            ? () => (createThreadArmed = true)
            : undefined}
        onInviteToGame={roomId ? () => openGameInviteDialog(roomId) : undefined}
        onInsertTimestamp={openTimestampPicker}
        onScheduleMessage={scheduleAvailable ? openSchedulePicker : undefined}
        onAddWidget={canAddWidget
            ? () => openAddWidgetDialog(roomId)
            : undefined}
        {galleryPickState}
        {galleryPickCount}
        onToggleGalleryItem={toggleGalleryItem}
    />
{/snippet}

<div
    data-zam-region={isThread ? undefined : "composer"}
    class="px-4 pt-2 floating:pt-0 pb-composer flex-shrink-0 relative floating:*:pointer-events-auto"
>
    <!-- Typing indicator: a reserved (fixed-height) row ABOVE the input, in
         flow within the composer's own space, so it never overlays the last
         message and never shifts the timeline when it appears or clears.
         While the box floats, older messages show through the row, so the
         text has a background. -->
    <div class="h-4 mb-1 flex floating:!pointer-events-none">
        {#if typingUsers.length > 0}
            <p
                class="flex min-w-0 items-center gap-1.5 rounded px-1 text-xs leading-4 text-zam-textMuted floating:bg-zam-background"
            >
                <TypingDots />
                <span class="truncate">
                    {@html renderPlainTextWithTwemoji(typingText())}
                </span>
            </p>
        {/if}
    </div>
    <!-- Edit bar: replaces the reply bar while a message is being edited. The
         reply target itself is kept and returns when the edit ends. -->
    {#if activeEdit}
        <div
            class="flex items-center gap-2 mb-1 floating:mb-0 px-3 py-1.5 bg-zam-backgroundTertiary rounded-t-lg border-s-2 border-zam-accent"
        >
            <Pencil class="w-4 h-4 text-zam-accent flex-shrink-0" />
            <div class="flex-1 min-w-0 text-xs flex items-baseline gap-2">
                <span class="text-zam-accent font-semibold flex-shrink-0">
                    {t("messageInput.editingMessage")}
                </span>
                <span class="text-zam-textMuted min-w-0 truncate"
                    >{getEditPreview()}</span
                >
            </div>
            <button
                type="button"
                onclick={() => onCancelEdit?.()}
                class="icon-button flex-shrink-0 p-0.5 touch:p-2 touch:-m-1.5"
                title={t("messageInput.cancelEditEsc")}
                aria-label={t("messageInput.cancelEditEsc")}
            >
                <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                    <path
                        d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"
                    />
                </svg>
            </button>
        </div>
    {:else if replyToEvent}
        <!-- Reply preview bar -->
        <div
            class="flex items-center gap-2 mb-1 floating:mb-0 px-3 py-1.5 bg-zam-backgroundTertiary rounded-t-lg border-s-2 border-zam-accent"
        >
            <svg
                class="w-4 h-4 text-zam-accent flex-shrink-0"
                fill="currentColor"
                viewBox="0 0 24 24"
            >
                <path
                    d="M10 9V5l-7 7 7 7v-4.1c5 0 8.5 1.6 11 5.1-1-5-4-10-11-11z"
                />
            </svg>
            <div class="flex-1 min-w-0 text-xs flex items-baseline gap-2">
                <span class="text-zam-accent font-semibold flex-shrink-0">
                    {@html renderPlainTextWithTwemoji(
                        t("messageInput.replyingTo", { replyTargetName }),
                    )}
                </span>
                <span class="text-zam-textMuted min-w-0 truncate"
                    >{getReplyPreview()}</span
                >
            </div>
            <button
                type="button"
                onclick={() => (replyPing = !replyPing)}
                class="flex-shrink-0 px-1 text-xs font-bold rounded transition-colors {replyPing
                    ? 'text-zam-accent'
                    : 'text-zam-textMuted hover:text-zam-textPrimary'}"
                title={replyPing
                    ? t("messageInput.pingOffTitle")
                    : t("messageInput.pingOnTitle")}
                aria-pressed={replyPing}
            >
                {replyPing
                    ? t("messageInput.pingOn")
                    : t("messageInput.pingOff")}
            </button>
            <button
                onclick={onCancelReply}
                class="icon-button flex-shrink-0 p-0.5 touch:p-2 touch:-m-1.5"
                title={t("messageInput.cancelReplyEsc")}
            >
                <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                    <path
                        d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"
                    />
                </svg>
            </button>
        </div>
    {/if}

    <input
        bind:this={fileInputEl}
        type="file"
        multiple
        class="hidden"
        onchange={onFileSelected}
    />
    {#if mobileMediaPicker}
        <input
            bind:this={photoInputEl}
            type="file"
            accept="image/*,video/*"
            multiple
            class="hidden"
            onchange={onFileSelected}
        />
        {#if cameraSupported}
            <input
                bind:this={cameraInputEl}
                type="file"
                accept={separateVideoCamera ? "image/*" : "image/*,video/*"}
                capture="environment"
                class="hidden"
                onchange={onFileSelected}
            />
            {#if separateVideoCamera}
                <input
                    bind:this={videoCameraInputEl}
                    type="file"
                    accept="video/*"
                    capture="environment"
                    class="hidden"
                    onchange={onFileSelected}
                />
            {/if}
        {/if}
    {/if}
    <input
        bind:this={directFileInputEl}
        type="file"
        multiple
        class="hidden"
        onchange={onDirectFileSelected}
    />

    <!-- In-flight attachment send indicator (drawer was cleared optimistically) -->
    {#if sendingRoomId === effComposerKey && sendingFileCount > 0}
        <div
            class="flex items-center gap-2 mb-2 text-xs text-zam-textMuted floating:mb-1 floating:px-2 floating:py-1 floating:rounded-lg floating:bg-zam-backgroundSecondary"
        >
            <Loader2 class="w-3.5 h-3.5 animate-spin" />
            <span
                >{t("messageInput.sendingAttachments", {
                    count: sendingFileCount,
                })}</span
            >
            {#if uploadPercent !== null}
                <span class="tabular-nums">{uploadPercent}%</span>
            {/if}
            <button
                type="button"
                class="font-semibold underline hover:no-underline hover:text-zam-textPrimary"
                aria-label={t("messageInput.cancelSendingAttachments")}
                title={t("messageInput.cancelSendingAttachments")}
                onclick={cancelAttachmentSend}
            >
                {t("common.cancel")}
            </button>
        </div>
    {/if}
    <!-- Outbox strip -->
    {#if roomId}
        <OutboxStrip {roomId} />
    {/if}
    <!-- File queue preview -->
    {#if fileQueue.length > 0}
        <div
            class="flex gap-2 mb-2 overflow-x-auto pb-1 floating:mb-0 floating:px-1 floating:rounded-t-lg floating:bg-zam-backgroundSecondary"
        >
            {#each fileQueue as item (item.id)}
                <div
                    class="relative flex-shrink-0 flex flex-col items-center gap-1 w-20 p-2"
                >
                    <!-- Thumbnail or file icon (tap to rename) -->
                    <button
                        type="button"
                        onclick={() => openRename(item)}
                        title={t("messageInput.editAttachment")}
                        aria-label={t("messageInput.editAttachment2", {
                            name: item.name,
                        })}
                        class="relative w-20 h-20 rounded-lg bg-zam-backgroundTertiary flex items-center justify-center overflow-hidden border border-zam-divider hover:border-zam-accent transition-colors"
                    >
                        {#if item.thumbnailUrl}
                            <img
                                src={item.thumbnailUrl}
                                alt={item.name}
                                class="w-full h-full object-cover"
                            />
                        {:else if item.previewUrl && item.file.type.startsWith("video/")}
                            <!-- A file with no decodable picture (unsupported
                                 codec, audio-only webm) falls back to the icon.
                                 The #t makes iOS Safari paint the first frame.
                                 Its src (and so its decoder) is owned by
                                 composerVideoPreview: only tiles in the strip's
                                 visible area hold one; the rest show the still. -->
                            <video
                                use:composerVideoPreview={`${item.previewUrl}#t=0.001`}
                                preload="metadata"
                                muted
                                playsinline
                                disablepictureinpicture
                                class="w-full h-full object-cover pointer-events-none"
                                onerror={() =>
                                    dropQueuedFilePreview(
                                        effComposerKey,
                                        item.id,
                                    )}
                                onloadedmetadata={(e) => {
                                    if (!e.currentTarget.videoWidth)
                                        dropQueuedFilePreview(
                                            effComposerKey,
                                            item.id,
                                        );
                                }}
                            ></video>
                        {:else if item.previewUrl}
                            {#if !item.thumbnailPending}
                                <img
                                    src={item.previewUrl}
                                    alt={item.name}
                                    class="w-full h-full object-cover"
                                />
                            {/if}
                        {:else}
                            <svg
                                class="w-8 h-8 text-zam-textMuted"
                                fill="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6zm4 18H6V4h7v5h5v11z"
                                />
                            </svg>
                        {/if}
                        {#if preUploadFor(item.id).status === "uploading"}
                            <span
                                class="absolute inset-x-0 bottom-0 h-1 bg-zam-backgroundSecondary"
                                aria-hidden="true"
                            >
                                <span
                                    class="block h-full bg-zam-accent transition-[width] duration-200"
                                    style:width="{preUploadPercent(item.id)}%"
                                ></span>
                            </span>
                        {/if}
                    </button>
                    <!-- Filename -->
                    <button
                        type="button"
                        onclick={() => openRename(item)}
                        class="text-[10px] text-zam-textMuted hover:text-zam-textPrimary text-center leading-tight w-full truncate px-0.5"
                        title={item.name}>{item.name}</button
                    >
                    {#if item.direct}
                        <span
                            class="text-[10px] font-semibold text-zam-accent"
                            title={t("messageInput.directFileHint")}
                            >{t("messageInput.directFile")}</span
                        >
                    {/if}
                    {#if item.gif}
                        <span class="text-[10px] font-semibold text-zam-accent"
                            >{t("messageItem.gifBadge")}</span
                        >
                    {/if}
                    <!-- Remove button -->
                    <button
                        onclick={() => removeFromQueue(item.id)}
                        class="absolute -top-0 -end-1.5 w-5 h-5 rounded-full bg-zam-backgroundSecondary border border-zam-divider text-zam-textMuted hover:text-zam-textPrimary hover:bg-hover flex items-center justify-center transition-colors"
                        title={t("common.remove")}
                    >
                        <svg
                            class="w-3 h-3"
                            fill="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path
                                d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"
                            />
                        </svg>
                    </button>
                </div>
            {/each}
        </div>
    {/if}
    {#if renamingItem && interfaceState.modal === "rename-attachment"}
        {@const target = renamingItem}
        <RenameAttachmentDialog
            name={target.name}
            previewUrl={target.previewUrl}
            video={target.file.type.startsWith("video/")}
            direct={target.direct}
            gif={!!target.gif}
            onSave={(name) => renameQueuedFile(effComposerKey, target.id, name)}
            onDirectChange={isThread
                ? undefined
                : (direct) =>
                      setQueuedFileDirect(effComposerKey, target.id, direct)}
            onGifChange={target.direct
                ? undefined
                : (gif) => setQueuedFileGif(effComposerKey, target.id, gif)}
            onEditImage={canEditItem(target)
                ? () => {
                      // The pending name was saved just before this call, so
                      // open the renamed item, not the one the dialog got.
                      const fresh = getFileQueue(effComposerKey).find(
                          (q) => q.id === target.id,
                      );
                      if (fresh) editImage(fresh);
                  }
                : undefined}
            onClose={closeModal}
        />
    {/if}
    {#if editingItem && interfaceState.modal === "edit-image"}
        {@const target = editingItem}
        {@const source = target.edit?.source ?? target.file}
        <EditImageDialog
            file={source}
            name={target.name}
            initial={target.edit?.state}
            onSave={(file, state) =>
                applyImageEdit(target.id, source, file, state)}
            onRevert={() => revertImageEdit(target.id)}
            onClose={closeModal}
        />
    {/if}
    <!-- Emoji autocomplete picker -->
    {#if emojiQuery !== null && emojiCandidates.length > 0}
        <EmojiSuggestions
            class="mb-1"
            candidates={emojiCandidates}
            bind:selectedIdx={emojiSelectedIdx}
            onPick={commitEmoji}
        />
    {/if}

    <!-- Mention autocomplete picker -->
    {#if mentionQuery !== null && mentionCandidates.length > 0}
        <div
            class="mb-1 {SUGGESTION_LIST_CLASS}"
            use:keepSelectedVisible={mentionSelectedIdx}
        >
            {#each mentionCandidates as candidate, i}
                <button
                    onmousedown={(e) => e.preventDefault()}
                    onclick={() => commitCandidate(candidate)}
                    class="w-full flex items-center gap-2.5 px-3 py-1.5 text-start transition-colors"
                    class:bg-zam-messageHover={i === mentionSelectedIdx}
                    onpointerenter={() => (mentionSelectedIdx = i)}
                >
                    {#if candidate.kind === "room"}
                        <span
                            class="w-6 h-6 shrink-0 flex items-center justify-center text-zam-textMuted"
                            aria-hidden="true"
                        >
                            <Hash size={16} />
                        </span>
                        <span
                            class="text-sm text-zam-textPrimary font-medium truncate shrink-0 max-w-[60%]"
                        >
                            {@html renderPlainTextWithTwemoji(
                                candidate.room.name,
                            )}
                        </span>
                        {#if candidate.room.path.length}
                            <span class="text-xs text-zam-textMuted truncate">
                                {@html renderPlainTextWithTwemoji(
                                    candidate.room.path.join(" › "),
                                )}
                            </span>
                        {/if}
                    {:else if candidate.kind === "group"}
                        <span
                            class="w-6 h-6 shrink-0 rounded-full flex items-center justify-center bg-zam-messageHover text-zam-textMuted"
                            aria-hidden="true"
                        >
                            <Users size={14} />
                        </span>
                        <span class="flex flex-col min-w-0">
                            <span
                                class="text-sm text-zam-textPrimary font-medium truncate"
                            >
                                @{candidate.group.handle}
                            </span>
                            <span class="text-xs text-zam-textMuted truncate">
                                {t("mentionGroups.suggestion", {
                                    count: candidate.group.users.length,
                                })}
                            </span>
                        </span>
                    {:else}
                        {@const member = candidate.member}
                        <Avatar
                            src={getMemberAvatar(room!, member.userId)}
                            name={member.rawDisplayName || member.userId}
                            id={member.userId}
                            size={24}
                        />
                        <span
                            class="text-sm text-zam-textPrimary font-medium truncate"
                        >
                            {@html renderPlainTextWithTwemoji(
                                member.rawDisplayName || member.userId,
                            )}
                        </span>
                        <span class="text-xs text-zam-textMuted truncate">
                            {member.userId}
                        </span>
                    {/if}
                </button>
            {/each}
        </div>
    {/if}

    <!-- Slash-command autocomplete picker -->
    {#if slashQuery !== null && slashCandidates.length > 0}
        <div
            class="mb-1 {SUGGESTION_LIST_CLASS}"
            use:keepSelectedVisible={slashSelectedIdx}
        >
            {#each slashCandidates as command, i}
                <button
                    onmousedown={(e) => e.preventDefault()}
                    onclick={() => commitSlashCommand(command)}
                    onpointerenter={() => (slashSelectedIdx = i)}
                    class="w-full flex items-center gap-2.5 px-3 py-1.5 text-start transition-colors"
                    class:bg-zam-messageHover={i === slashSelectedIdx}
                >
                    <span
                        class="text-sm font-mono text-zam-textPrimary flex-shrink-0"
                        >/{command.name}</span
                    >
                    {#if command.argHint}
                        <span
                            class="text-xs text-zam-textMuted font-mono flex-shrink-0"
                            >{command.argHint}</span
                        >
                    {/if}
                    <span class="text-xs text-zam-textMuted truncate ms-auto"
                        >{command.description}</span
                    >
                </button>
            {/each}
        </div>
    {/if}

    <!-- Armed "create thread" banner: mirrors the reply banner pattern -->
    {#if createThreadArmed && !isThread}
        <div
            class="flex items-center justify-between gap-2 px-3 py-1.5 bg-zam-backgroundSecondary rounded-t-lg text-xs text-zam-textMuted"
        >
            <span
                >{t("messageInput.yourNextMessageWillStartA")}
                <b>{t("messageInput.thread")}</b></span
            >
            <button
                onclick={() => (createThreadArmed = false)}
                class="p-0.5 rounded hover:text-zam-textPrimary transition-colors"
                title={t("messageInput.cancelThreadCreation")}
            >
                <svg
                    class="w-3.5 h-3.5"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                >
                    <path
                        d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"
                    />
                </svg>
            </button>
        </div>
    {/if}

    {#if voiceRecorderOpen}
        <VoiceRecorder
            {roomId}
            {ensureRoom}
            getRelation={() =>
                isThread || replyToEvent
                    ? {
                          rootEventId: isThread ? threadRootId! : undefined,
                          replyToEventId: replyToEvent?.getId() ?? undefined,
                      }
                    : undefined}
            onSent={(relation, sentRoomId) => {
                if (
                    relation?.replyToEventId &&
                    replyToEvent?.getId() === relation.replyToEventId
                )
                    onCancelReply?.();
                if (!roomId && sentRoomId) onRoomSent?.(sentRoomId);
            }}
            onClose={() => (voiceRecorderOpen = false)}
        />
    {:else}
        {#if scheduledCount > 0}
            <ScheduledMessagesBar {roomId} />
        {/if}
        {#if scheduleAt !== null}
            <div
                class="flex items-center gap-2 mb-1 floating:mb-0 px-3 py-1.5 bg-zam-backgroundTertiary rounded-t-lg border-s-2 border-zam-accent text-xs"
            >
                <svg
                    class="w-4 h-4 text-zam-accent flex-shrink-0"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                    ><path
                        d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z"
                    /></svg
                >
                <span class="flex-1 min-w-0 truncate text-zam-textPrimary"
                    >{t("messageInput.scheduledFor", {
                        when: compactDateTime(scheduleAt),
                    })}</span
                >
                <button
                    type="button"
                    onclick={() => (scheduleAt = null)}
                    title={t("messageInput.cancelSchedule")}
                    aria-label={t("messageInput.cancelSchedule")}
                    class="icon-button flex-shrink-0 p-0.5"
                >
                    <svg
                        class="w-3.5 h-3.5"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                        ><path
                            d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"
                        /></svg
                    >
                </button>
            </div>
        {/if}
        <div
            class="input-box relative flex items-end bg-zam-backgroundSecondary rounded-lg border border-transparent floating:border-zam-divider transition-colors {interfaceState.isMobile
                ? 'p-1 floating:p-1.5'
                : 'gap-2 p-2.5'}"
            class:rounded-ss-none={!!replyToEvent ||
                !!activeEdit ||
                scheduleAt !== null}
            class:floating:!rounded-t-none={!!replyToEvent ||
                !!activeEdit ||
                scheduleAt !== null ||
                scheduledCount > 0 ||
                fileQueue.length > 0 ||
                (createThreadArmed && !isThread)}
        >
            <!-- "+" actions menu -->
            <div class="flex-shrink-0 relative">
                <!-- Double-click: straight to the file picker, as if "Upload a
                     file" had been chosen from the menu the first click
                     opened. The button sits above the menu's backdrop so the
                     second click reaches it. -->
                <button
                    onclick={(e) => {
                        if (e.detail === 2) {
                            if (showActionsMenu) closeModal();
                            fileInputEl?.click();
                        } else if (showActionsMenu) {
                            closeModal();
                        } else {
                            openComposerActions(effComposerKey);
                        }
                    }}
                    disabled={disabled || !!activeEdit}
                    class="icon-button relative {composerButton}"
                    class:z-50={showActionsMenu}
                    title={t("common.add")}
                >
                    <Plus size={20} />
                </button>
                {#if showActionsMenu && interfaceState.isMobile && galleryAvailable()}
                    <Portal>
                        <BottomSheet onClose={closeModal}>
                            {@render actionsMenu("sheet")}
                        </BottomSheet>
                    </Portal>
                {:else if showActionsMenu}
                    <!-- svelte-ignore a11y_no_static_element_interactions -->
                    <!-- svelte-ignore a11y_click_events_have_key_events -->
                    <div class="fixed inset-0 z-40" onclick={closeModal}></div>
                    {#if interfaceState.isTouchscreen}
                        <div
                            class="fixed start-2 z-50"
                            style="bottom: {keyboardOffset + 8}px;"
                        >
                            {@render actionsMenu("menu")}
                        </div>
                    {:else}
                        <div class="absolute bottom-full start-0 mb-2 z-50">
                            {@render actionsMenu("menu")}
                        </div>
                    {/if}
                {/if}
                {#if showTimestampPicker}
                    {#if interfaceState.isTouchscreen}
                        <PickerDock onClose={closeModal} {keyboardOffset}>
                            <TimestampPicker
                                onInsert={insertTimestamp}
                                onClose={closeModal}
                            />
                        </PickerDock>
                    {:else}
                        <!-- svelte-ignore a11y_no_static_element_interactions a11y_click_events_have_key_events -->
                        <div
                            class="fixed inset-0 z-40"
                            onclick={closeModal}
                            onkeydown={closeModal}
                        ></div>
                        <div class="absolute bottom-full start-0 mb-2 z-50">
                            <TimestampPicker
                                onInsert={insertTimestamp}
                                onClose={closeModal}
                            />
                        </div>
                    {/if}
                {/if}
                {#if showSchedulePicker}
                    {#if interfaceState.isTouchscreen}
                        <PickerDock onClose={closeModal} {keyboardOffset}>
                            <SchedulePicker
                                onPick={pickSchedule}
                                onClose={closeModal}
                            />
                        </PickerDock>
                    {:else}
                        <!-- svelte-ignore a11y_no_static_element_interactions a11y_click_events_have_key_events -->
                        <div
                            class="fixed inset-0 z-40"
                            onclick={closeModal}
                            onkeydown={closeModal}
                        ></div>
                        <div class="absolute bottom-full start-0 mb-2 z-50">
                            <SchedulePicker
                                onPick={pickSchedule}
                                onClose={closeModal}
                            />
                        </div>
                    {/if}
                {/if}
                <!-- Sounds are opened from the "+" menu (sound packs, MSC4577). -->
                {#if showSoundPicker}
                    {#if interfaceState.isTouchscreen}
                        <PickerDock onClose={closeModal} {keyboardOffset}>
                            {#await loadSoundPicker() then { default: SoundPicker }}
                                <SoundPicker
                                    {roomId}
                                    onSelect={sendSoundFromPicker}
                                    onClose={() => closePicker("sound", true)}
                                />
                            {/await}
                        </PickerDock>
                    {:else}
                        <!-- svelte-ignore a11y_no_static_element_interactions a11y_click_events_have_key_events -->
                        <div
                            class="fixed inset-0 z-40"
                            onclick={closeModal}
                            onkeydown={closeModal}
                        ></div>
                        <div class="absolute bottom-full start-0 mb-2 z-50">
                            {#await loadSoundPicker() then { default: SoundPicker }}
                                <SoundPicker
                                    {roomId}
                                    onSelect={sendSoundFromPicker}
                                    onClose={() => closePicker("sound", true)}
                                />
                            {/await}
                        </div>
                    {/if}
                {/if}
            </div>

            <!-- autocapitalize/spellcheck: Android IMEs (Samsung One UI
                 especially) suppress the suggestion strip on a bare
                 contenteditable that sets neither, so a rich-composer div
                 needs them spelled out to get the word suggestions a plain
                 <textarea> would get for free. spellcheck follows the
                 "Check spelling" setting; autocorrect is the Safari name for
                 the same keyboard behaviour. -->
            <div
                bind:this={textareaEl}
                role="textbox"
                aria-multiline="true"
                aria-label={composerPlaceholder}
                onkeydown={onKeydown}
                oninput={onInput}
                oncompositionstart={() => (composing = true)}
                oncompositionend={onCompositionEnd}
                onbeforeinput={onBeforeInput}
                onpaste={onPaste}
                oncopy={onCopy}
                oncut={onCopy}
                onfocus={() => setKeyboardImageTarget(true)}
                onkeyup={() => rememberSelection()}
                onpointerup={() => rememberSelection()}
                onblur={() => {
                    rememberSelection(false);
                    // A blur while the composer is still the active element
                    // is the window losing focus, not the composer: Android's
                    // spell-check suggestion popup does that on every tap of
                    // an underlined word. Reporting it made the native side
                    // restart the keyboard connection on the matching focus,
                    // so each later tap on the composer hid the keyboard.
                    if (document.activeElement === textareaEl) return;
                    setKeyboardImageTarget(false);
                }}
                onclick={() => {
                    detectMentionQuery();
                    detectEmojiQuery();
                    detectSlashQuery();
                }}
                placeholder={composerPlaceholder}
                dir="auto"
                contenteditable={!disabled}
                autocapitalize="sentences"
                spellcheck={settingsState.spellCheckEnabled}
                {...settingsState.spellCheckEnabled
                    ? {}
                    : { autocorrect: "off" }}
                tabindex={disabled ? -1 : 0}
                class="composer-editor flex-1 min-w-0 self-center bg-transparent text-zam-textPrimary outline-none focus-visible:outline-none composer-text leading-relaxed {interfaceState.isMobile
                    ? 'py-[9px] !min-h-[44px]'
                    : 'py-[3px] !min-h-[32px]'} max-h-48 overflow-y-auto"
            ></div>

            {#if !interfaceState.isTouchscreen}
                <!-- GIF picker button -->
                <div class="flex-shrink-0">
                    <button
                        onclick={() => openPicker("gif")}
                        onpointerenter={warmGifPicker}
                        onfocus={warmGifPicker}
                        disabled={disabled || !!activeEdit}
                        class="icon-button {composerButton}"
                        title={t("messageInput.favouriteGifs")}
                    >
                        <ImagePlay size={20} />
                    </button>
                    {#if showGifPicker}
                        {#snippet gifPicker()}
                            {#await loadGifPicker() then { default: GifPicker }}
                                <GifPicker
                                    onSelect={insertGif}
                                    onSelectFile={(f) => addFiles([f])}
                                    onClose={() => closePicker("gif", true)}
                                />
                            {/await}
                        {/snippet}
                        {@render pickerPopover(gifPicker)}
                    {/if}
                </div>

                <!-- Sticker button -->
                <div class="flex-shrink-0">
                    <button
                        onclick={() => openPicker("sticker")}
                        class="icon-button {composerButton}"
                        title={t("common.stickers")}
                        disabled={disabled || !!activeEdit}
                    >
                        <Sticker size={20} />
                    </button>
                    {#if showStickerPicker}
                        {#snippet stickerPicker()}
                            {#await loadStickerPicker() then { default: StickerPicker }}
                                <StickerPicker
                                    {roomId}
                                    onSelect={sendStickerMessage}
                                    onClose={() => closePicker("sticker", true)}
                                    onCreate={() => createPackImage("sticker")}
                                />
                            {/await}
                        {/snippet}
                        {@render pickerPopover(stickerPicker)}
                    {/if}
                </div>
            {/if}

            <!-- Emoji button. On touch it opens the panel that also holds the
                 stickers and GIFs. -->
            <div class="flex-shrink-0">
                <button
                    onclick={() => openPicker("emoji")}
                    class="icon-button {composerButton}"
                    title={t("common.emoji")}
                    {disabled}
                    onpointerdown={() => {
                        // On touch this button opens the panel that holds the
                        // GIFs: the press is intent, so the GIF tab starts now.
                        if (interfaceState.isTouchscreen) prefetchGifs();
                    }}
                >
                    <Smile size={20} />
                </button>
                {#if interfaceState.isTouchscreen}
                    {#if panelTab}
                        <PickerDock onClose={closeModal} {keyboardOffset}>
                            <PickerPanel
                                tab={panelTab}
                                onTab={openPicker}
                                room={room ?? null}
                                onEmoji={insertEmoji}
                                onCustomEmoji={insertCustomEmoji}
                                onSticker={sendStickerMessage}
                                onGif={insertGif}
                                onGifFile={(f) => addFiles([f])}
                                onClose={() =>
                                    closePicker(panelTab ?? "emoji", true)}
                                onCreate={createPackImage}
                            />
                        </PickerDock>
                    {/if}
                {:else if showEmojiPicker}
                    {#snippet emojiPicker()}
                        <EmojiPicker
                            {room}
                            keepOpenEnabled
                            onSelect={insertEmoji}
                            onSelectCustom={insertCustomEmoji}
                            onClose={() => closePicker("emoji", true)}
                            onCreate={() => createPackImage("emoji")}
                        />
                    {/snippet}
                    {@render pickerPopover(emojiPicker)}
                {/if}
            </div>

            <!-- Plugin composer buttons -->
            {#each pluginComposerButtonViews as btn (btn.entryId)}
                <div class="flex-shrink-0">
                    <button
                        onclick={(e) => {
                            try {
                                const r = btn.onClick(e.currentTarget);
                                if (r && typeof r.then === "function")
                                    r.catch((err) =>
                                        console.error(
                                            "[zam] plugin composer button threw",
                                            err,
                                        ),
                                    );
                            } catch (err) {
                                console.error(
                                    "[zam] plugin composer button threw",
                                    err,
                                );
                            }
                        }}
                        disabled={disabled || !!activeEdit}
                        class="{composerButton} text-zam-textMuted hover:text-zam-textPrimary hover:bg-hover transition-colors disabled:opacity-40"
                        title={btn.label}
                        aria-label={btn.label}
                    >
                        {#if btn.icon}
                            <svg
                                class="w-5 h-5"
                                fill="currentColor"
                                viewBox="0 0 24 24"><path d={btn.icon} /></svg
                            >
                        {:else}
                            <span class="text-xs font-semibold"
                                >{btn.label.slice(0, 2)}</span
                            >
                        {/if}
                    </button>
                </div>
            {/each}

            <button
                onclick={sendFromButton}
                onpointerdown={(e) => e.preventDefault()}
                disabled={activeEdit
                    ? editSaveBlocked || disabled
                    : (!text.trim() && fileQueue.length === 0) ||
                      isSending ||
                      disabled}
                class="flex-shrink-0 {composerButton} transition-colors disabled:opacity-40 {canSend
                    ? 'text-zam-accent hover:text-zam-accentHover hover:bg-hover'
                    : 'text-zam-textMuted hover:text-zam-textPrimary hover:bg-hover'}"
                title={scheduleAt !== null
                    ? t("messageInput.scheduleSend")
                    : t("messageInput.sendMessage")}
                aria-label={scheduleAt !== null
                    ? t("messageInput.scheduleSend")
                    : t("messageInput.sendMessage")}
            >
                {#if isSending || isSavingEdit}
                    <div
                        class="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin"
                    ></div>
                {:else}
                    <SendHorizontal size={20} />
                {/if}
            </button>
        </div>
    {/if}
    <!-- Typing indicator now floats ABOVE the input (see the overlay at the top
         of this container); the "Enter to send" hint was dropped for a cleaner,
         flush composer. -->
</div>

<style>
    .input-box:focus-within {
        outline: none;
        border-color: rgb(var(--zam-accent-rgb) / 0.3);
    }
</style>

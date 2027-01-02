<script module lang="ts">
    import { hiddenSenderText } from "$lib/stores/softIgnore.svelte";
    import { createLruMemo } from "$lib/utils/lruMemo";
    import { originalRelation } from "$lib/utils/eventRelation";
    import { isPendingSendStatus } from "$lib/utils/pendingSend";
    import { lazyOnce } from "$lib/utils/lazyOnce";

    const loadMidiPlayer = lazyOnce(
        () => import("$lib/components/ui/MidiPlayer.svelte"),
    );
    const loadLocationBody = lazyOnce(
        () => import("$lib/components/messages/LocationBody.svelte"),
    );
    const loadSwfEmbed = lazyOnce(
        () => import("$lib/components/ui/SwfEmbed.svelte"),
    );
    const loadForwardMessageDialog = lazyOnce(
        () => import("$lib/components/messages/ForwardMessageDialog.svelte"),
    );
    const loadReactionsViewer = lazyOnce(
        () => import("./ReactionsViewer.svelte"),
    );
    const loadViewSourceDialog = lazyOnce(
        () => import("$lib/components/messages/ViewSourceDialog.svelte"),
    );
    const loadEditHistoryDialog = lazyOnce(
        () => import("$lib/components/messages/EditHistoryDialog.svelte"),
    );

    // Module scope is deliberate: a room switch unmounts every MessageItem and
    // re-mounts them, so an instance-scoped cache would die before it could
    // ever hit. Bounded LRU (~500) because message bodies are stable per event
    // id. Each key carries the FULL render inputs (see the wrappers below) so a
    // cache hit can never return output computed under different conditions.
    const sanitizeCache = createLruMemo<string>(500);
    const twemojiCache = createLruMemo<string>(500);
</script>

<script lang="ts">
    import { renderPlainTextWithTwemoji } from "$lib/utils/twemojiText";
    import PingBadge from "$lib/components/ui/PingBadge.svelte";
    import { t, getLocale } from "$lib/i18n";
    import type { MatrixEvent, Room } from "matrix-js-sdk";
    import Avatar from "$lib/components/ui/Avatar.svelte";
    import EmojiPicker from "$lib/components/ui/LazyEmojiPicker.svelte";
    import PollBody from "$lib/components/messages/PollBody.svelte";
    import FileOfferCard from "$lib/components/messages/FileOfferCard.svelte";
    import GameInviteCard from "$lib/components/messages/GameInviteCard.svelte";
    import MessageVideo from "$lib/components/messages/MessageVideo.svelte";
    import GalleryBody from "$lib/components/messages/GalleryBody.svelte";
    import { galleryItems, isGalleryMsgtype } from "$lib/utils/gallery";
    import LoadingRim from "$lib/components/ui/LoadingRim.svelte";
    import { rimFraction } from "$lib/utils/mediaRim";
    import { touchReveal } from "$lib/actions/touchReveal";
    import { authedVideoSrc } from "$lib/actions/authedVideoSrc";
    import { rememberVolume } from "$lib/actions/rememberVolume";
    import {
        canPreviewImage,
        loadImageProgressively,
        PROGRESSIVE_IMAGE_MIN_BYTES,
    } from "$lib/matrix/progressiveImage";
    import { createFrameRelay, frameSink } from "$lib/utils/frameRelay";
    import {
        createTileImage,
        TILE_MAX_H,
        TILE_MAX_W,
    } from "$lib/utils/tileImage";
    import { hasNativeJxl, isJxlMedia } from "$lib/utils/jxl";
    import { isAnimatedImageInfo } from "$lib/utils/imageThumbnail";
    import {
        cacheDecryptedImage,
        cachedDecryptedImage,
    } from "$lib/utils/decryptedImageCache";
    import { keepParsedSvg } from "$lib/utils/parsedSvgCache";
    import {
        decryptedBlobs,
        type HeldBlob,
    } from "$lib/utils/decryptedBlobCache";
    import {
        explainMediaFailure,
        fetchDecryptedAttachment,
        fetchDecryptedAttachmentFromPrefix,
        getContentLength,
        fetchThumbnailPrefix,
    } from "$lib/matrix/media";
    import {
        mediaFailureLabel,
        type MediaFailure,
    } from "$lib/utils/mediaFailure";
    import { thumbnailPrefixLength } from "$lib/utils/thumbnailPrefix";
    import {
        originalBeatsServerThumb,
        senderStandInPays,
    } from "$lib/utils/serverThumb";
    import {
        DownloadSizeError,
        type DownloadProgress,
    } from "$lib/utils/downloadProgress";
    import VerificationRequestMessage from "$lib/components/messages/VerificationRequestMessage.svelte";
    import CallEventCard from "$lib/components/messages/CallEventCard.svelte";
    import VoiceMessagePlayer from "$lib/components/messages/VoiceMessagePlayer.svelte";
    import SoundMessageChip from "$lib/components/messages/SoundMessageChip.svelte";
    import MessageReportAction from "$lib/components/messages/MessageReportAction.svelte";
    import MessageRedactAction from "$lib/components/messages/MessageRedactAction.svelte";
    import MessageActionsSheet from "$lib/components/messages/MessageActionsSheet.svelte";
    import MessageActionsPopover, {
        type ContextTargetRow,
    } from "$lib/components/messages/MessageActionsPopover.svelte";
    import {
        copyContextImage,
        saveContextImage,
    } from "$lib/desktopContextMenu";
    import QuickReactionGlyph from "$lib/components/messages/QuickReactionGlyph.svelte";
    import {
        messageActionsMenu,
        type MessageActionKey,
        type MessageActionRow,
    } from "$lib/utils/messageActionsMenu";
    import EventShield from "./EventShield.svelte";
    import MessageDecorations from "$lib/components/messages/MessageDecorations.svelte";
    import {
        Forward,
        CornerUpRight,
        Lock,
        Reply,
        Pencil,
        Smile,
        MessageSquareText,
        Ellipsis,
        Trash2,
        ChevronRight,
        MessagesSquare,
        LayoutGrid,
        ImageOff,
        Image as ImageIcon,
        RotateCw,
        ExternalLink,
        Link as LinkIcon,
        Copy as CopyIcon,
        Download,
        Check,
    } from "lucide-svelte";
    import {
        bridgedThreadForEvent,
        openBridgedThread,
    } from "$lib/stores/bridgedThreads.svelte";
    import Reactions from "$lib/components/messages/Reactions.svelte";
    import MessageStickerLayer from "$lib/components/messages/MessageStickerLayer.svelte";
    import ReactorPopover from "./ReactorPopover.svelte";
    import LinkPreview from "$lib/components/messages/LinkPreview.svelte";
    import MessageEmbed from "$lib/components/messages/MessageEmbed.svelte";
    import HiddenMediaPlaceholder from "$lib/components/messages/HiddenMediaPlaceholder.svelte";
    import {
        isMediaRevealed,
        revealMedia,
        shouldShowMediaInRoom,
    } from "$lib/stores/mediaPreview.svelte";
    import { orderReadReceipts } from "$lib/utils/readReceipts";
    import {
        receiptGlide,
        receiptGlideKey,
        noteLeavingReceipts,
    } from "$lib/actions/receiptGlide";
    import { eventFavouriteKey } from "$lib/matrix/favouriteFile";
    import LazyLightbox from "$lib/components/ui/LazyLightbox.svelte";
    import {
        getMemberName,
        requestRoomMember,
        getKnownUserDisplayName,
        getMemberAvatar,
        mxcToHttp,
        fetchAttachmentBlob,
        fetchDecryptedAttachmentBlob,
        saveAttachment,
        findEventById,
        fetchSingleEvent,
        sendReaction,
        deleteMessage,
        getMyPowerLevel,
        getRoomPowerLevels,
        getUserPowerLevel,
        getPinnedEventIds,
        pinMessage,
        unpinMessage,
        resendMessage,
        deleteFailedMessage,
        getRoom,
        isRoomCachedOnly,
        getMessageShareLink,
        markRoomUnread,
        joinRoom,
        seedRoomStateIfMissing,
        getRoomIdForAlias,
        getThreadSummary,
        getReactions,
        getShownUnreadInfo,
        getThreadName,
        getStickerAttachments,
        hydrateNewestEdit,
        hydrateStickerAttachments,
        getHomeserverBaseUrl,
        getRoomDisplayName,
        getRoomPolicyServer,
        canSendMessages,
        canSendEventType,
        EventStatus,
    } from "$lib/matrix/client";
    import { mentionGroupHandlesFor } from "$lib/stores/mentionGroups.svelte";
    import { policyErrorText } from "$lib/utils/policyRejection";
    import { isSendBlocked } from "$lib/utils/sendBlocked";
    import { forwardEventPermalink, readForward } from "$lib/utils/forwarded";
    import { saveErrorText } from "$lib/utils/saveFile";
    import { editableBody } from "$lib/matrix/editMessage";
    import { displayContent } from "$lib/utils/displayContent";
    import {
        editedMarkerVisible,
        isAwaitingHiddenEdit,
    } from "$lib/utils/hiddenHistory";
    import { pendingLookup } from "$lib/utils/hiddenHistoryPending";
    import { urlsToPreview } from "$lib/utils/urlPreviews";
    import { readBundledPreview } from "$lib/utils/bundledPreview";
    import { resolveBubbleLayout } from "$lib/utils/bubbleLayout";
    import {
        classifyContextTarget,
        hasTextSelection,
        installPointerTypeTracker,
        lastPointerWasMouse,
        linkHrefOf,
        shouldOpenWebMessageMenu,
        takeMenuRightDismiss,
    } from "$lib/utils/messageContextMenu";

    installPointerTypeTracker();
    import {
        parseMatrixLink,
        matrixLinkTitle,
        mergeViaServers,
        linkifyPlainText,
        highlightRoomMention,
        highlightGroupMentions,
        renderUserMentionNames,
        extractEventPermalinks,
        type MatrixLinkTarget,
    } from "$lib/utils/matrixLinks";
    import { eventPreviewText } from "$lib/utils/eventPreviewText";
    import { splitInlineEmotes } from "$lib/utils/inlineEmotes";
    import {
        describeJoinTarget,
        needsJoinConsent,
    } from "$lib/utils/joinConsent";
    import { requestJoinConsent } from "$lib/stores/joinConsent.svelte";
    import { isPollStartEventType } from "$lib/utils/pollContent";
    import { isFileOfferEventType } from "$lib/utils/fileTransfer";
    import { gameInviteOf } from "$lib/utils/gameInvite";
    import { parseWidgetLaunch } from "$lib/utils/widgetLaunch";
    import { openWidgetLaunch } from "$lib/stores/widgetLaunch.svelte";
    import { isCallEventType, type CallSummary } from "$lib/utils/callSummary";
    import { mayRedactEvent } from "$lib/utils/redaction";
    import { messageSelection } from "$lib/stores/messageSelection.svelte";
    import { canSelectMessage } from "$lib/utils/messageSelection";
    import { isVerificationRequestMessage } from "$lib/utils/verificationMessage";
    import { stripFormattedFallback } from "$lib/utils/replyFallback";
    import { parseVoiceContent } from "$lib/utils/voiceMessage";
    import { parseSoundMessage } from "$lib/utils/soundMessage";
    import { isMidiAttachment } from "$lib/utils/midi";
    import { isMatroskaAudio } from "$lib/utils/matroskaAudio";
    import {
        isTrackerAttachment,
        trackerUrlToWavUrl,
    } from "$lib/utils/tracker";
    import {
        reservedMediaBox,
        vectorMediaBox,
    } from "$lib/utils/mediaDimensions";
    import {
        displayMsgtype,
        imageMimeHint,
        isSvg,
        shouldSkipServerThumbnail,
    } from "$lib/utils/attachmentMime";
    import {
        learnImageSize,
        learnMediaSize,
        learnedMediaPreview,
        learnedMediaSize,
    } from "$lib/utils/learnedMediaSize";
    import { rememberImagePreview } from "$lib/utils/mediaPreview";
    import { isOversizedImage } from "$lib/utils/oversizedImage";
    import { mediaPreviewUrl } from "$lib/utils/mediaPreviewFormat";
    import { blurhashOf, blurhashPreviewUrl } from "$lib/utils/blurhash";
    import { isGifVideoInfo, isSequenceContent } from "$lib/utils/gifVideo";
    import { formatMediaSize, videoPoster } from "$lib/utils/roomMedia";
    import {
        hasSharpSenderThumb,
        placeholderStyle,
        withBlurhash,
    } from "$lib/utils/imagePlaceholder";
    import { whenDecoded } from "$lib/utils/whenDecoded";
    import {
        createMediaRetry,
        deferForToken,
        holdMediaUrl,
        shrunkMediaUrl,
    } from "$lib/stores/mediaAuth.svelte";
    import {
        DECRYPTING_MESSAGE_TEXT,
        isDecryptionPending,
        utdPlaceholderText,
    } from "$lib/utils/encryptionState";
    import {
        canRequestRoomKeys,
        requestRoomKeys,
    } from "$lib/matrix/keyBackfill";
    import { matrixErrorMessage } from "$lib/utils/knock";
    import { getEventShield, isRoomEncrypted } from "$lib/matrix/crypto";
    import {
        sameShield,
        shieldRefreshKey,
        shieldViewForEvent,
        type ShieldView,
    } from "$lib/utils/eventShield";
    import {
        sameThreadSummary,
        type ThreadSummary,
    } from "$lib/utils/threadModel";
    import {
        shouldRescanReplyTarget,
        type CachedReplyTarget,
    } from "$lib/utils/replyTargetLookup";
    import {
        dispatchDoubleTap,
        dispatchSwipe,
    } from "$lib/plugins/pluginDispatch";
    import {
        pluginMessageActions,
        collectDecorations,
        collectAnnotation,
    } from "$lib/utils/pluginMessageActions";
    import { pluginRegistry } from "$lib/stores/plugins.svelte";
    import { findRenderer } from "$lib/plugins/pluginRenderers";
    import { pluginMount } from "$lib/plugins/pluginMount";

    import { messagesState } from "$lib/stores/messages.svelte";
    import { stickerDragState } from "$lib/stores/stickerDrag.svelte";
    import { hiddenStickerSenderIds } from "$lib/stores/hiddenStickerSenders.svelte";
    import { filterHiddenStickers } from "$lib/utils/hiddenStickerSenders";
    import {
        roomsState,
        navigateToRoom,
        setActiveSpace,
    } from "$lib/stores/rooms.svelte";
    import { auth } from "$lib/stores/auth.svelte";
    import { securityState } from "$lib/stores/security.svelte";
    import { tick, untrack } from "svelte";
    import {
        messageTimestamp,
        timeOnly,
        fullTimestamp,
    } from "$lib/utils/timeFormat";
    import { renderHtml } from "$lib/utils/twemoji";
    import { sanitizeMatrixHtml } from "$lib/utils/sanitizeHtml";
    import { themeCodeChipsHtml } from "$lib/utils/themeCodes";
    import {
        readThemeCodeEntries,
        restoreThemeCodesHtml,
    } from "$lib/utils/themeCodeMessages";
    import { decodeThemePreset } from "$lib/utils/themeShare";
    import { applyThemeFromShareCode } from "$lib/utils/themeCodeApply";
    import { spriteFor } from "$lib/matrix/packSheets";
    import { packSheetsState } from "$lib/stores/packSheets.svelte";
    import { renderMessageTimestamps } from "$lib/utils/timestampMarkup";
    import { highlightCodeBlocks } from "$lib/utils/codeHighlight";
    import { highlighterFor } from "$lib/utils/codeHighlighter.svelte";
    import {
        isFavouriteGif,
        addFavouriteGif,
        removeFavouriteGif,
        favouriteSize,
        favouritesState,
        favouriteUrlForMxc,
    } from "$lib/stores/favourites.svelte";
    import { parseMxc } from "$lib/utils/mxcUri";
    import {
        interfaceState,
        openModal,
        openSidebar,
        closeModal,
        clearModalIfOwner,
    } from "$lib/stores/interface.svelte";
    import { openProfileCard } from "$lib/stores/profileCard.svelte";
    import { nameColourFor } from "$lib/stores/profileFields.svelte";
    import {
        acquirePowerLevelTags,
        effectiveRoomTags,
    } from "$lib/stores/powerLevelTags.svelte";
    import PowerLevelTagBadge from "$lib/components/ui/PowerLevelTagBadge.svelte";
    import {
        tagForPowerLevel,
        type PowerLevelTag,
    } from "$lib/utils/powerLevelTags";
    import { showErrorToast, showToast } from "$lib/stores/toasts.svelte";
    import {
        addBundleWidgetFromFileContent,
        canManageWidgets,
    } from "$lib/matrix/widgetState";
    import { isWidgetHtmlFile } from "$lib/utils/widgetBundle";
    import type { EncryptedFileInfo } from "$lib/utils/decryptAttachment";
    import {
        publishMessageMenu,
        type DesktopMenuItem,
    } from "$lib/desktopMessageMenu";
    import {
        currentImageLimits,
        settingsState,
    } from "$lib/stores/settings.svelte";
    import { EMOJI_TOKEN_SOURCE } from "$lib/utils/imageShortcode";
    import { recentEmojiState } from "$lib/stores/recentEmoji.svelte";
    import { openPackImageCreator } from "$lib/stores/packImageCreator.svelte";
    import {
        CONTEXT_MENU_RECENT_LIMIT,
        quickReactionFromKey,
        quickReactionMenuRows,
        type RecentEmoji,
    } from "$lib/utils/recentEmoji";
    import { isDoubleTap, type TapPoint } from "$lib/utils/doubleTap";
    import { longPress } from "$lib/actions/longPress";
    import { swipePan } from "$lib/actions/swipePan";
    import {
        editThresholdFromPercent,
        resolveSwipeAction,
        swipeRevealStyle,
        type SwipeStage,
    } from "$lib/utils/swipeGesture";
    import {
        hasMediaCaption,
        isEditableContent,
    } from "$lib/utils/editableMessage";
    import {
        shouldOpenMessageMenu,
        menuModeFromSetting,
        type MessageMenuMode,
    } from "$lib/utils/messageGesture";
    import { spoilers } from "$lib/actions/spoilers";
    import { relativeTimestamps } from "$lib/actions/relativeTimestamps";
    import { renderInlineTimestampsHtml } from "$lib/utils/inlineTimestamp";
    import { codeBlocks } from "$lib/actions/codeBlocks";
    import { rovingToolbar } from "$lib/actions/rovingToolbar";
    import {
        shouldMountActionBar,
        focusLeavesRow,
    } from "$lib/utils/actionBarMount";
    import { bodyImageGallery } from "$lib/actions/bodyImageGallery";
    import {
        galleryNav,
        type GalleryImage,
    } from "$lib/utils/messageBodyGallery";
    import { galleryPositionLabel } from "$lib/utils/mediaGallery";
    import { isSpoilerMedia } from "$lib/utils/spoilerAttachment";
    import { siblingUploadIndices } from "$lib/utils/uploadSiblings";
    import { motionOK } from "$lib/utils/motionPreference";
    import {
        audioPlaybackMode,
        audioStatusLabel,
    } from "$lib/utils/audioPlayback";

    import type { ReadReceiptInfo } from "$lib/matrix/client";
    import { fullImage, type FullImageSource } from "$lib/actions/fullImage";
    import { cancelOffscreenImage } from "$lib/actions/cancelOffscreenImage";

    type EncryptedFile = {
        url: string;
        key: {
            k: string;
            alg?: string;
            kty?: string;
            ext?: boolean;
            key_ops?: string[];
        };
        iv: string;
        hashes: { sha256: string };
        v?: string;
    };

    interface Props {
        event: MatrixEvent;
        room: Room;
        showHeader: boolean;
        onReply: (event: MatrixEvent) => void;
        jumpToReply: (eventId: string) => void;
        onOpenThread?: (rootEventId: string) => void;
        /** Starts editing this message in the room composer. Absent when the
         *  surface has no composer to edit in, which hides every Edit entry. */
        onStartEdit?: (event: MatrixEvent) => void;
        /** This message is the one the composer is editing: it is highlighted. */
        isBeingEdited?: boolean;
        receipts?: ReadReceiptInfo[];
        mentionHighlight?: boolean;
        callSummary?: CallSummary | null;
        /** The chronological event list this row lives in (main timeline or
         *  thread), and this event's index in it. Supplied by the parent so an
         *  image upload can page across its same-burst sibling uploads. When
         *  absent (e.g. a context with no list), the upload opens single-image. */
        timelineEvents?: MatrixEvent[];
        timelineIndex?: number;
    }

    let {
        event,
        room,
        showHeader,
        onReply,
        jumpToReply,
        onOpenThread,
        onStartEdit,
        isBeingEdited = false,
        receipts = [],
        mentionHighlight = false,
        callSummary = null,
        timelineEvents,
        timelineIndex,
    }: Props = $props();

    const canPin = $derived.by(() => {
        void roomsState.roomsTick;
        const myPl = getMyPowerLevel(room);
        const pl = getRoomPowerLevels(room);
        const pinPl = pl.events?.["m.room.pinned_events"] ?? pl.state_default;
        return myPl >= pinPl;
    });
    const isPinned = $derived.by(() => {
        void roomsState.roomsTick;
        return getPinnedEventIds(room).includes(eventId);
    });
    const canRedact = $derived.by(() => {
        void roomsState.roomsTick;
        return mayRedactEvent({
            isOwnEvent: isOwnMessage,
            myPowerLevel: getMyPowerLevel(room),
            redactLevel: getRoomPowerLevels(room).redact,
        });
    });

    // Whether the user's level allows adding reactions (m.reaction may be set
    // above events_default). Gates the react button, the menu entry and the
    // pill row's add path.
    const mayReact = $derived.by(() => {
        void roomsState.roomsTick;
        return canSendEventType(room, "m.reaction");
    });

    // Reaction emoji picker. Local boolean drives this instance's render; the
    // shared modal slot ("reaction-picker") provides mutual exclusion across
    // messages plus central Escape/back dismissal.
    let showEmojiPicker = $state(false);
    let emojiPickerEl: HTMLDivElement | undefined = $state();

    // Our claim on the shared modal slot (reaction picker OR forward dialog —
    // one holder is enough, since only the latest claim can still own it).
    // Plain let: read only from teardown, never from markup or a tracked read.
    let slotToken = 0;

    // Release the shared modal slot if this row is destroyed while still
    // owning it (e.g. the room changes under an open picker) — otherwise the
    // slot strands and swallows the next Escape.
    $effect(() => () => clearModalIfOwner(slotToken));

    function openReactionPicker() {
        if (!mayReact) return;
        // Claim first — a same-id handover runs the outgoing close.
        slotToken = openModal("reaction-picker", () => {
            showEmojiPicker = false;
            // Only release the selection if it is still ours: a handover to
            // another message row must not clear that row's selection.
            if (interfaceState.selectedMessageId === eventId)
                interfaceState.selectedMessageId = null;
        });
        showEmojiPicker = true;
    }

    $effect(() => {
        if (showEmojiPicker && !interfaceState.isTouchscreen) {
            const handler = (e: MouseEvent) => {
                if (
                    emojiPickerEl &&
                    !emojiPickerEl.contains(e.target as Node)
                ) {
                    closeModal();
                }
            };
            document.addEventListener("mousedown", handler);
            return () => document.removeEventListener("mousedown", handler);
        }
    });
    let confirmingDelete = $state(false);
    let pinning = $state(false);
    let showForwardDialog = $state(false);
    let showViewSourceDialog = $state(false);
    let showEditHistory = $state(false);
    let showReactionsViewer = $state(false);

    // Elements that own their own tap/gesture — a row tap/hold must defer to
    // them (links, buttons, media, reaction pills, the composer, etc.).
    const INTERACTIVE_TARGET_SELECTOR =
        "button, a, input, textarea, select, video, audio, [role='button'], [contenteditable='true'], [data-tap-target]";

    let previousTap: TapPoint | null = null;

    // Set by a fired long-press so onMessageTouchEnd does not also record the
    // hold-release as a tap (which could make the next tap read as a double-tap).
    let heldJustFired = false;

    // Swipe-to-reply (item 6). swipeTranslate drives the row slide; swipeStageNow
    // drives the reveal button's icon; swipeAnimating enables the snap-back
    // transition; swipedThisTouch suppresses the tap/double-tap that would else
    // fire on the same touch release (set during the engaged move, before touchend).
    const SWIPE_SNAP_MS = 320;
    const SWIPE_SNAP_RESET_MS = 340; // Runs slightly after transition ends.
    let swipeTranslate = $state(0);
    let swipeDx = $state(0); // Raw finger dx; drives the icon fade/scale.
    let swipeStageNow = $state<SwipeStage>("none");
    let swipeAnimating = $state(false);
    let swipedThisTouch = false;

    const swipeStyle = $derived(
        swipeTranslate !== 0 || swipeAnimating
            ? `transform: translateX(${swipeTranslate}px);${swipeAnimating && motionOK() ? ` transition: transform ${SWIPE_SNAP_MS}ms cubic-bezier(0.34,1.56,0.64,1);` : ""}`
            : "",
    );

    // Multi-select mode (the messageSelection store), per room. While it is on
    // for this room a tap toggles this message, and the gestures that would open
    // or act on it (hold menu, swipe, double-tap, hover bar) are off.
    const selectionOn = $derived(messageSelection.roomId === room.roomId);
    function startSelection() {
        interfaceState.selectedMessageId = null;
        messageSelection.enter(room.roomId, eventId);
    }
    function toggleSelection() {
        messageSelection.toggle(room.roomId, eventId);
    }

    const swipeEnabledHere = $derived(
        (void pluginRegistry.tick,
        interfaceState.isTouchscreen &&
            !selectionOn &&
            pluginRegistry.swipeHandlers.length > 0 &&
            interfaceState.modal === null &&
            !interfaceState.lightboxOpen &&
            interfaceState.sidebar === null &&
            // The finger is carrying a sticker: it is not a swipe-to-reply.
            !stickerDragState.active),
    );

    // Read-receipt reader-list popover (click/tap the avatar cluster).
    let readerOpen = $state(false);
    let readerTouch = $state(false);
    let readerX = $state(0);
    let readerY = $state(0);

    const receiptCap = $derived(interfaceState.isTouchscreen ? 2 : 3);
    const receiptCluster = $derived(
        orderReadReceipts(receipts, auth.userId, receiptCap),
    );
    // Width the receipt cluster button occupies: 16px avatars with a 2px gap,
    // the "+N" label (ms-1 + text), and 4px of breathing room. Only the
    // bottom-right anchor can overlap trailing text; right-aligned own bubbles
    // move the cluster to the left.
    const receiptSpacerWidth = $derived.by(() => {
        if (receipts.length === 0 || bubble.alignOwn) return 0;
        const n = receiptCluster.shown.length;
        const avatars = Math.max(24, n * 16 + Math.max(0, n - 1) * 2);
        const overflow =
            receiptCluster.overflow > 0
                ? 4 + 6 * (String(receiptCluster.overflow).length + 1)
                : 0;
        return avatars + overflow + 4;
    });
    // A receipt moving to another message glides there (actions/receiptGlide):
    // before this row drops an avatar, note where it was.
    let receiptClusterEl = $state<HTMLElement | null>(null);
    $effect.pre(() => {
        const staying = new Set(
            receiptCluster.shown.map((r) =>
                receiptGlideKey(room.roomId, r.userId),
            ),
        );
        untrack(() => noteLeavingReceipts(receiptClusterEl, staying));
    });
    const receiptReaderList = $derived(
        orderReadReceipts(receipts, auth.userId, 20),
    );

    function openReaderList(e: MouseEvent) {
        e.stopPropagation();
        const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
        readerX = rect.left + rect.width / 2;
        readerY = rect.top;
        readerTouch = interfaceState.isTouchscreen;
        readerOpen = true;
    }
    function closeReaderList() {
        readerOpen = false;
    }

    // Close the reader list if this message's receipts empty out while it is
    // open (a receipt can advance to a newer event), so it can never linger
    // stale and spuriously reopen when receipts later return to this row.
    $effect(() => {
        if (receipts.length === 0) readerOpen = false;
    });

    function openForwardDialog() {
        // Claim first — a same-id handover runs the outgoing close.
        slotToken = openModal("forward-message", () => {
            showForwardDialog = false;
            // Only release the selection if it is still ours.
            if (interfaceState.selectedMessageId === eventId)
                interfaceState.selectedMessageId = null;
        });
        showForwardDialog = true;
    }

    function runDoubleTapAction() {
        if (isFailed) return;
        // Double-tap behavior lives in the double-tap-reply built-in plugin
        // (item 16). Core only detects the gesture and dispatches; the isFailed
        // guard keeps it off unsent local echoes.
        dispatchDoubleTap(
            pluginRegistry.doubleTapHandlers.map((e) => e.value),
            { roomId: room.roomId, eventId, isOwn: isOwnMessage },
        );
        interfaceState.selectedMessageId = null;
    }

    // A long-press always opens the full actions sheet (see the longPress
    // action on the row), so the tap/hold setting only decides whether a tap
    // brings up the quick action bar.
    function handleRowGesture(kind: "tap" | "hold") {
        if (!interfaceState.isTouchscreen) return;
        if (!shouldOpenMessageMenu(menuMode, kind)) return;
        interfaceState.selectedMessageId =
            interfaceState.selectedMessageId === eventId ? null : eventId;
    }

    // Edit threshold for the gesture starting now, from the first plugin that
    // supplies a share of the screen width (see zam.messages.onSwipe options).
    function currentEditThresholdPx(): number {
        const provider = pluginRegistry.swipeEditDistances[0]?.value;
        let percent: number | undefined;
        try {
            percent = provider?.();
        } catch (e) {
            console.error("[zam] swipe edit distance threw", e);
        }
        return editThresholdFromPercent(percent, window.innerWidth);
    }

    function onSwipeEngage() {
        swipedThisTouch = true;
        swipeAnimating = false;
    }
    function onSwipeMove(translateX: number, stage: SwipeStage, dx: number) {
        swipeTranslate = translateX;
        swipeDx = dx;
        // Haptic tick when a new threshold is first crossed (not on the way back).
        if (
            stage !== swipeStageNow &&
            (stage === "far" ? canEditMessage : stage === "short") &&
            typeof navigator !== "undefined" &&
            navigator.vibrate
        ) {
            navigator.vibrate(10);
        }
        swipeStageNow = stage;
    }
    function onSwipeRelease(stage: SwipeStage) {
        if (stage !== "none" && !isFailed) {
            dispatchSwipe(
                pluginRegistry.swipeHandlers.map((e) => e.value),
                {
                    roomId: room.roomId,
                    eventId,
                    isOwn: isOwnMessage,
                    canEdit: canEditMessage,
                    threshold: stage, // "short" | "far" (never "none" here)
                },
            );
        }
        // Snap back.
        swipeAnimating = true;
        swipeTranslate = 0;
        swipeDx = 0;
        swipeStageNow = "none";
        setTimeout(() => (swipeAnimating = false), SWIPE_SNAP_RESET_MS);
    }
    function onSwipeCancel() {
        swipeAnimating = true;
        swipeTranslate = 0;
        swipeDx = 0;
        swipeStageNow = "none";
        setTimeout(() => (swipeAnimating = false), SWIPE_SNAP_RESET_MS);
    }

    function onMessageTouchEnd(e: TouchEvent) {
        // Selection mode: leave the touch alone so the click (the toggle) fires.
        if (selectionOn) return;
        if (!interfaceState.isTouchscreen || e.changedTouches.length !== 1)
            return;

        if (swipedThisTouch) {
            e.preventDefault();
            swipedThisTouch = false;
            previousTap = null;
            return;
        }

        if (heldJustFired) {
            heldJustFired = false;
            previousTap = null;
            return;
        }

        const target = e.target as Element | null;
        if (target?.closest(INTERACTIVE_TARGET_SELECTOR)) {
            previousTap = null;
            return;
        }
        if (window.getSelection()?.toString()) {
            previousTap = null;
            return;
        }
        const touch = e.changedTouches[0];
        const current = {
            at: Date.now(),
            x: touch.clientX,
            y: touch.clientY,
        };
        if (isDoubleTap(previousTap, current)) {
            e.preventDefault();
            previousTap = null;
            runDoubleTapAction();
        } else {
            previousTap = current;
        }
    }

    // Mouse equivalent of the touch double-tap. A desktop dblclick would
    // normally select a word; only steal it when a double-tap plugin handler
    // is registered (the double-tap-reply plugin registers one only while an
    // action is configured). No handler → leave native word-select.
    function onMessageDblClick(e: MouseEvent) {
        if (interfaceState.isTouchscreen || selectionOn) return;
        if (pluginRegistry.doubleTapHandlers.length === 0) return;
        const target = e.target as Element | null;
        if (target?.closest(INTERACTIVE_TARGET_SELECTOR)) return;
        e.preventDefault();
        window.getSelection()?.removeAllRanges();
        runDoubleTapAction();
    }

    let showReportDialog = $state(false);
    let showRedactDialog = $state(false);

    let keyboardOffset = $state(0);
    // Only track the on-screen keyboard while THIS row actually has a
    // sheet open. These are two GLOBAL listeners per instance, and this
    // component is instantiated once per timeline row — ungated on a
    // touchscreen (which Chrome's device emulation reports) a few hundred rows
    // meant a few hundred pairs of visualViewport listeners, all firing on
    // every scroll and resize. keyboardOffset is consumed by exactly three
    // things: the touch emoji sheet, the report dialog, and the redact dialog.
    $effect(() => {
        const wanted =
            interfaceState.isTouchscreen &&
            (showEmojiPicker || showReportDialog || showRedactDialog);
        if (!wanted) {
            keyboardOffset = 0;
            return;
        }
        const vv = window.visualViewport;
        if (!vv) return;
        const update = () => {
            keyboardOffset = Math.max(
                0,
                window.innerHeight - vv.height - vv.offsetTop,
            );
        };
        vv.addEventListener("resize", update);
        vv.addEventListener("scroll", update);
        update();
        return () => {
            vv.removeEventListener("resize", update);
            vv.removeEventListener("scroll", update);
        };
    });

    let deleteConfirmFocus = $state<"yes" | "no">("yes");
    let deleteYesEl = $state<HTMLButtonElement | undefined>();
    let deleteNoEl = $state<HTMLButtonElement | undefined>();

    $effect(() => {
        if (confirmingDelete) {
            deleteConfirmFocus = "yes";
            setTimeout(() => deleteYesEl?.focus(), 0);
        }
    });

    function resolveDelete(confirmed: boolean) {
        confirmingDelete = false;
        if (confirmed) {
            deleteMessage(room.roomId, eventId).catch((err) => {
                console.error("[MessageItem] delete failed", err);
                showErrorToast(
                    policyErrorText(err) ??
                        t("messageItem.couldnTDeleteTheMessage"),
                );
            });
        }
        // Reached from the action bar, which is only keyboard-reachable as of
        // this branch. Clearing `confirmingDelete` unmounts the Yes/No buttons,
        // so without this `document.activeElement` falls back to <body> and the
        // user is dumped at the top of the document. The row is the natural
        // landing spot: it is the tab stop that owns this bar. After a KEYBOARD
        // resolve the browser's keyboard-modality flag is set, so the
        // programmatic focus still matches `:focus-visible` and the bar stays
        // revealed; after a MOUSE resolve it does not, leaving the row focused
        // but the bar hidden — acceptable, because the pointer is by definition
        // still over the row and `group-hover:flex` covers it.
        void tick().then(() => rootEl?.focus());
    }

    function onDeleteKeydown(e: KeyboardEvent) {
        if (!confirmingDelete) return;
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            e.preventDefault();
            deleteConfirmFocus = deleteConfirmFocus === "yes" ? "no" : "yes";
            (deleteConfirmFocus === "yes" ? deleteYesEl : deleteNoEl)?.focus();
        } else if (e.key === "Enter") {
            e.preventDefault();
            resolveDelete(deleteConfirmFocus === "yes");
        } else if (e.key === "Escape") {
            resolveDelete(false);
        }
    }
    let imageLightboxOpen = $state(false);
    // A spoilered image (SPOILER_ filename) sits under a cover until clicked.
    let spoilerRevealed = $state(false);
    // Paged lightbox over a single message's OWN inline body images (rich/bridged
    // messages with several <img> in the formatted_body). Null = closed.
    let bodyGallery = $state<{ images: GalleryImage[]; index: number } | null>(
        null,
    );
    function openBodyGallery(images: GalleryImage[], index: number) {
        bodyGallery = { images, index };
    }

    // Paged lightbox over this sender's ADJACENT image UPLOADS in the same burst
    // (a run of consecutive m.image messages). Null = closed. Distinct from
    // bodyGallery (inline formatted_body images of ONE message).
    let uploadGallery = $state<{
        images: GalleryImage[];
        index: number;
    } | null>(null);

    // A timeline event is a pageable image upload iff it is a plain m.image with
    // a resolvable url. Encrypted uploads (content.file) are excluded — they need
    // an async per-event decrypt, so an encrypted room keeps single-image opens.
    function isPageableImageUpload(e: MatrixEvent): boolean {
        if (e.getType() !== "m.room.message") return false;
        const c = displayContent(e) as {
            msgtype?: string;
            url?: unknown;
            file?: unknown;
            info?: { mimetype?: unknown };
            filename?: unknown;
            body?: unknown;
        };
        if (
            displayMsgtype(
                c?.msgtype,
                c?.info?.mimetype,
                c?.filename ?? c?.body,
            ) !== "m.image"
        )
            return false;
        if (c?.file) return false;
        // Paging must never show a spoiler its reader hasn't revealed.
        if (isSpoilerMedia(c)) return false;
        // Nor media this room holds back (see mediaHidden).
        if (
            e.getSender() !== auth.userId &&
            !shouldShowMediaInRoom(room.roomId) &&
            !isMediaRevealed(e.getId() ?? "")
        )
            return false;
        if (typeof c?.url !== "string" || (c.url as string).length === 0)
            return false;
        // Must resolve to a real http URL: a non-mxc/malformed url yields null
        // from mxcToHttp and would otherwise page as a broken empty-src image.
        return mxcToHttp(c.url as string) != null;
    }

    /** The blur that another app put into an image event (utils/blurhash). */
    function blurhashStandIn(
        info: unknown,
        w: unknown,
        h: unknown,
    ): string | null {
        if (!settingsState.decodeBlurhash) return null;
        return blurhashPreviewUrl(blurhashOf(info), w, h);
    }

    /** `standIn`: what this message's tile shows, when `e` is this message. */
    function uploadImageOf(
        e: MatrixEvent,
        standIn: string | null,
    ): GalleryImage {
        const c = displayContent(e) as {
            url?: string;
            filename?: string;
            body?: string;
            info?: { w?: unknown; h?: unknown; mimetype?: string };
        };
        const sender = videoPoster(c as Record<string, unknown>);
        const isGifUpload =
            c.info?.mimetype === "image/gif" || isAnimatedImageInfo(c.info);
        // An SVG is a vector: the server's raster thumbnail would be small and
        // soft, so the viewer's stand-ins come from the full file instead.
        // AVIF and JPEG XL are generally unsupported by server thumbnailers.
        const skipThumb = shouldSkipServerThumbnail(
            c.info?.mimetype,
            (c.filename ?? c.body) as string | undefined,
        );
        const small = originalBeatsServerThumb(c.info);
        const original = mxcToHttp(c.url as string) ?? "";
        return {
            src: original,
            alt: (c.filename ?? c.body ?? "") as string,
            placeholders: withBlurhash(
                [
                    standIn ??
                        (isGifUpload || skipThumb || small
                            ? null
                            : mxcToHttp(c.url as string, 800, 600, "scale")),
                    sender?.kind === "plain" &&
                    senderStandInPays(c.info, !isGifUpload && !skipThumb)
                        ? mxcToHttp(sender.mxc)
                        : null,
                ],
                original,
                isSvg(c.info?.mimetype, c.filename ?? c.body)
                    ? null
                    : blurhashStandIn(c.info, c.info?.w, c.info?.h),
                c.info?.mimetype,
            ),
            dims: { w: c.info?.w, h: c.info?.h },
            mimetype: c.info?.mimetype,
        };
    }

    // Called by the m.image tile onclick. Opens the PAGED lightbox when this
    // upload has ≥2 same-burst sibling uploads; otherwise the unchanged
    // single-image lightbox (which also covers encrypted images).
    function openImageUpload() {
        // A widget launch image opens its widget instead of the lightbox.
        if (widgetLaunch) {
            launchWidget();
            return;
        }
        const events = timelineEvents;
        const idx = timelineIndex;
        if (events && idx != null && idx >= 0 && idx < events.length) {
            const pageable = events.map(isPageableImageUpload);
            const indices = siblingUploadIndices(events, pageable, idx);
            if (indices.length > 1) {
                uploadGallery = {
                    images: indices.map((i) =>
                        uploadImageOf(
                            events[i],
                            i === idx ? tileStandIn : null,
                        ),
                    ),
                    index: indices.indexOf(idx),
                };
                return;
            }
        }
        requestFullImage?.();
        imageLightboxOpen = true;
    }

    let emojiPickerBelow = $state(false);
    let reactionBtnEl: HTMLButtonElement | undefined = $state();
    let rootEl: HTMLElement | undefined = $state();

    const reactionTick = $derived(messagesState.reactionTick);
    // Own messages swap their local `~` id for the real `$id` on the same event
    // object, and the row is keyed by transaction id so it survives that swap
    // (see timelineKey). Re-read on timelineTick, which the local-echo update
    // bumps, so actions gated on a real id light up once the send lands.
    const eventId = $derived(
        (void messagesState.timelineTick, event.getId() ?? ""),
    );
    const mobileSelected = $derived(
        interfaceState.isTouchscreen &&
            interfaceState.selectedMessageId === eventId,
    );

    // The action bar mounts on demand (see actionBarMount.ts). Hover is
    // pointer-only: mobile browsers fire compat mouse events on tap, and a
    // touch row only shows its bar while selected (`mobileSelected`).
    // Desktop "⋯" popup on the hover bar (touch uses the actions sheet).
    let showMoreMenu = $state(false);
    // Set when the menu was opened by a right-click (web): it opens at this
    // viewport point rather than under the ⋯ button.
    let menuPoint = $state<{ x: number; y: number } | null>(null);
    // Desktop right-click on a link or image: its own actions, atop the menu.
    let menuTargetRows = $state.raw<ContextTargetRow[]>([]);
    let moreBtnEl = $state<HTMLButtonElement | undefined>(undefined);
    let rowHovered = $state(false);
    let rowFocused = $state(false);
    // Open and visible no matter where the pointer or focus is.
    const actionBarPinned = $derived(
        showEmojiPicker ||
            showMoreMenu ||
            confirmingDelete ||
            showReportDialog ||
            showRedactDialog ||
            mobileSelected,
    );
    const mountActionBar = $derived(
        !selectionOn &&
            shouldMountActionBar({
                hovered: rowHovered,
                focused: rowFocused,
                pinned: actionBarPinned,
            }),
    );

    const menuMode: MessageMenuMode = $derived(
        menuModeFromSetting(settingsState.holdToOpenMessageMenu),
    );

    const isOwnMessage = $derived(event.getSender() === auth.userId);
    // Media preview setting (MSC4278): in a room that holds media back, the
    // timeline neither shows nor fetches this event's media until it is
    // revealed. Own media always shows.
    const mediaHidden = $derived(
        !isOwnMessage &&
            !shouldShowMediaInRoom(room.roomId) &&
            !isMediaRevealed(eventId),
    );
    // The media's natural size, for the placeholder's box.
    const hiddenMediaDims = $derived.by(() => {
        const info = content?.info as { w?: unknown; h?: unknown } | undefined;
        return typeof info?.w === "number" && typeof info?.h === "number"
            ? { width: info.w, height: info.h }
            : null;
    });
    const bubble = $derived(
        resolveBubbleLayout({
            isOwn: isOwnMessage,
            alignOwnEnabled: settingsState.rightAlignOwnBubbles,
            bubbleAll: settingsState.bubbleAllMessages,
            showHeader,
        }),
    );
    // One wrapper around the whole message content (reply quote, text, media,
    // embeds), so a bubble is a bubble for every message type and not only for
    // plain text.
    const bubbleClass = $derived(
        bubble.bubble
            ? bubble.alignOwn
                ? "own-bubble"
                : "own-bubble own-bubble-start"
            : bubble.otherBubble
              ? "other-bubble"
              : "contents",
    );
    const isEdited = $derived.by(() => {
        reactionTick;
        // An encrypted edit is applied once it decrypts; content re-reads on
        // this tick then, so the indicator must too or the edited text shows
        // without it.
        void messagesState.timelineTick;
        // Edits targeting a forward are ignored (MSC4553).
        if (forward) return false;
        // A hidden-history placeholder's first real content is not an edit.
        const replacing = event.replacingEvent();
        return editedMarkerVisible(
            !!replacing,
            event.getOriginalContent(),
            replacing?.getContent(),
        );
    });
    // Our placeholder (or someone else's) whose real content has not arrived.
    const awaitingHiddenEdit = $derived.by(() => {
        void messagesState.timelineTick;
        return isAwaitingHiddenEdit(
            !!event.replacingEvent(),
            event.getOriginalContent(),
        );
    });

    // A failed (NOT_SENT) local echo: the send errored and the SDK is blocking
    // further sends in this room until it's retried or removed.
    const isFailed = $derived.by(() => {
        void messagesState.timelineTick;
        return event.status === EventStatus.NOT_SENT;
    });
    // A local echo the server hasn't confirmed yet: its body greys out if that
    // takes a moment (.message-pending), so backing out of the app mid-send is
    // noticeable.
    const isPending = $derived.by(() => {
        void messagesState.timelineTick;
        return isPendingSendStatus(event.status);
    });
    // The policy-server text when a failed send was refused by the room's
    // policy server (MSC4284), else null: the same text every other send
    // error surface shows (utils/policyRejection). Plain sends failing for
    // other reasons keep the generic "Failed to send" text.
    const policyRefusalText = $derived.by(() => {
        void messagesState.timelineTick;
        if (!isFailed) return null;
        return policyErrorText(event.error, {
            roomHasPolicyServer: getRoomPolicyServer(room.roomId) !== null,
            userCanSend: canSendMessages(room),
        });
    });
    let isResending = $state(false);

    async function retrySend() {
        if (isResending) return;
        isResending = true;
        try {
            await resendMessage(event);
        } catch (err) {
            console.error("Failed to resend:", err);
        } finally {
            isResending = false;
        }
    }

    // Discord's "Mark Unread": this message and everything after it. Shown
    // at once in the open room; the account data carries it to the room list
    // and other devices.
    async function markUnreadFromHere() {
        const from = { eventId, ts: event.getTs() };
        interfaceState.markUnreadFrom?.(from);
        try {
            await markRoomUnread(room.roomId, from);
        } catch {
            showErrorToast(t("messageActionsMenu.couldNotMarkUnread"));
        }
    }

    async function copyMessageLink() {
        try {
            await navigator.clipboard.writeText(
                getMessageShareLink(room.roomId, eventId),
            );
            showToast(t("messageItem.linkCopied"), { tone: "accent" });
        } catch {
            showErrorToast(t("messageItem.couldnTCopyTheMessageLink"));
        }
    }

    // The address of a link the desktop right-click landed on (not the message).
    async function copyLinkAddress(href: string) {
        try {
            await navigator.clipboard.writeText(href);
            showToast(t("messageItem.linkCopied"), { tone: "accent" });
        } catch {
            showErrorToast(t("messageActionsMenu.couldnTCopyLinkAddress"));
        }
    }

    const senderId = $derived(event.getSender() ?? "");
    // Depend on roomsTick so a sender whose member loads AFTER this row rendered
    // (lazy-loaded/bridged members) re-resolves from raw MXID to name+avatar —
    // getMember reads don't re-run when the member mutates in place.
    const displayName = $derived(
        (void roomsState.roomsTick, getMemberName(room, senderId)),
    );
    const avatarSrc = $derived(
        (void roomsState.roomsTick, getMemberAvatar(room, senderId)),
    );
    const nameColour = $derived(nameColourFor(senderId));
    // Keep this room's tags live for every message in it; the subscription is
    // shared (ref-counted) so this does not add a listener per message.
    $effect(() => acquirePowerLevelTags(room.roomId));
    // The sender's tag icon, shown only when the room defines its own tags
    // (the defaults carry no icons anyway). Cached per room by the store.
    const senderTagIcon = $derived.by((): PowerLevelTag | null => {
        void roomsState.roomsTick;
        const info = effectiveRoomTags(room.roomId);
        if (!info.custom) return null;
        const resolved = tagForPowerLevel(
            info.tags,
            getUserPowerLevel(room, senderId),
        );
        return resolved?.tag.icon ? resolved.tag : null;
    });
    const timestamp = $derived(event.getTs());
    const content = $derived.by(() => {
        reactionTick;
        // A live MatrixEvent mutates IN PLACE when it decrypts (same reference),
        // so depend on timelineTick — bumped on MatrixEventEvent.Decrypted — or
        // the encrypted envelope's (empty) content sticks after decryption.
        void messagesState.timelineTick;
        // displayContent, not getContent(): an applied edit that is still
        // encrypted (or failed to decrypt) leaves getContent() empty.
        if (awaitingHiddenEdit) {
            // Our own placeholder shows the real content still being sent.
            const real =
                pendingLookup(event.getId() ?? "") ??
                pendingLookup(event.getTxnId() ?? "");
            if (real && typeof real === "object")
                return real as ReturnType<typeof displayContent>;
        }
        return displayContent(event);
    });
    // Likewise tick-dependent: getType() flips "m.room.encrypted" → the cleartext
    // type on decryption without changing the object reference, so a plain
    // $derived(event.getType()) would keep the UTD placeholder up forever.
    const eventType = $derived(
        (void messagesState.timelineTick, event.getType()),
    );

    // MSC4553 forward: `content` above is already the forwarded original
    // (displayContent); this is the attribution drawn around it. All of it is
    // the forwarder's claim, so names resolve from rooms we can see when we
    // can, and the claimed room name is only a fallback.
    const forward = $derived.by(() => {
        reactionTick;
        void messagesState.timelineTick;
        if (event.isRedacted()) return null;
        return readForward(event.getOriginalContent(), eventType);
    });
    function knownUserName(userId: string, roomId?: string): string {
        if (room.getMember(userId)) return getMemberName(room, userId);
        const source = roomId ? getRoom(roomId) : null;
        if (source?.getMember(userId)) return getMemberName(source, userId);
        return userId;
    }
    const forwardSenderName = $derived(
        forward?.sender
            ? (void roomsState.roomsTick,
              knownUserName(forward.sender, forward.roomId))
            : null,
    );
    const forwardRoomName = $derived.by(() => {
        if (!forward) return null;
        void roomsState.roomsTick;
        const joined = forward.roomId ? getRoom(forward.roomId) : null;
        return joined ? getRoomDisplayName(joined) : (forward.roomName ?? null);
    });
    const forwardLink = $derived.by(() => {
        if (!forward?.roomId || !forward.eventId) return null;
        const servers = forward.roomId.split(":").slice(1).join(":");
        const target = parseMatrixLink(
            forwardEventPermalink(
                forward.roomId,
                forward.eventId,
                servers ? [servers] : [],
            ),
        );
        return target && target.kind !== "user" ? target : null;
    });
    // An emote's actor: never the forwarder (MSC4553).
    const emoteActor = $derived(
        forward
            ? (forwardSenderName ?? t("messageItem.forwardedEmoteActor"))
            : displayName,
    );

    // The event's own msgtype, for plugins and anything that acts on the event.
    const eventMsgtype = $derived(
        typeof content?.msgtype === "string" ? content.msgtype : "",
    );
    // What it renders as: an SVG sent as m.file shows as an image.
    const msgtype = $derived(
        displayMsgtype(
            eventMsgtype,
            (content?.info as { mimetype?: unknown } | undefined)?.mimetype,
            content?.filename ?? content?.body,
        ),
    );

    // An encrypted envelope nobody has decided yet (a cached replay before the
    // background decryption pass reaches it, or an attempt in flight) is NOT a
    // failure. It gets a neutral row; the missing-keys copy is reserved for
    // events whose decryption actually failed.
    const decryptionPending = $derived.by(() => {
        void messagesState.timelineTick;
        // Rooms tick too: a cached-only room stops being cached when sync
        // publishes the live rooms, which changes the answer below.
        void roomsState.roomsTick;
        if (!isDecryptionPending(eventType, event.decryptionFailureReason))
            return false;
        // Only promise progress where something will actually attempt it: an
        // attempt already in flight, or a cached room whose background pass is
        // still coming. A live event that nobody is decrypting (crypto never
        // started) keeps the UTD copy instead of an eternal spinner.
        return event.isBeingDecrypted() || isRoomCachedOnly(room.roomId);
    });

    // Still encrypted, or failed to decrypt: a failure swaps in an
    // m.room.message stand-in (msgtype m.bad.encrypted) whose body is the
    // SDK's raw "** Unable to decrypt **" text, so the type alone misses it.
    const isUtd = $derived(
        eventType === "m.room.encrypted" ||
            (void messagesState.timelineTick, event.isDecryptionFailure()),
    );

    let stickerSurfaceEl: HTMLElement | undefined = $state();
    let stickersHidden = $state(false);
    const canReceiveStickers = $derived(
        !isFailed &&
            !isPending &&
            !isUtd &&
            !decryptionPending &&
            !!eventId &&
            !eventId.startsWith("~"),
    );
    const attachedStickers = $derived.by(() => {
        void reactionTick;
        void messagesState.timelineTick;
        if (!canReceiveStickers) return [];
        return filterHiddenStickers(
            getStickerAttachments(room, eventId),
            hiddenStickerSenderIds(),
        );
    });
    $effect(() => {
        if (attachedStickers.length === 0) stickersHidden = false;
    });
    $effect(() => {
        const currentRoom = room;
        const currentId = eventId;
        if (!canReceiveStickers) return;
        return untrack(() => hydrateStickerAttachments(currentRoom, currentId));
    });
    $effect(() => {
        const currentRoom = room;
        const currentEvent = event;
        if (isPending || isFailed) return;
        return untrack(() => hydrateNewestEdit(currentRoom, currentEvent));
    });
    const isStickerDropTarget = $derived(
        stickerDragState.active?.hoveredEventId === eventId,
    );

    // Gate for Edit action: your own m.text messages, plus the caption of your
    // own captioned media (MSC2530), can be edited in the composer. Needs a
    // composer to edit in (`onStartEdit`).
    const canEditMessage = $derived(
        !!onStartEdit &&
            isOwnMessage &&
            eventType === "m.room.message" &&
            !forward &&
            isEditableContent(content),
    );

    // Swipe reveal icon: "none" | "reply" | "edit" (depends on canEditMessage).
    const swipeRevealIcon = $derived(
        resolveSwipeAction(swipeStageNow, canEditMessage),
    );

    // UTD body copy, refined by the decryption-failure reason: a deliberate
    // key-withhold reads differently from transient key-lag. Tick-bound for the
    // same reason as eventType — the reason lands on the same object when the
    // Decrypted event fires and bumps timelineTick.
    const utdText = $derived(
        (void messagesState.timelineTick,
        utdPlaceholderText(event.decryptionFailureReason)),
    );
    const utdRequestable = $derived(
        (void messagesState.timelineTick,
        canRequestRoomKeys(event.decryptionFailureReason)),
    );
    // "Request keys" on a UTD row: idle, sending, or sent (stays sent, so a
    // second click can't pile up requests; the row unlocks if an answer comes).
    let keyRequest = $state<"idle" | "sending" | "sent">("idle");

    async function onRequestKeys(): Promise<void> {
        if (keyRequest !== "idle") return;
        keyRequest = "sending";
        try {
            await requestRoomKeys(event);
        } finally {
            keyRequest = "sent";
        }
    }

    // Whether this room has encryption switched on. Tick-bound because the Room
    // mutates in place when the m.room.encryption state event lands.
    const roomEncrypted = $derived(
        (void roomsState.roomsTick, isRoomEncrypted(room)),
    );

    // Per-message E2EE shield. getEncryptionInfoForEvent is ASYNC, so this
    // cannot be a $derived — it's $state written from an $effect. The effect
    // re-runs on timelineTick (an event decrypting late gets a shield it did
    // not have) and on securityTick (verifying a device changes the shield on
    // every message that device sent; crypto.ts drops its memo on the same
    // events). The SDK call is untracked per project law: an SDK call inside a
    // tracked effect can register listener reads as dependencies and blow the
    // effect depth.
    let shield = $state<ShieldView | null>(null);
    // The last shield inputs we actually fetched for. Plain `let`, NOT $state:
    // like `lastThreadSummary` below, a memo cell written from inside a tracked
    // scope must stay invisible to the reactivity graph. Component scope, not
    // module scope — one row's verdict must never leak into another row.
    let lastShieldKey: string | null = null;
    $effect(() => {
        void messagesState.timelineTick;
        const tick = securityState.securityTick;
        const encrypted = roomEncrypted;
        const id = eventId;

        if (!encrypted) {
            // Assigning the same primitive is already a no-op for $state
            // (referential equality), so this costs nothing on repeat ticks —
            // and reading `shield` here would make the effect depend on it.
            shield = null;
            // A room can be switched ON: forget the key so the next encrypted
            // pass refetches rather than trusting a pre-encryption verdict.
            lastShieldKey = null;
            return;
        }

        // timelineTick is bumped for EVERY timeline event and every decryption
        // anywhere in the app, and there is one of these effects per rendered row.
        // getEventShield deliberately does not memoize null results or local
        // echoes, so an unguarded call re-hits the crypto layer per row per event.
        // Skip when nothing that can move THIS row's shield has changed; the tick
        // dependencies above stay exactly as they were.
        const key = shieldRefreshKey({
            eventId: id,
            eventType,
            status: event.status,
            securityTick: tick,
        });
        if (key === lastShieldKey) return;
        lastShieldKey = key;

        let cancelled = false;
        let settled = false;
        untrack(() => {
            void getEventShield(event)
                .then((info) => {
                    settled = true;
                    // A late resolution must not overwrite a newer row's state.
                    if (cancelled || event.getId() !== id) return;
                    const next = shieldViewForEvent({
                        roomEncrypted: true,
                        info,
                        nameOf: (userId) => {
                            const name = room?.getMember(userId)?.name;
                            return name && name !== userId
                                ? `${name} (${userId})`
                                : userId;
                        },
                    });
                    // shieldViewForEvent mints a fresh object every call, so an
                    // unconditional assign would dirty this row on EVERY
                    // timelineTick — i.e. every row in the timeline re-renders
                    // on every sync. Only write when the value actually moved.
                    if (!sameShield(shield, next)) shield = next;
                })
                .catch(() => {
                    settled = true;
                    if (!cancelled) shield = null;
                    // A failed fetch must be retryable on the next real change.
                    lastShieldKey = null;
                });
        });
        return () => {
            cancelled = true;
            // This teardown runs before every RE-RUN, not just on destroy. A
            // tick landing mid-flight therefore cancels a fetch that was still
            // going to produce this row's verdict — and with the key gate above
            // the re-run would decline to retry, leaving the shield silently
            // absent. Only remember a key whose fetch actually got to settle.
            if (!settled) lastShieldKey = null;
        };
    });

    // --- Mobile action overflow ("⋯ More") sheet ---
    // Extracted so the desktop pin button and the mobile sheet run the same
    // toggle rather than diverging copies.
    async function togglePin() {
        if (pinning) return;
        pinning = true;
        const wasPinned = isPinned;
        try {
            if (wasPinned) await unpinMessage(room, eventId);
            else await pinMessage(room, eventId);
        } catch (e) {
            console.error("Failed to update pinned messages", e);
            showErrorToast(
                policyErrorText(e) ??
                    (wasPinned
                        ? t("messageItem.failedToUnpinMessage")
                        : t("messageItem.failedToPinMessage")),
            );
        } finally {
            pinning = false;
        }
    }

    let showActionsSheet = $state(false);
    // Bound to the touch-only, trigger-less Report/Redact instances so the
    // sheet can open their dialogs (which live inside those components).
    let reportComp = $state<{ show: () => void } | undefined>(undefined);
    let redactComp = $state<{ show: () => void } | undefined>(undefined);

    // Plugin-contributed message actions for THIS message, filtered by each
    // action's `when` gate. Additive — never replaces a core action.
    const pluginActionViews = $derived.by(() => {
        void pluginRegistry.tick;
        return pluginMessageActions(pluginRegistry.messageActions, {
            roomId: room.roomId,
            eventId,
            msgtype: eventMsgtype,
        });
    });

    // Text a plugin shows under a voice message (a transcript).
    const pluginAnnotation = $derived.by(() => {
        void pluginRegistry.tick;
        return collectAnnotation(pluginRegistry.annotators, {
            roomId: room.roomId,
            eventId,
            msgtype: eventMsgtype,
        });
    });

    // Additive plugin decorations for THIS message (badges/tooltips overlaid
    // on the row). Never touches body rendering (interop rule).
    const decorations = $derived.by(() => {
        void pluginRegistry.tick;
        return collectDecorations(pluginRegistry.decorators, {
            roomId: room.roomId,
            eventId,
            senderId,
        });
    });

    function toggleMoreMenu() {
        if (showMoreMenu) {
            closeModal();
            return;
        }
        menuPoint = null;
        menuTargetRows = [];
        slotToken = openModal("message-actions", () => {
            showMoreMenu = false;
        });
        showMoreMenu = true;
    }

    function openActionsSheet() {
        // Claim the single modal slot so opening the sheet closes any other
        // open modal, and Escape/handover route back through closeModal.
        slotToken = openModal("message-actions", () => {
            showActionsSheet = false;
        });
        showActionsSheet = true;
    }

    function openViewSourceDialog() {
        slotToken = openModal("view-source", () => {
            showViewSourceDialog = false;
        });
        showViewSourceDialog = true;
    }

    function openEditHistoryDialog() {
        slotToken = openModal("edit-history", () => {
            showEditHistory = false;
        });
        showEditHistory = true;
    }

    // The "(edited)" label is a button inside the message row; stop the click
    // so the row's tap gesture (select / double-tap) does not also fire.
    function onEditedLabelClick(e: MouseEvent) {
        e.stopPropagation();
        openEditHistoryDialog();
    }

    function openReactionsViewer() {
        slotToken = openModal("reactions-viewer", () => {
            showReactionsViewer = false;
        });
        showReactionsViewer = true;
    }

    async function copyMessageText() {
        try {
            await navigator.clipboard.writeText(copyableText);
            showToast(t("messageActionsMenu.textCopied"), { tone: "accent" });
        } catch {
            showErrorToast(t("messageActionsMenu.couldnTCopyText"));
        }
    }

    // Report/redact/delete live in the hover action bar on desktop, which is
    // only mounted while the row is hovered, focused or pinned. A native menu
    // pick can land after the pointer has left, so mount it before driving it.
    async function mountBarThen(run: () => void) {
        rowHovered = true;
        await tick();
        run();
    }

    function handleActionChoose(key: MessageActionKey) {
        // The sheet has already released the modal slot (it closes before
        // choosing), so report/redact are free to claim it via show().
        switch (key) {
            case "react":
                emojiPickerBelow =
                    (rootEl?.getBoundingClientRect().top ?? 400) < 400;
                openReactionPicker();
                break;
            case "reply":
                onReply(event);
                break;
            case "forward":
                openForwardDialog();
                break;
            case "copy-text":
                copyMessageText();
                break;
            case "view-source":
                openViewSourceDialog();
                break;
            case "view-edit-history":
                openEditHistoryDialog();
                break;
            case "view-reactions":
                openReactionsViewer();
                break;
            case "thread":
                onOpenThread?.(threadRootId);
                break;
            case "edit":
                onStartEdit?.(event);
                break;
            case "pin":
                togglePin();
                break;
            case "copy-link":
                copyMessageLink();
                break;
            case "mark-unread":
                void markUnreadFromHere();
                break;
            case "report":
                mountBarThen(() => reportComp?.show());
                break;
            case "redact":
                mountBarThen(() => redactComp?.show());
                break;
            case "delete":
                // The touch sheet has already confirmed; desktop confirms in
                // the action bar, like its own delete button.
                if (!interfaceState.isTouchscreen) {
                    mountBarThen(() => (confirmingDelete = true));
                    break;
                }
                deleteMessage(room.roomId, eventId).catch((err) => {
                    console.error("[MessageItem] delete failed", err);
                    showErrorToast(
                        policyErrorText(err) ??
                            t("messageItem.couldnTDeleteTheMessage"),
                    );
                });
                break;
        }
    }

    // Recently used emoji as one-click reactions: a few in the desktop hover
    // bar (settingsState.quickReactionCount, 0 = off), more in the right-click
    // menu. Using one does not reorder the list, so a button never moves
    // under the pointer.
    const canQuickReact = $derived(
        mayReact && eventId.startsWith("$") && !isFailed,
    );
    // The touch sheet's row of recent emoji, as Discord has it.
    const SHEET_QUICK_REACTIONS = 5;
    const sheetQuickReactions = $derived(
        canQuickReact && interfaceState.isTouchscreen
            ? recentEmojiState.items.slice(0, SHEET_QUICK_REACTIONS)
            : [],
    );
    const hoverQuickReactions = $derived(
        canQuickReact && !interfaceState.isTouchscreen
            ? recentEmojiState.items.slice(0, settingsState.quickReactionCount)
            : [],
    );

    /** Picker selections close the picker at once; the reaction shows greyed
     *  out in the chips while it sends, and a failure rolls back with a toast. */
    function pickReaction(send: () => Promise<void>) {
        closeModal();
        send().catch((err) => {
            console.error("[MessageItem] reaction failed", err);
            showErrorToast(
                policyErrorText(err) ?? t("messageItem.couldnTAddReaction"),
            );
        });
    }

    function quickReact(item: RecentEmoji) {
        const send =
            item.kind === "unicode"
                ? sendReaction(room.roomId, eventId, item.emoji)
                : sendReaction(room.roomId, eventId, item.url, item.shortcode);
        send.catch((err) => {
            console.error("[MessageItem] quick reaction failed", err);
            showErrorToast(
                policyErrorText(err) ?? t("messageItem.couldnTAddReaction"),
            );
        });
    }

    // Native right-click: hand the native menu this row's actions (plugin
    // actions before the destructive rows) and run whichever one is picked.
    // Web/PWA (no Electron bridge): Zam's options menu at the pointer, in
    // place of the browser's. Selection, links, media, fields and Shift keep
    // the browser's menu (messageContextMenu.ts). Desktop opens Zam's menu
    // too; right-clicking again while it is open (on it or outside it) shows
    // the native one. The nativeMessageMenuOnDesktop debug setting skips
    // Zam's menu there.
    /** True when Zam's menu opened (and the browser's was suppressed). */
    function openWebMessageMenu(e: MouseEvent): boolean {
        const target = classifyContextTarget(e.target);
        const hasSelection = hasTextSelection(window.getSelection());
        const desktop = !!window.desktop?.contextMenu;
        if (
            !shouldOpenWebMessageMenu({
                shiftKey: e.shiftKey,
                hasSelection,
                desktop,
                ...target,
            })
        )
            return false;
        e.preventDefault();
        menuTargetRows = desktop ? contextTargetRows(e.target) : [];
        menuPoint = { x: e.clientX, y: e.clientY };
        slotToken = openModal("message-actions", () => {
            showMoreMenu = false;
        });
        showMoreMenu = true;
        return true;
    }

    /** Link and image actions for what a desktop right-click landed on. */
    function contextTargetRows(target: EventTarget | null): ContextTargetRow[] {
        const rows: ContextTargetRow[] = [];
        const href = linkHrefOf(target);
        const anchor =
            target instanceof Element
                ? target.closest<HTMLElement>("a[href]")
                : null;
        if (href && anchor) {
            rows.push(
                {
                    key: "open-link",
                    label: t("messageActionsMenu.openLink"),
                    icon: ExternalLink,
                    // As a left-click would: in-app links route here, the
                    // rest open in the browser.
                    run: () => anchor.click(),
                },
                {
                    key: "copy-link-address",
                    label: t("messageActionsMenu.copyLinkAddress"),
                    icon: LinkIcon,
                    run: () => void copyLinkAddress(href),
                },
            );
        }
        if (target instanceof HTMLImageElement) {
            const img = target;
            rows.push(
                {
                    key: "copy-image",
                    label: t("messageActionsMenu.copyImage"),
                    icon: CopyIcon,
                    run: () => {
                        copyContextImage(img).catch((err) => {
                            console.error("Failed to copy image", err);
                            showErrorToast(
                                t("messageActionsMenu.couldnTCopyImage"),
                            );
                        });
                    },
                },
                {
                    key: "save-image",
                    label: t("messageActionsMenu.saveImage"),
                    icon: Download,
                    run: () => saveContextImage(img),
                },
            );
        }
        return rows;
    }

    /** Right-click on Zam's open menu (desktop): close it and let the
     *  native menu open with this message's actions. */
    function onMenuContextMenu() {
        if (!window.desktop?.contextMenu) return;
        closeModal();
        publishNativeMessageMenu(null);
    }

    let clearPublishedMenu: (() => void) | null = null;
    $effect(() => () => {
        clearPublishedMenu?.();
        clearPublishedMenu = null;
    });

    function onRowContextMenu(e: MouseEvent) {
        const desktopBridge = !!window.desktop?.contextMenu;
        // A touch long-press raises the browser's menu on some devices; the
        // actions sheet is the menu here. A touch-capable device with a mouse
        // right-click is not a touch, so on the web it falls through below.
        if (
            interfaceState.isTouchscreen &&
            (desktopBridge || !lastPointerWasMouse())
        ) {
            e.preventDefault();
            return;
        }
        // Right-click, or Ctrl+click (macOS): keyboard-invoked menus (no
        // button) keep the browser's menu.
        if (!desktopBridge) {
            if (e.button === 2 || e.ctrlKey) openWebMessageMenu(e);
            return;
        }
        if (
            !settingsState.nativeMessageMenuOnDesktop &&
            !takeMenuRightDismiss() &&
            (e.button === 2 || e.ctrlKey) &&
            openWebMessageMenu(e)
        )
            return;
        publishNativeMessageMenu(e.target);
    }

    /** Offer this row's actions to the native menu the current right-click
     *  opens. `target`: what was clicked, for a link's own address. */
    function publishNativeMessageMenu(target: EventTarget | null) {
        // Taken now, so the indexes in the submenu's keys still point at the
        // same entries when the pick comes back.
        const recents = canQuickReact
            ? recentEmojiState.items.slice(0, CONTEXT_MENU_RECENT_LIMIT)
            : [];
        const quickRows = quickReactionMenuRows(recents);
        const toItems = (r: MessageActionRow): DesktopMenuItem[] => {
            const item: DesktopMenuItem = {
                key: r.key,
                label: r.label,
                danger: r.danger,
            };
            if (r.key !== "react" || quickRows.length === 0) return [item];
            return [
                item,
                {
                    // A shell without submenu support shows this as a plain
                    // item; picking it opens the picker.
                    key: "quick-react",
                    label: t("messageItem.quickReact"),
                    submenu: quickRows,
                },
            ];
        };
        // Right-clicking a link offers its address first, so "Copy link" is
        // never ambiguous between the link and this message's permalink.
        const href = linkHrefOf(target);
        const linkRows: DesktopMenuItem[] = href
            ? [
                  {
                      key: "copy-link-address",
                      label: t("messageActionsMenu.copyLinkAddress"),
                  },
              ]
            : [];
        clearPublishedMenu?.();
        clearPublishedMenu = publishMessageMenu(
            [
                ...linkRows,
                ...overflowRows.filter((r) => !r.danger).flatMap(toItems),
                ...pluginActionViews.map((v) => ({
                    key: `plugin:${v.key}`,
                    label: v.label,
                })),
                ...overflowRows.filter((r) => r.danger).flatMap(toItems),
            ],
            (key) => {
                if (key === "copy-link-address") {
                    if (href) void copyLinkAddress(href);
                    return;
                }
                const quick = quickReactionFromKey(recents, key);
                if (quick) quickReact(quick);
                else if (key === "quick-react") handleActionChoose("react");
                else if (key.startsWith("plugin:"))
                    handlePluginAction(key.slice("plugin:".length));
                else handleActionChoose(key as MessageActionKey);
            },
        );
    }

    function handlePluginAction(key: string) {
        const view = pluginActionViews.find((v) => v.key === key);
        if (!view) return;
        try {
            const r = view.run();
            if (r && typeof r.then === "function")
                r.catch((err) =>
                    console.error("[zam] plugin message action threw", err),
                );
        } catch (err) {
            console.error("[zam] plugin message action threw", err);
        }
    }

    const isPoll = $derived(isPollStartEventType(eventType));
    const isFileOffer = $derived(isFileOfferEventType(eventType));
    // A text message that carries a game invite under Zam's key. Read from the
    // original content, and never from an edit: an edit cannot add or change it.
    const gameInvite = $derived(
        eventType === "m.room.message" &&
            event.getRelation()?.rel_type !== "m.replace"
            ? gameInviteOf(event.getOriginalContent())
            : null,
    );
    // A message that opens a room widget (moe.crafty.widget_launch): a
    // captioned image or text for other clients, plus an Open control here.
    // Read from the original content, like the game invite: an edit cannot
    // add or change it.
    const widgetLaunch = $derived(
        eventType === "m.room.message" &&
            event.getRelation()?.rel_type !== "m.replace" &&
            !event.isRedacted()
            ? parseWidgetLaunch(event.getOriginalContent())
            : null,
    );
    function launchWidget() {
        if (widgetLaunch) void openWidgetLaunch(room.roomId, widgetLaunch);
    }
    // A plugin's message renderer for this event (first registered wins).
    const pluginRenderer = $derived.by(() => {
        void pluginRegistry.tick;
        return findRenderer(
            pluginRegistry.messageRenderers.map((e) => e.value),
            eventType,
            eventMsgtype,
        );
    });
    // Remount a plugin's view only when the event's content really changes
    // (an edit), not on every reaction or receipt that re-runs `content`.
    const pluginRenderKey = $derived(
        pluginRenderer ? `${eventId}:${JSON.stringify(content ?? {})}` : "",
    );
    const isCallEvent = $derived(
        (void messagesState.timelineTick, isCallEventType(eventType)),
    );
    // In-room verification requests ride in as m.room.message; their plain-text
    // body claims this client can't do in-chat verification (it can), so they
    // get a card instead of the fallback text.
    const isVerificationRequest = $derived(
        isVerificationRequestMessage(eventType, msgtype),
    );

    // Whether the event's ORIGINAL content declared a reply relation. A rich-
    // reply fallback ("> quoted…" body / <mx-reply> block) can only legally
    // exist on a reply, so we strip it only when this is true. We read the
    // ORIGINAL content (not the edited getContent()) because an edit drops the
    // reply relation from getContent() while the fallback stays in the body.
    const isReply = $derived(
        (void messagesState.timelineTick,
        !!event.getOriginalContent()?.["m.relates_to"]?.["m.in_reply_to"]),
    );

    // Strip the Matrix rich-reply fallback ("> quoted…\n\n") from body via the
    // shared spec-v1.19 algorithm. Spec v1.13 removed the fallback; legacy
    // senders may still include it. We render the quote from the referenced
    // event, so the fallback is always redundant here.
    const body = $derived(() => {
        void content;
        if (awaitingHiddenEdit) {
            // Never the placeholder's "_": the real text of our own pending
            // send, or a muted ellipsis for a message still waiting for its edit.
            const text = content?.body;
            return typeof text === "string" && text && text !== "_"
                ? text
                : "…";
        }
        return editableBody(event);
    });

    // The original file name of an uploaded media event. Per MSC2530, when a
    // caption is present the file name lives in `filename` and `body` holds the
    // caption; otherwise `body` is the file name.
    const mediaFilename = $derived(
        (content?.filename as string | undefined) ??
            (content?.body as string | undefined) ??
            "",
    );
    // A media caption exists when `filename` is present and differs from `body`
    // (i.e. `body` is real caption text, not just the file name). We render it as
    // a normal message above the media rather than as a label on the media.
    // A gallery's body is its caption (no file name in it, no `filename`), so
    // it is a caption whenever it is non-empty, whatever hasMediaCaption says.
    const isGallery = $derived(isGalleryMsgtype(msgtype));
    const hasCaption = $derived(
        () =>
            hasMediaCaption(content) ||
            (isGallery &&
                typeof content?.body === "string" &&
                content.body.length > 0),
    );

    // Strip a leading <mx-reply> fallback from formatted_body so we don't
    // double-render the quote (we render it from the referenced event). Uses the
    // shared DOM-based strip — the old regex was evadable via mx-reply attrs.
    const formattedBody = $derived(() => {
        const raw = content?.formatted_body as string | undefined;
        if (!raw) return undefined;
        // Spec: formatted_body is only meaningful when the sender declared the
        // custom-HTML format. Otherwise fall through to the plain-body path.
        if (content?.format !== "org.matrix.custom.html") return undefined;
        return (isReply ? stripFormattedFallback(raw) : raw).trim();
    });

    // Replied-to event, if this is a reply
    const inReplyToId = $derived.by(() => {
        // Thread replies carry an m.in_reply_to that is only a DISPLAY fallback
        // (is_falling_back: true) pointing at the previous thread message, not a
        // genuine reply. Rendering it as a quote duplicates what the thread view
        // already shows, so suppress it. Genuine replies-within-a-thread
        // (is_falling_back false/absent) still get their quote.
        const original = event.getOriginalContent();
        // Per the threads spec, is_falling_back sits on m.relates_to itself
        // (a sibling of m.in_reply_to), NOT inside m.in_reply_to.
        const originalRel = original?.["m.relates_to"] as
            | {
                  rel_type?: string;
                  is_falling_back?: boolean;
                  "m.in_reply_to"?: { event_id?: string };
              }
            | undefined;
        if (
            originalRel?.rel_type === "m.thread" &&
            originalRel?.is_falling_back === true
        )
            return undefined;

        const fromContent =
            content?.["m.relates_to"]?.["m.in_reply_to"]?.event_id;
        if (fromContent) return fromContent as string;
        // Edits send m.new_content without m.relates_to, so after an m.replace
        // getContent() drops the reply relation. Fall back to the original
        // event content so edited replies still render their quoted message.
        return original?.["m.relates_to"]?.["m.in_reply_to"]?.event_id as
            string | undefined;
    });
    // Finding the parent is a linear scan of the loaded timeline chunk, and this
    // derived re-runs on every timelineTick for every reply on screen. A resolved
    // target cannot change (same MatrixEvent reference; edits and redactions mutate
    // it in place), so search only while we do not have one — the same
    // resolve-once shape `fetchedReplyTarget` below already uses. Plain `let`, not
    // $state: a memo cell written inside a $derived must stay out of the graph.
    let cachedReplyTarget: CachedReplyTarget<MatrixEvent> | null = null;
    const timelineReplyTarget = $derived.by(() => {
        void messagesState.timelineTick;
        if (!inReplyToId) return null;
        if (shouldRescanReplyTarget(cachedReplyTarget, inReplyToId)) {
            cachedReplyTarget = {
                id: inReplyToId,
                target: findEventById(room, inReplyToId) ?? null,
            };
        }
        return cachedReplyTarget?.target ?? null;
    });
    // Parents outside the loaded timeline window are fetched individually —
    // modern clients (gomuks & friends) omit the legacy "> quote" fallback,
    // so without this their replies render "Original message not loaded".
    let fetchedReplyTarget = $state<MatrixEvent | null>(null);
    $effect(() => {
        const id = inReplyToId;
        if (!id || timelineReplyTarget) {
            fetchedReplyTarget = null;
            return;
        }
        let cancelled = false;
        fetchSingleEvent(room.roomId, id)
            .then((ev) => {
                if (!cancelled) fetchedReplyTarget = ev;
            })
            .catch((err) => {
                if (!cancelled) fetchedReplyTarget = null;
                console.error("Failed to fetch reply target:", err);
            });
        return () => {
            cancelled = true;
        };
    });
    const replyTarget = $derived(timelineReplyTarget ?? fetchedReplyTarget);
    const replyTargetSender = $derived(
        replyTarget
            ? (void roomsState.roomsTick,
              getMemberName(room, replyTarget.getSender() ?? ""))
            : null,
    );
    const replyTargetBody = $derived.by(() => {
        // Depend on timelineTick: an encrypted target arrives as m.room.encrypted
        // (no body) and decrypts later IN PLACE on the same MatrixEvent reference,
        // which does not change replyTarget's identity. Decryption bumps
        // timelineTick (crypto.ts), so reading it here re-derives the body then —
        // without it the row stays on the "unavailable" fallback until a reload.
        void messagesState.timelineTick;
        // An edit of the target bumps only this one.
        void reactionTick;
        if (!replyTarget) return null;
        // Parents with no text of their own get a type placeholder instead of
        // falling through to "Original message unavailable".
        return (
            hiddenSenderText(replyTarget.getSender()) ??
            eventPreviewText(replyTarget)
        );
    });
    const replyTargetParts = $derived(
        splitInlineEmotes(
            replyTargetBody ?? "",
            replyTarget && displayContent(replyTarget).formatted_body,
        ),
    );

    // Sticker URL
    const stickerHttpUrl = $derived(() => {
        if (eventType !== "m.sticker" || mediaHidden) return null;
        return mxcToHttp(content?.url as string);
    });

    // Whether this uploaded image is a GIF (eligible for favouriting)
    const isGif = $derived(
        msgtype === "m.image" &&
            // Clients differ on casing and on whether the name is in
            // `filename` or only `body`, so check every spelling.
            ((
                (content?.info as { mimetype?: string } | undefined)
                    ?.mimetype ?? ""
            )
                .trim()
                .toLowerCase() === "image/gif" ||
                [mediaFilename, content?.body as string | undefined].some((n) =>
                    (n ?? "").trim().toLowerCase().endsWith(".gif"),
                )),
    );

    // Whether this uploaded image is a WebP. The "send GIFs as animated WebP"
    // setting turns a GIF into one, named *.webp, so it can still be starred.
    const isWebp = $derived(
        msgtype === "m.image" &&
            ((
                (content?.info as { mimetype?: string } | undefined)
                    ?.mimetype ?? ""
            )
                .trim()
                .toLowerCase() === "image/webp" ||
                [mediaFilename, content?.body as string | undefined].some((n) =>
                    (n ?? "").trim().toLowerCase().endsWith(".webp"),
                )),
    );
    // Whether this image can be starred as a favourite GIF.
    const canFavouriteImage = $derived(isGif || isWebp);

    // Whether this image is an SVG (a vector, see utils/attachmentMime).
    const isSvgImage = $derived(
        msgtype === "m.image" &&
            isSvg(
                (content?.info as { mimetype?: string } | undefined)?.mimetype,
                mediaFilename || (content?.body as string | undefined),
            ),
    );
    const imageMime = $derived(
        msgtype === "m.image"
            ? imageMimeHint(
                  (content?.info as { mimetype?: string } | undefined)
                      ?.mimetype,
                  mediaFilename || (content?.body as string | undefined),
              )
            : undefined,
    );

    // Over the image size or pixel limit (utils/oversizedImage, debug
    // settings): the tile is a download card and the original is fetched only
    // if "Open anyway" is clicked. Declared by the event, or found out when a
    // tile download (or a HEAD request) runs past the size limit. An SVG's
    // pixel size is only a hint, so only its file size counts.
    let oversizeFound = $state(false);
    // The card's thumbnail failed (a server may not thumbnail an image this
    // big): the card shows without it.
    let oversizedThumbFailed = $state(false);
    $effect(() => {
        void mediaSizeKey;
        oversizeFound = false;
    });
    const oversizedTile = $derived.by(() => {
        if (msgtype !== "m.image") return false;
        if (oversizeFound) return true;
        const info = content?.info as { size?: unknown } | undefined;
        return isOversizedImage(
            isSvgImage ? { size: info?.size } : info,
            currentImageLimits(),
        );
    });

    // Image conversion.
    // In chat we show a server-scaled 800x600 thumbnail to save bandwidth, or a
    // small photo as it is (utils/serverThumb); any other full-resolution image
    // is only requested when opened in the lightbox.
    const imageFullUrl = $derived(() => {
        if (msgtype !== "m.image") return null;
        return mxcToHttp(content?.url as string);
    });
    const imageThumbUrl = $derived(() => {
        if (msgtype !== "m.image" || mediaHidden) return null;
        // An original too big to decode for a tile is not loaded until the
        // viewer is opened (utils/oversizedImage); the tile shows a stand-in.
        if (oversizedTile) return null;
        // GIFs, and anything flagged animated (MSC4230 / APNG), are served
        // full-res in chat so they keep animating; the server thumbnail would
        // (depending on homeserver) drop the animation.
        if (isGif || isAnimatedImageInfo(content?.info))
            return mxcToHttp(content?.url as string);
        // Homeservers generally can't thumbnail AVIF or JPEG XL, and SVGs
        // would be rasterized small, so ask for the original.
        if (
            shouldSkipServerThumbnail(
                (content?.info as { mimetype?: string } | undefined)?.mimetype,
                mediaFilename || (content?.body as string | undefined),
            )
        )
            return mxcToHttp(content?.url as string);
        if (originalBeatsServerThumb(content?.info))
            return mxcToHttp(content?.url as string);
        return (
            mxcToHttp(content?.url as string, 800, 600, "scale") ??
            mxcToHttp(content?.url as string)
        );
    });

    // An unencrypted tile that loads the original (a format the server can't
    // thumbnail, an animation) of an event that states no size: ask the
    // server for it, and swap in the download card if it is over the limit.
    // The <img> starts loading meanwhile; dropping it cancels that.
    $effect(() => {
        if (content?.file || oversizedTile || mediaHidden) return;
        const full = imageFullUrl();
        if (!full || imageThumbUrl() !== full) return;
        const size = (content?.info as { size?: unknown } | undefined)?.size;
        if (typeof size === "number" && size > 0) return;
        const limits = untrack(() => currentImageLimits());
        if (limits.maxBytes <= 0) return;
        let live = true;
        void getContentLength(full).then((length) => {
            if (live && length !== null && length > limits.maxBytes)
                oversizeFound = true;
        });
        return () => {
            live = false;
        };
    });

    // The download card's picture when there is no sender thumbnail: the
    // server's thumbnail, where it can make one for this format.
    const oversizedServerThumb = $derived.by(() => {
        if (!oversizedTile || content?.file) return null;
        if (
            shouldSkipServerThumbnail(
                (content?.info as { mimetype?: string } | undefined)?.mimetype,
                mediaFilename || (content?.body as string | undefined),
            )
        )
            return null;
        return mxcToHttp(content?.url as string, 800, 600, "scale");
    });

    // Reserved display box (px) for uploaded images/stickers, from the sender's
    // untrusted `info.w`/`info.h`. Rendered as the `<img>`'s width/height
    // attributes so the browser holds the exact space before the image loads —
    // otherwise it pops in from zero height and shoves the timeline on scroll.
    // Until the image loads the ratio is set as a style too (here and in
    // cancelOffscreenImage): WebKit ignores the attributes while there is no src
    // (waiting for its download, or cancelled off screen). A loaded image uses
    // its own ratio, as the sender's numbers can be wrong.
    // Fall back to `info.thumbnail_info.w/h`: bridges (e.g. OOYE) frequently omit
    // top-level dims but still populate the thumbnail's, and the thumbnail shares
    // the original's aspect ratio. Bounds mirror the CSS caps: images
    // max-w-lg/max-h-96 (512×384), stickers max-w-48/max-h-48 (192×192). Null
    // when no dims are present → the markup falls back to the old CSS-only bounds.
    // With none, the size it loaded at earlier this session, so a row the
    // timeline mounts again (row windowing) doesn't start at 0×0 and grow.
    const mediaSizeKey = $derived(
        ((content?.url ?? (content?.file as any)?.url) as string | undefined) ??
            null,
    );
    const learnedSize = $derived(learnedMediaSize(mediaSizeKey));
    // A few-hundred-byte preview of the image kept from an earlier load
    // (utils/mediaPreview), shown blurred until the image itself is ready.
    const cachedPreview = $derived(
        msgtype === "m.image" && !isSvgImage
            ? (mediaPreviewUrl(learnedMediaPreview(mediaSizeKey)) ?? undefined)
            : undefined,
    );
    /** onload for an image tile: keep a preview of it for next time, or an SVG
     *  itself, which is slow to load again (utils/parsedSvgCache). */
    function keepImagePreview(e: Event): void {
        if (isSvgImage) {
            keepParsedSvg(e.currentTarget as HTMLImageElement);
            return;
        }
        rememberImagePreview(mediaSizeKey, e.currentTarget as HTMLImageElement);
    }
    /** onload for a sticker that is an SVG: as keepImagePreview. */
    function keepSvgSticker(e: Event): void {
        const info = content?.info as { mimetype?: string } | undefined;
        if (isSvg(info?.mimetype, content?.body as string | undefined))
            keepParsedSvg(e.currentTarget as HTMLImageElement);
    }
    const imgInfoW = $derived(
        (content?.info as any)?.w ??
            (content?.info as any)?.thumbnail_info?.w ??
            learnedSize?.width,
    );
    const imgInfoH = $derived(
        (content?.info as any)?.h ??
            (content?.info as any)?.thumbnail_info?.h ??
            learnedSize?.height,
    );
    // An SVG's declared size is only a hint, so it is fitted up as well as down
    // (a 16×16 icon fills the tile). With no declared size, the tile is a
    // 384px-wide image until the file loads and its ratio is learned.
    const imageBox = $derived(
        isSvgImage
            ? vectorMediaBox(imgInfoW, imgInfoH, 512, 384)
            : reservedMediaBox(imgInfoW, imgInfoH, 512, 384),
    );
    const stickerBox = $derived(reservedMediaBox(imgInfoW, imgInfoH, 192, 192));
    const blurhashUrl = $derived(
        msgtype === "m.image" && !isSvgImage && !mediaHidden
            ? blurhashStandIn(content?.info, imgInfoW, imgInfoH)
            : null,
    );
    // What the tile shows before anything has arrived. The kept copy first: it
    // is made from the picture itself.
    const lowestStandIn = $derived(cachedPreview ?? blurhashUrl);

    // Encrypted image: decrypt on mount when content.file is present
    let encryptedImageThumbUrl = $state<string | null>(null);
    let encryptedImageFullUrl = $state<string | null>(null);
    let imageDecrypting = $state(false);
    // Why the encrypted image could not be loaded, when it could not.
    let imageDecryptFailure = $state<MediaFailure | null>(null);
    // Bumped by the Retry button on a failed encrypted image; the decrypt
    // effect reads it, so it runs again from the download.
    let imageDecryptAttempt = $state(0);
    let imageProgress = $state<DownloadProgress | null>(null);
    const imageFraction = $derived(rimFraction(imageProgress));
    // A large encrypted image paints onto the tile's canvas (and the
    // lightbox's, if it is opened) while it downloads (see
    // progressiveImage.ts). Once the file is verified and its tile is cut, the
    // real <img> takes over; the canvas stays over it until it can be painted.
    const imagePreview = createFrameRelay();
    let imagePreviewing = $state(false);
    // The size in learnedMediaSize came from a partial picture, which was not
    // checked yet: the loaded tile puts it right.
    let sizeFromPreview = false;
    // Set while the tile shows a kept copy (decryptedImageCache.ts) and the
    // original hasn't been decrypted again: opening the viewer starts that.
    let requestFullImage: (() => void) | null = null;

    // Image/sticker media 401s when the media service worker isn't authenticating
    // it (notably a hard reload, which leaves the page uncontrolled). createMediaRetry
    // re-fetches with the token and swaps to a blob URL so it heals without a
    // manual reload. A message is image XOR sticker, so one src is null and a
    // single instance covers both. See mediaAuth.svelte.
    // An unencrypted JPEG XL tile loads the original (servers can't thumbnail
    // it), and Chromium decodes every frame of an animated one at full canvas
    // size on each loop: several times the CPU of the same animation as WebP.
    // Show a tile-sized copy instead (animated WebP for an animation, see
    // utils/tileImage), as encrypted tiles get. The tile waits for it rather
    // than download the original twice; where the engine has no JXL decoder
    // nothing could be shrunk, so the original goes straight to the <img>.
    const jxlTileSource = $derived.by(() => {
        if (
            msgtype !== "m.image" ||
            content?.file ||
            oversizedTile ||
            mediaHidden
        )
            return null;
        const full = imageFullUrl();
        if (!full || imageThumbUrl() !== full) return null;
        const info = content?.info as { mimetype?: unknown } | undefined;
        return isJxlMedia(
            info?.mimetype,
            mediaFilename,
            content?.body as string | undefined,
        )
            ? full
            : null;
    });
    let jxlTileUrl = $state<string | null>(null);
    let jxlTilePending = $state(false);
    $effect(() => {
        const src = jxlTileSource;
        jxlTileUrl = null;
        jxlTilePending = !!src;
        if (!src) return;
        let live = true;
        let release = () => {};
        void (async () => {
            const url = (await hasNativeJxl())
                ? await shrunkMediaUrl(src, TILE_MAX_W, TILE_MAX_H)
                : null;
            if (!live) return;
            if (url) {
                release = holdMediaUrl(url);
                jxlTileUrl = url;
            }
            jxlTilePending = false;
        })();
        return () => {
            live = false;
            release();
        };
    });

    const mediaImgSrc = $derived.by(() => {
        if (mediaHidden) return null;
        if (encryptedImageThumbUrl) return encryptedImageThumbUrl;
        if (jxlTileSource) {
            return jxlTilePending ? null : (jxlTileUrl ?? jxlTileSource);
        }
        return imageThumbUrl() ?? stickerHttpUrl();
    });
    const mediaImgRetry = createMediaRetry(
        () => mediaImgSrc,
        () => imageMime,
    );

    /** A tile-sized copy of a decrypted image, or null when it is already
     *  small enough to be shown as is (see tileImage.ts). Cached by mxc. */
    async function tileCopyOf(
        original: Blob,
        key: string,
        signal: AbortSignal,
    ): Promise<Blob | null> {
        try {
            const small = await createTileImage(original, signal);
            if (small)
                cacheDecryptedImage(key, { blob: small, isOriginal: false });
            return small;
        } catch {
            return null;
        }
    }

    // Keyed on the encrypted file's primitive identity so forwarded messages
    // (where displayContent allocates a fresh object on every timelineTick)
    // do not tear down and re-decrypt the image or churn ObjectURLs.
    const encryptedImageKey = $derived.by(() => {
        if (msgtype !== "m.image" || mediaHidden) return null;
        const file = content?.file as EncryptedFile | undefined;
        return file?.url ? `${file.url}\0${file.iv ?? ""}` : null;
    });

    $effect(() => {
        if (encryptedImageKey === null) return;
        void imageDecryptAttempt;
        const snapshot = untrack(() => content);
        const file = snapshot?.file as EncryptedFile | undefined;
        if (!file) return;
        imageDecryptFailure = null;
        imageProgress = null;
        imagePreviewing = false;
        let tileUrl: string | null = null;
        // The full image, held from the shared decryptedBlobs cache for as long
        // as this tile shows it. The cache keeps it warm after this unmounts,
        // so the next view of the same file (lightbox, another room, the media
        // panel) reuses this decrypt instead of downloading it again.
        let full: HeldBlob | null = null;
        let cancelled = false;
        const abort = new AbortController();
        // Takes the partial pictures off the tile and the viewer. They were
        // never checked, so after a failure none may stay on screen.
        const dropPreview = () => {
            imagePreviewing = false;
            imagePreview.discard();
        };
        const cleanup = () => {
            cancelled = true;
            abort.abort();
            dropPreview();
            requestFullImage = null;
            full?.release();
            full = null;
            if (tileUrl) URL.revokeObjectURL(tileUrl);
            tileUrl = null;
            encryptedImageThumbUrl = null;
            encryptedImageFullUrl = null;
        };
        const info = snapshot?.info as
            { mimetype?: string; size?: number } | undefined;
        const effectiveMime =
            imageMimeHint(
                info?.mimetype,
                (snapshot?.filename as string | undefined) ??
                    (snapshot?.body as string | undefined),
            ) ?? info?.mimetype;
        const mime = effectiveMime?.split(";")[0].trim().toLowerCase();
        const httpUrl = mxcToHttp(file.url);
        const onProgress = (p: DownloadProgress) => {
            if (!cancelled) imageProgress = p;
        };

        // Over the image limits (utils/oversizedImage): the tile is a download
        // card and the original is decrypted only for the viewer. Tracked, so
        // a download found to be too big re-runs this in that mode.
        const oversized = oversizedTile;
        // A download nobody asked for (the tile's own) stops at the size
        // limit, whatever the event claims; one for the viewer does not.
        let viewerAsked = false;
        const tileByteCap = untrack(() => currentImageLimits().maxBytes);

        // Already decrypted in full (this file was shown before): use that.
        const heldFull = decryptedBlobs.get(file.url);
        if (heldFull) {
            full = heldFull;
            encryptedImageFullUrl = heldFull.url;
            if (oversized) {
                imageDecrypting = false;
                return cleanup;
            }
            const cachedTile = cachedDecryptedImage(file.url);
            if (cachedTile) {
                imageDecrypting = false;
                tileUrl = URL.createObjectURL(cachedTile.blob);
                encryptedImageThumbUrl = tileUrl;
            } else {
                // No tile was kept, so cut one from the held copy. Never paint
                // the full-size original in the tile meanwhile: it showed sharp,
                // then the low-res stand-in while the cut copy decoded, then the
                // copy (a visible full -> thumbnail -> full flicker). The
                // stand-in box stays up until the tile lands. A copy that is
                // already small enough reports null and is its own tile.
                imageDecrypting = true;
                void tileCopyOf(heldFull.blob, file.url, abort.signal).then(
                    (tile) => {
                        if (cancelled) return;
                        if (tile) {
                            tileUrl = URL.createObjectURL(tile);
                            encryptedImageThumbUrl = tileUrl;
                        } else {
                            encryptedImageThumbUrl = heldFull.url;
                        }
                        imageDecrypting = false;
                    },
                );
            }
            return cleanup;
        }

        // Only the tile copy is kept (the full image was let go): show it at
        // once and decrypt the full image again only when the viewer is opened.
        const cachedTile = cachedDecryptedImage(file.url);
        if (cachedTile) {
            tileUrl = URL.createObjectURL(cachedTile.blob);
            encryptedImageThumbUrl = tileUrl;
            imageDecrypting = false;
        } else {
            imageDecrypting = !oversized;
        }

        const plainDownload = () =>
            fetchDecryptedAttachment(file, effectiveMime, {
                expectedSize: info?.size,
                signal: abort.signal,
                onProgress,
                ...(!viewerAsked && tileByteCap > 0
                    ? { maxBytes: tileByteCap }
                    : {}),
            });
        // A prefix thumbnail (utils/thumbnailPrefix.ts): the tile shows the
        // decrypted prefix at once, then the rest of the file is fetched from
        // where the prefix ends and the tile is swapped for one cut from the
        // full image. A file over the tile's byte limit waits for the viewer
        // instead. Skipped when a kept tile exists, and null when the event has
        // no usable prefix (ordinary path).
        const prefixLen =
            cachedTile || oversized
                ? null
                : thumbnailPrefixLength(snapshot?.info);
        const prefixWaits =
            prefixLen !== null &&
            tileByteCap > 0 &&
            (typeof info?.size === "number" ? info.size : Infinity) >
                tileByteCap;
        let prefixBytes: Uint8Array | null = null;
        // Tile-only modes wait here until the viewer asks for the full image.
        // Set now, not once the prefix has arrived, so an early open is kept.
        const viewer =
            cachedTile || prefixWaits || oversized
                ? new Promise<void>(
                      (resolve) =>
                          (requestFullImage = () => {
                              viewerAsked = true;
                              resolve();
                          }),
                  )
                : null;
        const prefixReady: Promise<boolean> =
            prefixLen === null
                ? Promise.resolve(false)
                : fetchThumbnailPrefix(
                      (snapshot?.info ?? {}) as Record<string, unknown>,
                      prefixLen,
                      { signal: abort.signal },
                  )
                      .then(async (got) => {
                          if (!got || cancelled) return false;
                          // The resume takes only the shared prefix; the tile
                          // decodes the whole thumbnail, EOI included.
                          prefixBytes = got.prefix;
                          const blob = new Blob([got.thumb as BlobPart], {
                              type: "image/jpeg",
                          });
                          // Not kept in decryptedImageCache: it is the tile of
                          // the prefix, not of the file. The prefix itself is
                          // the fallback when it is already small enough.
                          const tile = await createTileImage(
                              blob,
                              abort.signal,
                          ).catch(() => null);
                          if (cancelled) return true;
                          tileUrl = URL.createObjectURL(tile ?? blob);
                          encryptedImageThumbUrl = tileUrl;
                          imageDecrypting = false;
                          return true;
                      })
                      .catch(() => false);
        // The tile is never drawn larger than this; an open viewer takes up to
        // the whole screen.
        const previewBox = () =>
            imageLightboxOpen ? null : { w: TILE_MAX_W, h: TILE_MAX_H };
        // One download serves the inline image, its tile and the viewer.
        const start: Promise<unknown> = prefixReady.then((ok) =>
            cachedTile || oversized || (ok && prefixWaits) ? viewer : null,
        );
        // Big images preview as they arrive when the browser can decode the
        // format incrementally; anything else, or any failure of that route,
        // takes the plain download-verify-show path.
        const load = async (): Promise<Blob> => {
            if (prefixBytes) {
                const held = prefixBytes;
                // Previewing the rest is only for the viewer: the tile already
                // shows the prefix, and a decode pass every 150 ms per image
                // in the timeline is wasted work.
                if (
                    viewerAsked &&
                    httpUrl &&
                    mime &&
                    (await canPreviewImage(mime))
                ) {
                    try {
                        return await loadImageProgressively(httpUrl, {
                            mimetype: mime,
                            decrypt: file,
                            prefix: held,
                            expectedSize: info?.size,
                            signal: abort.signal,
                            onProgress,
                            onPreview: (frame) => {
                                if (!cancelled) imagePreview.draw(frame);
                            },
                            previewBox,
                            // The tile comes from the same bytes.
                            holdCoarse: false,
                        });
                    } catch (err) {
                        if (abort.signal.aborted) throw err;
                        dropPreview();
                        imageProgress = null;
                    }
                }
                return fetchDecryptedAttachmentFromPrefix(
                    file,
                    held,
                    effectiveMime,
                    {
                        expectedSize: info?.size,
                        signal: abort.signal,
                        onProgress,
                    },
                );
            }
            if (
                httpUrl &&
                mime &&
                typeof info?.size === "number" &&
                info.size >= PROGRESSIVE_IMAGE_MIN_BYTES &&
                (await canPreviewImage(mime))
            ) {
                try {
                    return await loadImageProgressively(httpUrl, {
                        mimetype: mime,
                        decrypt: file,
                        expectedSize: info.size,
                        signal: abort.signal,
                        onProgress,
                        onPreview: (frame) => {
                            if (!cancelled) imagePreview.draw(frame);
                        },
                        previewBox,
                        // Only for a picture that is really up: a prefix
                        // thumbnail that failed to load is not.
                        holdCoarse:
                            !!cachedTile ||
                            (senderThumbSrc !== null &&
                                hasSharpSenderThumb(info)),
                    });
                } catch (err) {
                    if (abort.signal.aborted) throw err;
                    dropPreview();
                    imageProgress = null;
                }
            }
            return plainDownload();
        };
        start
            .then(load)
            .then(async (blob) => {
                if (cancelled) {
                    // Nothing shows it any more: keep it warm for the next view.
                    decryptedBlobs.cache(file.url, blob);
                    return;
                }
                const held = decryptedBlobs.hold(file.url, blob);
                full = held;
                encryptedImageFullUrl = held.url;
                // The kept tile (or an oversized image's stand-in) stays as
                // the tile; only the viewer needed this. A prefix tile is
                // replaced by one cut from the full image.
                if (cachedTile || oversized) {
                    imagePreview.release();
                    return;
                }
                const tile = await tileCopyOf(blob, file.url, abort.signal);
                if (cancelled) return;
                if (tileUrl) URL.revokeObjectURL(tileUrl);
                tileUrl = tile ? URL.createObjectURL(tile) : null;
                encryptedImageThumbUrl = tileUrl ?? held.url;
                imageDecrypting = false;
                // Otherwise the tile's own load does this (onImageTileLoad).
                if (!imagePreviewing) imagePreview.release();
            })
            .catch(async (err: unknown) => {
                if (cancelled) return;
                dropPreview();
                // Bigger than the limit after all: show the download card
                // (this effect re-runs in viewer-only mode).
                if (err instanceof DownloadSizeError && !viewerAsked) {
                    oversizeFound = true;
                    return;
                }
                // A kept tile (or stand-in) is still worth showing over an error.
                if (cachedTile || prefixBytes || oversized) return;
                console.warn("Failed to load encrypted image", err);
                const failure = await explainMediaFailure(
                    err,
                    file.url,
                    typeof info?.size === "number" ? info.size : null,
                );
                if (cancelled) return;
                imageDecrypting = false;
                imageDecryptFailure = failure;
            });
        return cleanup;
    });

    // The sender's own small thumbnail (info.thumbnail_url / thumbnail_file),
    // shown as a stand-in until the real image loads: behind the server's
    // thumbnail in the tile, and behind the full image in the lightbox. The
    // poster helper is not video-specific: it reads the same thumbnail fields.
    // An image with a prefix thumbnail (utils/thumbnailPrefix.ts) is its own
    // stand-in, so its sender thumbnail is not fetched a second time. The card
    // of an oversized image leaves it out as well: it has the photo's full size.
    const prefixedImage = $derived(
        msgtype === "m.image" &&
            (!!content?.file || oversizedTile) &&
            thumbnailPrefixLength(content?.info) !== null,
    );
    // An unencrypted tile that shows the server's thumbnail or a small original.
    // Not one that loads a file of any size: an animation, or a format the
    // server can't thumbnail. Nor the card of an oversized image: it shows one
    // picture, and the server often can't make one from a photo that big.
    const serverCopyShown = $derived.by(() => {
        if (content?.file) return false;
        const shown = imageThumbUrl();
        if (shown === null) return false;
        return (
            shown !== imageFullUrl() ||
            (originalBeatsServerThumb(content?.info) &&
                !isGif &&
                !isAnimatedImageInfo(content?.info))
        );
    });
    const senderThumbSrc = $derived(
        msgtype === "m.image" &&
            !prefixedImage &&
            !mediaHidden &&
            (content?.file || senderStandInPays(content?.info, serverCopyShown))
            ? videoPoster(content)
            : null,
    );
    let encryptedSenderThumbUrl = $state<string | null>(null);
    const senderThumbUrl = $derived(
        !senderThumbSrc
            ? null
            : senderThumbSrc.kind === "plain"
              ? mxcToHttp(senderThumbSrc.mxc)
              : encryptedSenderThumbUrl,
    );
    // Keyed on the thumbnail's mxc so a re-render with equal content doesn't
    // decrypt it again.
    const encryptedSenderThumbKey = $derived(
        senderThumbSrc?.kind === "encrypted" ? senderThumbSrc.file.url : null,
    );
    $effect(() => {
        if (encryptedSenderThumbKey === null) return;
        const src = untrack(() => senderThumbSrc);
        if (src?.kind !== "encrypted") return;
        let capturedUrl: string | null = null;
        let cancelled = false;
        fetchDecryptedAttachmentBlob(src.file, src.mimetype ?? undefined, {
            standIn: true,
        })
            .then((url) => {
                if (cancelled) {
                    URL.revokeObjectURL(url);
                    return;
                }
                capturedUrl = url;
                encryptedSenderThumbUrl = url;
            })
            .catch(() => {
                // No stand-in: the progress bar shows on its own, as before.
            });
        return () => {
            cancelled = true;
            if (capturedUrl) URL.revokeObjectURL(capturedUrl);
            encryptedSenderThumbUrl = null;
        };
    });
    // Dropped once the tile's own image has loaded, so a transparent image
    // doesn't show the stand-in through it.
    let imageTileLoaded = $state(false);
    $effect(() => {
        void mediaImgRetry.src;
        imageTileLoaded = false;
    });
    /** onload for an image tile. A preview over it goes only once the tile
     *  itself can be painted, so there is no frame with neither. */
    function onImageTileLoad(e: Event): void {
        if (sizeFromPreview) {
            sizeFromPreview = false;
            learnImageSize(mediaSizeKey)(e);
        }
        keepImagePreview(e);
        if (!imagePreviewing) {
            imageTileLoaded = true;
            return;
        }
        const src = mediaImgRetry.src;
        void whenDecoded(e.currentTarget as HTMLImageElement).then(() => {
            if (mediaImgRetry.src !== src) return;
            imageTileLoaded = true;
            imagePreviewing = false;
            imagePreview.release();
        });
    }
    const imageTilePlaceholder = $derived(
        imageTileLoaded
            ? undefined
            : placeholderStyle([senderThumbUrl, lowestStandIn]),
    );
    // What an unencrypted tile really shows, for the viewer. Until the service
    // worker adds the token that is a blob (createMediaRetry), and the address
    // of the picture would be downloaded again.
    const tileStandIn = $derived(
        serverCopyShown ? (mediaImgRetry.src ?? null) : null,
    );
    // Lightbox stand-ins, best first. Unencrypted: what the tile shows, or the
    // server's thumbnail, over the sender's. Encrypted: the tile's
    // copy when it isn't the original (a kept copy whose original is being
    // decrypted again), then the sender's. A GIF's tile already loads the
    // original, so it adds nothing. The blurhash comes last: the browser often
    // downloads the tile's picture again for the viewer.
    const lightboxPlaceholders = $derived.by(() => {
        const mime = (content?.info as { mimetype?: unknown } | undefined)
            ?.mimetype;
        if (content?.file)
            return withBlurhash(
                [
                    encryptedImageThumbUrl !== encryptedImageFullUrl
                        ? encryptedImageThumbUrl
                        : null,
                    senderThumbUrl,
                ],
                encryptedImageFullUrl,
                blurhashUrl,
                mime,
            );
        const server = imageThumbUrl() ?? oversizedServerThumb;
        return withBlurhash(
            [
                tileStandIn ?? (server !== imageFullUrl() ? server : null),
                senderThumbUrl,
            ],
            imageFullUrl(),
            blurhashUrl,
            mime,
        );
    });

    /** The original behind the image tile, for the desktop right-click
     *  "Copy image" / "Save image as" (the tile shows a smaller copy). */
    function imageOriginal(): FullImageSource | null {
        const file = content?.file as EncryptedFile | undefined;
        if (file) {
            if (encryptedImageFullUrl && !isSvgImage)
                return { kind: "url", url: encryptedImageFullUrl };
            const mime = (content?.info as { mimetype?: string } | undefined)
                ?.mimetype;
            return { kind: "encrypted", file, mimetype: mime };
        }
        const url = imageFullUrl();
        return url ? { kind: "url", url } : null;
    }

    // Audio: lazy-load blob only after play is clicked
    let audioClicked = $state(false);
    let audioBlobUrl = $state<string | null>(null);
    let audioLoading = $state(false);
    let audioProgress = $state<DownloadProgress | null>(null);
    let audioFailed = $state(false);
    // Bumped by the Retry affordance to re-run the load effect (toggling
    // audioClicked can't: false→true in one handler nets to no change).
    let audioAttempt = $state(0);
    const audioMode = $derived(
        audioPlaybackMode({
            hasBlob: !!audioBlobUrl,
            loading: audioLoading,
            failed: audioFailed,
        }),
    );
    // Voice message (MSC3245): render a waveform + length instead of a bare
    // audio row. Null for ordinary uploaded audio files.
    const voiceMsg = $derived(
        msgtype === "m.audio" ? parseVoiceContent(content) : null,
    );
    // A sound from a sound pack sent as m.audio (utils/soundMessage): a chip
    // with local playback, not the audio card.
    const soundMsg = $derived(
        msgtype === "m.audio" ? parseSoundMessage(content) : null,
    );

    // Audio that plays while it downloads (videoStream.ts). Not for MIDI, which
    // has to be synthesized from the whole file. A stream that breaks flips
    // audioStreamFailed, which hands the file to the download path below.
    let audioStreamFailed = $state(false);
    let audioStreamReady = $state(false);
    const audioIsMidi = $derived(
        isMidiAttachment(
            (content?.info as { mimetype?: string } | undefined)?.mimetype,
            mediaFilename,
        ),
    );
    // Tracker modules (MOD/XM/S3M/IT...) are rendered like MIDI. Browsers
    // don't give them an audio/ type, so they usually arrive as m.file and
    // get the player alongside the download card. MIDI sent as m.file (from
    // before a .MID was typed as audio) gets the same player.
    const audioIsTracker = $derived(
        isTrackerAttachment(
            (content?.info as { mimetype?: string } | undefined)?.mimetype,
            mediaFilename,
        ),
    );
    // So is a .mka, which many systems don't know. Its codec may be one the
    // browser can't play, so the download card stays too.
    const fileHasAudioPlayer = $derived(
        msgtype === "m.file" &&
            (audioIsTracker ||
                audioIsMidi ||
                isMatroskaAudio(
                    (content?.info as { mimetype?: string } | undefined)
                        ?.mimetype,
                    mediaFilename,
                )),
    );
    const audioPlayable = $derived(msgtype === "m.audio" || fileHasAudioPlayer);

    /**
     * Save the attachment as it was sent, decrypted if need be. The audio
     * player's own download can't stand in: for MIDI and tracker modules it
     * holds a WAV rendered here, and for streamed audio a MediaSource.
     */
    // "Add as widget" on an HTML file message. One add at a time.
    let addingWidget = $state(false);
    async function addFileAsWidget() {
        if (addingWidget) return;
        addingWidget = true;
        try {
            await addBundleWidgetFromFileContent(room.roomId, {
                body: content?.body as string | undefined,
                filename: mediaFilename,
                url: content?.url as string | undefined,
                file: content?.file as
                    (EncryptedFileInfo & { url: string }) | undefined,
            });
            showToast(t("widgets.bundle.added"), { tone: "accent" });
            openSidebar("widgets", () => {});
        } catch (err) {
            console.error("Failed to add file as widget", err);
            showErrorToast(t("widgets.bundle.addFailed"));
        } finally {
            addingWidget = false;
        }
    }

    async function downloadAttachment(e: MouseEvent) {
        const quiet = e.shiftKey;
        const file = content?.file as EncryptedFile | undefined;
        const fileUrl = file ? null : mxcToHttp(content?.url as string);
        if (!file && !fileUrl) return;
        const infoMime = (content?.info as { mimetype?: string } | undefined)
            ?.mimetype;
        try {
            await saveAttachment(file ?? fileUrl!, mediaFilename, {
                quiet,
                mime: infoMime,
            });
        } catch (err) {
            console.error("Failed to download attachment", err);
            showErrorToast(
                saveErrorText(
                    err,
                    t("roomMediaPanel.failedToDownloadAttachment"),
                ),
            );
        }
    }
    const audioStreamUrl = $derived.by(() => {
        if (!audioClicked || !audioPlayable) return null;
        if (voiceMsg || audioIsMidi || audioIsTracker || audioStreamFailed)
            return null;
        if (typeof MediaSource === "undefined") return null;
        const file = content?.file as EncryptedFile | undefined;
        return mxcToHttp(file ? file.url : (content?.url as string));
    });

    $effect(() => {
        void audioAttempt; // re-run when the user retries a failed load
        if (!audioClicked || !audioPlayable) return;
        if (audioStreamUrl) return;
        const file = content?.file as EncryptedFile | undefined;
        const isTracker = audioIsTracker;
        let cancelled = false;
        // <audio> can't decode tracker modules, so render those to WAV first.
        // MIDI goes to MidiPlayer as downloaded: it plays live, or renders
        // to WAV itself when there is no sound bank.
        const toPlayableAudio = (url: string) =>
            isTracker ? trackerUrlToWavUrl(url) : url;
        if (file) {
            // Encrypted audio
            audioLoading = true;
            audioFailed = false;
            let objectUrl: string | null = null;
            const audioInfo = content?.info as
                { mimetype?: string; size?: number } | undefined;
            audioProgress = null;
            fetchDecryptedAttachmentBlob(file, audioInfo?.mimetype, {
                expectedSize: audioInfo?.size,
                onProgress: (p) => {
                    if (!cancelled) audioProgress = p;
                },
            })
                .then(toPlayableAudio)
                .then((url) => {
                    if (cancelled) return URL.revokeObjectURL(url);
                    objectUrl = url;
                    audioBlobUrl = url;
                    audioLoading = false;
                })
                .catch(() => {
                    audioLoading = false;
                    audioFailed = true;
                });
            return () => {
                cancelled = true;
                if (objectUrl) URL.revokeObjectURL(objectUrl);
                audioBlobUrl = null;
            };
        } else {
            // Unencrypted audio
            const httpUrl = mxcToHttp(content?.url as string);
            if (!httpUrl) return;
            audioLoading = true;
            audioFailed = false;
            let objectUrl: string | null = null;
            audioProgress = null;
            fetchAttachmentBlob(httpUrl, {
                expectedSize: (content?.info as { size?: number } | undefined)
                    ?.size,
                onProgress: (p) => {
                    if (!cancelled) audioProgress = p;
                },
            })
                .then(toPlayableAudio)
                .then((url) => {
                    if (cancelled) return URL.revokeObjectURL(url);
                    objectUrl = url;
                    audioBlobUrl = url;
                    audioLoading = false;
                })
                .catch(() => {
                    audioLoading = false;
                    audioFailed = true;
                });
            return () => {
                cancelled = true;
                if (objectUrl) URL.revokeObjectURL(objectUrl);
                audioBlobUrl = null;
            };
        }
    });

    // Reactively track whether this image or video is favourited. The
    // full-resolution URL is the favourite key (so the picker sends full quality).
    // An encrypted GIF has no usable URL, so it is keyed by a pointer to this
    // message instead (see favouriteFile.ts).
    const encryptedFavouriteSource = $derived({
        roomId: room.roomId,
        eventId,
    });
    /** An mxc URI from event content, or undefined. */
    function validMxc(value: unknown): string | undefined {
        return typeof value === "string" && parseMxc(value) ? value : undefined;
    }

    // The media's mxc, whichever kind of image this is. A message that reuses
    // a starred GIF's media carries the same mxc, so it matches that favourite.
    const encryptedMxc = $derived(
        validMxc((content?.file as { url?: unknown } | undefined)?.url),
    );
    const imageMediaMxc = $derived(validMxc(content?.url) ?? encryptedMxc);
    // A video's full URL: the favourite key of a starred plaintext video.
    const videoFullUrl = $derived(
        msgtype === "m.video" ? mxcToHttp(content?.url as string) : null,
    );
    // The full URL of this message's media, whichever kind it is.
    const mediaFullUrl = $derived(
        msgtype === "m.video" ? videoFullUrl : imageFullUrl(),
    );
    const mediaIsFavourited = $derived.by(() => {
        favouritesState.gifs; // track
        const src = mediaFullUrl ?? eventFavouriteKey(encryptedFavouriteSource);
        if (!!src && isFavouriteGif(src)) return true;
        return (
            !!imageMediaMxc && favouriteUrlForMxc(imageMediaMxc) !== undefined
        );
    });

    // A starred video's poster, for its picker tile and the resent event.
    // Plaintext only: an encrypted video's poster is read from its event.
    const videoPosterUrl = $derived.by(() => {
        if (msgtype !== "m.video") return null;
        const poster = videoPoster(content as Record<string, unknown>);
        return poster?.kind === "plain" ? mxcToHttp(poster.mxc) : null;
    });

    const isGifVideo = $derived(
        msgtype === "m.video" && isGifVideoInfo(content?.info),
    );

    // A HEIF image sequence gets no star: the picker and other clients can't
    // play the file it would send again.
    const canFavouriteVideo = $derived(
        msgtype === "m.video" && !isSequenceContent(content),
    );

    // The same favourite as the star on the video, for the Lightbox a GIF
    // video opens in (see toggleMediaFavourite).
    const videoLightboxFavourite = $derived.by(() => {
        if (!canFavouriteVideo) return undefined;
        const size = favouriteSize(imgInfoW, imgInfoH);
        if (!videoFullUrl) {
            const key = eventFavouriteKey(encryptedFavouriteSource);
            return {
                url: key,
                previewUrl: key,
                source: encryptedFavouriteSource,
                mxc: encryptedMxc,
                video: true,
                ...(isGifVideo ? { gif: true } : {}),
                size,
            };
        }
        return {
            url: videoFullUrl,
            previewUrl: videoPosterUrl ?? "",
            mxc: imageMediaMxc,
            name:
                typeof mediaFilename === "string" && mediaFilename
                    ? mediaFilename
                    : undefined,
            video: true,
            ...(isGifVideo ? { gif: true } : {}),
            size,
        };
    });

    function toggleMediaFavourite(e: MouseEvent) {
        e.stopPropagation();
        const isVideo = msgtype === "m.video";
        const gifVideo = isVideo && isGifVideoInfo(content?.info);
        // Remove the favourite of this media first, whichever message starred it.
        const byMedia = imageMediaMxc
            ? favouriteUrlForMxc(imageMediaMxc)
            : undefined;
        if (byMedia !== undefined) {
            removeFavouriteGif(byMedia);
            return;
        }
        const full = mediaFullUrl;
        if (!full) {
            const key = eventFavouriteKey(encryptedFavouriteSource);
            if (isFavouriteGif(key)) removeFavouriteGif(key);
            else
                addFavouriteGif({
                    url: key,
                    previewUrl: key,
                    source: encryptedFavouriteSource,
                    ...(encryptedMxc ? { mxc: encryptedMxc } : {}),
                    ...(isVideo ? { video: true } : {}),
                    ...(gifVideo ? { gif: true } : {}),
                    ...favouriteSize(imgInfoW, imgInfoH),
                });
            return;
        }
        if (isFavouriteGif(full)) {
            removeFavouriteGif(full);
        } else {
            addFavouriteGif({
                url: full,
                previewUrl: isVideo
                    ? (videoPosterUrl ?? "")
                    : (imageThumbUrl() ?? full),
                ...(isVideo ? { video: true } : {}),
                ...(gifVideo ? { gif: true } : {}),
                // Kept so a GIF sent from the picker goes out under its name.
                ...(typeof mediaFilename === "string" && mediaFilename
                    ? { name: mediaFilename }
                    : {}),
                ...favouriteSize(imgInfoW, imgInfoH),
            });
        }
    }

    // Relation shape is read from the ORIGINAL content — never the post-edit
    // getContent(), which folds m.new_content and can misreport the relation on
    // an edited event (mirrors client.ts eventThreadRoot). Tick-guarded like
    // `content` so it re-reads when an encrypted event decrypts in place.
    const originalRelatesTo = $derived(
        (void messagesState.timelineTick, originalRelation(event)),
    );

    // Whether this message is a thread reply
    const isThreadReply = $derived(originalRelatesTo?.rel_type === "m.thread");
    // Root of the thread to open for this message: the reply's own thread root
    // if it's a thread reply, otherwise this message starts a new thread.
    const threadRootId = $derived(
        isThreadReply
            ? ((originalRelatesTo?.event_id as string) ?? eventId)
            : eventId,
    );
    // An event whose ORIGINAL content already carries any m.relates_to.rel_type
    // (edit / annotation / thread) cannot legally become a NEW thread root — the
    // server SHOULD-rejects the reply with an opaque 400. Used to suppress the
    // "Reply in thread" offer on such events (Element greys it out likewise).
    // Thread replies are exempt: for them the affordance reads "Open thread".
    const isRelatedEvent = $derived(!!originalRelatesTo?.rel_type);
    // The thread action offered on this message (see the action bar's thread
    // button): "open" for a thread reply, "reply" to start one, else none.
    const threadAction = $derived<"open" | "reply" | null>(
        onOpenThread && (isThreadReply || !isRelatedEvent)
            ? isThreadReply
                ? "open"
                : "reply"
            : null,
    );
    // Plain text a "Copy message text" action and the sheet's preview use:
    // the message's text (or a media caption), never a bare file name.
    const copyableText = $derived.by(() => {
        if (eventType !== "m.room.message" || isFailed) return "";
        const textual =
            msgtype === "m.text" ||
            msgtype === "m.notice" ||
            msgtype === "m.emote" ||
            hasCaption();
        return textual ? body().trim() : "";
    });
    // Every action this message offers, with full names. Drives the mobile ⋯
    // / long-press sheet and the desktop right-click menu; the hover bar keeps
    // its icon buttons for the everyday ones.
    const hasReactions = $derived.by(() => {
        reactionTick;
        return (
            eventId.startsWith("$") && getReactions(room, eventId).length > 0
        );
    });
    const selected = $derived(selectionOn && messageSelection.has(eventId));
    const selectable = $derived(canSelectMessage(eventId, isFailed));
    const overflowRows = $derived(
        messageActionsMenu({
            canReact: eventId.startsWith("$") && !isFailed && mayReact,
            canReply: true,
            canForward:
                (eventType === "m.room.message" || eventType === "m.sticker") &&
                !isFailed,
            canCopyText: copyableText.length > 0,
            canEdit: canEditMessage,
            thread: threadAction,
            canPin,
            isPinned,
            hasLink: eventId.startsWith("$") && !isFailed,
            canMarkUnread:
                eventId.startsWith("$") && !isFailed && !isThreadReply,
            canViewSource: true,
            canViewEditHistory: isEdited,
            canViewReactions: hasReactions,
            canReport: !isOwnMessage && !isFailed,
            canRedact: !isOwnMessage && !isFailed && canRedact,
            canDelete: isOwnMessage,
        }),
    );
    // Root summary: this message is a thread ROOT iff other events reply to it.
    // Keyed off roomsTick so the chip refreshes on sync (a live Thread mutates
    // in place — a bare $derived would not re-run; CLAUDE.md reactivity landmine).
    // getThreadSummary mints a fresh object every call, so returning it unchanged
    // would dirty this row on EVERY sync — one row's chip re-rendering is nothing,
    // but there is one of these per timeline row. Keep the previous reference when
    // the value has not moved (same trick as `shield` above, commit 55a5936).
    // Plain `let`, NOT $state: a memo cell written inside a $derived must stay
    // invisible to the reactivity graph (writing $state there throws).
    let lastThreadSummary: ThreadSummary | null = null;
    const threadSummary = $derived.by(() => {
        void roomsState.roomsTick;
        const next = getThreadSummary(room, eventId);
        if (lastThreadSummary && sameThreadSummary(lastThreadSummary, next))
            return lastThreadSummary;
        lastThreadSummary = next;
        return next;
    });
    const isThreadRoot = $derived(!isThreadReply && threadSummary.count > 0);
    const threadName = $derived.by(() => {
        if (!isThreadRoot) return null;
        void roomsState.roomsTick;
        return getThreadName(room, eventId);
    });

    // A Discord thread bridged by ZDMB that was started from this message
    // (stores/bridgedThreads.svelte.ts). Memoised like threadSummary: one per
    // row, and the lookup mints a fresh object on every roomsTick.
    type BridgedChip = {
        roomId: string;
        name: string;
        joined: boolean;
        numMembers: number | null;
        unread: boolean;
        highlight: number;
    };
    let lastBridgedChip: BridgedChip | null = null;
    const bridgedChip = $derived.by((): BridgedChip | null => {
        void roomsState.roomsTick;
        void roomsState.unreadTick;
        const info = isThreadReply
            ? null
            : bridgedThreadForEvent(room.roomId, eventId);
        if (!info) return (lastBridgedChip = null);
        const counts = info.room
            ? getShownUnreadInfo(info.room)
            : { unread: false, highlight: 0 };
        const next: BridgedChip = {
            roomId: info.roomId,
            name: info.name,
            joined: info.joined,
            numMembers: info.numMembers,
            unread: counts.unread,
            highlight: counts.highlight,
        };
        const prev = lastBridgedChip;
        if (
            prev &&
            (Object.keys(next) as (keyof BridgedChip)[]).every(
                (k) => prev[k] === next[k],
            )
        )
            return prev;
        return (lastBridgedChip = next);
    });

    // Links to other messages render as an embed of that message instead of
    // a homeserver URL preview (which would only show matrix.to's own page).
    const eventLinks = $derived.by(() => {
        if (
            msgtype !== "m.text" &&
            msgtype !== "m.notice" &&
            msgtype !== "m.emote"
        )
            return [];
        return extractEventPermalinks(body(), formattedBody());
    });

    /** The URLs this message shows link previews for: the sender's MSC4095
     *  list when it sent one, else the body minus code and `<url>` links.
     *  Matrix permalinks never get one: message links are left to the embed
     *  above, and room/user links would only preview matrix.to's own page. */
    function previewableUrls(text: string): string[] {
        return urlsToPreview(content, text, formattedBody()).filter(
            (url) => !parseMatrixLink(url),
        );
    }

    // Extract http/https URLs from the plain body for link previews
    const linkedUrls = $derived.by(() => {
        if (msgtype !== "m.text") return [];
        return previewableUrls(body());
    });

    // A media caption gets the same previews, shown under it. Without a caption
    // `body` is only the file name, which is not text to preview.
    const captionLinkedUrls = $derived.by(() =>
        hasCaption() ? previewableUrls(body()) : [],
    );

    const CUSTOM_EMOJI_TOKENS = new RegExp(`:${EMOJI_TOKEN_SOURCE}:`, "g");
    // True if the body text consists entirely of emoji + whitespace (no other characters)
    const emojiOnly = $derived.by(() => {
        const b = body();
        if (!b.trim()) return false;
        // Strip Unicode emoji, variation selectors, ZWJ, whitespace, and :shortcode: patterns
        const stripped = b
            .replace(CUSTOM_EMOJI_TOKENS, "")
            .replace(
                /[\p{Emoji_Presentation}\p{Extended_Pictographic}\uFE0F\u200D\s]/gu,
                "",
            );
        return stripped.length === 0;
    });

    function withTwemoji(html: string): string {
        // Read the highlighter FIRST and unconditionally — this read is the
        // reactive subscription that re-runs this render when the highlight.js
        // chunk lands (engine: null -> loaded, exactly once). Folding the loaded
        // flag into the cache key means a hit computed BEFORE the chunk arrived is
        // never reused AFTER it arrives, so code blocks still upgrade to coloured.
        const engine = highlighterFor(html);
        return twemojiCache.get(`${engine ? "1" : "0"}\u0000${html}`, () => {
            const emojiRendered = renderHtml(html, "twemoji");
            return highlightCodeBlocks(emojiRendered, engine);
        });
    }

    function plainToHtml(text: string): string {
        const escaped = text
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/\|\|(.+?)\|\|/gs, "<span data-mx-spoiler>$1</span>");
        // Escaping above keeps this injection-safe; linkify before <br> so
        // newlines still count as mention boundaries. linkifyPlainText covers
        // http(s) URLs as well as bare mentions — a pasted matrix.to link needs
        // to become an anchor for the matrixLinks action to open it in-app.
        return renderMessageTimestamps(
            highlightGroupMentions(
                highlightRoomMention(
                    withMentionNames(linkifyPlainText(escaped)),
                ),
                groupHandles(),
            ),
        ).replace(/\n/g, "<br>");
    }

    // Handles of the mention groups this room (and its spaces) defines, for
    // the "@handle" role-ping highlight. Read here so a group change re-renders.
    function groupHandles(): string[] {
        return mentionGroupHandlesFor(room.roomId);
    }

    // A user mention shows the user's current name, whatever text the
    // sender's client (or a bridge) put in the link. Looked up in this room,
    // then the forwarded message's own room, then any room the user is in.
    function mentionName(userId: string): string | null {
        if (room.getMember(userId)) return getMemberName(room, userId);
        requestRoomMember(room, userId);
        const source = forward?.roomId ? getRoom(forward.roomId) : null;
        if (source?.getMember(userId)) return getMemberName(source, userId);
        if (settingsState.showMatrixIds) return null;
        return getKnownUserDisplayName(userId);
    }

    function withMentionNames(html: string): string {
        if (!html.includes("matrix.to")) return html;
        // Re-render when a mentioned member loads or renames.
        void roomsState.roomsTick;
        return renderUserMentionNames(html, mentionName);
    }

    function sanitize(html: string): string {
        if (!html)
            return sanitizeMatrixHtml(html, {
                resolveMxc: mxcToHttp,
                deferSrc: deferForToken,
            });
        // Key on (homeserver base URL, raw html): sanitize rewrites mxc:// URIs to
        // absolute homeserver media URLs via mxcToHttp, so the SAME body resolves
        // differently across an account switch. A NUL (U+0000) is a safe
        // separator (never present in a URL or in Matrix HTML).
        const base = getHomeserverBaseUrl() ?? "";
        // Emoticons take their sprite from the pack sheets, which load in the
        // background. Only messages with emoticons read the tick, so a sheet
        // load re-renders them and not every message; the tick is part of
        // their cache key so a stale sprite-less result is never reused.
        const hasEmoticons = html.includes("data-mx-emoticon");
        const tick = hasEmoticons ? packSheetsState.tick : 0;
        const key = hasEmoticons
            ? `${base}\u0000${tick}\u0000${html}`
            : `${base}\u0000${html}`;
        // Inline <t:...> timestamps (sanitized <time>) are localized here,
        // outside the cache: relative ones depend on the current time.
        // Applied after sanitizing, like the @room highlight: the span is ours,
        // and the handle text is copied from the sanitized HTML (already escaped).
        return renderMessageTimestamps(
            renderInlineTimestampsHtml(
                highlightGroupMentions(
                    highlightRoomMention(
                        withMentionNames(
                            sanitizeCache.get(key, () =>
                                sanitizeMatrixHtml(html, {
                                    resolveMxc: mxcToHttp,
                                    deferSrc: deferForToken,
                                    emoticonSprite: hasEmoticons
                                        ? (mxc) => spriteFor("emoji", mxc)
                                        : undefined,
                                }),
                            ),
                        ),
                    ),
                    groupHandles(),
                ),
                getLocale(),
                Date.now(),
            ),
        );
    }

    async function navigateToMatrixTarget(
        target: Exclude<MatrixLinkTarget, { kind: "user" }>,
    ): Promise<void> {
        let roomId: string;
        let via: string[];
        if (target.kind === "alias") {
            const resolved = await getRoomIdForAlias(target.alias);
            roomId = resolved.roomId;
            via = mergeViaServers(target.via, resolved.servers);
        } else {
            roomId = target.roomId;
            via = target.via;
        }
        const membership = getRoom(roomId)?.getMyMembership();
        if (needsJoinConsent(membership)) {
            const descriptor = describeJoinTarget({
                kind: target.kind,
                alias: target.kind === "alias" ? target.alias : undefined,
                linkRoomId: target.kind === "room" ? target.roomId : undefined,
                resolvedRoomId: roomId,
            });
            const confirmed = await requestJoinConsent(descriptor);
            if (!confirmed) return;
            await joinRoom(roomId, via);
        } else {
            // Already joined, but possibly as a state-less stub (see
            // seedRoomStateIfMissing) — heal before deciding how to open it.
            await seedRoomStateIfMissing(roomId);
        }
        // A space link focuses the space; opening it as a chat room would
        // render an empty timeline with a live composer.
        if (getRoom(roomId)?.isSpaceRoom()) {
            setActiveSpace(roomId);
            return;
        }
        if (roomId === room.roomId) {
            if (target.eventId) jumpToReply(target.eventId);
        } else {
            // Cross-room permalink: carry the event id so we land ON the linked
            // message, not just in the room (was dropped here before).
            navigateToRoom(roomId, target.eventId);
        }
    }

    function openMatrixTarget(
        target: Exclude<MatrixLinkTarget, { kind: "user" }>,
    ): void {
        navigateToMatrixTarget(target).catch((err) => {
            console.error("Failed to open Matrix link:", err);
            showErrorToast(
                matrixErrorMessage(
                    err,
                    t("messageItem.couldNotOpenTheMatrixLink"),
                ),
            );
        });
    }

    // Svelte action: open Matrix links (matrix.to permalinks, matrix: URIs,
    // mention anchors) in-app — user links open the profile card; room and
    // alias links join if needed, then switch rooms — instead of letting the
    // SPA navigate away to matrix.to.
    //
    // MessageItem is one instance per timeline row, so this used to carry a
    // per-row MutationObserver: it swept the row for anchors on every mutation
    // so that `{@html}` content replaced by an edit or a late decryption got
    // decorated too. That job splits in two without an observer — one sweep
    // covers the anchors present when the action runs, and delegated listeners
    // cover anchors rendered later, resolving their target when the event
    // fires. Clicks are delegated for the same reason.
    // Theme share codes in a rendered body become chip buttons (see
    // utils/themeCodes). Applied last, after sanitizing and highlighting, so
    // the chips are never reprocessed by them. A sender's codes were hidden as
    // placeholder text (utils/themeCodeMessages); they go back in first, from
    // the displayed content's list, so Zam still shows the chip.
    function withThemeCodes(html: string): string {
        return themeCodeChipsHtml(
            restoreThemeCodesHtml(html, readThemeCodeEntries(content)),
            (p) => p.name || t("themeCode.applyTheme"),
        );
    }

    // Delegated click for the theme chips in a message body: the code is
    // decoded again at click time and applied, so the chip carries only the
    // code, never trusted state.
    function themeCodeClicks(node: HTMLElement) {
        function onClick(e: MouseEvent) {
            if (e.defaultPrevented || e.button !== 0) return;
            const chip = (e.target as Element).closest?.(
                "[data-zam-theme-code]",
            );
            if (!chip || !node.contains(chip)) return;
            const preset = decodeThemePreset(
                chip.getAttribute("data-zam-theme-code") ?? "",
            );
            if (!preset) return;
            e.preventDefault();
            void applyThemeFromShareCode(preset);
        }
        node.addEventListener("click", onClick);
        return {
            destroy() {
                node.removeEventListener("click", onClick);
            },
        };
    }

    function matrixLinks(node: HTMLElement) {
        function onClick(e: MouseEvent) {
            if (e.defaultPrevented) return;
            // Modified/middle clicks keep the browser default (new tab).
            if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey) return;
            const anchor = (e.target as Element).closest?.("a[href]");
            if (!anchor || !node.contains(anchor)) return;
            const target = parseMatrixLink(anchor.getAttribute("href") ?? "");
            if (!target) return;
            e.preventDefault();
            if (target.kind === "user") {
                openProfileCard(target.userId, anchor as HTMLElement);
                return;
            }
            openMatrixTarget(target);
        }
        // Full-id tooltip on user links (the anchor text may be a nickname).
        // `data-matrix-link-ready` keeps the sweep and the delegated path from
        // both writing the same anchor.
        function decorateAnchor(anchor: HTMLElement) {
            if (anchor.dataset.matrixLinkReady) return;
            anchor.dataset.matrixLinkReady = "1";
            const title = matrixLinkTitle(anchor.getAttribute("href"));
            if (title) anchor.title = title;
        }
        // `pointerover` and `focusin` both bubble, so one listener each covers
        // anchors that appear after this runs, at the moment a pointer or focus
        // first reaches them.
        function decorate(e: Event) {
            const anchor = (e.target as Element | null)?.closest?.("a[href]");
            if (!(anchor instanceof HTMLElement) || !node.contains(anchor))
                return;
            decorateAnchor(anchor);
        }
        // The anchors that exist now are decorated eagerly, not on first hover:
        // a screen reader's browse mode walks the accessibility tree without
        // dispatching pointer or focus events, so a title that is only written
        // from those events never reaches it — and a pill mention, whose link
        // text is a nickname, is exactly where the full id has to be announced.
        node.querySelectorAll<HTMLAnchorElement>("a[href]").forEach((a) =>
            decorateAnchor(a),
        );
        node.addEventListener("click", onClick);
        node.addEventListener("pointerover", decorate);
        node.addEventListener("focusin", decorate);
        return {
            destroy() {
                node.removeEventListener("click", onClick);
                node.removeEventListener("pointerover", decorate);
                node.removeEventListener("focusin", decorate);
            },
        };
    }
</script>

{#if showEmojiPicker}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    {#if interfaceState.isTouchscreen}<div
            class="fixed inset-0 z-40"
            onclick={closeModal}
        ></div>{/if}
    {#if interfaceState.isTouchscreen}
        <div
            class="fixed start-0 end-0 z-50 rounded-t-2xl bg-zam-backgroundSecondary {keyboardOffset
                ? ''
                : 'pb-safe'}"
            style="bottom: {keyboardOffset}px;"
        >
            <EmojiPicker
                {room}
                onSelect={(emoji) =>
                    pickReaction(() =>
                        sendReaction(room.roomId, eventId, emoji),
                    )}
                onSelectCustom={(emoji) =>
                    pickReaction(() =>
                        sendReaction(
                            room.roomId,
                            eventId,
                            emoji.mxcUrl,
                            emoji.shortcode,
                        ),
                    )}
                onClose={closeModal}
                onCreate={() =>
                    openPackImageCreator({
                        kind: "emoji",
                        roomId: room.roomId,
                    })}
            />
        </div>
    {/if}
{/if}
<!-- svelte-ignore a11y_no_static_element_interactions -->
<!-- svelte-ignore a11y_click_events_have_key_events -->
<!--
    The row is a tab stop so the keyboard can reach the hover action bar (which
    is `display:none` until this row, or something inside it, is focus-visible).
    It is deliberately NOT `role="button"`: it isn't one, and claiming the role
    would promise an Enter/Space activation we don't implement.
-->
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div
    data-tap-target={selectionOn ? "" : undefined}
    bind:this={rootEl}
    class="group {interfaceState.isTouchscreen
        ? 'select-none [-webkit-touch-callout:none]'
        : 'hover:bg-zam-messageHover'} relative px-4 py-0.5 {mentionHighlight ||
    isBeingEdited
        ? ''
        : 'rounded'} transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-zam-accent {selectionOn
        ? '!ps-12'
        : ''} {selected ? 'bg-zam-accent/10' : ''} {mentionHighlight
        ? 'bg-zam-warning/10 shadow-[inset_3px_0_0_var(--zam-warning)] mirror:shadow-[inset_-3px_0_0_var(--zam-warning)]'
        : isBeingEdited
          ? 'bg-zam-accent/10 shadow-[inset_3px_0_0_var(--zam-accent)] mirror:shadow-[inset_-3px_0_0_var(--zam-accent)]'
          : ''} {isStickerDropTarget
        ? 'ring-1 ring-inset ring-zam-accent/70 bg-zam-accent/5'
        : ''}"
    class:pt-3={showHeader}
    class:bg-zam-messageHover={mobileSelected}
    tabindex="0"
    onmouseenter={() => {
        if (!interfaceState.isTouchscreen) rowHovered = true;
    }}
    onmouseleave={() => {
        rowHovered = false;
    }}
    onfocusin={() => {
        rowFocused = true;
    }}
    onfocusout={() => {
        // Judge where focus actually settled, not `relatedTarget`: Chrome
        // names the intended target even when that focus then fails (a bar
        // button hidden by the blur itself), which would leave the bar
        // mounted with focus on <body>.
        setTimeout(() => {
            if (rootEl && focusLeavesRow(rootEl, document.activeElement))
                rowFocused = false;
        }, 0);
    }}
    onclickcapture={(e) => {
        // Selection mode: the click is the toggle, and it must not reach a link,
        // button or avatar inside the row. Capture phase stops it before them.
        if (!selectionOn) return;
        e.preventDefault();
        e.stopPropagation();
        toggleSelection();
    }}
    onclick={(e) => {
        // Alt+click marks the room unread from here, as in Discord: the
        // desktop browser has no message menu to offer it in.
        if (
            e.altKey &&
            !interfaceState.isTouchscreen &&
            overflowRows.some((r) => r.key === "mark-unread") &&
            !(e.target as Element | null)?.closest(INTERACTIVE_TARGET_SELECTOR)
        ) {
            e.preventDefault();
            void markUnreadFromHere();
            return;
        }
        handleRowGesture("tap");
    }}
    ontouchend={onMessageTouchEnd}
    ontouchcancel={() => {
        heldJustFired = false;
    }}
    ondblclick={onMessageDblClick}
    data-event-id={eventId}
    data-sender={senderId}
    oncontextmenu={onRowContextMenu}
    use:longPress={{
        onTrigger: () => {
            heldJustFired = true;
            openActionsSheet();
        },
        shouldStart: (e) => {
            if (!interfaceState.isTouchscreen || selectionOn) return false;
            const t = e.target as Element | null;
            // An image embed is a tap target (it opens the viewer), but a
            // hold on it should still open the actions sheet like a hold on
            // the text beside it. A tap is unaffected: a fired hold swallows
            // its own click, a short press never fires.
            if (t instanceof Element && t.matches("img, canvas")) return true;
            return !t?.closest(INTERACTIVE_TARGET_SELECTOR);
        },
    }}
    use:rovingToolbar={{
        toolbarSelector: "[data-message-actions]",
        // Explicit marker rather than the action's default `button` selector:
        // the bar also hosts the emoji picker and the report dialog, whose
        // buttons must stay out of the roving set (and keep their own
        // tabindexes and arrow keys).
        itemSelector: "[data-message-action]:not([disabled])",
    }}
    use:swipePan={{
        enabled: swipeEnabledHere,
        editThresholdPx: currentEditThresholdPx,
        onEngage: onSwipeEngage,
        onMove: onSwipeMove,
        onRelease: onSwipeRelease,
        onCancel: onSwipeCancel,
    }}
>
    {#if selectionOn}
        <span
            aria-hidden="true"
            class="absolute start-4 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full border-2 grid place-items-center transition-colors {selected
                ? 'bg-zam-accent border-zam-accent text-white'
                : 'border-zam-textMuted'}"
        >
            {#if selected}<Check size={12} strokeWidth={3} />{/if}
        </span>
    {/if}
    <div class="swipe-shift flex gap-3 min-w-0 flex-1" style={swipeStyle}>
        <!-- Avatar column -->
        <div class="w-10 flex-shrink-0 mt-0.5" class:hidden={bubble.alignOwn}>
            {#if bubble.showAvatar}
                <button
                    onclick={(e) => {
                        e.stopPropagation();
                        openProfileCard(senderId, e.currentTarget);
                    }}
                    class="block rounded-full"
                    title={t("messageItem.viewProfile")}
                >
                    <Avatar
                        src={avatarSrc}
                        name={displayName}
                        id={senderId}
                        size={40}
                    />
                </button>
            {/if}
        </div>

        <!-- Content column -->
        <div
            class="flex-1 min-w-0"
            class:flex={bubble.alignOwn}
            class:flex-col={bubble.alignOwn}
            class:items-end={bubble.alignOwn}
        >
            <!-- Sender + timestamp -->
            {#if bubble.showSenderName}
                <div class="flex items-baseline gap-2 mb-0.5 min-w-0">
                    <button
                        onclick={(e) => {
                            e.stopPropagation();
                            openProfileCard(senderId, e.currentTarget);
                        }}
                        title={displayName}
                        style:color={nameColour}
                        class="min-w-0 truncate font-semibold text-sm text-zam-textPrimary hover:underline"
                    >
                        {@html renderPlainTextWithTwemoji(displayName)}
                    </button>
                    {#if senderTagIcon}
                        <PowerLevelTagBadge
                            tag={senderTagIcon}
                            showName={false}
                        />
                    {/if}
                    <span
                        class="text-xs text-zam-textMuted whitespace-nowrap flex-shrink-0"
                        title={fullTimestamp(timestamp)}
                        >{messageTimestamp(timestamp)}</span
                    >
                    {#if shield}
                        <EventShield {shield} />
                    {/if}
                    <MessageDecorations {decorations} />
                </div>
            {:else if bubble.showTimeOnlyHeader}
                <div class="flex items-baseline gap-2 mb-0.5 justify-end">
                    <span
                        class="text-xs text-zam-textMuted whitespace-nowrap flex-shrink-0"
                        title={fullTimestamp(timestamp)}
                        >{messageTimestamp(timestamp)}</span
                    >
                    {#if shield}
                        <EventShield {shield} />
                    {/if}
                    <MessageDecorations {decorations} />
                </div>
            {:else if shield || decorations.length}
                <!-- Grouped messages have no header row, but a shield/decoration
                 must never vanish just because a message follows one from the
                 same sender. This borrows the header row's shape so the badges
                 land in the same column position they would have had above. -->
                <div class="flex items-baseline gap-2 mb-0.5">
                    {#if shield}
                        <EventShield {shield} />
                    {/if}
                    <MessageDecorations {decorations} />
                </div>
            {/if}

            <!-- The player row for uploaded audio, and for tracker
             modules sent as m.file. -->
            {#snippet audioCard()}
                <div
                    class="flex items-center gap-3 p-3 bg-zam-backgroundTertiary rounded-lg mt-1 max-w-sm w-full"
                >
                    <!-- MIDI's own player below takes over the play button. -->
                    {#if !(audioIsMidi && audioBlobUrl)}
                        <!-- svelte-ignore a11y_consider_explicit_label -->
                        <button
                            onclick={() => {
                                if (audioBlobUrl) return;
                                if (audioFailed) {
                                    audioFailed = false;
                                    audioAttempt++;
                                } else {
                                    audioClicked = true;
                                }
                            }}
                            class="w-8 h-8 rounded-full bg-zam-accent flex-shrink-0 flex items-center justify-center disabled:opacity-50"
                            disabled={audioLoading}
                        >
                            {#if audioLoading || (audioStreamUrl && !audioStreamReady)}
                                <div
                                    class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"
                                ></div>
                            {:else if !audioBlobUrl && !audioStreamUrl}
                                <svg
                                    class="w-4 h-4 text-white ms-0.5"
                                    fill="currentColor"
                                    viewBox="0 0 24 24"
                                    ><path d="M8 5v14l11-7z" /></svg
                                >
                            {:else}
                                <svg
                                    class="w-4 h-4 text-white"
                                    fill="currentColor"
                                    viewBox="0 0 24 24"
                                    ><path
                                        d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z"
                                    /></svg
                                >
                            {/if}
                        </button>
                    {/if}
                    <div class="flex-1 min-w-0">
                        <p
                            class="text-zam-textPrimary text-xs font-medium truncate mb-1"
                        >
                            {mediaFilename || t("messageItem.audio")}
                        </p>
                        {#snippet audioBar()}
                            {#if audioProgress?.total}
                                <div
                                    class="mt-1 h-1 rounded-full bg-zam-backgroundSecondary overflow-hidden"
                                    role="progressbar"
                                    aria-label={t("common.loading")}
                                    aria-valuemin="0"
                                    aria-valuemax="100"
                                    aria-valuenow={Math.round(
                                        (audioProgress.loaded /
                                            audioProgress.total) *
                                            100,
                                    )}
                                >
                                    <div
                                        class="h-full bg-zam-accent transition-[width] duration-150"
                                        style="width: {Math.round(
                                            (audioProgress.loaded /
                                                audioProgress.total) *
                                                100,
                                        )}%"
                                    ></div>
                                </div>
                            {/if}
                        {/snippet}
                        {#if audioStreamUrl}
                            <!-- svelte-ignore a11y_media_has_caption -->
                            <audio
                                controls
                                autoplay
                                use:rememberVolume
                                use:authedVideoSrc={{
                                    url: audioStreamUrl,
                                    mimetype: (
                                        content?.info as
                                            { mimetype?: string } | undefined
                                    )?.mimetype,
                                    decrypt:
                                        (content?.file as
                                            EncryptedFile | undefined) ??
                                        undefined,
                                    expectedSize: (
                                        content?.info as
                                            { size?: number } | undefined
                                    )?.size,
                                    onProgress: (p) => (audioProgress = p),
                                    onError: () => (audioStreamFailed = true),
                                }}
                                oncanplay={() => (audioStreamReady = true)}
                                onerror={() => (audioStreamFailed = true)}
                                class="w-full h-8"
                            ></audio>
                            {#if !audioStreamReady}{@render audioBar()}{/if}
                        {:else if audioIsMidi && audioBlobUrl}
                            {#await loadMidiPlayer() then { default: MidiPlayer }}
                                <MidiPlayer
                                    midiUrl={audioBlobUrl}
                                    onfail={() => {
                                        audioBlobUrl = null;
                                        audioFailed = true;
                                    }}
                                />
                            {/await}
                        {:else if audioBlobUrl}
                            <!-- For trackers, this <audio>'s own
                             download saves the rendered WAV; the button
                             beside it saves the original. -->
                            <!-- svelte-ignore a11y_media_has_caption -->
                            <audio
                                controls
                                autoplay
                                use:rememberVolume
                                src={audioBlobUrl}
                                onerror={() => {
                                    // A codec this browser can't play.
                                    audioBlobUrl = null;
                                    audioFailed = true;
                                }}
                                class="w-full h-8"
                            ></audio>
                        {:else}
                            <p
                                class="text-xs {audioMode === 'failed'
                                    ? 'text-zam-danger'
                                    : 'text-zam-textMuted'}"
                            >
                                {audioStatusLabel(audioMode)}
                            </p>
                            {#if audioLoading}{@render audioBar()}{/if}
                        {/if}
                    </div>
                    <!-- A tracker sent as m.file has the file card's
                     download button under this already. -->
                    {#if msgtype !== "m.file" && (content?.file || content?.url)}
                        <button
                            onclick={downloadAttachment}
                            class="icon-button p-1.5 flex-shrink-0"
                            title={t("messageItem.download")}
                            aria-label={t("messageItem.download")}
                        >
                            <svg
                                class="w-5 h-5"
                                fill="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"
                                />
                            </svg>
                        </button>
                    {/if}
                </div>
            {/snippet}

            <!-- Media caption (MSC2530): rendered as a normal message above the
             media, so an image/video/etc. with a caption reads like a message
             followed by the attachment. -->
            {#snippet mediaCaption()}
                {#if hasCaption()}
                    <div
                        use:spoilers
                        use:relativeTimestamps={formattedBody()}
                        use:matrixLinks
                        use:themeCodeClicks
                        use:codeBlocks={{ key: eventId }}
                        use:bodyImageGallery={{ onOpen: openBodyGallery }}
                        dir="auto"
                        class="message-body text-sm text-zam-textPrimary leading-relaxed break-words"
                        class:message-pending={isPending}
                        class:emoji-only={emojiOnly}
                        class:text-zam-textMuted={awaitingHiddenEdit}
                        aria-label={awaitingHiddenEdit
                            ? t("messageItem.messageLoading")
                            : undefined}
                    >
                        {#if formattedBody()}
                            {@html withThemeCodes(
                                withTwemoji(sanitize(formattedBody()!)),
                            )}
                        {:else}
                            {@html withThemeCodes(
                                withTwemoji(plainToHtml(body())),
                            )}
                        {/if}
                        {#if isEdited}
                            <button
                                type="button"
                                class="edited-marker ms-1 bg-transparent p-0 text-xs text-zam-textMuted hover:underline"
                                title={t("editHistory.open")}
                                aria-label={t("editHistory.open")}
                                onclick={onEditedLabelClick}
                                >{t("messageItem.edited")}</button
                            >
                        {/if}
                    </div>
                    {#if settingsState.linkPreviewsEnabled}
                        {#each captionLinkedUrls as url (url)}
                            <LinkPreview
                                {url}
                                bundled={readBundledPreview(content, url)}
                                roomId={room.roomId}
                                {eventId}
                                own={isOwnMessage}
                            />
                        {/each}
                    {/if}
                {/if}
            {/snippet}

            <div
                bind:this={stickerSurfaceEl}
                data-sticker-surface={eventId}
                data-sticker-room-id={room.roomId}
                data-sticker-align={bubble.alignOwn ? "end" : "start"}
                data-sticker-eligible={canReceiveStickers ? "true" : undefined}
                class="relative min-w-0 w-full {bubble.alignOwn
                    ? 'flex flex-col items-end'
                    : ''}"
            >
                <!-- MSC4553 forward: a label, the original in a quoted block, and
                 where it came from. `contents` leaves a plain message's layout
                 untouched. -->
                {#if forward}
                    <div
                        class="forward-label flex min-w-0 items-center gap-1 text-xs italic text-zam-textMuted"
                    >
                        <CornerUpRight size={12} class="flex-shrink-0" />
                        <span class="truncate"
                            >{forwardSenderName
                                ? t("messageItem.forwardedFrom", {
                                      name: forwardSenderName,
                                  })
                                : t("messageItem.forwarded")}</span
                        >
                    </div>
                {/if}
                <div
                    class={forward
                        ? "forward-block mt-0.5 border-s-[3px] border-zam-divider ps-3 min-w-0 max-w-full"
                        : "contents"}
                >
                    <div class={bubbleClass}>
                        <!-- Reply quote block -->
                        {#if replyTarget && replyTargetSender && replyTargetBody}
                            <!--
                            A real <button>, not `role="button"`: the quote renders only
                            plain-text spans (no {@html}, no link, no nested control), so
                            the native element is safe — and it gets Enter/Space activation
                            through the SAME onclick instead of a hand-rolled key handler.
                            `w-full text-start` restores the <div>'s box, which the UA button
                            styles would otherwise shrink-wrap and centre.

                            The purpose is an sr-only child, NOT `aria-label`: aria-label
                            (accname 2C) beats name-from-content (2F), so labelling the
                            button would hide the quoted sender and body from assistive tech
                            altogether — the one thing the quote exists to convey. As a
                            child it prefixes them instead. `sr-only` is position:absolute,
                            so it is out of flow and adds no flex item and no `gap-1` gap.
                        -->
                            <button
                                type="button"
                                class="reply-quote flex w-full text-start items-start gap-1 mb-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-zam-accent"
                                class:justify-end={bubble.alignOwn}
                                onclick={(e) => {
                                    e.preventDefault();
                                    jumpToReply(replyTarget.getId()!);
                                }}
                            >
                                <span class="sr-only"
                                    >{t(
                                        "messageItem.jumpToTheRepliedToMessage",
                                    )}</span
                                >
                                <Reply
                                    class="w-3.5 h-3.5 text-zam-textMuted flex-shrink-0 self-center"
                                />
                                <div
                                    class="w-0.5 bg-zam-textMuted rounded-full self-stretch flex-shrink-0 opacity-60"
                                ></div>
                                <div class="flex items-center gap-1.5 min-w-0">
                                    <span
                                        class="text-xs font-semibold text-zam-textSecondary flex-shrink-0"
                                    >
                                        {@html renderPlainTextWithTwemoji(
                                            replyTargetSender,
                                        )}
                                    </span>
                                    <span
                                        class="text-xs text-zam-textSecondary truncate opacity-80"
                                    >
                                        {#each replyTargetParts as part, i (i)}{#if part.kind === "emote"}<img
                                                    src={mxcToHttp(part.mxc)}
                                                    alt={part.name}
                                                    title={part.name}
                                                    class="inline-block w-4 h-4 object-contain align-text-bottom"
                                                />{:else}{part.text}{/if}{/each}
                                    </span>
                                </div>
                            </button>
                        {:else if inReplyToId}
                            <!-- Referenced event not in timeline — clickable to load context -->
                            {@const fallbackLine = (() => {
                                const body: string = content?.body ?? "";
                                const line = body.split("\n")[0];
                                if (!line.startsWith("> ")) return null;
                                // Format: "> <@sender:server> text" or "> * <@sender:server> text"
                                const m = line.match(
                                    /^> (?:\* )?<(@[^>]+)> ?(.*)/,
                                );
                                return m ? { sender: m[1], text: m[2] } : null;
                            })()}
                            <!-- Same <button> choice, and the same sr-only-child labelling, as
                             the resolved quote above, so both previews behave identically
                             from the keyboard and read identically to assistive tech. -->
                            <button
                                type="button"
                                class="reply-quote flex w-full text-start items-start gap-1 mb-1 rounded opacity-60 hover:opacity-80 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-zam-accent"
                                class:justify-end={bubble.alignOwn}
                                onclick={(e) => {
                                    e.preventDefault();
                                    jumpToReply(inReplyToId);
                                }}
                            >
                                <span class="sr-only"
                                    >{t(
                                        "messageItem.jumpToTheRepliedToMessage",
                                    )}</span
                                >
                                <div
                                    class="w-0.5 bg-zam-textMuted rounded-full self-stretch flex-shrink-0"
                                ></div>
                                <div class="flex items-center gap-1.5 min-w-0">
                                    {#if fallbackLine}
                                        <span
                                            class="text-xs font-semibold text-zam-textSecondary flex-shrink-0"
                                            >{fallbackLine.sender}</span
                                        >
                                        <span
                                            class="text-xs text-zam-textMuted truncate"
                                            >{fallbackLine.text || "…"}</span
                                        >
                                    {:else}
                                        <!-- Only a genuinely redacted parent is "deleted". A
                                             present-but-bodyless parent is either still
                                             decrypting (encrypted room, keys not yet applied)
                                             or a non-message type (sticker/poll) — call that
                                             "unavailable", not "deleted", so a decrypting
                                             target is not mislabelled. No parent = not loaded. -->
                                        <span
                                            class="text-xs text-zam-textMuted italic"
                                            >{!replyTarget
                                                ? t(
                                                      "messageItem.originalMessageNotLoaded",
                                                  )
                                                : replyTarget.isRedacted()
                                                  ? t(
                                                        "messageItem.originalMessageDeleted",
                                                    )
                                                  : t(
                                                        "messageItem.originalMessageUnavailable",
                                                    )}</span
                                        >
                                    {/if}
                                </div>
                            </button>
                        {/if}

                        <!-- Message body -->
                        {#if isCallEvent}
                            {#if callSummary}
                                <CallEventCard summary={callSummary} {room} />
                            {/if}
                        {:else if isPoll}
                            <PollBody {event} {room} />
                        {:else if isFileOffer}
                            <FileOfferCard {event} />
                        {:else if gameInvite}
                            <GameInviteCard invite={gameInvite} />
                        {:else if pluginRenderer && !decryptionPending && !isUtd}
                            {@const r = pluginRenderer}
                            {@const ctx = {
                                roomId: room.roomId,
                                eventId,
                                sender: senderId,
                                type: eventType,
                                content: { ...(content ?? {}) },
                                timestamp,
                                isOwn: isOwnMessage,
                            }}
                            {#key pluginRenderKey}
                                <div
                                    class="message-body"
                                    data-zam-plugin-render
                                    use:pluginMount={(el) => r.render(el, ctx)}
                                ></div>
                            {/key}
                        {:else if decryptionPending}
                            <!-- Encrypted, not attempted/failed yet. Neutral copy: the
                     missing-keys line would be a claim we cannot make until the
                     decryption attempt actually fails. When it finishes the
                     decryption tick re-runs this derived timeline and the row
                     swaps to real content (or to the UTD branch below). -->
                            <div
                                class="message-body flex items-center gap-1.5 text-sm italic text-zam-textMuted leading-relaxed animate-pulse"
                            >
                                <Lock size={14} class="flex-shrink-0" />
                                <span>{DECRYPTING_MESSAGE_TEXT}</span>
                            </div>
                        {:else if isUtd}
                            <!-- E2EE UTD (unable-to-decrypt) placeholder. The row chrome
                     (avatar / sender / timestamp) is cleartext; only the body is
                     unavailable. When keys arrive mid-session the decryption tick
                     re-runs this derived timeline and the row swaps to real
                     content automatically. -->
                            <div
                                class="message-body flex items-center gap-1.5 text-sm italic text-zam-textMuted leading-relaxed"
                            >
                                <Lock size={14} class="flex-shrink-0" />
                                <span>{utdText}</span>
                                {#if utdRequestable}
                                    <button
                                        type="button"
                                        class="not-italic text-xs font-medium text-zam-accent hover:underline disabled:opacity-60 disabled:no-underline"
                                        title={t("messageItem.requestKeysHelp")}
                                        disabled={keyRequest !== "idle"}
                                        onclick={onRequestKeys}
                                        >{keyRequest === "idle"
                                            ? t("messageItem.requestKeys")
                                            : t(
                                                  "messageItem.keysRequested",
                                              )}</button
                                    >
                                {/if}
                            </div>
                        {:else if eventType === "m.sticker" && mediaHidden}
                            <HiddenMediaPlaceholder
                                kind="sticker"
                                width={hiddenMediaDims?.width}
                                height={hiddenMediaDims?.height}
                                onreveal={() => revealMedia(eventId)}
                            />
                        {:else if eventType === "m.sticker"}
                            {#if mediaImgRetry.src && !mediaImgRetry.failed}
                                {#if stickerBox}
                                    <img
                                        src={mediaImgRetry.src}
                                        use:cancelOffscreenImage={mediaImgRetry.src}
                                        alt={content?.body ?? "sticker"}
                                        width={stickerBox.width}
                                        height={stickerBox.height}
                                        class="max-w-full h-auto object-contain mt-1"
                                        loading="lazy"
                                        data-own-retry
                                        onerror={mediaImgRetry.onError}
                                        onload={keepSvgSticker}
                                    />
                                {:else}
                                    <img
                                        src={mediaImgRetry.src}
                                        use:cancelOffscreenImage={mediaImgRetry.src}
                                        alt={content?.body ?? "sticker"}
                                        class="max-w-48 max-h-48 object-contain mt-1"
                                        loading="lazy"
                                        data-own-retry
                                        onerror={mediaImgRetry.onError}
                                        onload={(e) => {
                                            keepSvgSticker(e);
                                            learnImageSize(mediaSizeKey)(e);
                                        }}
                                    />
                                {/if}
                            {:else if mediaImgRetry.failed}
                                {@render mediaLoadFailed()}
                            {/if}
                        {:else if isGallery && mediaHidden}
                            {@render mediaCaption()}
                            <HiddenMediaPlaceholder
                                kind="image"
                                onreveal={() => revealMedia(eventId)}
                            />
                        {:else if isGallery}
                            {@render mediaCaption()}
                            <GalleryBody
                                items={galleryItems(content)}
                                {eventId}
                                sender={senderId}
                                ts={timestamp}
                            />
                        {:else if msgtype === "m.image" && mediaHidden}
                            {@render mediaCaption()}
                            <HiddenMediaPlaceholder
                                kind="image"
                                width={hiddenMediaDims?.width}
                                height={hiddenMediaDims?.height}
                                onreveal={() => revealMedia(eventId)}
                            />
                        {:else if msgtype === "m.image"}
                            {@render mediaCaption()}
                            {@const file = content?.file as
                                EncryptedFile | undefined}
                            {@const thumb = file
                                ? encryptedImageThumbUrl
                                : imageThumbUrl()}
                            {@const full = file
                                ? encryptedImageFullUrl
                                : imageFullUrl()}
                            {@const spoilerHidden =
                                !spoilerRevealed && isSpoilerMedia(content)}
                            <div
                                class="relative w-fit max-w-full {spoilerHidden
                                    ? 'min-w-48 min-h-24'
                                    : ''}"
                            >
                                {#if spoilerHidden}
                                    <button
                                        type="button"
                                        class="absolute inset-x-0 bottom-0 top-1 z-10 flex items-center justify-center rounded-lg bg-[var(--zam-spoiler-bg)] text-sm font-bold uppercase tracking-wide text-zam-textPrimary hover:brightness-110"
                                        aria-label={t(
                                            "messageItem.revealSpoiler",
                                        )}
                                        onclick={() => (spoilerRevealed = true)}
                                    >
                                        {t("messageItem.spoiler")}
                                    </button>
                                {/if}
                                <div inert={spoilerHidden} class="contents">
                                    {#if oversizedTile && !(file && encryptedImageThumbUrl)}
                                        {@render oversizedImageTile()}
                                    {:else if file && imageDecrypting}
                                        <!-- The canvas is always mounted (the effect paints into
                         it) but only shown once a first partial frame is drawn.
                         With a sender thumbnail, that sits underneath at the
                         reserved size and the canvas paints over it. -->
                                        <!-- With a known box (imageBox) the placeholder takes the
                         final image's exact outer size, so the swap does not
                         move the timeline. Without one it is a small neutral
                         box. The thumbnail is never covered: download and
                         decrypt progress is a rim round the box's border. -->
                                        <div
                                            class="relative inline-block mt-1 max-w-full rounded-lg overflow-hidden bg-zam-backgroundSecondary {imageBox
                                                ? ''
                                                : senderThumbUrl
                                                  ? ''
                                                  : 'min-w-48 min-h-24'}"
                                            style={imageBox
                                                ? `width: ${imageBox.width}px; aspect-ratio: ${imageBox.width} / ${imageBox.height};`
                                                : undefined}
                                            aria-busy="true"
                                        >
                                            {#if imageBox && lowestStandIn}
                                                <img
                                                    src={lowestStandIn}
                                                    alt=""
                                                    aria-hidden="true"
                                                    class="absolute inset-0 w-full h-full object-cover scale-110 blur-lg pointer-events-none"
                                                />
                                            {/if}
                                            {#if senderThumbUrl}
                                                <!-- Positioned, or the blurred preview
                                                     above would be painted over it. -->
                                                <button
                                                    type="button"
                                                    class="relative block"
                                                    title={mediaFilename ||
                                                        undefined}
                                                    onclick={openImageUpload}
                                                >
                                                    <img
                                                        src={senderThumbUrl}
                                                        alt={mediaFilename}
                                                        use:fullImage={imageOriginal}
                                                        width={imageBox?.width}
                                                        height={imageBox?.height}
                                                        class="block rounded-lg {imageBox
                                                            ? 'max-w-full h-auto'
                                                            : 'max-w-lg max-h-96 w-auto h-auto'}"
                                                    />
                                                </button>
                                            {/if}
                                            <canvas
                                                use:frameSink={{
                                                    relay: imagePreview,
                                                    onFrame: (canvas) => {
                                                        imagePreviewing = true;
                                                        // Without a size the final <img>,
                                                        // and the canvas over it, would
                                                        // be 0 px high until it loads.
                                                        if (!imageBox) {
                                                            sizeFromPreview = true;
                                                            learnMediaSize(
                                                                mediaSizeKey,
                                                                canvas.width,
                                                                canvas.height,
                                                            );
                                                        }
                                                    },
                                                }}
                                                class={imageBox
                                                    ? "absolute inset-0 w-full h-full object-contain rounded-lg pointer-events-none"
                                                    : senderThumbUrl
                                                      ? "absolute inset-0 w-full h-full rounded-lg pointer-events-none"
                                                      : "block max-w-lg max-h-96 w-auto h-auto rounded-lg"}
                                                class:hidden={!imagePreviewing}
                                            ></canvas>
                                            <span class="sr-only"
                                                >{t(
                                                    "messageItem.decryptingImage",
                                                )}</span
                                            >
                                            <LoadingRim
                                                progress={imageFraction}
                                            />
                                        </div>
                                    {:else if file && imageDecryptFailure}
                                        <div
                                            class="flex items-center gap-2 p-3 bg-zam-backgroundSecondary rounded-lg mt-1 max-w-sm"
                                            role="alert"
                                        >
                                            <svg
                                                class="w-4 h-4 text-zam-danger"
                                                fill="currentColor"
                                                viewBox="0 0 24 24"
                                            >
                                                <path
                                                    d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"
                                                />
                                            </svg>
                                            <span
                                                class="text-xs text-zam-danger"
                                                >{mediaFailureLabel(
                                                    imageDecryptFailure,
                                                    "image",
                                                )}</span
                                            >
                                            {@render mediaRetryButton(
                                                () => imageDecryptAttempt++,
                                            )}
                                        </div>
                                    {:else if thumb && !mediaImgRetry.failed}
                                        <div
                                            class="relative inline-block group/img mt-1"
                                            use:touchReveal
                                        >
                                            <a
                                                class="relative block"
                                                href={full}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                onclick={(e) => {
                                                    e.preventDefault();
                                                    openImageUpload();
                                                }}
                                            >
                                                {#if imageBox}
                                                    <!-- `loading` before `src`: some engines ignore
                                                         it when it is set later. -->
                                                    <img
                                                        data-tap-target
                                                        loading={imagePreviewing
                                                            ? "eager"
                                                            : "lazy"}
                                                        src={mediaImgRetry.src}
                                                        use:cancelOffscreenImage={mediaImgRetry.src}
                                                        alt={mediaFilename}
                                                        title={mediaFilename ||
                                                            undefined}
                                                        width={imageBox.width}
                                                        height={imageBox.height}
                                                        style:aspect-ratio={imageTileLoaded
                                                            ? undefined
                                                            : `${imageBox.width} / ${imageBox.height}`}
                                                        class="max-w-full h-auto rounded-lg object-contain block"
                                                        use:fullImage={imageOriginal}
                                                        data-own-retry
                                                        onerror={mediaImgRetry.onError}
                                                        style={imageTilePlaceholder}
                                                        onload={onImageTileLoad}
                                                    />
                                                {:else}
                                                    <img
                                                        data-tap-target
                                                        loading={imagePreviewing
                                                            ? "eager"
                                                            : "lazy"}
                                                        src={mediaImgRetry.src}
                                                        use:cancelOffscreenImage={mediaImgRetry.src}
                                                        alt={mediaFilename}
                                                        title={mediaFilename ||
                                                            undefined}
                                                        class={isSvgImage
                                                            ? "w-96 max-w-full max-h-96 h-auto rounded-lg object-contain object-left block"
                                                            : "max-w-lg w-full max-h-96 rounded-lg object-contain block"}
                                                        use:fullImage={imageOriginal}
                                                        data-own-retry
                                                        onerror={mediaImgRetry.onError}
                                                        style={imageTilePlaceholder}
                                                        onload={(e) => {
                                                            onImageTileLoad(e);
                                                            // For a vector only the ratio matters: imageBox
                                                            // fits it, so a tall one isn't centred in a
                                                            // box wider than itself.
                                                            learnImageSize(
                                                                mediaSizeKey,
                                                            )(e);
                                                        }}
                                                    />
                                                {/if}
                                                {#if file && imagePreviewing && !imageTileLoaded}
                                                    <!-- Carries on with the last partial picture
                                                         until the tile behind it is painted. -->
                                                    <canvas
                                                        use:frameSink={{
                                                            relay: imagePreview,
                                                        }}
                                                        class="absolute inset-0 w-full h-full object-contain rounded-lg pointer-events-none"
                                                    ></canvas>
                                                {/if}
                                            </a>
                                            {#if canFavouriteImage}
                                                {@render favouriteStar(
                                                    mediaIsFavourited,
                                                    toggleMediaFavourite,
                                                    "top-1.5 end-1.5 opacity-0 group-hover/img:opacity-100 group-data-[touched]/img:opacity-100",
                                                )}
                                            {/if}
                                        </div>
                                        {#if uploadGallery}
                                            {@const ug = uploadGallery}
                                            {@const unav = galleryNav(
                                                ug.images.length,
                                                ug.index,
                                            )}
                                            {@const ucur = ug.images[ug.index]}
                                            {@const uprev = unav.prevIndex}
                                            {@const unext = unav.nextIndex}
                                            {#if ucur}
                                                <LazyLightbox
                                                    src={ucur.src}
                                                    alt={ucur.alt}
                                                    placeholders={ucur.placeholders}
                                                    dims={ucur.dims}
                                                    mimetype={ucur.mimetype}
                                                    neighbours={{
                                                        prev:
                                                            uprev !== null
                                                                ? ug.images[
                                                                      uprev
                                                                  ]
                                                                : null,
                                                        next:
                                                            unext !== null
                                                                ? ug.images[
                                                                      unext
                                                                  ]
                                                                : null,
                                                    }}
                                                    onClose={() =>
                                                        (uploadGallery = null)}
                                                    onPrev={uprev !== null
                                                        ? () =>
                                                              (uploadGallery = {
                                                                  images: ug.images,
                                                                  index: uprev,
                                                              })
                                                        : undefined}
                                                    onNext={unext !== null
                                                        ? () =>
                                                              (uploadGallery = {
                                                                  images: ug.images,
                                                                  index: unext,
                                                              })
                                                        : undefined}
                                                    position={galleryPositionLabel(
                                                        ug.images.length,
                                                        ug.index,
                                                    )}
                                                />
                                            {/if}
                                        {/if}
                                    {:else if thumb && mediaImgRetry.failed}
                                        {@render mediaLoadFailed()}
                                    {:else}
                                        <span
                                            class="text-xs text-zam-textMuted italic"
                                            >{t(
                                                "messageItem.imageUnavailable",
                                            )}</span
                                        >
                                    {/if}
                                </div>
                            </div>
                            <!-- Outside the branches above so an encrypted image's viewer,
                     opened on its thumbnail mid-decrypt, stays open when the
                     full image lands. -->
                            {#if imageLightboxOpen && (full || thumb || senderThumbUrl)}
                                <LazyLightbox
                                    src={full ?? ""}
                                    alt={mediaFilename}
                                    filename={mediaFilename || undefined}
                                    encryptedFile={file}
                                    placeholders={lightboxPlaceholders}
                                    preview={file ? imagePreview : null}
                                    dims={{ w: imgInfoW, h: imgInfoH }}
                                    mimetype={(
                                        content?.info as
                                            { mimetype?: string } | undefined
                                    )?.mimetype}
                                    favourite={!canFavouriteImage
                                        ? undefined
                                        : file
                                          ? {
                                                url: eventFavouriteKey(
                                                    encryptedFavouriteSource,
                                                ),
                                                previewUrl: eventFavouriteKey(
                                                    encryptedFavouriteSource,
                                                ),
                                                source: encryptedFavouriteSource,
                                                mxc: encryptedMxc,
                                            }
                                          : full
                                            ? {
                                                  url: full,
                                                  previewUrl: thumb ?? full,
                                                  mxc: imageMediaMxc,
                                                  name:
                                                      mediaFilename ||
                                                      undefined,
                                              }
                                            : undefined}
                                    onClose={() => (imageLightboxOpen = false)}
                                />
                            {/if}
                        {:else if msgtype === "m.video" && mediaHidden}
                            {@render mediaCaption()}
                            <HiddenMediaPlaceholder
                                kind="video"
                                width={hiddenMediaDims?.width}
                                height={hiddenMediaDims?.height}
                                onreveal={() => revealMedia(eventId)}
                            />
                        {:else if msgtype === "m.video"}
                            {@render mediaCaption()}
                            <MessageVideo
                                {content}
                                filename={mediaFilename}
                                favourite={videoLightboxFavourite}
                            >
                                {#snippet overlay(where: "poster" | "player")}
                                    {#if canFavouriteVideo}
                                        {@render favouriteStar(
                                            mediaIsFavourited,
                                            toggleMediaFavourite,
                                            "top-1.5 end-1.5 opacity-0 group-hover/vid:opacity-100 group-data-[touched]/vid:opacity-100 focus-visible:opacity-100",
                                        )}
                                    {/if}
                                {/snippet}
                            </MessageVideo>
                        {:else if msgtype === "m.audio"}
                            {@render mediaCaption()}
                            {#if soundMsg}
                                <SoundMessageChip sound={soundMsg} />
                            {:else if voiceMsg}
                                {@const file = content?.file as
                                    EncryptedFile | undefined}
                                <VoiceMessagePlayer
                                    mxcUrl={file
                                        ? undefined
                                        : (content?.url as string)}
                                    encryptedFile={file}
                                    mimetype={(
                                        content?.info as
                                            { mimetype?: string } | undefined
                                    )?.mimetype}
                                    waveform={voiceMsg.waveform}
                                    durationMs={voiceMsg.durationMs}
                                />
                                {#if pluginAnnotation}
                                    <p
                                        class="mt-1 max-w-sm text-sm whitespace-pre-wrap text-gray-300 select-text"
                                        class:animate-pulse={pluginAnnotation.busy}
                                    >
                                        {pluginAnnotation.text ?? "…"}
                                    </p>
                                {/if}
                            {:else}
                                {@render audioCard()}
                            {/if}
                        {:else if isVerificationRequest}
                            <VerificationRequestMessage
                                {eventId}
                                senderName={displayName}
                                isOwn={isOwnMessage}
                            />
                        {:else if msgtype === "m.location"}
                            {#await loadLocationBody() then { default: LocationBody }}
                                <LocationBody
                                    {content}
                                    senderName={displayName}
                                    senderAvatarUrl={avatarSrc}
                                    isSelf={isOwnMessage}
                                />
                            {/await}
                        {:else if msgtype === "m.file"}
                            {@const file = content?.file as
                                EncryptedFile | undefined}
                            {@const fileUrl = file
                                ? null
                                : mxcToHttp(content?.url as string)}
                            {@const fileSize = (content?.info as any)?.size}
                            {@const fileName = mediaFilename}
                            {@const isSwf = fileName
                                .toLowerCase()
                                .endsWith(".swf")}
                            {@render mediaCaption()}
                            {#if isSwf && (file || fileUrl)}
                                {#await loadSwfEmbed() then { default: SwfEmbed }}
                                    <SwfEmbed
                                        getSrc={() =>
                                            file
                                                ? fetchDecryptedAttachmentBlob(
                                                      file,
                                                      (
                                                          content?.info as
                                                              | {
                                                                    mimetype?: string;
                                                                }
                                                              | undefined
                                                      )?.mimetype,
                                                  )
                                                : fetchAttachmentBlob(fileUrl!)}
                                    />
                                {/await}
                            {/if}
                            {#if fileHasAudioPlayer}
                                {@render audioCard()}
                            {/if}
                            <!-- svelte-ignore a11y_no_static_element_interactions -->
                            <div
                                class="flex items-center gap-2 p-3 bg-zam-backgroundSecondary rounded-lg mt-1 max-w-sm w-full"
                            >
                                <svg
                                    class="w-8 h-8 text-zam-accent flex-shrink-0"
                                    fill="currentColor"
                                    viewBox="0 0 24 24"
                                >
                                    <path
                                        d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6zm4 18H6V4h7v5h5v11z"
                                    />
                                </svg>
                                <div class="min-w-0 flex-1">
                                    <p
                                        class="text-zam-textPrimary text-sm font-medium truncate"
                                    >
                                        {fileName}
                                    </p>
                                    <p class="text-zam-textMuted text-xs">
                                        {#if fileSize}{fileSize / 1024 < 1024
                                                ? t("messageItem.kb", {
                                                      toFixed: (
                                                          fileSize / 1024
                                                      ).toFixed(1),
                                                  })
                                                : t("messageItem.mb", {
                                                      toFixed: (
                                                          fileSize / 1048576
                                                      ).toFixed(1),
                                                  })}{:else}{t(
                                                "messageItem.fileAttachment",
                                            )}{/if}
                                    </p>
                                </div>
                                {#if fileUrl || file}
                                    <button
                                        onclick={downloadAttachment}
                                        class="icon-button p-1.5 flex-shrink-0"
                                        title={t("messageItem.download")}
                                    >
                                        <svg
                                            class="w-5 h-5"
                                            fill="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path
                                                d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"
                                            />
                                        </svg>
                                    </button>
                                {/if}
                            </div>
                            {#if isWidgetHtmlFile(fileName, (content?.info as { mimetype?: string } | undefined)?.mimetype) && canManageWidgets(room.roomId)}
                                <button
                                    type="button"
                                    onclick={addFileAsWidget}
                                    disabled={addingWidget}
                                    class="mt-1 flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-medium text-zam-accent bg-zam-backgroundTertiary hover:bg-hover transition-colors disabled:opacity-50"
                                >
                                    <LayoutGrid size={14} aria-hidden="true" />
                                    {t("widgets.bundle.addAsWidget")}
                                </button>
                            {/if}
                        {:else}
                            <div
                                use:spoilers
                                use:relativeTimestamps={formattedBody()}
                                use:matrixLinks
                                use:themeCodeClicks
                                use:codeBlocks={{ key: eventId }}
                                use:bodyImageGallery={{
                                    onOpen: openBodyGallery,
                                }}
                                dir="auto"
                                class="message-body text-sm text-zam-textPrimary leading-relaxed break-words"
                                class:message-pending={isPending}
                                class:text-zam-textMuted={awaitingHiddenEdit}
                                aria-label={awaitingHiddenEdit
                                    ? t("messageItem.messageLoading")
                                    : undefined}
                                class:emoji-only={emojiOnly}
                                class:italic={msgtype === "m.emote"}
                                class:opacity-70={msgtype === "m.notice"}
                            >
                                {#if msgtype === "m.emote"}
                                    <!-- m.emote: prefix the action with the sender's name so it
                             reads "* Name does something" even in grouped messages
                             where the header is hidden. Uses the same member-name
                             helper as the header (displayName). Rendered as its own
                             span, NEVER concatenated into the {@html} body (that
                             would corrupt the sanitized/escaped output). -->
                                    <span
                                        >* {@html renderPlainTextWithTwemoji(
                                            emoteActor,
                                        )}{" "}</span
                                    >
                                {/if}
                                {#if formattedBody()}
                                    {@html withThemeCodes(
                                        withTwemoji(sanitize(formattedBody()!)),
                                    )}
                                {:else}
                                    {@html withThemeCodes(
                                        withTwemoji(plainToHtml(body())),
                                    )}
                                {/if}
                                {#if isEdited}
                                    <button
                                        type="button"
                                        class="edited-marker ms-1 bg-transparent p-0 text-xs text-zam-textMuted hover:underline"
                                        title={t("editHistory.open")}
                                        aria-label={t("editHistory.open")}
                                        onclick={onEditedLabelClick}
                                        >{t("messageItem.edited")}</button
                                    >
                                {/if}
                                {#if receiptSpacerWidth > 0}
                                    <!-- Zero-height stand-in for the out-of-flow receipt
                             cluster: free when the last line has room, and wraps
                             to its own line when the text would otherwise run
                             under the avatars at the row's bottom corner. -->
                                    <span
                                        aria-hidden="true"
                                        data-receipt-spacer
                                        class="inline-block h-0 align-baseline"
                                        style="width: {receiptSpacerWidth}px"
                                    ></span>
                                {/if}
                            </div>
                            {#each eventLinks as link (link.href)}
                                <MessageEmbed
                                    {link}
                                    currentRoomId={room.roomId}
                                    onOpen={() => openMatrixTarget(link)}
                                />
                            {/each}
                            {#if settingsState.linkPreviewsEnabled}
                                {#each linkedUrls as url (url)}
                                    <LinkPreview
                                        {url}
                                        bundled={readBundledPreview(
                                            content,
                                            url,
                                        )}
                                        roomId={room.roomId}
                                        {eventId}
                                        own={isOwnMessage}
                                    />
                                {/each}
                            {/if}
                        {/if}
                    </div>
                    {#if forward && (forwardRoomName || forward.ts)}
                        {@const fwdTs = forward.ts}
                        {@const footer = [
                            forwardRoomName,
                            fwdTs ? messageTimestamp(fwdTs) : null,
                        ]
                            .filter(Boolean)
                            .join(" · ")}
                        {#if forwardLink}
                            {@const link = forwardLink}
                            <button
                                type="button"
                                class="forward-source mt-1 block max-w-full truncate text-start text-xs text-zam-textMuted hover:text-zam-textPrimary hover:underline"
                                title={fwdTs ? fullTimestamp(fwdTs) : undefined}
                                onclick={() => openMatrixTarget(link)}
                                >{@html renderPlainTextWithTwemoji(
                                    footer,
                                )}</button
                            >
                        {:else}
                            <p
                                class="forward-source mt-1 truncate text-xs text-zam-textMuted"
                                title={fwdTs ? fullTimestamp(fwdTs) : undefined}
                            >
                                {@html renderPlainTextWithTwemoji(footer)}
                            </p>
                        {/if}
                    {/if}
                </div>
                {#if attachedStickers.length > 0}
                    <MessageStickerLayer
                        {room}
                        {eventId}
                        stickers={attachedStickers}
                        surfaceEl={stickerSurfaceEl}
                        alignOwn={bubble.alignOwn}
                        hidden={stickersHidden}
                        onHide={() => (stickersHidden = true)}
                    />
                {/if}
            </div>
            {#if attachedStickers.length > 0 && stickersHidden}
                <button
                    type="button"
                    onclick={() => (stickersHidden = false)}
                    class="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-zam-backgroundTertiary border border-zam-divider text-zam-textMuted hover:text-zam-textPrimary hover:border-zam-accent transition-colors"
                >
                    {t("stickerAttachment.showCount", {
                        count: attachedStickers.length,
                    })}
                </button>
            {/if}
            {#if widgetLaunch && !decryptionPending && !isUtd}
                <button
                    type="button"
                    onclick={launchWidget}
                    class="mt-1 flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-medium text-zam-accent bg-zam-backgroundTertiary hover:bg-hover transition-colors"
                >
                    <LayoutGrid size={14} aria-hidden="true" />
                    {t("widgetLaunch.open")}
                </button>
            {/if}

            <!-- Paged lightbox for this message's OWN inline body images. A single
             media image opens with no dead nav; ≥2 page with the chevrons /
             arrow keys. Mounted once at row level so it covers both the text
             body and a media caption. -->
            {#if bodyGallery}
                {@const g = bodyGallery}
                {@const nav = galleryNav(g.images.length, g.index)}
                {@const cur = g.images[g.index]}
                {@const prev = nav.prevIndex}
                {@const next = nav.nextIndex}
                {#if cur}
                    <LazyLightbox
                        src={cur.src}
                        alt={cur.alt}
                        placeholders={cur.placeholders}
                        dims={cur.dims}
                        neighbours={{
                            prev: prev !== null ? g.images[prev] : null,
                            next: next !== null ? g.images[next] : null,
                        }}
                        onClose={() => (bodyGallery = null)}
                        onPrev={prev !== null
                            ? () =>
                                  (bodyGallery = {
                                      images: g.images,
                                      index: prev,
                                  })
                            : undefined}
                        onNext={next !== null
                            ? () =>
                                  (bodyGallery = {
                                      images: g.images,
                                      index: next,
                                  })
                            : undefined}
                        position={galleryPositionLabel(
                            g.images.length,
                            g.index,
                        )}
                    />
                {/if}
            {/if}

            <!-- Thread summary chip (root only, once replies are diverted).
                 Only where opening the thread is possible: the thread panel's
                 own header renders the root without a handler. -->
            {#if isThreadRoot && onOpenThread}
                <button
                    onclick={(e) => {
                        // a tap on the row itself would select the message
                        e.stopPropagation();
                        onOpenThread?.(eventId);
                    }}
                    class="flex w-fit max-w-full items-center gap-1.5 h-[26px] mt-0.5 ps-[5px] pe-2 rounded text-xs text-zam-textMuted bg-zam-backgroundSecondary border border-zam-divider hover:border-zam-accent/50 transition-colors"
                    title={t("messageItem.openThread")}
                >
                    <span class="flex flex-shrink-0">
                        {#each threadSummary.repliers as userId, i (userId)}
                            <span
                                class="flex rounded-full {i > 0
                                    ? '-ms-[5px] ring-[1.5px] ring-zam-backgroundSecondary'
                                    : ''}"
                            >
                                <Avatar
                                    src={getMemberAvatar(room, userId)}
                                    name={getMemberName(room, userId)}
                                    id={userId}
                                    size={16}
                                />
                            </span>
                        {/each}
                    </span>
                    {#if threadName}
                        <span
                            class="font-semibold text-zam-textPrimary truncate max-w-48"
                            >{@html renderPlainTextWithTwemoji(
                                threadName,
                            )}</span
                        >
                    {/if}
                    <span class="flex-shrink-0 font-semibold text-zam-accent"
                        >{t("common.replyCount", {
                            count: threadSummary.count,
                        })}</span
                    >
                    {#if threadSummary.latestTs > 0}
                        <span class="flex-shrink-0"
                            >{timeOnly(threadSummary.latestTs)}</span
                        >
                    {/if}
                </button>
            {/if}

            <!-- Discord thread bridged by ZDMB from this message: opens (or
                 joins, then opens) the thread's own room. -->
            {#if bridgedChip}
                {@const chip = bridgedChip}
                <button
                    onclick={() => void openBridgedThread(chip.roomId)}
                    class="flex items-center gap-1.5 mt-0.5 max-w-full w-fit px-1.5 py-0.5 rounded text-xs text-zam-textMuted bg-zam-backgroundSecondary border border-zam-divider hover:text-zam-textPrimary hover:border-zam-accent/50 transition-colors"
                    title={chip.joined
                        ? t("messageItem.openThread")
                        : t("bridgedThreads.joinThread")}
                >
                    <MessagesSquare size={12} class="flex-shrink-0" />
                    <span
                        class="font-semibold text-zam-textPrimary truncate max-w-48"
                        >{@html renderPlainTextWithTwemoji(chip.name)}</span
                    >
                    {#if chip.numMembers !== null}
                        <span class="flex-shrink-0">&middot;</span>
                        <span class="flex-shrink-0"
                            >{t("bridgedThreads.memberCount", {
                                count: chip.numMembers,
                            })}</span
                        >
                    {/if}
                    {#if !chip.joined}
                        <span class="flex-shrink-0">&middot;</span>
                        <span class="flex-shrink-0 text-zam-accent"
                            >{t("bridgedThreads.joinThread")}</span
                        >
                    {:else if chip.highlight > 0}
                        <PingBadge count={chip.highlight} />
                    {:else if chip.unread}
                        <span
                            class="flex-shrink-0 w-2 h-2 rounded-full bg-zam-textPrimary"
                        ></span>
                    {/if}
                    <ChevronRight size={12} class="flex-shrink-0" />
                </button>
            {/if}

            <!-- Reactions (reserve right clearance on touch so the wrapped reaction
             row never runs under the out-of-flow read-receipt overlay; not needed
             when own bubbles are right-aligned — the overlay is on the LEFT then) -->
            {#if hasReactions}
                <div
                    class:pe-14={interfaceState.isTouchscreen &&
                        receipts.length > 0 &&
                        !bubble.alignOwn}
                    class:flex={bubble.alignOwn}
                    class:justify-end={bubble.alignOwn}
                >
                    <Reactions
                        {eventId}
                        {room}
                        {reactionTick}
                        canAdd={mayReact}
                    />
                </div>
            {/if}

            <!-- Failed-send indicator: retry or delete a NOT_SENT local echo -->
            {#if isFailed}
                <div
                    class="flex items-center gap-2 px-4 py-0.5 text-xs text-zam-danger"
                >
                    <svg
                        class="w-4 h-4 flex-shrink-0"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                    >
                        <circle cx="12" cy="12" r="10" />
                        <line x1="12" y1="8" x2="12" y2="12" />
                        <line x1="12" y1="16" x2="12.01" y2="16" />
                    </svg>
                    <span>
                        {policyRefusalText ??
                            (isSendBlocked(event.error)
                                ? t("messageItem.waitingOnEarlier")
                                : t("messageItem.failedToSend"))}
                    </span>
                    <button
                        class="font-semibold underline hover:no-underline disabled:opacity-50"
                        disabled={isResending}
                        onclick={retrySend}
                    >
                        {isResending
                            ? t("messageItem.retrying")
                            : t("common.retry")}
                    </button>
                    <span class="text-zam-textMuted">·</span>
                    <button
                        class="font-semibold underline hover:no-underline"
                        onclick={() => deleteFailedMessage(event)}
                    >
                        {t("common.delete")}
                    </button>
                </div>
            {/if}

            <!-- Read receipts: absolutely anchored to the row's bottom corner (the
             row is `relative`), OUT OF FLOW, so receipts appearing or moving
             between messages never reflows the timeline. Anchored bottom-RIGHT
             by default; when own bubbles are right-aligned the bubble hugs the
             right edge, so the cluster moves to the bottom-LEFT to clear it. -->
            {#if receipts.length > 0}
                <button
                    type="button"
                    onclick={openReaderList}
                    aria-label={t("messageItem.showWhoReadThisMessage")}
                    title={t("messageItem.readThis", {
                        count: receipts.length,
                    })}
                    bind:this={receiptClusterEl}
                    class="absolute bottom-0 flex items-center justify-center gap-0.5 max-w-[45%] min-h-6 min-w-6 rounded pointer-events-auto"
                    class:end-4={!bubble.alignOwn}
                    class:start-4={bubble.alignOwn}
                >
                    {#each receiptCluster.shown as r (r.userId)}
                        <!-- Glides from the message the receipt left. -->
                        <span
                            class="flex"
                            data-receipt-key={receiptGlideKey(
                                room.roomId,
                                r.userId,
                            )}
                            use:receiptGlide
                        >
                            <Avatar
                                src={r.avatarUrl}
                                name={r.name}
                                id={r.userId}
                                size={16}
                            />
                        </span>
                    {/each}
                    {#if receiptCluster.overflow > 0}
                        <span class="text-[10px] text-zam-textMuted ms-1"
                            >+{receiptCluster.overflow}</span
                        >
                    {/if}
                </button>
                {#if readerOpen}
                    <ReactorPopover
                        reactors={receiptReaderList.shown.map((r) => ({
                            userId: r.userId,
                            name: r.name,
                            avatarUrl: r.avatarUrl,
                            ts: r.ts,
                        }))}
                        overflow={receiptReaderList.overflow}
                        touch={readerTouch}
                        desktopDismiss
                        x={readerX}
                        y={readerY}
                        onClose={closeReaderList}
                        modalId="read-receipts"
                        dialogLabel={t("messageItem.readBy")}
                    />
                {/if}
            {/if}

            <!-- Inline timestamp (non-grouped messages, shows on hover).
                 Ends 8px before the content column (px-4 + w-10 + gap-3 =
                 68px), since "10:56 PM" is wider than the avatar column; a
                 longer time spills toward the row edge, not the content. -->
            {#if bubble.showInlineHoverTime}
                <span
                    class="absolute start-0 w-[60px] flex justify-end whitespace-nowrap top-1/2 -translate-y-1/2 text-xs text-zam-textMuted opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none select-none"
                >
                    {timeOnly(timestamp)}
                </span>
            {/if}
        </div>
    </div>
    {#if swipeDx < 0 && !isFailed}
        {@const reveal = swipeRevealStyle(swipeDx)}
        <div
            class="absolute end-3 top-1/2 pointer-events-none"
            style="opacity: {reveal.opacity}; transform: translateY(-50%) scale({reveal.scale});"
            aria-hidden="true"
        >
            <div
                class="flex items-center justify-center w-9 h-9 rounded-full transition-colors {swipeRevealIcon ===
                'edit'
                    ? 'bg-zam-backgroundTertiary text-zam-textPrimary'
                    : swipeRevealIcon === 'reply'
                      ? 'bg-zam-accent text-white'
                      : 'bg-zam-backgroundTertiary text-zam-textSecondary'} {swipeRevealIcon !==
                    'none' && motionOK()
                    ? 'swipe-armed-pop'
                    : ''}"
            >
                {#if swipeRevealIcon === "edit"}
                    <Pencil class="w-4 h-4" />
                {:else}
                    <Reply class="w-4 h-4" />
                {/if}
            </div>
        </div>
    {/if}

    <!--
        Hover action bar: always visible when a picker/dialog is open, otherwise
        on group-hover OR *keyboard* focus. The focus reveal is what makes the
        bar keyboard reachable — the row itself is the already-focusable element
        that triggers it (a `display:none` bar can't reveal itself), and
        `use:rovingToolbar` on the row keeps the whole bar to one tab stop.

        It is `:focus-visible`, NOT `:focus-within`: the row is `tabindex="0"`,
        so a plain click/tap on message text focuses it, and `:focus-within`
        would then leave the bar stuck open with nothing to blur it (two bars
        visible at once on desktop; tap-to-dismiss dead on touch). Both forms
        are needed — `group-focus-visible` for the row itself being focused,
        and `group-has-[:focus-visible]` for a focused button inside the bar,
        because `:has()` only matches descendants.

        The HOVER reveal stays pointer-gated even though `group` no longer is.
        Mobile browsers apply `:hover` on tap and hold it until the next tap
        elsewhere, so an ungated `group-hover:flex` would pin the bar open
        after the tap that clears `selectedMessageId` — tap-to-dismiss dead,
        and a scrolled-away row left wearing a floating bar. Before this branch
        the row carried no `group` at all on touch, which is what kept
        `group-hover:` from ever matching; the class here restores exactly that
        while leaving `group` itself unconditional for the focus reveal.

        The FOCUS reveals are suppressed for the whole inline-edit session.
        `:focus-visible` matches a focused text-entry element whatever the
        modality, so the edit <textarea> (a descendant of this row) otherwise
        keeps `group-has-[:focus-visible]` true from the moment Edit is
        clicked — pinning this row's bar open while the pointer hovers another
        row's, two floating bars at once. Hover is left alone: it follows the
        pointer, so it cannot pin anything.

        The bar is only MOUNTED while the row is hovered, focused or pinned
        (`mountActionBar`, utils/actionBarMount.ts); the classes below still
        decide whether a mounted bar shows. Focus mounts it on the row's
        `focusin`, before the Tab that moves into it, and rovingToolbar re-syncs
        tabindexes on that Tab.
    -->
    {#if mountActionBar}
        <div
            data-message-actions
            role="toolbar"
            aria-label={t("messageItem.messageActions")}
            class="{actionBarPinned
                ? 'flex'
                : `hidden ${
                      interfaceState.isTouchscreen ? '' : 'group-hover:flex'
                  } group-focus-visible:flex group-has-[:focus-visible]:flex`} absolute end-4 top-0 -translate-y-3/4 items-center gap-1 bg-zam-backgroundSecondary border border-zam-divider rounded-lg px-1 py-0.5 shadow-md z-20"
        >
            {#if !interfaceState.isTouchscreen && canEditMessage}
                <button
                    data-message-action
                    onclick={() => onStartEdit?.(event)}
                    class="icon-button p-1.5"
                    title={t("messageItem.editMessage")}
                    aria-label={t("messageItem.editMessage")}
                >
                    <Pencil size={16} />
                </button>
            {/if}
            {#each hoverQuickReactions as item, i (i)}
                {@const label =
                    item.kind === "unicode"
                        ? item.emoji
                        : `:${item.shortcode}:`}
                <button
                    data-message-action
                    onclick={() => quickReact(item)}
                    class="p-1.5 rounded hover:bg-hover transition-colors flex items-center justify-center"
                    title={t("messageItem.reactWith", { emoji: label })}
                    aria-label={t("messageItem.reactWith", { emoji: label })}
                >
                    <QuickReactionGlyph {item} />
                </button>
            {/each}
            <!-- Add reaction -->
            {#if mayReact}
                <div class="relative">
                    <button
                        data-message-action
                        bind:this={reactionBtnEl}
                        onclick={() => {
                            if (showEmojiPicker) {
                                closeModal();
                            } else {
                                emojiPickerBelow =
                                    (reactionBtnEl?.getBoundingClientRect()
                                        .top ?? 400) < 400;
                                openReactionPicker();
                            }
                        }}
                        class="icon-button p-1.5"
                        title={t("messageItem.addReaction")}
                        aria-label={t("messageItem.addReaction")}
                        aria-expanded={showEmojiPicker}
                    >
                        <Smile size={16} />
                    </button>
                    {#if showEmojiPicker && !interfaceState.isTouchscreen}
                        <div
                            bind:this={emojiPickerEl}
                            class={emojiPickerBelow
                                ? "absolute top-full end-0 mt-1 z-50"
                                : "absolute bottom-full end-0 mb-1 z-50"}
                        >
                            <EmojiPicker
                                {room}
                                onSelect={(emoji) =>
                                    pickReaction(() =>
                                        sendReaction(
                                            room.roomId,
                                            eventId,
                                            emoji,
                                        ),
                                    )}
                                onSelectCustom={(emoji) =>
                                    pickReaction(() =>
                                        sendReaction(
                                            room.roomId,
                                            eventId,
                                            emoji.mxcUrl,
                                            emoji.shortcode,
                                        ),
                                    )}
                                onClose={closeModal}
                                onCreate={() =>
                                    openPackImageCreator({
                                        kind: "emoji",
                                        roomId: room.roomId,
                                    })}
                            />
                        </div>
                    {/if}
                </div>
            {/if}
            <button
                data-message-action
                onclick={() => onReply(event)}
                class="icon-button p-1.5"
                title={t("messageItem.reply")}
                aria-label={t("messageItem.reply")}
            >
                <Reply size={16} />
            </button>
            {#if interfaceState.isTouchscreen && canEditMessage}
                <!-- Mobile: on your own editable message Edit takes the
                 thread slot (thread moves into the ⋯ sheet). Desktop shows
                 Edit at the start of the bar instead. -->
                <button
                    data-message-action
                    onclick={() => onStartEdit?.(event)}
                    class="icon-button p-1.5"
                    title={t("messageItem.editMessage")}
                    aria-label={t("messageItem.editMessage")}
                >
                    <Pencil size={16} />
                </button>
            {:else if onOpenThread && (isThreadReply || !isRelatedEvent)}
                <button
                    data-message-action
                    onclick={() => onOpenThread(threadRootId)}
                    class="icon-button p-1.5"
                    title={isThreadReply
                        ? t("messageItem.openThread")
                        : t("messageItem.replyInThread")}
                    aria-label={isThreadReply
                        ? t("messageItem.openThread")
                        : t("messageItem.replyInThread")}
                >
                    <MessageSquareText size={16} />
                </button>
            {/if}
            {#if interfaceState.isTouchscreen && (eventType === "m.room.message" || eventType === "m.sticker") && !isFailed}
                <button
                    data-message-action
                    onclick={openForwardDialog}
                    class="icon-button p-1.5"
                    title={t("messageItem.forwardMessage")}
                    aria-label={t("messageItem.forwardMessage")}
                >
                    <Forward size={16} />
                </button>
            {/if}
            <!-- overflowRows always includes reply + view-source, so keep this
                 button unconditional instead of reading overflowRows.length
                 eagerly on every mounted row. -->
            <button
                data-message-action
                bind:this={moreBtnEl}
                onclick={interfaceState.isTouchscreen
                    ? openActionsSheet
                    : toggleMoreMenu}
                aria-expanded={interfaceState.isTouchscreen
                    ? undefined
                    : showMoreMenu}
                class="icon-button p-1.5"
                title={t("messageItem.moreActions")}
                aria-label={t("messageItem.moreActions")}
                aria-haspopup="menu"
            >
                <Ellipsis size={16} />
            </button>
            <!-- Delete is last for your own messages and for a moderator's
                 redact on others', so it sits in the same place on both. -->
            {#if !interfaceState.isTouchscreen && isOwnMessage}
                {#if confirmingDelete}
                    <span class="text-xs text-zam-textMuted px-1"
                        >{t("messageItem.delete")}</span
                    >
                    <!--
                    Deliberately NOT `data-message-action`: these two run their
                    own ArrowLeft/ArrowRight handler (onDeleteKeydown), and the
                    roving toolbar stops propagation on the keys it owns, which
                    would kill it. Staying out of the roving set leaves them as
                    ordinary tab stops for the life of the confirmation — which
                    is what keeps them reachable if focus wanders off.
                -->
                    <button
                        bind:this={deleteYesEl}
                        onclick={() => resolveDelete(true)}
                        onkeydown={onDeleteKeydown}
                        class="px-2 py-1 rounded text-xs font-semibold text-white bg-zam-danger hover:bg-zam-dangerHover transition-colors focus:outline-none focus:ring-2 focus:ring-zam-danger"
                        aria-label={t("messageItem.yesDeleteMessage")}
                        >{t("messageItem.yes")}</button
                    >
                    <button
                        bind:this={deleteNoEl}
                        onclick={() => resolveDelete(false)}
                        onkeydown={onDeleteKeydown}
                        class="px-2 py-1 rounded text-xs font-semibold text-zam-textMuted hover:text-zam-textPrimary hover:bg-hover transition-colors focus:outline-none focus:ring-2 focus:ring-zam-accent"
                        aria-label={t("messageItem.noKeepMessage")}
                        >{t("messageItem.no")}</button
                    >
                {:else}
                    <button
                        data-message-action
                        onclick={(e) => {
                            // Shift-click skips the confirmation, as in Discord.
                            if (e.shiftKey) resolveDelete(true);
                            else confirmingDelete = true;
                        }}
                        class="icon-button p-1.5"
                        title={t("messageItem.deleteMessage")}
                        aria-label={t("messageItem.deleteMessage")}
                    >
                        <Trash2 size={16} />
                    </button>
                {/if}
            {/if}
        </div>
    {/if}
</div>

<!--
    Touch overflow: the Report/Redact dialogs live inside these components, so
    on mobile we render them trigger-less (no inline button) and drive them
    from the sheet via the bound `show()`. Only one of the desktop-inline or
    these touch instances renders per device.
-->
{#if !isOwnMessage && !isFailed}
    <MessageReportAction
        showTrigger={false}
        bind:this={reportComp}
        roomId={room.roomId}
        {eventId}
        {keyboardOffset}
        bind:open={showReportDialog}
    />
{/if}
{#if !isOwnMessage && !isFailed && canRedact}
    <MessageRedactAction
        showTrigger={false}
        bind:this={redactComp}
        roomId={room.roomId}
        {eventId}
        {keyboardOffset}
        bind:open={showRedactDialog}
    />
{/if}

{#snippet mediaRetryButton(onRetry: () => void)}
    <button
        type="button"
        class="ms-auto flex flex-shrink-0 items-center gap-1 rounded px-2 py-1 text-xs font-medium text-zam-accent hover:bg-hover"
        onclick={onRetry}
    >
        <RotateCw size={12} />
        {t("common.retry")}
    </button>
{/snippet}

{#snippet oversizedImageTile()}
    <!-- Over the image limits (utils/oversizedImage): a download card, with
         the sender's (or server's) thumbnail when there is one. The original
         loads only for "Open anyway". -->
    {@const info = content?.info as
        { w?: unknown; h?: unknown; size?: unknown } | undefined}
    {@const cardThumb = senderThumbUrl ?? oversizedServerThumb}
    {@const details = [
        typeof info?.size === "number" ? formatMediaSize(info.size) : "",
        typeof info?.w === "number" && typeof info?.h === "number"
            ? t("messageItem.largeImageSize", {
                  width: info.w,
                  height: info.h,
              })
            : "",
    ]
        .filter(Boolean)
        .join(" · ")}
    <div
        class="mt-1 max-w-sm w-full rounded-lg bg-zam-backgroundSecondary overflow-hidden"
    >
        {#if cardThumb && !oversizedThumbFailed}
            <button
                type="button"
                class="block w-full"
                title={t("messageItem.openLargeImage")}
                onclick={openImageUpload}
            >
                <img
                    src={cardThumb}
                    alt={mediaFilename}
                    use:fullImage={imageOriginal}
                    class="block w-full max-h-64 object-cover"
                    onerror={() => (oversizedThumbFailed = true)}
                />
            </button>
        {/if}
        <div class="flex items-center gap-2 p-3">
            <ImageIcon size={28} class="flex-shrink-0 text-zam-accent" />
            <div class="min-w-0 flex-1">
                <p class="text-zam-textPrimary text-sm font-medium truncate">
                    {mediaFilename || t("messageItem.largeImage")}
                </p>
                {#if details}
                    <p class="text-zam-textMuted text-xs">{details}</p>
                {/if}
                <p class="text-zam-textMuted text-xs">
                    {t("messageItem.largeImage")}
                    <button
                        type="button"
                        class="text-zam-accent hover:underline"
                        onclick={openImageUpload}
                        >{t("messageItem.openLargeImage")}</button
                    >
                </p>
            </div>
            <button
                type="button"
                onclick={downloadAttachment}
                class="icon-button p-1.5 flex-shrink-0"
                title={t("messageItem.download")}
                aria-label={t("messageItem.download")}
            >
                <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z" />
                </svg>
            </button>
        </div>
    </div>
{/snippet}

<!-- An image or sticker that is permanently unavailable, or stayed
     unavailable through every automatic retry: say so, and let the user
     try again. -->
{#snippet mediaLoadFailed()}
    <div
        class="flex items-center gap-2 p-3 bg-zam-backgroundSecondary rounded-lg mt-1 max-w-sm"
        role="alert"
    >
        <ImageOff size={16} class="flex-shrink-0 text-zam-textMuted" />
        <span class="text-xs text-zam-textMuted"
            >{t("messageItem.imageLoadFailed")}</span
        >
        {@render mediaRetryButton(() => mediaImgRetry.retry())}
    </div>
{/snippet}

{#snippet favouriteStar(
    active: boolean,
    toggle: (e: MouseEvent) => void,
    position: string,
)}
    <button
        type="button"
        onclick={toggle}
        title={active
            ? t("common.removeFromFavourites")
            : t("common.addToFavourites")}
        aria-label={active
            ? t("common.removeFromFavourites")
            : t("common.addToFavourites")}
        aria-pressed={active}
        class="absolute z-10 p-1 rounded-full bg-black/50 text-white transition-opacity hover:bg-black/70 {position}"
    >
        {#if active}
            <svg
                class="w-4 h-4 text-zam-warning"
                fill="currentColor"
                viewBox="0 0 24 24"
            >
                <path
                    d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
                />
            </svg>
        {:else}
            <svg
                class="w-4 h-4"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                viewBox="0 0 24 24"
            >
                <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
                />
            </svg>
        {/if}
    </button>
{/snippet}

{#snippet sheetPreviewBody()}
    <!-- The long-press sheet's preview: the same body markup the chat log
     renders (formatting, emoji, emote prefix, edited mark), so the sheet shows
     the message as it looks in the timeline. -->
    <div
        use:spoilers
        use:relativeTimestamps={formattedBody()}
        dir="auto"
        class="message-body sheet-preview text-sm text-zam-textPrimary leading-relaxed break-words"
        class:message-pending={isPending}
        class:text-zam-textMuted={awaitingHiddenEdit}
        aria-label={awaitingHiddenEdit
            ? t("messageItem.messageLoading")
            : undefined}
        class:emoji-only={emojiOnly}
        class:italic={msgtype === "m.emote"}
        class:opacity-70={msgtype === "m.notice"}
    >
        {#if msgtype === "m.emote"}
            <span>* {@html renderPlainTextWithTwemoji(emoteActor)}{" "}</span>
        {/if}
        {#if formattedBody()}
            {@html withTwemoji(sanitize(formattedBody()!))}
        {:else}
            {@html withTwemoji(plainToHtml(body()))}
        {/if}
        {#if isEdited}
            <button
                type="button"
                class="edited-marker ms-1 bg-transparent p-0 text-xs text-zam-textMuted hover:underline"
                title={t("editHistory.open")}
                aria-label={t("editHistory.open")}
                onclick={onEditedLabelClick}>{t("messageItem.edited")}</button
            >
        {/if}
    </div>
{/snippet}

{#if showActionsSheet}
    <MessageActionsSheet
        rows={overflowRows}
        preview={copyableText}
        previewBody={sheetPreviewBody}
        sender={{
            id: senderId,
            name: displayName,
            avatarSrc,
            colour: nameColour,
            time: messageTimestamp(timestamp),
            fullTime: fullTimestamp(timestamp),
        }}
        pluginRows={pluginActionViews}
        quickReactions={canQuickReact ? sheetQuickReactions : undefined}
        onQuickReact={quickReact}
        onChoose={handleActionChoose}
        onChoosePlugin={handlePluginAction}
        onSelectMessages={selectable ? startSelection : undefined}
        onClose={closeModal}
    />
{/if}

{#if showMoreMenu && (menuPoint || (moreBtnEl && !interfaceState.isTouchscreen))}
    <MessageActionsPopover
        rows={overflowRows}
        targetRows={menuPoint ? menuTargetRows : []}
        pluginRows={pluginActionViews}
        anchor={menuPoint ? null : moreBtnEl}
        point={menuPoint}
        onChoose={handleActionChoose}
        onChoosePlugin={handlePluginAction}
        onSelectMessages={selectable ? startSelection : undefined}
        onClose={closeModal}
        onContextMenu={menuPoint ? onMenuContextMenu : undefined}
    />
{/if}

{#if showForwardDialog}
    {#await loadForwardMessageDialog() then { default: ForwardMessageDialog }}
        <ForwardMessageDialog {event} />
    {/await}
{/if}

{#if showReactionsViewer}
    {#await loadReactionsViewer() then { default: ReactionsViewer }}
        <ReactionsViewer {room} {eventId} onClose={closeModal} />
    {/await}
{/if}

{#if showViewSourceDialog}
    {#await loadViewSourceDialog() then { default: ViewSourceDialog }}
        <ViewSourceDialog {event} />
    {/await}
{/if}

{#if showEditHistory}
    {#await loadEditHistoryDialog() then { default: EditHistoryDialog }}
        <EditHistoryDialog roomId={room.roomId} {eventId} />
    {/await}
{/if}

<style>
    /* Swipe-to-reply: brief overshoot when the reply threshold is crossed. */
    .swipe-armed-pop {
        animation: swipe-armed-pop 260ms cubic-bezier(0.34, 1.56, 0.64, 1);
    }
    @keyframes swipe-armed-pop {
        0% {
            transform: scale(0.85);
        }
        55% {
            transform: scale(1.15);
        }
        100% {
            transform: scale(1);
        }
    }
    /* Spoiler tags */
    :global([data-mx-spoiler]) {
        background-color: var(--zam-spoiler-bg);
        color: transparent;
        border-radius: var(--zam-radius-inline);
        padding: 0 3px;
        cursor: pointer;
        user-select: none;
        transition:
            color 0.15s,
            background-color 0.15s;
    }
    :global([data-mx-spoiler].revealed) {
        background-color: var(--zam-spoiler-revealed-bg);
        color: inherit;
        user-select: text;
    }

    /* Twemoji images inline in text */
    :global(.twemoji) {
        height: 1.25em;
        width: 1.25em;
        vertical-align: -0.25em;
        display: inline-block;
        object-fit: contain;
    }

    /* Larger emoji when the message is emoji-only */
    :global(.emoji-only.message-body .twemoji) {
        height: 36px;
        width: 36px;
        vertical-align: -0.4em;
    }

    /* Custom emoji (data-mx-emoticon) inline size */
    :global([data-mx-emoticon]) {
        height: 1.25em !important;
        width: auto;
        vertical-align: -0.25em;
        display: inline-block;
        object-fit: contain;
    }

    :global(.emoji-only.message-body [data-mx-emoticon]) {
        height: 36px !important;
        width: auto;
        vertical-align: -0.4em;
    }

    /* Beside text in a message: 22px at our 14px text. Lowered so its middle
       meets the middle of a capital letter, which also keeps the line as tall
       as plain text. */
    :global(.message-body .twemoji) {
        height: 1.5714em;
        width: 1.5714em;
        vertical-align: -0.43em;
    }
    :global(.message-body [data-mx-emoticon]) {
        height: 1.5714em !important;
        vertical-align: -0.43em;
    }
    :global(.message-body :is(h1, h2, h3) .twemoji) {
        height: 1.375em;
        width: 1.375em;
        vertical-align: -0.33em;
    }
    :global(.message-body :is(h1, h2, h3) [data-mx-emoticon]) {
        height: 1.375em !important;
        vertical-align: -0.33em;
    }

    /* Prevent server-sent HTML content from overflowing on mobile */
    :global(.message-body img) {
        max-width: 100%;
        height: auto;
    }
    /* Wrap long lines like Discord does, breaking inside a run with no
       spaces too (escape-code soup, URLs, hashes) rather than scrolling. */
    :global(.message-body pre) {
        white-space: pre-wrap;
        overflow-wrap: anywhere;
        overflow-x: auto;
        max-width: 100%;
        margin: 0.35rem 0;
        border: 1px solid var(--zam-divider);
        border-radius: var(--zam-radius-lg);
        background: var(--zam-bg-tertiary);
        padding: 0.75rem;
    }
    :global(.message-body pre code) {
        font-family: "Roboto Mono", Consolas, "Liberation Mono", monospace;
        font-size: calc(0.8125rem * var(--message-text-scale, 1));
        line-height: 1.5;
    }
    /* Tall code blocks clip at 24rem (matches CODE_BLOCK_MAX_REM); the
       codeBlocks action sets data-code-expanded to lift the cap. The toggle
       bar is sticky so it rides over the fade at the visible bottom. */
    :global(.message-body pre:not([data-code-expanded])) {
        max-height: 24rem;
        overflow-y: hidden;
    }
    /* The long-press sheet's preview has no expand toggle and scrolls as a
       whole, so a code block there shows in full. */
    :global(.message-body.sheet-preview pre:not([data-code-expanded])) {
        max-height: none;
        overflow-y: visible;
    }
    :global(.message-body pre > .code-block-toggle) {
        position: sticky;
        /* Sticky insets count from inside the pre's padding, so 0 would leave
           a strip of text showing below the bar. */
        bottom: -0.75rem;
        display: flex;
        justify-content: center;
        margin: 0 -0.75rem -0.75rem;
        padding: 0.5rem 0 0.75rem;
        white-space: normal;
        user-select: none;
    }
    :global(.message-body pre:not([data-code-expanded]) > .code-block-toggle) {
        padding-top: 2.25rem;
        background: linear-gradient(
            to bottom,
            transparent,
            var(--zam-bg-tertiary) 1.75rem
        );
    }
    :global(.message-body .code-block-toggle-btn) {
        font-family: inherit;
        font-size: 0.75rem;
        line-height: 1.25;
        padding: 0.2rem 0.75rem;
        border-radius: 999px;
        border: 1px solid var(--zam-divider);
        background: var(--zam-bg-secondary);
        color: var(--zam-text-primary);
    }
    :global(.message-body .code-block-toggle-btn:hover) {
        border-color: var(--zam-accent);
    }
    :global(.message-body .code-block-toggle-btn:focus-visible) {
        outline: 2px solid var(--zam-accent);
        outline-offset: 2px;
    }
    :global(.message-body .hljs-keyword),
    :global(.message-body .hljs-selector-tag),
    :global(.message-body .hljs-literal) {
        color: var(--syntax-keyword);
    }
    :global(.message-body .hljs-string),
    :global(.message-body .hljs-attr),
    :global(.message-body .hljs-template-tag) {
        color: var(--syntax-string);
    }
    :global(.message-body .hljs-number),
    :global(.message-body .hljs-symbol),
    :global(.message-body .hljs-bullet) {
        color: var(--syntax-number);
    }
    :global(.message-body .hljs-title),
    :global(.message-body .hljs-function),
    :global(.message-body .hljs-section) {
        color: var(--syntax-title);
    }
    :global(.message-body .hljs-comment),
    :global(.message-body .hljs-quote) {
        color: var(--syntax-comment);
        font-style: italic;
    }
    :global(.message-body .hljs-variable),
    :global(.message-body .hljs-params),
    :global(.message-body .hljs-type) {
        color: var(--syntax-variable);
    }
    :global(.message-body table) {
        display: block;
        overflow-x: auto;
        max-width: 100%;
    }
</style>

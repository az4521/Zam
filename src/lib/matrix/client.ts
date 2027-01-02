import { tForPlatform } from "$lib/i18n/appText";
import { t } from "$lib/i18n";
import { clearPrivateAccountDataLocal } from "$lib/utils/privateAccountDataStorage";
import { clearInvitePreviews } from "$lib/utils/invitePreview";
import { updateInvitePreview } from "$lib/matrix/invitePreview";
import {
    SOFT_IGNORE_TYPE,
    isUserSoftIgnored,
    parseSoftIgnore,
    planSoftIgnoreRules,
    softIgnoredRoomIds,
} from "$lib/utils/softIgnore";
import { clearThemeCacheLocal } from "$lib/utils/themeStorage";
import {
    groupReactionDetails,
    type ReactionDetailGroup,
} from "$lib/utils/reactionDetails";
import type { Sound, SoundPackContent } from "$lib/utils/soundboard";
import type { EventPlacement, GameEventInput } from "$lib/utils/liveGames";
import { placeGameRelation } from "$lib/utils/liveGames";
import { soundMessageContent } from "$lib/utils/soundMessage";
import { AUDIT_EVENT_TYPES, type RawAuditEvent } from "$lib/utils/auditLog";
import type { DelayedEventItem } from "$lib/utils/scheduledMessages";
import type { RecentEmojiContent } from "$lib/utils/recentEmoji";
import {
    isValidImageShortcode,
    mergePackEmojis,
    toImageShortcode,
} from "$lib/utils/imageShortcode";
import {
    createClient,
    ClientEvent,
    RoomEvent,
    RoomMemberEvent,
    PendingEventOrdering,
    EventStatus,
    EventTimeline,
    MatrixEvent,
    NotificationCountType,
    PushRuleKind,
    PushRuleActionName,
    RuleId,
    IndexedDBStore,
    HttpApiEvent,
    UserEvent,
    SetPresence,
    Direction,
    Filter,
    EventType,
    RoomStateEvent,
    ThreadEvent,
    MatrixEventEvent,
    Method,
    ClientPrefix,
    MediaPrefix,
    BeaconEvent,
    M_BEACON,
    M_BEACON_INFO,
    ContentHelpers,
    TimelineWindow,
    EventTimelineSet,
    SSOAction,
    OAuth2,
    User,
    Room as RoomClass,
} from "matrix-js-sdk";
import type {
    AuthDict,
    ValidatedAuthMetadata,
    IEvent,
    ISearchResults,
    MatrixClient,
    MatrixError,
    Room,
    RoomMember,
    RoomState,
    ReceiptType,
    Beacon,
    RegisterResponse,
} from "matrix-js-sdk";
import { VerificationMethod } from "matrix-js-sdk/lib/types";
import { RelationsContainer } from "matrix-js-sdk/lib/models/relations-container";
import { DecryptionFailureCode } from "matrix-js-sdk/lib/crypto-api";
import { installSharedReEmitter } from "$lib/matrix/sharedReEmitter";
import {
    installEditSelection,
    loadNewestEdit,
    patchEventMapper,
} from "$lib/matrix/editDelivery";
import {
    shouldKickSync,
    watchdogOverdueMs,
} from "$lib/utils/slidingSyncHelpers";
import { describeSyncError, logSync } from "$lib/matrix/syncLog";
import { resetSlidingSyncTimeout } from "$lib/matrix/slidingSyncTimeout";
import { isDesktopTray } from "$lib/desktopTray";
import { applyTimelineMemberEvent } from "$lib/matrix/slidingMemberState";
import {
    isLargeRoomCount,
    missingMemberIds,
} from "$lib/utils/largeRoomMembers";
import { MemberRequestQueue } from "$lib/utils/memberRequestQueue";
import {
    isSlidingSyncEnabled,
    isSlidingSyncKnownSupported,
    setSlidingSyncEnabled,
} from "$lib/matrix/slidingSyncPref";
import { accountFetch } from "$lib/accountFetch";
import { createNativeApiFetch } from "$lib/matrix/nativeApiFetch";
import { discoverOAuthMetadata, type PendingOAuth } from "$lib/matrix/oauth";
import type { OAuthSessionInfo, StoredAccount } from "$lib/utils/accounts";
import { plainExpiresAt, plainOauth } from "$lib/utils/swAuthMessage";
import {
    buildAccountManagementUrl,
    type AccountManagementAction,
} from "$lib/utils/oauthAccount";
import {
    keywordActions,
    keywordRulesFromContent,
    type KeywordBehavior,
    type KeywordRuleView,
} from "$lib/utils/keywordRules";
import { pickViaServers } from "$lib/utils/roomVia";
import {
    isSummaryEndpointMissing,
    parseRoomSummary,
    type JoinPhase,
    type JoinRoomPreview,
} from "$lib/utils/joinProgress";
import { prefetchGate } from "$lib/utils/prefetchGate";
import { ANCHOR_WINDOW_TTL_MS } from "$lib/utils/roomPrefetch";
import { targetThenRest } from "$lib/utils/jumpHold";
import type { RawContext } from "$lib/utils/contextPage";
import {
    BUSY_PRESENCE_FEATURE,
    BUSY_PRESENCE_VALUES,
    activityHidden,
    type PresenceState,
    type SeenPresence,
} from "$lib/utils/presence";
import { presenceControlsShown } from "$lib/utils/profilePresence";
import { sendPresenceWithSlidingSync } from "$lib/matrix/slidingSyncPresence";
import {
    installMediaHealer,
    markSwMediaReady,
    swMediaAuth,
} from "$lib/stores/mediaAuth.svelte";
import {
    OWNERSHIP_LOST_MESSAGE,
    captureOwnership,
    type ClientOwnership,
    guardOwnership,
    ownsRuntime,
} from "$lib/utils/clientGeneration";
import {
    captureClient,
    clientGeneration,
    getClient,
    installClient,
    matrixClient,
    ownedClient,
    ownedClientOrThrow,
    readOwner,
    releaseClient,
    retireClientGeneration,
    setMatrixStore,
} from "./runtime";
import {
    sanitizeCustomization,
    type ClientCustomization,
} from "$lib/utils/customization";
import { parseMarkdown } from "$lib/utils/markdown";
import {
    buildNotificationReplyContent,
    threadRootOf,
    type NotificationReplyTarget,
} from "$lib/utils/notificationReply";
import { withUrlPreviewHints } from "$lib/utils/urlPreviews";
import { hideThemeCodes } from "$lib/utils/themeCodeMessages";
import { preloadEmojiPacks } from "$lib/utils/emojiPreload";
import {
    applyPackMeta,
    EMOTE_ROOMS_TYPE,
    hasEmoteRoom,
    LEGACY_EMOTE_ROOMS_TYPE,
    LEGACY_ROOM_PACK_TYPE,
    mergePackContent,
    packWriteTypes,
    parseEmoteRooms,
    resolveImageUsage,
    ROOM_PACK_TYPE,
    uniqueShortcode,
    coverImageUsage,
    hasPackContent,
    usageWithout,
    withEmoteRoom,
    withKnownUsage,
    type EmoteRoomRef,
    type EmoteRoomsContent,
    type PackMetaUpdate,
} from "$lib/utils/emotePacks";
import { renameImagePackEntry } from "$lib/utils/packRename";
import { offersRoomPack } from "$lib/utils/packDestinations";
import { isMxcPreviewMedia } from "$lib/utils/linkPreviewPolicy";
import { safePreviewCanonicalUrl } from "$lib/utils/previewCanonicalUrl";
import { serializeServerAcl, type ServerAcl } from "$lib/utils/serverAcl";
import { parseRoomPolicy, type RoomPolicyServer } from "$lib/utils/roomPolicy";
import {
    isPolicyServerRejection,
    policyErrorText,
} from "$lib/utils/policyRejection";
import { gateLetting } from "$lib/utils/pendingSendGate";
import { SendBlockedError, echoesToRetry } from "$lib/utils/sendBlocked";
import {
    POWER_LEVEL_TAGS_EVENT_TYPE,
    UNSTABLE_POWER_LEVEL_TAGS_EVENT_TYPE,
    parsePowerLevelTags,
    serializePowerLevelTags,
    type PowerLevelTags,
} from "$lib/utils/powerLevelTags";
import {
    MENTION_GROUP_EVENT_TYPE,
    mergeMentionGroups,
    parseMentionGroup,
    validateHandle,
    type MentionGroup,
} from "$lib/utils/mentionGroups";
import { requestPersistentStorage } from "$lib/utils/persistentStorage";
import {
    onSessionTeardown,
    runSessionTeardown,
} from "$lib/utils/sessionCleanup";
import { bootMark, logBootTimeline } from "$lib/utils/bootTiming";
import { startSlidingProbe } from "$lib/matrix/slidingProbe";
import { firstCallWrapper } from "$lib/utils/firstCallMemo";
import type { OwnKeysVerdict } from "$lib/utils/ownDeviceKeysCheck";
import { reportStorageError } from "$lib/stores/storageHealth.svelte";
import { parseLoginFlows, type LoginOptions } from "$lib/utils/loginFlows";
import {
    describeRegistrationError,
    readRegistrationProbe,
    runRegistration,
    type RegistrationPrompter,
    type RegistrationSupport,
} from "$lib/matrix/registration";
import { resolveDisplayName } from "$lib/utils/displayName";
import { nestedSpaceIds, topLevelSpaceOf } from "$lib/utils/spaceTree";
import { spaceRoomIds } from "$lib/utils/spaceRooms";
import { contextWindowCaughtUpToLive } from "$lib/utils/timelineWindow";
import {
    CHANNEL_KEY,
    parseBridgedChannel,
    parseSpaceChildChannel,
    type BridgedChannel,
} from "$lib/utils/bridgedChannels";
import {
    parseSpaceChildCategory,
    type BridgedCategory,
} from "$lib/utils/bridgedCategories";
import {
    THREAD_PARENT_TYPE,
    buildBridgedThreadIndex,
    parseSpaceChildThreadParent,
    parseThreadParent,
    stripThreadNamePrefix,
    type BridgedThreadIndex,
    type BridgedThreadParent,
} from "$lib/utils/bridgedThreads";
import {
    buildSnapshot,
    deleteSnapshot,
    deleteHierarchies,
    deleteMediaSizes,
    loadHierarchies,
    loadMediaSizes,
    saveHierarchies,
    saveMediaSizes,
    loadSnapshot,
    materializeSnapshot,
    saveSnapshot,
    snapshotKey,
    type MaterializedCache,
} from "./roomListCache";
import { BootUnread, type UnreadVerdict } from "$lib/utils/bootUnread";
import { dmAttentionCount } from "$lib/utils/dmAttention";
import { otherRoomPacks, packsUsed } from "$lib/utils/otherPacks";
import {
    createEmojiIndex,
    createEmojiIndexCache,
    type EmojiIndex,
} from "$lib/utils/emojiIndexCache";
import { emojiForShortcode } from "$lib/data/emojiShortcodes";
import { ReceiptsLoaded } from "$lib/utils/receiptsLoaded";
import {
    bindLearnedMediaSizes,
    hydrateLearnedMediaSizes,
    unbindLearnedMediaSizes,
} from "$lib/utils/learnedMediaSize";
import {
    buildEditHistory,
    type EditHistoryCandidate,
    type EditVersion,
} from "$lib/utils/editHistory";
import {
    showErrorToast,
    showSendBlockedToast,
} from "$lib/stores/toasts.svelte";
import { withSyncPriorityFetch } from "$lib/utils/requestLanes";
import {
    limitWatchingFetch,
    usageLimitNotice,
    SERVER_NOTICE_TAG,
    type UsageLimitSignal,
} from "$lib/utils/usageLimits";
import {
    noteUsageOk,
    reportUsageLimit,
    resetUsageLimits,
    setUsageLimitNotice,
} from "$lib/stores/usageLimits.svelte";
import { forgetSignInPassword } from "$lib/stores/onboarding.svelte";
import {
    markSyncStoreFallback,
    resetSyncStoreFallback,
    setSyncHeldForCrypto,
} from "$lib/stores/sessionHealth.svelte";
import {
    settingsState,
    notificationBodyHidden,
} from "$lib/stores/settings.svelte";
import { classifyWellKnown } from "$lib/utils/wellKnown";
import {
    hasUnstableFeature,
    isUrlPreviewDisabled,
} from "$lib/utils/serverCapabilities";
import {
    maxDelayFromCaps,
    pickDelayedEventsMode,
    stableDelayedItem,
    type DelayedEventsMode,
} from "$lib/utils/delayedEvents";
import {
    type InviteBlockingSupport,
    inviteBlockingContent,
    inviteBlockingSupport,
    inviteBlockingWriteType,
    resolveInvitesBlocked,
    STABLE_INVITE_PERMISSION_TYPE,
    UNSTABLE_INVITE_PERMISSION_TYPE,
    buildInviteBlockPushRule,
    INVITE_BLOCK_PUSH_RULE_ID,
} from "$lib/utils/inviteBlocking";
import {
    supportsPasswordUia,
    type DeviceInfo,
} from "$lib/utils/deviceSessions";
import { readPositions, receiptTypeForSetting } from "$lib/utils/readReceipts";
import {
    countBadgeMatches,
    type BadgePredicate,
} from "$lib/utils/mentionBadges";
import {
    isRoomReceiptPrivate,
    receiptPrivacyExceptions,
} from "$lib/utils/receiptPrivacy";
import { computeEditMentions, type Mentions } from "$lib/utils/editMentions";
import {
    finishPlaceholderSend,
    forgetHiddenSend,
    sendMaybeHidden,
    waitForInitialEdit,
} from "$lib/matrix/hiddenHistorySend";
export { pendingHiddenHistoryContent } from "$lib/matrix/hiddenHistorySend";
import { buildReplyContent } from "$lib/utils/replyContent";
import {
    classifyPendingEcho,
    dedupeById,
    isLocalEchoId,
} from "$lib/utils/pendingEchoes";
import { isPendingSendStatus } from "$lib/utils/pendingSend";
import {
    STICKER_ATTACHMENT_EVENT_TYPE,
    STICKER_ATTACHMENT_REL_TYPE,
    MAX_STICKERS_PER_MESSAGE,
    buildStickerAttachmentContent,
    buildStickerAttachmentPushRule,
    orderAndCapStickers,
    parseStickerAttachment,
    stickerAttachmentTarget,
    type StickerAttachment,
    type StickerPlacement,
} from "$lib/utils/stickerAttachment";
import {
    createStickerRelationHydrator,
    shouldHydrateStickerRelations,
} from "$lib/utils/stickerRelationHydration";
export {
    STICKER_ATTACHMENT_EVENT_TYPE,
    STICKER_ATTACHMENT_REL_TYPE,
    type StickerAttachment,
    type StickerPlacement,
};
import { firstReusableDmRoom } from "$lib/utils/dmReuse";
import { pickDmRoomVersion } from "$lib/utils/dmRoomVersion";
import {
    countReactions,
    type ReactionAnnotation,
} from "$lib/utils/reactionCounts";
import {
    REACTION_SHORTCODE_KEY,
    isMxcReactionKey,
    normalizeReactionShortcode,
    reactionShortcodeFromContent,
} from "$lib/utils/reactionLabel";
import {
    buildThreadReplyContent,
    isThreadReplyContent,
    withThreadRelation,
    withMessageRelation,
    threadRootForQuickReply,
} from "$lib/utils/threadContent";
import { originalRelation } from "$lib/utils/eventRelation";
import { guardMemberClears } from "./memberClearGuard";
import {
    belongsToMainTimeline,
    summarizeThread,
    threadReplyRootId,
} from "$lib/utils/threadModel";
import {
    isCallEventType,
    isCallMemberEventType,
    membershipExpiryTs,
    isMembershipLeave,
    summariseCallEvents,
    memberDeviceId,
    type CallEventInput,
    type CallSummary,
} from "$lib/utils/callSummary";
import type { ThreadSummary } from "$lib/utils/threadModel";
import { stripBodyFallback } from "$lib/utils/replyFallback";
import {
    THREAD_NAME_EVENT_TYPE,
    THREAD_NAME_POWER_LEVEL_KEY,
    THREAD_NAME_REL_TYPE,
    buildThreadNameContent,
    buildThreadNamePushRule,
    latestThreadNameEvent,
    mayNameThread,
    parseThreadName,
    threadNameLevel,
    threadNameTarget,
} from "$lib/utils/threadName";
import type { ThreadInfo } from "$lib/utils/threadList";
import { addOrderHints, placeAfterHints } from "./orderHint";
import { guardUnknownRooms } from "./unknownRoomGuard";
import {
    COMMET_ORDER_KEY,
    ELEMENT_SPACE_ORDER_KEY,
    STABLE_SPACE_ORDER_KEY,
    commetToLayout,
    elementToLayout,
    layoutToCommet,
} from "./spaceLayoutKeys";
import { PINNED_ROOMS_TYPE, parsePinnedRooms } from "$lib/utils/pinnedRooms";
import { historyTrimCut } from "$lib/utils/historyTrim";
import { rebuildLiveTimeline } from "./timelineRebuild";
import { createDetachedWindow, fillContextTimeline } from "./contextTimeline";
import {
    tagUpdatesForToggle,
    tagOrderRollback,
    TAG_FAVOURITE,
    TAG_LOWPRIORITY,
    type RoomTagMap,
} from "$lib/utils/roomOrdering";
import {
    compareOrder,
    compareOrderLex,
    keyBetween,
    numberBetween,
    rebalancedKeys,
    rebalancedNumbers,
    OrderRebalanceError,
    resolveTagOrderInput,
    type TagOrderInput,
    isValidChildOrder,
} from "$lib/utils/orderKey";
import {
    sortSpaceChildIds,
    type SpaceChildDescriptor,
    isSuggestedChild,
} from "$lib/utils/spaceChildren";
import {
    classifyRooms,
    type RoomClassification,
} from "$lib/utils/roomClassification";
import { mapUserSearchResults } from "$lib/utils/userSearch";
import { mapPublicRooms, type DirectoryRoom } from "$lib/utils/roomDirectory";
import { buildKnockOpts, knockReasonFromContent } from "$lib/utils/knock";
import { viaFallbackCandidates } from "$lib/utils/joinFallback";
import { matrixRoomUri, matrixToUrl } from "../utils/matrixLinks";
import { editIdsToRedact } from "../utils/editRedaction";
import { extractSubspaceChildren } from "$lib/utils/spaceHierarchy";
import {
    collectSpaceDescendantRoomIds,
    joinedSpaceDescendants,
    type NicknameWalkNode,
} from "$lib/utils/spaceDescendants";
import {
    selectSupersededMemberCandidates,
    shouldRedactReplacedMember,
    type OwnMemberSnapshot,
    type ProfileChange,
} from "$lib/utils/profileChangeRedaction";
import { mapWithConcurrency } from "$lib/utils/async";
import { ownMemberSuggestsProfileChange } from "$lib/utils/ownProfileSync";
import { createBoundedIdMap } from "$lib/utils/notifyDecrypted";
import { isCustomNotifyType } from "$lib/utils/customEventNotify";
import {
    accountsState,
    getActiveAccount,
    syncRefreshedTokensFromStorage,
    takeNewerStoredTokens,
    updateAccountProfile,
} from "$lib/stores/accounts.svelte";
import { holdAppPageLock, releaseAppPageLock } from "$lib/appPageLock";
import {
    settleTokenRefreshes,
    waitForTokenRefresh,
} from "$lib/inactiveAccountTokens";
import {
    shouldPrimePaginationToken,
    shouldRecheckHistoryStart,
} from "$lib/utils/roomStateHealth";
import {
    FILE_OFFER_EVENT,
    isFileOfferEventType,
} from "$lib/utils/fileTransfer";
import {
    hasUnreadMessages,
    isStaleLocalUnread,
    receiptCoversEvent,
} from "$lib/utils/roomUnread";
import { shownUnread } from "$lib/utils/mutedUnread";
import { localReadVerdict, type LocalReadMark } from "$lib/utils/localRead";
import { shouldMarkRoomReadAfterThread } from "$lib/utils/threadReadMark";
import { callMemberSendersMissingMembership } from "$lib/utils/callMemberSenders";
import {
    CALL_KICK_EVENT_TYPE,
    canDisconnectFromVoice,
    type CallKickContent,
} from "$lib/utils/callKick";
import { isCallDeviceKicked } from "$lib/utils/callKickRegistry";
import {
    isMembershipLineVisible,
    membershipLineKind,
} from "$lib/utils/membershipLines";
import {
    isPollStartEventType,
    isPollResponseEventType,
    isPollEndEventType,
    parsePollStart,
    extractResponseAnswers,
    aggregatePollVotes,
    canEndPoll,
    pickPollEndTs,
    POLL_RESPONSE_TYPES,
    POLL_END_TYPES,
    type PollStartData,
    buildPollResponse,
    buildPollStart,
    buildPollEnd,
    affectsPollView,
} from "$lib/utils/pollContent";
import { buildForwardContent, readForward } from "$lib/utils/forwarded";
import { displayContent } from "$lib/utils/displayContent";
import { editToApply } from "$lib/utils/bundledEdit";
import { RecentRedactions } from "$lib/utils/recentRedactions";
import { buildCallNotifyPushRules } from "$lib/utils/callPushRule";
import { buildLocationContent } from "$lib/utils/location";
import { shouldWriteStopBeacon } from "$lib/utils/liveLocation";
import { isSyncRecovery } from "$lib/utils/liveShareStop";
import {
    getRoomNotificationSettingForClient,
    isHighlightAction,
    refreshCachedPushRules,
    reconcileEncryptedMentionRulesForClient,
    setDefaultPushRuleLevelForClient,
    setRoomNotificationSettingForClient,
    type RoomNotificationSetting,
} from "$lib/matrix/pushRules";
import {
    classifyPushRuleWriteError,
    pushRuleFailureMessage,
} from "$lib/utils/pushRuleWrite";
import { createSerialQueue } from "$lib/utils/serialQueue";
import { pushRulesState } from "$lib/stores/pushRules.svelte";
import {
    fetchServerNotificationsForClient,
    type ServerNotificationResult,
} from "$lib/matrix/notifications";
import {
    claimSessionOwnership,
    forgetOwnDeviceKey,
    initCrypto,
    isCryptoAvailable,
    ownDeviceKeysReplaced,
    ownDeviceKeysCheckMode,
    deferOwnDeviceKeysCheck,
    CryptoStoreLostError,
    SessionInUseError,
    getCryptoCallbacks,
    ensureRoomCryptoConfigured,
    releaseCryptoStoreLocks,
    restartCrypto,
    waitForCryptoEngineIdle,
    getCachedDeviceDisplayNames,
    ENGINE_IDLE_TIMEOUT_MS,
    deleteCryptoStore,
    deleteDatabaseWithOutcome,
} from "$lib/matrix/crypto";
import { deletePackSheets } from "$lib/matrix/packSheets";
import { deleteProfileCache } from "$lib/matrix/profileCacheStore";
import { deleteFavouriteStillCache } from "$lib/matrix/favouriteStillStore";
export { getCachedDeviceDisplayNames };
import { mxcToHttp, resetMediaUploadSizeLimit, sendFile } from "./media";
import { mediaUploadsInFlight } from "./mediaUpload";
import { getCryptoDbName } from "$lib/utils/cryptoStore";
import { waitForRoomArrival } from "$lib/utils/roomArrival";
import { createInFlightByKey } from "$lib/utils/inFlightByKey";
import { dmDedupeKey, createDmEncryptIntent } from "$lib/utils/dmDedupe";
import {
    cryptoDbNames,
    forgetPendingWipe,
    rememberPendingWipe,
} from "$lib/utils/pendingCryptoWipe";
import { dropMirror, flushMirror } from "$lib/idbMirror";
import { vaultAvailable } from "$lib/nativeVault";
import { runLogoutSequence } from "$lib/utils/logoutSequence";
import {
    ROOM_ENCRYPTION_EVENT_TYPE,
    ENCRYPTION_ALGORITHM,
    encryptionInitialState,
} from "$lib/utils/roomEncryption";
import {
    CALL_MEMBER_EVENT_TYPES,
    coercePl,
    effectivePowerLevel,
    effectivePowerRank,
    normalizePowerLevels,
    roomVersionHasImmutableCreators,
    validatePowerLevelsContent,
} from "$lib/utils/powerLevels";
import {
    buildRestrictedJoinRuleContent,
    collectAllowSpaceIds,
    ROOM_MEMBERSHIP_ALLOW_TYPE,
    type SpaceJoinAccess,
} from "$lib/utils/joinRules";
import {
    normalizeAdditionalCreators,
    pickCreatorRoomVersion,
} from "$lib/utils/roomCreators";
import type { CanonicalAliasContent } from "$lib/utils/roomAliases";
import { addToMDirect } from "$lib/utils/mDirect";
import { planShareSend } from "$lib/utils/shareSend";
import { findFailedRedactionEcho } from "$lib/utils/redactionEcho";
import {
    createPendingFollowUps,
    isRoomGone,
    runFollowUp,
    runFollowUpBounded,
    strandedDmRoom,
    NO_FOLLOW_UP,
    type RoomCreationResult,
    type RoomFollowUp,
    type RoomFollowUpTask,
} from "$lib/utils/roomCreationOutcome";
import {
    ACTIVE_SESSION_KEY,
    buildHeartbeat,
    parseActiveSession,
    type ActiveSessionHeartbeat,
} from "$lib/utils/activeSession";
import {
    isVideoRoomType,
    videoRoomCreationContent,
} from "$lib/utils/videoRoom";

export type { ActiveSessionHeartbeat };
export type {
    RoomCreationResult,
    RoomFollowUp,
    RoomFollowUpTask,
} from "$lib/utils/roomCreationOutcome";
export type { RoomNotificationSetting } from "$lib/matrix/pushRules";
export type {
    ServerNotification,
    ServerNotificationResult,
} from "$lib/matrix/notifications";

// Must run before any MatrixClient is created; see sharedReEmitter.ts.
installSharedReEmitter();
installEditSelection();

// The SDK (>=v35) strongly-types account-data methods against the
// `AccountDataEvents` interface. Declare the custom, app-specific account-data
// event types we read/write so `getAccountData`/`setAccountData` accept them.
declare module "matrix-js-sdk" {
    interface AccountDataEvents {
        "moe.crafty.matrix.favourite_gifs": { gifs: FavouriteGif[] };
        "m.favourite_gifs": { gifs: FavouriteGif[] };
        "moe.crafty.matrix.recent_emoji": { items: [] };
        "moe.crafty.matrix.customization": ClientCustomization;
        "im.client.space_layout": SpaceLayout;
        "im.client.space_order": { order?: string[] };
        "im.ponies.user_emotes": RoomEmoteContent;
        "moe.crafty.soundboard": SoundPackContent;
        "moe.crafty.soundboard_rooms": EmoteRoomsContent;
        "im.ponies.emote_rooms": EmoteRoomsContent;
        "m.image_pack.rooms": EmoteRoomsContent;
        "moe.crafty.matrix.active_session": ActiveSessionHeartbeat;
        "moe.crafty.matrix.plugins": PluginSyncAccountData;
        "moe.crafty.pinned_rooms": { rooms: string[] };
        "m.media_preview_config": MediaPreviewConfigContent;
    }
    interface RoomAccountDataEvents {
        "m.media_preview_config": MediaPreviewConfigContent;
    }
}

/** Content of `m.media_preview_config` (MSC4278), global or per room. Values
 *  are kept as raw strings; utils/mediaPreviewConfig does the parsing. */
export interface MediaPreviewConfigContent {
    media_previews?: string;
    invite_avatars?: string;
    [key: string]: unknown;
}

const MEDIA_PREVIEW_CONFIG_TYPE = "m.media_preview_config";
const JOIN_RULES_TYPE = "m.room.join_rules";

export { getClient };

// SDK enums components compare against, so they never import matrix-js-sdk values
export { EventStatus, EventType };

// Media upload, send, and fetch wrappers (re-exported from media.ts for callers)
export {
    getMediaUploadSizeLimit,
    uploadAttachment,
    sendFile,
    sendExistingMedia,
    sendVoiceMessage,
    mxcToHttp,
    fetchAttachmentBlob,
    fetchDecryptedAttachment,
    fetchDecryptedAttachmentBlob,
    fetchRawAttachment,
    fetchRawDecryptedAttachment,
    saveAttachment,
    NotMediaError,
    fetchMediaBytes,
    explainMediaFailure,
    getContentType,
    fetchRoomMediaPage,
    uploadContent,
} from "./media";
export type { MediaCaption, MediaRelation, RoomMediaPage } from "./media";

// Local index of encrypted rooms (search + media drawer); see eventIndex.ts.
import {
    deleteEventIndex,
    findPreviousIndexedMessageTs,
    isEventIndexActive,
} from "./eventIndex";
import {
    backfillEmptyTimeline,
    noteLiveSyncResponse,
    primeBackwardToken,
    primeBackwardTokenBefore,
    resetLiveSyncDelivered,
    roomLacksState,
    scheduleJoinedRoomsReconcile,
    seedRoomStateIfMissing,
    seedStatelessRooms,
} from "./roomHealing";
import {
    buildSlidingSync,
    claimSlidingProbe,
    getActiveSlidingSync,
    isUsingSlidingSync,
    slidingRequestTimeoutMs,
} from "./slidingSync";
import {
    configuredRtcFoci,
    getActiveVoiceRoomId,
    leaveVoiceCall,
} from "./livekitCall";
export {
    startEventIndex,
    stopEventIndex,
    deleteEventIndex,
    isEventIndexActive,
    refreshPrefetchPlan,
    searchLocalIndex,
    searchLocalIndexRooms,
    resolveIndexedEventId,
    getIndexedMedia,
} from "./eventIndex";
export type { LocalSearchResult } from "./eventIndex";
export {
    startPeerSearch,
    stopPeerSearch,
    searchPeerIndex,
    type PeerSearchOutcome,
} from "./peerSearch";

function getIndexedDBFactory(): IDBFactory | null {
    try {
        return globalThis.indexedDB ?? null;
    } catch {
        return null;
    }
}

function getLocalStorage(): Storage | undefined {
    try {
        return globalThis.localStorage;
    } catch {
        return undefined;
    }
}

function getSyncDbName(
    userId: string,
    deviceId: string,
    sliding = isSlidingSyncEnabled(userId),
): string {
    // Sliding sync feeds the store differently from /sync v2, so the two never
    // share a cache: flipping the toggle must not replay one's data as the other's.
    const suffix = sliding ? "sliding-sync" : "sync";
    return `matrix-client:${encodeURIComponent(userId)}:${encodeURIComponent(deviceId)}:${suffix}`;
}

/** Delete one of an account's sync stores, under the name the SDK gives it. */
async function deleteSyncDb(name: string): Promise<void> {
    const factory = getIndexedDBFactory();
    if (factory)
        await deleteDatabaseWithOutcome(
            factory,
            `matrix-js-sdk:${name}`,
            5_000,
        );
}

/**
 * Delete everything cached for an account that is not running and leaves this
 * device: its rooms and messages, encryption store, search index and pack
 * images. The running account goes through logout().
 */
export async function deleteStoredAccountData(
    userId: string,
    deviceId: string,
): Promise<void> {
    const key = snapshotKey(userId, deviceId);
    await Promise.all([
        deleteCryptoStore(userId, deviceId),
        deleteEventIndex(userId, deviceId),
        deleteSyncDb(getSyncDbName(userId, deviceId, true)),
        deleteSyncDb(getSyncDbName(userId, deviceId, false)),
        deleteSnapshot(key),
        deleteHierarchies(key),
        deleteMediaSizes(key),
        deletePackSheets(userId),
        deleteProfileCache(userId),
        deleteFavouriteStillCache(userId),
    ]);
}

/** A refreshed OAuth token pair, handed to whoever persists the session. */
export interface RefreshedTokens {
    userId: string;
    accessToken: string;
    refreshToken?: string;
    /** Epoch ms the new access token stops working, when the provider said. */
    expiresAt?: number;
}

let tokenRefreshListener: ((tokens: RefreshedTokens) => void) | null = null;

/**
 * Register the one place refreshed tokens are persisted. The refresh token
 * rotates, so every refresh MUST reach storage or the next restart is signed
 * out. Set once at boot, before any client exists.
 */
export function setTokenRefreshListener(
    listener: ((tokens: RefreshedTokens) => void) | null,
): void {
    tokenRefreshListener = listener;
}

// The freshest token pair per account, kept apart from the registry so a
// refresh that lands before a new login has been saved (sync is still
// starting) is not lost: the caller reads it back when it does save.
const latestTokens = new Map<
    string,
    { accessToken: string; refreshToken?: string; expiresAt?: number }
>();

/** The most recent tokens known for `userId` this page session, if refreshed or issued. */
export function getLatestTokens(
    userId: string,
): { accessToken: string; refreshToken?: string; expiresAt?: number } | null {
    return latestTokens.get(userId) ?? null;
}

function handleTokenRefresh(
    userId: string,
    tokens: { accessToken: string; refreshToken?: string; expiry?: Date },
): void {
    const refreshToken =
        tokens.refreshToken ?? latestTokens.get(userId)?.refreshToken;
    const next = {
        accessToken: tokens.accessToken,
        refreshToken,
        expiresAt: tokens.expiry?.getTime(),
    };
    latestTokens.set(userId, next);
    try {
        tokenRefreshListener?.({ userId, ...next });
    } catch (err) {
        console.warn("[oauth] persisting refreshed tokens failed", err);
    }
}

/**
 * Dev only: a fetch that waits `localStorage["zam:devLatencyMs"]` ms before
 * each request, to measure startup under WAN latency. `send` itself in
 * production builds (the body is dropped by the DEV guard).
 */
/** Identifies the client whose requests feed the usage-limit store. */
let usageLimitOwner: object | null = null;

function devLatencyFetch(send: typeof fetch): typeof fetch {
    if (!import.meta.env.DEV) return send;
    return (input, init) => {
        let ms = 0;
        try {
            ms = Number(localStorage.getItem("zam:devLatencyMs"));
        } catch {
            // No storage: no injected latency.
        }
        if (!(ms > 0)) return send(input, init);
        // Waits on a MessageChannel loop, not setTimeout: a page the browser
        // treats as backgrounded during boot aligns timers to 1 s, which
        // turned a 200 ms delay into about 1 s and skewed the measurement.
        const t0 = performance.now();
        return new Promise<void>((resolve) => {
            const ch = new MessageChannel();
            ch.port1.onmessage = () =>
                performance.now() - t0 >= ms
                    ? resolve()
                    : ch.port2.postMessage(0);
            ch.port2.postMessage(0);
        }).then(() => send(input, init));
    };
}

/** The background own-keys verdicts, read by startSync for the same client. */
const deferredKeysVerdicts = new WeakMap<
    MatrixClient,
    Promise<OwnKeysVerdict>
>();

async function createAuthenticatedClient(opts: {
    baseUrl: string;
    accessToken: string;
    userId: string;
    deviceId: string;
    refreshToken?: string;
    oauth?: OAuthSessionInfo;
    accessTokenExpiresAt?: number;
}): Promise<MatrixClient> {
    // Before anything else: a tab that doesn't own the session must not touch
    // the running client, its stores or the network.
    if (!(await claimSessionOwnership(opts.userId, opts.deviceId)))
        throw new SessionInUseError();
    bootMark("session-owned");
    if (opts.oauth) {
        // Another tab may be refreshing this account while it runs nowhere
        // (inactiveAccountTokens.ts). It is ours from here on: wait for that
        // refresh and start with its result, not the used-up token.
        await waitForTokenRefresh(opts.userId);
        await takeNewerStoredTokens();
        const stored = accountsState.registry.accounts.find(
            (a) => a.userId === opts.userId && a.deviceId === opts.deviceId,
        );
        if (
            stored?.refreshToken &&
            (stored.accessTokenExpiresAt ?? 0) >
                (opts.accessTokenExpiresAt ?? 0)
        )
            opts = {
                ...opts,
                accessToken: stored.accessToken,
                refreshToken: stored.refreshToken,
                accessTokenExpiresAt: stored.accessTokenExpiresAt,
            };
    }
    matrixClient?.stopClient();
    // The slot below only changes several awaits later, and stopClient() does
    // NOT abort the predecessor's in-flight requests — so retire its ownership
    // NOW. Otherwise a 401 arriving from the account we just stopped still
    // passes its listeners' guard and runs root session-expiry teardown
    // against the account that is signing in.
    retireClientGeneration();
    // Do NOT destroy the previous store here: with multiple signed-in
    // accounts the outgoing client usually belongs to an account that stays
    // signed in, and deleting its per-account sync cache (or racing that
    // async deletion against the add-account reload) corrupts or cold-boots
    // its next session. The deliberate privacy wipe on sign-out lives in
    // logout() via clearStores().
    setMatrixStore(null);
    // Same reasoning as the media limit below: the outgoing client's memoized
    // space-child lists must not be carried into the incoming account's session.
    spaceChildCache.clear();
    runSessionTeardown();
    // Write pending crypto changes to the vault before the account changes.
    void flushMirror();
    // The outgoing account's learned media sizes are flushed and dropped; the
    // incoming account loads its own in hydrateRoomListCache.
    void unbindLearnedMediaSizes();
    resetRoomListCache();
    resetHierarchyCache();
    // Drop the previous server's cached media-config upload limit — this funnel
    // runs on every login, session restore, and account switch, so a switch to
    // a different homeserver must not keep the old server's `m.upload.size`.
    resetMediaUploadSizeLimit();
    // NOT dead code. Room-creation follow-ups are remembered per session, and
    // one sign-out path does NOT reload the page: session expiry
    // (`handleSessionExpired` in routes/+page.svelte) swaps to the login view
    // IN PLACE, so the next sign-in runs in this same JS realm. Account A's
    // stranded DM record would then still be here — and `findDm` keys on the
    // partner id alone — so account B opening a DM with the same partner would
    // be handed A's room id, have it written into B's `m.direct`, and be
    // dropped into a room B cannot open, for the rest of the page session.
    pendingFollowUps.reset();

    const indexedDB = getIndexedDBFactory();
    const store = indexedDB
        ? new IndexedDBStore({
              indexedDB,
              localStorage: getLocalStorage(),
              dbName: getSyncDbName(opts.userId, opts.deviceId),
          })
        : null;
    if (store) guardMemberClears(store);

    // Offer SAS (emoji) AND QR verification. Set at createClient time so the
    // crypto layer advertises them from the first key upload (Layer 1).
    // Reciprocate is what the *scanning* side sends after a successful scan, so
    // it must be advertised by any client that can show a code.
    // cryptoCallbacks back secret storage (4S) so cross-signing/backup secrets
    // resolve without re-prompting during setup and when secrets arrive (Layer 2).
    const { oauth, accessTokenExpiresAt, ...clientOpts } = opts;
    if (oauth) {
        latestTokens.set(opts.userId, {
            accessToken: opts.accessToken,
            refreshToken: opts.refreshToken,
            expiresAt: accessTokenExpiresAt,
        });
    } else {
        latestTokens.delete(opts.userId);
        delete clientOpts.refreshToken;
    }
    // Every request goes through the usage-limit watch (UsageLimitBanner);
    // a request still in flight from a client replaced since reports nothing.
    resetUsageLimits();
    prefetchGate.reset();
    const limitOwner = {};
    usageLimitOwner = limitOwner;
    // Sync is sent at high priority (requestLanes.ts) so media never queues it.
    const watchedFetch = limitWatchingFetch(
        withSyncPriorityFetch(
            devLatencyFetch(
                createNativeApiFetch(
                    window.desktop?.pluginFetch,
                    (input, init) => fetch(input, init),
                    location.origin,
                ),
            ),
        ),
        (signal, url) => {
            if (usageLimitOwner !== limitOwner) return;
            reportUsageLimit(signal, url);
            if (signal.kind === "rateLimited")
                prefetchGate.rateLimited(signal.retryAfterMs, Date.now());
        },
        (url, method) => {
            if (usageLimitOwner === limitOwner) noteUsageOk(url, method);
        },
    );
    const commonOpts = {
        ...clientOpts,
        // The SDK refreshes on M_UNKNOWN_TOKEN (and shortly before a known
        // expiry) and revokes at the provider on logout, given the client id.
        ...(oauth
            ? {
                  oauthClientId: oauth.clientId,
                  onTokenRefresh: (tokens: {
                      accessToken: string;
                      refreshToken?: string;
                      expiry?: Date;
                  }) => handleTokenRefresh(opts.userId, tokens),
              }
            : {}),
        fetchFn: watchedFetch,
        timelineSupport: true,
        verificationMethods: [
            VerificationMethod.Sas,
            VerificationMethod.ShowQrCode,
            VerificationMethod.ScanQrCode,
            VerificationMethod.Reciprocate,
        ],
        cryptoCallbacks: getCryptoCallbacks(),
    };

    let client = createClient({
        ...commonOpts,
        store: store ?? undefined,
    });

    if (store) {
        resetSyncStoreFallback();
        try {
            await store.startup();
            setMatrixStore(store);
            bootMark("store-ready");
        } catch (err) {
            console.warn(
                "[matrix] IndexedDB store startup failed; falling back to memory store",
                err,
            );
            reportStorageError(err, { fromIndexedDB: true });
            markSyncStoreFallback();
            client = createClient(commonOpts);
        }
    }

    addOrderHints(client, bottomEventId, () => settingsState.orderHints);
    guardUnknownRooms(client);
    letPolicyRefusalsPassSendGate();
    keepGameMovesInRoom();
    applyEditsInJumpViews();
    installClient(client);

    // Warm the /versions cache. The SDK's getVersions keeps its promise
    // (serverVersionsPromise), so startClient's await and doesServerSupportThread
    // reuse this one request instead of making their own round trips.
    // Failures are not kept by the SDK, so startClient simply retries.
    void client.getVersions().catch(() => {});

    // Start the push rules fetch now too. The sliding sync first request waits
    // for it (sliding-sync-sdk.ts sync()), so this round trip overlaps
    // initCrypto instead. The client's first getPushRules call reuses it.
    const getPushRulesOriginal = client.getPushRules.bind(client);
    client.getPushRules = firstCallWrapper(
        getPushRulesOriginal,
        getPushRulesOriginal(),
    );

    // Start the sliding sync capability probe now as well, so its round trip
    // overlaps initCrypto. Only for accounts that opted in (buildSlidingSync
    // checks the same flag) and whose support is not already known from a
    // recent probe. The probe carries no extensions and uses its own conn_id, so
    // it never resets the real connection (see slidingProbe.ts).
    if (
        isSlidingSyncEnabled(opts.userId) &&
        !isSlidingSyncKnownSupported(opts.userId)
    )
        startSlidingProbe(client);

    // Initialise E2EE before the caller starts sync, so crypto is ready when
    // to-device / m.room.encrypted events arrive. Never throws — a crypto-init
    // failure degrades gracefully (unencrypted rooms keep working; encrypted
    // rooms render UTD placeholders).
    await initCrypto(client, opts.userId, opts.deviceId);

    // A fresh crypto store under a device the server already has keys for:
    // the old store is gone. Sign the device out (which takes its stale keys
    // off the server, so senders stop encrypting to them) rather than give
    // it new keys nobody's crypto will accept.
    if ((await ownDeviceKeysCheckMode(client)) === "background") {
        // Routine boot: this device's recorded key matches the store. The
        // server comparison runs without holding the shell, and outgoing
        // crypto requests wait for its verdict (deferOwnDeviceKeysCheck).
        bootMark("keys-check-deferred");
        const owner = captureClient();
        const verdict = deferOwnDeviceKeysCheck(client).then(async (result) => {
            bootMark("keys-check-done");
            if (result === "replaced" && ownedClient(owner)) {
                console.warn(
                    `[matrix] encryption data for ${opts.deviceId} is gone; signing it out`,
                );
                try {
                    await client.logout(true);
                } catch (err) {
                    console.warn(
                        "[matrix] signing out the lost session failed",
                        err,
                    );
                }
                forgetOwnDeviceKey(opts.userId, opts.deviceId);
            }
            return result;
        });
        deferredKeysVerdicts.set(client, verdict);
    } else {
        bootMark("keys-check-start");
        if (await ownDeviceKeysReplaced(client)) {
            console.warn(
                `[matrix] encryption data for ${opts.deviceId} is gone; signing it out`,
            );
            try {
                await client.logout(true);
            } catch (err) {
                console.warn(
                    "[matrix] signing out the lost session failed",
                    err,
                );
            }
            forgetOwnDeviceKey(opts.userId, opts.deviceId);
            throw new CryptoStoreLostError();
        }
        bootMark("keys-check-done");
    }

    // Ask the browser not to evict our IndexedDB (crypto + sync stores).
    // Fire-and-forget: never block boot, never throw. Idempotent — a no-op
    // once the origin is already persisted, so re-running on every login /
    // session restore / account switch is cheap and safe.
    void requestPersistentStorage();

    return client;
}

/**
 * `quiet` skips the "auto-discovery failed" toast: the login form looks the
 * server up while the user is still typing, where a failed guess is expected.
 */
export async function resolveHomeserver(
    input: string,
    { quiet = false }: { quiet?: boolean } = {},
): Promise<string> {
    const normalized = input.trim().replace(/\/$/, "");
    const withProtocol = normalized.startsWith("http")
        ? normalized
        : `https://${normalized}`;

    // Fetch the well-known descriptor. A request that never lands leaves
    // status === null; invalid JSON on a 2xx leaves data === undefined —
    // classifyWellKnown treats both as FAIL_PROMPT.
    let status: number | null = null;
    let data: unknown = undefined;
    try {
        const res = await fetch(`${withProtocol}/.well-known/matrix/client`);
        status = res.status;
        if (res.ok) {
            try {
                data = await res.json();
            } catch {
                data = undefined;
            }
        }
    } catch {
        status = null;
    }

    const outcome = classifyWellKnown(status, data);
    if (outcome.action === "ignore") {
        // 404 → no delegation; use the typed address silently.
        return withProtocol;
    }
    if (outcome.action === "prompt") {
        // Auto-discovery failed but the typed address may still work — use it,
        // and inform the user (spec FAIL_PROMPT).
        if (!quiet)
            showErrorToast(t("client.serverAutoDiscoveryFailedUsingThe"));
        return withProtocol;
    }

    // A base_url was discovered — validate it against /versions before we
    // trust the redirect target, so we never log in against an unvalidated
    // homeserver. Plain fetch with a 3s timeout.
    const base = outcome.baseUrl;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    let versionsOk = false;
    try {
        const versionsRes = await fetch(`${base}/_matrix/client/versions`, {
            signal: controller.signal,
        });
        versionsOk = versionsRes.ok;
    } catch {
        versionsOk = false;
    } finally {
        clearTimeout(timer);
    }
    if (!versionsOk) {
        throw new Error(t("client.discoveredHomeserverFailedValidation"));
    }
    return base;
}

export type LoginResult = {
    userId: string;
    accessToken: string;
    deviceId: string;
    homeserverUrl: string;
    /** Native OAuth sessions only. */
    refreshToken?: string;
    oauth?: OAuthSessionInfo;
    accessTokenExpiresAt?: number;
};

type OAuthTokens = {
    refreshToken?: string;
    oauth: OAuthSessionInfo;
    accessTokenExpiresAt?: number;
};

/**
 * Shared tail of every sign-in path: record the sliding-sync choice, build the
 * authenticated client from the /login (or /register) response and hand the
 * session back to the caller.
 */
async function finishLogin(
    tempClient: MatrixClient,
    response: { user_id: string; access_token?: string; device_id?: string },
    slidingSync: boolean,
    oauthTokens?: OAuthTokens,
): Promise<LoginResult> {
    const resolvedURL = tempClient.getHomeserverUrl();
    tempClient.stopClient();

    // Must be recorded before the client is built: the store name depends on it.
    setSlidingSyncEnabled(response.user_id, slidingSync);
    await createAuthenticatedClient({
        baseUrl: resolvedURL,
        accessToken: response.access_token!,
        userId: response.user_id,
        deviceId: response.device_id!,
        ...oauthTokens,
    });

    return {
        userId: response.user_id,
        accessToken: response.access_token!,
        deviceId: response.device_id!,
        homeserverUrl: resolvedURL,
        ...oauthTokens,
    };
}

export async function login(
    homeserverUrl: string,
    username: string,
    password: string,
    slidingSync = false,
): Promise<LoginResult> {
    const resolvedBase = await resolveHomeserver(homeserverUrl);
    const tempClient = createClient({ baseUrl: resolvedBase });

    const response = await tempClient.login("m.login.password", {
        identifier: { type: "m.id.user", user: username },
        password: password,
        initial_device_display_name: "Zam",
    });

    return finishLogin(tempClient, response, slidingSync);
}

/**
 * Resolve a typed homeserver address (well-known included) and read how it
 * lets users sign in: native OAuth metadata when it publishes it, and the
 * legacy /login flows. `baseUrl` is the resolved address, which every flow
 * must reuse so a token is redeemed where it was issued. `options` is null
 * when only the OAuth metadata could be read; it throws when neither could.
 */
export async function getLoginOptions(homeserverUrl: string): Promise<{
    baseUrl: string;
    options: LoginOptions | null;
    oauth: ValidatedAuthMetadata | null;
}> {
    const baseUrl = await resolveHomeserver(homeserverUrl, { quiet: true });
    const tempClient = createClient({ baseUrl });
    try {
        const [flows, oauth] = await Promise.all([
            tempClient.loginFlows().catch(() => null),
            discoverOAuthMetadata(baseUrl),
        ]);
        if (!flows && !oauth)
            throw new Error(t("client.discoveredHomeserverFailedValidation"));
        return {
            baseUrl,
            options: flows ? parseLoginFlows(flows.flows) : null,
            oauth,
        };
    } finally {
        tempClient.stopClient();
    }
}

/**
 * Finish a native OAuth sign-in: exchange the authorization code (PKCE) for
 * tokens, learn who they belong to, and start the session with refresh and
 * revoke wired up. The provider is re-discovered and must still be the one
 * the attempt started with.
 */
export async function loginWithOAuthCode(
    pending: PendingOAuth,
    code: string,
): Promise<LoginResult> {
    const metadata = await discoverOAuthMetadata(pending.baseUrl);
    if (!metadata || metadata.issuer !== pending.issuer) {
        throw new Error(t("client.oauthProviderChanged"));
    }
    const oauth2 = new OAuth2(metadata, {
        clientId: pending.clientId,
        deviceId: pending.deviceId,
        codeVerifier: pending.codeVerifier,
    });
    const requestStart = Date.now();
    const tokens = await oauth2.completeAuthorizationCodeGrant(
        code,
        pending.redirectUri,
    );
    return finishOAuthTokens({
        baseUrl: pending.baseUrl,
        issuer: metadata.issuer,
        clientId: pending.clientId,
        deviceId: pending.deviceId,
        tokens,
        requestStart,
        slidingSync: pending.slidingSync,
    });
}

/**
 * Start the session for tokens the provider issued, by whichever grant: learn
 * who they belong to and wire up refresh and revoke. Shared by the redirect
 * sign-in and QR sign-in (device-code grant).
 */
export async function finishOAuthTokens(opts: {
    baseUrl: string;
    issuer: string;
    clientId: string;
    /** The device id requested in the scope; the server's answer wins. */
    deviceId: string;
    tokens: {
        access_token: string;
        refresh_token?: string;
        expires_in?: number;
    };
    requestStart: number;
    slidingSync: boolean;
}): Promise<LoginResult> {
    const { tokens } = opts;
    const tempClient = createClient({
        baseUrl: opts.baseUrl,
        accessToken: tokens.access_token,
    });
    const who = await tempClient.whoami();
    return finishLogin(
        tempClient,
        {
            user_id: who.user_id,
            access_token: tokens.access_token,
            device_id: who.device_id ?? opts.deviceId,
        },
        opts.slidingSync,
        {
            refreshToken: tokens.refresh_token,
            oauth: { clientId: opts.clientId, issuer: opts.issuer },
            accessTokenExpiresAt: tokens.expires_in
                ? opts.requestStart + tokens.expires_in * 1000
                : undefined,
        },
    );
}

/**
 * The provider's account management page for the signed-in OAuth session
 * (password, sessions, deactivation), optionally deep-linked to an action.
 * Null when the session is not OAuth, or the provider publishes none.
 */
export async function getAccountManagementUrl(
    action?: AccountManagementAction,
    deviceId?: string,
): Promise<string | null> {
    const client = matrixClient;
    if (!client) return null;
    try {
        const meta = await client.getAuthMetadata();
        return buildAccountManagementUrl(meta.account_management_uri, {
            action,
            deviceId,
            supportedActions: meta.account_management_actions_supported,
        });
    } catch {
        return null;
    }
}

/**
 * Best-effort server-side sign-out of a stored account that has no live client
 * (the switcher's "sign out" on a dormant account). OAuth sessions are revoked
 * at the provider (refresh token first: it still works when the access token
 * has lapsed); the rest use POST /logout. Never throws: the account leaves this
 * device either way.
 */
export async function signOutStoredAccount(
    account: StoredAccount,
): Promise<void> {
    const fetchFn = accountFetch(account.userId);
    try {
        if (account.oauth) {
            // A refresh under way would replace the tokens revoked here.
            await waitForTokenRefresh(account.userId);
            account =
                accountsState.registry.accounts.find(
                    (a) =>
                        a.userId === account.userId &&
                        a.deviceId === account.deviceId,
                ) ?? account;
            if (!account.oauth) return;
            const metadata = await discoverOAuthMetadata(
                account.homeserverUrl,
                fetchFn,
            );
            if (!metadata) return;
            const oauth2 = new OAuth2(
                metadata,
                {
                    clientId: account.oauth.clientId,
                    deviceId: account.deviceId,
                },
                undefined,
                { fetchFn },
            );
            await Promise.allSettled([
                account.refreshToken
                    ? oauth2.revokeToken(account.refreshToken, "refresh_token")
                    : undefined,
                oauth2.revokeToken(account.accessToken, "access_token"),
            ]);
            return;
        }
        await fetchFn(
            `${account.homeserverUrl.replace(/\/$/, "")}/_matrix/client/v3/logout`,
            {
                method: "POST",
                headers: { Authorization: `Bearer ${account.accessToken}` },
            },
        );
    } catch {
        // ignore: server unreachable; the token stays valid server-side
    }
}

/** The homeserver's SSO redirect endpoint, optionally for one provider. */
export function getSsoRedirectUrl(
    baseUrl: string,
    redirectUrl: string,
    opts: { loginType: "sso" | "cas"; idpId?: string; register?: boolean },
): string {
    const tempClient = createClient({ baseUrl });
    const url = tempClient.getSsoLoginUrl(
        redirectUrl,
        opts.loginType,
        opts.idpId,
        opts.register ? SSOAction.REGISTER : SSOAction.LOGIN,
    );
    tempClient.stopClient();
    return url;
}

/**
 * Redeem the one-time loginToken an SSO redirect handed back. `baseUrl` is
 * the already-resolved homeserver the SSO flow started on.
 */
export async function loginWithSsoToken(
    baseUrl: string,
    loginToken: string,
    slidingSync = false,
): Promise<LoginResult> {
    const tempClient = createClient({ baseUrl });
    const response = await tempClient.login("m.login.token", {
        token: loginToken,
        initial_device_display_name: "Zam",
    });
    return finishLogin(tempClient, response, slidingSync);
}

export async function register(
    homeserverUrl: string,
    username: string,
    password: string,
    opts: {
        registrationToken?: string;
        slidingSync?: boolean;
        prompt: RegistrationPrompter;
    },
): Promise<LoginResult> {
    const resolvedBase = await resolveHomeserver(homeserverUrl);
    const tempClient = createClient({ baseUrl: resolvedBase });

    const body: Record<string, unknown> = {
        username,
        password,
        initial_device_display_name: "Zam",
        inhibit_login: false,
    };

    try {
        const response = await runRegistration<RegisterResponse>({
            baseUrl: resolvedBase,
            token: opts.registrationToken,
            prompt: opts.prompt,
            driver: {
                submit: (auth) =>
                    tempClient.registerRequest(auth ? { ...body, auth } : body),
                requestEmailToken: (email, clientSecret, attempt) =>
                    tempClient.requestRegisterEmailToken(
                        email,
                        clientSecret,
                        attempt,
                    ),
            },
        });
        return await finishLogin(
            tempClient,
            response,
            opts.slidingSync ?? false,
        );
    } catch (err) {
        tempClient.stopClient();
        throw err;
    }
}

/**
 * What the homeserver at the resolved `baseUrl` allows for sign-up (open,
 * token-only or closed), read by sending an empty `POST /register`, which
 * only returns the UIA challenge. Never throws.
 */
export async function probeRegistration(
    baseUrl: string,
): Promise<RegistrationSupport> {
    try {
        const res = await fetch(`${baseUrl}/_matrix/client/v3/register`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: "{}",
        });
        const data = (await res.json().catch(() => ({}))) as {
            errcode?: string;
        };
        if (res.ok) return { kind: "unknown" };
        return readRegistrationProbe({
            httpStatus: res.status,
            errcode: data.errcode,
            data,
        });
    } catch {
        return { kind: "unknown" };
    }
}

/**
 * Whether `username` is free on the resolved homeserver `baseUrl`: true /
 * false, or null when the server can't say. A name the server refuses
 * outright reads false, with `issue` saying why.
 */
export async function checkUsernameAvailable(
    baseUrl: string,
    username: string,
): Promise<{ available: boolean | null; issue?: string }> {
    try {
        const res = await fetch(
            `${baseUrl}/_matrix/client/v3/register/available?username=${encodeURIComponent(username)}`,
        );
        const data = (await res.json().catch(() => ({}))) as {
            available?: boolean;
            errcode?: string;
            error?: string;
        };
        if (res.ok) return { available: data.available === true };
        if (data.errcode === "M_USER_IN_USE") return { available: false };
        if (
            data.errcode === "M_INVALID_USERNAME" ||
            data.errcode === "M_EXCLUSIVE"
        )
            return {
                available: false,
                issue: describeRegistrationError({
                    errcode: data.errcode,
                    data,
                }),
            };
        return { available: null };
    } catch {
        return { available: null };
    }
}

export async function reconnect(
    homeserverUrl: string,
    userId: string,
    accessToken: string,
    deviceId: string,
    oauth?: {
        oauth: OAuthSessionInfo;
        refreshToken?: string;
        accessTokenExpiresAt?: number;
    },
): Promise<void> {
    await createAuthenticatedClient({
        baseUrl: homeserverUrl,
        accessToken,
        userId,
        deviceId,
        ...oauth,
    });
}

// False until the first PREPARED (i.e. the initial sync has finished). Used to
// suppress notification sounds/popups for the backlog of events replayed on
// page load — the user should only be alerted for events that arrive live.
let initialSyncComplete = false;

/** True once the initial sync has finished and incoming events are genuinely new. */
export function isInitialSyncComplete(): boolean {
    return initialSyncComplete;
}

// When the sync loop last got a response (any state). Drives the stuck-sync
// watchdog in startSync; see shouldKickSync.
let lastSyncResponseAt = Date.now();
// Watchdog restarts since the last response; each one doubles the next wait.
let watchdogStrikes = 0;

// When sync last delivered a real (non-cached) response, the latest sync state,
// and when the page last came back from hidden. kickIf back-dates
// lastSyncResponseAt to pace the watchdog, so it can't answer "has sync caught
// up since the app resumed"; these can (see isSyncStale).
let lastRealSyncResponseAt = 0;
let lastSyncState: string | null = null;
let resumedAt = 0;

const isHealthySyncState = (state: string | null): boolean =>
    state === "SYNCING" || state === "PREPARED" || state === "CATCHUP";

/**
 * Whether the live timelines may be behind the server: the page is hidden, it
 * came back from the background and no sync response has landed since, or
 * sync isn't running. A notification tap on Android typically lands in
 * exactly this window, before the resumed sync has delivered the message.
 */
export function isSyncStale(): boolean {
    if (document.visibilityState === "hidden") return true;
    if (resumedAt >= lastRealSyncResponseAt) return true;
    return !isHealthySyncState(lastSyncState);
}

// How long after a fresh sync response to keep waiting for its room events:
// the SDK processes room data asynchronously (sliding sync's onRoomData awaits
// before appending), so the response's state change can beat its events.
const SYNC_SETTLE_MS = 2000;

/**
 * Wait for `eventId` to reach `room`'s live timeline, letting sync catch up
 * first. Resolves "live" once it is there; "absent" if a sync response landed
 * after this call and the event still isn't live (so it is genuinely older
 * than the live window); "timeout" if sync never answered.
 *
 * Lets a notification jump land in the live view rather than a context
 * window when sync is only briefly behind.
 */
export function waitForLiveEvent(
    room: Room,
    eventId: string,
    timeoutMs: number,
): Promise<"live" | "absent" | "timeout"> {
    if (isInLiveTimeline(room, eventId)) return Promise.resolve("live");
    const client = matrixClient;
    if (!client) return Promise.resolve("timeout");
    return new Promise((resolve) => {
        let settle: ReturnType<typeof setTimeout> | undefined;
        const finish = (result: "live" | "absent" | "timeout") => {
            clearTimeout(timer);
            clearTimeout(settle);
            room.off(RoomEvent.Timeline as never, onTimeline as never);
            client.off(ClientEvent.Sync, onSync as never);
            resolve(result);
        };
        const onTimeline = () => {
            if (isInLiveTimeline(room, eventId)) finish("live");
        };
        const onSync = (
            state: string,
            _prev: string | null,
            data?: { fromCache?: boolean },
        ) => {
            if (!isHealthySyncState(state) || data?.fromCache) return;
            settle ??= setTimeout(
                () =>
                    finish(isInLiveTimeline(room, eventId) ? "live" : "absent"),
                SYNC_SETTLE_MS,
            );
        };
        const timer = setTimeout(() => finish("timeout"), timeoutMs);
        room.on(RoomEvent.Timeline as never, onTimeline as never);
        client.on(ClientEvent.Sync, onSync as never);
    });
}

/**
 * Abort the in-flight sync request and start a fresh one right away, for a
 * long-poll that may be stuck on a dead connection (see shouldKickSync).
 * Sliding sync has resend() for exactly this. Classic /sync has no public
 * hook, so abort its request through SyncApi's controller (swapping in a new
 * one so the loop's next requests aren't born aborted): the loop treats that
 * as a dropped connection and starts its keep-alive, which retryImmediately
 * then runs at once instead of after its 2-7s backoff.
 */
// Set once the client was stopped to free the crypto store in the background
// (releaseClientForBackground). Nothing may restart sync until
// restartAfterBackgroundRelease has brought crypto back.
let backgroundReleased = false;

// Starts sync again through the app's own startup path (the root page's
// beginSync, so its listeners and callbacks are the usual ones). Registered
// while a session is running; see setSyncRestarter.
let syncRestarter: (() => Promise<void>) | null = null;

/** Register (or, with null, clear) how to start sync again. */
export function setSyncRestarter(restart: (() => Promise<void>) | null): void {
    syncRestarter = restart;
}

export function isBackgroundReleased(): boolean {
    return backgroundReleased;
}

/**
 * Bring the client back after releaseClientForBackground, without a reload:
 * a fresh crypto engine (once the push decryptor has let go of the store),
 * then sync. False when that couldn't be done; the caller then reloads.
 */
export async function restartAfterBackgroundRelease(): Promise<boolean> {
    const client = matrixClient;
    if (!client || !backgroundReleased || !syncRestarter) return false;
    const userId = client.getUserId();
    const deviceId = client.getDeviceId();
    if (!userId || !deviceId) return false;
    await holdAppPageLock();
    await syncRefreshedTokensFromStorage();
    const stored = getActiveAccount();
    if (
        stored &&
        stored.userId === userId &&
        stored.accessToken !== client.getAccessToken()
    ) {
        logSync("tokens rotated while backgrounded, reloading");
        return false;
    }
    if (!(await restartCrypto(client, userId, deviceId))) return false;
    backgroundReleased = false;
    retryEngineLostDecryptions(client);
    await syncRestarter();
    logSync("restarted after the background release");
    return true;
}

const decryptGuarded = new WeakSet<MatrixClient>();

/**
 * While the client is released the OlmMachine is closed, and a decryption
 * attempted then (a push decrypt on resume, a timeline read, the SDK mapping
 * a bundled edit) fails with UNKNOWN_ERROR and is never retried: the event
 * keeps the m.bad.encrypted placeholder for good. Skip such attempts instead,
 * leaving the event encrypted so it is decrypted once the new engine is up.
 * Patched on the instance because the SDK's own mapper calls it there.
 */
function guardDecryptWhileReleased(client: MatrixClient): void {
    if (decryptGuarded.has(client)) return;
    decryptGuarded.add(client);
    const decrypt = client.decryptEventIfNeeded.bind(client);
    client.decryptEventIfNeeded = (event, options) => {
        if (backgroundReleased && matrixClient === client)
            return event.getDecryptionPromise() ?? Promise.resolve();
        return decrypt(event, options);
    };
}

/**
 * After restartAfterBackgroundRelease: retry what failed while the old
 * engine was closing (attempts already in flight when it closed, and direct
 * attemptDecryption calls the guard does not see). A failed event no longer
 * passes shouldAttemptDecryption, so it needs an explicit retry; bundled
 * edits are on no timeline, so they are walked through their originals.
 */
function retryEngineLostDecryptions(client: MatrixClient): void {
    const backend = (
        client as unknown as {
            cryptoBackend?: Parameters<MatrixEvent["attemptDecryption"]>[0];
        }
    ).cryptoBackend;
    if (!backend) return;
    for (const room of client.getRooms()) {
        const events = [
            ...liveChainEvents(room),
            ...room.getThreads().flatMap((thread) => thread.events),
        ];
        for (const event of events) {
            for (const ev of [event, event.replacingEvent()]) {
                if (
                    ev?.isDecryptionFailure() &&
                    ev.decryptionFailureReason ===
                        DecryptionFailureCode.UNKNOWN_ERROR
                )
                    void ev
                        .attemptDecryption(backend, { isRetry: true })
                        .catch(() => {});
            }
        }
    }
}

/** Whether an upload, or a send the server hasn't confirmed, is in flight. */
export function hasSendsInFlight(): boolean {
    if (!matrixClient) return false;
    if (mediaUploadsInFlight() > 0) return true;
    // The SDK's crypto uploads key bundles by itself.
    if (matrixClient.getCurrentUploads().length > 0) return true;
    return matrixClient
        .getRooms()
        .some((room) =>
            room
                .getPendingEvents()
                .some(
                    (e) =>
                        e.status === EventStatus.ENCRYPTING ||
                        e.status === EventStatus.SENDING ||
                        e.status === EventStatus.QUEUED,
                ),
        );
}

/**
 * Stop the client and let go of the crypto store, so the hidden push
 * decryptor can open it while this page can't run in the background
 * (backgroundRelease.ts). restartAfterBackgroundRelease brings it back.
 *
 * The lock is only released once every call the engine had already taken
 * has finished: they keep writing to the store after the engine is closed.
 * False when that didn't happen in time; the store is then kept (pushes fall
 * back to generic text) rather than shared.
 */
export async function releaseClientForBackground(): Promise<boolean> {
    if (backgroundReleased) return false;
    backgroundReleased = true;
    const client = matrixClient;
    if (client) {
        // Before the engine closes: from here on a decryption would fail for
        // good (see guardDecryptWhileReleased).
        guardDecryptWhileReleased(client);
        // Stops sync and closes the OlmMachine (RustCrypto.stop): no new
        // engine work from here on.
        client.stopClient();
    }
    if (!(await waitForCryptoEngineIdle(ENGINE_IDLE_TIMEOUT_MS))) {
        logSync(
            "background release: crypto engine still busy, keeping the store",
        );
        return false;
    }
    if (vaultAvailable()) {
        let flushTimer: ReturnType<typeof setTimeout> | undefined;
        try {
            await Promise.race([
                flushMirror(),
                new Promise<void>((resolve) => {
                    flushTimer = setTimeout(resolve, 2000);
                }),
            ]);
        } finally {
            if (flushTimer !== undefined) clearTimeout(flushTimer);
        }
    }
    releaseCryptoStoreLocks();
    // Once the lock is gone the hidden push page may refresh the same token.
    await settleTokenRefreshes();
    releaseAppPageLock();
    logSync("released in the background");
    return true;
}

function kickSync(client: MatrixClient): void {
    const sliding = getActiveSlidingSync();
    logSync(`restarting sync request (${sliding ? "sliding" : "classic"})`);
    if (sliding) {
        sliding.resend();
        return;
    }
    const api = (
        client as unknown as {
            syncApi?: {
                abortController?: AbortController;
                currentSyncRequest?: Promise<unknown>;
            };
        }
    ).syncApi;
    if (!api?.currentSyncRequest || !api.abortController) {
        // Not mid-request (already backing off): just skip the backoff.
        client.retryImmediately();
        return;
    }
    api.abortController.abort();
    api.abortController = new AbortController();
    // onSyncError runs on a later microtask and starts the keep-alive;
    // retry after it so there is a keep-alive to hurry along.
    setTimeout(() => client.retryImmediately(), 0);
}

/**
 * Start the sync loop for the current client and return a disposer that
 * detaches this session's listeners.
 *
 * Every handler is wrapped so it no-ops once a successor client owns the
 * module slot: `.off()` alone is not enough, because a callback already
 * dispatched by the emitter can still run after the detach, and the SDK's own
 * `stopClient()` never clears emitter listeners (audit LIFE-02).
 */
export async function startSync(
    onStateChange: (state: string) => void,
    onSessionExpired?: () => void,
    onSlidingSyncFallback?: (reason: string) => void,
    /**
     * The room the app is about to open. Its cached encrypted tail is
     * decrypted before the cache is published so the first timeline paint is
     * already cleartext. Other cached rooms decrypt in the background.
     */
    preferredRoomId?: string | null,
    /**
     * Called once the saved room list has been painted, before the sync
     * client starts. Only when there IS a saved list: the caller can show the
     * app from it at once instead of waiting for sync to start. Not called
     * for a first run with nothing saved. A later failure still rejects this
     * promise, so the caller must be ready to tear the shown app back down.
     */
    onCachePainted?: () => void,
): Promise<() => void> {
    const owner = captureClient();
    const client = owner.client;
    bootMark("sync-start");

    initialSyncComplete = false;
    resetLiveSyncDelivered();
    lastSyncState = null;

    const onSync = guardOwnership(
        owner,
        readOwner,
        (
            state: string,
            _prev?: string | null,
            data?: { fromCache?: boolean },
        ) => {
            lastSyncState = state;
            if (isHealthySyncState(state)) {
                lastSyncResponseAt = Date.now();
                watchdogStrikes = 0;
                if (!data?.fromCache) lastRealSyncResponseAt = Date.now();
            }
            // Classic /sync delivers the whole room list in one (cached or live)
            // pass; sliding sync reports completion from its list windows.
            if (state === "PREPARED" && !isUsingSlidingSync())
                markRoomListComplete(client);
            if (state === "SYNCING") void saveRoomListSnapshot(client);
            if (state === "PREPARED") {
                if (!initialSyncComplete) {
                    bootMark("first-sync");
                    logBootTimeline();
                }
                initialSyncComplete = true;
                seedStatelessRooms();
            }
            // Heal any joined room the initial sync dropped, in place where
            // possible — a cache-wipe reload is the last resort, never for a
            // room a prior reload already failed to fix (the boot double-flash).
            // Only once the first LIVE response is in: with a warm cache PREPARED
            // fires from IndexedDB before any /sync, and every room joined since
            // that cache was saved would look dropped (see liveSyncDelivered).
            if (
                !data?.fromCache &&
                (state === "PREPARED" || state === "SYNCING")
            )
                noteLiveSyncResponse();
            onStateChange(state);
        },
    );
    // Membership changes are how new joins surface — heal stubs right away
    // (covers joins from other devices too, not just this client's wrappers).
    const onMyMembership = guardOwnership(
        owner,
        readOwner,
        (room: Room, membership: string, prevMembership?: string) => {
            // invite → join: the room holds only the sparse set invite_state
            // delivered (no m.space.child, no power levels) and the server
            // won't re-send the rest, but it LOOKS stated — force the seed.
            // Covers accepts from another device as well as our own.
            if (membership === "join" && prevMembership === "invite") {
                void seedRoomStateIfMissing(room.roomId, true);
                return;
            }
            if (roomLacksState(room)) void seedRoomStateIfMissing(room.roomId);
        },
    );
    // Sync creates the room ALREADY joined (bare membership, no state), so
    // no membership transition fires and the join wrapper ran before the
    // room existed — ClientEvent.Room is the moment the stub appears.
    const onRoom = guardOwnership(owner, readOwner, (room: Room) => {
        if (roomLacksState(room)) void seedRoomStateIfMissing(room.roomId);
    });
    // Fired when any request comes back with M_UNKNOWN_TOKEN (token revoked,
    // password changed, device deleted, server data wiped). Without this the
    // client sits in a permanent sync-error state with no path back to login.
    const onLoggedOut = onSessionExpired
        ? guardOwnership(owner, readOwner, () => onSessionExpired())
        : null;

    client.on(ClientEvent.Sync, onSync as never);
    client.on("Room.myMembership" as never, onMyMembership as never);
    // Push rules changed (here or on another client): the SDK has already
    // swapped its cached copy, so re-derive whatever reads it.
    const onPushRules = guardOwnership(owner, readOwner, (e: MatrixEvent) => {
        if (e.getType() === EventType.PushRules) pushRulesState.revision++;
    });
    client.on(ClientEvent.AccountData, onPushRules as never);
    client.on(ClientEvent.Room as never, onRoom as never);
    const onMemberState = guardOwnership(owner, readOwner, (e: MatrixEvent) =>
        recalcCallOnMemberLoaded(e),
    );
    client.on(RoomStateEvent.Events, onMemberState);
    decryptStickerRelationsOnMap(client);
    patchEventMapper(client);
    // Sliding sync leaves timeline member changes out of room state; see
    // applyTimelineMemberEvent.
    const onTimelineMember = guardOwnership(
        owner,
        readOwner,
        (
            event: MatrixEvent,
            room: Room | undefined,
            toStartOfTimeline: boolean | undefined,
            _removed: boolean,
            data: { timeline?: EventTimeline } | undefined,
        ) => {
            if (!room || !isUsingSlidingSync()) return;
            // Sliding sync adds timeline events undecrypted (see
            // decryptForDisplay); decrypt each on arrival as classic sync does.
            if (event.shouldAttemptDecryption())
                void client.decryptEventIfNeeded(event);
            applyTimelineMemberEvent(
                room,
                event,
                data?.timeline,
                toStartOfTimeline,
            );
        },
    );
    client.on(RoomEvent.Timeline as never, onTimelineMember as never);
    const onTimelineResetStickers = guardOwnership(
        owner,
        readOwner,
        (room: Room | undefined) => {
            if (!room) return;
            gappyStickerRooms.add(room.roomId);
            timelineResets.set(
                room.roomId,
                (timelineResets.get(room.roomId) ?? 0) + 1,
            );
        },
    );
    client.on(
        RoomEvent.TimelineReset as never,
        onTimelineResetStickers as never,
    );
    const onRedactionHydratedStickers = guardOwnership(
        owner,
        readOwner,
        (event: MatrixEvent) => {
            if (!event.isRedaction()) return;
            const targetId = event.getAssociatedId();
            if (!targetId) return;
            const target = hydratedStickerEvents.get(targetId);
            if (!target) return;
            const roomId = event.getRoomId();
            const room = roomId ? client.getRoom(roomId) : null;
            if (!room) return;
            hydratedStickerEvents.delete(targetId);
            if (!target.isRedacted()) {
                target.makeRedacted(event, room);
            }
            notifyStickerHydrationListeners(target, room);
        },
    );
    client.on(ClientEvent.Event as never, onRedactionHydratedStickers as never);
    const onRedactionDetached = guardOwnership(
        owner,
        readOwner,
        (event: MatrixEvent) => redactDetachedCopies(client, event),
    );
    client.on(ClientEvent.Event as never, onRedactionDetached as never);
    // Our own receipt can land after the newest message already decrypted and
    // was counted unread (the receipts extension runs last under sliding sync).
    // Re-check the room then. Registered here, before AppShell subscribes
    // (AppShell mounts only after startSync resolves), so its receipt-driven
    // re-render reads the corrected counts.
    const onOwnReceipt = guardOwnership(
        owner,
        readOwner,
        (event: MatrixEvent, room: Room) => {
            try {
                const userId = client.getUserId();
                if (!userId || !receiptNamesUser(event, userId)) return;
                if (clearStaleEncryptedUnread(room))
                    notifyLocalUnreadChange(room.roomId);
            } catch {
                // Never break the receipt fan-out to other listeners.
            }
        },
    );
    client.on(RoomEvent.Receipt as never, onOwnReceipt as never);
    // A message decrypted after our receipt (older history paged in, or a cold
    // room's newest event) is counted unread by the SDK, and no receipt follows
    // to fix it. This listener runs after the SDK's own count fix-up, which is
    // registered in the MatrixClient constructor.
    const onDecryptedUnread = guardOwnership(
        owner,
        readOwner,
        (event: MatrixEvent) => {
            try {
                const roomId = event.getRoomId();
                const room = roomId ? client.getRoom(roomId) : null;
                if (room && clearStaleEncryptedUnread(room))
                    notifyLocalUnreadChange(room.roomId);
            } catch {
                // Never break the decryption fan-out to other listeners.
            }
        },
    );
    client.on(MatrixEventEvent.Decrypted as never, onDecryptedUnread as never);
    if (onLoggedOut) client.on(HttpApiEvent.SessionLoggedOut, onLoggedOut);

    let disposed = false;
    /** Idempotent: safe to call from a teardown path and again on re-sync. */
    const dispose = (): void => {
        if (disposed) return;
        disposed = true;
        client.off(ClientEvent.Sync, onSync as never);
        client.off("Room.myMembership" as never, onMyMembership as never);
        client.off(ClientEvent.AccountData, onPushRules as never);
        client.off(ClientEvent.Room as never, onRoom as never);
        client.off(RoomStateEvent.Events, onMemberState);
        client.off(RoomEvent.Timeline as never, onTimelineMember as never);
        client.off(
            RoomEvent.TimelineReset as never,
            onTimelineResetStickers as never,
        );
        client.off(
            ClientEvent.Event as never,
            onRedactionHydratedStickers as never,
        );
        client.off(ClientEvent.Event as never, onRedactionDetached as never);
        client.off(RoomEvent.Receipt as never, onOwnReceipt as never);
        client.off(
            MatrixEventEvent.Decrypted as never,
            onDecryptedUnread as never,
        );
        if (onLoggedOut) client.off(HttpApiEvent.SessionLoggedOut, onLoggedOut);
        document.removeEventListener("visibilitychange", onHidden);
        document.removeEventListener("visibilitychange", onVisibleKick);
        window.removeEventListener("online", onOnlineKick);
        clearInterval(syncWatchdog);
    };

    // Unstick a sync long-poll left hanging by a network blip or an OS
    // suspend, so new messages show up now rather than after the SDK's ~110s
    // request timeout. See shouldKickSync for when this fires.
    let hiddenSince: number | null = null;
    const kickIf = (
        trigger: "online" | "visible" | "watchdog",
        hiddenForMs = 0,
    ) => {
        if (!ownedClient(owner) || !initialSyncComplete) return;
        // Stopped for good in the background; the page reloads on return.
        if (backgroundReleased) return;
        const since = Date.now() - lastSyncResponseAt;
        const overdueAfter = watchdogOverdueMs(
            watchdogStrikes,
            isUsingSlidingSync() ? slidingRequestTimeoutMs() : 0,
        );
        if (!shouldKickSync(trigger, since, hiddenForMs, overdueAfter)) return;
        if (trigger === "watchdog") {
            watchdogStrikes++;
        } else {
            // The network or the app's state just changed, so the old
            // timeouts say nothing about the next request: give it the
            // normal allowance and no watchdog backoff.
            resetSlidingSyncTimeout(client);
            watchdogStrikes = 0;
        }
        logSync(
            `kick: ${trigger}, ${Math.round(since / 1000)}s since last response` +
                (hiddenForMs
                    ? `, hidden ${Math.round(hiddenForMs / 1000)}s`
                    : ""),
        );
        // Count the restart as activity so the watchdog doesn't fire again
        // before the new request has had a chance to answer.
        lastSyncResponseAt = Date.now();
        kickSync(client);
    };
    const onVisibleKick = () => {
        if (document.visibilityState === "hidden") {
            hiddenSince = Date.now();
            return;
        }
        const hiddenFor = hiddenSince === null ? 0 : Date.now() - hiddenSince;
        hiddenSince = null;
        resumedAt = Date.now();
        kickIf("visible", hiddenFor);
    };
    const onOnlineKick = () => kickIf("online");
    document.addEventListener("visibilitychange", onVisibleKick);
    window.addEventListener("online", onOnlineKick);
    const syncWatchdog = setInterval(() => {
        // A hidden tab's timers are throttled and its sockets may be frozen;
        // the visible handler covers it on return. The desktop app hidden to
        // the tray keeps running (no intensive throttling, electron/main.cjs)
        // and must still notice a stuck poll, or calls ring late.
        if (document.visibilityState === "visible" || isDesktopTray())
            kickIf("watchdog");
    }, 10_000);

    // Paint the last known room list while sync catches up.
    await hydrateRoomListCache(client, preferredRoomId);
    bootMark("roomlist-hydrated");
    if (onCachePainted && isRoomListFromCache() && ownedClient(owner))
        onCachePainted();
    // A hidden page may never come back (mobile kills it): save on the way out.
    const onHidden = () => {
        if (document.visibilityState === "hidden")
            void saveRoomListSnapshot(client, true);
    };
    document.addEventListener("visibilitychange", onHidden);

    // Without crypto, sync would still receive the room keys other sessions
    // send this one and acknowledge them, and the server deletes what was
    // acknowledged: those keys would be gone for good, and every message
    // they unlock unreadable. Sliding sync can leave them on the server;
    // classic /sync can't, so it isn't started at all.
    const cryptoDown = !isCryptoAvailable();
    setSyncHeldForCrypto(false);

    try {
        const slidingSync = await buildSlidingSync(client, {
            keepToDeviceOnServer: cryptoDown,
            initialRoomId: preferredRoomId,
            onFallback: onSlidingSyncFallback,
            onListComplete: () => markRoomListComplete(client),
            onDroppedTimelines: (roomIds) =>
                roomIds.forEach((id) => backfillEmptyTimeline(id)),
            onRoomsUpdated: (roomIds) => {
                releaseBootUnread(roomIds);
                loadUnknownCallMembers(roomIds);
            },
            onReceiptsApplied: (roomIds) =>
                markReceiptsApplied(client, roomIds),
            onSkippedEvents: (roomId, fromToken, stopAtEventId) =>
                void recoverSkippedEvents(
                    roomId,
                    fromToken,
                    stopAtEventId,
                ).catch((err) =>
                    logSync(
                        `skipped event recovery failed in ${roomId}: ${err}`,
                    ),
                ),
        });
        if (receiptsLoadedClient !== client) {
            receiptsLoadedClient = client;
            receiptsLoaded.reset();
        }
        if (slidingSync) receiptsLoaded.gate();
        else receiptsLoaded.reset();
        if (cryptoDown && !slidingSync) {
            logSync(
                "not syncing: encryption failed to start, and /sync would " +
                    "delete the room keys sent to this session",
            );
            setSyncHeldForCrypto(true);
            onStateChange("STOPPED");
            return dispose;
        }
        bootMark("startclient-start");
        await client.startClient({
            slidingSync: slidingSync,
            initialSyncLimit: 8,
            lazyLoadMembers: true,
            pendingEventOrdering: PendingEventOrdering.Detached,
            // threadSupport is an IStartClientOpts option — supportsThreads()
            // reads the opts passed HERE, not createClient's (which silently
            // ignores the key). With it off, the SDK never builds Thread objects
            // and every m.thread reply stays in the main timeline, where the
            // thread filter in getTimelineMessages hides it from view entirely.
            threadSupport: true,
        });
        bootMark("startclient-done");
        // A background keys check (createAuthenticatedClient) that found this
        // device replaced has signed it out already. End the session here the
        // way an expiry does, as the blocking path does by throwing.
        const keysVerdict = deferredKeysVerdicts.get(client);
        if (keysVerdict) {
            deferredKeysVerdicts.delete(client);
            void keysVerdict.then((verdict) => {
                if (verdict !== "replaced" || !ownedClient(owner)) return;
                showErrorToast(tForPlatform("crypto.encryptionDataLost"));
                onSessionExpired?.();
            });
        }
    } catch (err) {
        // A rejected start must not leave four listeners bound to a client the
        // caller is about to throw away.
        dispose();
        throw err;
    }

    // The slot changed while we were starting up (expiry, or a second
    // sign-in): this client never became the app's client, so detach now.
    if (!ownedClient(owner)) dispose();

    return dispose;
}

let gameMovesPatched = false;

/**
 * Game moves whose genesis event is not loaded go in the room timeline instead
 * of nowhere (utils/liveGames placeGameRelation). Without this our own move's
 * remote echo dropped out of the pending list into no timeline at all.
 * Patched on the Room prototype, once, since rooms are created by the SDK.
 */
function keepGameMovesInRoom(): void {
    if (gameMovesPatched) return;
    gameMovesPatched = true;
    const proto = RoomClass.prototype as unknown as {
        eventShouldLiveIn: (
            this: Room,
            event: MatrixEvent,
            ...rest: unknown[]
        ) => EventPlacement;
    };
    const original = proto.eventShouldLiveIn;
    proto.eventShouldLiveIn = function (
        this: Room,
        event: MatrixEvent,
        ...rest: unknown[]
    ): EventPlacement {
        return placeGameRelation(
            original.call(this, event, ...rest),
            event.getRelation()?.rel_type,
        );
    };
}

let jumpViewEditsPatched = false;

/**
 * Edits (and other relations) of a message open only in a jump view (a search
 * hit, a reply or link far back) find their target there. The jump view has
 * its own timeline set (contextTimelineSets) that the SDK does not know, so
 * the SDK looked for the edit's target in the room's timelines, found none,
 * and never applied the edit: the message kept its old text, ours and other
 * people's alike. The room's own timelines and the SDK's other lookups are
 * untouched; only a target found nowhere else is taken from the jump view.
 */
function applyEditsInJumpViews(): void {
    if (jumpViewEditsPatched) return;
    jumpViewEditsPatched = true;
    const proto = RelationsContainer.prototype as unknown as {
        aggregateChildEvent: (
            this: { room?: Room },
            event: MatrixEvent,
            timelineSet?: EventTimelineSet,
            targetEvent?: MatrixEvent,
        ) => Promise<void> | void;
    };
    const original = proto.aggregateChildEvent;
    proto.aggregateChildEvent = function (
        this: { room?: Room },
        event: MatrixEvent,
        timelineSet?: EventTimelineSet,
        targetEvent?: MatrixEvent,
    ): Promise<void> | void {
        // Here and not on RoomEvent.Timeline: an edit whose message is not
        // loaded is put in no timeline.
        void editFetchedCopy(event);
        // Nor is anything else sure to decrypt it then (or in a thread), and
        // the SDK holds an edit back until it is decrypted.
        if (
            event.getRelation()?.rel_type === "m.replace" &&
            event.shouldAttemptDecryption()
        )
            void matrixClient?.decryptEventIfNeeded(event).catch(() => {});
        if (!targetEvent) {
            const target = jumpViewOnlyTarget(
                this.room ?? timelineSet?.room,
                event,
                timelineSet,
            );
            if (target) {
                // With a target the SDK hands back the promise instead of
                // catching it itself.
                void Promise.resolve(
                    original.call(this, event, timelineSet, target),
                ).catch((err) =>
                    console.warn("Could not apply a jump-view edit:", err),
                );
                return;
            }
        }
        return original.call(this, event, timelineSet, targetEvent);
    };
}

/** The relation's target when only the room's jump view holds it. */
function jumpViewOnlyTarget(
    room: Room | undefined,
    event: MatrixEvent,
    timelineSet: EventTimelineSet | undefined,
): MatrixEvent | undefined {
    const targetId = event.getRelation()?.event_id;
    if (!room || !targetId) return undefined;
    const jumpSet = contextTimelineSets.get(room.roomId);
    if (!jumpSet || jumpSet === timelineSet) return undefined;
    if (
        timelineSet?.findEventById(targetId) ||
        room.findEventById(targetId) ||
        room.getPendingEvent(targetId)
    )
        return undefined;
    return jumpSet.findEventById(targetId);
}

/** Retry a failed (NOT_SENT) local echo. */
let sendGatePatched = false;

/**
 * Stop a policy-refused echo from blocking the room (utils/pendingSendGate):
 * the SDK marks every new send NOT_SENT while any echo in the room is, and a
 * refused event never goes through on retry. Patched on the Room prototype,
 * once, since rooms are created by the SDK.
 */
function letPolicyRefusalsPassSendGate(): void {
    if (sendGatePatched) return;
    sendGatePatched = true;
    const proto = RoomClass.prototype as unknown as {
        addPendingEvent: (event: MatrixEvent, txnId: string) => void;
    };
    const gated = gateLetting(
        proto.addPendingEvent as (
            this: { getPendingEvents(): MatrixEvent[] },
            event: MatrixEvent,
            txnId: string,
        ) => void,
        (e) => isPolicyServerRejection(e.error),
        EventStatus.NOT_SENT,
        EventStatus.CANCELLED,
    );
    proto.addPendingEvent = function (
        this: Room,
        event: MatrixEvent,
        txnId: string,
    ): void {
        const wasSending = event.status === EventStatus.SENDING;
        discardRowlessFailedEchoes(this);
        gated.call(this, event, txnId);
        // A new echo only turns NOT_SENT here when the gate held it back
        // behind an earlier failure: say so, with a way out.
        if (!wasSending || event.status !== EventStatus.NOT_SENT) return;
        // The SDK types this as MatrixError; it only ever reads it back as unknown.
        event.error = new SendBlockedError(
            t("sendError.blockedByEarlier"),
        ) as unknown as typeof event.error;
        const roomId = this.roomId;
        showSendBlockedToast(roomId, t("sendError.blockedByEarlier"), {
            label: t("sendError.retryAll"),
            run: () => void retryFailedSends(roomId),
        });
    } as typeof proto.addPendingEvent;
}

/**
 * Cancel failed echoes the UI draws no row for (a reaction, an edit, a
 * deletion, a plugin event): the user has no Retry or Delete to press, yet
 * each one holds the room's send gate, including ones restored as NOT_SENT
 * after a reload. Their failure was reported when it happened. Thread replies
 * are kept: the thread panel draws their failed row.
 */
function discardRowlessFailedEchoes(room: Room): void {
    const client = matrixClient;
    if (!client) return;
    let pending: MatrixEvent[];
    try {
        pending = room.getPendingEvents();
    } catch {
        return; // Not detached: no gate.
    }
    for (const ev of pending) {
        if (
            ev.status !== EventStatus.NOT_SENT ||
            isRenderableTimelineEvent(ev) ||
            !belongsToMainTimeline({
                relatesTo: originalRelation(ev),
                eventId: ev.getId() ?? "",
            })
        )
            continue;
        forgetHiddenSend(ev);
        try {
            client.cancelPendingEvent(ev);
        } catch (err) {
            console.warn("Could not discard a failed echo:", err);
        }
    }
}

/**
 * Resend every failed echo in the room, oldest first, so a room held by the
 * send gate drains in order. Stops at the first one that fails again (it
 * becomes the blocker, and its row and the toast say so).
 */
export async function retryFailedSends(roomId: string): Promise<void> {
    const client = matrixClient;
    const room = client?.getRoom(roomId);
    if (!client || !room) return;
    let pending: MatrixEvent[];
    try {
        discardRowlessFailedEchoes(room);
        pending = room.getPendingEvents();
    } catch {
        return;
    }
    const queue = echoesToRetry(pending, EventStatus.NOT_SENT, (e) =>
        isPolicyServerRejection(e.error),
    );
    for (const ev of queue) {
        if (matrixClient !== client) return;
        if (ev.status !== EventStatus.NOT_SENT) continue;
        try {
            await resendMessage(ev);
        } catch (err) {
            console.error("Retry of a failed send failed:", err);
            showErrorToast(
                policyErrorText(err) ?? t("sendError.retryAllFailed"),
            );
            return;
        }
    }
}

export async function resendMessage(event: MatrixEvent): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const room = matrixClient.getRoom(event.getRoomId() ?? "");
    if (!room) return;
    const client = matrixClient;
    const res = await client.resendEvent(event, room);
    // A failed placeholder (hide edit history) still owes its real edit.
    const txnId = event.getTxnId();
    if (txnId)
        finishPlaceholderSend(
            client,
            txnId,
            res.event_id,
            () => matrixClient === client,
        );
}

/** Discard a failed (NOT_SENT) local echo, removing it from the queue. */
export function deleteFailedMessage(event: MatrixEvent): void {
    if (!matrixClient) return;
    forgetHiddenSend(event);
    matrixClient.cancelPendingEvent(event);
}

export interface FavouriteGif {
    url: string;
    previewUrl: string;
    /** Small mp4 tile for the picker grid (KLIPY favourites). Untrusted on
     *  read (account data), same as previewUrl. */
    previewVideoUrl?: string;
    addedAt: number;
    /** Set for a GIF that was encrypted when starred: `url` is then only a
     *  key (see favouriteFile.ts) and the GIF is read from this message.
     *  Untrusted on read; validate with parseEventFavouriteSource. */
    source?: { roomId: string; eventId: string };
    /** The media's mxc, set for an encrypted GIF when starred, so a message
     *  that reuses that media matches this favourite. Untrusted on read:
     *  compared as a string only. */
    mxc?: string;
    /** The original file name, saved when starred from an unencrypted message
     *  so a GIF sent from the picker keeps it. Untrusted on read (account
     *  data): favouriteFile.ts cleans it before use. */
    name?: string;
    /** For a GIF imported from Discord that had been uploaded to Discord: the
     *  canonical attachment link (no query), so an import on another device
     *  re-uses this copy instead of uploading again. Untrusted on read:
     *  compared as a string only. */
    discordUrl?: string;
    tags?: string[];
    /** Set for a starred video: the picker plays it as a muted looping tile
     *  and it is sent back as m.video. `previewUrl` is then its poster's
     *  download URL, or empty when it has none. Untrusted on read: only ever
     *  tested for truthiness. */
    video?: boolean;
    /** Set for a starred GIF video (m.video with fi.mau.* flags): resent
     *  with GIF playback flags enabled by default. */
    gif?: boolean;
    /** Natural size of the GIF, when known at the time it was starred. Lets
     *  the picker reserve the tile before the preview loads. Untrusted on
     *  read (account data): only ever used through safeAspectRatio. */
    width?: number;
    height?: number;
}

/**
 * Manual plugin-sync payload (moe.crafty.matrix.plugins). Structurally matches
 * plugins/pluginSync.ts::PluginSyncPayload; kept a local type so client.ts
 * imports nothing from plugins/ (the boundary runs plugins -> client, never
 * the reverse). The plugin boot glue validates the wire shape via parseSyncPayload.
 */
export interface PluginSyncAccountData {
    version: number;
    repos: string[];
    plugins: Record<string, unknown>;
    autoUpdate: boolean;
}

/**
 * Raw account data at `type` as the local sync copy holds it: the content, or
 * null when there is no such event. Untrusted: callers validate it. Used for
 * the encrypted private account data types (privateAccountData.svelte.ts) and their
 * legacy plaintext predecessors.
 */
export function loadPrivateAccountData(type: string): unknown | null {
    if (!matrixClient) return null;
    const event = matrixClient.getAccountData(type as never);
    return event ? event.getContent() : null;
}

/**
 * The same account data as the homeserver has it right now, fetched over the
 * wire: the content, or null when the event was never set (404). Throws when
 * the request fails, so callers can tell "none" from "we couldn't ask".
 *
 * Deliberately NOT client.getAccountDataFromServer(): that short-circuits to the
 * local sync store once the initial sync has completed, which is the stale data
 * a read-modify-write must look past.
 */
export async function fetchPrivateAccountDataFromServer(
    type: string,
): Promise<unknown | null> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const userId = matrixClient.getUserId();
    if (!userId) throw new Error(t("client.notLoggedIn"));
    const path = `/user/${encodeURIComponent(userId)}/account_data/${encodeURIComponent(type)}`;
    try {
        return await matrixClient.http.authedRequest<unknown>(Method.Get, path);
    } catch (err) {
        if ((err as MatrixError)?.errcode === "M_NOT_FOUND") return null;
        throw err;
    }
}

/** Write account data at `type`. Callers pass an already-encrypted payload. */
export async function persistPrivateAccountData(
    type: string,
    content: object,
): Promise<void> {
    if (!matrixClient) return;
    await matrixClient.setAccountData(type as never, content as never);
}

// Namespaced under the app's own reverse-DNS id (the Android applicationId /
// Electron appId) so it cannot collide with another client's account data —
// same convention as the private account data types (privateAccountData.svelte.ts).
const CUSTOMIZATION_KEY = "moe.crafty.matrix.customization";

// Fires once a live (non-cached) sync response has been processed in this sync
// run, and again on each later run. The customization transport waits on this,
// not on PREPARED, which can come straight from the IndexedDB cache.
export { onLiveSyncDelivered } from "./roomHealing";

/** Customization account data, sanitized, or null when absent / not logged in. */
export function loadCustomization(): ClientCustomization | null {
    const raw = loadCustomizationRaw();
    return raw ? sanitizeCustomization(raw) : null;
}

/** Customization account data exactly as the server holds it, unsanitized, so
 *  the write path can keep keys this build does not know. Null when absent. */
export function loadCustomizationRaw(): Record<string, unknown> | null {
    if (!matrixClient) return null;
    const event = matrixClient.getAccountData(CUSTOMIZATION_KEY);
    if (!event) return null;
    const content = event.getContent();
    if (!content || typeof content !== "object" || Array.isArray(content))
        return null;
    return { ...(content as Record<string, unknown>) };
}

/** Write the customization event. `content` is the complete event body. */
export async function persistCustomization(
    content: Record<string, unknown>,
): Promise<void> {
    if (!matrixClient) return;
    await matrixClient.setAccountData(CUSTOMIZATION_KEY, content as never);
}

// Recently used emoji (utils/recentEmoji.ts). Raw on read: the store validates
// it, since account data is untrusted.
export const RECENT_EMOJI_TYPE = "m.recent_emoji";
/** Zam's own list from before the spec had one; emptied once moved over. */
export const LEGACY_RECENT_EMOJI_TYPE = "moe.crafty.matrix.recent_emoji";

/** Recent emoji account data as sync last delivered it. */
export function loadRecentEmoji(type: string): unknown {
    return matrixClient?.getAccountData(type as never)?.getContent() ?? null;
}

// The raw request, as setAccountData waits without a timeout for the write to
// come back over sync, and the store writes one after another.
export async function persistRecentEmoji(
    content: RecentEmojiContent,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    await matrixClient.setAccountDataRaw(RECENT_EMOJI_TYPE, content);
}

export async function clearLegacyRecentEmoji(): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    await matrixClient.setAccountDataRaw(LEGACY_RECENT_EMOJI_TYPE, {
        items: [],
    });
}

export function onAccountData(callback: (type: string) => void): () => void {
    if (!matrixClient) return () => {};
    const handler = (event: MatrixEvent) => callback(event.getType());
    matrixClient.on(ClientEvent.AccountData, handler as never);
    return () => matrixClient?.off(ClientEvent.AccountData, handler as never);
}

// ── Media preview configuration (MSC4278, m.media_preview_config) ─────────

/** The global `m.media_preview_config` content, or null when absent. */
export function getGlobalMediaPreviewConfig(): unknown {
    if (!matrixClient) return null;
    return (
        matrixClient.getAccountData(MEDIA_PREVIEW_CONFIG_TYPE)?.getContent() ??
        null
    );
}

/** The room's `m.media_preview_config` content, or null when absent. Invites
 *  have none; callers fall back to the global value for them. */
export function getRoomMediaPreviewConfig(roomId: string): unknown {
    const room = matrixClient?.getRoom(roomId);
    if (!room) return null;
    return room.getAccountData(MEDIA_PREVIEW_CONFIG_TYPE)?.getContent() ?? null;
}

/** The room's `m.room.join_rules` value, or null when the room or the state
 *  event is missing. Unlike getJoinRule this does not default to "invite", so
 *  the caller can treat a missing rule as public. */
export function getRoomJoinRuleForMediaPreview(roomId: string): string | null {
    const room = matrixClient?.getRoom(roomId);
    if (!room) return null;
    const rule = room
        .getLiveTimeline()
        .getState(EventTimeline.FORWARDS)
        ?.getStateEvents(JOIN_RULES_TYPE, "")
        ?.getContent()?.join_rule;
    return typeof rule === "string" ? rule : null;
}

/** Whether our membership in the room is an invite. */
export function isInvitedRoom(roomId: string): boolean {
    return matrixClient?.getRoom(roomId)?.getMyMembership() === "invite";
}

export async function setGlobalMediaPreviewConfig(
    content: MediaPreviewConfigContent,
): Promise<void> {
    if (!matrixClient) return;
    await matrixClient.setAccountData(MEDIA_PREVIEW_CONFIG_TYPE, content);
}

export async function setRoomMediaPreviewConfig(
    roomId: string,
    content: MediaPreviewConfigContent,
): Promise<void> {
    if (!matrixClient) return;
    await matrixClient.setRoomAccountData(
        roomId,
        MEDIA_PREVIEW_CONFIG_TYPE,
        content,
    );
}

/** Calls back when the media preview config changes (global or any room) or
 *  when a room's join rules change, since "private" depends on them. */
export function onMediaPreviewConfigChange(cb: () => void): () => void {
    if (!matrixClient) return () => {};
    const onGlobal = (event: MatrixEvent) => {
        if (event.getType() === MEDIA_PREVIEW_CONFIG_TYPE) cb();
    };
    const onRoom = (event: MatrixEvent) => {
        if (event.getType() === MEDIA_PREVIEW_CONFIG_TYPE) cb();
    };
    const onState = (event: MatrixEvent) => {
        if (event.getType() === JOIN_RULES_TYPE) cb();
    };
    matrixClient.on(ClientEvent.AccountData, onGlobal as never);
    matrixClient.on(RoomEvent.AccountData as never, onRoom as never);
    matrixClient.on(RoomStateEvent.Events as never, onState as never);
    return () => {
        matrixClient?.off(ClientEvent.AccountData, onGlobal as never);
        matrixClient?.off(RoomEvent.AccountData as never, onRoom as never);
        matrixClient?.off(RoomStateEvent.Events as never, onState as never);
    };
}

/** The account's current active-session heartbeat, or null when absent or
 *  malformed. Reads the synced copy — never a /account_data GET, which the
 *  SDK caches poorly. */
export function getActiveSessionHeartbeat(): ActiveSessionHeartbeat | null {
    if (!matrixClient) return null;
    const event = matrixClient.getAccountData(ACTIVE_SESSION_KEY);
    if (!event) return null;
    return parseActiveSession(event.getContent());
}

/** Claim "this device is in active use" for the next `graceMs`. Also the
 *  transport for the setting itself: `graceMs` rides in the blob so the
 *  service worker and the Android service read threshold + heartbeat in one
 *  request.
 *
 *  Resolves `true` only when the account data was actually written. The two
 *  guards below are ordinary states (no client yet, no device id), not errors,
 *  so they cannot throw — and Settings must not report a save that never
 *  happened, least of all for "Off", which the service worker and the Android
 *  service can learn no other way. */
export async function publishActiveSession(graceMs: number): Promise<boolean> {
    if (!matrixClient) return false;
    const deviceId = matrixClient.getDeviceId();
    if (!deviceId) return false;
    await matrixClient.setAccountData(
        ACTIVE_SESSION_KEY,
        buildHeartbeat({ deviceId, now: Date.now(), graceMs }),
    );
    return true;
}

export function onSyncPrepared(callback: () => void): () => void {
    if (!matrixClient) return () => {};
    const handler = (state: string) => {
        if (state === "PREPARED") callback();
    };
    matrixClient.on(ClientEvent.Sync, handler as never);
    return () => matrixClient?.off(ClientEvent.Sync, handler as never);
}

/**
 * True once sync has delivered the room with its state, so a send into it goes
 * out with the right encryption and permissions. A room only in the saved room
 * list, or a bare stub awaiting its state, is not ready.
 */
export function isRoomReadyToSend(roomId: string): boolean {
    const room = matrixClient?.getRoom(roomId);
    return !!room && !roomLacksState(room);
}

/** Fires when a room may have become ready to send into: a room appearing, or
 *  any healthy sync response (which can complete a stub's state). Returns an
 *  unsubscribe. */
export function onRoomsMayBeReady(callback: () => void): () => void {
    if (!matrixClient) return () => {};
    const client = matrixClient;
    const onRoom = () => callback();
    const onSync = (state: string) => {
        if (state === "PREPARED" || state === "SYNCING") callback();
    };
    client.on(ClientEvent.Room, onRoom as never);
    client.on(ClientEvent.Sync, onSync as never);
    return () => {
        client.off(ClientEvent.Room, onRoom as never);
        client.off(ClientEvent.Sync, onSync as never);
    };
}

/** Fires when the sync loop recovers from an error/reconnecting state — i.e.
 *  we are talking to the homeserver again. Used to re-drive writes that failed
 *  while offline. Returns an unsubscribe. */
export function onSyncReconnected(callback: () => void): () => void {
    if (!matrixClient) return () => {};
    const handler = (state: string, prevState: string | null) => {
        if (isSyncRecovery(state, prevState)) callback();
    };
    matrixClient.on(ClientEvent.Sync, handler as never);
    return () => matrixClient?.off(ClientEvent.Sync, handler as never);
}

export async function logout(): Promise<void> {
    forgetSignInPassword();
    runSessionTeardown();
    usageLimitOwner = null;
    resetUsageLimits();
    const client = matrixClient;
    const owner = client ? captureOwnership(client, clientGeneration) : null;
    // Only release the module slot if we still own it — a successor account's
    // client may have been created (via reconnect) while the awaits were in
    // flight. Bumping the generation on release invalidates every ownership
    // token this client handed out (LIFE-02). Kept as a closure because the
    // logout sequence releases on `onLocalWipeSettled`, BEFORE the invalidation
    // is awaited: a hung POST /logout must not leave the slot pointing at a
    // stopped client (CRYPTO-04).
    const releaseSlot = () => {
        if (owner && ownsRuntime(owner, matrixClient, clientGeneration)) {
            releaseClient();
            // Memoized space-child ids belong to the account being released;
            // the next account must not read them back (R3 clears this on the
            // other two teardown paths for the same reason).
            spaceChildCache.clear();
        }
    };
    if (client) {
        const userId = client.getUserId();
        const deviceId = client.getDeviceId();
        // The private account data key and its decrypted cache stay on this
        // device only while the account is signed in here.
        if (userId) {
            clearPrivateAccountDataLocal(userId);
            clearThemeCacheLocal(userId);
            void clearInvitePreviews(userId);
        }
        // Remember the wipe BEFORE attempting it. `clearStores()` hangs forever
        // when another tab holds the crypto IndexedDB open (its `onblocked`
        // handler only logs), and AppShell's 4s window then reloads the page
        // with the key material still on disk — writing the marker afterwards
        // would never run in exactly the case it exists for.
        // The cached room list is account data too: wipe it with the rest.
        // Learned sizes are flushed first and the record wiped only after that
        // save has settled, so the wipe cannot be overtaken by a late write.
        const mediaSizesFlushed = unbindLearnedMediaSizes();
        if (userId && deviceId) {
            void deleteSnapshot(snapshotKey(userId, deviceId));
            void deleteHierarchies(snapshotKey(userId, deviceId));
            void mediaSizesFlushed.then(() =>
                deleteMediaSizes(snapshotKey(userId, deviceId)),
            );
            // Decrypted message text: must not outlive the session.
            void deleteEventIndex(userId, deviceId);
            void deletePackSheets(userId);
            // Other people's profile fields are account-scoped too.
            void deleteProfileCache(userId);
            void deleteFavouriteStillCache(userId);
        }
        resetRoomListCache();
        resetHierarchyCache();
        if (userId && deviceId) {
            forgetOwnDeviceKey(userId, deviceId);
            rememberPendingWipe({
                userId,
                deviceId,
                cryptoDbPrefix: getCryptoDbName(userId, deviceId),
            });
        }
        // Wipe the persisted sync store AND the per-account rust-crypto store
        // so the next user on this device can't recover the previous account's
        // cached rooms/messages or its key material from IndexedDB. The crypto
        // store is keyed by cryptoDatabasePrefix (see initCrypto); pass the
        // same prefix so clearStores() finds and deletes it.
        //
        // The wipe is NOT sequenced behind `logout(true)`: AppShell reloads
        // after 4s, and a hung POST /logout used to eat the whole window and
        // leave the crypto store on disk. `logout(true)` stops the client and
        // aborts in-flight requests synchronously, so dispatching it first
        // (without awaiting) is enough to make clearStores() legal.
        //
        // But we do still await that dispatched request after the wipe, so the
        // rest of AppShell's 4s window (`Promise.race([logout(), 4000ms])` —
        // the bound on this whole function) goes on invalidating the token
        // server-side instead of being cut short by the reload. Resolving as
        // soon as the wipe finished would leave a live access token behind.
        const outcome = await runLogoutSequence({
            invalidateSession: () => client.logout(true),
            // Without both ids there is no per-account prefix to pass, and
            // clearStores() falls back to the SDK's own default prefix — so the
            // sync store still goes, but the per-account crypto store is only
            // wiped when we know both ids (always true for a logged-in client).
            wipeLocalStores: async () => {
                // Drop the crypto vault mirror first, so the deliberate wipe
                // cannot be restored from it on a later boot.
                if (userId && deviceId) {
                    await dropMirror(
                        cryptoDbNames(getCryptoDbName(userId, deviceId)),
                    );
                    // clearStores() below only knows the store in use. The
                    // other one is left from before sliding sync was switched.
                    void deleteSyncDb(
                        getSyncDbName(
                            userId,
                            deviceId,
                            !isSlidingSyncEnabled(userId),
                        ),
                    );
                }
                return client.clearStores(
                    userId && deviceId
                        ? {
                              cryptoDatabasePrefix: getCryptoDbName(
                                  userId,
                                  deviceId,
                              ),
                          }
                        : undefined,
                );
            },
            // Runs before the invalidation is awaited, so a hung POST /logout
            // can't leave the module slot pointing at a stopped client.
            onLocalWipeSettled: releaseSlot,
        });
        // Only a wipe that actually completed retires the marker; a failed or
        // blocked one must stay for the next boot to finish.
        if (outcome.localWipeOk && userId && deviceId) {
            forgetPendingWipe({ userId, deviceId });
        }
        // The sequence reports what actually happened to the two things that
        // matter about signing out; discarding it would make a failed wipe or a
        // still-live token indistinguishable from a clean logout. Console only —
        // AppShell reloads the page right after this, so there is no surface
        // left to render on, and the log survives the reload.
        if (!outcome.localWipeOk) {
            console.warn(
                "[matrix] logout: clearing local stores failed - this account's cached sync store and its rust-crypto store (message keys) may still be on this device",
            );
        }
        if (outcome.invalidationStarted && !outcome.invalidationOk) {
            console.warn(
                "[matrix] logout: the server did not confirm the sign-out - this session's access token may still be live; it can be revoked from Settings on another session",
            );
        }
    } else {
        releaseSlot();
    }
}

export function stopClient(): void {
    ownServerProfile = null;
    matrixClient?.stopClient();
    runSessionTeardown();
    // Write pending crypto changes to the vault before the account changes.
    void flushMirror();
    // Releasing the slot invalidates every outstanding ownership token: a
    // stopped client's late callback must not run root teardown against its
    // successor (LIFE-02).
    releaseClient()
        ?.destroy()
        .catch(() => {});
    // Room ids are globally unique so a surviving entry could not be *wrong*,
    // but it must not outlive the session it was built for.
    spaceChildCache.clear();
    void unbindLearnedMediaSizes();
    resetRoomListCache();
    resetHierarchyCache();
    slidingPresenceFetchedAt.clear();
    // Read marks and local unread overrides belong to the session that set them.
    localReadMarks.clear();
    locallyClearedUnread.clear();
    bootUnread.releaseAll();
    receiptsLoaded.reset();
    receiptsLoadedClient = null;
}

const pendingLeaves = new Set<string>();

/**
 * Rooms we have asked the server to join but that `/sync` has not confirmed
 * yet. Consumed by `isRoomLandable` ONLY — deliberately NOT by `getRooms()` or
 * `getRoomsInSpace()`, which must keep answering with genuinely joined rooms or
 * the sidebar would list a room the SDK cannot render yet.
 */
const pendingJoins = new Set<string>();

/**
 * Drop `roomId` from `pending` once `isSynced` holds for it locally, with a
 * backstop so a change the server never streams back can't wedge the id in the
 * set forever. Re-checked on the SDK's own room and membership events (both
 * sync paths re-emit MyMembership on the client) rather than polled.
 */
function clearPendingWhenSynced(
    pending: Set<string>,
    roomId: string,
    isSynced: (room: Room | null) => boolean,
): void {
    const client = matrixClient;
    if (!client) {
        setTimeout(() => pending.delete(roomId), 30000);
        return;
    }
    const check = () => {
        if (isSynced(client.getRoom(roomId))) finish();
    };
    const onRoom = (room: Room) => {
        if (room.roomId === roomId) check();
    };
    const onDeleteRoom = (id: string) => {
        if (id === roomId) check();
    };
    const backstop = setTimeout(() => finish(), 30000);
    function finish() {
        clearTimeout(backstop);
        client!.off(ClientEvent.Room, onRoom);
        client!.off(RoomEvent.MyMembership, onRoom);
        client!.off(ClientEvent.DeleteRoom, onDeleteRoom);
        pending.delete(roomId);
    }
    client.on(ClientEvent.Room, onRoom);
    client.on(RoomEvent.MyMembership, onRoom);
    client.on(ClientEvent.DeleteRoom, onDeleteRoom);
    check();
}

function clearPendingJoinWhenSynced(roomId: string): void {
    clearPendingWhenSynced(
        pendingJoins,
        roomId,
        (room) => room?.getMyMembership() === "join",
    );
}

/**
 * Claim a room as landable until `/sync` catches up.
 *
 * Every way of *arriving* in a room has the same window: `createRoom`,
 * `createSpace`, `createDirectMessage` and `joinRoomByAlias` all resolve before
 * the room is in the client store, and each ends in `setActiveRoom(newId)`. So
 * `setActiveRoom` — the single funnel every deliberate navigation goes through
 * — calls this, and no future wrapper has to remember to. Deliberately NOT
 * called from the fallback chain's own `landOnRoom`: that lands on a room the
 * chain already judged landable, so marking it would be circular and would
 * blunt the stale-id fall-through this whole feature exists for.
 *
 * Over-marking is bounded: a room the user genuinely cannot be in clears itself
 * within 30 s and merely delays the chain's correction that long.
 */
export function markRoomPendingArrival(roomId: string): void {
    pendingJoins.add(roomId);
    clearPendingJoinWhenSynced(roomId);
}

export function getRooms(): Room[] {
    return listRooms().filter(
        (r) => r.getMyMembership() === "join" && !pendingLeaves.has(r.roomId),
    );
}

/**
 * A room by id, falling back to the cached room list while sync catches up.
 * Display and lookup only — anything that must act on a live room (open its
 * timeline, send) uses `getLiveRoom`.
 */
export function getRoom(roomId: string): Room | null {
    return lookupRoom(roomId);
}

/** The SDK's own room, never a cached stand-in. */
export function getLiveRoom(roomId: string): Room | null {
    return matrixClient?.getRoom(roomId) ?? null;
}

// ── Cached room list (see roomListCache.ts) ────────────────────────────────
//
// On boot the last saved room list is materialised into detached Room objects
// and consulted as a fallback by the room-list helpers below, so the sidebar
// renders at once instead of waiting for sync. Live rooms always win. Once the
// real list is complete (classic: first PREPARED; sliding: every list window
// covers its room count) the cache is dropped, which also prunes rooms left
// while we were away, and a fresh snapshot is saved.

let roomListCache: MaterializedCache | null = null;
let roomListComplete = false;
// Each room's unread verdict from the last run, held until sync delivers that
// room (see bootUnread.ts), so the sidebar does not flash everything unread.
const bootUnread = new BootUnread();

/**
 * A notification for this room opened the app, so it is unread whatever the
 * saved state says. Only meaningful while the room list is still loading; after
 * that the room's own state is already the truth.
 */
export function markRoomLaunchedUnread(roomId: string): void {
    if (!matrixClient || roomListComplete) return;
    bootUnread.markLaunched(roomId);
    for (const cb of roomUpdateSubscribers) cb();
}

// Rooms whose read receipts are in memory (see receiptsLoaded.ts), for the
// client they were counted for.
const receiptsLoaded = new ReceiptsLoaded();
let receiptsLoadedClient: MatrixClient | null = null;
const receiptsLoadedSubscribers = new Set<(roomIds: string[]) => void>();

function markReceiptsApplied(client: MatrixClient, roomIds: string[]): void {
    if (matrixClient !== client) return;
    const added = receiptsLoaded.applied(roomIds);
    if (added.length === 0) return;
    let clearedUnread = false;
    for (const roomId of added) {
        const room = client.getRoom(roomId);
        if (room && clearStaleEncryptedUnread(room)) clearedUnread = true;
    }
    for (const cb of receiptsLoadedSubscribers) cb(added);
    for (const cb of roomUpdateSubscribers) cb();
    notifyLocalUnreadChange(added[0]);
    if (clearedUnread && added.length > 1) {
        for (const roomId of added.slice(1)) notifyLocalUnreadChange(roomId);
    }
}

/** Whether `roomId`'s read receipts have arrived in memory yet. */
export function isRoomReceiptsLoaded(roomId: string): boolean {
    return receiptsLoaded.isLoaded(roomId);
}

/** Fires with newly-loaded room ids once their read receipts have arrived. */
export function onAnyReceiptsLoaded(
    callback: (roomIds: string[]) => void,
): () => void {
    receiptsLoadedSubscribers.add(callback);
    return () => receiptsLoadedSubscribers.delete(callback);
}

/** Fires once this room's read receipts have arrived (see receiptsLoaded.ts). */
export function onReceiptsLoaded(
    roomId: string,
    callback: () => void,
): () => void {
    const cb = (roomIds: string[]) => {
        if (roomIds.includes(roomId)) callback();
    };
    receiptsLoadedSubscribers.add(cb);
    return () => receiptsLoadedSubscribers.delete(cb);
}

/** Sync delivered these rooms: stop holding over their saved unread state. */
function releaseBootUnread(roomIds: Iterable<string>): void {
    if (bootUnread.release(roomIds))
        for (const cb of roomUpdateSubscribers) cb();
}
let lastSnapshotSaveAt = 0;
const SNAPSHOT_SAVE_INTERVAL_MS = 2 * 60_000;
// A cached event with its key present decrypts from the local store in a few
// milliseconds. With a key missing the SDK may consult key backup, which can
// hit the network, so the boot paint waits at most this long for the landing
// room and then lets the rest fill in behind the neutral "decrypting" row.
const PREFERRED_DECRYPT_WAIT_MS = 500;

// What each room was last saved as (restored at boot, updated on every save).
const savedUnreadVerdicts = new Map<string, UnreadVerdict>();

/**
 * The unread verdict to SAVE for a room. The room list completes before every
 * read receipt has arrived, and with no receipt the unread check calls any room
 * whose last message is someone else's unread. Saving that would make a read
 * room start the next run unread, so a verdict resting only on a missing
 * receipt keeps what was saved before. The server's counts and "marked unread"
 * are always trusted, and so is the check once we know where we have read to.
 */
function snapshotUnreadVerdict(room: Room): UnreadVerdict {
    const info = getRoomUnreadInfo(room);
    let unread = info.unread;
    let highlight = unread ? info.highlight : 0;
    if (unread && getUnreadCount(room) < 1 && !getMarkedUnread(room)) {
        const userId = matrixClient?.getUserId();
        const knowsReceipt =
            !!userId &&
            (room.getEventReadUpTo(userId) !== null ||
                ownReceiptTs(room, userId) !== null);
        if (!knowsReceipt) {
            const prev = savedUnreadVerdicts.get(room.roomId);
            unread = prev?.unread ?? false;
            highlight = unread ? (prev?.highlight ?? 0) : 0;
        }
    }
    const verdict: UnreadVerdict = { unread, highlight };
    savedUnreadVerdicts.set(room.roomId, verdict);
    return verdict;
}

function resetRoomListCache(): void {
    savedUnreadVerdicts.clear();
    bootUnread.clearSaved();
    roomListCache = null;
    roomListComplete = false;
    lastSnapshotSaveAt = 0;
}

function lookupRoom(roomId: string): Room | null {
    return (
        matrixClient?.getRoom(roomId) ??
        roomListCache?.rooms.get(roomId) ??
        null
    );
}

function lookupAccountData(type: string): MatrixEvent | undefined {
    return (
        matrixClient?.getAccountData(type as never) ??
        roomListCache?.accountData.get(type)
    );
}

/** Every SDK room plus cached rooms the SDK doesn't have yet. */
function listRooms(): Room[] {
    const live = matrixClient?.getRooms() ?? [];
    if (!roomListCache || !matrixClient) return live;
    // The saved order holds while sync fills in: a room keeps its slot when its
    // live object replaces the cached one, instead of every arrival moving to
    // the front. Rooms the cache never had (new, invites) follow.
    const liveById = new Map(live.map((r) => [r.roomId, r]));
    const ordered: Room[] = [];
    for (const [id, cached] of roomListCache.rooms) {
        ordered.push(liveById.get(id) ?? cached);
        liveById.delete(id);
    }
    for (const r of liveById.values()) ordered.push(r);
    return ordered;
}

/** The saved copy of a room while the room list is still loading, or null. */
export function getCachedRoom(roomId: string): Room | null {
    return roomListCache?.rooms.get(roomId) ?? null;
}

/**
 * True from sign-in until sync has delivered the whole room list: an empty
 * list in that window is still loading, not empty. Re-read on roomsTick.
 */
export function isRoomListLoading(): boolean {
    return !!matrixClient && !roomListComplete;
}

/** True while the sidebar may be showing cached rooms. */
export function isRoomListFromCache(): boolean {
    return roomListCache !== null;
}

/**
 * True for a room that exists only in the saved room list, not in the SDK:
 * sync has not delivered it yet, either because the app booted offline or
 * briefly at the start of any boot. Its timeline is the cached tail, and
 * nothing can be sent from it.
 */
export function isRoomCachedOnly(roomId: string): boolean {
    return !!roomListCache?.rooms.get(roomId) && !matrixClient?.getRoom(roomId);
}

async function hydrateRoomListCache(
    client: MatrixClient,
    preferredRoomId?: string | null,
): Promise<void> {
    resetRoomListCache();
    const userId = client.getUserId();
    const deviceId = client.getDeviceId();
    if (!userId || !deviceId) return;
    const accountKey = snapshotKey(userId, deviceId);
    // Learned media sizes are bound before anything else, so sizes learned
    // while this loads are kept and then persisted once the record is merged.
    bindLearnedMediaSizes({
        id: accountKey,
        save: (entries) => saveMediaSizes(accountKey, entries),
    });
    // Independent of the snapshot and of the room list completing: sync
    // finishing first must not leave a big space to be walked from scratch.
    resetHierarchyCache();
    hierarchyPersistKey = accountKey;
    // Sizes and the snapshot load together, and the sizes are merged before
    // anything below can publish the cached list: the cached timeline's first
    // paint must already reserve the learned boxes instead of falling back to
    // 16/9 and then shifting.
    const [savedHierarchies, savedSizes, snapshot] = await Promise.all([
        loadHierarchies(hierarchyPersistKey),
        loadMediaSizes(accountKey),
        loadSnapshot(accountKey),
    ]);
    if (matrixClient === client) hydrateLearnedMediaSizes(savedSizes ?? []);
    if (matrixClient === client && savedHierarchies)
        for (const [spaceId, list] of Object.entries(savedHierarchies))
            if (!hierarchyCache.has(spaceId)) setHierarchyCache(spaceId, list);
    if (!snapshot || matrixClient !== client || roomListComplete) return;
    const cache = materializeSnapshot(client, snapshot);
    // The cached tail of an encrypted room is ciphertext. Decrypt the room the
    // user is about to open BEFORE publishing, so its first paint is normally
    // the real conversation instead of a placeholder. The wait is bounded: a
    // missing key can send the SDK to key backup (network), and boot must not
    // hang on that. Every other room, and anything this pass did not finish,
    // is decrypted in the background; while an event waits there, MessageItem
    // renders a neutral "decrypting" row rather than claiming its keys are
    // missing.
    if (preferredRoomId) {
        const preferred = cache.rooms.get(preferredRoomId);
        if (preferred)
            await Promise.race([
                decryptRoomEvents(client, preferred),
                new Promise<void>((resolve) =>
                    setTimeout(resolve, PREFERRED_DECRYPT_WAIT_MS),
                ),
            ]);
        // A logout/reconnect during that await must win over this snapshot.
        if (matrixClient !== client || roomListComplete) return;
    }
    for (const [spaceId, list] of Object.entries(snapshot.hierarchies ?? {}))
        if (!hierarchyCache.has(spaceId)) setHierarchyCache(spaceId, list);
    roomListCache = cache;
    for (const r of snapshot.rooms) {
        if (r.unread !== undefined) {
            savedUnreadVerdicts.set(r.roomId, {
                unread: !!r.unread,
                highlight: r.unread ? (r.highlight ?? 0) : 0,
            });
        }
    }
    bootUnread.restore(
        snapshot.rooms
            .filter((r) => r.unread !== undefined)
            .map((r) => [
                r.roomId,
                {
                    unread: !!r.unread,
                    highlight: r.unread ? (r.highlight ?? 0) : 0,
                },
            ]),
    );
    void decryptCachedEvents(client, cache, preferredRoomId);
}

async function decryptCachedEvents(
    client: MatrixClient,
    cache: MaterializedCache,
    skipRoomId?: string | null,
): Promise<void> {
    for (const [roomId, room] of cache.rooms) {
        if (roomId === skipRoomId) continue;
        await decryptRoomEvents(client, room);
    }
}

async function decryptRoomEvents(
    client: MatrixClient,
    room: Room,
): Promise<void> {
    for (const ev of room.getLiveTimeline().getEvents()) {
        if (!ev.isEncrypted()) continue;
        try {
            await client.decryptEventIfNeeded(ev);
        } catch {
            // Keys are gone or the event is for another session: leave it.
        }
    }
}

function markRoomListComplete(client: MatrixClient): void {
    if (matrixClient !== client || roomListComplete) return;
    roomListComplete = true;
    roomListCache = null;
    bootUnread.releaseAll();
    // Always: with no saved list the sidebar is showing skeletons (see
    // isRoomListLoading) and has to learn the list is whole.
    for (const cb of roomUpdateSubscribers) cb();
    void saveRoomListSnapshot(client, true);
}

async function saveRoomListSnapshot(
    client: MatrixClient,
    force = false,
): Promise<void> {
    if (matrixClient !== client || !roomListComplete) return;
    const now = Date.now();
    if (!force && now - lastSnapshotSaveAt < SNAPSHOT_SAVE_INTERVAL_MS) return;
    lastSnapshotSaveAt = now;
    const userId = client.getUserId();
    const deviceId = client.getDeviceId();
    if (!userId || !deviceId) return;
    // No empty-snapshot guard needed: this only runs once the room list is
    // complete, and the SDK awaits every room's data before sliding sync
    // reports Complete, so an empty list here means no joined rooms. Keeping
    // the old snapshot instead would bring left rooms back on the next
    // offline start.
    await saveSnapshot(snapshotKey(userId, deviceId), {
        ...buildSnapshot(client, undefined, snapshotUnreadVerdict),
        hierarchies: Object.fromEntries(hierarchyCache),
    });
}

/**
 * Whether a room is somewhere we may leave the user sitting — i.e. NOT provably
 * gone. This is how the landing-surface chain tells a stale remembered room id
 * from a live one, and it deliberately answers a weaker question than
 * "does membership read join".
 *
 * **A just-joined room is not gone.** `MatrixClient.joinRoom` resolves as soon
 * as `/join` returns: it ends in `syncApi.createRoom(roomId)` →
 * `_createAndReEmitRoom`, which only constructs a `Room` and NEVER calls
 * `client.store.storeRoom` (every `storeRoom` call site lives in sync
 * processing). Since `client.getRoom()` reads straight out of that store,
 * `getRoom()` still answers `null` until the `/sync` carrying the join lands —
 * so the "no Room object" test below would call a room the user just clicked
 * Join on gone, and the chain would move them off it and persist the
 * replacement. Accepting an invite and re-joining a left room have the same
 * window with a non-null Room whose membership still reads `"invite"` /
 * `"leave"`. `pendingJoins` covers all three.
 *
 * **Unknown membership is not gone either.** `Room.getMyMembership()` is
 * `selfMembership ?? "leave"`, and `selfMembership` is only ever written by the
 * sync loop. That hole applies to a federated room continuwuity omits from
 * /sync, until `seedRoomStateIfMissing` heals it. So a room with no
 * `m.room.member` event for us at all is treated as landable, while a room the
 * SDK has a real opinion about is held to `"join"`.
 */
export function isRoomLandable(roomId: string): boolean {
    // An optimistic leave must not land us straight back on the room. This
    // outranks pendingJoins: leaving a room we only just joined is still a
    // leave, and the leave is the newer intent.
    if (pendingLeaves.has(roomId)) return false;
    // An optimistic join is landable before /sync confirms it — see above; both
    // the `!room` test and the membership test would otherwise answer false.
    if (pendingJoins.has(roomId)) return true;
    const room = lookupRoom(roomId);
    // After the first sync the SDK knows every joined room, so no Room object
    // means left, forgotten, or never joined — the case that makes a stale
    // cached id fall through the chain. The saved room list counts as a Room
    // object here: offline, the cached copy is the only thing that can tell us
    // the room existed at all, and it is what the timeline renders from.
    if (!room) return false;
    // No `m.room.member` event for us at all: the SDK has formed no opinion
    // yet, which `getMyMembership()` would flatten to "leave". Unknown ≠ gone.
    const userId = matrixClient?.getUserId();
    if (userId && room.getMember(userId) === null) return true;
    return room.getMyMembership() === "join";
}

/**
 * Whether a room's purpose is a call rather than a timeline. Reads the immutable
 * `m.room.create` type through the SDK and delegates the string matching to the
 * pure util, which also accepts the types other clients write.
 */
export function isVideoRoom(room: Room): boolean {
    return isVideoRoomType(room.getType());
}

/**
 * Whether a room's `m.room.create` has actually arrived, so `getType()` can be
 * trusted. Federated rooms that continuwuity omits from /sync exist locally as
 * bare stubs whose type reads as `undefined` until `seedRoomStateIfMissing`
 * heals them — indistinguishable from a genuinely typeless ordinary room.
 * Callers that must not commit to a decision early check this first.
 */
export function roomTypeIsKnown(room: Room): boolean {
    return !!room
        .getLiveTimeline()
        .getState(EventTimeline.FORWARDS)
        ?.getStateEvents("m.room.create", "");
}

export function getSpaces(): Room[] {
    return getRooms().filter((r) => r.isSpaceRoom());
}

// `m.space.child` ordering is recomputed constantly — SpaceSidebar's unread
// badge walks every space (and every sub-space) on every unread tick, and each
// walk sorts the child list twice. A state event is replaced, never edited, so
// the list of current event ids is a complete signature: an added, removed,
// re-ordered or re-via'd child always arrives as a NEW event with a new id.
// The ONE in-place mutation the SDK performs is redaction, which keeps the id
// and empties the content — signatureOf() marks that case explicitly.
const spaceChildCache = new Map<string, { signature: string; ids: string[] }>();

function spaceChildEvents(spaceId: string) {
    const space = lookupRoom(spaceId);
    if (!space) return null;
    const events = space
        .getLiveTimeline()
        .getState(EventTimeline.FORWARDS)
        ?.getStateEvents("m.space.child");
    return Array.isArray(events) ? events : events ? [events] : [];
}

/**
 * Signature over the array the caller already holds — `getStateEvents(type)`
 * builds a fresh array on every call, so the id-by-id walk must not re-fetch it.
 */
function signatureOf(events: MatrixEvent[]): string {
    const parts: string[] = [];
    for (const e of events) {
        const id = e.getId();
        // An event with no id would make two different states share a
        // signature — refuse to sign rather than cache a wrong answer.
        if (!id) return "";
        // A redaction mutates the event IN PLACE and keeps its id (the SDK's
        // MSC4293 ban handler does exactly this to state events), so the id
        // alone would not move while `via` disappeared. isRedacted() is a
        // property read — no getContent() — so the signature stays cheap.
        parts.push(e.isRedacted() ? `${id}!` : id);
    }
    return parts.join("|");
}

/**
 * Cheap identity of a space's child state. Empty string means "no space" or
 * "not cacheable"; callers use it to decide whether derived data went stale.
 */
export function getSpaceChildSignature(spaceId: string): string {
    const arr = spaceChildEvents(spaceId);
    if (!arr) return "";
    return signatureOf(arr);
}

export function getSpaceChildIds(spaceId: string): string[] {
    const arr = spaceChildEvents(spaceId);
    if (!arr) return [];

    const signature = signatureOf(arr);
    if (signature) {
        const cached = spaceChildCache.get(spaceId);
        if (cached && cached.signature === signature) return cached.ids;
    }

    const descriptors: SpaceChildDescriptor[] = arr.map((e) => {
        const content = e.getContent();
        return {
            stateKey: e.getStateKey() ?? "",
            via: content?.via,
            order: content?.order,
            ts: e.getTs(),
        };
    });
    const ids = sortSpaceChildIds(descriptors);
    // Callers treat this as read-only (verified at every call site).
    if (signature) spaceChildCache.set(spaceId, { signature, ids });
    return ids;
}

function isJoinedSpace(roomId: string): boolean {
    const r = lookupRoom(roomId);
    return (
        !!r &&
        r.isSpaceRoom() &&
        r.getMyMembership() === "join" &&
        !pendingLeaves.has(roomId)
    );
}

/**
 * getSpaceChildIds plus the children of sub-spaces we have NOT joined, as far
 * as their /hierarchy listings have been read (see utils/spaceRooms). This is
 * what "in this space" means everywhere outside the space's own editing UI: a
 * room joined through such a sub-space belongs to the space, not to Home.
 */
export function getSpaceRoomIds(spaceId: string): string[] {
    return spaceRoomIds(spaceId, {
        isJoinedSpace,
        childIdsOf: getSpaceChildIds,
        listingOf: (id) => hierarchyCache.get(id),
    });
}

/** Joined sub-spaces a space lists directly. With getRoomsUnderSpace on each,
 *  a recursive walk covers every joined room below the space. */
export function getJoinedSubspaceIds(spaceId: string): string[] {
    return getSpaceChildIds(spaceId).filter(isJoinedSpace);
}

/**
 * Find a space (top-level, joined) that contains the given room as a child.
 * Returns null if the room isn't in any space (i.e. it's a home/DM/orphan room).
 * Used to select the right space when jumping to a room from elsewhere.
 */
export function findSpaceForRoom(roomId: string): string | null {
    // A room inside a sub-space opens under its top-level space, where the
    // sub-space renders as a category; the sub-space itself is not on the rail.
    let parents = getDirectParentSpaceIds(roomId);
    // Else through a sub-space we are not in, drawn as a category too.
    if (!parents.length)
        parents = getSpaces()
            .filter((s) => getSpaceRoomIds(s.roomId).includes(roomId))
            .map((s) => s.roomId);
    if (!parents.length) return null;
    const nested = getNestedSpaceIds();
    for (const p of parents) {
        const top = topLevelSpaceOf(p, getDirectParentSpaceIds, nested);
        if (top) return top;
    }
    return parents[0];
}

/** Joined spaces that live under another joined space (see utils/spaceTree). */
export function getNestedSpaceIds(): Set<string> {
    const joined = getSpaces()
        .filter((s) => s.getMyMembership() === "join")
        .map((s) => s.roomId);
    return nestedSpaceIds(joined, getSpaceChildIds);
}

/** Joined spaces whose m.space.child list includes this room (DIRECT parents only). */
export function getDirectParentSpaceIds(roomId: string): string[] {
    const result: string[] = [];
    for (const space of getSpaces()) {
        if (space.getMyMembership() !== "join") continue;
        if (getSpaceChildIds(space.roomId).includes(roomId)) {
            result.push(space.roomId);
        }
    }
    return result;
}

/** Joined rooms a space lists directly. */
export function getRoomsInSpace(spaceId: string): Room[] {
    return joinedRoomsOf(getSpaceChildIds(spaceId));
}

/** getRoomsInSpace plus joined rooms in sub-spaces we have not joined. */
export function getRoomsUnderSpace(spaceId: string): Room[] {
    return joinedRoomsOf(getSpaceRoomIds(spaceId));
}

function joinedRoomsOf(childIds: readonly string[]): Room[] {
    const hidden = getSoftIgnoredRoomIds();
    return childIds
        .map((id) => lookupRoom(id))
        .filter(
            (r): r is Room =>
                !!r &&
                !r.isSpaceRoom() &&
                r.getMyMembership() === "join" &&
                !pendingLeaves.has(r.roomId) &&
                !hidden.has(r.roomId),
        );
}

// ── Bridged Discord threads (ZDMB; rules in utils/bridgedThreads.ts) ─────

/**
 * Every thread room known locally: joined thread rooms by their own
 * `moe.crafty.zdmb.thread_parent` state, unjoined ones from the copy on their
 * m.space.child event in a joined space. Callers cache it (stores/
 * bridgedThreads.svelte.ts), since it walks every room and space.
 */
export function readBridgedThreadIndex(): BridgedThreadIndex {
    const sources: { threadRoomId: string; parent: BridgedThreadParent }[] = [];
    const fromSpaces: typeof sources = [];
    for (const room of getRooms()) {
        const state = room.getLiveTimeline().getState(EventTimeline.FORWARDS);
        if (room.isSpaceRoom()) {
            if (room.getMyMembership() !== "join") continue;
            for (const ev of spaceChildEvents(room.roomId) ?? []) {
                const childId = ev.getStateKey();
                const parent = parseSpaceChildThreadParent(ev.getContent());
                if (childId && parent)
                    fromSpaces.push({ threadRoomId: childId, parent });
            }
            continue;
        }
        const ev = state?.getStateEvents(THREAD_PARENT_TYPE, "");
        const parent = ev ? parseThreadParent(ev.getContent()) : null;
        if (parent) sources.push({ threadRoomId: room.roomId, parent });
    }
    return buildBridgedThreadIndex([...sources, ...fromSpaces]);
}

/**
 * The ZDMB channel tag of every room known locally: a joined room's own
 * `moe.crafty.zdmb.channel` state, else the copy on its m.space.child event in
 * a joined space (rooms we have not joined). Cached per roomsTick by
 * stores/bridgedChannels.svelte.ts.
 */
export function readBridgedChannelIndex(): Map<string, BridgedChannel> {
    const own = new Map<string, BridgedChannel>();
    const fromSpaces = new Map<string, BridgedChannel>();
    for (const room of getRooms()) {
        if (room.isSpaceRoom() && room.getMyMembership() === "join") {
            for (const ev of spaceChildEvents(room.roomId) ?? []) {
                const childId = ev.getStateKey();
                const tag = parseSpaceChildChannel(ev.getContent());
                if (childId && tag && !fromSpaces.has(childId))
                    fromSpaces.set(childId, tag);
            }
        }
        const tag = parseBridgedChannel(
            room.currentState.getStateEvents(CHANNEL_KEY, "")?.getContent(),
        );
        if (tag) own.set(room.roomId, tag);
    }
    for (const [id, tag] of fromSpaces) if (!own.has(id)) own.set(id, tag);
    return own;
}

/** The Discord category (ZDMB) of each child of a joined space, from the
 *  `moe.crafty.zdmb.category` key on its m.space.child event. */
export function readSpaceChildCategories(
    spaceId: string,
): Map<string, BridgedCategory> {
    const out = new Map<string, BridgedCategory>();
    for (const ev of spaceChildEvents(spaceId) ?? []) {
        const childId = ev.getStateKey();
        const cat = parseSpaceChildCategory(ev.getContent());
        if (childId && cat) out.set(childId, cat);
    }
    return out;
}

/** A /hierarchy entry for `roomId` from any cached space listing (name,
 *  member count and via for a room we have not joined). */
export function findCachedHierarchyEntry(
    roomId: string,
): SpaceChildInfo | undefined {
    for (const list of hierarchyCache.values()) {
        const hit = list.find((r) => r.roomId === roomId);
        if (hit) return hit;
    }
    return undefined;
}

export function getDirectRoomIds(): Set<string> {
    const directEvent = lookupAccountData(EventType.Direct);
    if (!directEvent) return new Set();
    const content = directEvent.getContent() as Record<string, string[]>;
    return new Set(Object.values(content).flat());
}

export function getOrphanRooms(): Room[] {
    const allSpaceChildIds = new Set<string>();
    getSpaces().forEach((space) => {
        getSpaceRoomIds(space.roomId).forEach((id) => allSpaceChildIds.add(id));
    });

    const directIds = getDirectRoomIds();

    return getRooms().filter(
        (r) =>
            !r.isSpaceRoom() &&
            !allSpaceChildIds.has(r.roomId) &&
            !directIds.has(r.roomId),
    );
}

/** The ids of one `m.direct` content, so asking per room builds no set. */
const directIdsByContent = new WeakMap<object, Set<string>>();
function isDirectRoomId(roomId: string): boolean {
    const content = lookupAccountData(EventType.Direct)?.getContent();
    if (!content) return false;
    let ids = directIdsByContent.get(content);
    if (!ids) {
        ids = getDirectRoomIds();
        directIdsByContent.set(content, ids);
    }
    return ids.has(roomId);
}

/** Joined DMs, without those hidden by a soft ignore (which must not ring). */
export function getDirectRooms(): Room[] {
    const directIds = getDirectRoomIds();
    const hidden = getSoftIgnoredRoomIds();
    return getRooms().filter(
        (r) =>
            directIds.has(r.roomId) &&
            !r.isSpaceRoom() &&
            !hidden.has(r.roomId),
    );
}

/**
 * All six room buckets from ONE pass. `refreshRooms()` used to call
 * getSpaces/getOrphanRooms/getDirectRooms/getInvitedRooms/getKnockedRooms/
 * getRoomsInSpace separately, which meant four full scans of every room plus
 * two independent derivations of every space's child list, on every sync.
 * getSpaces/getOrphanRooms/getDirectRooms stay exported for their other
 * callers (settings panes, SpaceSidebar, incomingCalls); getInvitedRooms and
 * getKnockedRooms now have none in `src/` and are kept as SDK-boundary API.
 */
export function getRoomClassification(
    activeSpaceId: string | null,
): RoomClassification<Room> {
    // Deliberately the UNFILTERED SDK list: getInvitedRooms/getKnockedRooms
    // read it raw, and only the joined buckets go through the pendingLeaves
    // filter that the exported getRooms() applies.
    const all = listRooms();
    const rooms = all.map((r) => {
        const membership = r.getMyMembership();
        return {
            room: r,
            roomId: r.roomId,
            isSpace: r.isSpaceRoom(),
            // A rejected invite the server never cleared reads as left.
            membership:
                membership === "invite" &&
                (isDismissedInvite(r) || isInviteHidden(r))
                    ? "leave"
                    : membership,
            pendingLeave: pendingLeaves.has(r.roomId),
        };
    });

    // getOrphanRooms derives its child set from getSpaces(), which runs through
    // the join + pendingLeaves filter — mirror that here or a leaving space
    // would keep adopting its children.
    const spaceChildIds = new Map<string, readonly string[]>();
    for (const d of rooms) {
        if (!d.isSpace || d.membership !== "join" || d.pendingLeave) continue;
        spaceChildIds.set(d.roomId, getSpaceRoomIds(d.roomId));
    }

    const buckets = classifyRooms({
        rooms,
        directIds: getDirectRoomIds(),
        spaceChildIds,
        // getRoomsInSpace() gates the children, NOT the space, so the active
        // space's list must not go through the join filter above: a space we
        // are leaving, or were removed from elsewhere, keeps listing its rooms
        // until the view moves away. Costs one extra child-list read (memoized)
        // when the active space is not joined.
        activeSpaceChildIds: activeSpaceId
            ? getSpaceChildIds(activeSpaceId)
            : [],
    });
    // Only now: a hidden space must still keep its rooms from being orphans.
    const hidden = getSoftIgnoredRoomIds();
    if (hidden.size === 0) return buckets;
    const shown = (list: Room[]) => list.filter((r) => !hidden.has(r.roomId));
    return {
        spaces: shown(buckets.spaces),
        orphanRooms: shown(buckets.orphanRooms),
        groupRooms: shown(buckets.groupRooms),
        directRooms: shown(buckets.directRooms),
        invitedRooms: buckets.invitedRooms,
        knockedRooms: buckets.knockedRooms,
        roomsInSpace: shown(buckets.roomsInSpace),
    };
}

// ── Room tags (favourites / low priority) ──────────────────────────────────

// Rooms with a favourite/low-priority toggle currently in flight. The local
// tag state only refreshes over sync, so a second toggle fired before the first
// round-trip lands reads stale tags and can interleave delete/set into a
// both-or-neither state — drop the re-entrant click instead.
const roomTagToggleInFlight = new Set<string>();

/** Read a room's tags from local synced state (no HTTP round-trip). */
export function getRoomTags(roomId: string): RoomTagMap {
    const live = matrixClient?.getRoom(roomId);
    const liveTags = live?.tags as RoomTagMap | undefined;
    // A room sync has just delivered may not have its account data yet, so it
    // reads as untagged and a favourite or low-priority room hops between
    // sections until the tags land. Until the list is complete, no tags means
    // "not known yet": use the saved ones.
    if (live && liveTags && Object.keys(liveTags).length === 0) {
        const saved = roomListCache?.rooms.get(roomId)?.tags;
        if (saved) return saved as RoomTagMap;
    }
    return (liveTags ??
        roomListCache?.rooms.get(roomId)?.tags ??
        {}) as RoomTagMap;
}

export async function setRoomTag(
    roomId: string,
    tag: string,
    order?: number | string,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    // The SDK types `order` as number, but foreign non-numeric orders must
    // round-trip verbatim — cast at the boundary like the rest of this module.
    await (matrixClient as any).setRoomTag(
        roomId,
        tag,
        order === undefined ? {} : { order },
    );
}

/**
 * Write a raw, user-supplied `m.tag` order value:
 *  - blank → clear the order (keep the tag);
 *  - a finite number → clamped into the spec's `[0, 1]` range;
 *  - anything non-numeric → throw (the `m.tag` order is spec'd as a number, so
 *    a non-numeric raw value is a user error the caller surfaces).
 * Returns the resolved action so the caller can surface a `clamped` adjustment
 * (e.g. "5" → 1) instead of silently changing the user's value.
 */
export async function setRoomTagOrderRaw(
    roomId: string,
    tag: string,
    raw: string,
): Promise<TagOrderInput> {
    const resolution = resolveTagOrderInput(raw);
    if (resolution.kind === "clear") {
        await setRoomTag(roomId, tag);
    } else {
        await setRoomTag(roomId, tag, resolution.value);
    }
    return resolution;
}

export async function deleteRoomTag(
    roomId: string,
    tag: string,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    await matrixClient.deleteRoomTag(roomId, tag);
}

/** Toggle m.favourite / m.lowpriority on a room. The two are mutually
 *  exclusive; the UI refreshes when the tag change comes back over sync. */
export async function toggleRoomTag(
    roomId: string,
    toggle: "favourite" | "lowPriority",
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    if (roomTagToggleInFlight.has(roomId)) return;
    roomTagToggleInFlight.add(roomId);
    try {
        const { add, remove } = tagUpdatesForToggle(
            getRoomTags(roomId),
            toggle,
        );
        for (const tag of remove) await matrixClient.deleteRoomTag(roomId, tag);
        if (add) await matrixClient.setRoomTag(roomId, add, {});
    } finally {
        roomTagToggleInFlight.delete(roomId);
    }
}

/**
 * Move a favourite / low-priority room to sit between two neighbours (identified
 * by their room ids; `null` = open head/tail). Only the tag's `order` is
 * touched — membership of the tag is never added or removed.
 *
 * Fast path: a numeric midpoint (⚑2) when both bracketing neighbours have a
 * numeric (or open-ended) order. Falls back to renumbering the whole tagged
 * section with evenly-spread orders when the neighbours can't bracket a value
 * (non-numeric/missing order, or numeric precision exhausted).
 */
export async function reorderRoomTag(
    section: "favourite" | "lowPriority",
    roomId: string,
    beforeId: string | null,
    afterId: string | null,
): Promise<void> {
    const tag = section === "favourite" ? TAG_FAVOURITE : TAG_LOWPRIORITY;

    // Numeric-parse a raw order value the same way compareOrder does.
    const asNum = (v: unknown): number | null => {
        if (typeof v === "number") return Number.isFinite(v) ? v : null;
        if (typeof v === "string" && v.trim() !== "") {
            const n = Number(v);
            return Number.isFinite(n) ? n : null;
        }
        return null;
    };

    const beforeRaw = beforeId ? getRoomTags(beforeId)?.[tag]?.order : null;
    const afterRaw = afterId ? getRoomTags(afterId)?.[tag]?.order : null;
    const bn = asNum(beforeRaw);
    const an = asNum(afterRaw);

    // Fast path only when each present neighbour has a numeric order; a present
    // neighbour with a non-numeric/missing order forces a rebalance.
    const beforeOk = beforeId === null || bn !== null;
    const afterOk = afterId === null || an !== null;
    if (beforeOk && afterOk) {
        try {
            const o = numberBetween(beforeId ? bn : null, afterId ? an : null);
            await setRoomTag(roomId, tag, o);
            return;
        } catch (e) {
            if (!(e instanceof OrderRebalanceError)) throw e;
        }
    }

    // Rebalance: renumber the whole tagged section in display order.
    const tagged = getRooms().filter((r) => tag in getRoomTags(r.roomId));
    tagged.sort((a, b) =>
        compareOrder(
            getRoomTags(a.roomId)[tag]?.order,
            getRoomTags(b.roomId)[tag]?.order,
        ),
    );
    const list = tagged.map((r) => r.roomId).filter((id) => id !== roomId);
    let insertAt: number;
    if (beforeId === null) insertAt = 0;
    else if (afterId === null) insertAt = list.length;
    else {
        const idx = list.indexOf(beforeId);
        insertAt = idx === -1 ? list.length : idx + 1;
    }
    list.splice(insertAt, 0, roomId);

    const orders = rebalancedNumbers(list.length);
    // Snapshot the orders we are about to overwrite so a mid-loop failure can
    // be rolled back instead of leaving the section half-renumbered.
    const originalOrders = list.map(
        (id) => getRoomTags(id)[tag]?.order as number | string | undefined,
    );
    let appliedCount = 0;
    try {
        for (let i = 0; i < list.length; i++) {
            await setRoomTag(list[i], tag, orders[i]);
            appliedCount = i + 1;
        }
    } catch (e) {
        for (const op of tagOrderRollback(list, originalOrders, appliedCount)) {
            // Best-effort: a failed rollback write is logged, not thrown — the
            // original error is what the caller must see.
            try {
                await setRoomTag(op.roomId, tag, op.order);
            } catch (rollbackErr) {
                console.error("Failed to roll back tag order", rollbackErr);
            }
        }
        throw e;
    }
}

// Whether a timeline event should render as a message in the main timeline.
// Shared by the live timeline (getTimelineMessages) and the jump-to-message
// context window (getContextWindowEvents) so both show exactly the same events.
// Debug mode (showAllEvents) surfaces every event — state, edits, redacted,
// reactions — instead of just renderable messages.
/** The event at the bottom of the room's chat log, which is what a message
 *  sent now is meant to come after. */
function bottomEventId(room: Room): string | undefined {
    const events = room.getLiveTimeline().getEvents();
    for (let i = events.length - 1; i >= 0; i--) {
        if (isRenderableTimelineEvent(events[i])) return events[i].getId();
    }
    return undefined;
}

// Custom event types a plugin renders (zam.messages.registerRenderer). Set by
// the plugin store; client.ts never imports plugins/.
let pluginTimelineTypes: () => ReadonlySet<string> = () => new Set();
export function setPluginTimelineTypes(
    source: () => ReadonlySet<string>,
): void {
    pluginTimelineTypes = source;
}

/**
 * True for an `m.replace` edit. An encrypted edit keeps `m.relates_to` only
 * inside the ciphertext, so the SDK relation and the wire content are both
 * checked, plus the original content, which the decrypted form carries.
 */
function isEditEvent(e: MatrixEvent): boolean {
    if (e.isRelation("m.replace")) return true;
    return (
        e.getContent()?.["m.relates_to"]?.rel_type === "m.replace" ||
        e.getOriginalContent()?.["m.relates_to"]?.rel_type === "m.replace"
    );
}

/** A membership event (m.room.member): shown only as a join/leave line. */
function isMembershipTimelineEvent(e: MatrixEvent): boolean {
    return e.getType() === "m.room.member";
}

/** Whether a membership event is a join, leave, kick or ban the user has
 *  switched on (utils/membershipLines). Invites, displayname and avatar
 *  changes are never shown. */
function isShownMembershipEvent(e: MatrixEvent): boolean {
    const kind = membershipLineKind({
        stateKey: e.getStateKey(),
        sender: e.getSender(),
        content: e.getContent(),
        prevContent: e.getPrevContent(),
    });
    return (
        kind !== null &&
        isMembershipLineVisible(
            kind,
            {
                showJoins: settingsState.showJoinEvents,
                showLeaves: settingsState.showLeaveEvents,
                hideReadOnlyJoins: settingsState.hideReadOnlyJoins,
            },
            () => {
                const room = matrixClient?.getRoom(e.getRoomId());
                return !room || userMayPost(room, e.getStateKey() ?? "");
            },
        )
    );
}

/** Whether `userId` may post messages in the room, like canSendMessages for
 *  oneself. Reads the power levels event, not the member, who may have left
 *  or not be loaded. Yes while there is no such event. */
function userMayPost(room: Room, userId: string): boolean {
    if (!hasPowerLevelsEvent(room)) return true;
    const pl = getRoomPowerLevels(room);
    const level = effectivePowerLevel({
        rawPowerLevel: coercePl(pl.users[userId], pl.users_default),
        isCreator: isRoomCreator(room, userId),
        immutableCreators: roomVersionHasImmutableCreators(room.getVersion()),
    });
    const required = pl.events[messageEventType(room)];
    return level >= coercePl(required, pl.events_default);
}

/** Changes when what userMayPost goes by does: the timeline then has to be
 *  read again, as its join lines depend on it. */
export function postingRulesKey(room: Room): string {
    const levels = room
        .getLiveTimeline()
        .getState(EventTimeline.FORWARDS)
        ?.getStateEvents("m.room.power_levels", "");
    return `${levels?.getId() ?? ""} ${messageEventType(room)}`;
}

/** The type a message is sent as, which is what power levels go by. */
function messageEventType(room: Room): string {
    return room.hasEncryptionStateEvent()
        ? "m.room.encrypted"
        : "m.room.message";
}

function isRenderableTimelineEvent(e: MatrixEvent): boolean {
    if (settingsState.showAllEvents) return true;
    if (e.isRedacted()) return false;
    // In-flight encrypted events (e.g. widget custom events, which carry no
    // cleartext m.relates_to) must not flash as UTD placeholders or count as
    // visible before decryption resolves their cleartext type.
    if (
        e.getType() === "m.room.encrypted" &&
        e.isBeingDecrypted?.() &&
        !e.isDecryptionFailure?.()
    )
        return false;
    if (isMembershipTimelineEvent(e)) return isShownMembershipEvent(e);
    // By relation, not type: an undecryptable name or sticker attachment is no message to placehold.
    if (e.isRelation(THREAD_NAME_REL_TYPE)) return false;
    if (
        e.isRelation(STICKER_ATTACHMENT_REL_TYPE) ||
        e.getType() === STICKER_ATTACHMENT_EVENT_TYPE
    )
        return false;
    if (
        e.getType() !== "m.room.message" &&
        e.getType() !== "m.sticker" &&
        // Keep still-encrypted (undecryptable) events visible as UTD
        // placeholders instead of silently dropping them. A *decrypted*
        // event already reports its cleartext type and passes above.
        e.getType() !== "m.room.encrypted" &&
        !isPollStartEventType(e.getType()) &&
        !isFileOfferEventType(e.getType()) &&
        !isCallEventType(e.getType()) &&
        !pluginTimelineTypes().has(e.getType())
    )
        return false;
    if (isEditEvent(e)) return false;
    // Divert thread replies out of the main timeline (Element behaviour).
    // With threadSupport on the SDK already does this; the clause is the ⚑4
    // backstop against out-of-order Conduit delivery. Read the ORIGINAL
    // content so an edited reply is still recognised as a thread reply.
    if (
        !belongsToMainTimeline({
            relatesTo: originalRelation(e),
            eventId: e.getId() ?? "",
        })
    )
        return false;
    return true;
}

function toCallEventInputBasic(e: MatrixEvent): CallEventInput {
    return {
        eventId: e.getId() ?? "",
        type: e.getType(),
        sender: e.getSender() ?? "",
        stateKey: e.getStateKey(),
        ts: e.getTs(),
        content: (e.getContent() ?? {}) as Record<string, unknown>,
    };
}

// A call worth a card: it rang or someone joined. A leave-only session (join
// scrolled off the loaded window) is not surfaced.
function isCallSummaryRenderable(s: CallSummary): boolean {
    return s.notified || s.participants.length > 0;
}

// Collapse each call's many events (joins/leaves/rings) down to the single
// anchor event that carries its summary card. Non-call events pass through
// untouched and in order. Shared by the live timeline and the jump-to context
// window so both show the same rows.
function collapseCallEvents(events: MatrixEvent[]): MatrixEvent[] {
    if (settingsState.showAllEvents) return events;
    const callInputs = events
        .filter((e) => isCallEventType(e.getType()))
        .map(toCallEventInputBasic);
    if (callInputs.length === 0) return events;
    const anchors = new Set(
        summariseCallEvents(callInputs)
            .filter(isCallSummaryRenderable)
            .map((s) => s.anchorEventId),
    );
    return events.filter(
        (e) => !isCallEventType(e.getType()) || anchors.has(e.getId() ?? ""),
    );
}

// Drop pending echoes the server already has (see utils/pendingEchoes): a SENT
// echo whose real copy reached the timeline without a matching transaction_id,
// or one restored from localStorage as NOT_SENT after the app was killed
// mid-send. Left alone they render as "failed" and collide with the real event
// on its id. removePendingEvent (not cancelPendingEvent, whose CANCELLED path
// also removes the REAL event from the timeline by the shared id) also rewrites
// the persisted pending list, so the stale echo does not come back on reload.
function pruneDeliveredEchoes(room: Room): void {
    const pending = room.getPendingEvents();
    if (pending.length === 0) return;
    for (const echo of pending) {
        const id = echo.getId();
        const verdict = classifyPendingEcho({
            id,
            status: echo.status,
            inTimeline:
                !isLocalEchoId(id) &&
                !!room.getUnfilteredTimelineSet().findEventById(id!),
        });
        if (verdict === "drop") room.removePendingEvent(id!);
    }
}

/**
 * The live timeline plus the older timelines the SDK has linked behind it,
 * oldest first. A gappy (limited) sync — routine in busy rooms like
 * #matrix:matrix.org — replaces the live timeline with a fresh short one and
 * parks everything before it in a separate timeline. Back-paginating the new
 * live timeline into an event that timeline already holds makes the SDK link
 * the two and carry on filling the OLDER one, so reading the live timeline
 * alone loses the whole pre-gap history and every page loaded after the join.
 */
function liveTimelineChain(room: Room): EventTimeline[] {
    const chain: EventTimeline[] = [];
    const seen = new Set<EventTimeline>();
    let tl: EventTimeline | null = room.getLiveTimeline();
    while (tl && !seen.has(tl)) {
        seen.add(tl);
        chain.unshift(tl);
        tl = tl.getNeighbouringTimeline(EventTimeline.BACKWARDS);
    }
    return chain;
}

function liveChainEvents(room: Room): MatrixEvent[] {
    return liveTimelineChain(room).flatMap((tl) => tl.getEvents());
}

/**
 * Sliding sync maps room timelines with decryption OFF and only decrypts each
 * room's latest event and those past the read receipt (decryptCriticalEvents),
 * leaving the rest for the client to decrypt as they are shown. Without this
 * they stay m.room.encrypted with no failure reason, forever, while classic
 * sync (which decrypts on arrival) shows the same room fine. A no-op for an
 * event already decrypted, failed or in flight; the result lands through
 * MatrixEventEvent.Decrypted like any other late decryption.
 */
function decryptForDisplay(events: MatrixEvent[]): void {
    if (!matrixClient) return;
    for (const e of events) {
        if (e.shouldAttemptDecryption())
            void matrixClient.decryptEventIfNeeded(e);
        // A bundled edit (MSC3925) is a second event that supplies the
        // content and is on no timeline, so nothing else retries it; until it
        // decrypts the row draws the pre-edit content (displayContent).
        const replacement = e.replacingEvent();
        if (replacement?.shouldAttemptDecryption())
            void matrixClient.decryptEventIfNeeded(replacement);
    }
    applyKnownEdits(events);
}

/**
 * Give messages about to be shown the newest edit the room knows. The SDK
 * keeps one copy of a message up to date; this covers the others (a jump view,
 * a window built ahead of time), whichever way they were loaded.
 */
function applyKnownEdits(events: MatrixEvent[]): void {
    const stale = events.filter((e) => {
        const room = matrixClient?.getRoom(e.getRoomId());
        return !!room && !!editToApply(room.relations, e);
    });
    if (stale.length === 0) return;
    // Applying one bumps a tick, which a $derived reading the messages may not.
    queueMicrotask(() => {
        for (const e of stale) {
            const room = matrixClient?.getRoom(e.getRoomId());
            const edit = room && editToApply(room.relations, e);
            if (edit) e.makeReplaced(edit);
        }
    });
}

export function getTimelineMessages(room: Room): MatrixEvent[] {
    pruneDeliveredEchoes(room);
    const chain = liveChainEvents(room);
    decryptForDisplay(chain);
    const rendered = collapseCallEvents(
        chain.filter(isRenderableTimelineEvent),
    );
    const timeline = settingsState.orderHints
        ? placeAfterHints(rendered)
        : rendered;
    const timelineIds = new Set(timeline.map((e) => e.getId()));
    // Include pending (local echo) events. Keep NOT_SENT echoes so the user
    // can see a failed send and retry/delete it (see resendMessage /
    // deleteFailedMessage); only drop ones already cancelled, and never one
    // whose id the timeline already renders (a duplicate key would throw in
    // MessageArea's keyed {#each} and blank the whole room).
    const pending = room
        .getPendingEvents()
        .filter(
            (e) =>
                isRenderableTimelineEvent(e) &&
                e.status !== EventStatus.CANCELLED &&
                !timelineIds.has(e.getId()),
        );
    return dedupeById([...timeline, ...pending], (e) => e.getId());
}

/**
 * Let go of a room's older history (utils/historyTrim), keeping the newest
 * `keep` rendered events and everything after the oldest of them, when that
 * drops at least `minDrop` events. Only for a room nobody is looking at (`canTrim`): its timeline is
 * rebuilt, which an open MessageArea would read as a gappy sync. Resolves
 * whether it trimmed.
 */
export async function trimRoomHistory(
    roomId: string,
    canTrim: () => boolean,
    keep?: number,
    minDrop?: number,
): Promise<boolean> {
    if (!matrixClient) return false;
    const owner = captureOwnership(matrixClient, clientGeneration);
    const room = owner.client.getRoom(roomId);
    if (canTrim()) contextTimelineSets.delete(roomId);
    if (!room) return false;
    const chain = liveChainEvents(room);
    const shown = new Set(
        collapseCallEvents(chain.filter(isRenderableTimelineEvent)).map((e) =>
            e.getId(),
        ),
    );
    const cut = historyTrimCut(
        chain.map((e) => shown.has(e.getId())),
        keep,
        minDrop,
    );
    if (cut === null) return false;
    const cutId = chain[cut].getId()!;
    // A token that continues history right before the oldest kept event.
    const res = await owner.client.http.authedRequest<{ start?: string }>(
        Method.Get,
        `/rooms/${encodeURIComponent(roomId)}/context/${encodeURIComponent(cutId)}`,
        { limit: "0" },
    );
    if (!res.start || !ownedClient(owner) || !canTrim()) return false;
    // Sync may have added events (or reset the timeline) while /context ran.
    const now = liveChainEvents(room);
    const at = now.findIndex((e) => e.getId() === cutId);
    if (at <= 0) return false;
    rebuildLiveTimeline(room, now.slice(at), res.start);
    contextTimelineSets.delete(roomId);
    return true;
}

/** The server's event at or after (Forward) or at or before (Backward) a time,
 *  for resolving an index search hit. Null when the room has none that way. */
export async function timestampToEventAnchor(
    roomId: string,
    ts: number,
    dir: Direction,
): Promise<{ eventId: string; ts: number } | null> {
    if (!matrixClient) return null;
    const res = await matrixClient.timestampToEvent(roomId, ts, dir);
    return res?.event_id
        ? { eventId: res.event_id, ts: res.origin_server_ts }
        : null;
}

/** The ids and timestamps of the events the server returns around one event
 *  (its /context). Nothing is decrypted: the ids are all that is needed. */
export async function contextEventStamps(
    roomId: string,
    eventId: string,
    limit: number,
): Promise<{ eventId: string; ts: number }[]> {
    if (!matrixClient) return [];
    type Raw = { event_id?: unknown; origin_server_ts?: unknown };
    const res = await matrixClient.http.authedRequest<{
        event?: Raw;
        events_before?: Raw[];
        events_after?: Raw[];
    }>(
        Method.Get,
        `/rooms/${encodeURIComponent(roomId)}/context/${encodeURIComponent(eventId)}`,
        { limit: String(limit) },
    );
    const out: { eventId: string; ts: number }[] = [];
    for (const e of [
        res.event,
        ...(res.events_before ?? []),
        ...(res.events_after ?? []),
    ]) {
        if (
            e &&
            typeof e.event_id === "string" &&
            typeof e.origin_server_ts === "number"
        )
            out.push({ eventId: e.event_id, ts: e.origin_server_ts });
    }
    return out;
}

/** The origin_server_ts of one event from the server (GET /rooms/{roomId}/event/
 *  {eventId}). Nothing is decrypted. Throws when the request fails, when the
 *  event is unknown (M_NOT_FOUND) or when the answer has no timestamp. */
export async function fetchEventOriginTs(
    roomId: string,
    eventId: string,
): Promise<number> {
    if (!matrixClient) throw new Error("no client");
    const ev = await matrixClient.fetchRoomEvent(roomId, eventId);
    if (typeof ev.origin_server_ts !== "number") {
        throw new Error("event has no origin_server_ts");
    }
    return ev.origin_server_ts;
}

/** Whether `eventId` is in the room's live timeline (or is one of our pending
 *  echoes) — i.e. the normal live view can show it without a context window. */
export function isInLiveTimeline(room: Room, eventId: string): boolean {
    return (
        liveChainEvents(room).some((e) => e.getId() === eventId) ||
        room.getPendingEvents().some((e) => e.getId() === eventId)
    );
}

export function getLatestTimelineEvent(room: Room): MatrixEvent | undefined {
    const timeline = room.getLiveTimeline().getEvents();
    return timeline[timeline.length - 1];
}

// ── Threads (SDK-native) ──
// Thread replies (m.thread relations) are routed by matrix-js-sdk into per-thread
// Thread timelines (threadSupport is on) and no longer appear inline in the main
// timeline. These wrappers read room.getThread(rootId) and keep their original
// {count,latestEventId,latestTs} / () => void shapes so ThreadPanel and
// MessageItem are unaffected.

function eventThreadRoot(event: MatrixEvent): string | null {
    const rel = originalRelation(event);
    return rel?.rel_type === "m.thread" ? (rel.event_id ?? null) : null;
}

/** Root event id of a thread reply, or null when the event is not an m.thread reply. */
export function getEventThreadRootId(event: MatrixEvent): string | null {
    return eventThreadRoot(event);
}

export function getThreadMessages(
    room: Room,
    rootEventId: string,
): MatrixEvent[] {
    const belongs = (e: MatrixEvent) =>
        isThreadReplyContent({
            type: e.getType(),
            isRedacted: e.isRedacted(),
            relatesTo: originalRelation(e),
            rootEventId,
        });
    // SDK-native: the per-thread timeline. Thread.events includes the root as
    // its first element; `belongs` (isThreadReplyContent) filters it out along
    // with redacted/non-message events, so the shape matches the old walk
    // (replies only; the root is rendered separately in ThreadPanel's header).
    const thread = room.getThread(rootEventId);
    // Same as the main timeline: sliding sync leaves thread events encrypted
    // until something asks for them, so decrypt the ones being shown.
    decryptForDisplay(thread?.events ?? []);
    const threadEvents = (thread?.events ?? []).filter(belongs);
    const seen = new Set(threadEvents.map((e) => e.getId()));
    // Local echoes may live on room.getPendingEvents() rather than Thread.events
    // depending on pending-event ordering; union them in, de-duped by id.
    const pending = room
        .getPendingEvents()
        .filter(
            (e) =>
                belongs(e) &&
                e.status !== EventStatus.CANCELLED &&
                !seen.has(e.getId()),
        );
    return [...threadEvents, ...pending];
}

function sendersOf(events: readonly MatrixEvent[]): string[] {
    return events.map((e) => e.getSender()).filter((id) => id !== undefined);
}

export function getThreadSummary(
    room: Room,
    rootEventId: string,
): ThreadSummary {
    const thread = room.getThread(rootEventId);
    if (!thread) {
        // No SDK Thread yet (a genuine zero-reply root, or replies not yet
        // aggregated): getThreadMessages returns pending local echoes only
        // (thread replies no longer live in the main timeline), so count is 0
        // until the SDK builds the Thread and ThreadEvent/Timeline refires.
        const messages = getThreadMessages(room, rootEventId);
        const latest = messages[messages.length - 1] ?? null;
        return summarizeThread({
            length: messages.length,
            latestEventId: latest?.getId() ?? null,
            latestTs: latest?.getTs() ?? 0,
            senders: sendersOf(messages),
        });
    }
    const latest = thread.replyToEvent ?? null;
    // The SDK holds only part of a long thread, but always its latest reply.
    const replies = thread.events.filter(
        (e) => e.getId() !== rootEventId && !e.isRedacted(),
    );
    if (latest && !replies.includes(latest)) replies.push(latest);
    return summarizeThread({
        length: thread.length,
        latestEventId: latest?.getId() ?? null,
        latestTs: latest?.getTs() ?? 0,
        senders: sendersOf(replies),
    });
}

/**
 * Make sure the SDK has a Thread for `rootEventId` before we send into it.
 * The SDK only builds a Thread from a thread event that arrives through sync,
 * but the remote echo of our OWN send takes the handleRemoteEcho shortcut,
 * which updates an existing Thread and otherwise drops the event. So the first
 * reply in a brand-new thread left the pending list and landed nowhere: the
 * panel lost it, and no chip or thread-list entry appeared until a reload or
 * someone else replied. Element creates the Thread up front for the same
 * reason. The root may still be a sent-but-unechoed local event (Create
 * thread), or unknown (the Thread fetches it).
 */
function ensureThread(room: Room, rootEventId: string): void {
    if (!matrixClient?.supportsThreads() || room.getThread(rootEventId)) return;
    const root =
        room.findEventById(rootEventId) ??
        room.getPendingEvents().find((e) => e.getId() === rootEventId);
    room.createThread(rootEventId, root, [], true);
}

/** The content of a thread reply, ready to send. Plugin transforms have run. */
export function buildThreadReply(
    roomId: string,
    rootEventId: string,
    text: string,
    {
        mentions,
        formattedText,
        transformContent,
        replyToEventId,
    }: {
        mentions?: { user_ids?: string[]; room?: boolean };
        /** Complete formatted_body (md + mentions + emoji), pre-built by caller. */
        formattedText?: string;
        /** Plugin outgoing content transforms: run over the fully-built reply
         *  content (thread relation included). */
        transformContent?: (
            content: Record<string, unknown>,
        ) => Record<string, unknown>;
        /** A specific thread message this reply quotes (is_falling_back: false). */
        replyToEventId?: string;
    } = {},
): Record<string, unknown> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const room = matrixClient.getRoom(roomId);
    if (room) ensureThread(room, rootEventId);
    const latestEventId =
        (room && getThreadSummary(room, rootEventId).latestEventId) ||
        rootEventId;
    let resolvedFormatted = formattedText;
    if (resolvedFormatted === undefined) {
        const { formattedBody, hasFormatting } = parseMarkdown(text);
        resolvedFormatted = hasFormatting ? formattedBody : undefined;
    }
    const content = buildThreadReplyContent({
        rootEventId,
        latestEventId,
        replyToEventId,
        text,
        formattedText: resolvedFormatted,
        mentions,
    });
    // The composer's transform adds the preview list itself (with its
    // bundled previews); adding one here first would make it skip them.
    const base = content as unknown as Record<string, unknown>;
    // Theme codes are hidden in sendMaybeHidden, after this transform.
    return transformContent
        ? transformContent(base)
        : withUrlPreviewHints(base);
}

export async function sendThreadReply(
    roomId: string,
    rootEventId: string,
    text: string,
    mentions?: { user_ids?: string[]; room?: boolean },
    formattedText?: string,
    transformContent?: (
        content: Record<string, unknown>,
    ) => Record<string, unknown>,
    replyToEventId?: string,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const outgoing = buildThreadReply(roomId, rootEventId, text, {
        mentions,
        formattedText,
        transformContent,
        replyToEventId,
    });
    // 2-arg form only (⚑2 — the threadId overload mangles $-prefixed strings).
    await sendMaybeHidden(
        matrixClient,
        roomId,
        outgoing,
        hiddenSendOptions(matrixClient),
    );
}

/**
 * Resolve the m.thread relation params for decorating a NON-text send (file,
 * sticker, emote) so it lands in the thread rooted at `rootEventId`. Mirrors
 * sendThreadReply's latest-event resolution (is_falling_back reply pointer).
 */
export function threadRelationParams(
    roomId: string,
    rootEventId: string,
): { rootEventId: string; latestEventId?: string } {
    const room = matrixClient?.getRoom(roomId) ?? undefined;
    if (room) ensureThread(room, rootEventId);
    const latestEventId =
        (room && getThreadSummary(room, rootEventId).latestEventId) ||
        rootEventId;
    return { rootEventId, latestEventId };
}

/** Paginate older replies in a thread's own timeline. Returns whether more
 * events were fetched. No-op (false) if the SDK Thread isn't built yet. */
export async function paginateThreadBack(
    room: Room,
    rootEventId: string,
): Promise<boolean> {
    if (!matrixClient) return false;
    const thread = room.getThread(rootEventId);
    if (!thread) return false;
    return matrixClient.paginateEventTimeline(thread.liveTimeline, {
        backwards: true,
        limit: 30,
    });
}

// Fires when a thread reply, an edit, or a redaction lands on a timeline, so an
// open ThreadPanel can re-read. Broad + room-agnostic by design (the panel
// re-derives from its own root). Subscribes at the CLIENT level on
// RoomEvent.Timeline: a reply added to a Thread's timeline re-emits
// RoomEvent.Timeline up through the Thread -> Room -> client, whereas
// ThreadEvent.* is NOT bridged to the client re-emitter (so binding it here
// would silently never fire).
export function onThreadEvent(callback: () => void): () => void {
    if (!matrixClient) return () => {};
    const handler = (event: MatrixEvent) => {
        const isThread = eventThreadRoot(event) !== null;
        const isEdit = isEditEvent(event);
        const isRedaction = event.getType() === "m.room.redaction";
        if (isThread || isEdit || isRedaction) callback();
    };
    matrixClient.on(RoomEvent.Timeline, handler as never);
    return () => matrixClient?.off(RoomEvent.Timeline, handler as never);
}

/** Plain body text of an event's content, or "" when absent/non-string. */
function eventBodyText(e: MatrixEvent | null | undefined): string {
    const body = e?.getContent()?.body;
    return typeof body === "string" ? body : "";
}

/**
 * Map the room's SDK `Thread` objects to a plain view model so components never
 * touch `Thread` directly. Previews are the raw bodies; `buildThreadListItems`
 * shapes + sorts them.
 */
export function getRoomThreads(room: Room): ThreadInfo[] {
    return room.getThreads().map((thread): ThreadInfo => {
        const root = thread.rootEvent;
        const latest = thread.replyToEvent;
        return {
            rootId: thread.id,
            name: getThreadName(room, thread.id),
            rootSenderId: root?.getSender() ?? null,
            // A root that is itself a reply leads with its quote fallback;
            // drop it so the preview shows what the root actually says.
            rootPreview: root?.getOriginalContent()?.["m.relates_to"]?.[
                "m.in_reply_to"
            ]
                ? stripBodyFallback(eventBodyText(root))
                : eventBodyText(root),
            replyCount: thread.length,
            latestTs: latest?.getTs() ?? root?.getTs() ?? 0,
            latestPreview: eventBodyText(latest),
            latestSenderId: latest?.getSender() ?? null,
            // Not thread.hasCurrentUserParticipated alone: servers without
            // bundled thread relations never set it (see isThreadParticipant).
            participated: isThreadParticipant(room, thread.id),
            unreadTotal:
                room.getThreadUnreadNotificationCount(
                    thread.id,
                    NotificationCountType.Total,
                ) ?? 0,
            unreadHighlight:
                room.getThreadUnreadNotificationCount(
                    thread.id,
                    NotificationCountType.Highlight,
                ) ?? 0,
        };
    });
}

export async function ensureThreadsLoaded(room: Room): Promise<void> {
    // Populate room.getThreads(). fetchRoomThreads() is what actually fetches +
    // builds the Thread objects; createThreadsTimelineSets() only creates the
    // (initially empty) All/My sets the fetch writes into. Both are idempotent
    // (fetchRoomThreads no-ops once threadsReady). fetchRoomThreads internally
    // feature-detects Thread.hasServerSideListSupport (⚑5): with the MSC3856
    // list endpoint it pages the server list; without it (continuwuity/tuwunel)
    // it falls back to a client-side m.thread-relation scan. On failure this
    // REJECTS so the caller can surface it (toast + retry, F6) instead of
    // silently showing an empty thread list; the UI still degrades to
    // sync-known threads because getRoomThreads reads room.getThreads(), which
    // sync populates independently of this fetch.
    if (!matrixClient?.supportsThreads()) return;
    await room.createThreadsTimelineSets();
    await room.fetchRoomThreads();
}

/**
 * Subscribe to thread lifecycle changes for a room so the threads list can
 * re-read. ThreadEvent.* is emitted on the Room instance (but NOT bridged to
 * the MatrixClient re-emitter — see onThreadEvent), so we bind on the room,
 * scoped to it. Returns a () => void unsubscribe.
 */
export function onThreadsUpdated(room: Room, callback: () => void): () => void {
    const handler = () => callback();
    room.on(ThreadEvent.New, handler);
    room.on(ThreadEvent.Update, handler);
    room.on(ThreadEvent.Delete, handler);
    return () => {
        room.off(ThreadEvent.New, handler);
        room.off(ThreadEvent.Update, handler);
        room.off(ThreadEvent.Delete, handler);
    };
}

/**
 * Fires when any room's thread summaries may have moved, so timeline "N
 * replies" chips (read off roomsTick) can re-derive. A new Thread settles its
 * reply count asynchronously (Thread.updateThreadMetadata) and signals only
 * ThreadEvent.Update, AFTER the sync that delivered the reply has already
 * bumped roomsTick; without this the chip stayed at zero until the next sync.
 * ThreadEvent.* is re-emitted on the Room but not the client (see
 * onThreadEvent), so bind every room, plus rooms that appear later.
 * Coalesced to one callback per microtask: Update fires on every echo.
 */
export function onThreadSummaryChange(callback: () => void): () => void {
    const client = matrixClient;
    if (!client) return () => {};
    let queued = false;
    const handler = () => {
        if (queued) return;
        queued = true;
        queueMicrotask(() => {
            queued = false;
            callback();
        });
    };
    const events = [
        ThreadEvent.New,
        ThreadEvent.Update,
        ThreadEvent.NewReply,
        ThreadEvent.Delete,
    ] as const;
    const bound = new Set<Room>();
    const bind = (room: Room) => {
        if (bound.has(room)) return;
        bound.add(room);
        for (const ev of events) room.on(ev, handler);
    };
    client.getRooms().forEach(bind);
    client.on(ClientEvent.Room, bind);
    return () => {
        client.off(ClientEvent.Room, bind);
        for (const room of bound)
            for (const ev of events) room.off(ev, handler);
        bound.clear();
    };
}

/** Per-thread unread notification count (default: total, use Highlight for mentions). */
export function getThreadUnread(
    room: Room,
    threadId: string,
    type?: NotificationCountType,
): number {
    return room.getThreadUnreadNotificationCount(threadId, type) ?? 0;
}

/** Whether the room has ANY unread thread notification (SDK aggregate). */
export function roomHasThreadUnread(room: Room): boolean {
    if (
        roomListCache?.rooms.get(room.roomId) === room ||
        (room.getMyMembership() === "join" &&
            !receiptsLoaded.isLoaded(room.roomId))
    )
        return false;
    return room.hasThreadUnreadNotification();
}

/**
 * Whether the current user participates in a thread — used to gate thread-reply
 * notifications. `Thread.hasCurrentUserParticipated` is only populated from the
 * server bundled relationship (absent on servers without server-side thread
 * support, e.g. continuwuity/tuwunel), so also treat authoring the root or any
 * loaded reply as participation.
 */
export function isThreadParticipant(room: Room, rootEventId: string): boolean {
    const me = matrixClient?.getUserId();
    if (!me) return false;
    const thread = room.getThread(rootEventId);
    if (!thread) return false;
    if (thread.hasCurrentUserParticipated) return true;
    if (thread.rootEvent?.getSender() === me) return true;
    return (thread.events ?? []).some((e) => e.getSender() === me);
}

// ── Thread names (utils/threadName) ──
// A name is a naming event related to the thread's root, so it isn't room
// state the SDK keeps for us: the current one per root is cached here, filled
// on first read (from the bundle on the root, else /relations) and kept
// current from live sync and any newer bundle.

interface CachedThreadName {
    name: string | null;
    /**
     * The current naming event (null: none found). A rename becomes current
     * as it arrives, in timeline order; `name` catches up once it decrypts,
     * so a late key can only ever fill in the event that is still current.
     */
    eventId: string | null;
    /**
     * The bundle on the root when this was last resolved against it. Only a
     * different one is news: a root keeps its old bundle after a live rename.
     */
    bundledEventId: string | null;
}

const MAX_THREAD_NAMES = 1000;
const threadNames = new Map<string, CachedThreadName>();
const threadNameLoads = new Set<string>();
const threadNameListeners = new Set<() => void>();
// A root keeps the bundle it arrived with, even after that event is redacted.
const redactedThreadNames = new Set<string>();

function setThreadNameEntry(key: string, entry: CachedThreadName): void {
    threadNames.delete(key);
    threadNames.set(key, entry);
    while (threadNames.size > MAX_THREAD_NAMES) {
        const oldest = threadNames.keys().next().value;
        if (oldest === undefined) break;
        threadNames.delete(oldest);
    }
}

function markRedactedThreadName(eventId: string): void {
    redactedThreadNames.delete(eventId);
    redactedThreadNames.add(eventId);
    while (redactedThreadNames.size > MAX_THREAD_NAMES) {
        const oldest = redactedThreadNames.values().next().value;
        if (oldest === undefined) break;
        redactedThreadNames.delete(oldest);
    }
}

onSessionTeardown(() => {
    threadNames.clear();
    threadNameLoads.clear();
    redactedThreadNames.clear();
});

const threadNameKey = (roomId: string, rootEventId: string) =>
    `${roomId}\u0000${rootEventId}`;

function notifyThreadNames(): void {
    for (const cb of threadNameListeners) cb();
}

function threadRootEvent(
    room: Room,
    rootEventId: string,
): MatrixEvent | undefined {
    return (
        room.findEventById(rootEventId) ??
        room.getThread(rootEventId)?.rootEvent
    );
}

/** The power level that may name any thread in this room. */
export function getThreadNameLevel(room: Room): number {
    return threadNameLevel(
        room
            .getLiveTimeline()
            .getState(EventTimeline.FORWARDS)
            ?.getStateEvents("m.room.power_levels", "")
            ?.getContent(),
    );
}

function threadNamerAllowed(
    room: Room,
    rootEventId: string,
): (senderId: string) => boolean {
    const rootSenderId =
        threadRootEvent(room, rootEventId)?.getSender() ?? null;
    const moderatorLevel = getThreadNameLevel(room);
    return (senderId) =>
        mayNameThread({
            senderId,
            rootSenderId,
            senderPowerLevel: getUserPowerLevel(room, senderId),
            moderatorLevel,
        });
}

/**
 * Read a naming event's name into the cache if it's still the current one. An
 * event that won't decrypt yet is left alone: the SDK re-emits Decrypted when
 * the key arrives, which lands back here.
 */
function applyThreadNameEvent(event: MatrixEvent): void {
    const roomId = event.getRoomId();
    const rootEventId = threadNameTarget(event.getWireContent());
    if (!roomId || !rootEventId) return;
    if (event.isDecryptionFailure() || event.getType() === "m.room.encrypted")
        return;
    const key = threadNameKey(roomId, rootEventId);
    const cached = threadNames.get(key);
    if (!cached || cached.eventId !== event.getId()) return;
    const name = parseThreadName(event.getContent());
    if (name === cached.name) return;
    setThreadNameEntry(key, { ...cached, name });
    notifyThreadNames();
}

/** The naming event the server bundled with the root. Trusted as valid. */
function bundledThreadName(
    room: Room,
    rootEventId: string,
): Partial<IEvent> | null {
    const bundled = threadRootEvent(
        room,
        rootEventId,
    )?.getServerAggregatedRelation<{ latest_event?: Partial<IEvent> }>(
        THREAD_NAME_REL_TYPE,
    )?.latest_event;
    if (!bundled || threadNameTarget(bundled.content) !== rootEventId)
        return null;
    return redactedThreadNames.has(bundled.event_id ?? "") ? null : bundled;
}

/** Record a rename from sync or our own send, whatever the root's bundle says. */
function markThreadName(
    room: Room,
    rootEventId: string,
    name: string | null,
    eventId: string | null,
): void {
    const key = threadNameKey(room.roomId, rootEventId);
    const cached = threadNames.get(key);
    setThreadNameEntry(key, {
        name,
        eventId,
        bundledEventId: cached
            ? cached.bundledEventId
            : (bundledThreadName(room, rootEventId)?.event_id ?? null),
    });
}

/** Make `raw` the current naming event, filling in the name once it decrypts. */
async function adoptThreadNameEvent(
    client: MatrixClient,
    room: Room,
    rootEventId: string,
    raw: Partial<IEvent>,
): Promise<void> {
    const key = threadNameKey(room.roomId, rootEventId);
    const event = client.getEventMapper()({ ...raw, room_id: room.roomId });
    setThreadNameEntry(key, {
        name: threadNames.get(key)?.name ?? null,
        eventId: event.getId() ?? null,
        bundledEventId: bundledThreadName(room, rootEventId)?.event_id ?? null,
    });
    await client.decryptEventIfNeeded(event);
    applyThreadNameEvent(event);
}

function loadThreadName(room: Room, rootEventId: string): void {
    const key = threadNameKey(room.roomId, rootEventId);
    if (!matrixClient || threadNameLoads.has(key)) return;
    const client = matrixClient;
    threadNameLoads.add(key);
    void (async () => {
        try {
            // No event type filter: in an encrypted room the server knows
            // these as m.room.encrypted, and names from before MSC4558
            // encrypted them are still cleartext there.
            const raw =
                bundledThreadName(room, rootEventId) ??
                latestThreadNameEvent(
                    rootEventId,
                    (
                        await client.fetchRelations(
                            room.roomId,
                            rootEventId,
                            THREAD_NAME_REL_TYPE,
                            null,
                            { dir: Direction.Backward, limit: 20 },
                        )
                    ).chunk,
                    threadNamerAllowed(room, rootEventId),
                );
            // Live sync got there first, with something newer than this.
            if (threadNames.has(key)) return;
            if (raw) await adoptThreadNameEvent(client, room, rootEventId, raw);
            else markThreadName(room, rootEventId, null, null);
        } catch (err) {
            // Cache the miss so a failing server isn't asked again on every
            // render; a live naming event still fills it in.
            console.warn("Failed to load thread name:", err);
            if (!threadNames.has(key))
                markThreadName(room, rootEventId, null, null);
        } finally {
            threadNameLoads.delete(key);
            notifyThreadNames();
        }
    })();
}

/**
 * A thread's name, or null when it has none. The first read for a thread
 * fetches its naming event and returns null meanwhile; subscribers of
 * `onThreadNameChange` hear when it lands. A newer bundle on the root outranks
 * what sync delivered: sync order can differ from event-graph order.
 */
export function getThreadName(room: Room, rootEventId: string): string | null {
    const key = threadNameKey(room.roomId, rootEventId);
    const cached = threadNames.get(key);
    if (!cached) {
        loadThreadName(room, rootEventId);
        return null;
    }
    threadNames.delete(key);
    threadNames.set(key, cached);
    const bundled = bundledThreadName(room, rootEventId);
    if (
        matrixClient &&
        bundled?.event_id &&
        bundled.event_id !== cached.bundledEventId
    )
        void adoptThreadNameEvent(
            matrixClient,
            room,
            rootEventId,
            bundled,
        ).catch(() => {});
    return cached.name;
}

/** Whether the current user may name this thread (root sender or moderator). */
export function canNameThread(room: Room, rootEventId: string): boolean {
    const me = matrixClient?.getUserId();
    if (!me) return false;
    return threadNamerAllowed(room, rootEventId)(me);
}

/**
 * Name a thread, or clear its name with an empty string. Encrypted in an
 * encrypted room; `ensureThreadNamePushRule` keeps that from notifying anyone.
 */
export async function setThreadName(
    room: Room,
    rootEventId: string,
    name: string,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const client = matrixClient;
    const content = buildThreadNameContent(rootEventId, name);
    const txnId = client.makeTxnId();
    try {
        const { event_id } = await client.sendEvent(
            room.roomId,
            THREAD_NAME_EVENT_TYPE as never,
            content as never,
            txnId,
        );
        markThreadName(room, rootEventId, parseThreadName(content), event_id);
        notifyThreadNames();
    } catch (err) {
        // The dialog reports this; the failed echo never renders, so nothing
        // else would ever clear it from the pending list.
        const echo = room
            .getPendingEvents()
            .find((e) => e.getTxnId() === txnId);
        if (echo) client.cancelPendingEvent(echo);
        throw err;
    }
}

/**
 * Register (best-effort) the push rule that keeps an encrypted rename from
 * notifying (see buildThreadNamePushRule). Left alone once present, so a user
 * who turned it off stays that way.
 */
export async function ensureThreadNamePushRule(): Promise<void> {
    if (!matrixClient) return;
    const rule = buildThreadNamePushRule();
    const overrides = matrixClient.pushRules?.global?.override ?? [];
    if (overrides.some((r) => r.rule_id === rule.ruleId)) return;
    try {
        await matrixClient.addPushRule(
            "global",
            rule.kind as never,
            rule.ruleId,
            rule.body as never,
        );
    } catch {
        // A transient failure: renames just notify until the next start.
    }
}

/**
 * Fires when a thread's name changes in any room (ours, another member's, or
 * a first load landing). Live naming events from senders who may not name the
 * thread are ignored; redacting the naming event behind a name drops it.
 */
export function onThreadNameChange(callback: () => void): () => void {
    threadNameListeners.add(callback);
    const client = matrixClient;
    const onTimeline = (
        event: MatrixEvent,
        room: Room | undefined,
        toStartOfTimeline: boolean | undefined,
        removed: boolean,
    ) => {
        // Back-paginated history is older than what we already resolved.
        if (!room || toStartOfTimeline || removed) return;
        if (event.getType() === "m.room.redaction") {
            const redacts =
                event.event.redacts ?? event.getContent()?.redacts ?? null;
            if (!redacts) return;
            for (const [key, entry] of threadNames) {
                if (entry.eventId === redacts) {
                    // Refetch: the next-newest naming event takes over.
                    markRedactedThreadName(redacts);
                    threadNames.delete(key);
                    callback();
                }
            }
            return;
        }
        const rootEventId = threadNameTarget(event.getWireContent());
        if (!rootEventId) return;
        if (!threadNamerAllowed(room, rootEventId)(event.getSender() ?? ""))
            return;
        markThreadName(
            room,
            rootEventId,
            threadNames.get(threadNameKey(room.roomId, rootEventId))?.name ??
                null,
            event.getId() ?? null,
        );
        void client
            ?.decryptEventIfNeeded(event)
            .then(() => applyThreadNameEvent(event))
            .catch(() => {});
    };
    client?.on(RoomEvent.Timeline, onTimeline as never);
    client?.on(
        MatrixEventEvent.Decrypted as never,
        applyThreadNameEvent as never,
    );
    return () => {
        threadNameListeners.delete(callback);
        client?.off(RoomEvent.Timeline, onTimeline as never);
        client?.off(
            MatrixEventEvent.Decrypted as never,
            applyThreadNameEvent as never,
        );
    };
}

/**
 * Read receipts the server confirmed, keyed by roomId (or roomId|threadId for a
 * thread), value = event id. Only these (and the server's own real receipt)
 * short-circuit the idempotence guards below: the SDK's synthetic local-echo
 * receipt is added before the HTTP call and stays if the call rejects.
 */
const confirmedReceipts = new Map<string, string>();
/** Receipts still in flight, same keys. Dedupes concurrent sends and the re-entrant
 *  receipt-listener calls the SDK makes synchronously, without waiting for the server. */
const inFlightReceipts = new Map<string, string>();
const readReceiptConfirmedListeners = new Set<(roomId: string) => void>();
/**
 * Per-room read marks (see localRead.ts). Recorded when a receipt goes out, with
 * the server's unread and highlight counts at that moment. getRoomUnreadInfo
 * ignores those counts while they are still the stale ones, because the server
 * only lowers them after the receipt lands and a later sync reports it.
 */
const localReadMarks = new Map<string, LocalReadMark>();
/**
 * Rooms whose "marked unread" flag we cleared locally before the account-data
 * PUT was echoed back. Cleared on success by the echo, and on failure by the
 * rollback in clearMarkedUnread. Without it, the flag stays set for the whole
 * round-trip after the user has already read the room.
 */
const locallyClearedUnread = new Set<string>();
/** Local listeners for changes that do not come through an SDK event (the
 *  optimistic clear and its rollback). Subscribed via onMarkedUnreadChange. */
const localUnreadListeners = new Set<(roomId: string) => void>();

function notifyLocalUnreadChange(roomId: string): void {
    for (const listener of localUnreadListeners) listener(roomId);
}

/** Subscribe to room read receipts the server confirmed (or that were already
 *  confirmed when asked again). Used to clear the room's loud notifications. */
export function onReadReceiptConfirmed(
    callback: (roomId: string) => void,
): () => void {
    readReceiptConfirmedListeners.add(callback);
    return () => {
        readReceiptConfirmedListeners.delete(callback);
    };
}

function notifyReadReceiptConfirmed(roomId: string): void {
    for (const listener of readReceiptConfirmedListeners) listener(roomId);
}

/** True when `eventId` is already the confirmed or in-flight receipt for `key`,
 *  or the server's own (non-synthetic) receipt already points at it. */
function receiptAlreadySent(
    key: string,
    eventId: string,
    serverReadUpTo: string | null,
): boolean {
    return (
        serverReadUpTo === eventId ||
        confirmedReceipts.get(key) === eventId ||
        inFlightReceipts.get(key) === eventId
    );
}

/**
 * Send a THREADED read receipt for a thread, clearing only that thread's unread
 * (⚑6). The SDK reads the thread id from the event and scopes the receipt to it
 * (unthreaded defaults false; threadSupport is on). Deliberately does NOT call
 * setRoomReadMarkers — the main receipt never moves, so main-timeline unread
 * stays independent of thread unread. Once the main timeline and every other
 * thread are read, it records a local read mark so the server's folded room
 * count (main + all threads) stops showing, and confirms the receipt so loud
 * notifications for the room clear.
 * Resolves true when it cleared stale local counts without sending (see
 * clearReadThreadCounts), so the caller can bump unreadTick.
 */
export async function markThreadRead(
    room: Room,
    threadId: string,
): Promise<boolean> {
    if (!matrixClient) return false;
    const thread = room.getThread(threadId);
    if (!thread) return false;
    const latest = thread.replyToEvent ?? thread.rootEvent;
    if (!latest) return false;
    // Idempotence guard: sendReadReceipt SYNCHRONOUSLY synthesizes a local
    // receipt and fires every receipt listener (bumpUnreadTick + notification
    // clearing) before the HTTP call. Re-sending for an already-read latest
    // event turns any reactive caller into an infinite receipt loop
    // (effect_update_depth_exceeded, froze the whole ThreadPanel) and spams
    // the server. The in-flight marker is set before the SDK call, so this
    // trips on the re-entrant call; a rejected send is not recorded as read.
    const ownUserId = matrixClient.getUserId();
    const key = `${room.roomId}|${threadId}`;
    const eventId = latest.getId();
    if (
        ownUserId &&
        eventId &&
        receiptAlreadySent(
            key,
            eventId,
            thread.getEventReadUpTo(ownUserId, true),
        )
    ) {
        if (inFlightReceipts.get(key) !== eventId)
            notifyReadReceiptConfirmed(room.roomId);
        // Read earlier (another device, before a reload) while the folded
        // room count is still the stale one: suppress it now too.
        let marked = false;
        if (
            ownUserId &&
            !localReadMarks.has(room.roomId) &&
            roomReadAfterThread(room, ownUserId, threadId)
        ) {
            const total = getUnreadCount(room);
            const highlight = getHighlightCount(room);
            if (total + highlight > 0) {
                localReadMarks.set(room.roomId, {
                    total,
                    highlight,
                    ts: latest.getTs(),
                });
                marked = true;
            }
        }
        return clearReadThreadCounts(room) || marked;
    }
    const receiptType = receiptTypeForSetting(
        receiptsPrivateFor(room.roomId),
    ) as ReceiptType;
    // Only when every context is read does the server's folded room count
    // stop meaning anything unread: then mark the room read, exactly as
    // sendReadReceipt does, so the stale count is suppressed meanwhile.
    let mark: LocalReadMark | null = null;
    if (ownUserId && roomReadAfterThread(room, ownUserId, threadId)) {
        const total = getUnreadCount(room);
        const highlight = getHighlightCount(room);
        if (total + highlight > 0) {
            mark = { total, highlight, ts: latest.getTs() };
            localReadMarks.set(room.roomId, mark);
        }
    }
    if (eventId) inFlightReceipts.set(key, eventId);
    try {
        await matrixClient.sendReadReceipt(latest, receiptType);
        if (eventId) confirmedReceipts.set(key, eventId);
    } catch (err) {
        // The receipt never reached the server: drop the mark we set.
        if (mark && localReadMarks.get(room.roomId) === mark) {
            localReadMarks.delete(room.roomId);
            notifyLocalUnreadChange(room.roomId);
        }
        throw err;
    } finally {
        if (inFlightReceipts.get(key) === eventId) inFlightReceipts.delete(key);
    }
    notifyReadReceiptConfirmed(room.roomId);
    return false;
}

/**
 * Whether the main timeline and every thread other than `threadId` are read,
 * so a threaded receipt on `threadId` leaves nothing unread behind the folded
 * server count. No main notification event counts as read; a thread with no
 * latest event counts as read.
 */
function roomReadAfterThread(
    room: Room,
    userId: string,
    threadId: string,
): boolean {
    const events = room.getLiveTimeline().getEvents();
    let newest: MatrixEvent | null = null;
    for (let i = events.length - 1; i >= 0; i--) {
        if (isNotificationEvent(events[i])) {
            newest = events[i];
            break;
        }
    }
    const mainRead = !newest || receiptCoversRoomEvent(room, userId, newest);
    const otherThreadsRead = room
        .getThreads()
        .filter((other) => other.id !== threadId)
        .map((other) => {
            const id = (other.replyToEvent ?? other.rootEvent)?.getId();
            return !id || other.hasUserReadEvent(userId, id);
        });
    return shouldMarkRoomReadAfterThread({ mainRead, otherThreadsRead });
}

/**
 * Zero the local unread counts of every thread whose latest reply our own
 * receipt already covers. Returns whether any count changed, so the caller
 * can bump unreadTick (the SDK's UnreadNotifications emit is not observed).
 *
 * The SDK never lowers a thread's Total count on a receipt: with classic sync
 * the next response carries fresh server counts, but sliding sync sends no
 * per-thread counts at all, so the only source is the client-side bump on
 * decryption (fixNotificationCountOnDecryption) and the dot stayed until a
 * reload. Harmless under classic sync: the server agrees on the next sync.
 */
export function clearReadThreadCounts(room: Room): boolean {
    const userId = matrixClient?.getUserId();
    if (!userId) return false;
    let changed = false;
    for (const thread of room.getThreads()) {
        const total = room.getThreadUnreadNotificationCount(
            thread.id,
            NotificationCountType.Total,
        );
        const highlight = room.getThreadUnreadNotificationCount(
            thread.id,
            NotificationCountType.Highlight,
        );
        if (!total && !highlight) continue;
        const latest = thread.replyToEvent ?? thread.rootEvent;
        const latestId = latest?.getId();
        if (!latestId || !thread.hasUserReadEvent(userId, latestId)) continue;
        room.setThreadUnreadNotificationCount(
            thread.id,
            NotificationCountType.Total,
            0,
        );
        room.setThreadUnreadNotificationCount(
            thread.id,
            NotificationCountType.Highlight,
            0,
        );
        changed = true;
    }
    return changed;
}

/** Share a static location as an m.location event (MSC3488). */
export async function sendLocation(
    roomId: string,
    loc: { lat: number; lon: number; description?: string },
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    await matrixClient.sendMessage(roomId, buildLocationContent(loc) as never);
}

// ── Live location (beacons, MSC3672) ─────────────────────────────────────────

/** Start a live-location beacon (m.beacon_info state event, live:true). One per user per room. */
export async function startLiveBeacon(
    roomId: string,
    timeoutMs: number,
    description?: string,
): Promise<{ beaconInfoEventId: string }> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const res = await matrixClient.unstable_createLiveBeacon(
        roomId,
        ContentHelpers.makeBeaconInfoContent(timeoutMs, true, description),
    );
    return { beaconInfoEventId: res.event_id };
}

/** Stop our own live share by rewriting the beacon_info with live:false,
 *  preserving the original timeout/description. No-op ONLY when we neither have
 *  an own live beacon in room state NOR a `knownBeaconInfoId` from an active
 *  share (see below). `unstable_setLiveBeacon` targets the state_key = our
 *  user id, so it stops our beacon whether or not the `Beacon` model exists in
 *  currentState yet. */
export async function stopLiveBeacon(
    roomId: string,
    knownBeaconInfoId?: string | null,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const room = matrixClient.getRoom(roomId);
    const me = matrixClient.getUserId();
    if (!room || !me) return;
    const own = Array.from(room.currentState?.beacons?.values() ?? []).find(
        (b) => b.beaconInfoOwner === me && b.isLive,
    );
    // Distinguish "genuinely never shared here" (no-op is correct — don't
    // fabricate a spurious live:false) from "we DID start a share whose
    // beacon_info hasn't synced into currentState yet" (the race right after
    // startLiveBeacon resolves — we MUST still write live:false or the server
    // keeps broadcasting our last position until the beacon times out). A
    // known beacon_info id from the store proves the latter.
    if (!shouldWriteStopBeacon(!!own, knownBeaconInfoId)) return;
    const timeout = own?.beaconInfo?.timeout ?? 3600000;
    const description = own?.beaconInfo?.description;
    await matrixClient.unstable_setLiveBeacon(
        roomId,
        ContentHelpers.makeBeaconInfoContent(timeout, false, description),
    );
}

/** Post one m.beacon position update (m.reference to the beacon_info event). */
export async function sendLiveBeaconLocation(
    roomId: string,
    beaconInfoEventId: string,
    lat: number,
    lon: number,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const geoUri = `geo:${lat},${lon}`;
    await matrixClient.sendEvent(
        roomId,
        M_BEACON.name as never,
        ContentHelpers.makeBeaconContent(
            geoUri,
            Date.now(),
            beaconInfoEventId,
        ) as never,
    );
}

/** All Beacon models currently tracked in the room's state. */
export function getRoomBeacons(room: Room): Beacon[] {
    return Array.from(room.currentState?.beacons?.values() ?? []);
}

/** PL gate: may the current user send a beacon_info state event here? */
export function canShareLiveBeacon(room: Room): boolean {
    const me = matrixClient?.getUserId();
    if (!me) return false;
    return (
        room.currentState?.maySendStateEvent(M_BEACON_INFO.name, me) ?? false
    );
}

/** Subscribe to beacon lifecycle changes across all rooms. Calls monitorLiveness()
 *  on newly-seen beacons so expiry drives LivenessChange. Returns an unsubscribe. */
export function onBeaconUpdate(callback: () => void): () => void {
    if (!matrixClient) return () => {};
    const onNew = (_event: MatrixEvent, beacon: Beacon) => {
        beacon.monitorLiveness();
        callback();
    };
    const onAny = () => callback();
    matrixClient.on(BeaconEvent.New as never, onNew as never);
    matrixClient.on(BeaconEvent.Update as never, onAny as never);
    matrixClient.on(BeaconEvent.LivenessChange as never, onAny as never);
    matrixClient.on(BeaconEvent.LocationUpdate as never, onAny as never);
    matrixClient.on(BeaconEvent.Destroy as never, onAny as never);
    // BeaconEvent.New only fires for beacons seen AFTER subscribing. Sweep the
    // beacons already in room state (from initial sync) so their expiry drives
    // LivenessChange too — otherwise a pre-subscription share never expires.
    for (const room of matrixClient.getRooms()) {
        for (const beacon of room.currentState?.beacons?.values() ?? []) {
            beacon.monitorLiveness();
        }
    }
    return () => {
        matrixClient?.off(BeaconEvent.New as never, onNew as never);
        matrixClient?.off(BeaconEvent.Update as never, onAny as never);
        matrixClient?.off(BeaconEvent.LivenessChange as never, onAny as never);
        matrixClient?.off(BeaconEvent.LocationUpdate as never, onAny as never);
        matrixClient?.off(BeaconEvent.Destroy as never, onAny as never);
    };
}

/** Our own currently-live beacons across all joined rooms (for share auto-resume after reload). */
export function getOwnLiveBeacons(): {
    roomId: string;
    beaconInfoEventId: string;
    expiresAt: number;
}[] {
    if (!matrixClient) return [];
    const me = matrixClient.getUserId();
    if (!me) return [];
    const out: {
        roomId: string;
        beaconInfoEventId: string;
        expiresAt: number;
    }[] = [];
    for (const room of matrixClient.getRooms()) {
        for (const b of room.currentState?.beacons?.values() ?? []) {
            if (b.beaconInfoOwner === me && b.isLive) {
                const info = b.beaconInfo;
                const timeout = info?.timeout ?? 0;
                const startTs = info?.timestamp ?? Date.now();
                out.push({
                    roomId: room.roomId,
                    beaconInfoEventId: b.beaconInfoId,
                    expiresAt: startTs + timeout,
                });
            }
        }
    }
    return out;
}

export async function sendTextMessage(
    roomId: string,
    text: string,
): Promise<string> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    // Build the content directly (2-arg sendMessage) so an m.mentions key rides
    // along unconditionally — its presence disables the legacy body-scan push
    // rules on the receiver. A plain text send never carries intentional
    // mentions (those route through sendFormattedMessage), so it is always {}.
    return sendMaybeHidden(
        matrixClient,
        roomId,
        {
            msgtype: "m.text",
            body: text,
            "m.mentions": {},
        },
        hiddenSendOptions(matrixClient),
    );
}

/**
 * Options for a live (online) send: the "hidden" edit history mode as it is
 * now, and whether the client that started the send is still the current one.
 */
function hiddenSendOptions(client: MatrixClient, txnId?: string) {
    return {
        enabled: settingsState.editHistoryMode === "hidden",
        txnId,
        isCurrent: () => matrixClient === client,
    };
}

/**
 * Send a fully built composer/slash-command content object on the live path,
 * honouring the "hidden" edit history mode. Plugin transforms and encryption are the
 * caller's and the SDK's, as for any send.
 */
export async function sendComposerContent(
    roomId: string,
    content: Record<string, unknown>,
): Promise<string> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    return sendMaybeHidden(
        matrixClient,
        roomId,
        content,
        hiddenSendOptions(matrixClient),
    );
}

/**
 * Resolve the thread root event id for a quick-reply routing decision. Returns
 * the root id if the event is in a thread, otherwise null. Best-effort: event
 * lookup errors are swallowed and treated as no thread.
 */
export async function resolveQuickReplyThreadRoot(
    roomId: string,
    eventId: string,
): Promise<string | null> {
    try {
        const room = matrixClient?.getRoom(roomId);
        let ev = room ? findEventById(room, eventId) : null;
        if (!ev) {
            // An edit never moves a message into or out of a thread, and a
            // jump waits for this answer.
            ev = await fetchSingleEvent(roomId, eventId, {
                newestEdit: "later",
            });
        }
        if (!ev) return null;
        const wireContent = ev.getWireContent();
        const relatesTo =
            wireContent?.["m.relates_to"] ?? ev.getContent()["m.relates_to"];
        return threadRootForQuickReply(relatesTo);
    } catch {
        return null;
    }
}

/**
 * Send a notification quick-reply (from a background action). With an
 * eventId it is a real reply to that message (m.in_reply_to), kept in its
 * thread when the message is in one; lookup errors fall back to a plain
 * message in the main timeline. Returns the thread root id if a thread reply
 * was sent.
 */
export async function sendNotificationQuickReply(
    roomId: string,
    text: string,
    eventId?: string | null,
): Promise<{ threadRootId: string | null }> {
    let replyTo: NotificationReplyTarget | null = null;
    if (eventId) {
        try {
            const room = matrixClient?.getRoom(roomId);
            const ev =
                (room ? findEventById(room, eventId) : null) ??
                (await fetchSingleEvent(roomId, eventId));
            replyTo = {
                eventId,
                senderId: ev?.getSender() ?? null,
                relatesTo:
                    ev?.getWireContent()?.["m.relates_to"] ??
                    ev?.getContent()["m.relates_to"],
            };
        } catch {
            replyTo = { eventId };
        }
    }
    const threadRootId = replyTo ? threadRootOf(replyTo.relatesTo) : null;

    // Same content the composer builds, but sent through sendOutboxMessage:
    // on failure it cancels the NOT_SENT local echo this send created. A
    // leftover echo would show a phantom failed message next to the restored
    // draft and block every later send in the room ("Event blocked by other
    // events not yet sent").
    const { formattedBody, hasFormatting } = parseMarkdown(text);
    const content = withUrlPreviewHints(
        buildNotificationReplyContent({
            text,
            formattedText: hasFormatting ? formattedBody : undefined,
            replyTo,
            ownUserId: matrixClient?.getUserId() ?? null,
            ping: settingsState.replyPingDefault,
        }),
    );
    await sendOutboxMessage(
        roomId,
        content,
        settingsState.editHistoryMode === "hidden",
    );

    return { threadRootId };
}

/**
 * Send a share (files + optional caption, or text-only) directly without
 * touching the composer's draft/queue/reply state. Bypasses the composer to
 * avoid leaking the user's unsent draft into a share send. Share captions are
 * always plain text (no markdown/mentions) — a share never pings.
 */
export async function sendShare(
    roomId: string,
    share: { caption: string; files: File[] },
    onStepSent?: (i: number) => void,
    signal?: AbortSignal,
): Promise<void> {
    const steps = planShareSend(share);

    for (let i = 0; i < steps.length; i++) {
        signal?.throwIfAborted();
        const step = steps[i];
        if (step.kind === "file") {
            await sendFile(
                roomId,
                step.file,
                step.caption ? { body: step.caption } : undefined,
                undefined,
                undefined,
                undefined,
                undefined,
                undefined,
                signal,
            );
        } else {
            await sendTextMessage(roomId, step.text);
        }
        onStepSent?.(i);
    }
}

export async function sendFormattedMessage(
    roomId: string,
    body: string,
    formattedBody: string,
    mentions?: { user_ids?: string[]; room?: boolean },
): Promise<string> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    return sendMaybeHidden(
        matrixClient,
        roomId,
        withUrlPreviewHints({
            msgtype: "m.text",
            body,
            format: "org.matrix.custom.html",
            formatted_body: formattedBody,
            "m.mentions": mentions ?? {},
        }),
        hiddenSendOptions(matrixClient),
    );
}

/**
 * Send a fully-built message content object for the offline outbox
 * (stores/outbox). 2-arg sendMessage form ONLY (the 3-arg overload treats a
 * $-prefixed string as a thread id — CLAUDE.md landmine). On failure the SDK
 * has synthesized a NOT_SENT local echo; cancel ONLY the one with our own
 * transaction id — never a concurrent file/thread/direct send's failed echo
 * (which would make that other message silently vanish).
 */
export async function sendOutboxMessage(
    roomId: string,
    content: Record<string, unknown>,
    // Live sends from the notification quick reply pass the "Hide edit
    // history" setting; the offline queue never does.
    hideHistory = false,
    // The outbox passes the same id on every retry, also after a restart, so
    // a send that reached the server without us hearing of it is not repeated.
    txnId?: string,
): Promise<string> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const client = matrixClient;
    if (txnId) {
        // An earlier try may have arrived through sync already. Sending again
        // would leave a local echo that nothing resolves.
        const room = client.getRoom(roomId);
        const delivered = room
            ? liveChainEvents(room).find(
                  (e) =>
                      e.getUnsigned().transaction_id === txnId &&
                      !isLocalEchoId(e.getId()),
              )
            : undefined;
        if (delivered) return delivered.getId()!;
    }
    const ownTxnId = txnId ?? client.makeTxnId();
    try {
        return await sendMaybeHidden(client, roomId, content, {
            enabled: hideHistory,
            txnId: ownTxnId,
            isCurrent: () => matrixClient === client,
        });
    } catch (err) {
        const room = client.getRoom(roomId);
        const echo = room
            ?.getPendingEvents()
            .find(
                (e) =>
                    e.status === EventStatus.NOT_SENT &&
                    e.getTxnId() === ownTxnId,
            );
        if (echo) {
            forgetHiddenSend(echo);
            client.cancelPendingEvent(echo);
            // The SDK keeps a cancelled echo's transaction id, and refuses a
            // new send with it ("known txnId").
            (
                room as unknown as { txnToEvent: Map<string, MatrixEvent> }
            ).txnToEvent.delete(ownTxnId);
        }
        throw err;
    }
}

/**
 * Send an `m.emote` ("/me") message. Mirrors sendFormattedMessage but with the
 * emote msgtype; formatted_body + m.mentions ride along when present so markdown
 * and mentions still work inside an emote.
 */
export async function sendEmote(
    roomId: string,
    body: string,
    formattedBody?: string,
    mentions?: { user_ids?: string[]; room?: boolean },
    thread?: { rootEventId: string },
): Promise<string> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const content: Record<string, unknown> = withUrlPreviewHints(
        hideThemeCodes({
            msgtype: "m.emote",
            body,
            ...(formattedBody
                ? {
                      format: "org.matrix.custom.html",
                      formatted_body: formattedBody,
                  }
                : {}),
            "m.mentions": mentions ?? {},
        }),
    );
    const finalContent = thread
        ? withThreadRelation(
              content,
              threadRelationParams(roomId, thread.rootEventId),
          )
        : content;
    const res = await matrixClient.sendMessage(roomId, finalContent as never);
    return res.event_id;
}

/** Forward a message or sticker as a fresh event in another joined room. */
export async function forwardMessage(
    roomId: string,
    event: MatrixEvent,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const eventType = event.getType();
    if (eventType !== "m.room.message" && eventType !== "m.sticker") {
        throw new Error(t("client.thisEventTypeCannotBeForwarded"));
    }
    // MSC4553: attribution plus a copy of the original. Forwards are never
    // edited, so a forward's own pre-edit content is the one to copy.
    const original = event.getOriginalContent();
    const isForward = readForward(original, eventType) !== null;
    const sourceRoomId = event.getRoomId();
    const sourceRoom = sourceRoomId ? matrixClient.getRoom(sourceRoomId) : null;
    // A DM's name is the other person's; it should not travel with the
    // message, and neither should its avatar.
    const shareRoomName =
        !!sourceRoom && !getDirectRoomIds().has(sourceRoom.roomId);
    const content = buildForwardContent(
        {
            type: eventType,
            content: isForward ? original : displayContent(event),
            originalContent: original,
            eventId: event.getId()?.startsWith("$") ? event.getId() : undefined,
            roomId: sourceRoomId,
            roomName: shareRoomName
                ? getRoomDisplayName(sourceRoom!)
                : undefined,
            roomAvatarUrl: shareRoomName
                ? (sourceRoom!.getMxcAvatarUrl() ?? undefined)
                : undefined,
            sender: event.getSender(),
            ts: event.getTs() || undefined,
        },
        {
            displayName: (userId) =>
                sourceRoom ? getMemberName(sourceRoom, userId) : undefined,
            via: (id) => {
                const servers = roomViaServers(matrixClient?.getRoom(id));
                const own = id.split(":").slice(1).join(":");
                return own ? [...servers, own] : servers;
            },
        },
    );
    await matrixClient.sendEvent(roomId, eventType as never, content as never);
}

/**
 * Base URL of the homeserver this session is on, or null when signed out.
 * Exposed so the UI can tell homeserver-proxied media (safe to load: the
 * server already knows about the message) apart from third-party media.
 */
export function getHomeserverBaseUrl(): string | null {
    return matrixClient?.getHomeserverUrl() ?? null;
}
/** Register the service worker and send it the current auth credentials. */
// The most recent SET_AUTH payload, so the one-time `controllerchange` listener
// re-hands the CURRENT account's token to a newly-activated worker (first
// install / SW update) — a just-activated worker starts tokenless. Updated by
// initServiceWorker and updateServiceWorkerAuth on every account change.
let latestSwAuthMessage: Record<string, unknown> | null = null;
let swMediaListenersAttached = false;

function attachSwMediaListeners(): void {
    if (swMediaListenersAttached || !("serviceWorker" in navigator)) return;
    swMediaListenersAttached = true;
    // A new controller took over (first install / SW update) — hand it the token
    // so its media auth works; a just-activated worker starts tokenless.
    navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (latestSwAuthMessage)
            navigator.serviceWorker.controller?.postMessage(
                latestSwAuthMessage,
            );
        probeSwMediaAuth();
    });
    navigator.serviceWorker.addEventListener("message", (e) => {
        const data = e.data as {
            type?: string;
            hasToken?: boolean;
            activated?: boolean;
        } | null;
        if (data?.type === "MEDIA_AUTH_READY") {
            if (!swMediaAuth.ready)
                logSync("service worker: media auth ready (broadcast)");
            markSwMediaReady();
        } else if (data?.type === "MEDIA_AUTH_STATUS") {
            clearTimeout(swStatusTimer);
            logSync(
                `service worker: controls page, token ${data.hasToken ? "present" : "MISSING"}, activated ${!!data.activated}`,
            );
            if (data.hasToken) markSwMediaReady();
        }
    });
}

let swStatusTimer: ReturnType<typeof setTimeout> | undefined;

/**
 * Ask the controlling worker whether it can add the token to media requests,
 * and record the answer in the debug log. Until it says yes, media is fetched
 * directly (see swMediaAuth), so this also decides when <img>s may go through
 * the worker again.
 */
function probeSwMediaAuth(): void {
    const controller = navigator.serviceWorker.controller;
    if (!controller) {
        logSync("service worker: page NOT controlled, media fetched directly");
        return;
    }
    clearTimeout(swStatusTimer);
    swStatusTimer = setTimeout(
        () => logSync("service worker: no reply to media status"),
        5000,
    );
    controller.postMessage({ type: "GET_MEDIA_AUTH_STATUS" });
}

export async function initServiceWorker(): Promise<void> {
    // Heal broken authenticated media WITHOUT the SW (a hard reload leaves the
    // page uncontrolled, so the SW can't help) by re-fetching with the token as
    // a blob. Idempotent; install it regardless of SW support.
    installMediaHealer();
    if (!("serviceWorker" in navigator) || !matrixClient) return;
    const token = matrixClient.getAccessToken();
    const hsUrl = matrixClient.getHomeserverUrl();
    // The worker needs to know WHICH device it is before it can read the
    // active-session heartbeat and decide whether to stay quiet. Captured here,
    // alongside the token, rather than after the awaits below: a logout racing
    // registration would null out `matrixClient` and the throw would be
    // swallowed by the catch, leaving the worker with no auth at all. Reading
    // both up front also guarantees the identity matches the token we send.
    const uid = matrixClient.getUserId() ?? undefined;
    const devId = matrixClient.getDeviceId() ?? undefined;
    if (!token || !hsUrl) return;
    const account = getActiveAccount();
    const sameAccount = account && account.userId === uid ? account : null;
    // Plain copies only: the account record is a Svelte $state proxy, which
    // postMessage cannot structured-clone (DataCloneError).
    const authMsg = {
        type: "SET_AUTH",
        accessToken: token,
        homeserverUrl: hsUrl,
        userId: uid,
        deviceId: devId,
        oauth: plainOauth(sameAccount?.oauth),
        accessTokenExpiresAt: plainExpiresAt(sameAccount?.accessTokenExpiresAt),
        slidingSync: uid ? isSlidingSyncEnabled(uid) : false,
    };
    const notifMsg = {
        type: "SET_NOTIF_PRIVACY",
        hideBody: notificationBodyHidden(),
    };
    // The per-account private-read-receipts mirror is NOT posted here: this
    // runs before AppShell's reloadAccountSettings(), so the value would be the
    // unscoped default and could land after AppShell's correct one (fail open).
    // AppShell posts it (updateServiceWorkerReceiptPrivacy) once settings load.
    latestSwAuthMessage = authMsg;
    attachSwMediaListeners();
    // A worker from an earlier load already controls the page and keeps its
    // stored token, so ask it now rather than only after registration, which
    // can fail or stall.
    if (navigator.serviceWorker.controller) probeSwMediaAuth();
    try {
        const reg = await navigator.serviceWorker.register("/sw.js", {
            scope: "/",
        });
        // Hand the token to whatever worker exists RIGHT NOW instead of awaiting
        // navigator.serviceWorker.ready first: `ready` blocks until install
        // finishes (which includes the shell precache), and authenticated <img>s
        // render meanwhile — the "broken images until a manual reload" report.
        // The SW's message handler is live from first evaluation, so an
        // installing worker records the token and uses it the moment it activates.
        const early = reg.installing || reg.waiting || reg.active;
        early?.postMessage(authMsg);
        early?.postMessage(notifMsg);
        // A worker restored from an earlier launch already controls us and
        // already has the token: ask now rather than after `ready`.
        probeSwMediaAuth();
        // Deliver again once fully active in case a later worker became the
        // controller, and — if it already controls us — flag media as ready even
        // if the broadcast was missed.
        const ready = await navigator.serviceWorker.ready;
        ready.active?.postMessage(authMsg);
        ready.active?.postMessage(notifMsg);
        // The worker answers in message order, after it has read its stored
        // token, so this sees the token just posted above.
        probeSwMediaAuth();
    } catch (e) {
        console.error("[SW] registration failed", e);
        logSync(`service worker: registration failed: ${describeSyncError(e)}`);
        // A controlling worker still holds the token even if registration failed.
        probeSwMediaAuth();
    }
}

/**
 * Send updated auth credentials to an already-registered service worker.
 * `accessToken` overrides the client's own: a refresh callback fires before
 * the SDK swaps its stored token in.
 */
export function updateServiceWorkerAuth(accessToken?: string): void {
    if (!matrixClient) return;
    const token = accessToken ?? matrixClient.getAccessToken();
    const hsUrl = matrixClient.getHomeserverUrl();
    if (!token || !hsUrl) return;
    const uid = matrixClient?.getUserId() ?? undefined;
    const account = getActiveAccount();
    const sameAccount = account && account.userId === uid ? account : null;
    // Plain copies only: see initServiceWorker (DataCloneError on $state proxies).
    const authMsg = {
        type: "SET_AUTH",
        accessToken: token,
        homeserverUrl: hsUrl,
        userId: uid,
        deviceId: matrixClient?.getDeviceId() ?? undefined,
        oauth: plainOauth(sameAccount?.oauth),
        accessTokenExpiresAt: plainExpiresAt(sameAccount?.accessTokenExpiresAt),
        slidingSync: uid ? isSlidingSyncEnabled(uid) : false,
    };
    // Keep the controllerchange re-post on the new account's token.
    latestSwAuthMessage = authMsg;
    navigator.serviceWorker.ready
        .then((reg) => {
            reg.active?.postMessage(authMsg);
            probeSwMediaAuth();
        })
        .catch(() => {});
}

/** Tell the service worker to forget the stored access token (on logout). */
export function clearServiceWorkerAuth(): void {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.ready
        .then((reg) => reg.active?.postMessage({ type: "CLEAR_AUTH" }))
        .catch(() => {});
}

/**
 * Ask the service worker to take its notifications down without touching its
 * stored credentials — the account-switch case, where the next account's boot
 * re-sends SET_AUTH and a CLEAR_AUTH in between would just race it.
 *
 * Synchronous and void-returning on purpose: this is registered as a
 * notification surface, and the registry can only isolate a SYNCHRONOUS throw.
 * A returned promise would sail past its try/catch, so the rejection is
 * swallowed here instead.
 */
export function clearServiceWorkerNotifications(): void {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.ready
        .then((reg) => reg.active?.postMessage({ type: "CLEAR_NOTIFICATIONS" }))
        .catch(() => {});
}

/**
 * Ask the service worker to take down its notifications of chats that have been
 * read, here or on another device. It asks the server which those are, and only
 * when it has notifications up.
 */
export function closeReadServiceWorkerNotifications(): void {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.ready
        .then((reg) =>
            reg.active?.postMessage({ type: "CLOSE_READ_NOTIFICATIONS" }),
        )
        .catch(() => {});
}

/**
 * Mirror the device-global "hide message text in notifications" setting into
 * the service worker. The SW has no localStorage, so it keeps its own copy in
 * IndexedDB; a push wake-up reads that copy.
 */
export function updateServiceWorkerNotificationPrivacy(hide: boolean): void {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.ready
        .then((reg) =>
            reg.active?.postMessage({
                type: "SET_NOTIF_PRIVACY",
                hideBody: hide,
            }),
        )
        .catch(() => {});
}

/**
 * Mirror the account's "Ring for incoming DM calls" setting into the service
 * worker, so a pushed DM call rings (or shows quietly) to match the app.
 */
export function updateServiceWorkerRingEnabled(enabled: boolean): void {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.ready
        .then((reg) =>
            reg.active?.postMessage({ type: "SET_RING_ENABLED", enabled }),
        )
        .catch(() => {});
}

/**
 * Mirror the per-user "private read receipts" setting into the service worker.
 * The SW has no localStorage, so it keeps its own copy in IndexedDB; a quick
 * mark-read action from a notification reads that copy to decide which receipt
 * type to send.
 */
export function updateServiceWorkerReceiptPrivacy(
    userId: string,
    isPrivate: boolean,
    rooms: Record<string, boolean> = {},
): void {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.ready
        .then((reg) =>
            reg.active?.postMessage({
                type: "SET_RECEIPT_PRIVACY",
                userId,
                private: isPrivate,
                rooms,
            }),
        )
        .catch(() => {});
}

export interface UrlPreview {
    title?: string;
    description?: string;
    imageUrl?: string;
    /** Intrinsic image dimensions (og:image:width/height), to reserve layout space. */
    imageWidth?: number;
    imageHeight?: number;
    videoUrl?: string;
    /** Poster frame for a video preview, shown before the video is loaded. */
    videoThumbnailUrl?: string;
    /** Intrinsic video dimensions (og:video:width/height), for poster aspect ratio. */
    videoWidth?: number;
    videoHeight?: number;
    siteName?: string;
    canonicalUrl?: string;
    /** MIME type or og:type returned by the homeserver preview (e.g. "video/mp4") */
    contentType?: string;
}

/** Returns the raw homeserver URL preview response object, useful for debugging. */
export async function getRawUrlPreview(
    url: string,
): Promise<Record<string, unknown> | null> {
    if (!matrixClient) return null;
    try {
        // matrix-js-sdk >=41.1 routes this through the authenticated media
        // endpoint (`/_matrix/client/v1/media/preview_url`) when the server
        // advertises Matrix 1.11, falling back to the legacy path otherwise.
        return (await matrixClient.getUrlPreview(url, Date.now())) as Record<
            string,
            unknown
        >;
    } catch (e) {
        return { error: String(e) };
    }
}

/**
 * The homeserver URL preview request, made the way matrix-js-sdk makes it
 * (client.ts getUrlPreview: v1.11 authenticated media path with the legacy
 * fallback, low priority, fragment stripped, timestamp bucketed to the
 * minute) but with an abort signal. The SDK method takes none and caches the
 * in-flight promise per URL, so a row that scrolled away could not cancel it.
 */
async function requestUrlPreview(
    client: MatrixClient,
    url: string,
    signal?: AbortSignal,
): Promise<Record<string, unknown>> {
    const parsed = new URL(url);
    parsed.hash = "";
    const ts = Math.floor(Date.now() / 60000) * 60000;
    const supportsNewEndpoint = await client.isVersionSupported("v1.11");
    return client.http.authedRequest<Record<string, unknown>>(
        Method.Get,
        supportsNewEndpoint ? "/media/preview_url" : "/preview_url",
        { url: parsed.toString(), ts: ts.toString() },
        undefined,
        {
            prefix: supportsNewEndpoint ? ClientPrefix.V1 : MediaPrefix.V3,
            priority: "low",
            abortSignal: signal,
        },
    );
}

/**
 * False when the homeserver has turned URL previews off with the spec v1.20
 * `m.preview_url` capability (`enabled: false`); the request would only be
 * refused. A missing capability or a failed capabilities read allows them.
 * The SDK caches the capabilities response, so this costs no request per link.
 */
async function urlPreviewsAllowed(client: MatrixClient): Promise<boolean> {
    try {
        const caps = (await client.getCapabilities()) as Record<
            string,
            unknown
        >;
        return !isUrlPreviewDisabled(caps);
    } catch {
        return true;
    }
}

export async function getUrlPreview(
    url: string,
    signal?: AbortSignal,
): Promise<UrlPreview | null> {
    if (!matrixClient) return null;
    try {
        if (!(await urlPreviewsAllowed(matrixClient))) return null;
        const data = await requestUrlPreview(matrixClient, url, signal);
        const ogImage = data["og:image"] as string | undefined;
        // Only surface homeserver-rehosted (mxc://) preview media. A raw non-mxc
        // og:image/og:video is attacker-chosen and would point an <img>/<video> at
        // an off-homeserver host zero-click (SEC-M1 sub-case b), so drop it — the
        // homeserver preview text/card still renders.
        const imageUrl = isMxcPreviewMedia(ogImage)
            ? (mxcToHttp(ogImage) ?? undefined)
            : undefined;
        const rawVideo = (data["og:video:secure_url"] ??
            data["og:video:url"] ??
            data["og:video"]) as string | undefined;
        const videoUrl = isMxcPreviewMedia(rawVideo)
            ? (mxcToHttp(rawVideo) ?? undefined)
            : undefined;
        // Poster for the video: an explicit og:image, or nothing. We do NOT
        // fall back to thumbnailing the video's own mxc — continuwuity answers
        // /media/thumbnail for a video with the ORIGINAL file (200 video/mp4),
        // so the <img>/poster would download the whole video and the element's
        // onerror fires far too late to prevent it. With no poster the preview
        // draws one from the start of the file (videoFrameUrl).
        const videoThumbnailUrl = videoUrl ? imageUrl : undefined;
        const parseDim = (v: unknown): number | undefined => {
            const n = Number(v);
            return Number.isFinite(n) && n > 0 ? n : undefined;
        };
        return {
            title: data["og:title"] as string | undefined,
            description: data["og:description"] as string | undefined,
            imageUrl,
            imageWidth: parseDim(data["og:image:width"]),
            imageHeight: parseDim(data["og:image:height"]),
            videoUrl,
            videoThumbnailUrl,
            videoWidth: parseDim(data["og:video:width"]),
            videoHeight: parseDim(data["og:video:height"]),
            siteName: data["og:site_name"] as string | undefined,
            // Some previews return an empty og:url, and a hostile page can set
            // a non-web one: both fall back to the source URL (http/https only).
            canonicalUrl: safePreviewCanonicalUrl(data["og:url"]) ?? url,
            contentType: data["og:type"] as string | undefined,
        };
    } catch (err) {
        // An aborted request is the caller giving up, not a failed preview:
        // let the abort reach the caller so it is not remembered as a miss.
        if (signal?.aborted) throw err;
        return null;
    }
}

export function getOwnUserId(): string | null {
    return matrixClient?.getUserId() ?? null;
}

/** Encrypted events whose push actions were re-evaluated on their cleartext. */
const pushActionsRecomputed = new WeakSet<MatrixEvent>();

/**
 * Does this event personally concern the user — a mention, a reply to them,
 * @room, or a keyword — and so warrant the timeline highlight?
 *
 * Named for the `highlight` push tweak it reads, NOT for sound: the previous
 * name (`isLoudEvent`) invited exactly the conflation that highlighted every
 * message in a DM, where the default rule sets sound but no highlight.
 */
export function isHighlightEvent(event: MatrixEvent): boolean {
    if (!matrixClient) return false;
    if (event.getSender() === matrixClient.getUserId()) return false;
    try {
        // Push actions are cached on the event, and the SDK caches them while
        // it is still ciphertext (sync's unread-count pass). Its own
        // recompute-on-decrypt (fixNotificationCountOnDecryption) skips events
        // the user has already READ, so a mention you'd seen lost its highlight
        // the moment the timeline was rebuilt (room re-entry, reset, reload):
        // issue #39. Recompute once per event, after it has cleartext.
        if (event.isEncrypted()) {
            if (!event.getClearContent()) return false;
            if (!pushActionsRecomputed.has(event)) {
                pushActionsRecomputed.add(event);
                const actions = matrixClient.getPushActionsForEvent(
                    event,
                    true,
                );
                return !!(actions?.notify && isHighlightAction(actions));
            }
        }
        const actions = matrixClient.getPushActionsForEvent(event);
        return !!(actions?.notify && isHighlightAction(actions));
    } catch {
        return false;
    }
}

export async function fetchServerNotifications(
    limit = 50,
    from?: string,
): Promise<ServerNotificationResult> {
    if (!matrixClient)
        return { status: "error", error: new Error(t("client.notConnected")) };
    return fetchServerNotificationsForClient(matrixClient, limit, from);
}

// ── Own profile ────────────────────────────────────────────────────────────
// The footer, account switcher and pickers show the global profile as the
// server reports it (GET /profile), the same source as Account settings. The
// SDK's User is filled from whichever room's member event was read last, so a
// room whose member event is stale (a server that did not copy a profile
// change into every room) could pin an old avatar there. The User is only the
// fallback until the first profile fetch answers.

interface OwnServerProfile {
    userId: string;
    displayName: string | null;
    avatarMxc: string | null;
    /** When the fetch that produced this was started (ms). */
    fetchedAt: number;
}

let ownServerProfile: OwnServerProfile | null = null;

function storeOwnServerProfile(profile: OwnServerProfile): void {
    ownServerProfile = profile;
    for (const cb of roomUpdateSubscribers) cb();
}

/** The cached server profile, only when it belongs to the active account. */
function currentOwnServerProfile(): OwnServerProfile | null {
    const userId = matrixClient?.getUserId();
    return userId && ownServerProfile?.userId === userId
        ? ownServerProfile
        : null;
}

export function getOwnAvatarUrl(): string | null {
    return mxcToHttp(getOwnAvatarMxc());
}

export function getOwnDisplayName(): string | null {
    const userId = matrixClient?.getUserId();
    if (!userId) return null;
    const profile = currentOwnServerProfile();
    if (profile) return profile.displayName;
    return matrixClient?.getUser(userId)?.displayName ?? null;
}

export function getOwnAvatarMxc(): string | null {
    const userId = matrixClient?.getUserId();
    if (!userId) return null;
    const profile = currentOwnServerProfile();
    if (profile) return profile.avatarMxc;
    return matrixClient?.getUser(userId)?.avatarUrl ?? null;
}

const OWN_PROFILE_REFETCH_DELAY_MS = 2_000;

/**
 * Keep the cached server profile current: when one of our own member events
 * arrives with an avatar or name that differs from it (a change made on
 * another device or client), fetch the profile again. Returns unsubscribe.
 */
export function watchOwnServerProfile(): () => void {
    const client = matrixClient;
    if (!client) return () => {};
    let timer: ReturnType<typeof setTimeout> | null = null;
    const onState = (ev: MatrixEvent) => {
        if (
            !ownMemberSuggestsProfileChange(
                {
                    type: ev.getType(),
                    stateKey: ev.getStateKey(),
                    ts: ev.getTs(),
                    content: ev.getContent(),
                },
                client.getUserId(),
                currentOwnServerProfile(),
            )
        )
            return;
        if (timer !== null) return;
        timer = setTimeout(() => {
            timer = null;
            if (matrixClient !== client) return;
            void fetchOwnProfile()
                .then((fresh) => {
                    if (!fresh.userId || matrixClient !== client) return;
                    updateAccountProfile(fresh.userId, {
                        displayName: fresh.displayName,
                        avatarUrl: mxcToHttp(fresh.avatarMxc, 64, 64),
                    });
                })
                .catch(() => {});
        }, OWN_PROFILE_REFETCH_DELAY_MS);
    };
    client.on(RoomStateEvent.Events, onState as never);
    return () => {
        client.off(RoomStateEvent.Events, onState as never);
        if (timer !== null) clearTimeout(timer);
        timer = null;
    };
}

/**
 * Fetch the logged-in user's profile fresh from the server. `userId` is the
 * account that was asked, captured BEFORE the await: an account switch during
 * the request must not let the caller file this profile under the successor
 * (audit CORE-02).
 */
export async function fetchOwnProfile(): Promise<{
    userId: string | null;
    displayName: string | null;
    avatarMxc: string | null;
}> {
    const userId = matrixClient?.getUserId() ?? null;
    if (!matrixClient || !userId) {
        return { userId: null, displayName: null, avatarMxc: null };
    }
    const client = matrixClient;
    const fetchedAt = Date.now();
    const profile = await client.getProfileInfo(userId);
    const result = {
        userId,
        displayName: profile.displayname ?? null,
        avatarMxc: profile.avatar_url ?? null,
    };
    if (matrixClient === client && client.getUserId() === userId) {
        storeOwnServerProfile({ ...result, fetchedAt });
    }
    return result;
}

/**
 * Anyone's global profile, for surfaces that have no room to read a member
 * from (a draft DM). Null fields when the server has none or refuses.
 */
export async function fetchUserProfile(userId: string): Promise<{
    displayName: string | null;
    avatarUrl: string | null;
    avatarMxc: string | null;
}> {
    if (!matrixClient)
        return { displayName: null, avatarUrl: null, avatarMxc: null };
    const profile = await matrixClient
        .getProfileInfo(userId)
        .catch(() => ({}) as { displayname?: string; avatar_url?: string });
    const avatarMxc = profile.avatar_url ?? null;
    return {
        displayName: profile.displayname ?? null,
        avatarUrl: mxcToHttp(avatarMxc, 96),
        avatarMxc,
    };
}

const PROFILE_REDACTION_WINDOW_MS = 30_000;
const PROFILE_REDACTION_CONCURRENCY = 4;

function snapshotOwnMemberEvent(
    room: Room,
    userId: string,
): OwnMemberSnapshot | null {
    const ev = room.currentState.getStateEvents("m.room.member", userId);
    const eventId = ev?.getId();
    if (!ev || !eventId) return null;
    const content = ev.getContent();
    return {
        roomId: room.roomId,
        eventId,
        sender: ev.getSender() ?? "",
        membership:
            typeof content?.membership === "string"
                ? content.membership
                : room.getMyMembership(),
        avatarUrl:
            typeof content?.avatar_url === "string" ? content.avatar_url : null,
        displayName:
            typeof content?.displayname === "string"
                ? content.displayname
                : null,
        redacted: ev.isRedacted(),
        canSendRedaction: room.currentState.maySendEvent(
            "m.room.redaction",
            userId,
        ),
    };
}

/**
 * Redact superseded `m.room.member` events across joined rooms after a global
 * display name or avatar change, waiting until each room's replacement member
 * event is confirmed in place so the current state event is never redacted.
 */
async function redactOldMemberEventsAfterGlobalChange(
    owner: ReturnType<typeof captureClient>,
    change: ProfileChange,
    applyChange: () => Promise<unknown>,
): Promise<void> {
    const client = ownedClientOrThrow(owner);
    const userId = client.getUserId();
    if (!userId) {
        await applyChange();
        return;
    }
    const snapshots = client
        .getRooms()
        .map((r) => snapshotOwnMemberEvent(r, userId))
        .filter((s): s is OwnMemberSnapshot => s !== null);
    const candidates = selectSupersededMemberCandidates(
        snapshots,
        userId,
        change,
    );
    if (candidates.size === 0) {
        await applyChange();
        return;
    }

    const queue: Array<{ roomId: string; eventId: string }> = [];
    let draining = false;
    let applied = false;
    let cleaned = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let offTeardown: (() => void) | null = null;

    const cleanup = () => {
        if (cleaned) return;
        cleaned = true;
        if (timer !== null) {
            clearTimeout(timer);
            timer = null;
        }
        client.off(RoomStateEvent.Events, onState as never);
        offTeardown?.();
        offTeardown = null;
    };

    const drain = async () => {
        if (draining) return;
        draining = true;
        try {
            while (queue.length > 0) {
                const batch = queue.splice(0, queue.length);
                await mapWithConcurrency(
                    batch,
                    PROFILE_REDACTION_CONCURRENCY,
                    async (item) => {
                        const live = ownedClient(owner);
                        if (!live) {
                            cleanup();
                            return;
                        }
                        await live
                            .redactEvent(item.roomId, item.eventId)
                            .catch(() => {});
                    },
                );
            }
        } finally {
            draining = false;
        }
    };

    const enqueueIfReplaced = (roomId: string, ev: MatrixEvent) => {
        const oldEventId = shouldRedactReplacedMember(
            candidates.get(roomId),
            {
                type: ev.getType(),
                stateKey: ev.getStateKey(),
                eventId: ev.getId(),
                membership:
                    typeof ev.getContent()?.membership === "string"
                        ? ev.getContent().membership
                        : null,
            },
            userId,
        );
        if (!oldEventId) return;
        candidates.delete(roomId);
        queue.push({ roomId, eventId: oldEventId });
        if (applied) {
            void drain();
            if (candidates.size === 0) cleanup();
        }
    };

    const onState = (ev: MatrixEvent) => {
        const rid = ev.getRoomId();
        if (rid && candidates.has(rid)) enqueueIfReplaced(rid, ev);
    };

    client.on(RoomStateEvent.Events, onState as never);
    offTeardown = onSessionTeardown(cleanup);

    try {
        await applyChange();
    } catch (err) {
        cleanup();
        throw err;
    }

    if (!ownedClient(owner)) {
        cleanup();
        return;
    }
    applied = true;
    for (const roomId of [...candidates.keys()]) {
        const room = client.getRoom(roomId);
        const ev = room?.currentState.getStateEvents("m.room.member", userId);
        if (ev) enqueueIfReplaced(roomId, ev);
    }
    if (queue.length > 0) void drain();
    if (candidates.size === 0) {
        cleanup();
    } else {
        timer = setTimeout(cleanup, PROFILE_REDACTION_WINDOW_MS);
    }
}

export async function setOwnDisplayName(name: string): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const owner = captureClient();
    const client = ownedClientOrThrow(owner);
    await redactOldMemberEventsAfterGlobalChange(
        owner,
        { kind: "displayname", next: name || null },
        () => client.setDisplayName(name),
    );
    const live = ownedClient(owner);
    const userId = live?.getUserId();
    const cached = currentOwnServerProfile();
    if (live && cached) {
        storeOwnServerProfile({
            ...cached,
            displayName: name || null,
            fetchedAt: Date.now(),
        });
    }
    if (userId) {
        updateAccountProfile(userId, { displayName: name.trim() || null });
    }
}

// ── Per-room and per-space nicknames ──────────────────────────────────────
// A room nickname is the `displayname` of the user's own m.room.member event in
// that room. An empty name resets it to the global profile display name.

/**
 * The user's own nickname in this room, or null when the room shows the global
 * name (no per-room displayname, or one equal to the global name).
 */
export function getOwnRoomNickname(roomId: string): string | null {
    const userId = matrixClient?.getUserId();
    const room = getRoom(roomId);
    if (!userId || !room) return null;
    const member = room.currentState.getStateEvents("m.room.member", userId);
    const name = member?.getContent()?.displayname;
    if (typeof name !== "string" || !name) return null;
    return name === getOwnDisplayName() ? null : name;
}

/** The displayname to write for a nickname: the trimmed name, or the global one when empty. */
async function resolveNicknameValue(
    owner: ReturnType<typeof captureClient>,
    name: string,
): Promise<string | null> {
    const trimmed = name.trim();
    if (trimmed) return trimmed;
    const client = ownedClientOrThrow(owner);
    const userId = client.getUserId();
    if (!userId) throw new Error(t("client.notLoggedIn"));
    const profile = await client.getProfileInfo(userId);
    ownedClientOrThrow(owner);
    return profile.displayname || null;
}

/** Write the user's own member event for one room with the given displayname. */
async function writeOwnRoomNickname(
    owner: ReturnType<typeof captureClient>,
    roomId: string,
    displayname: string | null,
): Promise<void> {
    const client = ownedClientOrThrow(owner);
    const userId = client.getUserId();
    if (!userId) throw new Error(t("client.notLoggedIn"));
    const room = getRoom(roomId);
    if (!room || room.getMyMembership() !== "join") {
        throw new Error(t("nicknameSection.notJoined"));
    }
    // Copy the current member content so avatar_url and any other fields survive.
    const current = room.currentState
        .getStateEvents("m.room.member", userId)
        ?.getContent();
    if ((current?.displayname ?? null) === displayname) return;
    const content: Record<string, unknown> = {
        ...(current ?? {}),
        membership: "join",
    };
    // Join-time fields describe the original join, not this profile change.
    delete content.reason;
    delete content.join_authorised_via_users_server;
    if (displayname) content.displayname = displayname;
    else delete content.displayname;
    const snap = snapshotOwnMemberEvent(room, userId);
    const oldEventId = snap
        ? selectSupersededMemberCandidates([snap], userId, {
              kind: "displayname",
              next: displayname,
          }).get(roomId)
        : undefined;
    const res = (await (client as any).sendStateEvent(
        roomId,
        "m.room.member",
        content,
        userId,
    )) as { event_id?: string } | undefined;
    ownedClientOrThrow(owner);
    if (oldEventId && res?.event_id && res.event_id !== oldEventId) {
        void client.redactEvent(roomId, oldEventId).catch(() => {});
    }
}

/** Set (or with an empty name, reset) the user's nickname in one room. */
export async function setOwnRoomNickname(
    roomId: string,
    name: string,
): Promise<void> {
    const owner = captureClient();
    const displayname = await resolveNicknameValue(owner, name);
    await writeOwnRoomNickname(owner, roomId, displayname);
}

/**
 * Set (or reset) the user's nickname on a space and on every joined room and
 * sub-space below it. Failures are collected rather than aborting the walk;
 * losing the client mid-walk still aborts.
 */
export async function setOwnSpaceNickname(
    spaceId: string,
    name: string,
): Promise<{ total: number; failed: string[] }> {
    const owner = captureClient();
    const displayname = await resolveNicknameValue(owner, name);
    const lookup = (roomId: string): NicknameWalkNode | null => {
        const room = getRoom(roomId);
        if (!room) return null;
        return {
            childIds: getSpaceChildIds(roomId),
            joined: room.getMyMembership() === "join",
        };
    };
    const targets = [spaceId, ...joinedSpaceDescendants(spaceId, lookup)];
    const failed: string[] = [];
    for (const roomId of targets) {
        ownedClientOrThrow(owner);
        try {
            await writeOwnRoomNickname(owner, roomId, displayname);
        } catch {
            // A lost client must abort the walk, not count as a failed room.
            ownedClientOrThrow(owner);
            failed.push(roomId);
        }
    }
    return { total: targets.length, failed };
}

/** Set (mxc URI) or clear (empty string) the logged-in user's avatar. */
export async function setOwnAvatarMxc(mxc: string): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const owner = captureClient();
    const client = ownedClientOrThrow(owner);
    await redactOldMemberEventsAfterGlobalChange(
        owner,
        { kind: "avatar", next: mxc || null },
        () => client.setAvatarUrl(mxc),
    );
    const live = ownedClient(owner);
    const userId = live?.getUserId();
    const cached = currentOwnServerProfile();
    if (live && cached) {
        storeOwnServerProfile({
            ...cached,
            avatarMxc: mxc || null,
            fetchedAt: Date.now(),
        });
    }
    if (userId) {
        updateAccountProfile(userId, {
            avatarUrl: mxcToHttp(mxc || null, 64, 64),
        });
    }
}

/**
 * The logged-in user's extended (MSC4133) profile, or null when the server
 * does not support extended profiles.
 */
export async function fetchOwnExtendedProfile(): Promise<Record<
    string,
    unknown
> | null> {
    const userId = matrixClient?.getUserId();
    return userId ? fetchExtendedProfile(userId) : null;
}

/** Any user's extended profile, or null when the server has no support. */
export async function fetchExtendedProfile(
    userId: string,
): Promise<Record<string, unknown> | null> {
    if (!matrixClient) return null;
    if (!(await matrixClient.doesServerSupportExtendedProfiles())) return null;
    return matrixClient.getExtendedProfile(userId);
}

/** An OpenID token for the logged-in user, for rich presence buttons that
 *  ask to prove who is clicking (MSC4544 `request_openid`). */
export async function fetchOpenIdToken(): Promise<unknown> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    return matrixClient.getOpenIdToken();
}

/** Set (value) or delete (null) one extended profile field. */
export async function setOwnProfileField(
    key: string,
    value: unknown | null,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    if (value === null) await matrixClient.deleteExtendedProfileProperty(key);
    else await matrixClient.setExtendedProfileProperty(key, value);
}

/**
 * A DELETE of one of our extended profile fields that can be sent while the
 * page is going away: the URL is worked out now (that needs awaits), and the
 * returned function sends it with no await as a keepalive fetch, which
 * outlives the page. Null when the server has no extended profiles. The send
 * does nothing once this client is gone (signed out, account switched).
 */
export async function prepareOwnProfileFieldDeleteOnUnload(
    key: string,
): Promise<(() => void) | null> {
    const client = matrixClient;
    const userId = client?.getUserId();
    if (!client || !userId) return null;
    if (!(await client.doesServerSupportExtendedProfiles())) return null;
    // Mirrors the SDK's own (private) choice of prefix.
    const prefix =
        (await client.isVersionSupported("v1.16")) ||
        (await client.doesServerSupportUnstableFeature(
            "uk.tcpip.msc4133.stable",
        ))
            ? "/_matrix/client/v3"
            : "/_matrix/client/unstable/uk.tcpip.msc4133";
    const url =
        `${client.getHomeserverUrl().replace(/\/+$/, "")}${prefix}/profile/` +
        `${encodeURIComponent(userId)}/${encodeURIComponent(key)}`;
    return () => {
        if (matrixClient !== client) return;
        const token = client.getAccessToken();
        if (!token) return;
        try {
            void fetch(url, {
                method: "DELETE",
                keepalive: true,
                headers: { Authorization: `Bearer ${token}` },
            }).catch(() => {});
        } catch {
            // Best effort: the next start's sweep clears what this misses.
        }
    };
}

// ── Server capabilities ────────────────────────────────────────────────────

export async function getServerVersions(): Promise<{
    versions: string[];
    unstableFeatures: Record<string, boolean>;
}> {
    if (!matrixClient) return { versions: [], unstableFeatures: {} };
    const r = await matrixClient.getVersions();
    return {
        versions: r.versions ?? [],
        unstableFeatures: r.unstable_features ?? {},
    };
}

export async function getServerCapabilities(): Promise<
    Record<string, Record<string, unknown>>
> {
    if (!matrixClient) return {};
    try {
        return (await matrixClient.getCapabilities()) as Record<
            string,
            Record<string, unknown>
        >;
    } catch {
        return {};
    }
}

/** Per-client cache of the server software. Only a successful read is cached. */
const serverSoftwareCache = new WeakMap<
    MatrixClient,
    { name: string; version: string }
>();

/**
 * The homeserver software and version from the unauthenticated federation
 * endpoint `/_matrix/federation/v1/version`. Many servers do not serve federation
 * on the client host, or block it by CORS, so every failure (404, CORS, timeout,
 * non-JSON, missing fields) resolves to null rather than throwing.
 */
export async function getServerSoftware(): Promise<{
    name: string;
    version: string;
} | null> {
    if (!matrixClient) return null;
    const owner = captureClient();
    const client = owner.client;
    const cached = serverSoftwareCache.get(client);
    if (cached) return cached;
    const base = client.getHomeserverUrl().replace(/\/+$/, "");
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
        const res = await fetch(`${base}/_matrix/federation/v1/version`, {
            signal: controller.signal,
            credentials: "omit",
        });
        if (!res.ok) return null;
        const body = (await res.json()) as {
            server?: { name?: unknown; version?: unknown };
        } | null;
        const name = body?.server?.name;
        if (typeof name !== "string" || !name.trim()) return null;
        const version = body?.server?.version;
        const result = {
            name: name.trim(),
            version: typeof version === "string" ? version.trim() : "",
        };
        if (ownedClient(owner)) serverSoftwareCache.set(client, result);
        return result;
    } catch {
        return null;
    } finally {
        clearTimeout(timer);
    }
}

/**
 * Upgrade a room to `version`. Creates a replacement room, tombstones this one,
 * and auto-joins the caller to the successor. Returns the new room id.
 * Thin wrapper over matrix-js-sdk `upgradeRoom`. `additionalCreators` (room
 * v12+ only) are normalized (self, duplicates and malformed ids dropped); an
 * empty list omits the field entirely.
 */
export async function upgradeRoomToVersion(
    roomId: string,
    version: string,
    additionalCreators: string[] = [],
): Promise<string> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const creators = normalizeAdditionalCreators(
        additionalCreators,
        matrixClient.getUserId(),
    );
    if (creators.length && !roomVersionHasImmutableCreators(version)) {
        throw new Error(t("client.creatorsNeedRoomV12"));
    }
    const { replacement_room } = await matrixClient.upgradeRoom(
        roomId,
        version,
        creators.length ? creators : undefined,
    );
    await inviteCreators(replacement_room, creators);
    return replacement_room;
}

/**
 * Invite a new room's extra creators: being named as one doesn't bring anybody
 * in. Not through createRoom's own `invite`, where one bad invite can fail the
 * request after the server has made the room. The room stands whatever happens
 * here, so the ones that fail are shown in a toast.
 */
async function inviteCreators(
    roomId: string,
    creators: readonly string[],
): Promise<void> {
    const failed: string[] = [];
    await Promise.all(
        creators.map((userId) =>
            inviteUser(roomId, userId).catch((err) => {
                console.warn("[room] couldn't invite a creator", err);
                failed.push(userId);
            }),
        ),
    );
    if (failed.length)
        showErrorToast(
            t("client.creatorsNotInvited", { users: failed.join(", ") }),
        );
}

/**
 * The homeserver's advertised room-version capability. `default` is the
 * recommended version ("" when unadvertised); `available` is the list of version
 * ids the server offers. Reuses getServerCapabilities (cached, try/catch → {}).
 */
export async function getRoomVersionCapability(): Promise<{
    default: string;
    available: string[];
}> {
    const caps = await getServerCapabilities();
    const cap = caps["m.room_versions"] as
        { default?: string; available?: Record<string, unknown> } | undefined;
    return {
        default: typeof cap?.default === "string" ? cap.default : "",
        available: cap?.available ? Object.keys(cap.available) : [],
    };
}

/**
 * Probe the homeserver's readiness for MatrixRTC group calling (the stack the
 * client actually uses). The legacy `/voip/turnServer` endpoint is NOT probed:
 * MatrixRTC never consults it, and its 404 is ambiguous (a conforming server
 * returns 200 with empty `uris` when TURN is simply unconfigured).
 *
 * - `rtcFoci`: the homeserver advertises at least one SFU, through
 *   `/rtc/transports` or the older `org.matrix.msc4143.rtc_foci` key in
 *   `.well-known/matrix/client` (the lookup the voice-join path uses).
 * - `delayedEvents`: delayed events, which let a crashed call's membership
 *   self-expire in ~8s instead of lingering up to ~4h. True when
 *   delayedEventsMode() finds a delayed-events API (stable `m.delayed_events`
 *   capability or the MSC4140 unstable flag / capability). Failures count as false.
 */
export async function probeCallingSupport(): Promise<{
    rtcFoci: boolean;
    delayedEvents: boolean;
}> {
    if (!matrixClient) return { rtcFoci: false, delayedEvents: false };
    const [rtcFoci, delayedEvents] = await Promise.all([
        configuredRtcFoci()
            .then((foci) => foci.length > 0)
            .catch(() => false),
        delayedEventsAdvertised(),
    ]);
    return { rtcFoci, delayedEvents };
}

/** Whether the homeserver offers delayed events by either API. Failures count as false. */
export async function delayedEventsAdvertised(): Promise<boolean> {
    return (await delayedEventsMode()) !== null;
}

/** Per-client cache of the delayed-events API. Only a successful read is
 *  cached: a failed /versions or /capabilities call is retried next time. */
const delayedEventsModeCache = new WeakMap<MatrixClient, DelayedEventsMode>();

/** Which delayed-events API this homeserver speaks (see pickDelayedEventsMode).
 *  `owner` pins the account (a widget driver passes its own). */
export async function delayedEventsMode(
    owner?: ClientOwnership<MatrixClient>,
): Promise<DelayedEventsMode> {
    if (!owner) {
        if (!matrixClient) return null;
        owner = captureClient();
    }
    const client = owner.client;
    const cached = delayedEventsModeCache.get(client);
    if (cached !== undefined) return cached;
    let mode: DelayedEventsMode;
    try {
        const [versions, caps] = await Promise.all([
            client.getVersions(),
            client.getCapabilities(),
        ]);
        mode = pickDelayedEventsMode(
            versions.unstable_features ?? {},
            caps as Record<string, Record<string, unknown>>,
        );
    } catch {
        return null;
    }
    if (!ownedClient(owner)) return null;
    delayedEventsModeCache.set(client, mode);
    return mode;
}

/** The server's maximum scheduled delay in ms (stable capability), if advertised. */
export async function delayedEventsMaxDelay(): Promise<number | undefined> {
    if (!matrixClient) return undefined;
    try {
        return maxDelayFromCaps(
            (await matrixClient.getCapabilities()) as Record<
                string,
                Record<string, unknown>
            >,
        );
    } catch {
        return undefined;
    }
}

/**
 * Send a delayed event in whichever API the server speaks; returns the delay
 * id. `stateKey` makes a delayed state event, `stickyDurationMs` a sticky one
 * (on the unstable path an unsupported server throws
 * UnsupportedStickyEventsEndpointError for the caller to fall back on).
 */
export async function sendDelayedRoomEvent(
    roomId: string,
    delayMs: number,
    type: string,
    content: Record<string, unknown>,
    opts: { stateKey?: string; stickyDurationMs?: number } = {},
    owner: ClientOwnership<MatrixClient> = captureClient(),
): Promise<string> {
    const mode = await delayedEventsMode(owner);
    const client = ownedClientOrThrow(owner);
    if (mode === "stable") {
        const body: Record<string, unknown> = { delay_ms: delayMs, content };
        if (opts.stateKey !== undefined) body.state_key = opts.stateKey;
        if (opts.stickyDurationMs !== undefined) {
            body.sticky_duration_ms = opts.stickyDurationMs;
        }
        const txnId = client.makeTxnId();
        const res = await client.http.authedRequest<{ delay_id: string }>(
            Method.Put,
            `/rooms/${encodeURIComponent(roomId)}/delayed_event/${encodeURIComponent(type)}/${encodeURIComponent(txnId)}`,
            undefined,
            body,
            { prefix: ClientPrefix.V3 },
        );
        return res.delay_id;
    }
    if (opts.stateKey !== undefined) {
        const res = await client._unstable_sendDelayedStateEvent(
            roomId,
            delayMs,
            type as never,
            content as never,
            opts.stateKey,
        );
        return res.delay_id;
    }
    if (opts.stickyDurationMs !== undefined) {
        const res = await client._unstable_sendStickyDelayedEvent(
            roomId,
            opts.stickyDurationMs,
            delayMs,
            null,
            type as never,
            content as never,
        );
        return res.delay_id;
    }
    const res = await client._unstable_sendDelayedEvent(
        roomId,
        delayMs,
        null,
        type as never,
        content as never,
    );
    return res.delay_id;
}

/** Cancel, send now or restart a delayed event in whichever API the server speaks. */
export async function updateDelayedEvent(
    delayId: string,
    action: "cancel" | "send" | "restart",
    owner: ClientOwnership<MatrixClient> = captureClient(),
): Promise<void> {
    const mode = await delayedEventsMode(owner);
    const client = ownedClientOrThrow(owner);
    if (mode === "stable") {
        await client.http.authedRequest(
            Method.Post,
            `/delayed_events/${encodeURIComponent(delayId)}/${action}`,
            undefined,
            undefined,
            { prefix: ClientPrefix.V1 },
        );
        return;
    }
    if (action === "cancel") {
        await client._unstable_cancelScheduledDelayedEvent(delayId);
    } else if (action === "send") {
        await client._unstable_sendScheduledDelayedEvent(delayId);
    } else {
        await client._unstable_restartScheduledDelayedEvent(delayId);
    }
}

/**
 * One delayed event by id (stable API). Null when the server has no such
 * event (404) or it is finalised. Any other failure throws, so a caller
 * refreshing a list never mistakes a network error for "gone".
 */
export async function getDelayedEvent(
    delayId: string,
): Promise<DelayedEventItem | null> {
    const owner = captureClient();
    let json: unknown;
    try {
        json = await ownedClientOrThrow(owner).http.authedRequest<unknown>(
            Method.Get,
            `/delayed_events/${encodeURIComponent(delayId)}`,
            undefined,
            undefined,
            { prefix: ClientPrefix.V1 },
        );
    } catch (e) {
        const err = e as { errcode?: unknown; httpStatus?: unknown };
        if (err.errcode === "M_NOT_FOUND" || err.httpStatus === 404) {
            return null;
        }
        throw e;
    }
    return stableDelayedItem(json);
}

// ── Scheduled send (MSC4140 delayed events) ────────────────────────────────

/**
 * Schedule a room message: the server holds it and sends it after `delayMs`.
 * Returns the delay id that lists, cancels or sends it early.
 *
 * The SDK sends delayed events as given, without encrypting them, so an
 * encrypted room's message is encrypted here first, with the room's current
 * outbound session, exactly as a normal send would. Members who join before it
 * goes out therefore can't read it (they never got that session's key).
 */
export async function scheduleRoomMessage(
    roomId: string,
    rawContent: Record<string, unknown>,
    delayMs: number,
): Promise<string> {
    const content = hideThemeCodes(rawContent);
    const owner = captureClient();
    const client = owner.client;
    const room = client.getRoom(roomId);
    const crypto = client.getCrypto();
    let type = "m.room.message";
    let wire = content;
    if (crypto && (await crypto.isEncryptionEnabledInRoom(roomId))) {
        if (!room) throw new Error(t("scheduledMessages.cannotEncrypt"));
        const backend = (
            client as unknown as {
                cryptoBackend?: {
                    encryptEvent(event: MatrixEvent, room: Room): Promise<void>;
                };
            }
        ).cryptoBackend;
        if (!backend) throw new Error(t("scheduledMessages.cannotEncrypt"));
        await ensureRoomCryptoConfigured(room);
        ownedClientOrThrow(owner);
        const event = new MatrixEvent({
            type,
            content,
            room_id: roomId,
            sender: client.getUserId() ?? undefined,
            event_id: `~${roomId}:scheduled-${client.makeTxnId()}`,
            origin_server_ts: Date.now(),
        });
        await backend.encryptEvent(event, room);
        ownedClientOrThrow(owner);
        type = event.getWireType();
        wire = event.getWireContent();
    }
    return sendDelayedRoomEvent(roomId, delayMs, type, wire);
}

/**
 * The account's scheduled delayed events. Unstable API: every page of the
 * server's list. Stable API: there is no list endpoint, so each of
 * `knownDelayIds` (this device's record) is fetched and the ones still pending
 * are kept; any other device's schedules are not visible.
 */
export async function listScheduledEvents(
    knownDelayIds: string[] = [],
): Promise<DelayedEventItem[]> {
    const owner = captureClient();
    if ((await delayedEventsMode(owner)) === "stable") {
        const items = await Promise.all(
            knownDelayIds.map((id) => getDelayedEvent(id)),
        );
        ownedClientOrThrow(owner);
        return items.filter((item): item is DelayedEventItem => item !== null);
    }
    const out: DelayedEventItem[] = [];
    let from: string | undefined;
    for (let page = 0; page < 50; page++) {
        const res = await ownedClientOrThrow(owner)._unstable_getDelayedEvents(
            "scheduled",
            undefined,
            from,
        );
        for (const item of res.scheduled ?? []) {
            out.push({
                delayId: item.delay_id,
                roomId: item.room_id,
                type: item.type,
                content: item.content as Record<string, unknown>,
                stateKey:
                    "state_key" in item
                        ? (item as { state_key: string }).state_key
                        : undefined,
                delay: "delay" in item ? (item.delay ?? 0) : 0,
                runningSince: item.running_since,
            });
        }
        if (!res.next_batch || res.next_batch === from) break;
        from = res.next_batch;
    }
    return out;
}

export async function cancelScheduledEvent(delayId: string): Promise<void> {
    await updateDelayedEvent(delayId, "cancel");
}

export async function sendScheduledEventNow(delayId: string): Promise<void> {
    await updateDelayedEvent(delayId, "send");
}

/** Whether the homeserver advertises sticky events (MSC4354) in `/versions`
 *  `unstable_features`: the same flag matrix-js-sdk checks before it sends a
 *  sticky event. Failures count as false. */
export async function stickyEventsAdvertised(): Promise<boolean> {
    if (!matrixClient) return false;
    return getServerVersions()
        .then(({ unstableFeatures }) =>
            hasUnstableFeature(unstableFeatures, "org.matrix.msc4354"),
        )
        .catch(() => false);
}

// ── Device / session management ─────────────────────────────────────────────

export function getOwnDeviceId(): string | null {
    return matrixClient?.getDeviceId() ?? null;
}

/** Fetch all sessions (devices) the server has recorded for this account. */
export async function getOwnDevices(): Promise<DeviceInfo[]> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const { devices } = await matrixClient.getDevices();
    // Servers may list the MSC3814 dehydrated device here too; it is the
    // account's offline stand-in, not a session, so drop it. Only the crypto
    // device list carries the `dehydrated` flag.
    const dehydrated = new Set<string>();
    const crypto = matrixClient.getCrypto();
    const me = matrixClient.getUserId();
    if (crypto && me) {
        try {
            const own = (await crypto.getUserDeviceInfo([me])).get(me);
            for (const d of own?.values() ?? []) {
                if (d.dehydrated) dehydrated.add(d.deviceId);
            }
        } catch {
            // Keep the full list rather than fail the sessions view.
        }
    }
    return devices
        .filter((d) => !dehydrated.has(d.device_id))
        .map((d) => ({
            deviceId: d.device_id,
            displayName: d.display_name,
            lastSeenIp: d.last_seen_ip,
            lastSeenTs: d.last_seen_ts,
            // Not in the SDK's IMyDevice type since v42, but servers still send it.
            lastSeenUserAgent: (d as { last_seen_user_agent?: string })
                .last_seen_user_agent,
        }));
}

export async function renameDevice(
    deviceId: string,
    name: string,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    await matrixClient.setDeviceDetails(deviceId, { display_name: name });
}

/** Whether the signed-in homeserver issues login tokens to a signed-in device
 *  (MSC3882, for signing in a new device without OAuth). Never throws. */
export async function loginTokenOffered(): Promise<boolean> {
    if (!matrixClient) return false;
    try {
        const caps = (await matrixClient.getCapabilities()) as Record<
            string,
            { enabled?: unknown } | undefined
        >;
        const enabled = (name: string) => caps[name]?.enabled === true;
        return (
            enabled("m.get_login_token") ||
            enabled("org.matrix.msc3882.get_login_token")
        );
    } catch {
        return false;
    }
}

/** Ask the homeserver for a short-lived `m.login.token` for a new device.
 *  Without `auth` this normally fails with a UIA challenge (401). */
export async function requestLoginToken(
    auth?: Parameters<MatrixClient["requestLoginToken"]>[0],
): Promise<{ login_token: string; expires_in_ms?: number }> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    return matrixClient.requestLoginToken(auth);
}

export type DeleteDeviceResult = "deleted" | "password-required";

/**
 * Sign out another session. Servers guard this behind User-Interactive Auth:
 * the first call (without a password) normally comes back
 * "password-required" — call again with the account password to complete it.
 * Throws "Incorrect password" when the server rejects the retry.
 */
export async function deleteOwnDevice(
    deviceId: string,
    password?: string,
): Promise<DeleteDeviceResult> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const userId = matrixClient.getUserId();
    try {
        await matrixClient.deleteDevice(deviceId);
        return "deleted";
    } catch (e) {
        const uia = e as MatrixError;
        const data = (uia.data ?? {}) as {
            session?: string;
            flows?: { stages: string[] }[];
        };
        if (uia.httpStatus !== 401 || !data.flows) throw e;
        if (!supportsPasswordUia(data.flows)) {
            throw new Error(t("client.thisServerDoesNotAllowSigning"));
        }
        if (password === undefined) return "password-required";
        try {
            await matrixClient.deleteDevice(deviceId, {
                type: "m.login.password",
                identifier: { type: "m.id.user", user: userId },
                password,
                session: data.session,
            });
            return "deleted";
        } catch (retryError) {
            if ((retryError as MatrixError).httpStatus === 401) {
                throw new Error(t("client.incorrectPassword"));
            }
            throw retryError;
        }
    }
}

// ── Account security ─────────────────────────────────────────────────────────

/** Prefer the server's own human-readable error string when it sent one. */
function serverErrorMessage(e: unknown): Error {
    const text = ((e as MatrixError).data as { error?: string } | undefined)
        ?.error;
    return text ? new Error(text) : (e as Error);
}

/**
 * Drive a password-guarded User-Interactive Auth dance: probe the endpoint
 * without auth, expect the 401 challenge, then retry completing the single
 * m.login.password stage. Throws "Incorrect password" when the server
 * rejects the retry; other server errors are surfaced verbatim.
 */
async function completeWithPasswordUia(
    attempt: (auth?: AuthDict) => Promise<unknown>,
    password: string,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const userId = matrixClient.getUserId();
    try {
        await attempt(undefined);
        return;
    } catch (e) {
        const uia = e as MatrixError;
        const data = (uia.data ?? {}) as {
            session?: string;
            flows?: { stages: string[] }[];
        };
        if (uia.httpStatus !== 401 || !data.flows) throw serverErrorMessage(e);
        if (!supportsPasswordUia(data.flows)) {
            throw new Error(t("client.thisServerDoesNotAllowConfirming"));
        }
        try {
            await attempt({
                type: "m.login.password",
                identifier: { type: "m.id.user", user: userId },
                password,
                session: data.session,
            });
        } catch (retryError) {
            if ((retryError as MatrixError).httpStatus === 401) {
                throw new Error(t("client.incorrectPassword"));
            }
            throw serverErrorMessage(retryError);
        }
    }
}

/**
 * Change the account password, confirming with the current one via UIA.
 * When `logoutOtherDevices` is set the server signs out every other session
 * (this one survives). Server-side password-policy rejections come back
 * verbatim.
 */
export async function changeAccountPassword(
    currentPassword: string,
    newPassword: string,
    logoutOtherDevices: boolean,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const client = matrixClient;
    await completeWithPasswordUia(
        // setPassword's auth parameter is required by its type, but an
        // undefined auth is dropped by JSON serialization, which is exactly
        // the "no auth yet" probe the UIA dance starts with.
        (auth) =>
            client.setPassword(
                auth as AuthDict,
                newPassword,
                logoutOtherDevices,
            ),
        currentPassword,
    );
}

/**
 * Permanently deactivate the account, optionally asking the server to also
 * erase message contents. Irreversible. Servers may forbid deactivation
 * entirely — that error is surfaced verbatim.
 */
export async function deactivateOwnAccount(
    password: string,
    erase: boolean,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const client = matrixClient;
    await completeWithPasswordUia(
        (auth) => client.deactivateAccount(auth, erase),
        password,
    );
}

export interface ThreePid {
    medium: string; // "email" | "msisdn"
    address: string;
}

/** The email addresses / phone numbers the server has linked to the account. */
export async function getOwnThreePids(): Promise<ThreePid[]> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const { threepids } = await matrixClient.getThreePids();
    return threepids.map((t) => ({ medium: t.medium, address: t.address }));
}

export function getRoomDisplayName(room: Room): string {
    // Sliding sync sends no joined/invited counts for an invite, so the SDK's
    // generated name sees zero members and reads "Empty room (was X)" for a
    // perfectly live DM. An unnamed invite is named after who else is in it.
    if (
        room.getMyMembership() === "invite" &&
        !room.currentState.getStateEvents(EventType.RoomName, "")?.getContent()
            .name &&
        !room.getCanonicalAlias()
    ) {
        const me = matrixClient?.getUserId();
        const others = room
            .getMembers()
            .filter(
                (m) =>
                    m.userId !== me &&
                    (m.membership === "join" || m.membership === "invite"),
            )
            .map((m) => m.name);
        if (others.length) return others.join(", ");
        const inviter = getInviteSender(room);
        if (inviter) return room.getMember(inviter)?.name ?? inviter;
    }
    // A room bridged by ZDMB names itself without the bridge's "[🔊] " /
    // "[⛓️] " prefix. Older bridges only tag threads, so strip that one.
    const tag = parseBridgedChannel(
        room.currentState.getStateEvents(CHANNEL_KEY, "")?.getContent(),
    );
    if (tag?.name) return tag.name;
    if (room.name && room.currentState.getStateEvents(THREAD_PARENT_TYPE, ""))
        return stripThreadNamePrefix(room.name);
    // A DM we just created, before the invitee joins (or while sync has not
    // delivered their invite yet): the SDK sees no other member and names it
    // "Empty room". m.direct already knows who it is for, so name it after them.
    if (
        room.getMyMembership() === "join" &&
        !room.currentState.getStateEvents(EventType.RoomName, "")?.getContent()
            .name &&
        !room.getCanonicalAlias() &&
        /^Empty room\b/i.test(room.name || "")
    ) {
        const me = matrixClient?.getUserId();
        const partner = getDMPartnerId(room);
        if (partner && partner !== me) {
            return (
                room.getMember(partner)?.name ||
                matrixClient?.getUser(partner)?.displayName ||
                partner
            );
        }
    }
    return room.name || room.roomId;
}

export function getMemberName(room: Room, userId: string): string {
    const member = room.getMember(userId);
    if (!member) requestRoomMember(room, userId);
    return resolveDisplayName(
        {
            userId,
            displayName: member?.rawDisplayName || member?.name,
        },
        { preferId: settingsState.showMatrixIds },
    );
}

/** Like getMemberName but for a RoomMember already in hand (member lists,
 *  profile card). Honors the Show Matrix IDs setting. */
export function memberDisplayName(member: RoomMember): string {
    return resolveDisplayName(
        {
            userId: member.userId,
            displayName: member.rawDisplayName || member.name,
        },
        { preferId: settingsState.showMatrixIds },
    );
}

export function getMemberAvatar(room: Room, userId: string): string | null {
    const member = room.getMember(userId);
    if (!member) requestRoomMember(room, userId);
    return mxcToHttp(member?.getMxcAvatarUrl());
}

/** A user's avatar from any room the SDK has seen them in, or null. */
export function getKnownUserAvatarUrl(userId: string): string | null {
    return mxcToHttp(matrixClient?.getUser(userId)?.avatarUrl ?? null);
}

/** A user's display name from any room the SDK has seen them in, or null. */
export function getKnownUserDisplayName(userId: string): string | null {
    return matrixClient?.getUser(userId)?.displayName ?? null;
}

/**
 * The room's loaded live timeline as plain events for the live-games rules
 * (utils/liveGames). Reads only what is already loaded: no network. Events that
 * are still encrypted (not decrypted, or undecryptable) are skipped.
 */
export function getRoomGameEvents(roomId: string): GameEventInput[] {
    const room = matrixClient?.getRoom(roomId);
    if (!room) return [];
    const out: GameEventInput[] = [];
    for (const ev of room.getLiveTimeline().getEvents()) {
        if (ev.isDecryptionFailure() || ev.getType() === "m.room.encrypted") {
            continue;
        }
        const eventId = ev.getId();
        const sender = ev.getSender();
        if (!eventId || !sender) continue;
        out.push({
            eventId,
            sender,
            ts: ev.getTs(),
            content: ev.getContent(),
        });
    }
    return out;
}

/**
 * Calls back when a room's live timeline gains, loses or decrypts an event, or
 * when one of its events is redacted. Returns the unsubscribe function. Used to
 * re-read getRoomGameEvents; the callback carries no event.
 */
export function onRoomTimelineActivity(
    roomId: string,
    callback: () => void,
): () => void {
    const client = matrixClient;
    if (!client) return () => {};
    const onTimeline = (_event: MatrixEvent, room?: Room) => {
        if (room?.roomId === roomId) callback();
    };
    const onDecrypted = (event: MatrixEvent) => {
        if (event.getRoomId() === roomId) callback();
    };
    const onRedaction = () => callback();
    client.on(RoomEvent.Timeline as never, onTimeline as never);
    client.on(RoomEvent.TimelineReset as never, onTimeline as never);
    client.on(MatrixEventEvent.Decrypted as never, onDecrypted as never);
    const room = client.getRoom(roomId);
    room?.on(RoomEvent.Redaction as never, onRedaction as never);
    return () => {
        client.off(RoomEvent.Timeline as never, onTimeline as never);
        client.off(RoomEvent.TimelineReset as never, onTimeline as never);
        client.off(MatrixEventEvent.Decrypted as never, onDecrypted as never);
        room?.off(RoomEvent.Redaction as never, onRedaction as never);
    };
}

export function getRoomMembers(room: Room): RoomMember[] {
    return room.getMembers().filter((m) => m.membership === "join");
}

/**
 * Calls `callback` (coalesced, at most once per 250 ms) when `room`'s joined
 * members, their names/avatars, or its power levels / create event change.
 * Loading a big room's members fires one event per member, hence the coalescing.
 */
export function onRoomMembersChanged(
    room: Room,
    callback: () => void,
): () => void {
    if (!matrixClient) return () => {};
    const client = matrixClient;
    const roomId = room.roomId;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const schedule = () => {
        if (timer !== null) return;
        timer = setTimeout(() => {
            timer = null;
            callback();
        }, 250);
    };
    const onMembers = (_event: MatrixEvent, state: RoomState) => {
        if (state.roomId === roomId) schedule();
    };
    const onEvents = (event: MatrixEvent, state: RoomState) => {
        if (state.roomId !== roomId) return;
        const type = event.getType();
        if (type === "m.room.power_levels" || type === "m.room.create") {
            schedule();
        }
    };
    client.on(RoomStateEvent.Members as never, onMembers as never);
    client.on(RoomStateEvent.NewMember as never, onMembers as never);
    client.on(RoomStateEvent.Events as never, onEvents as never);
    return () => {
        client.off(RoomStateEvent.Members as never, onMembers as never);
        client.off(RoomStateEvent.NewMember as never, onMembers as never);
        client.off(RoomStateEvent.Events as never, onEvents as never);
        if (timer !== null) clearTimeout(timer);
        timer = null;
    };
}

// One fresh member load per Room object (so per account and session).
const freshMemberLoads = new WeakMap<Room, Promise<void>>();

export async function loadRoomMembersIfNeeded(room: Room): Promise<void> {
    let load = freshMemberLoads.get(room);
    if (!load) {
        load = (async () => {
            // For an unencrypted room the SDK serves the member list it cached
            // in an earlier session and never asks the server again, so anyone
            // who joined or changed their name or avatar since kept a
            // placeholder. Drop that cache first so this session's first load
            // is fresh. Only clears the stored copy, never the live state
            // (and does nothing when there is none: memberClearGuard.ts).
            await matrixClient?.store
                .clearOutOfBandMembers(room.roomId)
                .catch(() => {});
            await room.loadMembersIfNeeded();
        })();
        freshMemberLoads.set(room, load);
        // Let a failed load be retried by the next caller.
        load.catch(() => freshMemberLoads.delete(room));
    }
    await load;
}

/** True when the room is big enough that its full roster is never loaded. */
export function isLargeRoom(room: Room): boolean {
    return isLargeRoomCount(room.getJoinedMemberCount());
}

/** Distinct senders of the newest live-timeline events, newest first. */
export function recentSenderIds(room: Room, limit = 200): string[] {
    const events = room.getLiveTimeline().getEvents();
    const seen = new Set<string>();
    for (let i = events.length - 1; i >= 0 && seen.size < limit; i--) {
        const sender = events[i]!.getSender();
        if (sender) seen.add(sender);
    }
    return [...seen];
}

/** User ids whose power level is above the room's `users_default` (0 if unset). */
export function roleHolderIds(room: Room): string[] {
    const content = room.currentState
        .getStateEvents("m.room.power_levels", "")
        ?.getContent() as
        | { users?: Record<string, unknown>; users_default?: unknown }
        | undefined;
    const users = content?.users;
    if (!users || typeof users !== "object") return [];
    const def =
        typeof content?.users_default === "number" ? content.users_default : 0;
    return Object.entries(users)
        .filter(([, level]) => typeof level === "number" && level > def)
        .map(([userId]) => userId);
}

/** Member fetches allowed in flight at once, across all rooms. */
const MEMBER_FETCH_CONCURRENCY = 4;
let memberFetchActive = 0;
const memberFetchWaiting: Array<() => void> = [];

function acquireMemberFetchSlot(): Promise<void> {
    if (memberFetchActive < MEMBER_FETCH_CONCURRENCY) {
        memberFetchActive++;
        return Promise.resolve();
    }
    return new Promise((resolve) =>
        memberFetchWaiting.push(() => {
            memberFetchActive++;
            resolve();
        }),
    );
}

function releaseMemberFetchSlot(): void {
    memberFetchActive--;
    memberFetchWaiting.shift()?.();
}

/**
 * Per Room object: user id → the one fetch for that member. A 404/403 (not a
 * member, or not visible) is remembered and never retried for this Room; other
 * failures drop out of the map after a pause so a later call can retry.
 */
const roomMemberFetches = new WeakMap<Room, Map<string, Promise<void>>>();

/** Rendering asks again on every tick, so a failing server gets this pause. */
const MEMBER_RETRY_DELAY_MS = 30_000;

const memberRequests = new MemberRequestQueue<Room>((room, userIds) => {
    void ensureRoomMembers(room, userIds);
});
onSessionTeardown(() => memberRequests.clear());

/**
 * Ask for one member a large room has not loaded. Called wherever a name or
 * avatar is shown, so every view (timeline, jump view, search, pins, threads,
 * replies) fills in, not only senders in the live timeline. Small rooms load
 * their full roster instead. Safe during render: the work is deferred, and
 * onRoomMembersFetched reports the result.
 */
export function requestRoomMember(room: Room, userId: string): void {
    if (!userId.startsWith("@")) return;
    if (roomMemberFetches.get(room)?.has(userId)) return;
    if (room.getMyMembership() !== "join" || !isLargeRoom(room)) return;
    memberRequests.request(room, userId);
}

const memberFetchListeners = new Set<() => void>();
let memberFetchNotice: ReturnType<typeof setTimeout> | null = null;

/** Runs `callback` after individually fetched members arrive, coalesced. */
export function onRoomMembersFetched(callback: () => void): () => void {
    memberFetchListeners.add(callback);
    return () => memberFetchListeners.delete(callback);
}

function noticeMemberFetched(): void {
    memberFetchNotice ??= setTimeout(() => {
        memberFetchNotice = null;
        for (const cb of memberFetchListeners) cb();
    }, 150);
}

async function fetchOneRoomMember(
    room: Room,
    userId: string,
    owner: ReturnType<typeof captureClient>,
): Promise<boolean> {
    await acquireMemberFetchSlot();
    try {
        if (!ownedClient(owner)) return false;
        let content: Record<string, unknown>;
        try {
            content = (await owner.client.getStateEvent(
                room.roomId,
                "m.room.member",
                userId,
            )) as Record<string, unknown>;
        } catch (err) {
            // 404/403: not a member (or never visible to us); remembered. Any
            // other failure may be transient, so let a later call retry it.
            const status = (err as { httpStatus?: number })?.httpStatus;
            return status !== 404 && status !== 403;
        }
        if (!ownedClient(owner)) return false;
        const ev = new MatrixEvent({
            type: "m.room.member",
            state_key: userId,
            sender: userId,
            content,
            event_id: "$zam-member-" + userId,
            // 0 so any real member event that arrives later wins.
            origin_server_ts: 0,
            room_id: room.roomId,
        });
        // Never overwrite a member event the live state already has.
        const state = room.getLiveTimeline().getState(EventTimeline.FORWARDS);
        if (state && !state.getStateEvents("m.room.member", userId)) {
            state.setStateEvents([ev]);
            noticeMemberFetched();
        }
        return false;
    } catch {
        // Ignored: this member just keeps its placeholder.
        return false;
    } finally {
        releaseMemberFetchSlot();
    }
}

/**
 * Load only the named members of a room (state fetch per user, at most once
 * per Room object). Never throws; ids it cannot load are skipped.
 */
export async function ensureRoomMembers(
    room: Room,
    userIds: readonly string[],
): Promise<void> {
    let owner: ReturnType<typeof captureClient>;
    try {
        owner = captureClient();
    } catch {
        return;
    }
    try {
        let fetches = roomMemberFetches.get(room);
        if (!fetches) {
            fetches = new Map();
            roomMemberFetches.set(room, fetches);
        }
        const pending = fetches;
        const ids = missingMemberIds(
            userIds,
            (id) => !!room.getMember(id) || pending.has(id),
            100,
        );
        const work = ids.map((id) => {
            const p = fetchOneRoomMember(room, id, owner).then((retry) => {
                if (retry)
                    setTimeout(() => pending.delete(id), MEMBER_RETRY_DELAY_MS);
            });
            pending.set(id, p);
            return p;
        });
        await Promise.all(work);
    } catch {
        // Never surfaced to callers.
    }
}

/**
 * Member loading for opening a room: a large room gets only its role holders
 * and recent senders; a small room gets the full roster as before.
 */
export async function loadRoomMembersForView(room: Room): Promise<void> {
    if (isLargeRoom(room)) {
        await ensureRoomMembers(room, [
            ...roleHolderIds(room),
            ...recentSenderIds(room),
        ]);
        return;
    }
    await loadRoomMembersIfNeeded(room);
}

export function getRoomTopic(room: Room): string | null {
    const topicEvent = room
        .getLiveTimeline()
        .getState(EventTimeline.FORWARDS)
        ?.getStateEvents("m.room.topic", "");
    return topicEvent?.getContent()?.topic || null;
}

/** The room's own m.room.avatar, with no fallback. For places that show or
 *  edit the room's actual avatar (room settings, pack editor). */
export function getRoomStateAvatar(room: Room): string | null {
    const avatarEvent = room
        .getLiveTimeline()
        .getState(EventTimeline.FORWARDS)
        ?.getStateEvents("m.room.avatar", "");
    const mxc = avatarEvent?.getContent()?.url;
    return mxcToHttp(mxc);
}

/** The avatar to display for a room: its own avatar, or for a 1:1 room
 *  (DM) without one, the other person's avatar, like Element and Discord. */
export function getRoomAvatar(room: Room): string | null {
    const own = getRoomStateAvatar(room);
    if (own || room.isSpaceRoom()) return own;
    // The SDK only returns a member when there's exactly one other person
    // (bots/functional members excluded), so group rooms keep the fallback.
    const other = room.getAvatarFallbackMember();
    return mxcToHttp(other?.getMxcAvatarUrl());
}

/** When the room was created (its m.room.create event), or null when the
 *  event is not known. */
export function getRoomCreatedTs(room: Room): number | null {
    const ts = room.currentState.getStateEvents("m.room.create", "")?.getTs();
    return typeof ts === "number" && ts > 0 ? ts : null;
}

export function getUnreadCount(room: Room): number {
    return room.getUnreadNotificationCount() ?? 0;
}

export function getHighlightCount(room: Room): number {
    return (
        room.getUnreadNotificationCount(NotificationCountType.Highlight) ?? 0
    );
}

/**
 * Unread mention badge counts (see mentionBadges.ts) in the room's loaded
 * live timeline, one per predicate, taken apart from red mentions. Best
 * effort: sliding sync loads only some events, so older ones may not count.
 */
export function getMentionBadgeCounts(
    room: Room,
    predicates: readonly BadgePredicate[],
): number[] {
    const zeros = predicates.map(() => 0);
    if (predicates.length === 0) return zeros;
    const userId = matrixClient?.getUserId();
    if (!userId) return zeros;
    // Like getRoomUnreadInfo: before receipts load, the read marker is unknown
    // and every loaded match would look unread.
    if (
        roomListCache?.rooms.get(room.roomId) === room ||
        (room.getMyMembership() === "join" &&
            !receiptsLoaded.isLoaded(room.roomId))
    )
        return zeros;
    return countBadgeMatches(
        room
            .getLiveTimeline()
            .getEvents()
            .map((event) => ({
                id: event.getId() ?? null,
                sender: event.getSender() ?? null,
                ts: event.getTs(),
                type: event.getType(),
                redacted: event.isRedacted(),
                content: event.getContent(),
            })),
        {
            userId,
            readUpToId: getReadUpToEventId(room),
            readUpToTs: ownReceiptTs(room, userId, true),
        },
        predicates,
    );
}

const NOTIFICATION_EVENT_TYPES = [
    "m.room.message",
    "m.room.encrypted",
    "m.sticker",
    "org.matrix.msc3381.poll.start",
    "m.poll.start",
    FILE_OFFER_EVENT,
];

function isNotificationEvent(event: MatrixEvent): boolean {
    if (!NOTIFICATION_EVENT_TYPES.includes(event.getType())) return false;
    if (event.isRedacted()) return false;
    if (isEditEvent(event)) return false;
    if (event.isRelation(THREAD_NAME_REL_TYPE)) return false;
    if (
        event.isRelation(STICKER_ATTACHMENT_REL_TYPE) ||
        event.getType() === STICKER_ATTACHMENT_EVENT_TYPE
    )
        return false;
    return true;
}

/** Timestamp of the newest notification event from someone else, or null. */
function newestOtherNotificationTs(room: Room, userId: string): number | null {
    const events = room.getLiveTimeline().getEvents();
    for (let i = events.length - 1; i >= 0; i--) {
        const event = events[i];
        if (isNotificationEvent(event) && event.getSender() !== userId)
            return event.getTs();
    }
    return null;
}

/** Newest timestamp among our own read receipts (public and private), or null when we have none. */
function ownReceiptTs(
    room: Room,
    userId: string,
    ignoreSynthesized = false,
): number | null {
    const receipts = [
        room.getReadReceiptForUserId(userId, ignoreSynthesized),
        room.getReadReceiptForUserId(
            userId,
            ignoreSynthesized,
            "m.read.private" as any,
        ),
    ].filter((r) => r !== null);
    return receipts.length
        ? Math.max(...receipts.map((r) => r.data?.ts ?? 0))
        : null;
}

/** Whether our read receipt covers `event`: the SDK's answer, with the receipt's timestamp as the fallback when it cannot place the receipt (see receiptCoversEvent). */
function receiptCoversRoomEvent(
    room: Room,
    userId: string,
    event: MatrixEvent,
): boolean {
    const eventId = event.getId();
    return receiptCoversEvent({
        sdkRead: eventId ? room.hasUserReadEvent(userId, eventId) : false,
        receiptPlaced: room.getEventReadUpTo(userId) !== null,
        receiptTs: ownReceiptTs(room, userId),
        eventTs: event.getTs(),
    });
}

/** Returns whether the room has any unread messages and whether any are highlights (mentions). */
export function getRoomUnreadInfo(room: Room): {
    unread: boolean;
    highlight: number;
    /** The server's unread count, when it is known to be current. */
    total?: number;
} {
    // Still waiting on sync for this room: show what it was at the last run.
    const held = bootUnread.get(room.roomId);
    if (held) return held;
    // Before sync delivers receipts for this room (cached rooms never have them,
    // and sliding sync delivers receipts after room data), do not compute unread
    // or mention indicators from an incomplete state.
    if (
        roomListCache?.rooms.get(room.roomId) === room ||
        (room.getMyMembership() === "join" &&
            !receiptsLoaded.isLoaded(room.roomId))
    ) {
        return { unread: false, highlight: 0 };
    }
    let highlight = getHighlightCount(room);
    let total = getUnreadCount(room);
    const userId = matrixClient?.getUserId();
    if (!userId) return { unread: false, highlight };

    // The server's counts lag our own receipt by a round-trip (see
    // localReadMarks). While they still match what we saw when we read the
    // room, they describe messages we have already read, so ignore them.
    const mark = localReadMarks.get(room.roomId);
    if (mark) {
        const verdict = localReadVerdict(
            mark,
            { total, highlight },
            newestOtherNotificationTs(room, userId),
        );
        if (verdict === "settled") localReadMarks.delete(room.roomId);
        else {
            total = 0;
            highlight = 0;
        }
    }

    if (total >= 1) return { unread: true, highlight, total };
    if (getMarkedUnread(room)) return { unread: true, highlight };

    // getEventReadUpTo returns null when the receipt points at an event that
    // isn't loaded (the SDK rejects it via receiptPointsAtConsistentEvent);
    // hasUnreadMessages then goes by the receipts' own timestamps.
    const unread = hasUnreadMessages({
        events: room
            .getLiveTimeline()
            .getEvents()
            .map((event) => ({
                id: event.getId() ?? "",
                ts: event.getTs(),
                fromMe: event.getSender() === userId,
                isNotification: isNotificationEvent(event),
            })),
        readUpToId: room.getEventReadUpTo(userId),
        receiptTs: ownReceiptTs(room, userId),
    });
    return { unread, highlight };
}

/**
 * getRoomUnreadInfo for display (dots, bold names, unread lists): a muted room
 * reads as not unread when the user hides those. Never use it to decide what is
 * read; the room's real state is unchanged.
 */
export function getShownUnreadInfo(room: Room): {
    unread: boolean;
    highlight: number;
} {
    // The info can be a held record (bootUnread), so it is copied, not changed.
    const { unread, highlight, total } = getRoomUnreadInfo(room);
    // A DM is always meant for the user, so all of its unread messages count
    // (dmAttention.ts).
    const count =
        unread && isDirectRoomId(room.roomId)
            ? dmAttentionCount(
                  { unread, highlight, total },
                  getRoomNotificationSetting(room.roomId),
              )
            : highlight;
    return applyMutedUnread(room, { unread, highlight: count });
}

/** roomHasThreadUnread for display; see getShownUnreadInfo. */
export function showsThreadUnread(room: Room): boolean {
    return applyMutedUnread(room, {
        unread: roomHasThreadUnread(room),
        highlight: 0,
    }).unread;
}

function applyMutedUnread(
    room: Room,
    info: { unread: boolean; highlight: number },
): { unread: boolean; highlight: number } {
    // Checked first so the push rules are only searched when it matters.
    if (!settingsState.hideMutedUnread || !info.unread) return info;
    return shownUnread(info, {
        hideMuted: true,
        muted: getRoomNotificationSetting(room.roomId) === "mute",
        markedUnread: getMarkedUnread(room) !== null,
    });
}

/** Zero an encrypted room's main unread counts when our receipt already covers its newest message (see isStaleLocalUnread). Returns whether it changed anything. */
function clearStaleEncryptedUnread(room: Room): boolean {
    const userId = matrixClient?.getUserId();
    if (!userId) return false;
    // Main timeline only: thread counts are cleared by clearReadThreadCounts.
    const total =
        room.getRoomUnreadNotificationCount(NotificationCountType.Total) ?? 0;
    const highlight =
        room.getRoomUnreadNotificationCount(NotificationCountType.Highlight) ??
        0;
    const encrypted = room.hasEncryptionStateEvent();
    if (!encrypted || (total === 0 && highlight === 0)) return false;

    const events = room.getLiveTimeline().getEvents();
    let newest: MatrixEvent | null = null;
    for (let i = events.length - 1; i >= 0; i--) {
        if (isNotificationEvent(events[i])) {
            newest = events[i];
            break;
        }
    }
    const newestNotificationRead = newest
        ? newest.getSender() === userId ||
          receiptCoversRoomEvent(room, userId, newest)
        : null;
    if (
        !isStaleLocalUnread({
            encrypted,
            total,
            highlight,
            newestNotificationRead,
        })
    )
        return false;

    room.setUnreadNotificationCount(NotificationCountType.Total, 0);
    room.setUnreadNotificationCount(NotificationCountType.Highlight, 0);
    return true;
}

/** Whether a m.receipt event's content names `userId` for any event and receipt type. */
function receiptNamesUser(event: MatrixEvent, userId: string): boolean {
    const content = event.getContent() as unknown;
    if (!content || typeof content !== "object") return false;
    for (const byType of Object.values(content)) {
        if (!byType || typeof byType !== "object") continue;
        for (const users of Object.values(byType)) {
            if (
                users &&
                typeof users === "object" &&
                Object.prototype.hasOwnProperty.call(users, userId)
            )
                return true;
        }
    }
    return false;
}

export function onTimelineEvent(
    callback: (event: MatrixEvent, room: Room, isLiveAppend: boolean) => void,
): () => void {
    if (!matrixClient) return () => {};
    const handler = (
        event: MatrixEvent,
        room: Room | undefined,
        toStartOfTimeline?: boolean,
        removed?: boolean,
        data?: { liveEvent?: boolean },
    ) => {
        // Ignore scroll-up backfill (toStartOfTimeline) and event removals —
        // neither is a new message. Without this, scroll-up backfill would be
        // treated as new messages and drive false unread bumps/notifications.
        if (toStartOfTimeline || removed) return;
        // `data.liveEvent === false` covers two very different cases:
        //   1. events appended live to the tail (liveEvent === true)
        //   2. events INSERTED into the middle of the live timeline via
        //      insertEventIntoTimeline (thread replies moved to the main
        //      timeline, out-of-order related events) — the SDK hardcodes
        //      liveEvent:false for these even though they are genuinely new.
        // Conduit-family servers (tuwunel/conduwuit) deliver related/threaded
        // events out of order often, so dropping every liveEvent:false event
        // left those mid-timeline messages missing from the view until a full
        // re-read. Forward both; `isLiveAppend` tells consumers which it is so
        // the display can re-read (correct ordering) rather than append.
        const isLiveAppend = data?.liveEvent === true;
        const isReplacement = isEditEvent(event);
        const isMainTimeline = belongsToMainTimeline({
            relatesTo: originalRelation(event),
            eventId: event.getId() ?? "",
        });
        if (
            room &&
            (settingsState.showAllEvents ||
                (!isReplacement &&
                    isMainTimeline &&
                    (event.getType() === "m.room.message" ||
                        event.getType() === "m.sticker" ||
                        isFileOfferEventType(event.getType()) ||
                        isPollStartEventType(event.getType()) ||
                        pluginTimelineTypes().has(event.getType())) &&
                    !event.isRedacted()))
        ) {
            callback(event, room, isLiveAppend);
        }
    };
    matrixClient.on(RoomEvent.Timeline, handler as never);
    return () => matrixClient?.off(RoomEvent.Timeline, handler as never);
}

/**
 * Call joins, leaves and rings reaching a room's timeline. onTimelineEvent
 * leaves them out: they are not messages, and must not notify or count as
 * unread, but the chat's call card is anchored to them.
 */
export function onCallTimelineEvent(
    callback: (room: Room) => void,
): () => void {
    if (!matrixClient) return () => {};
    const handler = (
        event: MatrixEvent,
        room: Room | undefined,
        toStartOfTimeline?: boolean,
        removed?: boolean,
    ) => {
        if (toStartOfTimeline || removed || !room) return;
        if (isCallEventType(event.getType())) callback(room);
    };
    matrixClient.on(RoomEvent.Timeline, handler as never);
    return () => matrixClient?.off(RoomEvent.Timeline, handler as never);
}

/**
 * Live custom-type events in the clear (see utils/customEventNotify), for the
 * notification path only: onTimelineEvent leaves them out, since they are not
 * shown. Encrypted ones arrive through onDecryptedTimelineEvent instead, and
 * plugin-rendered types through onTimelineEvent. Edits, redacted and state
 * events are skipped.
 */
export function onLiveCustomEvent(
    callback: (event: MatrixEvent, room: Room, isLiveAppend: boolean) => void,
): () => void {
    if (!matrixClient) return () => {};
    const handler = (
        event: MatrixEvent,
        room: Room | undefined,
        toStartOfTimeline?: boolean,
        removed?: boolean,
        data?: { liveEvent?: boolean },
    ) => {
        if (toStartOfTimeline || removed || !room) return;
        if (event.isEncrypted() || event.isState()) return;
        const type = event.getType();
        if (!isCustomNotifyType(type) || pluginTimelineTypes().has(type))
            return;
        if (isEditEvent(event) || event.isRedacted()) return;
        callback(event, room, data?.liveEvent === true);
    };
    matrixClient.on(RoomEvent.Timeline, handler as never);
    return () => matrixClient?.off(RoomEvent.Timeline, handler as never);
}

/**
 * Live thread-REPLY events — the complement of `onTimelineEvent`, which filters
 * m.thread replies out of the main timeline (that subscription also drives the
 * main-timeline display, so it must not forward them). Fires for message /
 * sticker / poll-start replies so the app-shell notification path can surface
 * them; edits (m.replace), redactions and main-timeline events are skipped.
 * `isLiveAppend` mirrors onTimelineEvent's semantics.
 */
export function onThreadReplyEvent(
    callback: (event: MatrixEvent, room: Room, isLiveAppend: boolean) => void,
): () => void {
    if (!matrixClient) return () => {};
    const handler = (
        event: MatrixEvent,
        room: Room | undefined,
        toStartOfTimeline?: boolean,
        removed?: boolean,
        data?: { liveEvent?: boolean },
    ) => {
        if (toStartOfTimeline || removed || !room) return;
        const isLiveAppend = data?.liveEvent === true;
        // Only diverted thread replies (exactly the events onTimelineEvent excludes).
        const isMainTimeline = belongsToMainTimeline({
            relatesTo: originalRelation(event),
            eventId: event.getId() ?? "",
        });
        if (isMainTimeline) return;
        const isReplacement = isEditEvent(event);
        const type = event.getType();
        const isMessage =
            type === "m.room.message" ||
            type === "m.sticker" ||
            isPollStartEventType(type);
        if (!isReplacement && isMessage && !event.isRedacted()) {
            callback(event, room, isLiveAppend);
        }
    };
    matrixClient.on(RoomEvent.Timeline, handler as never);
    return () => matrixClient?.off(RoomEvent.Timeline, handler as never);
}

export function onLocalEchoUpdated(
    callback: (room: Room, event: MatrixEvent) => void,
): () => void {
    if (!matrixClient) return () => {};
    const handler = (event: MatrixEvent, room: Room | undefined) => {
        if (room) callback(room, event);
    };
    matrixClient.on(RoomEvent.LocalEchoUpdated, handler as never);
    return () =>
        matrixClient?.off(RoomEvent.LocalEchoUpdated, handler as never);
}

export function onEditEvent(
    callback: (event: MatrixEvent, room: Room) => void,
): () => void {
    if (!matrixClient) return () => {};
    const handler = (event: MatrixEvent, room: Room | undefined) => {
        if (
            room &&
            event.getType() === "m.room.message" &&
            isEditEvent(event)
        ) {
            callback(event, room);
        }
    };
    // The Timeline check above misses encrypted edits (they arrive as
    // m.room.encrypted with the relation inside the ciphertext) and edits the
    // SDK applies from bundled/late relations. The SDK emits Replaced on the
    // TARGET whenever its replacement changes, whatever the path, so listen
    // for that too; the callback gets the target event.
    const onReplaced = (target: MatrixEvent) => {
        const roomId = target.getRoomId();
        const room = roomId ? matrixClient?.getRoom(roomId) : null;
        if (!room) return;
        // The jump view may show its own copy of the message.
        const copy = contextTimelineSets
            .get(room.roomId)
            ?.findEventById(target.getId() ?? "");
        if (copy && copy !== target) applyKnownEdits([copy]);
        callback(target, room);
    };
    matrixClient.on(RoomEvent.Timeline, handler as never);
    matrixClient.on(MatrixEventEvent.Replaced as never, onReplaced as never);
    return () => {
        matrixClient?.off(RoomEvent.Timeline, handler as never);
        matrixClient?.off(
            MatrixEventEvent.Replaced as never,
            onReplaced as never,
        );
    };
}

// ── Default push rule helpers ──────────────────────────────────────────────

export interface DefaultPushRule {
    ruleId: string;
    kind: PushRuleKind;
    label: string;
    description: string;
    /** Conditions for override/underride rules, or pattern for content rules. Used when creating server-side. */
    conditions?: object[];
    pattern?: string | "USERNAME_LOCALPART";
    /** Spec-default actions for this rule at "loud" level, used to derive the
     *  loud/silent/off action sets (see actionsForLevel). Mention rules include
     *  a highlight tweak; message rules do not. */
    defaultActions: any[];
    /** Legacy/alternate rule ids to fall back to when the primary ruleId is not
     *  present in the account's rules (e.g. .m.rule.roomnotif for @room). The
     *  reader/setter picks whichever id actually exists. */
    fallbackRuleIds?: string[];
    /** Other rules this row controls together with ruleId (each entry is an
     *  ordered list of alternate ids, first existing one wins). Only rules the
     *  account actually has are written; they are server defaults and are
     *  never created. */
    siblingRuleIds?: string[][];
}

export type PushRuleLevel = "loud" | "silent" | "off";

// Spec-default action templates. Mention rules highlight; message rules don't.
// The highlight tweak is a bare `{ set_tweak: "highlight" }` (never value:false)
// so silencing sound never strips the highlight (see actionsForLevel).
const MENTION_DEFAULT_ACTIONS: any[] = [
    PushRuleActionName.Notify,
    { set_tweak: "sound", value: "default" },
    { set_tweak: "highlight" },
];
const MESSAGE_DEFAULT_ACTIONS: any[] = [
    PushRuleActionName.Notify,
    { set_tweak: "sound", value: "default" },
];

export const DEFAULT_PUSH_RULES: DefaultPushRule[] = [
    {
        ruleId: RuleId.DM,
        kind: PushRuleKind.Underride,
        label: t("client.directMessages"),
        description: t("client.messagesInDirectMessageRooms"),
        conditions: [
            { kind: "room_member_count", is: "2" },
            { kind: "event_match", key: "type", pattern: "m.room.message" },
        ],
        defaultActions: MESSAGE_DEFAULT_ACTIONS,
    },
    {
        ruleId: RuleId.Message,
        kind: PushRuleKind.Underride,
        label: t("client.rooms"),
        description: t("client.messagesInAllOtherRooms"),
        conditions: [
            { kind: "event_match", key: "type", pattern: "m.room.message" },
        ],
        defaultActions: MESSAGE_DEFAULT_ACTIONS,
    },
    {
        ruleId: RuleId.IsUserMention,
        kind: PushRuleKind.Override,
        label: t("client.fullMatrixIdMentions"),
        description: t("client.messagesUsingYourFullUserHomeserver"),
        conditions: [{ kind: "is_user_mention" }],
        defaultActions: MENTION_DEFAULT_ACTIONS,
    },
    {
        ruleId: RuleId.ContainsDisplayName,
        kind: PushRuleKind.Override,
        label: t("client.displayNameMentions"),
        description: t("client.messagesContainingYourDisplayName"),
        conditions: [{ kind: "contains_display_name" }],
        defaultActions: MENTION_DEFAULT_ACTIONS,
    },
    {
        ruleId: RuleId.ContainsUserName,
        kind: PushRuleKind.ContentSpecific,
        label: t("client.usernameMentions"),
        description: t("client.messagesContainingYourUsernameWithoutServer"),
        pattern: "USERNAME_LOCALPART",
        defaultActions: MENTION_DEFAULT_ACTIONS,
    },
    {
        // Modern intentional-mentions rule; older servers only ship the legacy
        // .m.rule.roomnotif, so it is kept as an ordered fallback id.
        ruleId: RuleId.IsRoomMention,
        fallbackRuleIds: [RuleId.AtRoomNotification],
        kind: PushRuleKind.Override,
        label: t("client.roomMentions"),
        description: t("client.messagesUsingRoomToNotifyEveryone"),
        conditions: [
            { kind: "event_match", key: "content.body", pattern: "@room" },
        ],
        defaultActions: MENTION_DEFAULT_ACTIONS,
    },
    {
        ruleId: RuleId.InviteToSelf,
        kind: PushRuleKind.Override,
        label: t("client.invitations"),
        description: t("client.whenYouAreInvitedToA"),
        conditions: [
            { kind: "event_match", key: "type", pattern: "m.room.member" },
            {
                kind: "event_match",
                key: "content.membership",
                pattern: "invite",
            },
            { kind: "event_match", key: "state_key", pattern: "SELF_USER_ID" },
        ],
        defaultActions: MESSAGE_DEFAULT_ACTIONS,
    },
    {
        // MSC3930 poll rules. Without a row of their own, a poll started in
        // any room notifies like a message, with no way to quiet it short of
        // muting the room. One row drives start and end, room and 1:1.
        ruleId: RuleId.PollStart,
        fallbackRuleIds: [RuleId.PollStartUnstable],
        kind: PushRuleKind.Underride,
        label: t("client.polls"),
        description: t("client.pollsStartedOrEndedInRooms"),
        defaultActions: MESSAGE_DEFAULT_ACTIONS,
        siblingRuleIds: [
            [RuleId.PollStartOneToOne, RuleId.PollStartOneToOneUnstable],
            [RuleId.PollEnd, RuleId.PollEndUnstable],
            [RuleId.PollEndOneToOne, RuleId.PollEndOneToOneUnstable],
        ],
    },
];

/**
 * How long a push-rule write may hold the queue before later writes are let
 * past it. Measured from the moment that write STARTS, so it bounds one
 * write's own run rather than its wait in the line — N consecutively hung
 * writes drain in N x this, never all at once. matrix-js-sdk attaches no abort
 * signal (`localTimeoutMs` is not set for these), so a request that never
 * settles otherwise blocks every later push-rule write until the client is
 * stopped. 30s matches the watchdog `leaveRoom` uses to stop waiting on the
 * same class of hang.
 */
const PUSH_RULE_QUEUE_TIMEOUT_MS = 30_000;

/**
 * Every push-rule write below finishes by pulling the canonical rules back into
 * the SDK's single shared `client.pushRules` cache, and the default-rule writes
 * VERIFY themselves against that cache. Two writes in flight at once therefore
 * corrupt each other: the first `GET /pushrules` can be issued before the second
 * write lands yet resolve after it, so the first write is judged against the
 * second one's state (a spurious "did not change" error for a change that
 * worked) and its stale snapshot becomes the cache the settings UI reads back.
 * That is a fake success through a different door, so all of them share ONE
 * queue and no two ever interleave for longer than PUSH_RULE_QUEUE_TIMEOUT_MS.
 * Each caller still gets its own outcome — `createSerialQueue` never lets one
 * write's failure reach another's caller.
 *
 * The queue is bounded: a write still outstanding PUSH_RULE_QUEUE_TIMEOUT_MS
 * after it starts stops holding the others up. Its own caller keeps awaiting
 * the real request and still gets the real answer — the timeout buys liveness
 * for later writes, it never invents an outcome for this one.
 */
const pushRuleWriteQueue = createSerialQueue({
    timeoutMs: PUSH_RULE_QUEUE_TIMEOUT_MS,
    // Diagnostic only. The queue advances before it calls this and swallows a
    // throw from it, so a bad log line cannot hold later writes up.
    onTimeout: () =>
        console.warn(
            "[push rules] a write has been in flight for",
            PUSH_RULE_QUEUE_TIMEOUT_MS,
            "ms - letting later writes past it",
        ),
});

function getGlobalPushRules(): Record<string, any[]> | undefined {
    return (matrixClient as any)?.pushRules?.global as
        Record<string, any[]> | undefined;
}

function findRule(ruleId: string): any | undefined {
    const global = getGlobalPushRules();
    if (!global) return undefined;
    for (const kindRules of Object.values(global)) {
        const rule = kindRules.find((r: any) => r.rule_id === ruleId);
        if (rule) return rule;
    }
    return undefined;
}

/** Candidate rule ids for a default rule: primary first, then any fallbacks
 *  (e.g. @room = [.m.rule.is_room_mention, .m.rule.roomnotif]). */
function candidateRuleIds(ruleId: string): string[] {
    const def = DEFAULT_PUSH_RULES.find((r) => r.ruleId === ruleId);
    return [ruleId, ...(def?.fallbackRuleIds ?? [])];
}

/** The first candidate rule (primary or fallback) that exists in the account. */
function findRuleWithFallback(ruleId: string): any | undefined {
    for (const id of candidateRuleIds(ruleId)) {
        const rule = findRule(id);
        if (rule) return rule;
    }
    return undefined;
}

/** Returns whether a rule's actions include a sound tweak. */
function ruleHasSound(rule: any): boolean {
    return (
        (rule.actions as any[])?.some(
            (a: any) => typeof a === "object" && a.set_tweak === "sound",
        ) ?? false
    );
}

export function getDefaultPushRuleLevel(ruleId: string): PushRuleLevel {
    void pushRulesState.revision;
    // Read whichever id actually exists (primary, then legacy fallback).
    const rule = findRuleWithFallback(ruleId);
    if (!rule || rule.enabled === false) return "off";
    const notifies =
        (rule.actions as any[])?.some(
            (a: any) => a === PushRuleActionName.Notify || a === "notify",
        ) ?? false;
    if (!notifies) return "off";
    return ruleHasSound(rule) ? "loud" : "silent";
}

/**
 * Snapshot of the catch-all push rules that govern background notifications,
 * for diagnostics. "Rooms" (.m.rule.message) notifying = a push for every
 * message in every non-DM room.
 */
export interface PushRuleSummary {
    ruleId: string;
    label: string;
    enabled: boolean;
    level: PushRuleLevel;
}

export function getPushRuleSummary(): PushRuleSummary[] {
    return DEFAULT_PUSH_RULES.map((def) => {
        const rule = findRuleWithFallback(def.ruleId);
        return {
            ruleId: def.ruleId,
            label: def.label,
            enabled: !!rule && rule.enabled !== false,
            level: getDefaultPushRuleLevel(def.ruleId),
        };
    });
}

export async function setDefaultPushRuleLevel(
    ruleId: string,
    kind: PushRuleKind,
    level: PushRuleLevel,
): Promise<void> {
    if (!matrixClient) return;
    const client = matrixClient;

    // Queued: the id resolution below reads the same cache a concurrent write
    // would be refreshing, so it must run inside the queue too, not at call time.
    return pushRuleWriteQueue.run(async () => {
        try {
            await writeOneRule(ruleId, kind);
            // Rules this row drives together (polls: start/end, room/1:1).
            const siblings =
                DEFAULT_PUSH_RULES.find((r) => r.ruleId === ruleId)
                    ?.siblingRuleIds ?? [];
            for (const alternatives of siblings) {
                const id = alternatives.find((a) => findRule(a));
                if (!id) continue;
                const siblingKind =
                    Object.entries(getGlobalPushRules() ?? {}).find(
                        ([, rules]) => rules.some((r) => r.rule_id === id),
                    )?.[0] ?? kind;
                await writeOneRule(id, siblingKind as PushRuleKind);
            }
        } finally {
            pushRulesState.revision++;
        }
    });

    async function writeOneRule(ruleId: string, kind: PushRuleKind) {
        const ruleDef = DEFAULT_PUSH_RULES.find((r) => r.ruleId === ruleId);
        const defaultActions =
            ruleDef?.defaultActions ?? MESSAGE_DEFAULT_ACTIONS;

        // Dual-id rules (e.g. @room: primary .m.rule.is_room_mention, legacy
        // .m.rule.roomnotif fallback): write to whichever id actually exists in
        // this account's rules.
        const existingId = candidateRuleIds(ruleId).find((id) => findRule(id));
        const targetId = existingId ?? ruleId;
        // Server-default rules (dotted IDs) cannot be created — only
        // enabled/actions updated. Custom rules that don't exist yet must be
        // created with addPushRule.
        const isServerDefault = targetId.startsWith(".");

        const createRule = async (actions: any[]) => {
            const userId = client.getUserId() ?? "";
            const localpart = userId.startsWith("@")
                ? userId.slice(1).split(":")[0]
                : userId;
            const conditions = ruleDef?.conditions?.map((c: any) =>
                c.pattern === "SELF_USER_ID" ? { ...c, pattern: userId } : c,
            );
            const pattern =
                ruleDef?.pattern === "USERNAME_LOCALPART"
                    ? localpart
                    : ruleDef?.pattern;
            await client.addPushRule("global", kind, targetId, {
                actions,
                conditions,
                pattern,
            });
        };

        await setDefaultPushRuleLevelForClient(client, {
            ruleId,
            targetId,
            kind,
            level,
            defaultActions,
            label: ruleDef?.label ?? ruleId,
            createRule: isServerDefault ? null : createRule,
            readLevel: () => getDefaultPushRuleLevel(ruleId),
            applyOptimistic: (actions) => {
                const rule = findRule(targetId);
                if (!rule) return;
                rule.enabled = level !== "off";
                if (level !== "off") rule.actions = actions;
            },
        });
    }
}

/**
 * Whether every notification for this account is switched off server-side:
 * the `.m.rule.master` override is enabled. Other clients (Element's "Enable
 * notifications for this account") toggle it, and while it is on the server
 * pushes nothing but badge updates. Null until the rules have loaded.
 */
export function isAccountNotificationsDisabled(): boolean | null {
    void pushRulesState.revision;
    const global = getGlobalPushRules();
    if (!global) return null;
    const master = (global.override ?? []).find(
        (r: any) => r.rule_id === ".m.rule.master",
    );
    return !!master && master.enabled !== false;
}

/** Turn notifications for this account back on (disable `.m.rule.master`). */
export function enableAccountNotifications(): Promise<void> {
    return setAccountNotificationsDisabled(false);
}

/** Switch every notification for this account off (`disabled`) or on, by
 *  toggling the `.m.rule.master` override — what Element's "Enable
 *  notifications for this account" does. */
export async function setAccountNotificationsDisabled(
    disabled: boolean,
): Promise<void> {
    if (!matrixClient) return;
    const client = matrixClient;
    return pushRuleWriteQueue.run(async () => {
        try {
            await client.setPushRuleEnabled(
                "global",
                PushRuleKind.Override,
                ".m.rule.master",
                disabled,
            );
            await refreshCachedPushRules(client);
        } finally {
            pushRulesState.revision++;
        }
    });
}

/** Register (idempotent, best-effort) the client push rules that ring on an
 *  MSC4075 ring (see buildCallNotifyPushRules), so a device whose app is closed pushes an incoming
 *  CALL notification. Never throws into startup: on continuwuity this is
 *  redundant (it pushes m.call.notify by default), and on servers that don't,
 *  a failure just means no closed-device ring — not a broken session. */
export async function ensureCallNotifyPushRule(): Promise<void> {
    if (!matrixClient) return;
    const client = matrixClient;
    for (const r of buildCallNotifyPushRules()) {
        try {
            await client.addPushRule(
                "global",
                r.kind as never,
                r.ruleId,
                r.body as never,
            );
            await client.setPushRuleEnabled(
                "global",
                r.kind as never,
                r.ruleId,
                true,
            );
        } catch {
            // Already present or a transient failure — the rule is best-effort.
        }
    }
}

/**
 * Give every "mentions only" room the rule that lets its encrypted messages
 * reach the device's mention check (see utils/encryptedMentions), and drop the
 * ones left over from rooms changed on another client. Best-effort, never
 * throws; runs once push rules are loaded.
 */
export async function ensureEncryptedMentionRules(): Promise<void> {
    if (!matrixClient) return;
    const client = matrixClient;
    return pushRuleWriteQueue.run(async () => {
        try {
            const changed =
                await reconcileEncryptedMentionRulesForClient(client);
            if (changed > 0) pushRulesState.revision++;
        } catch {
            // Best-effort: retried on the next start.
        }
    });
}

// ── Per-room notification settings ────────────────────────────────────────

export function getRoomNotificationSetting(
    roomId: string,
): RoomNotificationSetting {
    void pushRulesState.revision;
    if (!matrixClient) return "default";
    return getRoomNotificationSettingForClient(matrixClient, roomId);
}

export async function setRoomNotificationSetting(
    roomId: string,
    setting: RoomNotificationSetting,
): Promise<void> {
    if (!matrixClient) return;
    const client = matrixClient;
    return pushRuleWriteQueue.run(async () => {
        try {
            await setRoomNotificationSettingForClient(client, roomId, setting);
        } catch (error) {
            // The settings panel toasts this message verbatim, and a raw
            // MatrixError stringifies to "[403] Forbidden (https://…/_matrix/
            // client/v3/pushrules/…)" — a URL and a status code are not an
            // explanation. Translate it the same way the default-rule writes do,
            // keeping the original in the console for diagnostics.
            console.warn(
                "[push rules] room notification write failed",
                roomId,
                error,
            );
            const room = client.getRoom(roomId);
            throw new Error(
                pushRuleFailureMessage(
                    room ? getRoomDisplayName(room) : t("client.thisRoom"),
                    classifyPushRuleWriteError(error),
                ),
            );
        } finally {
            pushRulesState.revision++;
        }
    });
}

// ── Keyword highlight rules (content-kind push rules) ─────────────────────

export type { KeywordBehavior, KeywordRuleView } from "$lib/utils/keywordRules";

/** Re-pull the canonical push-rule set into the SDK cache; never throws. */
async function refreshPushRulesCache(): Promise<void> {
    if (!matrixClient) return;
    await refreshCachedPushRules(matrixClient);
}

/** Reactive read: user keyword rules from the cached global.content set. */
export function getKeywordRules(): KeywordRuleView[] {
    void pushRulesState.revision;
    if (!matrixClient) return [];
    return keywordRulesFromContent(
        getGlobalPushRules()?.content as any[] | undefined,
    );
}

export async function addKeywordRule(
    pattern: string,
    behavior: KeywordBehavior,
): Promise<void> {
    if (!matrixClient) return;
    const client = matrixClient;
    // Dotted ids are reserved for server-default rules; a content rule whose
    // rule_id/pattern starts with "." would collide with them. Reject up front
    // so the error surfaces through the caller's catch (see NotificationSettings).
    if (pattern.startsWith(".")) {
        throw new Error(t("client.keywordCannotStartWith"));
    }
    return pushRuleWriteQueue.run(async () => {
        try {
            await client.addPushRule(
                "global",
                PushRuleKind.ContentSpecific,
                pattern, // rule_id == pattern (SDK URL-encodes it)
                { actions: keywordActions(behavior), pattern },
            );
        } finally {
            await refreshPushRulesCache();
            pushRulesState.revision++;
        }
    });
}

export async function setKeywordRuleBehavior(
    ruleId: string,
    behavior: KeywordBehavior,
): Promise<void> {
    if (!matrixClient) return;
    const client = matrixClient;
    return pushRuleWriteQueue.run(async () => {
        try {
            await client.setPushRuleActions(
                "global",
                PushRuleKind.ContentSpecific,
                ruleId,
                keywordActions(behavior),
            );
        } finally {
            await refreshPushRulesCache();
            pushRulesState.revision++;
        }
    });
}

export async function setKeywordRuleEnabled(
    ruleId: string,
    enabled: boolean,
): Promise<void> {
    if (!matrixClient) return;
    const client = matrixClient;
    return pushRuleWriteQueue.run(async () => {
        try {
            await client.setPushRuleEnabled(
                "global",
                PushRuleKind.ContentSpecific,
                ruleId,
                enabled,
            );
        } finally {
            await refreshPushRulesCache();
            pushRulesState.revision++;
        }
    });
}

export async function deleteKeywordRule(ruleId: string): Promise<void> {
    if (!matrixClient) return;
    const client = matrixClient;
    return pushRuleWriteQueue.run(async () => {
        try {
            await client.deletePushRule(
                "global",
                PushRuleKind.ContentSpecific,
                ruleId,
            );
        } finally {
            await refreshPushRulesCache();
            pushRulesState.revision++;
        }
    });
}

// "Mark as unread" (spec v1.12, MSC2867): a per-room account-data flag, as
// receipts can't move backwards (tuwunel and Synapse ignore older ones). The
// flag has no position, so the first unread message rides along in our own
// key, which other clients ignore; they still show the room unread.
const MARKED_UNREAD_TYPE = "m.marked_unread";
const LEGACY_MARKED_UNREAD_TYPE = "com.famedly.marked_unread";
const UNREAD_FROM_KEY = "moe.crafty.unread_from";

export interface UnreadFrom {
    /** The first message to show as unread. */
    eventId: string;
    ts: number;
}

/**
 * Whether the room is marked unread, and from which message when Zam marked
 * it (null when marked by the room menu or another client). Null when not
 * marked.
 */
export function getMarkedUnread(
    room: Room,
): { from: UnreadFrom | null } | null {
    if (locallyClearedUnread.has(room.roomId)) {
        // Still null until the account-data echo of our clear arrives; once it
        // does, the server agrees and the local override can go.
        const stillMarked = [
            MARKED_UNREAD_TYPE,
            LEGACY_MARKED_UNREAD_TYPE,
        ].some(
            (type) => room.getAccountData(type)?.getContent()?.unread === true,
        );
        if (!stillMarked) locallyClearedUnread.delete(room.roomId);
        return null;
    }
    for (const type of [MARKED_UNREAD_TYPE, LEGACY_MARKED_UNREAD_TYPE]) {
        const content = room.getAccountData(type)?.getContent();
        if (!content || typeof content.unread !== "boolean") continue;
        if (!content.unread) return null;
        const from = content[UNREAD_FROM_KEY];
        return {
            from:
                from &&
                typeof from.event_id === "string" &&
                typeof from.ts === "number"
                    ? { eventId: from.event_id, ts: from.ts }
                    : null,
        };
    }
    return null;
}

/** Mark the room unread, from `from` when given (a message's "Mark as unread"). */
export async function markRoomUnread(
    roomId: string,
    from: UnreadFrom | null,
): Promise<void> {
    if (!matrixClient) return;
    // The user re-marked the room: an earlier local clear no longer applies.
    locallyClearedUnread.delete(roomId);
    await matrixClient.setRoomAccountData(
        roomId,
        MARKED_UNREAD_TYPE as never,
        {
            unread: true,
            ...(from
                ? { [UNREAD_FROM_KEY]: { event_id: from.eventId, ts: from.ts } }
                : {}),
        } as never,
    );
}

/**
 * Mark the room unread from its newest message (the room menu's "Mark as
 * unread"). Returns where it marked from, or null when nothing is loaded.
 */
export async function markRoomUnreadFromLatest(
    roomId: string,
): Promise<UnreadFrom | null> {
    const room = matrixClient?.getRoom(roomId);
    if (!room) return null;
    const events = room.getLiveTimeline().getEvents();
    let latest: MatrixEvent | undefined;
    for (let i = events.length - 1; i >= 0 && !latest; i--)
        if (
            isNotificationEvent(events[i]) &&
            events[i].getId()?.startsWith("$")
        )
            latest = events[i];
    const from = latest
        ? { eventId: latest.getId()!, ts: latest.getTs() }
        : null;
    await markRoomUnread(roomId, from);
    return from;
}

const clearingMarkedUnread = new Set<string>();
/** Drop the room's "marked unread" flag (both the stable and legacy types). */
export async function clearMarkedUnread(roomId: string): Promise<void> {
    if (!matrixClient || clearingMarkedUnread.has(roomId)) return;
    const room = matrixClient.getRoom(roomId);
    if (!room) return;
    // Clear it locally first so the room reads as read for the whole PUT
    // round-trip, which can be seconds on a slow proxy. Rolled back below on failure.
    locallyClearedUnread.add(roomId);
    notifyLocalUnreadChange(roomId);
    clearingMarkedUnread.add(roomId);
    try {
        for (const type of [MARKED_UNREAD_TYPE, LEGACY_MARKED_UNREAD_TYPE]) {
            if (room.getAccountData(type)?.getContent()?.unread === true)
                await matrixClient.setRoomAccountData(
                    roomId,
                    type as never,
                    {
                        unread: false,
                    } as never,
                );
        }
    } catch (err) {
        console.warn("Clearing marked-unread failed:", err);
        // The server still says unread: drop the override so the flag shows again.
        locallyClearedUnread.delete(roomId);
        notifyLocalUnreadChange(roomId);
    } finally {
        clearingMarkedUnread.delete(roomId);
    }
}

/** Calls back with the room id whenever a room's marked-unread flag changes,
 *  including the optimistic local clear and its rollback. */
export function onMarkedUnreadChange(
    callback: (roomId: string) => void,
): () => void {
    localUnreadListeners.add(callback);
    if (!matrixClient) {
        return () => {
            localUnreadListeners.delete(callback);
        };
    }
    const handler = (event: MatrixEvent, room: Room) => {
        const type = event.getType();
        if (type === MARKED_UNREAD_TYPE || type === LEGACY_MARKED_UNREAD_TYPE)
            callback(room.roomId);
    };
    matrixClient.on(RoomEvent.AccountData as never, handler as never);
    return () => {
        localUnreadListeners.delete(callback);
        matrixClient?.off(RoomEvent.AccountData as never, handler as never);
    };
}

export function onAnyReceiptEvent(
    callback: (event: MatrixEvent, room: Room) => void,
): () => void {
    if (!matrixClient) return () => {};
    matrixClient.on(RoomEvent.Receipt as never, callback as never);
    return () =>
        matrixClient?.off(RoomEvent.Receipt as never, callback as never);
}

export async function sendEdit(
    roomId: string,
    eventId: string,
    newText: string,
    formattedBody?: string,
    originalMentions?: Mentions,
    // Media fields (see mediaEditBase) when editing a media caption; the
    // replacement must restate the whole media content, not just the text.
    mediaBase?: Record<string, unknown>,
    // Mentions the editor resolved from the new body (pills and typed MXIDs).
    newMentions?: { userIds?: string[]; room?: boolean },
): Promise<string> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    // A placeholder's initial edit still in flight must land before this one,
    // or it would overwrite the user's text (see hiddenHistorySend.ts).
    const owner = captureClient();
    await waitForInitialEdit(eventId);
    const client = ownedClientOrThrow(owner);
    // v1.7 mentions module: split m.mentions across the replacement halves —
    // top-level carries only the mentions NEWLY introduced by this revision;
    // m.new_content carries the resolved final set. Conservative: original
    // mentions are never dropped (see computeEditMentions).
    const { topLevel, resolved } = computeEditMentions(
        originalMentions,
        newText,
        newMentions,
    );
    const newContent: Record<string, unknown> = hideThemeCodes({
        ...(mediaBase ?? { msgtype: "m.text" }),
        body: newText,
        "m.mentions": resolved,
        ...(formattedBody
            ? {
                  format: "org.matrix.custom.html",
                  formatted_body: formattedBody,
              }
            : {}),
    });
    const res = await client.sendEvent(
        roomId,
        "m.room.message" as never,
        withUrlPreviewHints(
            // The top level carries its own hidden codes (other clients read
            // it); Zam reads m.new_content, which carries the same list.
            hideThemeCodes({
                ...(mediaBase ?? { msgtype: "m.text" }),
                body: `* ${newText}`,
                ...(formattedBody
                    ? {
                          format: "org.matrix.custom.html",
                          formatted_body: `* ${formattedBody}`,
                      }
                    : {}),
                "m.mentions": topLevel,
                "m.new_content": newContent,
                "m.relates_to": { rel_type: "m.replace", event_id: eventId },
            }),
        ) as never,
    );
    const editId = res.event_id;
    void updateInvitePreview(roomId, eventId, newText);
    // In "latest" and "hidden" modes an earlier version must not outlive this
    // one. The sweep is background work; redactEditsOf logs its own failures.
    if (settingsState.editHistoryMode !== "full")
        void redactEditsOf(roomId, eventId, editId).catch((err) =>
            console.warn("[redactEditsOf] sweep failed", err),
        );
    return editId;
}

const roomUpdateSubscribers = new Set<() => void>();

/** Re-run every onRoomUpdate subscriber (room lists re-derive). */
export function notifyRoomUpdate(): void {
    for (const cb of roomUpdateSubscribers) cb();
}

export function onRoomUpdate(callback: () => void): () => void {
    if (!matrixClient) return () => {};
    roomUpdateSubscribers.add(callback);
    const syncHandler = (state: string) => {
        if (state === "PREPARED" || state === "SYNCING") callback();
    };
    matrixClient.on(ClientEvent.Sync, syncHandler as never);
    matrixClient.on("Room.myMembership" as never, callback as never);
    matrixClient.on(RoomEvent.Tags as never, callback as never);
    return () => {
        roomUpdateSubscribers.delete(callback);
        matrixClient?.off(ClientEvent.Sync, syncHandler as never);
        matrixClient?.off("Room.myMembership" as never, callback as never);
        matrixClient?.off(RoomEvent.Tags as never, callback as never);
    };
}

/**
 * Backfill batch size. Deliberately small: every paged-in event is parsed,
 * built into a MatrixEvent, and mounted as a Svelte message component
 * synchronously inside the `/messages` response handler — a JS-bound frame
 * whose cost scales with the batch (measured: ~28 rows ≈ a ~50ms frame at
 * depth). A smaller batch splits that into two cheaper frames, so scroll-up
 * stutters less; the trade is more frequent, lighter loads.
 */
const BACKFILL_BATCH = 15;

/**
 * Page one batch into the oldest timeline of the live chain. Resolves whether
 * more history remains.
 *
 * Deliberately NOT client.scrollback(): that legacy API (a) always pages into
 * the live timeline, so after a gap join its token keeps advancing while the
 * events land in the older timeline the UI never read, and (b) treats ANY
 * empty /messages chunk as the start of history. Synapse returns empty chunks
 * with a valid `end` when a whole page is invisible to us (busy public rooms
 * hit this constantly), which ended the timeline mid-history.
 * paginateEventTimeline only stops when the server omits `end`.
 */
const BATCH_DECRYPT_TIMEOUT_MS = 2_000;

/**
 * Wait briefly for encrypted events in a freshly paged batch to finish
 * decrypting before callers filter and measure what actually rendered.
 */
async function awaitBatchDecryption(
    client: MatrixClient,
    events: readonly MatrixEvent[],
    timeoutMs = BATCH_DECRYPT_TIMEOUT_MS,
): Promise<void> {
    const pending: Promise<unknown>[] = [];
    for (const e of events) {
        if (
            e.getType() === "m.room.encrypted" &&
            !e.isRedacted() &&
            !e.isDecryptionFailure() &&
            (e.isBeingDecrypted() || e.shouldAttemptDecryption())
        ) {
            pending.push(client.decryptEventIfNeeded(e).catch(() => {}));
        }
    }
    if (pending.length === 0) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
        await Promise.race([
            Promise.all(pending),
            new Promise<void>((resolve) => {
                timer = setTimeout(resolve, timeoutMs);
            }),
        ]);
    } finally {
        if (timer !== undefined) clearTimeout(timer);
    }
}

async function paginateLiveChain(
    client: MatrixClient,
    room: Room,
    limit: number,
): Promise<boolean> {
    const oldest = liveTimelineChain(room)[0];
    // No token means start of history. Never paginate without one: a token-
    // less /messages returns the NEWEST events, which would be prepended.
    if (oldest.getPaginationToken(Direction.Backward)) {
        await client.paginateEventTimeline(oldest, { backwards: true, limit });
        await awaitBatchDecryption(client, liveChainEvents(room));
    }
    // The page may have joined a further-back timeline; its token decides.
    return !!liveTimelineChain(room)[0].getPaginationToken(Direction.Backward);
}

/**
 * Page one batch of older history into the live timeline. Returns whether
 * more history remains.
 *
 * "No new events added" is NOT the end-of-history signal: after a gappy
 * sync resets the timeline, pagination restarts near "now" and the first
 * batches are all duplicates of already-known events — but the token still
 * advances past them. Treating an all-duplicate batch as the end froze
 * pagination permanently in busy rooms. The reliable signal is the SDK
 * nulling the backward token, which it only does on an empty server page.
 */
// When each oldest timeline last re-asked the server for older history.
const historyStartChecks = new WeakMap<EventTimeline, number>();

/**
 * Pagination that ended before m.room.create may have ended early: right
 * after a federated join the homeserver can answer /messages before it has
 * backfilled the room, and that one empty page left a new room showing only
 * the join until a restart. Ask again from the oldest event we hold
 * (shouldRecheckHistoryStart has the rules).
 */
async function recheckHistoryStart(
    owner: ClientOwnership<MatrixClient>,
    room: Room,
): Promise<void> {
    const oldest = liveTimelineChain(room)[0];
    if (oldest.getPaginationToken(Direction.Backward)) return;
    const first = oldest.getEvents()[0];
    const now = Date.now();
    if (
        !shouldRecheckHistoryStart({
            oldestEventType: first?.getType(),
            oldestEventId: first?.getId(),
            lastCheckAt: historyStartChecks.get(oldest),
            now,
        })
    )
        return;
    historyStartChecks.set(oldest, now);
    await primeBackwardTokenBefore(
        owner,
        oldest,
        room.roomId,
        first!.getId()!,
    ).catch((err) => console.warn("Re-checking history start failed:", err));
}

export async function loadPreviousMessages(
    room: Room,
    limit = BACKFILL_BATCH,
): Promise<boolean> {
    if (!matrixClient) return false;
    const owner = captureOwnership(matrixClient, clientGeneration);
    const timeline = room.getLiveTimeline();
    // Once older timelines are linked behind the live one, the live
    // timeline's own token is irrelevant: the chain's oldest end is where
    // history continues, and no priming applies.
    const linked = liveTimelineChain(room).length > 1;
    const hasBackwardToken =
        linked || !!timeline.getPaginationToken(Direction.Backward);
    // Sliding sync can hand over a room with a short (or all-hidden) timeline
    // and no prev_batch even though older history exists, which scrollback()
    // would read as "start of history" and the room would open as empty. Probe
    // once per live timeline; the once-only guard is what keeps a genuinely complete
    // room from being re-primed (and re-paged) forever.
    const slidingProbe =
        isUsingSlidingSync() &&
        !hasBackwardToken &&
        claimSlidingProbe(timeline);
    if (
        slidingProbe ||
        shouldPrimePaginationToken({
            hasBackwardToken,
            timelineEventCount: timeline.getEvents().length,
        })
    ) {
        // A timeline that was never primed makes scrollback() a silent no-op,
        // and the return below would then report "no more history" — which
        // latches pagination off for the session and leaves the room
        // permanently empty. Happens to a healed room whose boot-time backfill
        // threw. Ask the server before concluding anything.
        await primeBackwardToken(owner, room).catch((err) =>
            console.warn("Priming backward pagination token failed:", err),
        );
    } else {
        await recheckHistoryStart(owner, room);
    }
    // Skip rather than return false when a successor client took the slot: a
    // false return latches canLoadMore off for the session (setMessages
    // preserves it and MessageArea never remounts), killing scroll-up in the
    // room for good. The token below is the honest answer either way.
    const client = ownedClient(owner);
    if (!client) {
        return !!liveTimelineChain(room)[0].getPaginationToken(
            Direction.Backward,
        );
    }
    return paginateLiveChain(client, room, limit);
}

function oldestChainTimestamp(room: Room, beforeTs?: number): number {
    let oldest = Infinity;
    for (const e of liveChainEvents(room)) {
        const ts = e.getTs();
        if (ts > 0 && ts < oldest) oldest = ts;
    }
    if (beforeTs !== undefined && Number.isFinite(beforeTs)) {
        oldest = Math.min(oldest, beforeTs);
    }
    return oldest;
}

/**
 * Skip a large stretch of invisible events during scrollback by asking the
 * local encrypted-room index for the newest covered message timestamp older
 * than the current timeline edge, resolving it via `timestamp_to_event`, and
 * splicing its `/context` page onto the oldest timeline in the live chain.
 */
export async function jumpBackwardViaIndex(
    room: Room,
    beforeTs?: number,
): Promise<{ jumped: boolean; hasMore: boolean; targetTs: number | null }> {
    if (!matrixClient || settingsState.showAllEvents || !isEventIndexActive()) {
        return { jumped: false, hasMore: true, targetTs: null };
    }
    const owner = captureOwnership(matrixClient, clientGeneration);
    const oldest = liveTimelineChain(room)[0];
    if (!oldest.getPaginationToken(Direction.Backward)) {
        return { jumped: false, hasMore: false, targetTs: null };
    }
    const oldestRawTs = oldestChainTimestamp(room, beforeTs);
    if (!Number.isFinite(oldestRawTs) || oldestRawTs <= 0) {
        return { jumped: false, hasMore: true, targetTs: null };
    }
    try {
        const targetTs = await findPreviousIndexedMessageTs(
            room.roomId,
            oldestRawTs,
        );
        if (targetTs === null || targetTs >= oldestRawTs) {
            return { jumped: false, hasMore: true, targetTs: null };
        }
        const client = ownedClient(owner);
        if (!client) {
            return {
                jumped: false,
                hasMore: !!liveTimelineChain(room)[0].getPaginationToken(
                    Direction.Backward,
                ),
                targetTs: null,
            };
        }
        const timelineSet = room.getUnfilteredTimelineSet();
        let anchor = await timestampToEventAnchor(
            room.roomId,
            targetTs,
            Direction.Forward,
        );
        if (
            !anchor ||
            anchor.ts >= oldestRawTs ||
            timelineSet.getTimelineForEvent(anchor.eventId)
        ) {
            anchor = await timestampToEventAnchor(
                room.roomId,
                targetTs,
                Direction.Backward,
            );
        }
        if (
            !anchor ||
            anchor.ts >= oldestRawTs ||
            timelineSet.getTimelineForEvent(anchor.eventId)
        ) {
            return { jumped: false, hasMore: true, targetTs };
        }
        type RawContextEvent = Partial<IEvent> & {
            event_id?: unknown;
            origin_server_ts?: unknown;
        };
        const res = await client.http.authedRequest<{
            start?: string;
            end?: string;
            event?: RawContextEvent;
            events_before?: RawContextEvent[];
            events_after?: RawContextEvent[];
            state?: RawContextEvent[];
        }>(
            Method.Get,
            `/rooms/${encodeURIComponent(room.roomId)}/context/${encodeURIComponent(anchor.eventId)}`,
            {
                limit: "30",
                filter: JSON.stringify(Filter.LAZY_LOADING_MESSAGES_FILTER),
            },
        );
        const liveClient = ownedClient(owner);
        const targetTimeline = liveTimelineChain(room)[0];
        if (
            !liveClient ||
            !targetTimeline.getPaginationToken(Direction.Backward) ||
            !res?.event
        ) {
            return {
                jumped: false,
                hasMore: !!targetTimeline.getPaginationToken(
                    Direction.Backward,
                ),
                targetTs,
            };
        }
        const currentOldestTs = oldestChainTimestamp(room);
        if (
            !(anchor.ts < currentOldestTs) ||
            timelineSet.getTimelineForEvent(anchor.eventId)
        ) {
            return { jumped: false, hasMore: true, targetTs };
        }
        const olderAfter = (res.events_after ?? [])
            .filter(
                (e) =>
                    typeof e.origin_server_ts === "number" &&
                    e.origin_server_ts < currentOldestTs,
            )
            .reverse();
        const rawList = [
            ...olderAfter,
            res.event,
            ...(res.events_before ?? []),
        ].filter(
            (e): e is RawContextEvent & { event_id: string } =>
                typeof e?.event_id === "string" &&
                !timelineSet.getTimelineForEvent(e.event_id),
        );
        const mapper = liveClient.getEventMapper();
        if (res.state?.length) {
            targetTimeline
                .getState(EventTimeline.BACKWARDS)
                ?.setUnknownStateEvents(res.state.map((s) => mapper(s)));
        }
        const mapped = rawList.map((e) => mapper(e));
        const [timelineEvents, threadedEvents, unknownRelations] =
            room.partitionThreadedEvents(mapped);
        timelineSet.addEventsToTimeline(
            timelineEvents,
            true,
            false,
            targetTimeline,
            res.start ?? null,
        );
        if (threadedEvents.length > 0) {
            liveClient.processThreadEvents(room, threadedEvents, true);
        }
        liveClient.processAggregatedTimelineEvents(room, timelineEvents);
        for (const rel of unknownRelations) {
            room.relations.aggregateChildEvent(rel);
        }
        gappyStickerRooms.add(room.roomId);
        skippedHistoryRooms.add(room.roomId);
        await awaitBatchDecryption(liveClient, timelineEvents);
        return {
            jumped: true,
            hasMore: !!liveTimelineChain(room)[0].getPaginationToken(
                Direction.Backward,
            ),
            targetTs,
        };
    } catch {
        return { jumped: false, hasMore: true, targetTs: null };
    }
}

/**
 * Page a room's newest history into its live timeline before the room is
 * opened (stores/roomPrefetch.svelte.ts). It goes through loadPreviousMessages,
 * the scroll-up path, so the room view (which reads the live chain through
 * getTimelineMessages) shows these events on open with no request. A page the
 * view asks for meanwhile shares this request (the SDK dedupes in-flight
 * pagination). Joined rooms only; a failure throws and the caller drops it.
 */
export async function prefetchRoomTimeline(
    roomId: string,
    limit: number,
): Promise<void> {
    if (!matrixClient) return;
    const room = lookupRoom(roomId);
    if (!room || room.getMyMembership() !== "join") return;
    await loadPreviousMessages(room, limit);
}

/** Events held by a room's live chain: the prefetch's "already loaded" measure. */
export function getLoadedEventCount(roomId: string): number {
    const room = lookupRoom(roomId);
    return room ? liveChainEvents(room).length : 0;
}

// Reply previews reference events that are often outside the loaded
// timeline window. Fetch them individually, promise-cached so concurrent
// renders of the same reply share one request; failures aren't cached so
// a later re-render can retry.
const MAX_SINGLE_EVENT_CACHE = 500;
const singleEventCache = new Map<string, Promise<MatrixEvent | null>>();
onSessionTeardown(() => singleEventCache.clear());

/** Longest a fetched message waits for its newest edit. */
const SINGLE_EVENT_EDIT_MS = 2000;

/** Whether an edit of this event would change what is shown. */
function canHaveEdits(event: MatrixEvent): boolean {
    return (
        !!event.getId()?.startsWith("$") &&
        !event.isState() &&
        !event.isRedacted() &&
        event.getType() !== "m.sticker"
    );
}

/** Give a message fetched on its own its newest edit. Never rejects. */
async function applyNewestEdit(
    event: MatrixEvent,
    owner: ClientOwnership<MatrixClient>,
): Promise<void> {
    if (!ownedClient(owner)) return;
    const room = owner.client.getRoom(event.getRoomId());
    if (!room || !canHaveEdits(event)) return;
    await loadNewestEdit(
        owner.client,
        room,
        event,
        () => !!ownedClient(owner),
    ).catch((err) => console.warn("Could not load a message's edits:", err));
}

/** Apply an edit from sync to the fetched copy of its message, if any. */
async function editFetchedCopy(edit: MatrixEvent): Promise<void> {
    const client = matrixClient;
    const rel = edit.getRelation();
    if (!client || rel?.rel_type !== "m.replace" || !rel.event_id) return;
    const cached = singleEventCache.get(`${edit.getRoomId()}|${rel.event_id}`);
    if (!cached) return;
    await client.decryptEventIfNeeded(edit).catch(() => {});
    const copy = await cached;
    if (copy) applyKnownEdits([copy]);
}

export function fetchSingleEvent(
    roomId: string,
    eventId: string,
    // Off where the message has only just been sent (a push). "later" does not
    // wait for the edit: it is applied to the message when it comes.
    opts: { newestEdit?: boolean | "later" } = {},
): Promise<MatrixEvent | null> {
    if (!matrixClient) return Promise.resolve(null);
    const owner = captureClient();
    const key = `${roomId}|${eventId}`;
    let promise = singleEventCache.get(key);
    if (promise) {
        singleEventCache.delete(key);
        singleEventCache.set(key, promise);
        return promise;
    }
    promise = matrixClient
        .fetchRoomEvent(roomId, eventId)
        .then(async (raw) => {
            const ev = matrixClient!.getEventMapper()(raw);
            // The mapper kicks off decryption but returns synchronously, so a
            // reply target from an encrypted room would otherwise resolve
            // still-encrypted and render as "Original message unavailable".
            // A one-off fetched event is not attached to a room's re-emitter,
            // so the client's Decrypted listener never fires for it (no
            // timelineTick bump) — await it here instead. No-op when the room
            // is unencrypted.
            await matrixClient!.decryptEventIfNeeded(ev);
            if (
                ev.isDecryptionFailure() &&
                singleEventCache.get(key) === promise
            ) {
                singleEventCache.delete(key);
            }
            if (opts.newestEdit !== false) {
                // A slow answer must not hold up the message; the edit is
                // applied to it when it comes.
                const edit = applyNewestEdit(ev, owner);
                if (opts.newestEdit !== "later")
                    await Promise.race([
                        edit,
                        new Promise((r) => setTimeout(r, SINGLE_EVENT_EDIT_MS)),
                    ]);
            }
            return ev;
        })
        .catch(() => {
            if (singleEventCache.get(key) === promise)
                singleEventCache.delete(key);
            return null;
        });
    singleEventCache.set(key, promise);
    while (singleEventCache.size > MAX_SINGLE_EVENT_CACHE) {
        const oldest = singleEventCache.keys().next().value;
        if (oldest === undefined) break;
        singleEventCache.delete(oldest);
    }
    return promise;
}

/**
 * Wait briefly for a fetched or local encrypted event to decrypt as room keys
 * arrive, retrying once mid-wait. Never throws.
 */
export async function waitForEventDecryption(
    roomId: string,
    eventId: string,
    initialEv: MatrixEvent | null,
    timeoutMs: number,
): Promise<MatrixEvent | null> {
    const client = matrixClient;
    if (!client) return initialEv;

    const isClear = (e: MatrixEvent | null | undefined): boolean =>
        !!e && !e.isDecryptionFailure() && e.getType() !== "m.room.encrypted";

    const localNow = client.getRoom(roomId)?.findEventById(eventId);
    if (localNow && isClear(localNow)) return localNow;
    if (initialEv && isClear(initialEv)) return initialEv;

    const targetEv = localNow ?? initialEv;

    return await new Promise<MatrixEvent | null>((resolve) => {
        let settled = false;
        let retryTimer: ReturnType<typeof setTimeout> | undefined;
        let timeoutTimer: ReturnType<typeof setTimeout> | undefined;

        const finish = (result: MatrixEvent | null) => {
            if (settled) return;
            settled = true;
            if (retryTimer !== undefined) clearTimeout(retryTimer);
            if (timeoutTimer !== undefined) clearTimeout(timeoutTimer);
            client.off(
                MatrixEventEvent.Decrypted as never,
                onDecrypted as never,
            );
            resolve(result);
        };

        const onDecrypted = (ev: MatrixEvent) => {
            if (ev.getId() === eventId && isClear(ev)) {
                finish(ev);
            }
        };

        client.on(MatrixEventEvent.Decrypted as never, onDecrypted as never);

        retryTimer = setTimeout(
            () => {
                const latest =
                    client.getRoom(roomId)?.findEventById(eventId) ?? targetEv;
                if (isClear(latest)) {
                    finish(latest);
                    return;
                }
                const backend = (
                    client as unknown as {
                        cryptoBackend?: Parameters<
                            MatrixEvent["attemptDecryption"]
                        >[0];
                    }
                ).cryptoBackend;
                if (latest && backend && latest.isDecryptionFailure()) {
                    void latest
                        .attemptDecryption(backend, { isRetry: true })
                        .then(() => {
                            if (isClear(latest)) finish(latest);
                        })
                        .catch(() => {});
                }
            },
            Math.min(500, timeoutMs),
        );

        timeoutTimer = setTimeout(() => {
            const latest =
                client.getRoom(roomId)?.findEventById(eventId) ?? targetEv;
            finish(isClear(latest) ? latest : initialEv);
        }, timeoutMs);
    });
}

/** Pages backwards until `eventId` appears in the live timeline or `maxBatches` is exhausted.
 *  Returns true if the event was found. */
export async function loadMessagesUntilEvent(
    room: Room,
    eventId: string,
    maxBatches = 40,
): Promise<boolean> {
    if (!matrixClient) return false;
    for (let i = 0; i < maxBatches; i++) {
        if (liveChainEvents(room).some((e) => e.getId() === eventId))
            return true;
        // All-duplicate batches happen after gappy-sync timeline resets and
        // must not abort the walk — only a null token means no more history.
        if (!(await paginateLiveChain(matrixClient, room, 50))) break;
    }
    return liveChainEvents(room).some((e) => e.getId() === eventId);
}

/** Builds a paginating timeline window centred on `eventId`, WITHOUT disturbing
 *  the live timeline. Unlike a one-shot context snapshot, the returned window can
 *  be paginated in both directions as the user scrolls (see paginateContextWindow)
 *  and reports when it has caught up to the live edge (see contextWindowCanPaginate)
 *  — that is what lets a jump-to-message view scroll freely and rejoin the present.
 *  Returns null if the event's timeline can't be loaded. */
export async function createContextWindow(
    room: Room,
    eventId: string,
    windowSize = CONTEXT_WINDOW_SIZE,
): Promise<TimelineWindow | null> {
    if (!matrixClient) return null;
    const owner = captureOwnership(matrixClient, clientGeneration);
    const prefetched = takePrefetchedWindow(room.roomId, eventId, windowSize);
    if (prefetched) {
        const win = await prefetched.catch(() => null);
        if (!ownedClient(owner)) return null;
        if (win) {
            showContextWindow(room, win);
            return win;
        }
    }
    const win = await loadContextWindow(room, eventId, windowSize);
    if (!win || !ownedClient(owner)) return null;
    showContextWindow(room, win);
    return win;
}

const CONTEXT_WINDOW_SIZE = 50;

/** How long a jump waits for its target row to decrypt before giving up on it.
 *  Rows still being decrypted are left out of the view, so a window shown before
 *  the target is ready leaves the jump with no target. */
const JUMP_TARGET_DECRYPT_TIMEOUT_MS = 10_000;
/** How long a jump lets the rest of its window decrypt before showing it. */
const JUMP_REST_DECRYPT_TIMEOUT_MS = 250;

/**
 * Loads the messages around `eventId` with one `/context` request. Our own
 * request, because the SDK's (TimelineWindow.load on an event it does not
 * know) asks for the event alone, and its neighbours then cost a second one.
 */
async function loadContextWindow(
    room: Room,
    eventId: string,
    windowSize: number,
    targetFirst = false,
): Promise<TimelineWindow | null> {
    if (!matrixClient) return null;
    const owner = captureOwnership(matrixClient, clientGeneration);
    const { client } = owner;
    let res: RawContext<Partial<IEvent>>;
    try {
        res = await client.http.authedRequest<RawContext<Partial<IEvent>>>(
            Method.Get,
            `/rooms/${encodeURIComponent(room.roomId)}/context/${encodeURIComponent(eventId)}`,
            {
                limit: String(windowSize),
                filter: JSON.stringify(Filter.LAZY_LOADING_MESSAGES_FILTER),
            },
        );
    } catch {
        return null;
    }
    if (!ownedClient(owner) || !res?.event) return null;
    // A private timeline set, NOT the room's unfiltered one. Sync appends via
    // addLiveEvent, which silently drops any event another timeline in the
    // same set already holds, so a window built in the room's set while sync
    // was behind (every notification tap on a resumed app) swallowed the
    // newest messages: they showed in the context view, then vanished when it
    // handed back to the live timeline, which never received them. Nothing
    // sync does can see or reset this set.
    const timelineSet = new EventTimelineSet(
        room,
        { timelineSupport: true },
        client,
    );
    const threadRoots = fillContextTimeline(
        client,
        room,
        timelineSet,
        eventId,
        res,
    );
    const timeline = timelineSet.getTimelineForEvent(eventId);
    if (!threadRoots || !timeline) return null;
    const window = createDetachedWindow(client, room, timelineSet);
    // Sends nothing: the set holds the event. The size is centred on the
    // event, which can sit at either end, so this takes in every message.
    await window.load(eventId, 2 * timeline.getEvents().length + 2);
    const events = window.getEvents();
    if (targetFirst) {
        await targetThenRest(
            awaitBatchDecryption(
                client,
                events.filter((e) => e.getId() === eventId),
                JUMP_TARGET_DECRYPT_TIMEOUT_MS,
            ),
            awaitBatchDecryption(client, events),
            JUMP_REST_DECRYPT_TIMEOUT_MS,
        );
    } else {
        await awaitBatchDecryption(client, events);
    }
    if (!ownedClient(owner)) return null;
    contextWindowRooms.set(window, room);
    windowTimelineSets.set(window, timelineSet);
    pendingThreadRoots.set(window, threadRoots);
    return window;
}

const contextWindowRooms = new WeakMap<TimelineWindow, Room>();
const windowTimelineSets = new WeakMap<TimelineWindow, EventTimelineSet>();
/** Thread roots in a window not shown yet (see showContextWindow). */
const pendingThreadRoots = new WeakMap<TimelineWindow, MatrixEvent[]>();

/**
 * Call when a window is about to be shown. Lets edits and deletions find its
 * messages, and starts the threads it holds: each start sends requests, so a
 * window that is only prefetched must not start any.
 */
function showContextWindow(room: Room, win: TimelineWindow): void {
    const set = windowTimelineSets.get(win);
    if (set) rememberContextTimelineSet(room.roomId, set);
    const roots = pendingThreadRoots.get(win);
    if (!roots) return;
    pendingThreadRoots.delete(win);
    if (roots.length > 0) matrixClient?.processThreadRoots(room, roots, false);
}

// Windows built ahead of time at an unread room's read position
// (stores/roomPrefetch.svelte.ts), one per room. The room view opens an unread
// room there, so a slow connection shows the unread messages at once. Each is
// taken once: its holder pages it as the user scrolls.
interface PrefetchedWindow {
    eventId: string;
    windowSize: number;
    client: MatrixClient;
    at: number;
    window: Promise<TimelineWindow | null>;
}
const prefetchedWindows = new Map<string, PrefetchedWindow>();
/** Rooms with a window held at once; the oldest goes first. */
const MAX_PREFETCHED_WINDOWS = 12;

function prunePrefetchedWindows(): void {
    const now = Date.now();
    for (const [roomId, entry] of prefetchedWindows) {
        if (
            entry.client !== matrixClient ||
            now - entry.at >= ANCHOR_WINDOW_TTL_MS
        )
            prefetchedWindows.delete(roomId);
    }
}

function takePrefetchedWindow(
    roomId: string,
    eventId: string,
    windowSize: number,
): Promise<TimelineWindow | null> | null {
    prunePrefetchedWindows();
    const entry = prefetchedWindows.get(roomId);
    if (!entry || entry.eventId !== eventId || entry.windowSize !== windowSize)
        return null;
    prefetchedWindows.delete(roomId);
    return entry.window;
}

/** The read-position event a usable prefetched window of the room sits at. */
export function getPrefetchedAnchor(roomId: string): string | null {
    prunePrefetchedWindows();
    return prefetchedWindows.get(roomId)?.eventId ?? null;
}

/**
 * Build the window the room view will open an unread room at, before it is
 * opened (stores/roomPrefetch.svelte.ts). createContextWindow hands it over
 * when asked for the same event, also while it is still loading. A failure
 * throws and drops the entry, so the room view loads its own.
 */
export async function prefetchContextWindow(
    roomId: string,
    eventId: string,
): Promise<void> {
    const client = matrixClient;
    if (!client) return;
    const room = lookupRoom(roomId);
    if (!room || room.getMyMembership() !== "join") return;
    const window = loadContextWindow(room, eventId, CONTEXT_WINDOW_SIZE);
    const entry: PrefetchedWindow = {
        eventId,
        windowSize: CONTEXT_WINDOW_SIZE,
        client,
        at: Date.now(),
        window,
    };
    prefetchedWindows.delete(roomId);
    prefetchedWindows.set(roomId, entry);
    while (prefetchedWindows.size > MAX_PREFETCHED_WINDOWS) {
        const oldest = prefetchedWindows.keys().next().value;
        if (oldest === undefined) break;
        prefetchedWindows.delete(oldest);
    }
    const win = await window.catch((err) => {
        if (prefetchedWindows.get(roomId) === entry)
            prefetchedWindows.delete(roomId);
        throw err;
    });
    if (!win && prefetchedWindows.get(roomId) === entry)
        prefetchedWindows.delete(roomId);
}

/** A jump window is kept this long before it counts as stale. */
const JUMP_WINDOW_TTL_MS = 30_000;

/** The one window a jump is loading or has loaded. Kept apart from
 *  prefetchedWindows, so a jump never evicts a room's unread window. */
let jumpWindow: {
    roomId: string;
    eventId: string;
    client: MatrixClient;
    at: number;
    window: Promise<TimelineWindow | null>;
} | null = null;
onSessionTeardown(() => {
    jumpWindow = null;
});

/** Starts loading the jump window for `eventId`, unless one is already loading
 *  or the event is already shown. */
function startJumpWindow(room: Room, eventId: string): void {
    const client = matrixClient;
    if (!client) return;
    const held = jumpWindow;
    if (
        held &&
        held.client === client &&
        held.roomId === room.roomId &&
        held.eventId === eventId &&
        Date.now() - held.at < JUMP_WINDOW_TTL_MS
    )
        return;
    if (getPrefetchedAnchor(room.roomId) === eventId) return;
    jumpWindow = {
        roomId: room.roomId,
        eventId,
        client,
        at: Date.now(),
        window: loadContextWindow(
            room,
            eventId,
            CONTEXT_WINDOW_SIZE,
            true,
        ).catch(() => null),
    };
}

/**
 * Starts loading the window a jump to `eventId` will show. Started when a jump
 * button is hovered or pressed, and by the jump itself, so the window loads
 * alongside the thread lookup.
 */
export function prefetchJump(roomId: string, eventId: string): void {
    const room = lookupRoom(roomId);
    if (!matrixClient || !room || room.getMyMembership() !== "join") return;
    if (isInLiveTimeline(room, eventId) || !isInitialSyncComplete()) return;
    if (isSyncStale()) return;
    void resolveQuickReplyThreadRoot(roomId, eventId);
    startJumpWindow(room, eventId);
}

/** The window for a jump to `eventId`: the jump's own window when it matches,
 *  else a prefetched one, else a fresh load. */
export async function createJumpWindow(
    room: Room,
    eventId: string,
): Promise<TimelineWindow | null> {
    const client = matrixClient;
    if (!client) return null;
    const owner = captureOwnership(client, clientGeneration);
    const held = jumpWindow;
    let pending: Promise<TimelineWindow | null> | null = null;
    if (
        held &&
        held.client === client &&
        held.roomId === room.roomId &&
        held.eventId === eventId &&
        Date.now() - held.at < JUMP_WINDOW_TTL_MS
    ) {
        pending = held.window;
        jumpWindow = null;
    } else {
        pending = takePrefetchedWindow(
            room.roomId,
            eventId,
            CONTEXT_WINDOW_SIZE,
        );
    }
    let win = pending ? await pending.catch(() => null) : null;
    if (!ownedClient(owner)) return null;
    if (!win)
        win = await loadContextWindow(room, eventId, CONTEXT_WINDOW_SIZE, true);
    if (!win || !ownedClient(owner)) return null;
    showContextWindow(room, win);
    return win;
}

/**
 * Where an unread room will open when its read position is not loaded: the
 * event the room view builds a window at (planRoomOpen in
 * utils/roomOpenPlan.ts, whose rules this mirrors). Null when the room opens
 * at the newest messages: read, or the read position is already in the live
 * timeline.
 */
export function getUnreadAnchor(roomId: string): string | null {
    const userId = matrixClient?.getUserId();
    const room = lookupRoom(roomId);
    if (!userId || !room || room.getMyMembership() !== "join") return null;
    const marked = getMarkedUnread(room);
    if (marked) {
        const from = marked.from?.eventId ?? null;
        return from && !isInLiveTimeline(room, from) ? from : null;
    }
    const receipt = getOwnReadReceipt(room);
    const anchor = getReadUpToEventId(room) ?? receipt?.eventId ?? null;
    if (!anchor || isInLiveTimeline(room, anchor)) return null;
    // Only a room with a newer message from someone else opens at its read
    // position. The newest live event stands in for the newest shown one:
    // under sliding sync an unopened room usually holds just that.
    const events = room.getLiveTimeline().getEvents();
    for (let i = events.length - 1; i >= 0; i--) {
        const ev = events[i];
        // Membership lines are not news for the unread anchor: they never
        // counted here before they were shown, so they still don't.
        if (!isRenderableTimelineEvent(ev) || isMembershipTimelineEvent(ev))
            continue;
        if (ev.getSender() === userId) return null;
        if (receipt && receipt.ts > 0 && ev.getTs() <= receipt.ts) return null;
        return anchor;
    }
    return null;
}
// Most recent opened context window sets (LRU-bounded), so findEventById still
// resolves events that only a jump view holds (reply/edit targets in that view)
// without retaining prefetched or long-closed rooms indefinitely.
const MAX_CONTEXT_TIMELINE_SETS = 4;
const contextTimelineSets = new Map<string, EventTimelineSet>();
onSessionTeardown(() => contextTimelineSets.clear());

const recentRedactions = new RecentRedactions();
onSessionTeardown(() => recentRedactions.clear());
const detachedRedactionListeners = new Set<
    (event: MatrixEvent, room: Room) => void
>();

/**
 * Apply a deletion from sync to the copies of the message outside the room's
 * own timelines: the jump view and a fetched reply target. Windows built ahead
 * of time are checked when they are shown (getContextWindowEvents).
 */
function redactDetachedCopies(client: MatrixClient, event: MatrixEvent): void {
    const targetId = recentRedactions.remember(event);
    const room = targetId ? client.getRoom(event.getRoomId()) : null;
    if (!targetId || !room) return;
    const redact = (copy: MatrixEvent | null | undefined) => {
        if (!copy || !recentRedactions.apply(room, [copy])) return;
        for (const cb of detachedRedactionListeners) cb(event, room);
    };
    redact(contextTimelineSets.get(room.roomId)?.findEventById(targetId));
    void singleEventCache
        .get(`${room.roomId}|${targetId}`)
        ?.then(redact)
        .catch(() => {});
}

function rememberContextTimelineSet(
    roomId: string,
    set: EventTimelineSet,
): void {
    contextTimelineSets.delete(roomId);
    contextTimelineSets.set(roomId, set);
    while (contextTimelineSets.size > MAX_CONTEXT_TIMELINE_SETS) {
        const oldest = contextTimelineSets.keys().next().value;
        if (oldest === undefined) break;
        contextTimelineSets.delete(oldest);
    }
}

/** The renderable message events currently held by a context window, filtered
 *  identically to the live timeline so the jump view matches normal rendering. */
export function getContextWindowEvents(window: TimelineWindow): MatrixEvent[] {
    const raw = window.getEvents();
    const room = contextWindowRooms.get(window);
    if (room) recentRedactions.apply(room, raw);
    decryptForDisplay(raw);
    return dedupeById(
        collapseCallEvents(raw.filter(isRenderableTimelineEvent)),
        (e) => e.getId(),
    );
}

/** Extends a context window by `limit` events in one direction (forwards =
 *  towards newer/live). Returns true if more events were loaded. */
export async function paginateContextWindow(
    window: TimelineWindow,
    forwards: boolean,
    limit = 30,
): Promise<boolean> {
    const dir = forwards ? EventTimeline.FORWARDS : EventTimeline.BACKWARDS;
    const grew = await window.paginate(dir, limit);
    if (grew && matrixClient) {
        await awaitBatchDecryption(matrixClient, window.getEvents());
    }
    return grew;
}

/** Whether a context window can still extend in the given direction. A false
 *  result for forwards means the window has caught up with the live timeline
 *  — the caller can then hand back to it. */
export function contextWindowCanPaginate(
    window: TimelineWindow,
    forwards: boolean,
): boolean {
    if (forwards) {
        // The window lives in its own timeline set, so it never links up with
        // the live timeline the way a window in the room's set did. It has
        // caught up only once its newest event reaches the live timeline's
        // tail (not merely any earlier event inside live).
        const room = contextWindowRooms.get(window);
        const events = window.getEvents();
        const newestId = events[events.length - 1]?.getId();
        if (
            room &&
            contextWindowCaughtUpToLive(
                newestId,
                room
                    .getLiveTimeline()
                    .getEvents()
                    .map((e) => e.getId()),
            )
        )
            return false;
        return window.canPaginate(EventTimeline.FORWARDS);
    }
    return window.canPaginate(EventTimeline.BACKWARDS);
}

/** Server-side message search scoped to a single room (order: most recent
 *  first). The returned object carries the SDK's pagination state — pass it
 *  to searchRoomMessagesMore to append the next page in place. */
export async function searchRoomMessages(
    roomId: string | null,
    term: string,
    filter?: { rooms?: string[]; senders?: string[]; contains_url?: boolean },
): Promise<ISearchResults | null> {
    if (!matrixClient) return null;
    const scopedFilter =
        roomId !== null && filter?.rooms === undefined
            ? { rooms: [roomId], ...filter }
            : (filter ?? {});
    return matrixClient.searchRoomEvents({
        term,
        filter: scopedFilter,
    });
}

/** Backfill the next page of an earlier searchRoomMessages result. Mutates
 *  and returns the same results object (SDK contract). */
export async function searchRoomMessagesMore(
    results: ISearchResults,
): Promise<ISearchResults | null> {
    if (!matrixClient) return null;
    return matrixClient.backPaginateRoomEventsSearch(results);
}

/** Invisible presence on a server that has presence: no receipts or typing
 *  reach other users. Private receipts still clear our own unread state. */
export function isActivityHidden(): boolean {
    return activityHidden(
        settingsState.ownPresence,
        !presenceControlsShown(
            settingsState.presenceUnsupported,
            settingsState.shareProfilePresence,
        ),
    );
}

/**
 * Whether read receipts for this room are private: the room's own override,
 * else its spaces', else the account default (see utils/receiptPrivacy.ts).
 */
export function receiptsPrivateFor(roomId: string): boolean {
    // Invisible hides the receipt too, whatever the room overrides say.
    if (isActivityHidden()) return true;
    const overrides = settingsState.receiptOverrides;
    return isRoomReceiptPrivate(
        roomId,
        Object.keys(overrides).length ? getParentSpaceIds(roomId) : [],
        overrides,
        settingsState.privateReadReceipts,
    );
}

/** The rooms whose receipts differ from the account default, for the
 *  service-worker and Android mirrors that cannot resolve spaces themselves. */
export function receiptPrivacyRoomExceptions(): Record<string, boolean> {
    if (!matrixClient) return {};
    const overrides = settingsState.receiptOverrides;
    if (Object.keys(overrides).length === 0) return {};
    return receiptPrivacyExceptions(
        matrixClient.getRooms().map((r) => ({
            roomId: r.roomId,
            parentSpaceIds: getParentSpaceIds(r.roomId),
        })),
        overrides,
        settingsState.privateReadReceipts,
    );
}

/**
 * One page of a room's state history for the audit log, newest first.
 *
 * `from` null starts at the newest point: /messages without a `from` token
 * starts at the server's current position, which is what the history crawler
 * already relies on (eventIndex.ts walks from null). Pass the returned `next`
 * to continue; `next` is null once the room's history is exhausted. Only state
 * events and redactions come back, as plain JSON (not SDK MatrixEvents).
 */
export async function fetchRoomAuditPage(
    roomId: string,
    from: string | null,
    limit = 50,
): Promise<{ events: RawAuditEvent[]; next: string | null }> {
    const owner = captureClient();
    const filter = new Filter(owner.client.getUserId());
    filter.setDefinition({
        room: { timeline: { types: [...AUDIT_EVENT_TYPES] } },
    });
    const res = await owner.client.createMessagesRequest(
        roomId,
        from,
        limit,
        Direction.Backward,
        filter,
    );
    ownedClientOrThrow(owner);
    const chunk = res.chunk ?? [];
    const events: RawAuditEvent[] = [];
    for (const raw of chunk) {
        // The SDK's IRoomEvent omits state_key and redacts, but /messages
        // returns them; read the raw JSON through RawAuditEvent.
        const ev = raw as unknown as RawAuditEvent;
        if (ev.state_key === undefined && ev.type !== "m.room.redaction") {
            continue;
        }
        const content = ev.content ?? {};
        const prev = ev.unsigned?.prev_content;
        events.push({
            type: ev.type,
            state_key: ev.state_key,
            sender: ev.sender,
            origin_server_ts: ev.origin_server_ts,
            event_id: ev.event_id,
            content,
            unsigned: prev ? { prev_content: prev } : {},
            redacts: ev.redacts ?? (content.redacts as string | undefined),
        });
    }
    const next =
        chunk.length > 0 && res.end && res.end !== from ? res.end : null;
    return { events, next };
}

export async function sendReadReceipt(event: MatrixEvent): Promise<void> {
    if (!matrixClient) return;
    const roomId = event.getRoomId();
    const eventId = event.getId();
    if (!roomId || !eventId) return;
    // Reading the room settles its state: stop showing the held-over one.
    releaseBootUnread([roomId]);

    // Idempotence guard, same law as markThreadRead: the SDK SYNCHRONOUSLY
    // synthesizes a local receipt and fires every app-level receipt listener
    // (bumpUnreadTick, notification clearing) before the HTTP call ever
    // leaves. Those listeners fan out over every rendered row, so a redundant
    // send is not free — and scrollToBottom calls this unconditionally from
    // several per-event paths, so "redundant" is the common case. Only a
    // server-confirmed or in-flight receipt short-circuits: a synthetic receipt
    // whose request failed must not block the retry.
    const room = matrixClient.getRoom(roomId);
    const myUserId = matrixClient.getUserId();
    // Reading the room ends a "mark as unread", as the spec asks. Before the
    // guard below: the receipt is usually already on the newest event then.
    if (room && getMarkedUnread(room)) void clearMarkedUnread(roomId);
    // The room can be missing: at app start the timeline shows the cached room
    // before sync has delivered the live one.
    const serverReadUpTo =
        room && myUserId ? room.getEventReadUpTo(myUserId, true) : null;
    if (
        receiptAlreadySent(roomId, eventId, serverReadUpTo) ||
        (room &&
            myUserId &&
            // Our server receipt sits on an event the SDK cannot place (a
            // reaction whose parent was not loaded when it arrived) and is not
            // older than this event: it already covers it, and sending this
            // one would move the receipt backwards. Server receipts only, and
            // never the SDK's own answer: a synthetic receipt whose request
            // failed must not block the retry.
            receiptCoversEvent({
                sdkRead: false,
                receiptPlaced: serverReadUpTo !== null,
                receiptTs: ownReceiptTs(room, myUserId, true),
                eventTs: event.getTs(),
            }))
    ) {
        // Our receipt may already cover the newest message while the counts
        // still show it unread (see clearStaleEncryptedUnread). Opening the room
        // lands here, so fix the counts now.
        if (room && clearStaleEncryptedUnread(room))
            notifyLocalUnreadChange(roomId);
        if (inFlightReceipts.get(roomId) !== eventId)
            notifyReadReceiptConfirmed(roomId);
        return;
    }

    const receiptType = receiptTypeForSetting(
        receiptsPrivateFor(roomId),
    ) as ReceiptType;
    // Record the server counts we are reading past, before the SDK call: its
    // synchronous local receipt re-renders rows, and they must already read as
    // read. Only when a receipt really goes out (the guard above returned early otherwise).
    let mark: LocalReadMark | null = null;
    if (room) {
        const total = getUnreadCount(room);
        const highlight = getHighlightCount(room);
        if (total + highlight > 0) {
            mark = { total, highlight, ts: event.getTs() };
            localReadMarks.set(roomId, mark);
        } else localReadMarks.delete(roomId);
    }
    inFlightReceipts.set(roomId, eventId);
    try {
        await matrixClient.sendReadReceipt(event, receiptType);
        confirmedReceipts.set(roomId, eventId);
    } catch (err) {
        // The receipt never reached the server, so the room is not read: drop
        // the mark and let the UI show the server counts again.
        if (mark && localReadMarks.get(roomId) === mark) {
            localReadMarks.delete(roomId);
            notifyLocalUnreadChange(roomId);
        }
        throw err;
    } finally {
        if (inFlightReceipts.get(roomId) === eventId)
            inFlightReceipts.delete(roomId);
    }
    notifyReadReceiptConfirmed(roomId);
    await matrixClient.setRoomReadMarkers(roomId, eventId);
}

/** Send a read receipt to the room's newest live event, clearing its unread state. */
export async function markRoomAsRead(roomId: string): Promise<void> {
    if (!matrixClient) return;
    const room = matrixClient.getRoom(roomId);
    if (!room) return;
    const events = room.getLiveTimeline().getEvents();
    const last = events[events.length - 1];
    if (last) await sendReadReceipt(last);
}

/**
 * Mark every joined room inside a space as read, walking sub-spaces
 * recursively. `markRoomAsRead(spaceId)` alone only receipts the space's own
 * (state-only) timeline and leaves every child room unread — the visible bug
 * behind "mark as read on a space does nothing". The room set here mirrors
 * SpaceSidebar's unread aggregation, so the space's badge clears. Each
 * `markRoomAsRead` is idempotent (skips rooms already at their latest event),
 * and the fan-out is bounded so a large space doesn't burst dozens of
 * receipt round-trips at once.
 */
export async function markSpaceAsRead(spaceId: string): Promise<void> {
    if (!matrixClient) return;
    const roomIds = collectSpaceDescendantRoomIds(
        spaceId,
        (id) => getRoomsUnderSpace(id).map((r) => r.roomId),
        getJoinedSubspaceIds,
    );
    await mapWithConcurrency(roomIds, 6, (id) => markRoomAsRead(id));
}

/** `via` servers for a room link: our server first, then where the room's joined members are. */
function roomViaServers(room: Room | null | undefined): string[] {
    const members = room?.getJoinedMembers().map((m) => m.userId) ?? [];
    return pickViaServers(matrixClient?.getDomain() ?? "", members);
}

/** A shareable matrix.to link: canonical alias if set, else room id + via servers. */
export function getRoomShareLink(roomId: string): string {
    const room = matrixClient?.getRoom(roomId);
    const alias = room?.getCanonicalAlias();
    if (alias) return matrixToUrl(alias);
    return matrixToUrl(roomId, roomViaServers(room));
}

/** A room link for the composer's # autocomplete: the same target as
 *  getRoomShareLink (alias, else id + via), as a matrix.to link or, with
 *  `matrixUri`, a matrix: URI. */
export function getRoomMentionLink(roomId: string, matrixUri: boolean): string {
    if (!matrixUri) return getRoomShareLink(roomId);
    const room = matrixClient?.getRoom(roomId);
    const alias = room?.getCanonicalAlias();
    if (alias) return matrixRoomUri(alias);
    return matrixRoomUri(roomId, roomViaServers(room));
}

/** A shareable matrix.to permalink to a specific event in a room. */
export function getMessageShareLink(roomId: string, eventId: string): string {
    const room = matrixClient?.getRoom(roomId);
    const alias = room?.getCanonicalAlias();
    return matrixToUrl(alias ?? roomId, roomViaServers(room), eventId);
}

/**
 * Our newest read receipt in the room (public or private), even when its
 * event isn't loaded. getEventReadUpTo returns null then, which under sliding
 * sync is most rooms on open: they start with only their newest event.
 */
export function getOwnReadReceipt(
    room: Room,
): { eventId: string; ts: number } | null {
    const userId = matrixClient?.getUserId();
    if (!userId) return null;
    const receipts = [
        room.getReadReceiptForUserId(userId, true),
        room.getReadReceiptForUserId(userId, true, "m.read.private" as any),
    ].filter((r) => r !== null);
    if (!receipts.length) return null;
    const newest = receipts.reduce((a, b) =>
        (b.data?.ts ?? 0) > (a.data?.ts ?? 0) ? b : a,
    );
    return { eventId: newest.eventId, ts: newest.data?.ts ?? 0 };
}

/** Returns the event ID the current user has read up to in this room, or null. */
export function getReadUpToEventId(room: Room): string | null {
    const userId = matrixClient?.getUserId();
    if (!userId) return null;
    return room.getEventReadUpTo(userId, true) ?? null;
}

export interface ReadReceiptInfo {
    userId: string;
    avatarUrl: string | null;
    name: string;
    /** Receipt timestamp (ms); 0 when the server omitted it. Orders the reader list. */
    ts: number;
}

/** Returns the list of other users whose latest read receipt is on this event. */
export function getReceiptsForEvent(
    room: Room,
    event: MatrixEvent,
): ReadReceiptInfo[] {
    const myId = matrixClient?.getUserId();
    const receipts = room.getReceiptsForEvent(event);
    return receipts
        .filter((r) => r.userId !== myId && r.type === "m.read")
        .map((r) => ({
            userId: r.userId,
            avatarUrl: getMemberAvatar(room, r.userId),
            name: getMemberName(room, r.userId),
            ts: r.data?.ts ?? 0,
        }));
}

/**
 * Read receipts per displayed event. A receipt on an event the timeline hides
 * (state, an edit, a reaction) shows on the displayed event just above it,
 * not nowhere, so a reader never vanishes because their client receipted a
 * hidden event. In the live timeline a user sits at the later of their stored
 * receipt and their own newest event (see readPositions). Events outside the
 * live timeline (a jump-to-message window) keep only their own receipts.
 */
export function getReceiptsByDisplayedEvent(
    room: Room,
    displayed: MatrixEvent[],
): Map<string, ReadReceiptInfo[]> {
    // No receipts in memory yet: readPositions would put every reader on
    // their own newest message. The saved room list never has them, and a
    // joined room under sliding sync waits for its response's receipts step.
    if (
        roomListCache?.rooms.get(room.roomId) === room ||
        (room.getMyMembership() === "join" &&
            !receiptsLoaded.isLoaded(room.roomId))
    )
        return new Map();
    const myId = matrixClient?.getUserId();
    const shown = new Set(displayed.map((e) => e.getId()));
    const result = new Map<string, ReadReceiptInfo[]>();
    const add = (id: string, found: ReadReceiptInfo[]) => {
        if (found.length === 0) return;
        const have = result.get(id) ?? [];
        for (const r of found)
            if (!have.some((h) => h.userId === r.userId)) have.push(r);
        result.set(id, have);
    };
    const live = room
        .getLiveTimeline()
        .getEvents()
        .filter((e) => e.getId());
    const receipts = live.map((e) => getReceiptsForEvent(room, e));
    const positions = readPositions(
        live.map((e, i) => ({
            sender: e.getSender() ?? null,
            isRedaction: e.getType() === EventType.RoomRedaction,
            readers: receipts[i].map((r) => r.userId),
        })),
    );
    // Displayed event each live index rolls up to: itself, or the nearest
    // displayed event above it.
    const displayedAt: (string | undefined)[] = [];
    const walked = new Set<string>();
    let current: string | undefined;
    live.forEach((e, i) => {
        const id = e.getId()!;
        if (shown.has(id)) {
            current = id;
            walked.add(id);
        }
        displayedAt[i] = current;
    });
    for (const [userId, i] of positions) {
        const at = displayedAt[i];
        if (!at || userId === myId) continue;
        const stored = receipts[i].find((r) => r.userId === userId);
        add(at, [
            stored ?? {
                userId,
                avatarUrl: getMemberAvatar(room, userId),
                name: getMemberName(room, userId),
                ts: live[i].getTs(),
            },
        ]);
    }
    for (const e of displayed) {
        const id = e.getId();
        if (id && !walked.has(id)) add(id, getReceiptsForEvent(room, e));
    }
    return result;
}

export async function sendTyping(
    roomId: string,
    isTyping: boolean,
    timeout: number = 25_000,
): Promise<void> {
    if (!matrixClient) return;
    // Opted out: send no typing notification at all.
    if (!settingsState.sendTypingIndicators) return;
    // Invisible: no typing either. A stop still goes out, so switching to
    // invisible mid-sentence clears an indicator already showing.
    if (isActivityHidden() && isTyping) return;
    try {
        await matrixClient.sendTyping(roomId, isTyping, timeout);
    } catch {
        // ignore typing errors
    }
}

export function onTypingEvent(
    room: Room,
    callback: (userIds: string[]) => void,
): () => void {
    if (!matrixClient) return () => {};
    const myId = matrixClient.getUserId();
    const handler = (_event: unknown, member: RoomMember) => {
        if (member.roomId !== room.roomId) return;
        const typing = room
            .getMembers()
            .filter((m) => m.typing && m.userId !== myId)
            .map((m) => m.userId);
        callback(typing);
    };
    matrixClient.on(RoomMemberEvent.Typing as never, handler as never);
    return () =>
        matrixClient?.off(RoomMemberEvent.Typing as never, handler as never);
}

export interface SpaceChildInfo {
    roomId: string;
    name: string;
    topic?: string;
    avatarUrl?: string;
    numMembers: number;
    isJoined: boolean;
    via: string[];
    isSpace?: boolean;
    joinRule?: string;
    isKnocked?: boolean;
}

// Spaces whose direct /hierarchy call failed this session — re-opening such a
// space walks straight in through the parent instead of re-403ing first.
const hierarchyDirectFailed = new Set<string>();

/**
 * The active space's child rooms, from /hierarchy (paginated), falling back to
 * the parent space's deeper hierarchy when the server refuses the direct call.
 *
 * Returns `null` when the hierarchy could NOT be obtained — a failed request,
 * or no client yet — and `[]` only when the space genuinely has no children.
 * Callers must not overwrite a good hierarchy on `null`: `[]` would blank the
 * sidebar AND be recorded as a successful refresh, arming the several-minute
 * TTL against it. On `null` keep what is on screen; the caller retries on a
 * later sync, subject to the failure backoff in utils/hierarchyRefresh.ts.
 */
export async function fetchSpaceHierarchy(
    spaceId: string,
    parentSpaceId?: string,
    // How many levels below parentSpaceId the drilled space sits — the
    // fallback must fetch one level deeper than that to see its children.
    drillDepth = 1,
): Promise<SpaceChildInfo[] | null> {
    // No client yet is "could not fetch", not "this space is empty": returning
    // [] here would be recorded as a successful refresh and blank the sidebar
    // for the length of the TTL. The store's initial value is already [].
    if (!matrixClient) return null;

    // Follow `next_batch` across pages so spaces with more than 200 rooms
    // populate fully (the SDK caps a single /hierarchy response at the given
    // limit). Cap at 10 pages (~2000 rooms) as a runaway guard and dedupe by
    // room_id — a page boundary can re-list a room already seen.
    const getHierarchy = async (
        id: string,
        depth: number,
    ): Promise<{ rooms: Array<Record<string, unknown>> }> => {
        // Bind `this`: extracting the method into a bare variable would call it
        // detached from matrixClient, so the SDK's `this.http` is undefined and
        // /hierarchy throws at runtime (invisible to type-check/tests).
        const call = (matrixClient as unknown as Record<string, Function>)[
            "getRoomHierarchy"
        ].bind(matrixClient);
        const merged: Array<Record<string, unknown>> = [];
        const seen = new Set<string>();
        let nextBatch: string | undefined = undefined;
        for (let page = 0; page < 10; page++) {
            const result = (await call(
                id,
                200,
                depth,
                undefined,
                nextBatch,
            )) as {
                rooms: Array<Record<string, unknown>>;
                next_batch?: string;
            };
            for (const r of result.rooms ?? []) {
                const rid = r["room_id"] as string | undefined;
                if (rid) {
                    if (seen.has(rid)) continue;
                    seen.add(rid);
                }
                merged.push(r);
            }
            nextBatch = result.next_batch;
            if (!nextBatch) break;
        }
        return { rooms: merged };
    };

    let rooms: Array<Record<string, unknown>>;
    const viaMap = new Map<string, string[]>();
    try {
        if (parentSpaceId && hierarchyDirectFailed.has(spaceId)) {
            throw new Error("skipping direct hierarchy fetch");
        }
        // depth 1 = direct children only; limit 200 rooms
        const result = await getHierarchy(spaceId, 1);
        hierarchyDirectFailed.delete(spaceId);
        rooms = result.rooms.filter((r) => r["room_id"] !== spaceId);

        // Build a via-servers map from the space entry's children_state
        const slice = extractSubspaceChildren(result.rooms, spaceId);
        if (slice) for (const [k, v] of slice.viaMap) viaMap.set(k, v);

        // Also fall back to the local room state for via servers
        const spaceRoom = matrixClient.getRoom(spaceId);
        if (spaceRoom) {
            const childEvents =
                spaceRoom
                    .getLiveTimeline()
                    .getState(EventTimeline.FORWARDS)
                    ?.getStateEvents("m.space.child") ?? [];
            for (const ev of childEvents) {
                const childRoomId = ev.getStateKey();
                const via = (ev.getContent()["via"] as string[]) ?? [];
                if (childRoomId && via.length && !viaMap.has(childRoomId)) {
                    viaMap.set(childRoomId, via);
                }
            }
        }
    } catch (err) {
        // Continuwuity answers /hierarchy with 403 "This room does not
        // exist" for spaces this server hasn't joined — including
        // sub-spaces it lists as children of a joined parent. Walk in
        // through the parent instead: its hierarchy one level deeper
        // carries the sub-space's children (best effort — a page holds
        // 200 rooms).
        if (!parentSpaceId) {
            console.error("Failed to fetch space hierarchy:", err);
            return null;
        }
        hierarchyDirectFailed.add(spaceId);
        try {
            const parent = await getHierarchy(parentSpaceId, drillDepth + 1);
            const slice = extractSubspaceChildren(parent.rooms, spaceId);
            if (!slice) {
                console.error("Failed to fetch space hierarchy:", err);
                return null;
            }
            rooms = parent.rooms.filter((r) =>
                slice.childIds.has(r["room_id"] as string),
            );
            for (const [k, v] of slice.viaMap) viaMap.set(k, v);
        } catch (parentErr) {
            console.error(
                "Failed to fetch space hierarchy (direct and via parent):",
                err,
                parentErr,
            );
            return null;
        }
    }

    // The SDK keeps tracking rooms we've left, knocked on or been invited to,
    // so only an actual "join" counts — otherwise a left room is never offered
    // for rejoining, and a knocked one vanishes from Browse Channels.
    const trackedRooms = matrixClient.getRooms();
    const joinedIds = new Set(
        trackedRooms
            .filter((r) => r.getMyMembership() === "join")
            .map((r) => r.roomId),
    );
    const knockedIds = new Set(
        trackedRooms
            .filter((r) => r.getMyMembership() === "knock")
            .map((r) => r.roomId),
    );

    const result = rooms.map((r): SpaceChildInfo => {
        const mxcAvatar = r["avatar_url"] as string | undefined;
        const roomId = r["room_id"] as string;
        return {
            roomId,
            name: (r["name"] as string) || roomId,
            topic: r["topic"] as string | undefined,
            avatarUrl: mxcAvatar
                ? (mxcToHttp(mxcAvatar) ?? undefined)
                : undefined,
            numMembers: (r["num_joined_members"] as number) ?? 0,
            isJoined: joinedIds.has(roomId),
            via: viaMap.get(roomId) ?? [],
            isSpace: r["room_type"] === "m.space",
            joinRule: r["join_rule"] as string | undefined,
            isKnocked: knockedIds.has(roomId),
        };
    });
    setHierarchyCache(spaceId, result);
    hierarchyFetchedAt.set(spaceId, Date.now());
    persistHierarchiesSoon();
    return result;
}

/**
 * Whether we're joined to a /hierarchy child right now. `isJoined` is baked in
 * at fetch time (and survives in the room-list snapshot), so it goes stale
 * after a join or leave; live membership wins whenever the SDK tracks the room.
 */
export function isJoinedNow(child: SpaceChildInfo): boolean {
    // lookupRoom also sees the saved room list, so at boot a room we are in
    // does not show as joinable while sync has yet to deliver it.
    const membership = lookupRoom(child.roomId)?.getMyMembership();
    return membership ? membership === "join" : child.isJoined;
}

// Last fetched /hierarchy per space. Shown the moment a space or sub-space is
// opened again (and on boot, via the room-list snapshot) while a fresh fetch
// runs, so unjoined rooms and sub-space contents don't blink out on a switch.
const MAX_HIERARCHY_CACHE = 64;
const hierarchyCache = new Map<string, SpaceChildInfo[]>();
// When each space's entry was fetched from the server THIS session. Entries
// restored from the room-list snapshot have none, so they count as stale.
const hierarchyFetchedAt = new Map<string, number>();

function setHierarchyCache(spaceId: string, list: SpaceChildInfo[]): void {
    hierarchyCache.delete(spaceId);
    hierarchyCache.set(spaceId, list);
    while (hierarchyCache.size > MAX_HIERARCHY_CACHE) {
        const oldest = hierarchyCache.keys().next().value;
        if (oldest === undefined) break;
        hierarchyCache.delete(oldest);
        hierarchyFetchedAt.delete(oldest);
    }
    for (const cb of hierarchyListeners) cb();
}

const hierarchyListeners = new Set<() => void>();

/** A space listing was read or restored: which rooms count as being in a
 *  space (getSpaceRoomIds) may have changed. Returns the unsubscribe. */
export function onSpaceListingsChanged(cb: () => void): () => void {
    hierarchyListeners.add(cb);
    return () => hierarchyListeners.delete(cb);
}

const MAX_LISTING_WARMUP = 40;

/**
 * Read the listings that decide whether Home's rooms are really in a space
 * through a sub-space we have not joined. Opening a space reads them too, but
 * until then such a room would sit in Home. One request at a time, only for
 * spaces with no saved listing, so in practice once per device.
 */
export async function warmSpaceListings(): Promise<void> {
    const owner = captureClient();
    const queue = getSpaces()
        .filter((s) => getSpaceChildIds(s.roomId).length > 0)
        .map((s) => ({ id: s.roomId, joinedParent: s.roomId, depth: 0 }));
    const seen = new Set(queue.map((q) => q.id));
    let requests = 0;
    for (let i = 0; i < queue.length; i++) {
        const { id, joinedParent, depth } = queue[i];
        let listing = hierarchyCache.get(id) ?? null;
        if (!listing) {
            if (requests >= MAX_LISTING_WARMUP) return;
            // A full cache would only evict listings in use.
            if (hierarchyCache.size >= MAX_HIERARCHY_CACHE) return;
            if (getRoomClassification(null).orphanRooms.length === 0) return;
            requests++;
            listing = await fetchSpaceHierarchy(
                id,
                depth > 0 ? joinedParent : undefined,
                depth || 1,
            ).catch(() => null);
            if (!ownedClient(owner)) return;
        }
        for (const child of listing ?? []) {
            if (!child.isSpace || seen.has(child.roomId)) continue;
            seen.add(child.roomId);
            if (isJoinedSpace(child.roomId)) continue;
            queue.push({ id: child.roomId, joinedParent, depth: depth + 1 });
        }
    }
}

// Written to IndexedDB shortly after a fetch lands (one write per burst of
// sub-space fetches), so the next launch starts from it.
let hierarchyPersistKey: string | null = null;
let hierarchyPersistTimer: ReturnType<typeof setTimeout> | null = null;
function persistHierarchiesSoon(): void {
    if (!hierarchyPersistKey || hierarchyPersistTimer) return;
    const key = hierarchyPersistKey;
    hierarchyPersistTimer = setTimeout(() => {
        hierarchyPersistTimer = null;
        if (key !== hierarchyPersistKey) return;
        void saveHierarchies(key, Object.fromEntries(hierarchyCache));
    }, 3000);
}

function resetHierarchyCache(): void {
    hierarchyCache.clear();
    hierarchyFetchedAt.clear();
    hierarchyPersistKey = null;
    if (hierarchyPersistTimer) clearTimeout(hierarchyPersistTimer);
    hierarchyPersistTimer = null;
}

onSessionTeardown(resetHierarchyCache);

/** Milliseconds since `spaceId`'s hierarchy was last fetched this session,
 *  or null when it has not been (a snapshot-restored entry is not fresh). */
export function getCachedHierarchyAge(spaceId: string): number | null {
    const at = hierarchyFetchedAt.get(spaceId);
    return at === undefined ? null : Date.now() - at;
}

export function getCachedHierarchy(
    spaceId: string,
): SpaceChildInfo[] | undefined {
    const hit = hierarchyCache.get(spaceId);
    if (hit !== undefined) {
        hierarchyCache.delete(spaceId);
        hierarchyCache.set(spaceId, hit);
    }
    return hit;
}

/** Apply a local change (join, knock) to every cached hierarchy listing it. */
export function patchCachedHierarchyEntry(
    roomId: string,
    patch: Partial<SpaceChildInfo>,
): void {
    for (const [spaceId, list] of hierarchyCache) {
        if (!list.some((r) => r.roomId === roomId)) continue;
        hierarchyCache.set(
            spaceId,
            list.map((r) => (r.roomId === roomId ? { ...r, ...patch } : r)),
        );
    }
}

const SPACE_ORDER_KEY = "im.client.space_order";
const SPACE_LAYOUT_KEY = "im.client.space_layout";

export interface SpaceFolder {
    name: string;
    spaceIds: string[];
    color?: string;
}

export interface SpaceLayout {
    order: string[]; // space IDs and folder IDs mixed
    folders: Record<string, SpaceFolder>;
}

export function getSpaceLayout(): SpaceLayout {
    if (!matrixClient) return { order: [], folders: {} };
    const layout = lookupAccountData(SPACE_LAYOUT_KEY)?.getContent() as
        SpaceLayout | undefined;
    if (layout?.order?.length) return layout;
    // Migrate from old space_order key
    const oldOrder =
        (lookupAccountData(SPACE_ORDER_KEY)?.getContent()?.order as string[]) ??
        [];
    if (oldOrder.length) return { order: oldOrder, folders: {} };
    // Nothing of ours: fall back to Commet's folders, then Element's order.
    const commet = commetToLayout(
        lookupAccountData(COMMET_ORDER_KEY)?.getContent(),
    );
    if (commet) return commet;
    const orders = new Map<string, unknown>();
    for (const room of listRooms()) {
        if (!room.isSpaceRoom()) continue;
        // Stable key first; the unstable MSC key for Element builds before it.
        const orderOf = (key: string) =>
            (
                room.getAccountData?.(key as never) as MatrixEvent | undefined
            )?.getContent()?.order;
        orders.set(
            room.roomId,
            orderOf(STABLE_SPACE_ORDER_KEY) ?? orderOf(ELEMENT_SPACE_ORDER_KEY),
        );
    }
    return elementToLayout(orders) ?? { order: [], folders: {} };
}

export async function setSpaceLayout(layout: SpaceLayout): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    await matrixClient.setAccountData(SPACE_LAYOUT_KEY, layout);
    // Commet reads its own key; mirror what it can represent. A failure here
    // must not fail the save of ours.
    if (!layout.order.length) return;
    try {
        const existing = lookupAccountData(COMMET_ORDER_KEY)?.getContent();
        const next = layoutToCommet(layout, existing);
        if (JSON.stringify(next) === JSON.stringify(existing)) return;
        await matrixClient.setAccountData(
            COMMET_ORDER_KEY as never,
            next as never,
        );
    } catch (err) {
        console.warn("[setSpaceLayout] Commet ordering not written:", err);
    }
}

/** Pinned rooms on the space rail, as stored (utils/pinnedRooms.ts). Parsed
 *  here because account data is untrusted. */
export function getPinnedRooms(): string[] {
    return parsePinnedRooms(lookupAccountData(PINNED_ROOMS_TYPE)?.getContent());
}

export async function persistPinnedRooms(rooms: string[]): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    await matrixClient.setAccountData(PINNED_ROOMS_TYPE, { rooms });
}

export function getSpaceOrder(): string[] {
    return getSpaceLayout().order;
}

export async function setSpaceOrder(order: string[]): Promise<void> {
    const layout = getSpaceLayout();
    await setSpaceLayout({ ...layout, order });
}

/**
 * Whether we are the room's only joined member. Leaving then strands it: a
 * join must be signed by a server still in the room, so with nobody left no
 * one (invitees and space members included) can ever join it again.
 */
export function isLastJoinedMember(roomId: string): boolean {
    const room = matrixClient?.getRoom(roomId);
    if (!room || room.getMyMembership() !== "join") return false;
    return room.getJoinedMemberCount() <= 1;
}

export async function leaveRoom(roomId: string): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    // Leaving the room mid-call must also hang up — otherwise the SFU
    // connection and mic stay live in a room we're no longer a member of.
    if (getActiveVoiceRoomId() === roomId) await leaveVoiceCall();
    pendingLeaves.add(roomId);
    try {
        await matrixClient.leave(roomId);
    } catch (e) {
        pendingLeaves.delete(roomId);
        throw e;
    }
    // Sliding sync may never stream our leave back (the server just stops
    // listing the room), and without it the room reappeared as joined once
    // the backstop below expired. Settle the membership ourselves.
    if (isUsingSlidingSync()) {
        const room = matrixClient.getRoom(roomId);
        if (room?.getMyMembership() === "join")
            room.updateMyMembership("leave");
    }
    // Remove from pendingLeaves once the SDK reflects the leave locally
    clearPendingWhenSynced(
        pendingLeaves,
        roomId,
        (room) => !room || room.getMyMembership() !== "join",
    );
}

export interface RoomTombstone {
    body: string;
    replacementRoomId: string;
    // The server-name of the tombstone's sender — a good `via` candidate for
    // joining the (often federated) replacement room, which may not be
    // resolvable from its room id alone.
    senderServer?: string;
}

export function getTombstone(room: Room): RoomTombstone | null {
    const event = room
        .getLiveTimeline()
        .getState(EventTimeline.FORWARDS)
        ?.getStateEvents("m.room.tombstone", "");
    if (!event) return null;
    const content = event.getContent();
    if (!content?.replacement_room) return null;
    return {
        body: content.body ?? "This room has been replaced.",
        replacementRoomId: content.replacement_room,
        senderServer: event.getSender()?.split(":").slice(1).join(":"),
    };
}

/**
 * Join a room by id. `onPhase("loading")` fires once `/join` returned, while
 * the room's state is fetched (see utils/joinProgress).
 */
export async function joinRoom(
    roomId: string,
    via?: string[],
    onPhase?: (phase: JoinPhase) => void,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    // Claim the room as landable up front: `/sync` won't confirm the join for
    // a few hundred ms, and any refresh in that window would otherwise decide
    // the room is gone and move the user off it.
    markRoomPendingArrival(roomId);
    try {
        await matrixClient.joinRoom(
            roomId,
            via?.length ? { viaServers: via } : undefined,
        );
    } catch (err) {
        // Some servers (continuwuity) give up on the first via candidate that
        // answers "not found" instead of trying the rest — retry the remaining
        // candidates one at a time before giving up ourselves.
        let joined = false;
        for (const server of viaFallbackCandidates(err, via)) {
            try {
                await matrixClient.joinRoom(roomId, { viaServers: [server] });
                joined = true;
                break;
            } catch {
                // candidate failed — try the next one
            }
        }
        if (!joined) {
            // A failed join must not leave the id stuck as landable.
            pendingJoins.delete(roomId);
            throw err;
        }
    }
    onPhase?.("loading");
    await seedRoomStateIfMissing(roomId);
    scheduleJoinedRoomsReconcile();
}

/**
 * Join a room by alias or id and load its first messages. `onPhase("loading")`
 * fires once `/join` returned (see utils/joinProgress).
 */
export async function joinRoomByAlias(
    alias: string,
    opts: { via?: string[]; onPhase?: (phase: JoinPhase) => void } = {},
): Promise<string> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    // By id if we are invited: the SDK only finds the invite, and with it the
    // history keys the inviter shared, by that.
    const invited = matrixClient
        .getRooms()
        .find(
            (r) =>
                r.getMyMembership() === "invite" &&
                r.getCanonicalAlias() === alias,
        );
    const result = await matrixClient.joinRoom(
        invited?.roomId ?? alias,
        opts.via?.length ? { viaServers: opts.via } : undefined,
    );
    opts.onPhase?.("loading");
    await seedRoomStateIfMissing(result.roomId);
    const room = matrixClient.getRoom(result.roomId);
    if (room) await matrixClient.scrollback(room, 30).catch(() => {});
    return result.roomId;
}

/**
 * The room summary (MSC3266) of a room the account may not be in, for the
 * Join dialog's preview. Null when the server names no room.
 *
 * Not the SDK's getRoomSummary: that picks its path from /versions and lands
 * on `unstable/im.nheko.summary/summary/{id}` for any server that does not
 * list exactly "v1.15", a path continuwuity answers 404. The stable path is
 * tried first, then the other unstable path servers implement.
 */
export async function getRoomPreview(
    roomIdOrAlias: string,
): Promise<JoinRoomPreview | null> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const client = matrixClient;
    const id = encodeURIComponent(roomIdOrAlias);
    let raw: unknown;
    try {
        raw = await client.http.authedRequest<unknown>(
            Method.Get,
            `/room_summary/${id}`,
            undefined,
            undefined,
            { prefix: ClientPrefix.V1 },
        );
    } catch (err) {
        if (!isSummaryEndpointMissing(err)) throw err;
        raw = await client.http.authedRequest<unknown>(
            Method.Get,
            `/rooms/${id}/summary`,
            undefined,
            undefined,
            { prefix: "/_matrix/client/unstable/im.nheko.summary" },
        );
    }
    return parseRoomSummary(raw);
}

/**
 * Whether the server lists the account as joined to `roomId`. A join the
 * server finished after the client's request was cut off shows up here.
 */
export async function isJoinedOnServer(roomId: string): Promise<boolean> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const { joined_rooms } = await matrixClient.getJoinedRooms();
    return joined_rooms.includes(roomId);
}

/**
 * Resolve a room alias to its room id plus candidate via servers, without
 * joining. Rejects (M_NOT_FOUND) when the alias does not exist.
 */
export async function getRoomIdForAlias(
    alias: string,
): Promise<{ roomId: string; servers: string[] }> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const result = await matrixClient.getRoomIdForAlias(alias);
    return { roomId: result.room_id, servers: result.servers ?? [] };
}

export interface PublicRoomsPage {
    rooms: DirectoryRoom[];
    nextBatch: string | null;
    totalEstimate: number | null;
}

/** One page of the public room directory (local homeserver by default). */
export async function getPublicRooms(
    opts: {
        server?: string;
        search?: string;
        since?: string;
        limit?: number;
    } = {},
): Promise<PublicRoomsPage> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const res = await matrixClient.publicRooms({
        server: opts.server,
        limit: opts.limit ?? 30,
        since: opts.since,
        // Only include filter when searching: any extra key (even undefined)
        // makes the SDK switch from GET to the POST /publicRooms form.
        ...(opts.search
            ? { filter: { generic_search_term: opts.search } }
            : {}),
    });
    return {
        rooms: mapPublicRooms(res.chunk ?? []),
        nextBatch: res.next_batch ?? null,
        totalEstimate: res.total_room_count_estimate ?? null,
    };
}

// Rooms created by this client let every member join MatrixRTC calls: the
// spec default (state_default 50) would otherwise reserve calls for
// moderators. Element sets the same overrides at creation.
const CALL_POWER_LEVEL_EVENTS: Record<string, number> = Object.fromEntries(
    CALL_MEMBER_EVENT_TYPES.map((t) => [t, 0]),
);

/**
 * How long to wait for a just-created room to reach the SDK store via /sync.
 * Generous: the cost of overshooting is a spinner, the cost of giving up early
 * is a room the caller cannot configure crypto for.
 */
const NEW_ROOM_SYNC_TIMEOUT_MS = 15_000;

/**
 * Wait (bounded) for a room we just created to arrive over /sync.
 *
 * `createRoom` is a bare POST — the SDK stores no Room and emits no
 * ClientEvent.Room — so `getRoom()` is null when it resolves. That matters in
 * two ways. Sending into an unknown room skips encryption entirely
 * (`encryptEventIfNeeded` opens with `if (!room) return`), so a message meant
 * for a brand-new encrypted DM goes out in PLAINTEXT, with no error and no
 * local echo. And the Room object is what `scrollback` and
 * `ensureRoomCryptoConfigured` both need.
 *
 * Resolves null rather than rejecting on every reachable failure — timeout, a
 * broken emitter, no client — and never leaves the listener or the timer
 * behind, so the caller behaves exactly as it does today. The one path that
 * could still escape is a throw from the teardown itself, which sits in the
 * `finally` outside the `catch`; `off` only rejects a listener that is not a
 * function, and this one is a const arrow, so `settleCreatedRoom` contains it
 * rather than this function paying for a second try/catch to cover it.
 */
async function awaitCreatedRoom(roomId: string): Promise<Room | null> {
    const client = matrixClient;
    if (!client) return null;
    const handle = waitForRoomArrival<Room>(roomId, client.getRoom(roomId));
    // Already in the store: nothing was attached, so there is nothing to detach.
    if (handle.settled()) return handle.result;

    const onRoom = (room: Room) => handle.onRoomArrived(room.roomId, room);
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
        // Subscribe INSIDE the try: if `on` lands and `setTimeout` then throws,
        // the finally is the only thing that takes the listener back off.
        client.on(ClientEvent.Room, onRoom);
        timer = setTimeout(() => handle.onTimeout(), NEW_ROOM_SYNC_TIMEOUT_MS);
        return await handle.result;
    } catch (err) {
        // The room exists on the server either way — a wait that broke must not
        // turn a successful create into a rejected one.
        console.warn(`[matrix] waiting for created room ${roomId} failed`, err);
        return null;
    } finally {
        if (timer !== undefined) clearTimeout(timer);
        client.off(ClientEvent.Room, onRoom);
    }
}

/**
 * Settle a room this client just created: wait for it to land, configure crypto
 * for it, and backfill. Best-effort throughout — a room that never arrives is
 * still a room the caller can open, and the failure surfaces at send time
 * exactly as it does today.
 *
 * NEVER rejects, and that is load-bearing rather than tidy: both creators await
 * this AFTER the server has already committed the room, so a rejection here
 * would report a create that succeeded as a failure and strand the user with a
 * room they were told they do not have. Every step below is guarded.
 *
 * Configuring crypto here is belt-and-braces, and cheap: the sync loop runs its
 * own `onCryptoEvent` (matrix-js-sdk `sync.js:1194-1200`) strictly BEFORE it
 * emits `ClientEvent.Room` (`:1243`), so on the happy path the encryptor already
 * exists by the time the wait resolves and `ensureRoomCryptoConfigured` costs
 * one map lookup.
 *
 * It is NOT a cure for the federated-stub case CLAUDE.md documents: that helper
 * returns early on a room with no `m.room.encryption` state event, which is
 * exactly what a stub is, so it only does anything once `seedRoomStateIfMissing`
 * has injected the state.
 */
async function settleCreatedRoom(roomId: string): Promise<void> {
    // Captured before the wait: an account switch mid-wait swaps the module
    // global, and backfilling this room belongs to the client that created it.
    const client = matrixClient;
    // `.catch` and not a bare await: awaitCreatedRoom resolves null on every
    // reachable failure, but its listener teardown sits outside its own catch.
    const room = await awaitCreatedRoom(roomId).catch(() => null);
    if (!room) {
        console.warn(
            `[matrix] created room ${roomId} did not arrive over sync in time`,
        );
        return;
    }
    // Guarded despite crypto.ts's own try/catch: that one wraps the hook call
    // only, while the `room.getLiveTimeline().getState(...)` read that feeds it
    // sits outside, so a room without live timeline state throws straight
    // through.
    try {
        await ensureRoomCryptoConfigured(room);
    } catch (err) {
        console.warn(`[matrix] could not configure crypto for ${roomId}`, err);
    }
    // Backfill is a bonus, not a contract. `scrollback` does synchronous work
    // before it hands back a promise, so `.catch()` alone would not hold a
    // throw — and a create that already succeeded must never reject here.
    try {
        await client?.scrollback(room, 30);
    } catch {
        /* no history is survivable; the room still opens */
    }
}

// Follow-ups that failed after their room was already created, kept in memory
// for the session. Two readers, and only two: `createDirectMessage` looks up a
// stranded DM so an immediate retry reuses that room instead of creating a
// second one plus a second invite (the TX-01 duplicate), and `runFollowUp`
// clears the entry once a retry lands.
//
// It does NOT dedupe room creation generally: nothing reads a `space-link`
// entry back out, so re-running "Create room" after a failed space link still
// makes a second room. A named room has no dedupe key — two rooms with the same
// name are a legitimate thing to want — so there is nothing to match on.
//
// Exactly ONE registry per module: a per-call one would never see the earlier
// failure it exists for.
const pendingFollowUps = createPendingFollowUps();

/**
 * Write `m.direct` for a DM room.
 *
 * `addToMDirect` is what makes this IDEMPOTENT, and idempotence is the whole
 * reason a retry is safe to offer: this function is re-run by
 * `retryRoomFollowUp`, and an "unconfirmed" write may already have landed on
 * the server, so the same (userId, roomId) pair is written twice by design.
 * Do NOT inline it back to `[...(cur[userId] ?? []), roomId]` — that appends
 * unconditionally, so every retry grows the list, and a room listed twice in
 * `m.direct` is a DM shown twice in the sidebar with no way for the user to
 * clear it. (No unit test guards this; `client.ts` has no test harness.)
 */
async function writeDmDirectory(userId: string, roomId: string): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const cur = matrixClient.getAccountData(EventType.Direct)?.getContent() as
        Record<string, string[]> | undefined;
    await matrixClient.setAccountData(
        EventType.Direct,
        addToMDirect(cur, userId, roomId),
    );
}

/** Perform one follow-up write. Both variants are idempotent. */
async function performFollowUp(task: RoomFollowUpTask): Promise<void> {
    if (task.kind === "space-link") {
        await addRoomToSpace(task.spaceId, task.roomId);
        return;
    }
    await writeDmDirectory(task.userId, task.roomId);
}

/**
 * Retry ONE follow-up that failed after its room was created — the recovery
 * path for a partially-successful creation. Never creates a room.
 *
 * Bounded, and ONLY here. `setAccountData` awaits the `/sync` remote echo after
 * its PUT with no timeout of its own (matrix-js-sdk 41), so when sync is wedged
 * — precisely the condition that failed the write in the first place — an
 * unbounded retry never resolves: the toast that carried the button has already
 * expired, so the user is left with no recovery affordance AND no signal.
 * The first attempt inside createRoom/createDirectMessage is deliberately left
 * unbounded: it runs while the user is still watching the creation form, and
 * bounding it would change creation latency behaviour for everyone.
 */
export async function retryRoomFollowUp(
    task: RoomFollowUpTask,
): Promise<RoomFollowUp> {
    return runFollowUpBounded(task, performFollowUp, pendingFollowUps);
}

function getSpaceJoinAccess(spaceId: string): SpaceJoinAccess | null {
    const room = matrixClient?.getRoom(spaceId);
    if (!room) return null;
    const state = room.getLiveTimeline().getState(EventTimeline.FORWARDS);
    const content = state
        ?.getStateEvents("m.room.join_rules", "")
        ?.getContent() as { join_rule?: unknown; allow?: unknown } | undefined;
    const joinRule =
        typeof content?.join_rule === "string" ? content.join_rule : "invite";
    const allowedSpaceIds = Array.isArray(content?.allow)
        ? content.allow
              .filter(
                  (entry: any): entry is { type: string; room_id: string } =>
                      entry?.type === ROOM_MEMBERSHIP_ALLOW_TYPE &&
                      typeof entry?.room_id === "string",
              )
              .map((entry) => entry.room_id)
        : [];
    return {
        joinRule,
        allowedSpaceIds,
        directParentIds: getDirectParentSpaceIds(spaceId),
    };
}

export async function createRoom(
    name: string,
    topic: string,
    spaceId?: string,
    encrypt = false,
    videoRoom = false,
    restrictToSpace = false,
    additionalCreators: string[] = [],
): Promise<RoomCreationResult> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    // Room v12 creators are immutable and live in creation_content, so they
    // need a v12+ room version. Resolve it before the POST so a server that
    // cannot do it fails without leaving a half-configured room behind.
    const creators = normalizeAdditionalCreators(
        additionalCreators,
        matrixClient.getUserId(),
    );
    let roomVersion: string | undefined;
    if (creators.length) {
        roomVersion = pickCreatorRoomVersion(await getRoomVersionCapability());
        if (!roomVersion) throw new Error(t("client.creatorsNeedRoomV12"));
    }
    // When encrypting, turn it on at creation via initial_state (cleaner and
    // race-free vs. a follow-up state event). Encryption is irreversible.
    const initialState = [
        ...(encryptionInitialState(encrypt) ?? []),
        // Anyone who has joined the space can join the room, no invite each.
        ...(restrictToSpace && spaceId
            ? [
                  {
                      type: "m.room.join_rules",
                      state_key: "",
                      content: buildRestrictedJoinRuleContent(
                          collectAllowSpaceIds(spaceId, getSpaceJoinAccess),
                      ),
                  },
              ]
            : []),
    ];
    // A video room is marked by its immutable m.room.create type. The
    // call-friendly power levels below are already applied to every room this
    // client creates, so a video room needs nothing extra there.
    const creationContent = {
        ...(videoRoomCreationContent(videoRoom) ?? {}),
        ...(creators.length ? { additional_creators: creators } : {}),
    };
    // The power-level override only sets event levels. Creators are never
    // written to its `users` map (MSC4289 forbids that for creators).
    const result = await matrixClient.createRoom({
        name: name || undefined,
        topic: topic || undefined,
        visibility: "private" as any,
        preset: "private_chat" as any,
        power_level_content_override: {
            events: { ...CALL_POWER_LEVEL_EVENTS },
        },
        ...(Object.keys(creationContent).length
            ? { creation_content: creationContent }
            : {}),
        ...(roomVersion ? { room_version: roomVersion } : {}),
        ...(initialState.length ? { initial_state: initialState as any } : {}),
    });
    const roomId = result.room_id;
    await inviteCreators(roomId, creators);
    // The room now EXISTS. A failed space link must not be reported as a
    // failed creation — that is what makes the user retry into a duplicate.
    const followUp = spaceId
        ? await runFollowUp(
              { kind: "space-link", roomId, spaceId },
              performFollowUp,
              pendingFollowUps,
          )
        : NO_FOLLOW_UP;
    // Supersedes a bare getRoom()+scrollback: createRoom is a bare POST, so the
    // store does not hold this room yet and scrollback would find nothing to
    // backfill. This waits for it to arrive, configures crypto, then backfills.
    await settleCreatedRoom(roomId);
    // Scheduled AFTER the wait — do not hoist it. The reconcile diffs the
    // server's joined list against the store, and a room still absent there
    // gets healed out-of-band (materializeJoinedRoom: /join, /state, backfill)
    // in a race with the sync that is about to deliver it, and is flagged as
    // healed (unverified trust indicators) for the session. Waiting first makes
    // that the exception, not the default. Rare, not impossible: on a
    // NEW_ROOM_SYNC_TIMEOUT_MS timeout getRoom() is still null here.
    scheduleJoinedRoomsReconcile();
    return { roomId, followUp };
}

export async function createSpace(
    name: string,
    topic: string,
    starterRooms = false,
    parentSpaceId?: string,
    restrictToParent = true,
): Promise<RoomCreationResult> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const initialState =
        parentSpaceId && restrictToParent
            ? [
                  {
                      type: "m.room.join_rules",
                      state_key: "",
                      content: buildRestrictedJoinRuleContent(
                          collectAllowSpaceIds(
                              parentSpaceId,
                              getSpaceJoinAccess,
                          ),
                      ),
                  },
              ]
            : [];
    const result = await matrixClient.createRoom({
        name: name || undefined,
        topic: topic || undefined,
        visibility: "private" as any,
        preset: "private_chat" as any,
        creation_content: { type: "m.space" },
        power_level_content_override: {
            events: { "m.space.child": 0 },
        },
        ...(initialState.length ? { initial_state: initialState as any } : {}),
    });
    const spaceId = result.room_id;
    const followUp = parentSpaceId
        ? await runFollowUp(
              { kind: "space-link", roomId: spaceId, spaceId: parentSpaceId },
              performFollowUp,
              pendingFollowUps,
          )
        : NO_FOLLOW_UP;
    if (parentSpaceId) {
        await settleCreatedRoom(spaceId);
    } else if (starterRooms) {
        // The space exists whatever happens here, so a room that fails to
        // appear is left for the user to add, not reported as a failed create.
        try {
            await settleCreatedRoom(spaceId);
            await createRoom(
                t("quickActions.starterTextName"),
                "",
                spaceId,
                false,
                false,
                true,
            );
            await createRoom(
                t("quickActions.starterVoiceName"),
                "",
                spaceId,
                false,
                true,
                true,
            );
        } catch (err) {
            console.warn("[space] couldn't add the starter rooms", err);
        }
    }
    scheduleJoinedRoomsReconcile();
    return { roomId: spaceId, followUp };
}

export function canAddRoomToSpace(spaceId: string): boolean {
    const space = matrixClient?.getRoom(spaceId);
    if (!space) return false;
    const myLevel = getMyPowerLevel(space);
    const pl = getRoomPowerLevels(space);
    // Tolerate a pre-v10 numeric-string level in the events map; fall back to
    // the already-defaulted state_default when the key is absent.
    const required = coercePl(pl.events["m.space.child"], pl.state_default);
    return myLevel >= required;
}

export async function addRoomToSpace(
    spaceId: string,
    roomId: string,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const userId = matrixClient.getUserId() ?? "";
    const serverName = userId.includes(":") ? userId.split(":")[1] : "";
    const childRoom = matrixClient.getRoom(roomId);
    const members = childRoom?.getJoinedMembers().map((m) => m.userId) ?? [];
    await (matrixClient as any).sendStateEvent(
        spaceId,
        "m.space.child",
        { via: pickViaServers(serverName, members) },
        roomId,
    );
}

export interface UserSearchResult {
    userId: string;
    displayName: string | null;
    /** http thumbnail URL, ready for <img src> */
    avatarUrl: string | null;
}

/** The logged-in account's server name (the part after `:` in your own user id). */
export function getOwnServerName(): string {
    return matrixClient?.getDomain() ?? "";
}

/** Search the homeserver's user directory (user IDs, display names, domains). */
export async function searchUserDirectory(
    term: string,
    limit = 10,
): Promise<{ users: UserSearchResult[]; limited: boolean }> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const res = await matrixClient.searchUserDirectory({ term, limit });
    const users = mapUserSearchResults(res.results, {
        ownUserId: matrixClient.getUserId(),
        term,
    }).map((u) => ({
        userId: u.userId,
        displayName: u.displayName,
        avatarUrl: mxcToHttp(u.avatarMxc, 64),
    }));
    return { users, limited: res.limited };
}

/** In-flight DM creates, keyed by active account + contact. See below. */
const dmCreatesByUser = createInFlightByKey<RoomCreationResult>();
/** Per-contact "wants encryption?" so a racing caller can't pin a DM plaintext. */
const dmEncryptIntent = createDmEncryptIntent();

/**
 * Open (or reuse) the DM with `userId`.
 *
 * Concurrent calls for the same contact are collapsed onto the first one. They
 * have to be: the reuse check below reads `m.direct` account data that a
 * simultaneous create has not written yet, so two overlapping calls both miss
 * it and create two DM rooms for one contact — and with encryption now on by
 * default but overridable, possibly one encrypted and one not. The UI cannot
 * prevent this on its own; a component guard dies with the component, and the
 * call menu unmounts the moment its backdrop is clicked.
 *
 * Two consequences, both deliberate:
 * - The key is released when the call SETTLES, failure included. A rejected
 *   promise left in the map would fail every later attempt for that contact
 *   for the rest of the session.
 * - A joiner's `encrypt` argument is IGNORED — it gets the first caller's room,
 *   with the first caller's encryption choice. That is the honest trade for not
 *   creating a second room; the alternative is exactly the bug above. In
 *   practice the surfaces all read the same setting, so they agree.
 */
export function createDirectMessage(
    userId: string,
    encrypt = false,
): Promise<RoomCreationResult> {
    const ownUserId = matrixClient?.getUserId() ?? "";
    const key = dmDedupeKey(ownUserId, userId);
    // A null key means the owner id isn't known yet: deduping on a degenerate
    // key would let a pre-whoami call and a post-whoami call mint two rooms.
    if (!key) throw new Error(t("client.notLoggedIn"));
    dmEncryptIntent.raise(key, encrypt);
    return dmCreatesByUser.run(key, () =>
        // Read the intent at create time (below, in openDirectMessage) so a
        // `true` raised by a later concurrent caller before the room is built
        // still wins; clear it once this create settles.
        openDirectMessage(userId, () =>
            dmEncryptIntent.resolve(key, encrypt),
        ).finally(() => dmEncryptIntent.clear(key)),
    );
}

/** The joined DM room `m.direct` lists for `userId`, if any. */
function reusableDmRoom(userId: string): string | null {
    const existing = matrixClient
        ?.getAccountData(EventType.Direct)
        ?.getContent() as Record<string, string[]> | undefined;
    // Reuse the first room we are actually JOINED to — never blindly [0]. A
    // stale first entry (a DM the user left/forgot, or a federated room whose
    // state never synced so the client doesn't hold it) has no "join"
    // membership; checking only [0] made a dead first entry skip a live DM at
    // [1+] and mint a duplicate room on every open. See utils/dmReuse.
    return (
        firstReusableDmRoom(existing?.[userId], (id) =>
            matrixClient?.getRoom(id)?.getMyMembership(),
        ) ?? null
    );
}

/**
 * Whether opening a DM with `userId` would land on a room that already exists
 * — a joined DM, or one stranded by a failed `m.direct` write this session —
 * rather than creating one. The lazy-DM entry points ask this first: an
 * existing DM opens straight away through `createDirectMessage`, and only a
 * genuinely new one becomes a draft that is created on its first message.
 */
export function hasExistingDirectMessage(userId: string): boolean {
    if (!matrixClient) return false;
    if (reusableDmRoom(userId)) return true;
    return (
        strandedDmRoom(pendingFollowUps, userId, (id) =>
            isRoomGone(matrixClient?.getRoom(id)?.getMyMembership()),
        ) !== null
    );
}

async function openDirectMessage(
    userId: string,
    getEncrypt: () => boolean,
): Promise<RoomCreationResult> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    // Reuse existing DM room if one exists. An existing DM keeps its own
    // encryption state — we never change it here (encryption is irreversible).
    const reusable = reusableDmRoom(userId);
    if (reusable) return { roomId: reusable, followUp: NO_FOLLOW_UP };
    // A DM whose m.direct write failed earlier this session is NOT in m.direct,
    // so the check above cannot see it. Retry that write against the existing
    // room rather than creating a second room (and a second invite).
    //
    // isRoomGone answers "definitively gone", not "usable" — see its own doc
    // for why an unseen room must NOT count as gone.
    //
    // The deliberate trade, stated plainly: if the room really was created but
    // /sync never delivers it (a correlated server degradation — the same
    // outage that failed the m.direct write can also stall sync), membership
    // stays undefined forever, isRoomGone stays false, and every later
    // createDirectMessage for this partner hands back a room the user cannot
    // open. They are soft-locked out of DMing that person until they reload,
    // which drops the registry. That is the right side to err on: the failure
    // mode is one unusable room in one page session, recovered by a reload,
    // versus silently minting duplicate rooms and duplicate invites — which is
    // permanent, visible to the other user, and cannot be undone by a reload.
    const stranded = strandedDmRoom(pendingFollowUps, userId, (id) =>
        isRoomGone(matrixClient?.getRoom(id)?.getMyMembership()),
    );
    if (stranded) {
        const followUp = await runFollowUp(
            stranded,
            performFollowUp,
            pendingFollowUps,
        );
        // Same warm-up the fresh-creation path does: this room is about to be
        // opened, and without it the timeline starts empty until /sync fills
        // it. Best-effort — a failed backfill must not fail the reuse.
        const room = matrixClient.getRoom(stranded.roomId);
        if (room) await matrixClient.scrollback(room, 30).catch(() => {});
        return { roomId: stranded.roomId, followUp };
    }
    const initialState = encryptionInitialState(getEncrypt());
    // A cross-server DM created at the homeserver's newest default room version
    // can have its invite rejected by the invitee's server (v12's m.room.create
    // fails federated invite validation on some servers → the invite never
    // lands and the DM presents as an "Empty room"). Cap cross-server DMs at a
    // federation-safe version; same-server DMs keep the server default.
    const rv = await getRoomVersionCapability().catch(() => ({
        default: "",
        available: [] as string[],
    }));
    const roomVersion = pickDmRoomVersion({
        inviteeUserId: userId,
        ownUserId: matrixClient.getUserId() ?? "",
        available: rv.available,
        default: rv.default,
    });
    const result = await matrixClient.createRoom({
        invite: [userId],
        is_direct: true,
        preset: "trusted_private_chat" as any,
        visibility: "private" as any,
        power_level_content_override: {
            events: { ...CALL_POWER_LEVEL_EVENTS },
        },
        ...(roomVersion ? { room_version: roomVersion } : {}),
        ...(initialState ? { initial_state: initialState as any } : {}),
    });
    const roomId = result.room_id;
    // The room and the invite are already on the server. A failed m.direct
    // write only means the room is not FILED as a DM yet — say exactly that.
    // Goes through runFollowUp/writeDmDirectory rather than an inline
    // setAccountData: the inline form appends unconditionally, so a retry lists
    // the room twice in m.direct and the DM appears twice in the sidebar.
    const followUp = await runFollowUp(
        { kind: "dm-account-data", roomId, userId },
        performFollowUp,
        pendingFollowUps,
    );
    // Do not resolve until the room is real and crypto knows about it: the
    // caller opens this room immediately, and the SDK sends PLAINTEXT into a
    // room it does not yet hold. Supersedes a bare getRoom()+scrollback for the
    // same reason as the fresh-creation path above.
    await settleCreatedRoom(roomId);
    return { roomId, followUp };
}

/**
 * Turn on encryption for an existing room by sending the `m.room.encryption`
 * state event with the standard Megolm algorithm. IRREVERSIBLE — the Matrix
 * spec has no way to switch encryption back off. Callers must gate on power
 * level (see `getEnableEncryptionState`) and confirm intent first. Throws on
 * failure (e.g. insufficient power level); the caller surfaces the error.
 */
export async function enableRoomEncryption(roomId: string): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    await (matrixClient as any).sendStateEvent(
        roomId,
        ROOM_ENCRYPTION_EVENT_TYPE,
        { algorithm: ENCRYPTION_ALGORITHM },
        "",
    );
}

/** Invite a user to an existing room or space. Throws on failure (caller surfaces). */
export async function inviteUser(
    roomId: string,
    userId: string,
    reason?: string,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    await matrixClient.invite(roomId, userId, reason);
}

/**
 * Invite someone to a room by email (3PID). Requires the homeserver to have a
 * configured identity server (see {@link getIdentityServer}); rejects with the
 * server's error otherwise. Throws on failure (caller surfaces).
 */
export async function inviteEmailToRoom(
    roomId: string,
    address: string,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    await matrixClient.inviteByThreePid(roomId, "email", address);
}

/** The client's configured identity-server base URL, or undefined if none is set. */
export function getIdentityServer(): string | undefined {
    return matrixClient?.getIdentityServerUrl();
}

/** User ids currently in the room with any of the given memberships (default join+invite). */
export function getRoomMemberIds(
    roomId: string,
    memberships: string[] = ["join", "invite"],
): string[] {
    const room = matrixClient?.getRoom(roomId);
    if (!room) return [];
    return room
        .getMembers()
        .filter((m) => memberships.includes(m.membership ?? ""))
        .map((m) => m.userId);
}

/**
 * Whether the current user may invite to this room. Normal path: power level ≥
 * the room's `invite` PL. Room-v12 (MSC4289) creators are handled by
 * getUserPowerLevel's shared effective-level rule.
 */
export function canInviteToRoom(roomId: string): boolean {
    const room = matrixClient?.getRoom(roomId);
    const me = matrixClient?.getUserId();
    if (!room || !me) return false;
    // getRoomPowerLevels now applies the spec `invite` default of 0 (v1.4) and
    // coerces pre-v10 numeric-string levels; getUserPowerLevel already lifts a
    // v12 creator (its bespoke creator branch is the shared, version-gated rule).
    return getUserPowerLevel(room, me) >= getRoomPowerLevels(room).invite;
}

export function getInvitedRooms(): Room[] {
    if (!matrixClient) return [];
    return matrixClient
        .getRooms()
        .filter(
            (r) =>
                r.getMyMembership() === "invite" &&
                !isDismissedInvite(r) &&
                !isInviteHidden(r),
        );
}

/**
 * Invites being accepted whose join `/sync` has not confirmed yet: the room
 * still reads as an invite meanwhile, and the shell must not take the user
 * from it to the invites inbox (see `isAcceptingInvite`).
 */
const acceptingInvites = new Set<string>();

/** Whether `roomId` is an invite this client is accepting right now. */
export function isAcceptingInvite(roomId: string): boolean {
    return acceptingInvites.has(roomId);
}

export async function acceptInvite(roomId: string): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    // Read whether this invite is a direct (1:1) chat and who sent it BEFORE
    // joining — once we join, the invite membership we inspect is superseded.
    const inviteRoom = matrixClient.getRoom(roomId);
    const isDirect = !!inviteRoom && isDirectInvite(inviteRoom);
    const inviter = inviteRoom ? getInviteSender(inviteRoom) : null;
    // Membership keeps reading "invite" until the join comes back over /sync;
    // claim the room as landable meanwhile so no refresh moves the user off it.
    markRoomPendingArrival(roomId);
    acceptingInvites.add(roomId);
    try {
        await matrixClient.joinRoom(roomId);
    } catch (e) {
        pendingJoins.delete(roomId);
        acceptingInvites.delete(roomId);
        throw e;
    }
    clearPendingWhenSynced(
        acceptingInvites,
        roomId,
        (room) => room?.getMyMembership() !== "invite",
    );
    // Record peer-initiated DMs in m.direct so they surface in the DM section,
    // mirroring what createDirectMessage does for self-initiated DMs. Best-effort:
    // a failed account-data write must not strand the user after a joined room.
    if (isDirect && inviter) {
        const cur =
            (matrixClient.getAccountData(EventType.Direct)?.getContent() as
                Record<string, string[]> | undefined) ?? {};
        await matrixClient
            .setAccountData(
                EventType.Direct,
                addToMDirect(cur, inviter, roomId),
            )
            .catch(() => {});
    }
    // Accepting an invite leaves the room holding only what invite_state
    // shipped — create, name, join_rules, a couple of member events — and the
    // server never re-delivers the rest for a room it already streamed to us.
    // Force the seed: the usual "has no m.room.create" test can't detect this,
    // since those events are perfectly real. Without it a bridged SPACE joined
    // by invite has zero m.space.child edges, so it lists no channels and every
    // room joined inside it is filed as an orphan into Home (2026-07-26).
    await seedRoomStateIfMissing(roomId, true);
    const room = matrixClient.getRoom(roomId);
    if (room) await matrixClient.scrollback(room, 30).catch(() => {});
    scheduleJoinedRoomsReconcile();
}

// Invites the user rejected, hidden locally by the invite's event id. A reject
// can succeed on the server and still never reach the local Room: under
// sliding sync (MSC4186) the server simply drops the room from the list, and
// the SDK's sliding-sync path never moves an invite to "leave", so it sat in
// the inbox forever. A dead room's remote reject can also fail outright with
// the server keeping the invite. Keyed by event id so a fresh invite to the
// same room still shows. Persisted per account so the ghost cannot return
// from the sync cache on reload.
const DISMISSED_INVITES_MAX = 100;

function dismissedInvitesKey(): string | null {
    const me = matrixClient?.getUserId();
    return me ? `dismissedInvites:${me}` : null;
}

let dismissedInvitesCache: { key: string; map: Record<string, string> } | null =
    null;

function loadDismissedInvites(): Record<string, string> {
    const key = dismissedInvitesKey();
    if (!key) return {};
    if (dismissedInvitesCache?.key === key) return dismissedInvitesCache.map;
    let map: Record<string, string> = {};
    try {
        const parsed = JSON.parse(localStorage.getItem(key) ?? "{}");
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
            for (const [k, v] of Object.entries(parsed)) {
                if (typeof v === "string") map[k] = v;
            }
        }
    } catch {
        map = {};
    }
    dismissedInvitesCache = { key, map };
    return map;
}

function inviteEventId(room: Room): string {
    const me = matrixClient?.getUserId();
    return (me && room.getMember(me)?.events.member?.getId()) || "";
}

function dismissInvite(roomId: string): void {
    const key = dismissedInvitesKey();
    const room = matrixClient?.getRoom(roomId);
    if (!key || !room) return;
    const map = { ...loadDismissedInvites(), [roomId]: inviteEventId(room) };
    const ids = Object.keys(map);
    for (const id of ids.slice(0, -DISMISSED_INVITES_MAX)) delete map[id];
    dismissedInvitesCache = { key, map };
    try {
        localStorage.setItem(key, JSON.stringify(map));
    } catch {
        // Private-mode localStorage can throw; the in-memory hide still holds.
    }
    for (const cb of roomUpdateSubscribers) cb();
}

/**
 * A room's membership as the store holds it, with when the pending invite was
 * sent; null when the store has no such room (see declinedInvites.ts).
 */
export function lookupInvite(
    roomId: string,
): { membership: string; inviteTs?: number } | null {
    const room = matrixClient?.getRoom(roomId);
    const me = matrixClient?.getUserId();
    if (!room || !me) return null;
    const membership = room.getMyMembership();
    const ts = room.getMember(me)?.events.member?.getTs();
    return membership === "invite" && ts
        ? { membership, inviteTs: ts }
        : { membership };
}

/**
 * An invite already declined on the server (from a notification): settle it
 * locally as rejectInvite does, without asking the server again.
 */
export function settleDeclinedInvite(roomId: string): void {
    // dismissInvite keys by the invite event, so before the membership moves.
    dismissInvite(roomId);
    const room = matrixClient?.getRoom(roomId);
    if (room?.getMyMembership() === "invite") room.updateMyMembership("leave");
}

/** A pending invite the user already rejected (see dismissInvite). */
function isDismissedInvite(room: Room): boolean {
    const dismissed = loadDismissedInvites()[room.roomId];
    return dismissed !== undefined && dismissed === inviteEventId(room);
}

export async function rejectInvite(roomId: string): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    try {
        await matrixClient.leave(roomId);
        // Sliding sync never streams the leave back for an invite; settle the
        // local membership ourselves (fires Room.myMembership for the list).
        const room = matrixClient.getRoom(roomId);
        if (room?.getMyMembership() === "invite")
            room.updateMyMembership("leave");
    } catch (e) {
        // 403 / 404: the server refuses or no longer knows the invite (e.g. a
        // dead room's failed remote reject), so it is unactionable: hide it
        // rather than strand it. Offline and 5xx stay errors worth retrying.
        const status = (e as MatrixError)?.httpStatus;
        if (status !== 403 && status !== 404) throw e;
        console.warn("Server could not reject invite, hiding locally", e);
    }
    dismissInvite(roomId);
}

/**
 * Knock on a room (request to join). Resolves to the room id; the membership
 * becomes "knock" via sync. Knocking an already-knocked room is a server-side
 * no-op.
 */
export async function knockRoom(
    roomIdOrAlias: string,
    reason?: string,
    via?: string[],
): Promise<string> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const result = await matrixClient.knockRoom(
        roomIdOrAlias,
        buildKnockOpts(reason, via),
    );
    return result.room_id;
}

export function getKnockedRooms(): Room[] {
    if (!matrixClient) return [];
    return matrixClient
        .getRooms()
        .filter((r) => r.getMyMembership() === "knock");
}

/** Retract a pending knock by leaving the room. */
export async function cancelKnock(roomId: string): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    await matrixClient.leave(roomId);
}

/** Whether our pending invite to `room` is for a direct chat. */
export function isDirectInvite(room: Room): boolean {
    const me = matrixClient?.getUserId();
    const event = me ? room.getMember(me)?.events.member : undefined;
    return event?.getContent().is_direct === true;
}

export function getInviteSender(room: Room): string | null {
    const me = matrixClient?.getUserId();
    if (!me) return null;
    const member = room.getMember(me);
    return member?.events.member?.getSender() ?? null;
}

export interface ReactionGroup {
    key: string;
    count: number;
    isMine: boolean; // true even while local echo is pending
    myEventId: string | null; // only set once server-confirmed (used for removal)
    reactorIds: string[]; // deduped non-null senders for this key
    /** MSC4027 shortcode carried by a custom reaction, if any (no colons). */
    shortcode: string | null;
    /** The user's reaction is only a local echo so far (shown greyed out). */
    pending: boolean;
    /** Local echo id of a pending own reaction that can still be cancelled. */
    pendingEventId: string | null;
}

export function getReactions(room: Room, eventId: string): ReactionGroup[] {
    if (!matrixClient) return [];
    try {
        const relations = room.relations.getChildEventsForEvent(
            eventId,
            "m.annotation",
            "m.reaction",
        );
        if (!relations) return [];

        const ownUserId = matrixClient.getUserId();
        // Dedupe + own-reaction counting lives in a pure, unit-tested helper.
        const annotations: ReactionAnnotation[] = relations
            .getRelations()
            .map((e) => ({
                sender: e.getSender() ?? null,
                key: e.getContent()?.["m.relates_to"]?.key ?? "",
                id: e.getId() ?? null,
                status: e.status,
                isRedacted: e.isRedacted(),
            }));
        const shortcodeByKey = new Map<string, string>();
        for (const e of relations.getRelations()) {
            if (e.isRedacted()) continue;
            const key = e.getContent()?.["m.relates_to"]?.key;
            const name = reactionShortcodeFromContent(e.getContent());
            if (typeof key === "string" && name && !shortcodeByKey.has(key)) {
                shortcodeByKey.set(key, name);
            }
        }
        return countReactions(annotations, ownUserId).map((g) => ({
            ...g,
            shortcode: shortcodeByKey.get(g.key) ?? null,
        }));
    } catch {
        return [];
    }
}

/** Everyone who reacted to a message, by key, with when and which event to
 *  redact: the data behind the reactions viewer. */
export function getReactionDetails(
    room: Room,
    eventId: string,
): ReactionDetailGroup[] {
    if (!matrixClient) return [];
    try {
        const relations = room.relations.getChildEventsForEvent(
            eventId,
            "m.annotation",
            "m.reaction",
        );
        if (!relations) return [];
        return groupReactionDetails(
            relations.getRelations().map((e) => ({
                sender: e.getSender() ?? null,
                key: e.getContent()?.["m.relates_to"]?.key ?? "",
                ts: e.getTs(),
                id: e.getId() ?? null,
                status: e.status,
                isRedacted: e.isRedacted(),
            })),
        );
    } catch {
        return [];
    }
}

export async function sendReaction(
    roomId: string,
    eventId: string,
    key: string,
    shortcode?: string | null,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    // Deduplicate: don't send if user already has this reaction (including local echoes)
    const room = matrixClient.getRoom(roomId);
    if (room) {
        const existing = getReactions(room, eventId);
        if (existing.some((g) => g.key === key && g.isMine)) return;
    }
    // Custom (mxc) reactions also carry their emote name (MSC4027) so other
    // clients and our own hover text can show `:name:` rather than the URI.
    const name = isMxcReactionKey(key)
        ? normalizeReactionShortcode(shortcode)
        : null;
    try {
        await matrixClient.sendEvent(
            roomId,
            "m.reaction" as never,
            {
                "m.relates_to": {
                    rel_type: "m.annotation",
                    event_id: eventId,
                    key,
                },
                ...(name ? { [REACTION_SHORTCODE_KEY]: name } : {}),
            } as never,
        );
    } catch (err) {
        // The failed echo would keep the chip looking like ours. Drop it so
        // the count and highlight roll back, then let the caller toast.
        cancelFailedReactionEcho(roomId, eventId, key);
        throw err;
    }
}

/** Cancel the last NOT_SENT own reaction echo for this target and key. */
function cancelFailedReactionEcho(
    roomId: string,
    eventId: string,
    key: string,
): void {
    if (!matrixClient) return;
    const me = matrixClient.getUserId();
    const room = matrixClient.getRoom(roomId);
    if (!room) return;
    let echo: MatrixEvent | undefined;
    try {
        for (const e of room.getPendingEvents()) {
            const rel = e.getContent()?.["m.relates_to"];
            if (
                e.getType() === "m.reaction" &&
                e.getSender() === me &&
                e.status === EventStatus.NOT_SENT &&
                rel?.event_id === eventId &&
                rel?.key === key
            ) {
                echo = e;
            }
        }
    } catch {
        return;
    }
    if (!echo) return;
    try {
        matrixClient.cancelPendingEvent(echo);
    } catch (cancelErr) {
        console.warn(
            "[sendReaction] cancel of failed reaction echo failed",
            cancelErr,
        );
    }
}

/**
 * Deleting our own echo the server never got (a failed or still-queued send)
 * means cancelling it, not redacting it: a redaction of a local `~` id cannot
 * reach the server, and the SDK's send gate blocks it behind the very echo it
 * targets, while its own echo already hides that echo's row. The failed
 * message then sat in the pending list, invisible, holding every later send
 * in the room. Returns true when `eventId` was such an echo and is gone.
 */
function cancelUnsentEcho(roomId: string, eventId: string): boolean {
    if (!matrixClient || !isLocalEchoId(eventId)) return false;
    let pending: MatrixEvent[];
    try {
        pending = matrixClient.getRoom(roomId)?.getPendingEvents() ?? [];
    } catch {
        return false;
    }
    const echo = pending.find((e) => e.getId() === eventId);
    if (
        !echo ||
        (echo.status !== EventStatus.NOT_SENT &&
            echo.status !== EventStatus.QUEUED &&
            echo.status !== EventStatus.ENCRYPTING)
    )
        return false;
    deleteFailedMessage(echo);
    return true;
}

export async function removeReaction(
    roomId: string,
    reactionEventId: string,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    if (cancelUnsentEcho(roomId, reactionEventId)) return;
    try {
        await matrixClient.redactEvent(roomId, reactionEventId);
    } catch (err) {
        // A failed redaction leaves a NOT_SENT redaction echo that hides the
        // reaction locally. Cancel it so the reaction reappears, then rethrow.
        const room = matrixClient.getRoom(roomId);
        const echo = room
            ? findFailedRedactionEcho(
                  room.getPendingEvents(),
                  reactionEventId,
                  EventStatus.NOT_SENT,
              )
            : undefined;
        if (echo) {
            try {
                matrixClient.cancelPendingEvent(echo);
            } catch (cancelErr) {
                console.warn(
                    "[removeReaction] cancel of failed redaction echo failed",
                    cancelErr,
                );
            }
        }
        throw err;
    }
}

export async function deleteMessage(
    roomId: string,
    eventId: string,
    reason?: string,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    if (cancelUnsentEcho(roomId, eventId)) return;
    // 4-arg form: txnId undefined (SDK generates one), opts carries the
    // optional redaction reason. Omitting opts entirely when there is no
    // reason keeps the request byte-identical to the old 2-arg call.
    try {
        await matrixClient.redactEvent(
            roomId,
            eventId,
            undefined,
            reason ? { reason } : undefined,
        );
    } catch (err) {
        // audit UX-03: Failed delete must not look successful. On error, the
        // SDK's local redaction echo stays in getPendingEvents() with status
        // NOT_SENT (room.ts reverts only on CANCELLED), so the UI still hides
        // the message. Cancel the echo so it reappears.
        const room = matrixClient.getRoom(roomId);
        if (room) {
            const echo = findFailedRedactionEcho(
                room.getPendingEvents(),
                eventId,
                EventStatus.NOT_SENT,
            );
            if (echo) {
                // Keep the redaction error as the one callers see.
                try {
                    matrixClient.cancelPendingEvent(echo);
                } catch (cancelErr) {
                    console.warn(
                        "[deleteMessage] cancel of failed redaction echo failed",
                        cancelErr,
                    );
                }
            }
        }
        throw err;
    }
    const deleted = matrixClient?.getRoom(roomId)?.findEventById(eventId);
    if (!deleted || deleted.getSender() === matrixClient?.getUserId())
        void updateInvitePreview(roomId, eventId, null);
    await redactEditsOf(roomId, eventId);
}

/** Relation pages followed per lookup before giving up (safety cap). */
const MAX_EDIT_RELATION_PAGES = 20;

/**
 * Redact the `m.replace` edits of a message, best-effort. An edit is its own
 * event, so redacting the original alone leaves the edited text visible to
 * other clients. Only edits sent by the ORIGINAL message's sender are
 * redacted: edits from anyone else are invalid and ignored. A moderator who
 * deletes someone else's message therefore also deletes that person's edits
 * (the server refuses without redact power, which is logged per edit).
 * Failures are logged, never thrown, because the original is already gone.
 */
async function redactEditsOf(
    roomId: string,
    eventId: string,
    // An edit that must stay (the one just sent), never redacted.
    exceptId?: string,
): Promise<void> {
    const client = matrixClient;
    const room = client?.getRoom(roomId);
    if (!client) return;
    // Falls back to our own id when the original's sender cannot be found.
    const originalSender =
        (await originalSenderOf(client, room, roomId, eventId)) ??
        client.getUserId();
    if (!originalSender) return;
    // Encrypted rooms index the edit under m.room.encrypted until decryption
    // re-indexes it under its cleartext type, so both keys are read.
    const edits = new Map<string, MatrixEvent>();
    if (room) {
        for (const childType of ["m.room.message", "m.room.encrypted"]) {
            const rel = room.relations.getChildEventsForEvent(
                eventId,
                "m.replace",
                childType,
            );
            for (const ev of rel?.getRelations() ?? []) {
                const id = ev.getId();
                if (id) edits.set(id, ev);
            }
        }
    }
    // Edits this client never received (not loaded, or from before a re-join):
    // ask the server for every m.replace of the event, following pagination.
    // Best-effort: pages already read are kept if a later page fails.
    try {
        let from: string | undefined;
        for (let page = 0; page < MAX_EDIT_RELATION_PAGES; page++) {
            const remote = await client.relations(
                roomId,
                eventId,
                "m.replace",
                null,
                {
                    limit: 100,
                    ...(from ? { from } : {}),
                },
            );
            for (const ev of remote.events) {
                const id = ev.getId();
                if (id && !edits.has(id)) edits.set(id, ev);
            }
            if (!remote.nextBatch) break;
            from = remote.nextBatch;
        }
    } catch (err) {
        console.warn("[redactEditsOf] relations lookup failed", err);
    }
    const byId = new Map(
        [...edits].map(([id, ev]) => [
            id,
            { id, sender: ev.getSender(), redacted: ev.isRedacted() },
        ]),
    );
    // Sequential on purpose: a burst of redactions can hit rate limits. One
    // failure must not stop the rest.
    for (const editId of editIdsToRedact(
        byId.values(),
        originalSender,
        exceptId,
    )) {
        try {
            await client.redactEvent(roomId, editId);
        } catch (err) {
            console.warn("[redactEditsOf] redaction of an edit failed", err);
        }
    }
}

/**
 * Sender of the original message: from the loaded timeline when possible,
 * otherwise from the server. Null when it cannot be determined.
 */
async function originalSenderOf(
    client: MatrixClient,
    room: Room | null | undefined,
    roomId: string,
    eventId: string,
): Promise<string | null> {
    const local = room?.findEventById(eventId)?.getSender();
    if (local) return local;
    try {
        const raw = await client.fetchRoomEvent(roomId, eventId);
        return raw.sender ?? null;
    } catch (err) {
        console.warn("[redactEditsOf] original event lookup failed", err);
        return null;
    }
}

/**
 * Report an event to the homeserver admins as inappropriate.
 * `score` ranges -100 (most offensive) to 0 (inoffensive).
 */
export async function reportEvent(
    roomId: string,
    eventId: string,
    score: number,
    reason: string,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    await matrixClient.reportEvent(roomId, eventId, score, reason);
}

export interface CustomEmoji {
    shortcode: string;
    mxcUrl: string; // mxc:// url (used in formatted_body so other clients can proxy it)
    url: string; // http url (used for display in our own picker)
    // MSC2545 image-pack metadata, carried through so a sticker send can echo
    // the pack's declared info (w/h/mimetype/size) and body. Absent for packs
    // that don't declare them (and unused for emoticon rendering).
    info?: Record<string, unknown>;
    body?: string;
    /** What to type between colons for exactly this one, when an emoji before
     *  it has the plain shortcode (`cat/my_pack`). Set by getCustomEmojis. */
    token?: string;
    /** Where it comes from, for labels: the room or space holding its pack,
     *  or "user" for the account's own emotes. Set by getCustomEmojis. */
    source?: string;
}

export interface CustomEmojiPack {
    id: string; // 'user' or a room ID
    name: string;
    avatarUrl?: string; // http avatar URL for space packs
    roomId?: string;
    stateKey?: string;
    sourceName?: string;
    inherited?: boolean;
    emojis: CustomEmoji[];
}

interface RoomEmoteImageContent {
    url?: string;
    usage?: string[];
    [key: string]: unknown;
}

interface RoomEmoteContent {
    images?: Record<string, RoomEmoteImageContent>;
    pack?: {
        display_name?: string;
        avatar_url?: string;
        attribution?: string;
        usage?: string[];
        [key: string]: unknown;
    };
    [key: string]: unknown;
}

// Sticker types mirror emoji types
export type CustomSticker = CustomEmoji;

export type ImageUsage = "emoticon" | "sticker";

export interface CustomPackImage extends CustomEmoji {
    usage: ImageUsage[];
    canEmoji: boolean;
    canSticker: boolean;
}

export interface CustomImagePack {
    id: string;
    name: string;
    avatarUrl?: string;
    roomId?: string;
    stateKey?: string;
    sourceName?: string;
    inherited?: boolean;
    /** MSC2545 pack.attribution (credit for the artwork). */
    attribution?: string;
    /** Pack-level usage default, when the pack declares one. */
    usage?: ImageUsage[];
    /** Enabled globally via m.image_pack.rooms / im.ponies.emote_rooms
     *  (usable in every room). */
    global?: boolean;
    /** Room packs: our power level covers every event an edit writes. */
    editable?: boolean;
    images: CustomPackImage[];
}

export interface CustomStickerPack {
    id: string;
    name: string;
    avatarUrl?: string;
    roomId?: string;
    stateKey?: string;
    sourceName?: string;
    inherited?: boolean;
    stickers: CustomSticker[];
}

// Effective usage (resolveImageUsage): image-level overrides pack-level;
// absent at both levels means both kinds, and only unknown usages means none.
function matchesUsage(
    imageUsage: string[] | undefined,
    packUsage: string[] | undefined,
    kind: ImageUsage,
): boolean {
    return resolveImageUsage(imageUsage, packUsage).includes(kind);
}

/** Optional MSC2545 image `info` / `body` written alongside a new image. */
export interface PackImageMeta {
    info?: Record<string, unknown>;
    body?: string;
}

// MSC2545 per-image metadata (info/body), forwarded onto CustomEmoji so a
// sticker send can echo it. Only present when the pack declares them, so packs
// without info degrade to today's behaviour.
function packImageMeta(data: {
    info?: unknown;
    body?: unknown;
    [key: string]: unknown;
}): {
    info?: Record<string, unknown>;
    body?: string;
} {
    const meta: { info?: Record<string, unknown>; body?: string } = {};
    if (data.info && typeof data.info === "object") {
        meta.info = data.info as Record<string, unknown>;
    }
    if (typeof data.body === "string") meta.body = data.body;
    return meta;
}

function roomEmoteContentToPackImages(
    content: RoomEmoteContent,
): CustomPackImage[] {
    const images = content.images ?? {};
    const packUsage = content.pack?.usage;
    return Object.entries(images)
        .filter(([, data]) => data?.url?.startsWith("mxc://"))
        .flatMap(([shortcode, data]) => {
            const http = mxcToHttp(data.url!);
            if (!http) return [];
            const usage = resolveImageUsage(data.usage, packUsage);
            return [
                {
                    shortcode,
                    mxcUrl: data.url!,
                    url: http,
                    usage,
                    canEmoji: usage.includes("emoticon"),
                    canSticker: usage.includes("sticker"),
                    ...packImageMeta(data),
                },
            ];
        });
}

function packAvatarUrl(
    content: RoomEmoteContent,
    room: Room,
): string | undefined {
    const avatar = content.pack?.avatar_url;
    if (typeof avatar === "string" && avatar.startsWith("mxc://")) {
        const http = mxcToHttp(avatar, 64);
        if (http) return http;
    }
    return getRoomStateAvatar(room) ?? undefined;
}

/** The pack-level usage default, or undefined for none set (both kinds). An
 *  empty list means a pack only for usages we don't know. */
function packUsageList(content: RoomEmoteContent): ImageUsage[] | undefined {
    const usage = content.pack?.usage;
    if (!Array.isArray(usage) || usage.length === 0) return undefined;
    return resolveImageUsage(undefined, usage);
}

/** A pack's two state events (MSC2545 stable and im.ponies), each undefined
 *  when the room has no such event. mergePackContent gives what to show,
 *  packWriteTypes what an edit must write. */
interface RoomPackState {
    stateKey: string;
    stable?: RoomEmoteContent;
    legacy?: RoomEmoteContent;
}

function roomPackStates(room: Room): RoomPackState[] {
    const state = room.getLiveTimeline().getState(EventTimeline.FORWARDS);
    const byKey = new Map<string, RoomPackState>();
    for (const [type, slot] of [
        [LEGACY_ROOM_PACK_TYPE, "legacy"],
        [ROOM_PACK_TYPE, "stable"],
    ] as const) {
        for (const event of state?.getStateEvents(type) ?? []) {
            const stateKey = event.getStateKey() ?? "";
            byKey.set(stateKey, {
                stateKey,
                ...byKey.get(stateKey),
                [slot]: event.getContent(),
            });
        }
    }
    return [...byKey.values()];
}

function roomPackState(
    room: Room,
    stateKey: string,
): RoomPackState | undefined {
    const state = room.getLiveTimeline().getState(EventTimeline.FORWARDS);
    const stable = state?.getStateEvents(ROOM_PACK_TYPE, stateKey);
    const legacy = state?.getStateEvents(LEGACY_ROOM_PACK_TYPE, stateKey);
    if (!stable && !legacy) return undefined;
    return {
        stateKey,
        stable: stable?.getContent(),
        legacy: legacy?.getContent(),
    };
}

/** Whether our power level lets us send `type` in the room. Without the room
 *  or its state we can't tell: say yes and let the server decide. */
function maySendPackEvent(
    room: Room | null | undefined,
    type: string,
): boolean {
    const me = matrixClient?.getUserId();
    const state = room?.getLiveTimeline().getState(EventTimeline.FORWARDS);
    if (!me || !state) return true;
    return state.maySendStateEvent(type, me);
}

function roomPackWriteTypes(
    room: Room | null | undefined,
    pack: Pick<RoomPackState, "stable" | "legacy">,
): string[] {
    return packWriteTypes(pack.stable, pack.legacy, (type) =>
        maySendPackEvent(room, type),
    );
}

/** Whether we may send every event an edit to this pack has to write. */
function mayWriteRoomPack(
    room: Room | null | undefined,
    pack: Pick<RoomPackState, "stable" | "legacy">,
): boolean {
    return roomPackWriteTypes(room, pack).every((type) =>
        maySendPackEvent(room, type),
    );
}

function roomPackFromState(room: Room, state: RoomPackState): CustomImagePack {
    const { stateKey } = state;
    const content = mergePackContent(state.stable, state.legacy);
    return {
        id: `${room.roomId}:${stateKey}`,
        roomId: room.roomId,
        stateKey,
        name: content.pack?.display_name || room.name || t("client.room"),
        sourceName: room.name || room.roomId,
        avatarUrl: packAvatarUrl(content, room),
        attribution: content.pack?.attribution || undefined,
        usage: packUsageList(content),
        editable: mayWriteRoomPack(room, state),
        images: roomEmoteContentToPackImages(content),
    };
}

function imagePackToEmojiPack(
    pack: CustomImagePack,
    kind: ImageUsage,
): CustomEmojiPack {
    return {
        id: pack.id,
        name: pack.name,
        avatarUrl: pack.avatarUrl,
        roomId: pack.roomId,
        stateKey: pack.stateKey,
        sourceName: pack.sourceName,
        inherited: pack.inherited,
        emojis: pack.images
            .filter((i) => (kind === "emoticon" ? i.canEmoji : i.canSticker))
            .map((i) => ({
                shortcode: i.shortcode,
                mxcUrl: i.mxcUrl,
                url: i.url,
                ...(i.info ? { info: i.info } : {}),
                ...(i.body !== undefined ? { body: i.body } : {}),
            })),
    };
}

function roomEmoteContentToImages(
    content: RoomEmoteContent,
    kind: ImageUsage,
): CustomEmoji[] {
    const images = content.images ?? {};
    const packUsage = content.pack?.usage;
    return Object.entries(images)
        .filter(
            ([, data]) =>
                data?.url?.startsWith("mxc://") &&
                matchesUsage(data.usage, packUsage, kind),
        )
        .flatMap(([shortcode, data]) => {
            const http = mxcToHttp(data.url!);
            return http
                ? [
                      {
                          shortcode,
                          mxcUrl: data.url!,
                          url: http,
                          ...packImageMeta(data),
                      },
                  ]
                : [];
        });
}

function getRoomEmotePacksBase(
    room: Room,
    includeEmpty = false,
): CustomImagePack[] {
    const globals = emoteRoomsContent();
    return roomPackStates(room)
        .map((state) => {
            const pack = roomPackFromState(room, state);
            const keep =
                pack.images.length > 0 ||
                (includeEmpty &&
                    offersRoomPack(
                        0,
                        mergePackContent(state.stable, state.legacy),
                    ));
            if (!keep) return null;
            return hasEmoteRoom(globals, room.roomId, pack.stateKey ?? "")
                ? { ...pack, global: true }
                : pack;
        })
        .filter((pack): pack is CustomImagePack => pack !== null);
}

function getRoomImagePacks(room: Room, kind: ImageUsage): CustomEmojiPack[] {
    return roomPackStates(room)
        .map(({ stateKey, stable, legacy }) => {
            const content = mergePackContent(stable, legacy);
            const emojis = roomEmoteContentToImages(content, kind);
            return {
                id: `${room.roomId}:${stateKey}`,
                roomId: room.roomId,
                stateKey,
                name:
                    content.pack?.display_name || room.name || t("client.room"),
                sourceName: room.name || room.roomId,
                avatarUrl: packAvatarUrl(content, room),
                emojis,
            };
        })
        .filter((pack) => pack.emojis.length > 0);
}

export function getRoomEmotePacks(
    room: Room,
    includeEmpty = false,
): CustomImagePack[] {
    try {
        return getRoomEmotePacksBase(room, includeEmpty);
    } catch {
        return [];
    }
}

export function getRoomEmojiPacks(room: Room): CustomEmojiPack[] {
    try {
        return getRoomImagePacks(room, "emoticon");
    } catch {
        return [];
    }
}

export function getRoomEmojiPack(room: Room): CustomEmoji[] {
    return getRoomEmojiPacks(room).flatMap((pack) => pack.emojis);
}

export function getRoomStickerPacks(room: Room): CustomStickerPack[] {
    try {
        return getRoomImagePacks(room, "sticker").map((pack) => ({
            id: pack.id,
            name: pack.name,
            avatarUrl: pack.avatarUrl,
            roomId: pack.roomId,
            stateKey: pack.stateKey,
            sourceName: pack.sourceName,
            inherited: pack.inherited,
            stickers: pack.emojis,
        }));
    } catch {
        return [];
    }
}

/** The spaces a room is in, and those they are in, nearest first. */
export function getParentSpaceIds(
    roomId: string,
    maxDepth = Infinity,
): string[] {
    if (!matrixClient) return [];
    const visited = new Set<string>();
    const spaces = getSpaces().map((space) => ({
        id: space.roomId,
        children: new Set(getSpaceChildIds(space.roomId)),
    }));

    function parentsOf(childId: string): string[] {
        const declared =
            matrixClient
                ?.getRoom(childId)
                ?.getLiveTimeline()
                .getState(EventTimeline.FORWARDS)
                ?.getStateEvents("m.space.parent") ?? [];
        return [
            ...declared.map((event) => event.getStateKey() ?? ""),
            ...spaces.filter((s) => s.children.has(childId)).map((s) => s.id),
        ];
    }

    let level = [roomId];
    for (let depth = 0; level.length > 0 && depth < maxDepth; depth++) {
        const next: string[] = [];
        for (const parentId of level.flatMap(parentsOf)) {
            if (!parentId || visited.has(parentId)) continue;
            visited.add(parentId);
            next.push(parentId);
        }
        level = next;
    }
    return [...visited];
}

/** How far up the spaces above a room are searched for image packs. */
const MAX_PACK_SPACE_DEPTH = 8;

/** The spaces whose packs a room gets: those above it the user is in. */
function packSpaces(room: Room): Room[] {
    return getParentSpaceIds(room.roomId, MAX_PACK_SPACE_DEPTH).flatMap(
        (spaceId) => {
            const space = matrixClient?.getRoom(spaceId);
            return space?.getMyMembership() === "join" ? [space] : [];
        },
    );
}

export function getAvailableRoomEmojiPacks(room: Room): CustomEmojiPack[] {
    if (!matrixClient) return [];
    const current = getRoomEmojiPacks(room);
    const inherited = packSpaces(room).flatMap((space) =>
        getRoomEmojiPacks(space).map((pack) => ({ ...pack, inherited: true })),
    );
    return [...current, ...inherited];
}

export function getAvailableRoomStickerPacks(room: Room): CustomStickerPack[] {
    if (!matrixClient) return [];
    const current = getRoomStickerPacks(room);
    const inherited = packSpaces(room).flatMap((space) =>
        getRoomStickerPacks(space).map((pack) => ({
            ...pack,
            inherited: true,
        })),
    );
    return [...current, ...inherited];
}

export function getAvailableRoomEmotePacks(
    room: Room,
    includeEmpty = false,
): CustomImagePack[] {
    if (!matrixClient) return [];
    const current = getRoomEmotePacks(room, includeEmpty);
    const inherited = packSpaces(room).flatMap((space) =>
        getRoomEmotePacks(space, includeEmpty).map((pack) => ({
            ...pack,
            inherited: true,
        })),
    );
    return [...current, ...inherited];
}

function normalizeEmojiShortcode(shortcode: string): string {
    return shortcode.trim().replace(/^:+|:+$/g, "");
}

/** The key an image is stored under. Packs made elsewhere can hold names the
 *  grammar refuses (even with colons), and those must stay removable. */
function storedShortcode(
    images: Record<string, unknown>,
    shortcode: string,
): string {
    return Object.hasOwn(images, shortcode)
        ? shortcode
        : normalizeEmojiShortcode(shortcode);
}

export function validateEmojiShortcode(shortcode: string): string | null {
    const normalized = normalizeEmojiShortcode(shortcode);
    if (!normalized) return t("client.enterAShortcode");
    if (!isValidImageShortcode(normalized)) {
        return t("client.useOnlyLettersNumbersDotsUnderscores");
    }
    return null;
}

// A pack event from the server; undefined only when the room has none. Any
// other failure throws: guessing "absent" would pick the wrong events to write,
// and an empty pack as the base of an edit would wipe the real one.
async function fetchPackEvent(
    roomId: string,
    type: string,
    stateKey: string,
): Promise<RoomEmoteContent | undefined> {
    try {
        return (await matrixClient!.getStateEvent(
            roomId,
            type,
            stateKey,
        )) as RoomEmoteContent;
    } catch (err) {
        const e = err as { errcode?: string; httpStatus?: number };
        if (e?.errcode === "M_NOT_FOUND" || e?.httpStatus === 404) {
            return undefined;
        }
        throw err;
    }
}

async function sendPackEvent(
    roomId: string,
    type: string,
    stateKey: string,
    content: RoomEmoteContent,
): Promise<void> {
    await (matrixClient as any).sendStateEvent(roomId, type, content, stateKey);
}

/**
 * Read-modify-write a room pack. Both events come from the server (sliding
 * sync may not hold them, and a stale base would drop someone else's edit);
 * `edit` gets their merged content, and the result goes to every event
 * packWriteTypes names. Permission is checked first so an edit never lands in
 * one event but not the other; the stable event goes first as it decides the
 * merge.
 */
async function updateRoomPack(
    roomId: string,
    stateKey: string,
    edit: (current: RoomEmoteContent) => RoomEmoteContent,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const [stable, legacy] = await Promise.all([
        fetchPackEvent(roomId, ROOM_PACK_TYPE, stateKey),
        fetchPackEvent(roomId, LEGACY_ROOM_PACK_TYPE, stateKey),
    ]);
    const next = edit(mergePackContent(stable, legacy));
    const room = matrixClient.getRoom(roomId);
    if (!mayWriteRoomPack(room, { stable, legacy })) {
        throw new Error(t("client.noPermissionToEditPack"));
    }
    for (const type of roomPackWriteTypes(room, { stable, legacy })) {
        await sendPackEvent(roomId, type, stateKey, next);
    }
}

function withUsage(usage: string[] | undefined, kind: ImageUsage): string[] {
    return [...new Set([...(usage ?? []), kind])];
}

function normalizeUsage(usage: ImageUsage[]): ImageUsage[] {
    return [...new Set(usage)].filter(
        (u): u is ImageUsage => u === "emoticon" || u === "sticker",
    );
}

async function setRoomPackImageUsage(
    roomId: string,
    stateKey: string,
    shortcode: string,
    usage: ImageUsage[],
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const nextUsage = normalizeUsage(usage);
    if (nextUsage.length === 0)
        throw new Error(t("client.chooseAtLeastOneUsage"));
    await updateRoomPack(roomId, stateKey, (current) => {
        const images = { ...(current.images ?? {}) };
        const key = storedShortcode(images, shortcode);
        const existing = images[key];
        if (!existing?.url) throw new Error(t("client.imageNotFound"));
        images[key] = {
            ...existing,
            usage: withKnownUsage(existing.usage, nextUsage),
        };
        return coverImageUsage({ ...current, images });
    });
}

export async function setRoomEmoteUsage(
    roomId: string,
    stateKey: string,
    shortcode: string,
    usage: ImageUsage[],
): Promise<void> {
    await setRoomPackImageUsage(roomId, stateKey, shortcode, usage);
}

async function addRoomPackImage(
    roomId: string,
    stateKey: string,
    shortcode: string,
    mxcUrl: string,
    packName: string,
    kind: ImageUsage,
): Promise<string> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const normalized = normalizeEmojiShortcode(shortcode);
    const error = validateEmojiShortcode(normalized);
    if (error) throw new Error(error);

    await updateRoomPack(roomId, stateKey, (current) => {
        const images = { ...(current.images ?? {}) };
        const existing = images[normalized] ?? {};
        images[normalized] = {
            ...existing,
            url: mxcUrl,
            usage: withUsage(existing.usage, kind),
        };
        return coverImageUsage(
            {
                ...current,
                pack: {
                    ...(current.pack ?? {}),
                    display_name: current.pack?.display_name ?? packName,
                },
                images,
            },
            !hasPackContent(current),
        );
    });
    return normalized;
}

export async function addRoomEmote(
    roomId: string,
    stateKey: string,
    shortcode: string,
    mxcUrl: string,
    packName: string,
    usage: ImageUsage[],
    meta?: PackImageMeta,
): Promise<string> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const normalized = normalizeEmojiShortcode(shortcode);
    const error = validateEmojiShortcode(normalized);
    const nextUsage = normalizeUsage(usage);
    if (error) throw new Error(error);
    if (nextUsage.length === 0)
        throw new Error(t("client.chooseAtLeastOneUsage"));

    await updateRoomPack(roomId, stateKey, (current) => {
        const images = { ...(current.images ?? {}) };
        const existing = images[normalized] ?? {};
        images[normalized] = {
            ...existing,
            url: mxcUrl,
            usage: withKnownUsage(existing.usage, nextUsage),
            ...(meta?.info ? { info: meta.info } : {}),
            ...(meta?.body ? { body: meta.body } : {}),
        };
        return coverImageUsage(
            {
                ...current,
                pack: {
                    ...(current.pack ?? {}),
                    display_name: current.pack?.display_name ?? packName,
                },
                images,
            },
            !hasPackContent(current),
        );
    });
    return normalized;
}

export async function addRoomEmoji(
    roomId: string,
    stateKey: string,
    shortcode: string,
    mxcUrl: string,
    packName: string,
): Promise<string> {
    return addRoomPackImage(
        roomId,
        stateKey,
        shortcode,
        mxcUrl,
        packName,
        "emoticon",
    );
}

export async function addRoomSticker(
    roomId: string,
    stateKey: string,
    shortcode: string,
    mxcUrl: string,
    packName: string,
): Promise<string> {
    return addRoomPackImage(
        roomId,
        stateKey,
        shortcode,
        mxcUrl,
        packName,
        "sticker",
    );
}

async function removeRoomPackImage(
    roomId: string,
    stateKey: string,
    shortcode: string,
    kind: ImageUsage,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    await updateRoomPack(roomId, stateKey, (current) => {
        const images = { ...(current.images ?? {}) };
        const key = storedShortcode(images, shortcode);
        const existing = images[key];

        if (existing) {
            const rest = usageWithout(
                existing.usage,
                current.pack?.usage,
                kind,
            );
            if (rest) images[key] = { ...existing, usage: rest };
            else delete images[key];
        }

        return { ...current, images };
    });
}

export async function removeRoomEmoji(
    roomId: string,
    stateKey: string,
    shortcode: string,
): Promise<void> {
    await removeRoomPackImage(roomId, stateKey, shortcode, "emoticon");
}

export async function removeRoomSticker(
    roomId: string,
    stateKey: string,
    shortcode: string,
): Promise<void> {
    await removeRoomPackImage(roomId, stateKey, shortcode, "sticker");
}

/** Rename an emoji or sticker in a room pack (its shortcode key). Returns the
 *  new shortcode. The clash check runs on the server's copy of the pack. */
export async function renameRoomEmote(
    roomId: string,
    stateKey: string,
    oldName: string,
    newName: string,
): Promise<string> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const normalized = normalizeEmojiShortcode(newName);
    const error = validateEmojiShortcode(normalized);
    if (error) throw new Error(error);
    await updateRoomPack(roomId, stateKey, (current) => {
        const result = renameImagePackEntry(current, oldName, normalized);
        if (!result.ok) throw new Error(renameProblemMessage(result.problem));
        return result.content;
    });
    return normalized;
}

function renameProblemMessage(problem: "missing" | "clash"): string {
    return problem === "clash"
        ? t("common.nameTaken")
        : t("client.imageNotFound");
}

export async function removeRoomEmoteImage(
    roomId: string,
    stateKey: string,
    shortcode: string,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    await updateRoomPack(roomId, stateKey, (current) => {
        const images = { ...(current.images ?? {}) };
        const key = storedShortcode(images, shortcode);
        delete images[key];
        return { ...current, images };
    });
}

function getUserPackImages(kind: ImageUsage): CustomEmoji[] {
    if (!matrixClient) return [];
    try {
        const accountData = matrixClient.getAccountData(
            "im.ponies.user_emotes",
        );
        if (!accountData) return [];
        const content = accountData.getContent();
        const images = content?.images as
            | Record<
                  string,
                  {
                      url?: string;
                      usage?: string[];
                      info?: unknown;
                      body?: unknown;
                  }
              >
            | undefined;
        if (!images) return [];
        const packUsage = (content?.pack as { usage?: string[] } | undefined)
            ?.usage;
        return Object.entries(images)
            .filter(
                ([, data]) =>
                    data?.url?.startsWith("mxc://") &&
                    matchesUsage(data.usage, packUsage, kind),
            )
            .flatMap(([shortcode, data]) => {
                const http = mxcToHttp(data.url!);
                return http
                    ? [
                          {
                              shortcode,
                              mxcUrl: data.url!,
                              url: http,
                              ...packImageMeta(data),
                          },
                      ]
                    : [];
            });
    } catch {
        return [];
    }
}

function getUserEmoteContent(): RoomEmoteContent {
    if (!matrixClient) return {};
    return (
        (matrixClient.getAccountData("im.ponies.user_emotes")?.getContent() as
            RoomEmoteContent | undefined) ?? {}
    );
}

export function getUserEmotePack(): CustomPackImage[] {
    return roomEmoteContentToPackImages(getUserEmoteContent());
}

const USER_EMOTES_TYPE = "im.ponies.user_emotes";

function userEmotesPath(client: MatrixClient): string {
    return `/user/${encodeURIComponent(client.getSafeUserId())}/account_data/${encodeURIComponent(USER_EMOTES_TYPE)}`;
}

/**
 * The user's pack as the server has it, for read-modify-write. The local copy
 * only catches up when sync echoes a write back, so back-to-back writes (the
 * Telegram importer adds one sticker at a time) would each start from stale
 * content and drop the stickers written just before.
 */
async function fetchUserEmoteContent(): Promise<RoomEmoteContent> {
    const client = matrixClient;
    if (!client) return {};
    try {
        return (
            (await client.http.authedRequest<RoomEmoteContent>(
                Method.Get,
                userEmotesPath(client),
            )) ?? {}
        );
    } catch (err) {
        if ((err as { errcode?: string }).errcode === "M_NOT_FOUND") return {};
        throw err;
    }
}

/**
 * Writes the user's pack and applies it locally at once. The SDK's
 * setAccountData instead waits, with no timeout, for the write to come back
 * over sync; when that echo is late or missed the write never resolves, and
 * the Telegram importer, whose writes are serial, stalled for good.
 */
async function writeUserEmoteContent(content: RoomEmoteContent): Promise<void> {
    const client = matrixClient;
    if (!client) throw new Error(t("client.notLoggedIn"));
    await client.setAccountDataRaw(USER_EMOTES_TYPE, content);
    if (matrixClient !== client) return;
    const previous = client.getAccountData(USER_EMOTES_TYPE);
    const event = new MatrixEvent({ type: USER_EMOTES_TYPE, content });
    client.store.storeAccountDataEvents([event]);
    client.emit(ClientEvent.AccountData, event, previous);
}

async function addUserPackImage(
    shortcode: string,
    mxcUrl: string,
    packName: string,
    kind: ImageUsage,
    meta?: PackImageMeta,
): Promise<string> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const normalized = normalizeEmojiShortcode(shortcode);
    const error = validateEmojiShortcode(normalized);
    if (error) throw new Error(error);

    const current = await fetchUserEmoteContent();
    const images = { ...(current.images ?? {}) };
    const existing = images[normalized] ?? {};
    images[normalized] = {
        ...existing,
        url: mxcUrl,
        usage: withUsage(existing.usage, kind),
        ...(meta?.info ? { info: meta.info } : {}),
        ...(meta?.body ? { body: meta.body } : {}),
    };

    await writeUserEmoteContent({
        ...current,
        pack: {
            ...(current.pack ?? {}),
            display_name: current.pack?.display_name ?? packName,
        },
        images,
    });
    return normalized;
}

export async function addUserEmote(
    shortcode: string,
    mxcUrl: string,
    usage: ImageUsage[],
    meta?: PackImageMeta,
): Promise<string> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const normalized = normalizeEmojiShortcode(shortcode);
    const error = validateEmojiShortcode(normalized);
    const nextUsage = normalizeUsage(usage);
    if (error) throw new Error(error);
    if (nextUsage.length === 0)
        throw new Error(t("client.chooseAtLeastOneUsage"));

    const current = await fetchUserEmoteContent();
    const images = { ...(current.images ?? {}) };
    const existing = images[normalized] ?? {};
    images[normalized] = {
        ...existing,
        url: mxcUrl,
        usage: withKnownUsage(existing.usage, nextUsage),
        ...(meta?.info ? { info: meta.info } : {}),
        ...(meta?.body ? { body: meta.body } : {}),
    };
    await writeUserEmoteContent({
        ...current,
        pack: {
            ...(current.pack ?? {}),
            display_name: current.pack?.display_name ?? "My Emotes",
        },
        images,
    });
    return normalized;
}

export async function setUserEmoteUsage(
    shortcode: string,
    usage: ImageUsage[],
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const nextUsage = normalizeUsage(usage);
    if (nextUsage.length === 0)
        throw new Error(t("client.chooseAtLeastOneUsage"));
    const current = await fetchUserEmoteContent();
    const images = { ...(current.images ?? {}) };
    const key = storedShortcode(images, shortcode);
    const existing = images[key];
    if (!existing?.url) throw new Error(t("client.imageNotFound"));
    images[key] = {
        ...existing,
        usage: withKnownUsage(existing.usage, nextUsage),
    };
    await writeUserEmoteContent({
        ...current,
        images,
    });
}

async function removeUserPackImage(
    shortcode: string,
    kind: ImageUsage,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const current = await fetchUserEmoteContent();
    const images = { ...(current.images ?? {}) };
    const key = storedShortcode(images, shortcode);
    const existing = images[key];

    if (existing) {
        const rest = usageWithout(existing.usage, current.pack?.usage, kind);
        if (rest) images[key] = { ...existing, usage: rest };
        else delete images[key];
    }

    await writeUserEmoteContent({
        ...current,
        images,
    });
}

export function getUserEmojiPack(): CustomEmoji[] {
    return getUserPackImages("emoticon");
}

export function getUserStickerPack(): CustomSticker[] {
    return getUserPackImages("sticker");
}

export async function addUserEmoji(
    shortcode: string,
    mxcUrl: string,
    meta?: PackImageMeta,
): Promise<string> {
    return addUserPackImage(shortcode, mxcUrl, "My Emojis", "emoticon", meta);
}

export async function removeUserEmoji(shortcode: string): Promise<void> {
    await removeUserPackImage(shortcode, "emoticon");
}

export async function addUserSticker(
    shortcode: string,
    mxcUrl: string,
    meta?: PackImageMeta,
): Promise<string> {
    return addUserPackImage(shortcode, mxcUrl, "My Stickers", "sticker", meta);
}

export async function removeUserSticker(shortcode: string): Promise<void> {
    await removeUserPackImage(shortcode, "sticker");
}

/** Rename an emoji or sticker in the user's own pack (the pack holds both, so
 *  this serves all three lists). Returns the new shortcode. */
export async function renameUserEmote(
    oldName: string,
    newName: string,
): Promise<string> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const normalized = normalizeEmojiShortcode(newName);
    const error = validateEmojiShortcode(normalized);
    if (error) throw new Error(error);
    const current = await fetchUserEmoteContent();
    const result = renameImagePackEntry(current, oldName, normalized);
    if (!result.ok) throw new Error(renameProblemMessage(result.problem));
    await writeUserEmoteContent(result.content);
    return normalized;
}

export async function removeUserEmoteImage(shortcode: string): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const current = await fetchUserEmoteContent();
    const images = { ...(current.images ?? {}) };
    const key = storedShortcode(images, shortcode);
    delete images[key];
    await writeUserEmoteContent({
        ...current,
        images,
    });
}

// ── MSC2545 sharing: global packs, metadata, import ──────────────────────────

// Stable first, as Sable reads it: once a client has written m.image_pack.rooms
// the im.ponies copy may be stale. Only an account that never had the stable
// one falls back, and its first change carries that list over (setPackGlobal).
function emoteRoomsContent(): EmoteRoomsContent | undefined {
    return (
        matrixClient?.getAccountData(EMOTE_ROOMS_TYPE)?.getContent() ??
        matrixClient?.getAccountData(LEGACY_EMOTE_ROOMS_TYPE)?.getContent()
    );
}

/** Every pack the user enabled globally, whether or not it still resolves. */
export function getEmoteRoomSubscriptions(): EmoteRoomRef[] {
    return parseEmoteRooms(emoteRoomsContent());
}

export function isPackGlobal(roomId: string, stateKey: string): boolean {
    return hasEmoteRoom(emoteRoomsContent(), roomId, stateKey);
}

/** Enable or disable a room's pack for use in every room (emote_rooms). */
export async function setPackGlobal(
    roomId: string,
    stateKey: string,
    enabled: boolean,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    await matrixClient.setAccountData(
        EMOTE_ROOMS_TYPE,
        withEmoteRoom(emoteRoomsContent(), roomId, stateKey, enabled),
    );
}

/** Packs the user enabled globally that we can still read (joined rooms). */
export function getGlobalEmotePacks(): CustomImagePack[] {
    if (!matrixClient) return [];
    try {
        return getEmoteRoomSubscriptions().flatMap((ref) => {
            const room = matrixClient!.getRoom(ref.roomId);
            if (!room || room.getMyMembership() !== "join") return [];
            const state = roomPackState(room, ref.stateKey);
            if (!state) return [];
            const pack = roomPackFromState(room, state);
            return pack.images.length > 0 ? [{ ...pack, global: true }] : [];
        });
    } catch {
        return [];
    }
}

/** Every pack in every joined room and space, flagged when enabled globally.
 *  Backs the "share a pack across all my rooms" list in settings. */
export function getJoinedRoomPacks(): CustomImagePack[] {
    if (!matrixClient) return [];
    try {
        return matrixClient
            .getRooms()
            .filter((room) => room.getMyMembership() === "join")
            .flatMap((room) => getRoomEmotePacks(room));
    } catch {
        return [];
    }
}

/** Enabled-globally entries that no longer resolve (left the room, pack gone),
 *  so settings can offer to drop them. */
export function getStaleEmoteSubscriptions(): EmoteRoomRef[] {
    if (!matrixClient) return [];
    const live = new Set(getGlobalEmotePacks().map((pack) => pack.id));
    return getEmoteRoomSubscriptions().filter(
        (ref) => !live.has(`${ref.roomId}:${ref.stateKey}`),
    );
}

export async function updateRoomPackMeta(
    roomId: string,
    stateKey: string,
    update: PackMetaUpdate,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    await updateRoomPack(roomId, stateKey, (current) =>
        applyPackMeta(current, update),
    );
}

/** Delete a room pack (MSC2545: empty content removes it) and stop sharing it. */
export async function deleteRoomPack(
    roomId: string,
    stateKey: string,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    await updateRoomPack(roomId, stateKey, () => ({}));
    if (isPackGlobal(roomId, stateKey)) {
        await setPackGlobal(roomId, stateKey, false);
    }
}

export interface UserPackInfo {
    name: string;
    avatarUrl?: string;
    attribution?: string;
}

export function getUserPackInfo(): UserPackInfo {
    const content = getUserEmoteContent();
    const avatar = content.pack?.avatar_url;
    return {
        name: content.pack?.display_name ?? "",
        avatarUrl:
            typeof avatar === "string"
                ? (mxcToHttp(avatar, 64) ?? undefined)
                : undefined,
        attribution: content.pack?.attribution || undefined,
    };
}

export async function updateUserPackMeta(
    update: PackMetaUpdate,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const current = await fetchUserEmoteContent();
    await writeUserEmoteContent(applyPackMeta(current, update));
}

export interface ImportableImage {
    shortcode: string;
    mxcUrl: string;
    info?: Record<string, unknown>;
    body?: string;
    usage?: ImageUsage[];
}

/** Copy images from someone else's pack into the user's own pack in a single
 *  account-data write. The media is referenced by its existing mxc URI, not
 *  re-uploaded. Shortcode collisions get a numeric suffix; an image already
 *  present (same mxc) is skipped. Returns the shortcodes that were added. */
export async function importImagesToUserPack(
    images: ImportableImage[],
): Promise<string[]> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const current = await fetchUserEmoteContent();
    const next = { ...(current.images ?? {}) };
    const taken = new Set(Object.keys(next));
    const haveUrls = new Set(Object.values(next).map((image) => image?.url));
    const added: string[] = [];
    for (const image of images) {
        if (!image.mxcUrl.startsWith("mxc://") || haveUrls.has(image.mxcUrl))
            continue;
        const wanted = toImageShortcode(image.shortcode) || "emoji";
        const shortcode = uniqueShortcode(taken, wanted);
        taken.add(shortcode);
        haveUrls.add(image.mxcUrl);
        const usage = normalizeUsage(image.usage ?? []);
        next[shortcode] = {
            url: image.mxcUrl,
            usage: usage.length > 0 ? usage : ["emoticon", "sticker"],
            ...(image.info ? { info: image.info } : {}),
            ...(image.body ? { body: image.body } : {}),
        };
        added.push(shortcode);
    }
    if (added.length === 0) return added;
    await writeUserEmoteContent({
        ...current,
        pack: {
            ...(current.pack ?? {}),
            display_name: current.pack?.display_name ?? "My Emotes",
        },
        images: next,
    });
    return added;
}

function uniquePacks<T extends { id: string }>(packs: T[]): T[] {
    const seen = new Set<string>();
    return packs.filter((pack) => {
        if (seen.has(pack.id)) return false;
        seen.add(pack.id);
        return true;
    });
}

// Custom emoji packs (emoticons only), in the order the spec gives: enabled
// packs, the room's, its spaces'. The user's own pack, which the spec doesn't
// have, goes first.
export function getCustomEmojiPacks(
    activeSpaceId: string | null,
    _spaces: Room[],
    room?: Room | null,
): CustomEmojiPack[] {
    if (!matrixClient) return [];
    const packs: CustomEmojiPack[] = [];

    const userEmojis = getUserPackImages("emoticon");
    if (userEmojis.length > 0)
        packs.push({ id: "user", name: "My Emojis", emojis: userEmojis });

    packs.push(
        ...getGlobalEmotePacks()
            .map((pack) => imagePackToEmojiPack(pack, "emoticon"))
            .filter((pack) => pack.emojis.length > 0),
    );

    if (room) {
        packs.push(...getAvailableRoomEmojiPacks(room));
    }

    if (activeSpaceId) {
        const spaceRoom = matrixClient.getRoom(activeSpaceId);
        if (spaceRoom) {
            packs.push(...getAvailableRoomEmojiPacks(spaceRoom));
        }
    }

    return uniquePacks(packs);
}

/** One room's emoji packs, rebuilt only when its pack events change: the list
 *  below covers every joined room and is read as the user types. */
const roomPackCache = new WeakMap<
    Room,
    { seen: unknown[]; packs: CustomEmojiPack[] }
>();
function cachedRoomEmojiPacks(room: Room): CustomEmojiPack[] {
    const states = roomPackStates(room);
    if (states.length === 0) return [];
    const seen: unknown[] = [room.name, room.getMxcAvatarUrl()];
    for (const s of states) seen.push(s.stateKey, s.stable, s.legacy);
    const hit = roomPackCache.get(room);
    if (
        hit &&
        hit.seen.length === seen.length &&
        hit.seen.every((v, i) => v === seen[i])
    )
        return hit.packs;
    const packs = getRoomImagePacks(room, "emoticon");
    roomPackCache.set(room, { seen, packs });
    return packs;
}

/** Packs of the user's other rooms and spaces: not enabled, so not in the
 *  pickers, but a typed `:shortcode:` finds them (utils/otherPacks.ts).
 *  `offered` is what the user already has here. */
function getOtherEmojiPacks(offered: CustomEmoji[]): CustomEmojiPack[] {
    if (!matrixClient) return [];
    try {
        return otherRoomPacks(
            [{ id: "", name: "", emojis: offered }],
            matrixClient
                .getRooms()
                .filter((r) => r.getMyMembership() === "join")
                .flatMap(cachedRoomEmojiPacks),
            (code) => !!emojiForShortcode(code),
        );
    } catch {
        return [];
    }
}

/** The not-enabled packs that `used` emoji of a message come from. */
export function getUnenabledPacksUsed(
    used: readonly { shortcode: string; mxcUrl: string }[],
    room?: Room,
    activeSpaceId?: string | null,
): CustomEmojiPack[] {
    if (used.length === 0) return [];
    return packsUsed(
        getOtherEmojiPacks(getOfferedEmojis(room, activeSpaceId)),
        used,
    );
}

// Warm this room's custom emoji images in the background on room open. Custom
// emoji are authed media with no browser cache and (for a remote pack) a
// per-image federated fetch of ~1s the first time — so a fresh emoji-heavy room
// otherwise trickles in when the picker opens or a message renders. Resolving
// the packs is ~0.1ms; the cost is entirely the image fetch, which this warms
// ahead of use. Best-effort, session-deduped, capped, low-concurrency — never
// blocks, never throws; skipped while offline (the warm would just 401/fail).
export function preloadRoomEmoji(
    room: Room | null | undefined,
    activeSpaceId: string | null,
    spaces: Room[],
): void {
    if (!room) return;
    if (typeof navigator !== "undefined" && navigator.onLine === false) return;
    try {
        const packs = getCustomEmojiPacks(activeSpaceId, spaces, room);
        if (packs.length > 0) preloadEmojiPacks(packs);
    } catch {
        /* best-effort warming — a failure here must never disturb room open */
    }
}

// Custom sticker packs, in the same order as getCustomEmojiPacks.
export function getCustomStickerPacks(
    activeSpaceId: string | null,
    room?: Room | null,
): CustomStickerPack[] {
    if (!matrixClient) return [];
    const packs: CustomStickerPack[] = [];

    const userStickers = getUserPackImages("sticker");
    if (userStickers.length > 0)
        packs.push({ id: "user", name: "My Stickers", stickers: userStickers });

    for (const pack of getGlobalEmotePacks()) {
        const { emojis, ...rest } = imagePackToEmojiPack(pack, "sticker");
        if (emojis.length > 0) packs.push({ ...rest, stickers: emojis });
    }

    if (room) {
        packs.push(...getAvailableRoomStickerPacks(room));
    }

    if (activeSpaceId) {
        const spaceRoom = matrixClient.getRoom(activeSpaceId);
        if (spaceRoom) {
            packs.push(...getAvailableRoomStickerPacks(spaceRoom));
        }
    }

    return uniquePacks(packs);
}

// Flat list of all custom emojis (emoticons only) — used at send time to resolve shortcodes.
/** CustomEmoji.source for the account's own emotes (im.ponies.user_emotes). */
export const USER_EMOJI_SOURCE = "user";

/** The emoji of the packs the pickers show here, in their order. Two packs may
 *  share a shortcode: see mergePackEmojis. */
function getOfferedEmojis(
    room?: Room,
    activeSpaceId?: string | null,
): CustomEmoji[] {
    return mergePackEmojis(
        getCustomEmojiPacks(activeSpaceId ?? null, [], room).map((pack) => ({
            name: pack.name,
            source: pack.id === "user" ? USER_EMOJI_SOURCE : pack.sourceName,
            emojis: pack.emojis,
        })),
    );
}

/** Every custom emoji a typed `:shortcode:` can mean: the offered ones, then
 *  those of every other joined room, never over a taken name. */
export function getCustomEmojis(
    room?: Room,
    activeSpaceId?: string | null,
): CustomEmoji[] {
    const offered = getOfferedEmojis(room, activeSpaceId);
    return [
        ...offered,
        ...getOtherEmojiPacks(offered).flatMap((pack) =>
            pack.emojis.map((e) => ({ ...e, source: pack.sourceName })),
        ),
    ];
}

const emojiIndexCache = createEmojiIndexCache<Room, CustomEmoji>(
    getCustomEmojis,
);
onSessionTeardown(() => emojiIndexCache.clear());
const NO_EMOJI: EmojiIndex<CustomEmoji> = createEmojiIndex([]);

/** getCustomEmojis with lookups, for what runs on every key or for every
 *  message. Built once per `version`: pass `roomsState.roomsTick`, which each
 *  sync and each pack edit bumps. Sending reads getCustomEmojis itself. */
export function getCustomEmojiIndex(
    room: Room | undefined,
    activeSpaceId: string | null,
    version: number,
): EmojiIndex<CustomEmoji> {
    if (!matrixClient) return NO_EMOJI;
    return emojiIndexCache.get(matrixClient, room, activeSpaceId, version);
}

// ── Admin / moderation helpers ────────────────────────────────────────────────

/**
 * Whether `userId` is the room creator or an additional creator (MSC4289). Reads
 * `m.room.create` — the source of truth even when the SDK doesn't surface a
 * v12 creator's implicit power in the power-levels map.
 */
export function isRoomCreator(room: Room, userId: string): boolean {
    const state = room.getLiveTimeline().getState(EventTimeline.FORWARDS);
    const create = state?.getStateEvents("m.room.create", "");
    if (!create) return roomCreatorCache.get(room.roomId)?.has(userId) ?? false;
    // Built once per m.room.create event rather than per call: a member list
    // asks this for every member, and the event only changes on a new event.
    let creators = creatorSetByEvent.get(create);
    if (!creators) {
        creators = new Set<string>();
        const sender = create.getSender();
        if (sender) creators.add(sender);
        const additional =
            (create.getContent()?.additional_creators as string[]) ?? [];
        for (const id of additional) creators.add(id);
        creatorSetByEvent.set(create, creators);
    }
    if (roomCreatorCache.get(room.roomId) !== creators) {
        roomCreatorCache.delete(room.roomId);
        roomCreatorCache.set(room.roomId, creators);
        while (roomCreatorCache.size > MAX_ROOM_CREATOR_CACHE) {
            const oldest = roomCreatorCache.keys().next().value;
            if (oldest === undefined) break;
            roomCreatorCache.delete(oldest);
        }
    }
    return creators.has(userId);
}

/** Creator set per m.room.create event object (see isRoomCreator). */
const creatorSetByEvent = new WeakMap<MatrixEvent, Set<string>>();

/**
 * Creators seen in each room's `m.room.create`, so a just-joined room whose
 * create event is not in the live timeline yet still reports its creator.
 */
const MAX_ROOM_CREATOR_CACHE = 500;
const roomCreatorCache = new Map<string, Set<string>>();
onSessionTeardown(() => roomCreatorCache.clear());

/**
 * Whether `userId` holds MSC4289 creator power in `room`: a creator of a v12+
 * room, whose power is infinite rather than the 100 `getUserPowerLevel` caps it
 * at. For display only.
 */
export function hasImmutableCreatorPower(room: Room, userId: string): boolean {
    return (
        isRoomCreator(room, userId) &&
        roomVersionHasImmutableCreators(room.getVersion())
    );
}

/**
 * A user's *effective* power level in the room. Normally the SDK's raw level,
 * but a room-v12 (MSC4289) creator — whose implicit power the SDK reports as 0 —
 * is lifted to at least `CREATOR_POWER_LEVEL`. See `effectivePowerLevel`.
 */
export function getUserPowerLevel(room: Room, userId: string): number {
    const raw = room.getMember(userId)?.powerLevel ?? 0;
    return effectivePowerLevel({
        rawPowerLevel: raw,
        isCreator: isRoomCreator(room, userId),
        immutableCreators: roomVersionHasImmutableCreators(room.getVersion()),
    });
}

/**
 * A user's rank for "may I act on them" checks. Same as `getUserPowerLevel`
 * except an immutable (MSC4289) creator ranks `Infinity`: a creator outranks
 * every admin, and no one outranks a creator. Use this for comparisons only;
 * levels shown to or written for users still come from `getUserPowerLevel`.
 */
export function getUserPowerRank(room: Room, userId: string): number {
    return effectivePowerRank(
        getUserPowerLevel(room, userId),
        hasImmutableCreatorPower(room, userId),
    );
}

export function getMyPowerLevel(room: Room): number {
    const me = matrixClient?.getUserId();
    if (!me) return 0;
    return getUserPowerLevel(room, me);
}

export function getMyPowerRank(room: Room): number {
    const me = matrixClient?.getUserId();
    if (!me) return 0;
    return getUserPowerRank(room, me);
}

export interface PowerLevels {
    ban: number;
    kick: number;
    redact: number;
    invite: number;
    events_default: number;
    state_default: number;
    users_default: number;
    events: Record<string, number>;
    users: Record<string, number>;
}

export function getRoomPowerLevels(room: Room): PowerLevels {
    const state = room.getLiveTimeline().getState(EventTimeline.FORWARDS);
    // Distinguish "no m.room.power_levels event at all" (content undefined) from
    // "event present but a field omitted" ({}): the two carry different spec
    // defaults. normalizePowerLevels applies the correct set and coerces pre-v10
    // numeric-string levels.
    const content = state
        ?.getStateEvents("m.room.power_levels", "")
        ?.getContent() as Record<string, unknown> | undefined;
    const creatorId =
        state?.getStateEvents("m.room.create", "")?.getSender() ?? null;
    return normalizePowerLevels(content ?? null, creatorId);
}

/** Whether my power level lets me change anything in a space's settings. */
export function canOpenSpaceSettings(space: Room): boolean {
    const mine = getMyPowerLevel(space);
    const pl = getRoomPowerLevels(space);
    return mine >= pl.state_default || mine >= pl.kick || mine >= pl.ban;
}

/**
 * Keep the usage-limit store in step with the server-notice room(s): rooms
 * tagged m.server_notice, where Synapse pins an
 * m.server_notice.usage_limit_reached notice while a limit applies and
 * unpins it once lifted. Re-checked when sync is ready, when tags change and
 * when such a room gets a new event or new pins. Returns an unsubscribe.
 */
export function watchServerNotices(): () => void {
    const client = matrixClient;
    if (!client) return () => {};
    const owner = captureClient();
    let running = false;
    let again = false;

    const noticeRooms = () =>
        client
            .getRooms()
            .filter(
                (r) =>
                    r.getMyMembership() === "join" &&
                    !!r.tags?.[SERVER_NOTICE_TAG],
            );

    async function check(): Promise<void> {
        if (running) {
            again = true;
            return;
        }
        running = true;
        try {
            let found: UsageLimitSignal | null = null;
            for (const room of noticeRooms()) {
                let pinned = getPinnedEventIds(room);
                if (
                    !room.currentState.getStateEvents(
                        "m.room.pinned_events",
                        "",
                    )
                )
                    pinned = await fetchPinnedEventIds(room.roomId);
                if (!ownedClient(owner)) return;
                // Newest pin last; the latest notice wins.
                for (const id of [...pinned].reverse()) {
                    const ev =
                        room.findEventById(id) ??
                        (await fetchSingleEvent(room.roomId, id));
                    if (!ownedClient(owner)) return;
                    const notice = usageLimitNotice(ev?.getContent());
                    if (notice) {
                        found = notice;
                        break;
                    }
                }
                if (found) break;
            }
            setUsageLimitNotice(found);
        } catch (err) {
            console.warn("[usage-limits] server notice check failed", err);
        } finally {
            running = false;
            if (again && ownedClient(owner)) {
                again = false;
                void check();
            }
        }
    }

    const isNoticeRoom = (room: Room | undefined) =>
        !!room?.tags?.[SERVER_NOTICE_TAG];
    const onSync = (state: string) => {
        if (state === "PREPARED") void check();
    };
    const onTags = () => void check();
    const onTimeline = (
        _ev: MatrixEvent,
        room: Room | undefined,
        toStartOfTimeline: boolean | undefined,
    ) => {
        if (!toStartOfTimeline && isNoticeRoom(room)) void check();
    };
    const onState = (ev: MatrixEvent) => {
        if (
            ev.getType() === "m.room.pinned_events" &&
            isNoticeRoom(client.getRoom(ev.getRoomId() ?? "") ?? undefined)
        )
            void check();
    };
    client.on(ClientEvent.Sync, onSync as never);
    client.on(RoomEvent.Tags as never, onTags as never);
    client.on(RoomEvent.Timeline, onTimeline as never);
    client.on(RoomStateEvent.Events, onState as never);
    if (client.isInitialSyncComplete()) void check();
    return () => {
        client.off(ClientEvent.Sync, onSync as never);
        client.off(RoomEvent.Tags as never, onTags as never);
        client.off(RoomEvent.Timeline, onTimeline as never);
        client.off(RoomStateEvent.Events, onState as never);
    };
}

export function getPinnedEventIds(room: Room): string[] {
    const state = room.getLiveTimeline().getState(EventTimeline.FORWARDS);
    const content = state
        ?.getStateEvents("m.room.pinned_events", "")
        ?.getContent();
    return (content?.pinned as string[]) ?? [];
}

async function fetchPinnedEventIds(roomId: string): Promise<string[]> {
    try {
        const state = await matrixClient?.getStateEvent(
            roomId,
            "m.room.pinned_events",
            "",
        );
        return (state?.pinned as string[]) ?? [];
    } catch (e: any) {
        // A MISSING pinned_events state event (404 / M_NOT_FOUND) is a
        // genuinely empty pin list, not a fetch failure — return [] so the
        // first pin can still be written. Any OTHER error (network / 5xx /
        // rate-limit) MUST propagate: swallowing it to [] here would let a
        // read-modify-write pin/unpin overwrite the real list with a
        // truncated one. Callers surface the failure with a toast.
        if (e?.errcode === "M_NOT_FOUND" || e?.httpStatus === 404) return [];
        throw e;
    }
}

export async function pinMessage(room: Room, eventId: string): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const current = await fetchPinnedEventIds(room.roomId);
    const pinned = [...new Set([...current, eventId])];
    await (matrixClient as any).sendStateEvent(
        room.roomId,
        "m.room.pinned_events",
        { pinned },
        "",
    );
}

export async function unpinMessage(room: Room, eventId: string): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const current = await fetchPinnedEventIds(room.roomId);
    const pinned = current.filter((id) => id !== eventId);
    await (matrixClient as any).sendStateEvent(
        room.roomId,
        "m.room.pinned_events",
        { pinned },
        "",
    );
}

/** Whether the room's m.room.power_levels event is in local state. Under
 *  sliding sync it often isn't: the room-list state leaves it out, and only
 *  the viewed (or held) room gets full state. */
export function hasPowerLevelsEvent(room: Room): boolean {
    const state = room.getLiveTimeline().getState(EventTimeline.FORWARDS);
    return !!state?.getStateEvents("m.room.power_levels", "");
}

/** Whether the user may send an event of `type` in the room: their effective
 *  level against the level for that type, falling back to `state_default` for
 *  state events or `events_default` for message events. With no power-levels
 *  event loaded yet this says yes, so a room whose state is still arriving
 *  never hides controls. Note `m.reaction` is never encrypted by the SDK, so
 *  its own level applies even in encrypted rooms. */
export function canSendEventType(
    room: Room,
    type: string,
    kind: "message" | "state" = "message",
): boolean {
    if (!hasPowerLevelsEvent(room)) return true;
    const pl = getRoomPowerLevels(room);
    const fallback = kind === "state" ? pl.state_default : pl.events_default;
    return getMyPowerLevel(room) >= (pl.events[type] ?? fallback);
}

/** Whether the user may post messages in the room: their effective level
 *  against the level for the event type the composer actually sends
 *  (`m.room.encrypted` in an encrypted room), falling back to
 *  `events_default`. With no power-levels event loaded yet this says yes, so
 *  a room whose state is still arriving never locks the composer. */
export function canSendMessages(room: Room): boolean {
    return canSendEventType(room, messageEventType(room));
}

const roomStateFetches = new Map<string, Promise<void>>();
// Rooms whose /state has been merged in this session (see ensureRoomFullState).
const roomStateFetched = new Set<string>();

/**
 * Make sure a room's full state (power levels, history visibility, ACL...) is
 * in local state, for screens like room settings that read it. Classic /sync
 * already has it. Under sliding sync only a subscribed room gets it, and a
 * held subscription alone left room settings on Loading forever in 1.15.7
 * (cause not pinned down: tuwunel's v5 code resends a room in full when its
 * subscription config changes). A direct fetch doesn't depend on any of that.
 * Fetches /state once and adds only the events
 * missing locally, so nothing newer from sync is rolled back. Once per room
 * per session: after that the held subscription keeps the state current.
 * Not keyed on any one event being present: spaces get power levels from
 * their list but still lack history visibility, guest access and the ACL.
 * Rejects on a failed fetch so the caller can say so.
 */
export function ensureRoomFullState(room: Room): Promise<void> {
    if (
        !matrixClient ||
        !isUsingSlidingSync() ||
        roomStateFetched.has(room.roomId)
    )
        return Promise.resolve();
    const pending = roomStateFetches.get(room.roomId);
    if (pending) return pending;
    const client = matrixClient;
    const fetch = (async () => {
        const raw = await client.roomState(room.roomId);
        const mapper = client.getEventMapper();
        const state = room.getLiveTimeline().getState(EventTimeline.FORWARDS);
        const missing = raw
            .filter(
                (e) =>
                    e.type !== "m.room.member" &&
                    !state?.getStateEvents(e.type, e.state_key ?? ""),
            )
            .map((e) => mapper(e as never));
        if (missing.length > 0) {
            room.oldState.setStateEvents(missing);
            room.currentState.setStateEvents(missing);
        }
        roomStateFetched.add(room.roomId);
    })().finally(() => roomStateFetches.delete(room.roomId));
    roomStateFetches.set(room.roomId, fetch);
    return fetch;
}

/**
 * The current m.room.power_levels content to read-modify-write. Local state
 * when present; otherwise fetched from the server, because a write merged
 * onto a missing event drops the whole `users` map (everyone back to the
 * default level). Only a 404 means the room genuinely has none.
 */
async function currentPowerLevelsContent(
    room: Room,
): Promise<Record<string, any>> {
    const state = room.getLiveTimeline().getState(EventTimeline.FORWARDS);
    const local = state?.getStateEvents("m.room.power_levels", "");
    if (local) return local.getContent();
    try {
        return (
            ((await matrixClient!.getStateEvent(
                room.roomId,
                "m.room.power_levels",
                "",
            )) as Record<string, any>) ?? {}
        );
    } catch (e: any) {
        if (e?.errcode === "M_NOT_FOUND" || e?.httpStatus === 404) return {};
        throw e;
    }
}

export async function setRoomPowerLevels(
    room: Room,
    updated: Partial<PowerLevels> & {
        [THREAD_NAME_POWER_LEVEL_KEY]?: number;
    },
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const current = await currentPowerLevelsContent(room);
    const content = { ...current, ...updated };
    // Shape-check before writing so a malformed level surfaces as a clear error
    // instead of a cryptic server 400 (audit SEC-L12).
    const shapeError = validatePowerLevelsContent(content);
    if (shapeError)
        throw new Error(t("client.invalidPowerLevels", { shapeError }));
    await (matrixClient as any).sendStateEvent(
        room.roomId,
        "m.room.power_levels",
        content,
    );
}

/** Live `m.room.server_acl` content, or null when the room has no ACL. */
export function getServerAclContent(
    room: Room,
): Record<string, unknown> | null {
    const state = room.getLiveTimeline().getState(EventTimeline.FORWARDS);
    return (
        (state?.getStateEvents("m.room.server_acl", "")?.getContent() as Record<
            string,
            unknown
        >) ?? null
    );
}

/**
 * The room's MSC4284 policy server (stable `m.room.policy` wins over the
 * unstable one), or null when the room names none or the event is malformed.
 */
export function getRoomPolicyServer(roomId: string): RoomPolicyServer | null {
    const state = lookupRoom(roomId)
        ?.getLiveTimeline()
        .getState(EventTimeline.FORWARDS);
    if (!state) return null;
    return parseRoomPolicy(
        state.getStateEvents("m.room.policy", "")?.getContent(),
        state.getStateEvents("org.matrix.msc4284.policy", "")?.getContent(),
    );
}

/** Write the room's `m.room.server_acl` (federation allow/deny lists). */
export async function setServerAcl(room: Room, acl: ServerAcl): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    await (matrixClient as any).sendStateEvent(
        room.roomId,
        "m.room.server_acl",
        serializeServerAcl(acl),
        "",
    );
}

const parsedPowerLevelTags = new WeakMap<MatrixEvent, PowerLevelTags>();

/**
 * The room's MSC3949 power level tags, or null when the room has neither the
 * stable nor the unstable event (the UI then shows the defaults). The unstable
 * event wins when both are present, since that is what implementations
 * (Cinny, this client) write today.
 */
export function getRoomPowerLevelTags(roomId: string): PowerLevelTags | null {
    const state = matrixClient
        ?.getRoom(roomId)
        ?.getLiveTimeline()
        .getState(EventTimeline.FORWARDS);
    if (!state) return null;
    const event =
        state.getStateEvents(UNSTABLE_POWER_LEVEL_TAGS_EVENT_TYPE, "") ??
        state.getStateEvents(POWER_LEVEL_TAGS_EVENT_TYPE, "");
    if (!event) return null;
    // Parsed once per state event object: callers (every timeline row) read
    // this on each tick, and a replaced event is a new object, so the memo can
    // never serve stale tags.
    let tags = parsedPowerLevelTags.get(event);
    if (!tags) {
        tags = parsePowerLevelTags(event.getContent());
        parsedPowerLevelTags.set(event, tags);
    }
    return tags;
}

/** Whether the user's power level lets them write the room's power level tags. */
export function canEditPowerLevelTags(roomId: string): boolean {
    const room = matrixClient?.getRoom(roomId);
    if (!room) return false;
    return maySendPackEvent(room, UNSTABLE_POWER_LEVEL_TAGS_EVENT_TYPE);
}

/** Write the room's power level tags with the unstable type (MSC3949). */
export async function setRoomPowerLevelTags(
    roomId: string,
    tags: PowerLevelTags,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    await (matrixClient as any).sendStateEvent(
        roomId,
        UNSTABLE_POWER_LEVEL_TAGS_EVENT_TYPE,
        serializePowerLevelTags(tags),
        "",
    );
}

/** Mention groups defined in the room's own state, not its parent spaces'. */
export function getOwnMentionGroups(roomId: string): MentionGroup[] {
    const state = matrixClient
        ?.getRoom(roomId)
        ?.getLiveTimeline()
        .getState(EventTimeline.FORWARDS);
    if (!state) return [];
    const groups: MentionGroup[] = [];
    for (const event of state.getStateEvents(MENTION_GROUP_EVENT_TYPE) ?? []) {
        const group = parseMentionGroup(
            event.getStateKey() ?? "",
            event.getContent(),
            roomId,
        );
        if (group) groups.push(group);
    }
    return groups;
}

/** The mention groups that apply in a room: its own, then each ancestor
 *  space's, nearest first, so a room's group overrides a space's with the
 *  same handle. */
export function getMentionGroups(roomId: string): MentionGroup[] {
    return mergeMentionGroups([
        getOwnMentionGroups(roomId),
        ...getParentSpaceIds(roomId).map((spaceId) =>
            getOwnMentionGroups(spaceId),
        ),
    ]);
}

/** Whether the user may create, change or delete mention groups in the room. */
export function canEditMentionGroups(roomId: string): boolean {
    const room = matrixClient?.getRoom(roomId);
    if (!room) return false;
    return canSendEventType(room, MENTION_GROUP_EVENT_TYPE, "state");
}

/** Create or replace a mention group (state key = handle). */
export async function setMentionGroup(
    roomId: string,
    handle: string,
    content: { name: string; users: string[] },
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    if (validateHandle(handle) !== "ok") {
        throw new Error(`Invalid mention group handle: ${handle}`);
    }
    await (matrixClient as any).sendStateEvent(
        roomId,
        MENTION_GROUP_EVENT_TYPE,
        content,
        handle,
    );
}

/** Delete a mention group by sending empty content for its handle. */
export async function deleteMentionGroup(
    roomId: string,
    handle: string,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    // An empty state key would write the room-level state slot instead.
    if (handle === "") throw new Error("Empty mention group handle");
    await (matrixClient as any).sendStateEvent(
        roomId,
        MENTION_GROUP_EVENT_TYPE,
        {},
        handle,
    );
}

/**
 * Calls `callback` with the room ID whenever a mention group state event
 * arrives in any room. Bursts are coalesced for 100 ms, and each room ID is
 * reported once per burst. Returns the unsubscribe function.
 */
export function onMentionGroupsChanged(
    callback: (roomId: string) => void,
): () => void {
    if (!matrixClient) return () => {};
    const client = matrixClient;
    const pending = new Set<string>();
    let timer: ReturnType<typeof setTimeout> | null = null;
    const onEvents = (event: MatrixEvent, state: RoomState) => {
        if (event.getType() !== MENTION_GROUP_EVENT_TYPE) return;
        pending.add(state.roomId);
        if (timer !== null) return;
        timer = setTimeout(() => {
            timer = null;
            const roomIds = Array.from(pending);
            pending.clear();
            for (const roomId of roomIds) callback(roomId);
        }, 100);
    };
    client.on(RoomStateEvent.Events as never, onEvents as never);
    return () => {
        client.off(RoomStateEvent.Events as never, onEvents as never);
        if (timer !== null) clearTimeout(timer);
        timer = null;
        pending.clear();
    };
}

/** State that decides what we may do in a room. */
const PERMISSION_STATE_TYPES = new Set([
    "m.room.power_levels",
    "m.room.create",
    "m.room.join_rules",
]);

/**
 * Calls `callback` (at most once per 100 ms) when power levels, the create
 * event or join rules change in any room. Ordinary state events do not bump
 * roomsTick, and a room's power levels often land after the first render
 * (sliding sync, a space with no recent messages), so UI gated on a
 * permission showed its "not allowed" default until something unrelated
 * re-rendered it: the join button, the space settings menu. Returns the
 * unsubscribe function.
 */
export function onPermissionStateChanged(callback: () => void): () => void {
    if (!matrixClient) return () => {};
    const client = matrixClient;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const onEvents = (event: MatrixEvent) => {
        if (!PERMISSION_STATE_TYPES.has(event.getType())) return;
        if (timer !== null) return;
        timer = setTimeout(() => {
            timer = null;
            callback();
        }, 100);
    };
    client.on(RoomStateEvent.Events as never, onEvents as never);
    return () => {
        client.off(RoomStateEvent.Events as never, onEvents as never);
        if (timer !== null) clearTimeout(timer);
        timer = null;
    };
}

/**
 * Calls `callback` whenever either power level tags event changes in the
 * room. Ordinary state events do not bump roomsTick, so UI that shows tags
 * must subscribe here. Returns the unsubscribe function.
 */
export function onPowerLevelTagsChanged(
    roomId: string,
    callback: () => void,
): () => void {
    if (!matrixClient) return () => {};
    const client = matrixClient;
    const onEvents = (event: MatrixEvent, state: RoomState) => {
        if (state.roomId !== roomId) return;
        const type = event.getType();
        if (
            event.getStateKey() === "" &&
            (type === POWER_LEVEL_TAGS_EVENT_TYPE ||
                type === UNSTABLE_POWER_LEVEL_TAGS_EVENT_TYPE)
        ) {
            callback();
        }
    };
    client.on(RoomStateEvent.Events as never, onEvents as never);
    return () => {
        client.off(RoomStateEvent.Events as never, onEvents as never);
    };
}

export async function setUserPowerLevel(
    room: Room,
    userId: string,
    level: number,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    // A room-v12 (MSC4289) creator's power is immutable and NOT stored in the
    // users map — writing it there is a guaranteed server 403. Surface a clear
    // error instead of the raw federation rejection.
    if (
        isRoomCreator(room, userId) &&
        roomVersionHasImmutableCreators(room.getVersion())
    ) {
        throw new Error(t("client.roomCreatorsPowerLevelCannotBe"));
    }
    // The users map from the same source setRoomPowerLevels merges onto, not
    // getRoomPowerLevels: with no local event that is just the creator.
    const current = await currentPowerLevelsContent(room);
    const users = (current.users ?? {}) as Record<string, number>;
    await setRoomPowerLevels(room, { users: { ...users, [userId]: level } });
}

export async function kickUser(
    roomId: string,
    userId: string,
    reason?: string,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    await matrixClient.kick(roomId, userId, reason);
}

/** May we disconnect `userId` from the room's voice call? Uses the shared rule
 *  in `canDisconnectFromVoice`: the explicit `com.zam.call.kick` level, or the
 *  room kick level when there is none, and our rank must outrank theirs. The
 *  receiving clients apply the same rule. Never for ourselves (the menu offers
 *  no self-disconnect) or a non-member. */
export function canDisconnectFromVoiceInRoom(
    room: Room,
    userId: string,
): boolean {
    const me = matrixClient?.getUserId();
    if (userId === me) return false;
    if (!room.getMember(userId)) return false;
    return canDisconnectFromVoice(
        { userId: me ?? "", rank: getMyPowerRank(room) },
        { userId, rank: getUserPowerRank(room, userId) },
        getRoomPowerLevels(room),
    );
}

/** Disconnect a member from the room's voice call, without kicking them from
 *  the room. Sends `com.zam.call.kick`, which every Zam client in the call
 *  applies. Then clears the member's call state, best effort: a server usually
 *  refuses writing another user's state key, and that refusal is ignored.
 *
 *  The kick is sent UNENCRYPTED on purpose, even in an encrypted room. The
 *  server's default `.m.rule.encrypted` push rule would notify (and count) an
 *  encrypted kick in a group room, and an undecryptable copy shows as a
 *  placeholder. A plaintext custom type matches no default push rule, renders
 *  nowhere (isSilentZamEvent), and needs no decryption. It carries nothing the
 *  membership state does not already expose. So the send is a raw PUT: the
 *  SDK's sendEvent would encrypt it. */
export async function disconnectFromVoice(
    roomId: string,
    userId: string,
    deviceId?: string,
    reason?: string,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const room = getRoom(roomId);
    if (!room || !canDisconnectFromVoiceInRoom(room, userId)) {
        throw new Error(t("callKick.notPermitted"));
    }
    const content: CallKickContent = { user_id: userId, call_id: "" };
    if (deviceId) content.device_id = deviceId;
    if (reason) content.reason = reason;
    const txnId = `zam-kick-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    await matrixClient.http.authedRequest(
        Method.Put,
        `/rooms/${encodeURIComponent(roomId)}/send/${encodeURIComponent(CALL_KICK_EVENT_TYPE)}/${encodeURIComponent(txnId)}`,
        undefined,
        content,
    );
    const memberStates =
        room.currentState.getStateEvents(EventType.GroupCallMemberPrefix) ?? [];
    await Promise.allSettled(
        memberStates
            .filter((ev) => {
                const key = ev.getStateKey();
                if (!key || ev.getSender() !== userId) return false;
                return !deviceId || ev.getContent().device_id === deviceId;
            })
            .map((ev) =>
                matrixClient!.sendStateEvent(
                    roomId,
                    EventType.GroupCallMemberPrefix,
                    {} as never,
                    ev.getStateKey()!,
                ),
            ),
    );
}

export async function banUser(
    roomId: string,
    userId: string,
    reason?: string,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    await matrixClient.ban(roomId, userId, reason);
}

export async function unbanUser(roomId: string, userId: string): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    await matrixClient.unban(roomId, userId);
}

export function getBannedMembers(room: Room): RoomMember[] {
    return room.getMembers().filter((m) => m.membership === "ban");
}

/** Members currently knocking on the room (membership === "knock"). */
export function getKnockingMembers(room: Room): RoomMember[] {
    return room.getMembers().filter((m) => m.membership === "knock");
}

/**
 * The trimmed, non-empty knock reason a member supplied when knocking, or
 * undefined. Reads the member's m.room.member event content; the value is
 * untrusted user text (render escaped, never via {@html}).
 */
export function getMemberKnockReason(member: RoomMember): string | undefined {
    return knockReasonFromContent(member.events.member?.getContent());
}

/** The user ids on the account's m.ignored_user_list (empty when logged out). */
export function getIgnoredUsers(): string[] {
    return matrixClient?.getIgnoredUsers() ?? [];
}

/** Replaces the account's entire ignore list (m.ignored_user_list). */
export async function setIgnoredUsers(userIds: string[]): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    await matrixClient.setIgnoredUsers(userIds);
}

// ── Soft ignores (MSC4584) ─────────────────────────────────────────────────
// The rules are in utils/softIgnore.ts, the UI state in
// stores/softIgnore.svelte.ts.

/** The soft-ignore account data; undefined when there is none (yet). */
export function getSoftIgnoreContent(): unknown {
    return lookupAccountData(SOFT_IGNORE_TYPE)?.getContent();
}

/** The same straight from the server, for a write before sync delivered it. */
export async function fetchSoftIgnoreContent(): Promise<unknown> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    return (
        (await matrixClient.getAccountDataFromServer(
            SOFT_IGNORE_TYPE as never,
        )) ?? undefined
    );
}

export async function setSoftIgnoreContent(
    content: Record<string, unknown>,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    await matrixClient.setAccountData(
        SOFT_IGNORE_TYPE as never,
        content as never,
    );
}

/** Rooms a soft ignore keeps out of the room lists (DMs and ignored rooms). */
function getSoftIgnoredRoomIds(): Set<string> {
    const content = getSoftIgnoreContent();
    if (!content) return new Set();
    return softIgnoredRoomIds(
        parseSoftIgnore(content),
        lookupAccountData(EventType.Direct)?.getContent(),
        matrixClient?.getUserId() ?? null,
    );
}

/**
 * Bring the push rules that silence ignored people in line with the account
 * data. Best-effort, never throws: the app's own notifications check the
 * sender anyway, so a failure only lets the homeserver push and count them.
 */
export async function syncSoftIgnorePushRules(): Promise<void> {
    const client = matrixClient;
    if (!client) return;
    return pushRuleWriteQueue.run(async () => {
        const plan = () => {
            // Live data only: a missing event is not an empty list.
            const event = client.getAccountData(SOFT_IGNORE_TYPE as never);
            const rules = client.pushRules?.global?.override;
            if (!event || !rules) return null;
            return planSoftIgnoreRules(
                rules.map((r) => r.rule_id),
                parseSoftIgnore(event.getContent()),
            );
        };
        const differs = (p: ReturnType<typeof plan>) =>
            !!p && p.add.length + p.remove.length > 0;
        try {
            if (!differs(plan())) return;
            // The cached rules may be behind another session's change.
            await refreshCachedPushRules(client);
            const todo = plan();
            if (!todo || !differs(todo)) return;
            for (const rule of todo.add)
                await client.addPushRule(
                    "global",
                    PushRuleKind.Override,
                    rule.ruleId,
                    {
                        conditions: [
                            {
                                kind: "event_match",
                                key: "sender",
                                pattern: rule.pattern,
                            },
                        ],
                        actions: [],
                    } as never,
                );
            for (const ruleId of todo.remove)
                await client.deletePushRule(
                    "global",
                    PushRuleKind.Override,
                    ruleId,
                );
            await refreshCachedPushRules(client);
        } catch (e) {
            console.warn("[soft ignore] couldn't update push rules", e);
        } finally {
            pushRulesState.revision++;
        }
    });
}

// ── Invite blocking (MSC4380) ──────────────────────────────────────────────
// Account data that blocks every invite (utils/inviteBlocking.ts). A server
// that advertises MSC4380 enforces it and rejects invites. Otherwise the app
// hides pending invites itself (classification, inbox, notifications) and the
// invites still reach the server.

/** Show hidden invites: this session only, set from the inbox. */
let showBlockedInvites = false;

export function setShowBlockedInvites(show: boolean): void {
    showBlockedInvites = show;
}

/** Whether an invite is one to hide: all are blocked, or its sender is
 *  soft-ignored (the homeserver only withholds invites from blocked users). */
function isUnwantedInvite(room: Room): boolean {
    if (getInvitesBlocked()) return true;
    const content = getSoftIgnoreContent();
    const sender = content ? getInviteSender(room) : null;
    return !!sender && isUserSoftIgnored(parseSoftIgnore(content), sender);
}

/** Whether a pending invite is hidden here: unwanted, and not shown anyway. */
export function isInviteHidden(room: Room): boolean {
    return !showBlockedInvites && isUnwantedInvite(room);
}

/** Pending invites that are hidden unless shown anyway, for the inbox note. */
export function getUnwantedInviteCount(): number {
    if (!matrixClient) return 0;
    return matrixClient
        .getRooms()
        .filter(
            (r) =>
                r.getMyMembership() === "invite" &&
                !isDismissedInvite(r) &&
                isUnwantedInvite(r),
        ).length;
}

/** Whether the account currently blocks all invites (synced account data). */
export function getInvitesBlocked(): boolean {
    if (!matrixClient) return false;
    const stable = matrixClient.getAccountData(
        STABLE_INVITE_PERMISSION_TYPE as never,
    );
    const unstable = matrixClient.getAccountData(
        UNSTABLE_INVITE_PERMISSION_TYPE as never,
    );
    return resolveInvitesBlocked(
        stable ? stable.getContent() : undefined,
        unstable ? unstable.getContent() : undefined,
    );
}

/** What the homeserver does with the setting, from `/versions`. */
export async function getInviteBlockingSupport(): Promise<InviteBlockingSupport> {
    if (!matrixClient) return "none";
    const { versions, unstableFeatures } = await getServerVersions();
    return inviteBlockingSupport(unstableFeatures, versions);
}

/** Write the invite block. Uses the stable type unless the server only knows
 *  the unstable MSC. Rejects on failure; the caller rolls back. */
export async function setInvitesBlocked(blocked: boolean): Promise<void> {
    const owner = captureClient();
    const support = await getInviteBlockingSupport();
    const client = ownedClientOrThrow(owner);
    await client.setAccountData(
        inviteBlockingWriteType(support) as never,
        inviteBlockingContent(blocked) as never,
    );
    ownedClientOrThrow(owner);
    await syncInviteBlockPushRule(blocked);
}

/**
 * Keep the push rule that silences invites in step with the setting, so
 * blocked invites don't notify on any device. Best-effort: the account data
 * is the source of truth and a failure here only lets invites notify.
 */
async function syncInviteBlockPushRule(blocked: boolean): Promise<void> {
    const client = matrixClient;
    const userId = client?.getUserId();
    if (!client || !userId) return;
    const present = (client.pushRules?.global?.override ?? []).some(
        (r) => r.rule_id === INVITE_BLOCK_PUSH_RULE_ID,
    );
    try {
        if (blocked && !present) {
            const rule = buildInviteBlockPushRule(userId);
            await client.addPushRule(
                "global",
                rule.kind as never,
                rule.ruleId,
                rule.body as never,
            );
        } else if (!blocked && present) {
            await client.deletePushRule(
                "global",
                "override" as never,
                INVITE_BLOCK_PUSH_RULE_ID,
            );
        }
    } catch {
        // Invites keep notifying until the setting is toggled again.
    }
}

export function isUserIgnored(userId: string): boolean {
    return matrixClient?.isUserIgnored(userId) ?? false;
}

export async function setRoomName(roomId: string, name: string): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    await matrixClient.setRoomName(roomId, name);
}

export async function setRoomTopic(
    roomId: string,
    topic: string,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    await matrixClient.setRoomTopic(roomId, topic);
}

export async function setRoomAvatar(
    roomId: string,
    mxcUrl: string,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    await (matrixClient as any).sendStateEvent(roomId, "m.room.avatar", {
        url: mxcUrl,
    });
}

export function getJoinRule(room: Room): string {
    const state = room.getLiveTimeline().getState(EventTimeline.FORWARDS);
    return (
        state?.getStateEvents("m.room.join_rules", "")?.getContent()
            ?.join_rule ?? "invite"
    );
}

export async function setJoinRule(roomId: string, rule: string): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    await (matrixClient as any).sendStateEvent(roomId, "m.room.join_rules", {
        join_rule: rule,
    });
}

/** Set a restricted join rule allowing members of the given parent spaces to join. */
export async function setRestrictedJoinRule(
    roomId: string,
    parentSpaceIds: string[],
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const content = buildRestrictedJoinRuleContent(parentSpaceIds);
    if (content.allow.length === 0) {
        throw new Error(t("client.restrictedJoinRequiresAtLeastOne"));
    }
    await (matrixClient as any).sendStateEvent(
        roomId,
        "m.room.join_rules",
        content,
    );
}

export function getHistoryVisibility(room: Room): string {
    const state = room.getLiveTimeline().getState(EventTimeline.FORWARDS);
    return (
        state?.getStateEvents("m.room.history_visibility", "")?.getContent()
            ?.history_visibility ?? "shared"
    );
}

/** Whether an invite to this room also shares the keys to its earlier
 *  messages (see keyBundleGuard.ts). */
export function sharesEncryptedHistory(
    room: Room,
    visibility = getHistoryVisibility(room),
): boolean {
    return (
        room.hasEncryptionStateEvent() &&
        (visibility === "shared" || visibility === "world_readable")
    );
}

export async function setHistoryVisibility(
    roomId: string,
    visibility: string,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    await (matrixClient as any).sendStateEvent(
        roomId,
        "m.room.history_visibility",
        { history_visibility: visibility },
    );
}

/** The room's visibility in the server's public room directory. */
export async function getRoomDirectoryVisibility(
    roomId: string,
): Promise<"public" | "private"> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const res = await matrixClient.getRoomDirectoryVisibility(roomId);
    return (res as { visibility?: string })?.visibility === "public"
        ? "public"
        : "private";
}

/** Publish/unpublish the room to the server's public room directory. */
export async function setRoomDirectoryVisibility(
    roomId: string,
    visibility: "public" | "private",
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    await (matrixClient as any).setRoomDirectoryVisibility(roomId, visibility);
}

/** Whether guests (server-created anonymous accounts) may join. */
export function getGuestAccess(room: Room): string {
    const state = room.getLiveTimeline().getState(EventTimeline.FORWARDS);
    return (
        state?.getStateEvents("m.room.guest_access", "")?.getContent()
            ?.guest_access ?? "forbidden"
    );
}

/** `access` is "can_join" or "forbidden". */
export async function setGuestAccess(
    roomId: string,
    access: string,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    await (matrixClient as any).sendStateEvent(roomId, "m.room.guest_access", {
        guest_access: access,
    });
}

/** Local aliases this homeserver holds for the room. */
export async function getLocalRoomAliases(roomId: string): Promise<string[]> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const res = await matrixClient.getLocalAliases(roomId);
    return res?.aliases ?? [];
}

/** Map a new `#alias:server` to the room in this server's directory. */
export async function createRoomAlias(
    alias: string,
    roomId: string,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    await matrixClient.createAlias(alias, roomId);
}

/** Remove a local `#alias:server` from this server's directory. */
export async function deleteRoomAlias(alias: string): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    await matrixClient.deleteAlias(alias);
}

/**
 * The room's published addresses. Defensively typed: a federated room can
 * carry anything in this event, and a non-string alias would poison the UI.
 */
export function getCanonicalAliasContent(room: Room): CanonicalAliasContent {
    const state = room.getLiveTimeline().getState(EventTimeline.FORWARDS);
    const content =
        state?.getStateEvents("m.room.canonical_alias", "")?.getContent() ?? {};
    const alts = Array.isArray(content.alt_aliases)
        ? content.alt_aliases.filter(
              (a: unknown): a is string => typeof a === "string" && !!a,
          )
        : [];
    return {
        ...(typeof content.alias === "string" && content.alias
            ? { alias: content.alias }
            : {}),
        ...(alts.length > 0 ? { alt_aliases: alts } : {}),
    };
}

/** Publish the room's main address and alternates. `{}` clears both. */
export async function setCanonicalAliasContent(
    roomId: string,
    content: CanonicalAliasContent,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    await (matrixClient as any).sendStateEvent(
        roomId,
        "m.room.canonical_alias",
        content,
    );
}

export interface SpaceChildEntry {
    roomId: string;
    name: string;
    order: string;
    via: string[];
    avatarUrl: string | null;
    isJoined: boolean;
    // origin_server_ts of the m.space.child event — the spec's primary
    // tie-break when two children share (or both lack) an `order`.
    originTs: number;
    // MSC1772 m.space.child.suggested — a client hint to promote this child.
    suggested: boolean;
}

export function getSpaceChildren(room: Room): SpaceChildEntry[] {
    if (!matrixClient) return [];
    const state = room.getLiveTimeline().getState(EventTimeline.FORWARDS);
    const childEvents = state?.getStateEvents("m.space.child") ?? [];
    // Left rooms stay tracked by the SDK — only a live join counts.
    const joined = new Set(
        matrixClient
            .getRooms()
            .filter((r) => r.getMyMembership() === "join")
            .map((r) => r.roomId),
    );
    return (childEvents as MatrixEvent[])
        .filter((ev) => (ev.getContent()?.via as string[])?.length)
        .map((ev) => {
            const childId = ev.getStateKey()!;
            const child = matrixClient!.getRoom(childId);
            return {
                roomId: childId,
                name: child ? getRoomDisplayName(child) : childId,
                order: (ev.getContent()?.order as string) ?? "",
                via: (ev.getContent()?.via as string[]) ?? [],
                avatarUrl: child ? getRoomAvatar(child) : null,
                isJoined: joined.has(childId),
                originTs: ev.getTs(),
                suggested: isSuggestedChild(ev.getContent()),
            };
        })
        .sort((a, b) => {
            const byOrder = compareOrderLex(a.order, b.order);
            if (byOrder !== 0) return byOrder;
            // Equal/both-missing order: spec sorts by origin_server_ts
            // ascending first, then name for stability.
            const byTs = a.originTs - b.originTs;
            if (byTs !== 0) return byTs;
            return a.name.localeCompare(b.name);
        });
}

export async function setSpaceChildOrder(
    spaceId: string,
    childRoomId: string,
    order: string,
    via: string[],
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    // An m.space.child `order` must be ≤50 printable-ASCII chars (\x20–\x7E).
    // Generated fractional-index keys always satisfy this; a raw, user-typed
    // value may not — reject it rather than write a spec-invalid order the
    // homeserver would sort inconsistently. (An empty string is valid: it
    // clears the order below.)
    if (!isValidChildOrder(order)) {
        throw new Error(t("client.orderMustBeAtMost50"));
    }
    const existing =
        matrixClient
            .getRoom(spaceId)
            ?.getLiveTimeline()
            .getState(EventTimeline.FORWARDS)
            ?.getStateEvents("m.space.child", childRoomId)
            ?.getContent() ?? {};
    await (matrixClient as any).sendStateEvent(
        spaceId,
        "m.space.child",
        {
            ...existing,
            via,
            order: order || undefined,
        },
        childRoomId,
    );
}

/**
 * Move a space child to sit between two neighbours (identified by room id;
 * `null` = open head/tail), writing a lexicographic `m.space.child` `order`.
 * Each child's existing `via` is preserved.
 *
 * Fast path: a single key strictly between the neighbours' orders. Falls back
 * to reassigning evenly-spread keys across the whole section when no key fits
 * (adjacent/colliding neighbours, or the key would exceed the length cap).
 */
export async function reorderSpaceChild(
    spaceId: string,
    childId: string,
    beforeId: string | null,
    afterId: string | null,
): Promise<void> {
    const space = matrixClient?.getRoom(spaceId);
    if (!space) return;
    const children = getSpaceChildren(space);

    const orderOf = (id: string) =>
        children.find((c) => c.roomId === id)?.order ?? "";
    const viaOf = (id: string) =>
        children.find((c) => c.roomId === id)?.via ?? [];

    const beforeOrder = beforeId ? orderOf(beforeId) : "";
    const afterOrder = afterId ? orderOf(afterId) : "";

    // Fast path only when each present neighbour has a non-empty order string.
    // A present-but-orderless neighbour is NOT an open end: a present order
    // sorts before a missing one, so passing `null` there would let
    // keyBetween(null, null) return "U" and jump the child to the top instead
    // of the dropped slot. Force the rebalance path in that case.
    const beforeOk = beforeId === null || beforeOrder !== "";
    const afterOk = afterId === null || afterOrder !== "";
    if (beforeOk && afterOk) {
        try {
            const key = keyBetween(
                beforeId ? beforeOrder : null,
                afterId ? afterOrder : null,
            );
            await setSpaceChildOrder(spaceId, childId, key, viaOf(childId));
            return;
        } catch (e) {
            if (!(e instanceof OrderRebalanceError)) throw e;
        }
    }

    // Rebalance: reassign evenly-spread keys across the whole section.
    const list = children.map((c) => c.roomId).filter((id) => id !== childId);
    let insertAt: number;
    if (beforeId === null) insertAt = 0;
    else if (afterId === null) insertAt = list.length;
    else {
        const idx = list.indexOf(beforeId);
        insertAt = idx === -1 ? list.length : idx + 1;
    }
    list.splice(insertAt, 0, childId);

    const keys = rebalancedKeys(list.length);
    for (let i = 0; i < list.length; i++) {
        await setSpaceChildOrder(spaceId, list[i], keys[i], viaOf(list[i]));
    }
}

/**
 * Set (or clear) the MSC1772 `suggested` hint on a space child, preserving the
 * child's other `m.space.child` content (via/order). Clearing writes the key
 * away rather than `false`, keeping the state event minimal.
 */
export async function setSpaceChildSuggested(
    spaceId: string,
    childRoomId: string,
    suggested: boolean,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const existing =
        matrixClient
            .getRoom(spaceId)
            ?.getLiveTimeline()
            .getState(EventTimeline.FORWARDS)
            ?.getStateEvents("m.space.child", childRoomId)
            ?.getContent() ?? {};
    const via = (existing as { via?: unknown }).via;
    if (!(via as { length?: number } | undefined)?.length) {
        throw new Error(t("client.cannotSetSuggestedOnASpace"));
    }
    const next: Record<string, unknown> = { ...existing };
    if (suggested) next.suggested = true;
    else delete next.suggested;
    await (matrixClient as any).sendStateEvent(
        spaceId,
        "m.space.child",
        next,
        childRoomId,
    );
}

export async function removeSpaceChild(
    spaceId: string,
    childRoomId: string,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    await (matrixClient as any).sendStateEvent(
        spaceId,
        "m.space.child",
        {},
        childRoomId,
    );
}

// ── End admin helpers ─────────────────────────────────────────────────────────

export async function sendSticker(
    roomId: string,
    sticker: CustomSticker,
    thread?: { rootEventId: string },
    replyToEventId?: string,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notConnected"));
    const content: Record<string, unknown> = {
        body: sticker.body || sticker.shortcode,
        url: sticker.mxcUrl,
        info: sticker.info ?? {},
        // Always present (spec recommendation) so the receiver skips legacy
        // body-scan push rules; a sticker never carries intentional mentions.
        "m.mentions": {},
    };
    const finalContent = withMessageRelation(
        content,
        thread ? threadRelationParams(roomId, thread.rootEventId) : undefined,
        replyToEventId,
    );
    await matrixClient.sendEvent(roomId, "m.sticker" as any, finalContent);
}

/**
 * Send a sound from a sound pack as an `m.audio` message (see utils/soundMessage).
 * Relation args match sendSticker, so replies and thread messages work.
 */
export async function sendSoundMessage(
    roomId: string,
    sound: Sound,
    thread?: { rootEventId: string },
    replyToEventId?: string,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notConnected"));
    const finalContent = withMessageRelation(
        soundMessageContent(sound),
        thread ? threadRelationParams(roomId, thread.rootEventId) : undefined,
        replyToEventId,
    );
    await matrixClient.sendEvent(
        roomId,
        "m.room.message" as never,
        finalContent as never,
    );
}

/**
 * All sticker attachments aggregated on `eventId` in `room`, merged with any
 * active local pending echoes targeting that event.
 */
export function getStickerAttachments(
    room: Room,
    eventId: string,
): StickerAttachment[] {
    if (!matrixClient || !eventId) return [];
    try {
        const collected: MatrixEvent[] = [];
        const seenIds = new Set<string>();
        const rel = room.relations.getChildEventsForEvent(
            eventId,
            STICKER_ATTACHMENT_REL_TYPE,
            STICKER_ATTACHMENT_EVENT_TYPE,
        );
        if (rel) {
            for (const e of rel.getRelations()) {
                const id = e.getId();
                if (id) seenIds.add(id);
                collected.push(e);
            }
        }
        for (const e of room.getPendingEvents()) {
            const id = e.getId();
            if (id && seenIds.has(id)) continue;
            const target =
                stickerAttachmentTarget(e.getContent()) ??
                stickerAttachmentTarget(e.getWireContent());
            if (target !== eventId) continue;
            if (
                e.getType() !== STICKER_ATTACHMENT_EVENT_TYPE &&
                e.getType() !== "m.room.encrypted"
            )
                continue;
            if (id) seenIds.add(id);
            collected.push(e);
        }

        const parsed: StickerAttachment[] = [];
        for (const e of collected) {
            if (e.isRedacted()) continue;
            if (
                e.status === EventStatus.CANCELLED ||
                e.status === EventStatus.NOT_SENT
            )
                continue;
            const id = e.getId();
            if (!id) continue;
            const item = parseStickerAttachment({
                eventId: id,
                sender: e.getSender() ?? "",
                ts: e.getTs(),
                content: e.getContent(),
                wireContent: e.getWireContent(),
                isPending: isPendingSendStatus(e.status) || isLocalEchoId(id),
            });
            if (item) parsed.push(item);
        }
        return orderAndCapStickers(parsed);
    } catch {
        return [];
    }
}

/**
 * Attach a sticker to `targetEventId` at `placement`. Encrypted automatically
 * in encrypted rooms; cancels any failed local echo so the room send gate
 * never blocks behind a rejected sticker.
 */
export async function sendStickerAttachment(
    roomId: string,
    targetEventId: string,
    sticker: CustomSticker,
    placement: StickerPlacement,
): Promise<string> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const client = matrixClient;
    const content = buildStickerAttachmentContent(
        targetEventId,
        sticker,
        placement,
    );
    const txnId = client.makeTxnId();
    try {
        const res = await client.sendEvent(
            roomId,
            STICKER_ATTACHMENT_EVENT_TYPE as never,
            content as never,
            txnId,
        );
        return res.event_id;
    } catch (err) {
        const room = client.getRoom(roomId);
        const echo = room
            ?.getPendingEvents()
            .find((e) => e.getTxnId() === txnId);
        if (echo) {
            try {
                client.cancelPendingEvent(echo);
            } catch {
                // Keep the send error as the one callers see.
            }
        }
        throw err;
    }
}

/** Remove an attached sticker (cancels local echo or redacts server event). */
export async function removeStickerAttachment(
    roomId: string,
    stickerEventId: string,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    if (cancelUnsentEcho(roomId, stickerEventId)) return;
    await matrixClient.redactEvent(roomId, stickerEventId);
}

/**
 * Register (best-effort) the push rule that keeps encrypted sticker
 * attachments from notifying (see buildStickerAttachmentPushRule).
 */
export async function ensureStickerAttachmentPushRule(): Promise<void> {
    if (!matrixClient) return;
    const rule = buildStickerAttachmentPushRule();
    const overrides = matrixClient.pushRules?.global?.override ?? [];
    if (overrides.some((r) => r.rule_id === rule.ruleId)) return;
    try {
        await matrixClient.addPushRule(
            "global",
            rule.kind as never,
            rule.ruleId,
            rule.body as never,
        );
    } catch {
        // Best-effort; harmless if the homeserver rejects custom rules.
    }
}

function isStickerAttachmentEvent(event: MatrixEvent): boolean {
    return (
        event.getType() === STICKER_ATTACHMENT_EVENT_TYPE ||
        event.isRelation(STICKER_ATTACHMENT_REL_TYPE) ||
        stickerAttachmentTarget(event.getWireContent()) !== null
    );
}

const stickerMapperPatched = new WeakSet<MatrixClient>();

/**
 * Sliding sync maps timeline events with `{ decrypt: false }`, and the SDK
 * routes relation events whose target message is not yet loaded through
 * `unknownRelations` (never calling `addEventToTimeline` / `RoomEvent.Timeline`),
 * where `RelationsContainer.aggregateChildEvent` parks on `Decrypted`.
 * Schedule decryption on a microtask for encrypted sticker relations mapped
 * with `decrypt: false` so they decrypt and aggregate even without a timeline.
 */
function decryptStickerRelationsOnMap(client: MatrixClient): void {
    if (stickerMapperPatched.has(client)) return;
    stickerMapperPatched.add(client);
    const getMapper = client.getEventMapper.bind(client);
    client.getEventMapper = (options) => {
        const mapper = getMapper(options);
        if (options?.decrypt !== false) return mapper;
        return (plainOldJsObject: Partial<IEvent>) => {
            const event = mapper(plainOldJsObject);
            if (
                event.isEncrypted() &&
                isStickerAttachmentEvent(event) &&
                event.shouldAttemptDecryption()
            ) {
                queueMicrotask(() => {
                    if (
                        matrixClient === client &&
                        event.shouldAttemptDecryption()
                    ) {
                        void client.decryptEventIfNeeded(event);
                    }
                });
            }
            return event;
        };
    };
}

const gappyStickerRooms = new Set<string>();
/** Timeline resets per room: edits may have been missed at each. */
const timelineResets = new Map<string, number>();
/** Rooms whose live chain has a hole, left by jumpBackwardViaIndex. */
const skippedHistoryRooms = new Set<string>();
const editHydrator = createStickerRelationHydrator();
const stickerHydrator = createStickerRelationHydrator();
const MAX_HYDRATED_STICKER_EVENTS = 1000;
const hydratedStickerEvents = new Map<string, MatrixEvent>();
const stickerHydrationListeners = new Set<
    (event: MatrixEvent, room: Room) => void
>();

function rememberHydratedStickerEvent(event: MatrixEvent): void {
    const id = event.getId();
    if (!id) return;
    hydratedStickerEvents.delete(id);
    hydratedStickerEvents.set(id, event);
    while (hydratedStickerEvents.size > MAX_HYDRATED_STICKER_EVENTS) {
        const oldest = hydratedStickerEvents.keys().next().value;
        if (oldest === undefined) break;
        hydratedStickerEvents.delete(oldest);
    }
}

function notifyStickerHydrationListeners(event: MatrixEvent, room: Room): void {
    for (const cb of stickerHydrationListeners) {
        cb(event, room);
    }
}

onSessionTeardown(() => {
    gappyStickerRooms.clear();
    timelineResets.clear();
    skippedHistoryRooms.clear();
    editHydrator.clear();
    stickerHydrator.clear();
    hydratedStickerEvents.clear();
});

/**
 * Fetch the newest edit of a message on screen when the loaded history may
 * lack it (a jump view, unread messages, a thread, skipped history), whether or
 * not the server bundles edits. Without it such a message can show an older
 * edit, or none.
 * Returns a cleanup callback that cancels a still-queued request.
 */
export function hydrateNewestEdit(room: Room, event: MatrixEvent): () => void {
    const client = matrixClient;
    const eventId = event.getId();
    if (!client || !eventId || !canHaveEdits(event)) return () => {};
    if (isRoomCachedOnly(room.roomId)) return () => {};
    // Without a jump over history, the live chain holds everything after the
    // message, so also its edits.
    if (
        isInLiveTimeline(room, eventId) &&
        !skippedHistoryRooms.has(room.roomId)
    )
        return () => {};

    const owner = captureClient();
    const key = `${room.roomId}\0${eventId}\0${timelineResets.get(room.roomId) ?? 0}`;
    return editHydrator.schedule(key, async () => {
        if (!ownedClient(owner)) return "retry";
        try {
            await loadNewestEdit(
                owner.client,
                room,
                event,
                () => !!ownedClient(owner),
            );
            return "done";
        } catch (err) {
            console.warn("Could not load a message's edits:", err);
            return "retry";
        }
    });
}

/**
 * Fetch and aggregate `moe.crafty.matrix.sticker_attachment` relations for
 * `eventId` when it lives outside a contiguous gap-free live timeline (e.g.,
 * context windows, threads, multi-timeline history, or after a timeline reset).
 * Returns a cleanup callback that cancels a still-queued request.
 */
export function hydrateStickerAttachments(
    room: Room,
    eventId: string,
): () => void {
    const client = matrixClient;
    if (!client) return () => {};
    const needed = shouldHydrateStickerRelations({
        eventId,
        isCachedOnly: isRoomCachedOnly(room.roomId),
        inLiveChain: isInLiveTimeline(room, eventId),
        timelineCount: room.getUnfilteredTimelineSet().getTimelines().length,
        roomHadGap: gappyStickerRooms.has(room.roomId),
    });
    if (!needed) return () => {};

    const owner = captureClient();
    const roomId = room.roomId;
    return stickerHydrator.schedule(`${roomId}\0${eventId}`, async () => {
        if (!ownedClient(owner)) return "retry";
        try {
            // EventType `null` so encrypted `m.room.encrypted` relations
            // carrying cleartext `m.relates_to` are included by the server.
            const res = await owner.client.fetchRelations(
                roomId,
                eventId,
                STICKER_ATTACHMENT_REL_TYPE,
                null,
                { dir: Direction.Backward, limit: MAX_STICKERS_PER_MESSAGE },
            );
            if (!ownedClient(owner)) return "retry";

            const mapper = owner.client.getEventMapper();
            const existing = room.relations.getChildEventsForEvent(
                eventId,
                STICKER_ATTACHMENT_REL_TYPE,
                STICKER_ATTACHMENT_EVENT_TYPE,
            );
            const existingIds = new Set(
                existing?.getRelations().map((e) => e.getId()) ?? [],
            );

            let addedAny = false;
            let lastAdded: MatrixEvent | null = null;

            for (const raw of res.chunk) {
                const ev = mapper(raw);
                if (ev.isEncrypted() && ev.shouldAttemptDecryption()) {
                    try {
                        await owner.client.decryptEventIfNeeded(ev);
                    } catch {
                        // Leave undecrypted events skipped below.
                    }
                    if (!ownedClient(owner)) return "retry";
                }
                if (
                    ev.isRedacted() ||
                    ev.status === EventStatus.CANCELLED ||
                    ev.status === EventStatus.NOT_SENT
                ) {
                    continue;
                }
                const evId = ev.getId();
                if (!evId) continue;
                const parsed = parseStickerAttachment({
                    eventId: evId,
                    sender: ev.getSender() ?? "",
                    ts: ev.getTs(),
                    content: ev.getContent(),
                    wireContent: ev.getWireContent(),
                });
                if (!parsed) continue;
                rememberHydratedStickerEvent(ev);
                if (!existingIds.has(evId)) {
                    existingIds.add(evId);
                    room.relations.aggregateChildEvent(ev);
                    addedAny = true;
                    lastAdded = ev;
                }
            }

            if (addedAny && lastAdded && ownedClient(owner)) {
                notifyStickerHydrationListeners(lastAdded, room);
            }
            return "done";
        } catch (err) {
            console.warn(
                "[stickerAttachments] relation hydration failed",
                roomId,
                eventId,
                err,
            );
            return "retry";
        }
    });
}

/**
 * Fires when a sticker attachment arrives on the timeline, finishes decrypting
 * (scheduled on a microtask so `room.relations` aggregates first), updates its
 * local echo state, or is hydrated via `/relations`.
 */
export function onStickerAttachmentEvent(
    callback: (event: MatrixEvent, room: Room) => void,
): () => void {
    if (!matrixClient) return () => {};
    stickerHydrationListeners.add(callback);
    const onTimeline = (event: MatrixEvent, room: Room | undefined) => {
        if (room && isStickerAttachmentEvent(event)) {
            callback(event, room);
        }
    };
    const onDecrypted = (event: MatrixEvent) => {
        if (!isStickerAttachmentEvent(event)) return;
        const roomId = event.getRoomId();
        if (!roomId) return;
        queueMicrotask(() => {
            const room = matrixClient?.getRoom(roomId);
            if (room) callback(event, room);
        });
    };
    const onLocalEcho = (event: MatrixEvent, room: Room | undefined) => {
        if (room && isStickerAttachmentEvent(event)) {
            callback(event, room);
        }
    };
    matrixClient.on(RoomEvent.Timeline, onTimeline as never);
    matrixClient.on(MatrixEventEvent.Decrypted as never, onDecrypted as never);
    matrixClient.on(RoomEvent.LocalEchoUpdated, onLocalEcho as never);
    return () => {
        stickerHydrationListeners.delete(callback);
        matrixClient?.off(RoomEvent.Timeline, onTimeline as never);
        matrixClient?.off(
            MatrixEventEvent.Decrypted as never,
            onDecrypted as never,
        );
        matrixClient?.off(RoomEvent.LocalEchoUpdated, onLocalEcho as never);
    };
}

export function onReactionEvent(
    callback: (event: MatrixEvent, room: Room) => void,
): () => void {
    if (!matrixClient) return () => {};
    const handler = (event: MatrixEvent, room: Room | undefined) => {
        if (room && event.getType() === "m.reaction") {
            callback(event, room);
        }
    };
    matrixClient.on(RoomEvent.Timeline, handler as never);
    return () => matrixClient?.off(RoomEvent.Timeline, handler as never);
}

/**
 * Fires after the SDK finishes a decryption attempt on an event (the client
 * re-emits `MatrixEventEvent.Decrypted`, success or failure).
 *
 * Needed because an incoming encrypted message reaches the live timeline as
 * `m.room.encrypted` — a type `onTimelineEvent` filters out — so it is never
 * live-appended. It only gains its cleartext type once decryption finishes, at
 * which point consumers should re-read the timeline (`getTimelineMessages`
 * includes the now-decrypted message and still excludes decrypted reactions).
 * Without this, new encrypted messages appear only after a manual reload.
 */
export function onEventDecrypted(
    callback: (event: MatrixEvent, room: Room) => void,
): () => void {
    if (!matrixClient) return () => {};
    const handler = (event: MatrixEvent) => {
        const roomId = event.getRoomId();
        const room = roomId ? matrixClient?.getRoom(roomId) : undefined;
        if (room) callback(event, room);
    };
    matrixClient.on(MatrixEventEvent.Decrypted as never, handler as never);
    return () =>
        matrixClient?.off(
            MatrixEventEvent.Decrypted as never,
            handler as never,
        );
}

/**
 * Every new non-state room event in cleartext, for the plugin event bus: plain
 * events as they reach a timeline, encrypted ones once they decrypt (the
 * ciphertext's arrival facts are remembered, as in onDecryptedTimelineEvent).
 * Scroll-up backfill is skipped. `isLive` is false for what the first sync
 * after start-up replays.
 */
export function onClearRoomEvent(
    callback: (event: MatrixEvent, room: Room, isLive: boolean) => void,
): () => void {
    if (!matrixClient) return () => {};
    const pending = createBoundedIdMap<{ isLive: boolean }>();
    const onTimeline = (
        event: MatrixEvent,
        room: Room | undefined,
        toStartOfTimeline?: boolean,
        removed?: boolean,
    ) => {
        if (toStartOfTimeline || removed || !room || event.isState()) return;
        const isLive = isInitialSyncComplete();
        if (event.isEncrypted() && event.getClearContent() === null) {
            const eventId = event.getId();
            if (eventId) pending.set(eventId, { isLive });
            return;
        }
        callback(event, room, isLive);
    };
    const onDecrypted = (event: MatrixEvent) => {
        const eventId = event.getId();
        const meta = eventId ? pending.get(eventId) : undefined;
        if (!eventId || !meta || event.isDecryptionFailure()) return;
        const roomId = event.getRoomId();
        const room = roomId ? matrixClient?.getRoom(roomId) : undefined;
        if (!room) return;
        pending.delete(eventId);
        callback(event, room, meta.isLive);
    };
    matrixClient.on(RoomEvent.Timeline, onTimeline as never);
    matrixClient.on(MatrixEventEvent.Decrypted as never, onDecrypted as never);
    return () => {
        matrixClient?.off(RoomEvent.Timeline, onTimeline as never);
        matrixClient?.off(
            MatrixEventEvent.Decrypted as never,
            onDecrypted as never,
        );
    };
}

/** An event sent from this device that the server accepted. */
export function onOwnEventSent(
    callback: (event: MatrixEvent, room: Room) => void,
): () => void {
    if (!matrixClient) return () => {};
    const handler = (event: MatrixEvent, room: Room | undefined) => {
        if (room && event.status === EventStatus.SENT) callback(event, room);
    };
    matrixClient.on(RoomEvent.LocalEchoUpdated, handler as never);
    return () =>
        matrixClient?.off(RoomEvent.LocalEchoUpdated, handler as never);
}

/** Someone (not you) joined a room you are in, after the first sync. */
export function onMemberJoin(
    callback: (roomId: string, userId: string, displayName: string) => void,
): () => void {
    if (!matrixClient) return () => {};
    const handler = (
        _event: MatrixEvent,
        member: RoomMember,
        oldMembership?: string,
    ) => {
        if (!isInitialSyncComplete()) return;
        if (member.membership !== "join" || oldMembership === "join") return;
        if (member.userId === matrixClient?.getUserId()) return;
        callback(member.roomId, member.userId, member.name);
    };
    matrixClient.on(RoomMemberEvent.Membership as never, handler as never);
    return () =>
        matrixClient?.off(
            RoomMemberEvent.Membership as never,
            handler as never,
        );
}

/** Typing changes in any room (others only). */
export function onAnyTyping(
    callback: (roomId: string, userIds: string[]) => void,
): () => void {
    if (!matrixClient) return () => {};
    const handler = (_event: unknown, member: RoomMember) => {
        const room = matrixClient?.getRoom(member.roomId);
        if (!room) return;
        const myId = matrixClient?.getUserId();
        callback(
            room.roomId,
            room
                .getMembers()
                .filter((m) => m.typing && m.userId !== myId)
                .map((m) => m.userId),
        );
    };
    matrixClient.on(RoomMemberEvent.Typing as never, handler as never);
    return () =>
        matrixClient?.off(RoomMemberEvent.Typing as never, handler as never);
}

export interface DecryptedTimelineMeta {
    /** The ciphertext arrived as a fresh tail append, not a mid-timeline insert. */
    isLiveAppend: boolean;
    /** The ciphertext arrived before sync PREPARED (page-load backlog replay). */
    arrivedDuringInitialSync: boolean;
    /**
     * Root event id when the decrypted event is an `m.thread` reply, else null.
     *
     * Derived HERE rather than by the consumer because the relation may live in
     * EITHER half of an encrypted event, depending on the sender: the wire
     * content for clients that put it there (which is why `getRelation()` reads
     * wire content at all), or the decrypted clear content for matrix-js-sdk
     * senders, whose `makeEncrypted` replaces the wire content wholesale. So
     * both halves are consulted (utils/eventRelation).
     */
    threadRootId: string | null;
    /**
     * A custom event type (see utils/customEventNotify): hidden in the
     * timeline, and notifying only when the push rules highlight it.
     */
    custom: boolean;
}

/**
 * Live timeline events that only become notifiable once they decrypt.
 *
 * `onTimelineEvent` gates on the cleartext event type, but an incoming
 * encrypted message reaches the timeline as `m.room.encrypted` (the SDK starts
 * decryption without awaiting it, `lib/event-mapper.js`, then synchronously
 * emits `RoomEvent.Timeline`). So encrypted messages never reached the
 * notification path at all — no ping, no inbox entry, no OS popup.
 *
 * `MatrixEventEvent.Decrypted` carries no timeline context, so we remember the
 * two facts that cannot be recovered at decryption time — whether the
 * ciphertext was a fresh tail append, and whether it arrived before the initial
 * sync finished (decryption of the page-load backlog routinely resolves *after*
 * PREPARED, and reading the flag late would turn the whole replayed backlog
 * into sound + popups). The map is bounded so a long session cannot leak.
 *
 * Decryption FAILURES are skipped and left pending: the SDK re-emits Decrypted
 * when the key finally arrives, and notifying on the failure would strand a
 * "🔒 Encrypted message" row in the inbox (markNotification dedupes by event id
 * and never upserts).
 */
export function onDecryptedTimelineEvent(
    callback: (
        event: MatrixEvent,
        room: Room,
        meta: DecryptedTimelineMeta,
    ) => void,
): () => void {
    if (!matrixClient) return () => {};
    // Only the facts knowable at CIPHERTEXT time: the thread root id is derived
    // at decryption time (below), so the ciphertext handler is never forced to
    // invent one.
    const pending =
        createBoundedIdMap<
            Omit<DecryptedTimelineMeta, "threadRootId" | "custom">
        >();

    const onTimeline = (
        event: MatrixEvent,
        room: Room | undefined,
        toStartOfTimeline?: boolean,
        removed?: boolean,
        data?: { liveEvent?: boolean },
    ) => {
        // Scroll-up backfill and removals are never new messages.
        if (toStartOfTimeline || removed || !room) return;
        if (!event.isEncrypted()) return;
        const eventId = event.getId();
        if (!eventId) return;
        pending.set(eventId, {
            isLiveAppend: data?.liveEvent === true,
            arrivedDuringInitialSync: !isInitialSyncComplete(),
        });
    };

    const onDecrypted = (event: MatrixEvent) => {
        const eventId = event.getId();
        if (!eventId) return;
        const meta = pending.get(eventId);
        if (!meta) return;
        // Keep it pending: the SDK retries and re-emits once the key arrives.
        if (event.isDecryptionFailure()) return;
        const roomId = event.getRoomId();
        const room = roomId ? matrixClient?.getRoom(roomId) : undefined;
        if (!room) return;
        pending.delete(eventId);

        // Same content filter as onTimelineEvent, minus its showAllEvents
        // bypass. With that debug setting on the ciphertext also reaches the
        // plain path, which leaves still-encrypted events to this one.
        // An encrypted event's relation can sit in either half, depending on
        // the sender. The usual place is the wire content, where the crypto
        // library leaves `m.relates_to` in the clear (what getRelation() and
        // the SDK's isRelation() read), but a sender can also keep it only
        // inside the ciphertext, where it reappears in the clear content once
        // decrypted. Consult BOTH, or an encrypted edit or thread reply gets
        // misfiled as a plain message.
        if (isEditEvent(event)) return;
        const relatesTo = originalRelation(event);
        // NOT a filter any more (NOTIF-02). A thread reply used to be dropped
        // here on the assumption that onThreadReplyEvent would carry it, but
        // that subscription gates on the cleartext event type and an encrypted
        // reply reads m.room.encrypted until this very moment — so the reply
        // notified nowhere. Forward it with its root id and let the consumer
        // apply the thread policy, which needs cleartext (mentions) anyway.
        // threadReplyRootId is the classifier (the inverse of
        // belongsToMainTimeline, pinned by its own tests) so a malformed
        // self-referential m.thread relation stays a main-timeline event.
        const threadRootId = threadReplyRootId({ relatesTo, eventId });
        const type = event.getType();
        // A custom type (a widget's moves, say) is forwarded too, flagged, so
        // a decrypted one that mentions the user can notify. State events
        // never are.
        const custom = !event.isState() && isCustomNotifyType(type);
        if (
            type !== "m.room.message" &&
            type !== "m.sticker" &&
            !isPollStartEventType(type) &&
            !custom
        )
            return;
        if (event.isRedacted()) return;

        callback(event, room, { ...meta, threadRootId, custom });
    };

    matrixClient.on(RoomEvent.Timeline, onTimeline as never);
    matrixClient.on(MatrixEventEvent.Decrypted as never, onDecrypted as never);
    return () => {
        matrixClient?.off(RoomEvent.Timeline, onTimeline as never);
        matrixClient?.off(
            MatrixEventEvent.Decrypted as never,
            onDecrypted as never,
        );
    };
}

const missedLiveSubscribers = new Set<
    (
        event: MatrixEvent,
        room: Room,
        meta: { threadRootId: string | null; custom: boolean },
    ) => void
>();

/**
 * Messages a sliding-sync gap skipped that may deserve an alert (see
 * shouldRecoverSkippedEvents). A list room gets only its newest event per
 * update, so these never arrive as live events and never reach the
 * notification path; they come through here instead, decrypted and through
 * the same content filter as onDecryptedTimelineEvent. They are not added to
 * any timeline: they page in behind the reset live timeline as usual.
 */
export function onMissedLiveEvent(
    callback: (
        event: MatrixEvent,
        room: Room,
        meta: { threadRootId: string | null; custom: boolean },
    ) => void,
): () => void {
    missedLiveSubscribers.add(callback);
    return () => missedLiveSubscribers.delete(callback);
}

/** How far back a gap is searched for skipped messages. */
const SKIPPED_EVENTS_LIMIT = 30;

/**
 * Fetch the messages a gap skipped (before `fromToken`, back to the room's
 * last known event `stopAtEventId`) and hand the alert-worthy kinds to
 * onMissedLiveEvent subscribers, oldest first.
 */
async function recoverSkippedEvents(
    roomId: string,
    fromToken: string,
    stopAtEventId: string,
): Promise<void> {
    if (!matrixClient || missedLiveSubscribers.size === 0) return;
    if (!isInitialSyncComplete()) return;
    const owner = captureOwnership(matrixClient, clientGeneration);
    const res = await owner.client.createMessagesRequest(
        roomId,
        fromToken,
        SKIPPED_EVENTS_LIMIT,
        Direction.Backward,
    );
    const client = ownedClient(owner);
    const room = client?.getRoom(roomId);
    if (!client || !room) return;
    const skipped = [];
    for (const raw of res.chunk) {
        if (raw.event_id === stopAtEventId) break;
        skipped.push(raw);
    }
    logSync(`recovering ${skipped.length} skipped event(s) in ${roomId}`);
    const mapper = client.getEventMapper();
    for (const event of skipped.reverse().map(mapper)) {
        if (event.isEncrypted()) {
            await client.decryptEventIfNeeded(event);
            if (!ownedClient(owner)) return;
            if (event.isDecryptionFailure()) continue;
        }
        const eventId = event.getId();
        if (!eventId || event.isRedacted()) continue;
        if (isEditEvent(event)) continue;
        const relatesTo = originalRelation(event);
        const type = event.getType();
        const custom = !event.isState() && isCustomNotifyType(type);
        if (
            type !== "m.room.message" &&
            type !== "m.sticker" &&
            !isPollStartEventType(type) &&
            !custom
        )
            continue;
        const threadRootId = threadReplyRootId({ relatesTo, eventId });
        for (const cb of missedLiveSubscribers)
            cb(event, room, { threadRootId, custom });
    }
}

// ── Polls (MSC3381) ────────────────────────────────────────────────────────

export interface PollView {
    poll: PollStartData;
    counts: Record<string, number>;
    totalVotes: number;
    winners: string[];
    /** Answer ids the current user voted for. */
    myAnswers: string[];
    ended: boolean;
    /** Whether tallies may be shown: disclosed poll, or the poll has closed. */
    showResults: boolean;
    /** The current user may close this open poll. */
    canEnd: boolean;
}

/** All response/end events the SDK has aggregated for this poll locally. */
function pollRelationEvents(room: Room, pollStartId: string): MatrixEvent[] {
    const out: MatrixEvent[] = [];
    for (const type of [...POLL_RESPONSE_TYPES, ...POLL_END_TYPES]) {
        const rel = room.relations.getChildEventsForEvent(
            pollStartId,
            "m.reference",
            type,
        );
        if (rel) out.push(...rel.getRelations());
    }
    return out;
}

/**
 * Compute the rendered state of a poll from its start event plus every
 * known response/end relation: what the SDK aggregated from the loaded
 * timeline, merged with `extraEvents` fetched from the /relations endpoint
 * (see fetchPollRelations) so votes older than the timeline window count.
 */
export function getPollView(
    room: Room,
    startEvent: MatrixEvent,
    extraEvents: MatrixEvent[] = [],
): PollView | null {
    const poll = parsePollStart(startEvent.getContent());
    if (!poll) return null;
    const startId = startEvent.getId();
    if (!startId) return null;

    const seen = new Set<string>();
    const related: MatrixEvent[] = [];
    for (const e of [...pollRelationEvents(room, startId), ...extraEvents]) {
        const id = e.getId();
        if (!id || seen.has(id) || e.isRedacted()) continue;
        seen.add(id);
        related.push(e);
    }

    const creator = startEvent.getSender() ?? "";
    const powerLevels = getRoomPowerLevels(room);
    const endTs = pickPollEndTs(
        related
            .filter((e) => isPollEndEventType(e.getType()))
            .map((e) => ({ sender: e.getSender() ?? "", ts: e.getTs() })),
        (sender) =>
            canEndPoll(
                sender,
                creator,
                getUserPowerLevel(room, sender),
                powerLevels.redact,
            ),
    );

    const responses = related
        .filter((e) => isPollResponseEventType(e.getType()))
        .map((e) => ({
            sender: e.getSender() ?? "",
            ts: e.getTs(),
            eventId: e.getId() ?? "",
            answers: extractResponseAnswers(e.getContent()),
        }));

    const tally = aggregatePollVotes(poll, responses, endTs);
    const me = matrixClient?.getUserId();
    return {
        poll,
        counts: tally.counts,
        totalVotes: tally.totalVotes,
        winners: tally.winners,
        myAnswers: (me && tally.votesBySender[me]) || [],
        ended: endTs !== null,
        showResults: poll.kind === "disclosed" || endTs !== null,
        canEnd:
            endTs === null &&
            !!me &&
            canEndPoll(
                me,
                creator,
                getUserPowerLevel(room, me),
                powerLevels.redact,
            ),
    };
}

/** Cast or replace the current user's vote. An empty selection retracts it. */
export async function sendPollResponse(
    roomId: string,
    pollStartEvent: MatrixEvent,
    answerIds: string[],
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const pollStartId = pollStartEvent.getId();
    if (!pollStartId) throw new Error(t("client.pollHasNoEventId"));
    const poll = parsePollStart(pollStartEvent.getContent());
    if (!poll) throw new Error(t("client.unsupportedPoll"));
    const allowed = new Set(poll.answers.map((answer) => answer.id));
    const selected = [...new Set(answerIds)]
        .filter((id) => allowed.has(id))
        .slice(0, poll.maxSelections);
    const { eventType, content } = buildPollResponse(
        pollStartEvent.getType(),
        pollStartId,
        selected,
    );
    await matrixClient.sendEvent(roomId, eventType as never, content as never);
}

export async function sendPollStart(
    roomId: string,
    data: PollStartData,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const { eventType, content } = buildPollStart(data);
    await matrixClient.sendEvent(roomId, eventType as never, content as never);
}

export async function sendPollEnd(
    roomId: string,
    pollStartEvent: MatrixEvent,
): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const pollStartId = pollStartEvent.getId();
    if (!pollStartId) throw new Error(t("client.pollHasNoEventId"));
    // Defence in depth — the server also enforces via the redact PL.
    const room = matrixClient.getRoom(roomId);
    const me = matrixClient.getUserId() ?? "";
    if (room) {
        const creator = pollStartEvent.getSender() ?? "";
        if (
            !canEndPoll(
                me,
                creator,
                getUserPowerLevel(room, me),
                getRoomPowerLevels(room).redact,
            )
        )
            throw new Error(t("client.youCanTCloseThisPoll"));
    }
    const { eventType, content } = buildPollEnd(pollStartId);
    await matrixClient.sendEvent(roomId, eventType as never, content as never);
}

/**
 * Fetch a poll's full response/end history from the server. The SDK only
 * aggregates relations for events in the locally loaded timeline window,
 * so votes older than that window would otherwise be missed. Pages until
 * exhausted, bounded at 10 pages for pathological polls (the cap is logged).
 */
export async function fetchPollRelations(
    roomId: string,
    pollStartId: string,
): Promise<MatrixEvent[]> {
    if (!matrixClient) return [];
    const events: MatrixEvent[] = [];
    let from: string | undefined;
    for (let page = 0; page < 10; page++) {
        const res = await matrixClient.relations(
            roomId,
            pollStartId,
            "m.reference",
            null,
            { from },
        );
        events.push(...res.events);
        if (!res.nextBatch) return events;
        from = res.nextBatch;
    }
    console.warn(
        `Poll ${pollStartId} has more than 10 pages of votes; tallies may be incomplete`,
    );
    return events;
}

/**
 * The edit history of a message: the original plus every `m.replace` edit,
 * oldest first (see `buildEditHistory` for the sender and content rules).
 * The original must be in the loaded timeline, since its sender decides which
 * edits count. Pages the relations endpoint until exhausted and decrypts each
 * edit before reading it. Throws when the ownership of the client changes
 * mid-fetch, so a stale dialog never shows another account's data.
 */
export async function fetchEditHistory(
    roomId: string,
    eventId: string,
): Promise<EditVersion[]> {
    const owner = captureClient();
    const room = owner.client.getRoom(roomId);
    const original = room ? findEventById(room, eventId) : null;
    if (!original) throw new Error(t("editHistory.originalNotLoaded"));

    const candidates: EditHistoryCandidate[] = [];
    let from: string | undefined;
    do {
        const res = await owner.client.relations(
            roomId,
            eventId,
            "m.replace",
            null,
            { from },
        );
        ownedClientOrThrow(owner);
        for (const ev of res.events) {
            const editId = ev.getId();
            if (!editId) continue;
            try {
                await owner.client.decryptEventIfNeeded(ev);
            } catch {
                /* left encrypted below; reported as undecryptable */
            }
            ownedClientOrThrow(owner);
            const undecryptable =
                ev.isDecryptionFailure() || ev.getType() === "m.room.encrypted";
            candidates.push({
                eventId: editId,
                sender: ev.getSender(),
                ts: ev.getTs(),
                content: undecryptable ? undefined : ev.getContent(),
                undecryptable,
            });
        }
        from = res.nextBatch ?? undefined;
    } while (from);

    return buildEditHistory(
        {
            eventId,
            sender: original.getSender(),
            ts: original.getTs(),
            content: original.getOriginalContent(),
        },
        candidates,
    );
}

/** Fires when a poll response, end, or start-edit lands on a timeline, so visible polls can re-tally/re-render. */
export function onPollEvent(
    callback: (event: MatrixEvent, room: Room) => void,
): () => void {
    if (!matrixClient) return () => {};
    const handler = (event: MatrixEvent, room: Room | undefined) => {
        if (
            room &&
            affectsPollView(event.getType(), event.getRelation()?.rel_type)
        ) {
            callback(event, room);
        }
    };
    matrixClient.on(RoomEvent.Timeline, handler as never);
    return () => matrixClient?.off(RoomEvent.Timeline, handler as never);
}

export function onRedactionEvent(
    room: Room,
    callback: (event: MatrixEvent, room: Room) => void,
): () => void {
    const handler = (event: MatrixEvent, r: Room) => callback(event, r);
    // A copy outside the room's timelines (redactDetachedCopies).
    const onDetached = (event: MatrixEvent, r: Room) => {
        if (r.roomId === room.roomId) callback(event, r);
    };
    room.on(RoomEvent.Redaction as never, handler as never);
    detachedRedactionListeners.add(onDetached);
    return () => {
        room.off(RoomEvent.Redaction as never, handler as never);
        detachedRedactionListeners.delete(onDetached);
    };
}

export function onReceiptEvent(room: Room, callback: () => void): () => void {
    room.on(RoomEvent.Receipt as never, callback as never);
    return () => room.off(RoomEvent.Receipt as never, callback as never);
}

/**
 * Fires when the room's live timeline is reset. This happens on a "limited"
 * (gappy) sync — e.g. after reconnecting or resuming the PWA from a
 * notification — where the server reports a gap between our last known event
 * and the new ones. The SDK discards the old in-memory timeline and starts a
 * fresh one, so the displayed message list must be reloaded from scratch to
 * avoid stitching stale events onto the post-gap events.
 */
export function onTimelineReset(room: Room, callback: () => void): () => void {
    room.on(RoomEvent.TimelineReset as never, callback as never);
    return () => room.off(RoomEvent.TimelineReset as never, callback as never);
}

/** An event from any timeline the room holds: the SDK's own sets (live and
 *  threads) and, unlike `room.findEventById`, the jump-view context set. */
export function findEventById(room: Room, eventId: string): MatrixEvent | null {
    return (
        room.findEventById(eventId) ??
        contextTimelineSets.get(room.roomId)?.findEventById(eventId) ??
        null
    );
}

/** A bare `new MatrixEvent(raw)` is never decrypted, so a pin in an encrypted
 *  room would render as ciphertext; go through the decrypting fetch instead. */
export function fetchEventById(
    roomId: string,
    eventId: string,
): Promise<MatrixEvent | null> {
    return fetchSingleEvent(roomId, eventId);
}

export async function sendReply(
    roomId: string,
    text: string,
    replyToEvent: MatrixEvent,
    formattedText?: string,
    mentions?: { user_ids?: string[]; room?: boolean },
): Promise<string> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));

    const content = buildReplyContent({
        replyEventId: replyToEvent.getId()!,
        text,
        formattedText,
        mentions,
    });

    return sendMaybeHidden(
        matrixClient,
        roomId,
        content as unknown as Record<string, unknown>,
        hiddenSendOptions(matrixClient),
    );
}

// ── Presence ──────────────────────────────────────────────────────────────────

export interface PresenceInfo {
    presence: string;
    currentlyActive: boolean;
    lastActiveAgo?: number;
    statusMsg?: string;
}

// Sliding sync (MSC4186) has no presence at all: the response carries none and
// the endpoint never marks us as syncing (checked against Synapse). So under
// it, presence is polled per user instead: each user asked about is fetched at
// most once a minute and fed into the SDK's User like a /sync presence event,
// which fires the usual UserEvent.Presence listeners.
const SLIDING_PRESENCE_TTL_MS = 60_000;
// Presence disabled or not shared answers with an error; don't keep asking.
const SLIDING_PRESENCE_ERROR_TTL_MS = 10 * 60_000;
const slidingPresenceFetchedAt = new Map<string, number>();

/**
 * Fetches one user's presence over HTTP when sliding sync is on (sliding sync
 * never pushes presence). At most once per TTL per user. No-op otherwise.
 */
export function refreshUserPresence(userId: string): void {
    const client = matrixClient;
    if (!client || !isUsingSlidingSync()) return;
    const now = Date.now();
    if ((slidingPresenceFetchedAt.get(userId) ?? 0) > now) return;
    slidingPresenceFetchedAt.set(userId, now + SLIDING_PRESENCE_TTL_MS);
    client
        .getPresence(userId)
        .then((status) => {
            if (matrixClient !== client) return;
            const event = new MatrixEvent({
                type: "m.presence",
                sender: userId,
                content: { ...status },
            });
            let user = client.store.getUser(userId);
            if (!user) {
                user = User.createUser(userId, client);
                client.store.storeUser(user);
            }
            user.setPresenceEvent(event);
        })
        .catch(() => {
            slidingPresenceFetchedAt.set(
                userId,
                Date.now() + SLIDING_PRESENCE_ERROR_TTL_MS,
            );
        });
}

/**
 * Locally-synced presence for a user, or null when the server has never sent
 * us presence for them (unknown ≠ offline — some servers disable presence;
 * callers decide how to render the gap). A pure read: it never fetches. Call
 * refreshUserPresence first if a fresh value over sliding sync is wanted.
 */
export function getUserPresence(userId: string): PresenceInfo | null {
    const user = matrixClient?.getUser(userId);
    if (!user?.events.presence) return null;
    return {
        presence: user.presence,
        currentlyActive: user.currentlyActive,
        lastActiveAgo: user.lastActiveAgo,
        // Read from the latest presence event, not user.presenceStatusMsg:
        // the SDK only overwrites that field with a non-empty message, so a
        // cleared status would otherwise stick until the app reloads.
        statusMsg: user.events.presence.getContent().status_msg || undefined,
    };
}

/** GET /presence/{userId}/status — direct server query, bypassing the sync
 *  cache. Null when the server refuses (presence disabled / not shared). */
export async function getPresence(
    userId: string,
): Promise<PresenceInfo | null> {
    if (!matrixClient) return null;
    try {
        const status = await matrixClient.getPresence(userId);
        return {
            presence: status.presence,
            currentlyActive: status.currently_active ?? false,
            lastActiveAgo: status.last_active_ago,
            statusMsg: status.status_msg,
        };
    } catch {
        return null;
    }
}

const SYNC_PRESENCE: Record<PresenceState, SetPresence> = {
    online: SetPresence.Online,
    unavailable: SetPresence.Unavailable,
    offline: SetPresence.Offline,
};

// How this server spells MSC3026 busy, once known: undefined = not asked yet,
// null = the server has no busy (then Do Not Disturb shows as away). Keyed by
// client so switching accounts asks the other server afresh.
const busySpelling = new WeakMap<MatrixClient, string | null>();

/**
 * Whether the homeserver takes MSC3026 busy presence. Answers from
 * /versions; the spelling itself is settled by the first PUT (see
 * setOwnPresence).
 */
export async function supportsBusyPresence(): Promise<boolean> {
    if (!matrixClient) return false;
    const known = busySpelling.get(matrixClient);
    if (known !== undefined) return known !== null;
    try {
        const { unstableFeatures } = await getServerVersions();
        const ok = hasUnstableFeature(unstableFeatures, BUSY_PRESENCE_FEATURE);
        if (!ok) busySpelling.set(matrixClient, null);
        return ok;
    } catch {
        return false;
    }
}

/** PUT busy, trying each spelling until the server takes one. Returns the
 *  accepted spelling, or null when it took none. */
async function putBusyPresence(
    client: MatrixClient,
    statusMsg: string | undefined,
): Promise<string | null> {
    const known = busySpelling.get(client);
    if (known === null) return null;
    const candidates = known ? [known] : [...BUSY_PRESENCE_VALUES];
    // Raw PUT: client.setPresence throws on anything but the spec states.
    const path = `/presence/${encodeURIComponent(client.getSafeUserId())}/status`;
    for (const value of candidates) {
        try {
            await client.http.authedRequest(Method.Put, path, undefined, {
                presence: value,
                ...(statusMsg !== undefined ? { status_msg: statusMsg } : {}),
            });
            busySpelling.set(client, value);
            return value;
        } catch (err) {
            // Only a refused value means "try the other spelling"; anything
            // else (offline, auth) is the caller's problem.
            if ((err as { httpStatus?: number }).httpStatus !== 400) throw err;
        }
    }
    busySpelling.set(client, null);
    return null;
}

/**
 * Advertise our own presence. Sets both the immediate state (PUT /presence)
 * and the set_presence param of subsequent /sync long-polls — without the
 * latter the very next sync would flip us straight back to online.
 *
 * "busy" falls back to "unavailable" on a server that refuses it. Resolves
 * with the presence actually applied, so callers can tell a refusal apart.
 */
export async function setOwnPresence(
    presence: SeenPresence,
    statusMsg?: string,
): Promise<SeenPresence> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const client = matrixClient;
    if (presence === "busy") {
        const busy = await putBusyPresence(client, statusMsg);
        if (busy) {
            // tuwunel applies set_presence to this device on every poll, so
            // the polls must say busy too or the next one undoes the PUT.
            await client.setSyncPresence(busy as SetPresence);
            sendPresenceWithSlidingSync(client)(busy);
            return "busy";
        }
        presence = "unavailable";
    }
    await client.setSyncPresence(SYNC_PRESENCE[presence]);
    sendPresenceWithSlidingSync(client)(presence);
    // `undefined` omits status_msg; "" sends it explicitly, which is how a
    // cleared message is told apart from one we have no opinion about.
    await client.setPresence({
        presence,
        ...(statusMsg !== undefined ? { status_msg: statusMsg } : {}),
    });
    return presence;
}

/** Subscribe to presence changes of any known user. Returns unsubscribe. */
export function onPresenceEvent(
    callback: (userId: string) => void,
): () => void {
    if (!matrixClient) return () => {};
    const handler = (_event: MatrixEvent | undefined, user: User) =>
        callback(user.userId);
    matrixClient.on(UserEvent.Presence, handler);
    matrixClient.on(UserEvent.CurrentlyActive, handler);
    // Fires on every presence event, so a status message that changes on its
    // own (no state or activity change alongside it) still re-renders.
    matrixClient.on(UserEvent.LastPresenceTs, handler);
    return () => {
        matrixClient?.off(UserEvent.Presence, handler);
        matrixClient?.off(UserEvent.CurrentlyActive, handler);
        matrixClient?.off(UserEvent.LastPresenceTs, handler);
    };
}

/** User id of the other party in a DM room (m.direct mapping, falling back
 *  to the SDK's member-based guess). */
export function getDMPartnerId(room: Room): string {
    const direct = matrixClient
        ?.getAccountData(EventType.Direct)
        ?.getContent() as Record<string, string[]> | undefined;
    if (direct) {
        for (const [userId, roomIds] of Object.entries(direct)) {
            if (Array.isArray(roomIds) && roomIds.includes(room.roomId)) {
                return userId;
            }
        }
    }
    return room.guessDMUserId();
}

export interface MutualRoomInfo {
    roomId: string;
    name: string;
}

/**
 * Ids of the rooms we share with `userId` as the server knows them, or null
 * when it has no mutual rooms API or the request failed.
 */
export async function fetchMutualRoomIds(
    userId: string,
): Promise<string[] | null> {
    if (!matrixClient) return null;
    try {
        if (!(await matrixClient.doesServerSupportMutualRooms())) return null;
        return await matrixClient.getMutualRooms(userId);
    } catch (err) {
        console.warn("Failed to fetch mutual rooms:", err);
        return null;
    }
}

/**
 * Non-space rooms both the current user and `userId` are joined to, DM rooms
 * with that user excluded (a shared DM is not a "mutual room"). Members load
 * lazily, so on its own this only finds rooms where that user has already been
 * seen this session; `serverRoomIds` (fetchMutualRoomIds) supplies the rest.
 */
export function getMutualRoomsWith(
    userId: string,
    serverRoomIds: readonly string[] = [],
): MutualRoomInfo[] {
    if (!matrixClient) return [];
    const direct = matrixClient
        .getAccountData(EventType.Direct)
        ?.getContent() as Record<string, string[]> | undefined;
    const dmRoomIds = new Set(direct?.[userId] ?? []);
    const fromServer = new Set(serverRoomIds);
    return matrixClient
        .getRooms()
        .filter(
            (room) =>
                !room.isSpaceRoom() &&
                !dmRoomIds.has(room.roomId) &&
                room.getMyMembership() === "join" &&
                (fromServer.has(room.roomId) ||
                    room.getMember(userId)?.membership === "join"),
        )
        .map((room) => ({
            roomId: room.roomId,
            name: getRoomDisplayName(room),
        }));
}

// --- MatrixRTC voice calls -----------------------------------------------
// All matrix-js-sdk `matrixrtc` access lives behind this seam: the module is
// semi-internal upstream and its API churns between SDK majors. Event names
// are string literals because the enums live in modules the SDK does not
// re-export ("session_started"/"session_ended" on the manager,
// "memberships_changed"/"membership_manager_error" on a session).

export interface VoiceMembership {
    userId: string;
    deviceId: string;
    joinedTs: number;
}

/** Non-expired MatrixRTC memberships for a room (empty when no call). */
/** Whether any device of ours is in a call in any room (per synced state). */
export function selfHasActiveCall(): boolean {
    const me = matrixClient?.getUserId();
    if (!matrixClient || !me) return false;
    return matrixClient
        .getRooms()
        .some((room) =>
            getRoomCallMemberships(room).some((m) => m.userId === me),
        );
}

/**
 * The SDK's MatrixRTC session for `room`, bound to the LIVE Room. The manager
 * creates a session on first request and caches it by room id for good, so
 * handing it a cached room-list placeholder (a detached Room the sidebar shows
 * before sync, see roomListCache) left that room's calls reading a dead,
 * empty timeline for the rest of the run: nobody ever showed as in the call
 * and every call card read "Call ended". Null until the SDK has the room.
 */
function rtcSessionFor(
    room: Room,
): ReturnType<MatrixClient["matrixRTC"]["getRoomSession"]> | null {
    const live = matrixClient?.getRoom(room.roomId);
    if (!live) return null;
    const session = matrixClient!.matrixRTC.getRoomSession(live);
    // A session created here (a room opened before the subscribe-time scan
    // saw it) can go 0 -> N members through a recalc with no
    // `session_started`, so watch it now or its changes never bump voiceTick
    // and the Join button stays hidden until the view remounts.
    watchVoiceSession(session as never);
    return session;
}

/**
 * MatrixRTC drops a call membership whose sender isn't (yet) a known room
 * member, and only recomputes on call-membership changes. With lazy-loaded
 * members the caller's m.room.member often lands AFTER their call join, so
 * the call stayed invisible (no ring) until something else changed. Recompute
 * when a member event arrives for someone holding a live call membership.
 */
function recalcCallOnMemberLoaded(event: MatrixEvent): void {
    if (event.getType() !== EventType.RoomMember || !matrixClient) return;
    const room = matrixClient.getRoom(event.getRoomId());
    const userId = event.getStateKey();
    if (!room || !userId) return;
    const callState = room
        .getLiveTimeline()
        .getState(EventTimeline.FORWARDS)
        ?.getStateEvents(EventType.GroupCallMemberPrefix);
    const inCall =
        callState?.some(
            (e) =>
                e.getSender() === userId &&
                !isMembershipLeave(e.getContent() as Record<string, unknown>),
        ) || hasStickyEventFrom(room, userId);
    if (!inCall) return;
    void rtcSessionFor(room)
        ?.ensureRecalculateSessionMembers()
        .catch(() => {});
}

/**
 * Load the member list of rooms whose call memberships come from people
 * whose m.room.member we don't have. Sliding sync's lazy-loaded members only
 * cover the senders of the loaded timeline (one event per list room), while
 * classic /sync also sends the senders of the state it returns. So a list
 * room could hold someone's call membership without their membership, and
 * MatrixRTC ignored them: a group room's call showed nobody in the room
 * list. Loading the members fires RoomStateEvent.Members, which makes the
 * session recalculate. Once per room per session (loadRoomMembersIfNeeded).
 */
export function loadUnknownCallMembers(roomIds: string[]): void {
    if (!matrixClient) return;
    for (const roomId of roomIds) {
        const room = matrixClient.getRoom(roomId);
        if (!room) continue;
        const events = [
            ...(room
                .getLiveTimeline()
                .getState(EventTimeline.FORWARDS)
                ?.getStateEvents(EventType.GroupCallMemberPrefix) ?? []),
            ...[...room._unstable_getStickyEvents()].filter(
                (e) => e.getType() === EventType.RTCMembership,
            ),
        ];
        const missing = callMemberSendersMissingMembership(
            events.map((e) => ({
                sender: e.getSender(),
                active: !isMembershipLeave(
                    e.getContent() as Record<string, unknown>,
                ),
            })),
            (userId) => room.hasMembershipState(userId, "join"),
        );
        if (missing.length === 0) continue;
        logSync(`loading members of ${roomId} for ${missing.length} caller(s)`);
        void loadRoomMembersIfNeeded(room).catch((err) =>
            console.warn("Loading call members failed:", err),
        );
    }
}

export function getRoomCallMemberships(room: Room): VoiceMembership[] {
    const session = rtcSessionFor(room);
    if (!session) return [];
    // A device a moderator disconnected stays out of the roster for the kick
    // window, even while its membership state still exists.
    return session.memberships
        .filter(
            (m) =>
                !m.isExpired() &&
                !isCallDeviceKicked(room.roomId, m.userId, m.deviceId),
        )
        .map((m) => ({
            userId: m.userId,
            deviceId: m.deviceId,
            joinedTs: m.createdTs(),
        }));
}

/** Whether we are joined to a room and who is in its call, for deciding a
 *  rejoin prompt after a restart. Null when the room is unknown. */
export function getRoomRejoinState(
    roomId: string,
): { joined: boolean; memberships: VoiceMembership[] } | null {
    const room = getRoom(roomId);
    if (!room) return null;
    return {
        joined: room.getMyMembership() === "join",
        memberships: getRoomCallMemberships(room),
    };
}

/** Fold call summaries from a set of ALREADY renderable-filtered events, keyed
 *  by the anchor event that renders each call's card. Liveness comes from the
 *  room's current MatrixRTC memberships, so a finished call reads as "answered"
 *  and only the in-progress call reads as "ongoing". Folding over the SAME
 *  filtered set that collapseCallEvents uses guarantees every surfaced anchor
 *  resolves here. */
function callSummaryMap(
    room: Room,
    renderableEvents: MatrixEvent[],
): Map<string, CallSummary> {
    const liveKeys = new Set(
        getRoomCallMemberships(room).map((m) => `${m.userId}|${m.deviceId}`),
    );
    const inputs = renderableEvents
        .filter((e) => isCallEventType(e.getType()))
        .map((e) => {
            const base = toCallEventInputBasic(e);
            if (isCallMemberEventType(base.type)) {
                const device = memberDeviceId(base.content);
                // An expired join is from an earlier call, even when the
                // same device is in the current one.
                base.live =
                    liveKeys.has(`${base.sender}|${device}`) &&
                    membershipExpiryTs(base) > Date.now();
            }
            return base;
        });
    const map = new Map<string, CallSummary>();
    for (const s of summariseCallEvents(inputs))
        if (isCallSummaryRenderable(s)) map.set(s.anchorEventId, s);
    return map;
}

/** Call summaries for the live timeline, keyed by anchor event id. */
export function getCallSummaries(room: Room): Map<string, CallSummary> {
    return callSummaryMap(
        room,
        liveChainEvents(room).filter(isRenderableTimelineEvent),
    );
}

/** Call summaries for a jump-to-message context window, keyed by anchor event
 *  id — folded over the window's own events so context rows resolve correctly. */
export function getContextCallSummaries(
    room: Room,
    window: TimelineWindow,
): Map<string, CallSummary> {
    return callSummaryMap(
        room,
        window.getEvents().filter(isRenderableTimelineEvent),
    );
}

const voiceSessionSubscribers = new Set<() => void>();
const subscribedVoiceSessions = new WeakSet<object>();

// The manager-level session listeners are bound once for the first subscriber
// and unbound when the last leaves, instead of once per subscriber.
let voiceSessionsBound = false;
let onVoiceSessionStarted: ((roomId: string, session: object) => void) | null =
    null;
let onVoiceSessionEnded: (() => void) | null = null;

/** Whether `userId` has a sticky event in the room: how newer clients send
 *  their call membership (m.rtc.member), which the state check above misses. */
function hasStickyEventFrom(room: Room, userId: string): boolean {
    const sticky = (
        room as unknown as {
            _unstable_getStickyEvents?: () => Iterable<MatrixEvent>;
        }
    )._unstable_getStickyEvents?.();
    if (!sticky) return false;
    for (const e of sticky) if (e.getSender() === userId) return true;
    return false;
}

function notifyVoiceSessions(): void {
    for (const cb of voiceSessionSubscribers) cb();
}

function watchVoiceSession(session: {
    on: (ev: never, fn: never) => unknown;
}): void {
    if (subscribedVoiceSessions.has(session)) return;
    subscribedVoiceSessions.add(session);
    session.on("memberships_changed" as never, notifyVoiceSessions as never);
}

/**
 * Fires whenever any room's MatrixRTC memberships change (someone joins or
 * leaves a call anywhere). Cheap consumers bump a tick and re-derive.
 */
export function onVoiceSessionsChanged(cb: () => void): () => void {
    if (!matrixClient) return () => {};
    const manager = matrixClient.matrixRTC;
    voiceSessionSubscribers.add(cb);
    if (!voiceSessionsBound) {
        voiceSessionsBound = true;
        onVoiceSessionStarted = (_roomId: string, session: object) => {
            watchVoiceSession(session as never);
            notifyVoiceSessions();
        };
        onVoiceSessionEnded = () => notifyVoiceSessions();
        manager.on("session_started" as never, onVoiceSessionStarted as never);
        manager.on("session_ended" as never, onVoiceSessionEnded as never);
    }
    // Re-scan on EVERY subscribe (not just the first): the app-shell subscribers
    // bind at different sync phases (initVoiceCall pre-sync, initIncomingCalls
    // post-sync), and a call already in progress when a subscriber arrives may
    // have emitted `session_started` before that subscriber's phase. Idempotent
    // via the subscribedVoiceSessions WeakSet, so per-subscribe is cheap.
    for (const room of matrixClient.getRooms()) {
        watchVoiceSession(manager.getRoomSession(room) as never);
    }
    return () => {
        voiceSessionSubscribers.delete(cb);
        if (voiceSessionSubscribers.size === 0 && voiceSessionsBound) {
            if (onVoiceSessionStarted)
                manager.off(
                    "session_started" as never,
                    onVoiceSessionStarted as never,
                );
            if (onVoiceSessionEnded)
                manager.off(
                    "session_ended" as never,
                    onVoiceSessionEnded as never,
                );
            onVoiceSessionStarted = null;
            onVoiceSessionEnded = null;
            voiceSessionsBound = false;
        }
    };
}

// Stub healing and the joined-rooms reconcile live in roomHealing.ts.
export {
    clearCacheAndReload,
    isRoomStateHealed,
    onRoomHealed,
    reconcileJoinedRoomsLive,
    scheduleJoinedRoomsReconcile,
    seedRoomStateIfMissing,
} from "./roomHealing";

// Sliding sync setup lives in slidingSync.ts, re-exported for callers.
export {
    getSlidingSyncFallbackReason,
    getSlidingSyncProgress,
    holdSlidingSyncRoom,
    isUsingSlidingSync,
    onSlidingSyncActiveChange,
    setSlidingSyncActiveRoom,
} from "./slidingSync";

// The LiveKit call engine lives in livekitCall.ts, re-exported so callers
// keep importing the whole SDK boundary from here.
export {
    primeParticipantAudio,
    setParticipantVolume,
    setParticipantShareVolume,
    setParticipantSoundVolume,
    playSoundboardSound,
    onSoundboardHeard,
    onSoundboardPlay,
    onSoundboardPlayGate,
    onPeerConnected,
    refreshDecodeSupport,
    refreshShareSmoothing,
    shareBitrateHeldAt,
    participantHasShareAudio,
    participantFiltersOwnNoise,
    setParticipantDenoise,
    setParticipantLocalMute,
    setParticipantShareMute,
    setShareWatched,
    setShareAudioMuted,
    hasOwnShareAudio,
    onShareWatchersChanged,
    setParticipantVideoHidden,
    onVoiceConnStateChanged,
    onActiveSpeakersChanged,
    onParticipantMuteChanged,
    onVideoTracksChanged,
    onCallCodecsChanged,
    onCallEncryptionChanged,
    switchCallVideoCodec,
    onVoiceCallError,
    onVoiceNotice,
    onCallMicUnavailable,
    onVoicePlaybackBlockedChanged,
    resumeVoicePlayback,
    getActiveVoiceRoomId,
    joinVoiceCall,
    leaveVoiceCall,
    setMicMuted,
    setMicClosedAtJoin,
    setMicGateOpen,
    setMicGateOpenAtJoin,
    setVoicePlaybackMuted,
    setVoiceOutputDevice,
    setVoiceOutputVolume,
    setVoiceNormalization,
    setSoundboardNormalization,
    setShareVocalCut,
    setVoiceInputDevice,
    setScreenShareEnabled,
    changeScreenShareSource,
    setScreenShareQuality,
    applyScreenShareCaptureSettings,
    startFileShare,
    stopFileShare,
    setCameraEnabled,
    setVideoInputDevice,
    setVoiceCaptureConstraints,
    getRemoteAudioStreams,
    clearStaleOwnCallMemberships,
    connectHiddenRoom,
    hiddenSlotTokens,
    NoRelayError,
    ownSfuTarget,
} from "./livekitCall";
export type { CallCodecState, CallEncryptionState } from "./livekitCall";

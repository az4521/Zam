/**
 * The LiveKit side of MatrixRTC voice/video calls: joining and leaving, the
 * SFU connections, local mic/camera/screen-share tracks, remote audio
 * playback and per-participant volume, device switching, and the subscriber
 * hooks the call UI binds to.
 *
 * Split out of `client.ts`, which keeps the MatrixRTC membership side (who is
 * in which call, call summaries) and re-exports this module's API. Reads the
 * client through the runtime slot, like `media.ts`.
 */
import { tForPlatform } from "$lib/i18n/appText";
import { t } from "$lib/i18n";
import {
    ClientEvent,
    ClientPrefix,
    EventType,
    Method,
    type MatrixClient,
    type MatrixEvent,
    type ReceivedToDeviceMessage,
    type Room,
} from "matrix-js-sdk";
import { waitForRoomArrival } from "$lib/utils/roomArrival";
import type * as LivekitClient from "livekit-client";
import {
    createShareCropProcessor,
    SHARE_CROP_PROCESSOR,
    type ShareCropProcessor,
} from "./call/shareCrop";
import {
    attachToE2EEWorker,
    createNativeShareProcessor,
    createNativeShareSource,
    createSubstitutionWorker,
    detachFromE2EEWorker,
    dropQueuedTransform,
    NATIVE_SHARE_PROCESSOR,
    nativeShareSupported,
    publisherConnection,
    queueSenderTransform,
    registerNativePreview,
    reportSizeFrom,
    senderHasTransform,
    sendTrackSize,
    type NativeShareCommand,
    type NativeShareInfo,
    type NativeShareProcessor,
    type NativeShareSource,
} from "./call/nativeShare";
import { nativeShareSize } from "$lib/utils/nativeShareSubstitute";
import { nativeShareStartWaitMs } from "$lib/utils/nativeShareWait";
import {
    startAndroidScreenShare,
    stopAndroidScreenShare,
} from "$lib/androidScreenShare";
import { androidShare } from "$lib/stores/androidScreenShare.svelte";
import {
    androidRoomCanShare,
    androidShareEnv,
} from "$lib/utils/androidScreenShare";
import {
    nativeBitrateChanged,
    nativeBitrateTarget,
    UplinkCeiling,
    nativeSenderBitrate,
} from "$lib/utils/nativeShareBitrate";
import { shareEncoderSteps } from "$lib/utils/shareCrop";
import {
    livekitRoomKey,
    memberIdentity,
    rememberRtcMembers,
} from "$lib/utils/rtcIdentity";
import { matrixClient } from "./runtime";
import {
    getDirectRoomIds,
    getMemberName,
    getRoomCallMemberships,
    getRoomPowerLevels,
    getUserPowerRank,
    onDecryptedTimelineEvent,
    onTimelineEvent,
    stickyEventsAdvertised,
} from "./client";
import {
    CALL_KICK_EVENT_TYPE,
    callMembershipRemovedBy,
    canDisconnectFromVoice,
    isDeviceCallMemberStateKey,
    isLiveCallKick,
    parseCallKickContent,
} from "$lib/utils/callKick";
import {
    clearCallKicks,
    isCallDeviceKicked,
    recordCallKick,
} from "$lib/utils/callKickRegistry";
import { voiceCallState } from "$lib/stores/voiceCall.svelte";
import {
    ensureFreshWebrtcRealm,
    markWebrtcRealmStale,
    onWebrtcRealm,
    webrtcRealmStale,
    webrtcWindow,
} from "./webrtcRealm";
import { requestMeshConsent } from "$lib/stores/meshConsent.svelte";
import {
    dismissToast,
    showToast,
    type ToastAction,
} from "$lib/stores/toasts.svelte";
import {
    callEndedMembershipMessage,
    pickLivekitTransport,
    pickOwnLivekitTransport,
    remoteLivekitTargets,
    livekitTargetKey,
    memberPublishTransport,
    mutedIdentities,
    type LivekitTarget,
    isAdvertisedServiceUrl,
    livekitServiceUrls,
    sfuJwtUrl,
    sfuGetTokenUrl,
    isWsSfuUrl,
    getTokenUnsupported,
    screenShareCaptureResolution,
    homeserverFoci,
    urlOnlySfu,
    sameSfuUrl,
    ownLivekitMembership,
} from "$lib/utils/voiceCall";
import {
    screenShareEncodingFor,
    applyScreenShareEncoding,
    SHARE_LOW_LAYER_MAX_BPS,
    SHARE_LOW_LAYER_MAX_FPS,
} from "$lib/utils/screenShareEncoding";
import { baselineH264Answer } from "$lib/utils/h264Profile";
import {
    buildVideoTiles,
    type VideoPublicationInput,
    type VideoTileDescriptor,
    type VideoSource,
} from "$lib/utils/videoTiles";
import {
    voiceDeviceNotices,
    type VoiceInputKind,
} from "$lib/utils/voiceDeviceWatch";
import { voiceDenoiseSupported } from "$lib/audio/voiceDenoiser";
import { vocalCutMode, type VocalCutMode } from "$lib/utils/shareVocalCut";
import {
    effectiveVolume,
    needsBoost,
    withVolume,
    withShareVolume,
    withSoundVolume,
    withLocalMute,
    withDenoise,
    shouldDenoise,
    DENOISED_ATTRIBUTE,
    withShareMute,
    withVideoHidden,
    DEFAULT_PARTICIPANT_AUDIO,
    type AudioKind,
    type ParticipantAudio,
} from "$lib/utils/participantAudio";
import { runWithMediaTitle } from "$lib/utils/mediaTitle";
import { mxcToHttp } from "./media";
import {
    deleteCachedSound,
    getCachedSound,
    putCachedSound,
} from "./soundCache";
import { streamSound } from "./soundStream";
import {
    MAX_SOUND_BYTES,
    MAX_SOUND_SECONDS,
    SOUNDBOARD_TOPIC,
    createSenderLimiter,
    SOUND_START_TTL_MS,
    decodeSoundboardMessage,
    encodeSoundboardMessage,
    soundGain,
    type Sound,
} from "$lib/utils/soundboard";
import {
    settingsState,
    uploadOverride,
    setAudioInputDeviceId,
    setVideoInputDeviceId,
    setCallVideoCodec,
    setBlockedDecodeCodecs,
} from "$lib/stores/settings.svelte";
import { lazyModule } from "$lib/utils/lazyModule";
import {
    CongestionCap,
    RedundancyController,
} from "$lib/utils/audioRedundancy";
import { deadTransceivers } from "$lib/utils/deadTransceivers";
import { ShareLayerHold } from "$lib/utils/shareLayerHold";
import { ShareLayerMemory } from "$lib/utils/shareLayerMemory";
import {
    SHARE_HEALTH_TOPIC,
    ShareCapMemory,
    ShareRateCap,
    decodeShareHealth,
    encodeShareHealth,
    shareHealthBetween,
    type InboundShareCounters,
} from "$lib/utils/shareViewerFeedback";
import { ZAM_REDUNDANCY } from "$lib/audio/redundancy/protocol";
import {
    AUDIO_LOSS_TOPIC,
    ReportedLoss,
    decodeLossReport,
    encodeLossReport,
    nextLossReport,
} from "$lib/utils/audioLossReport";
import {
    availableOutgoingBitrate,
    localRouteKey,
    outgoingAudioRtt,
    outgoingVideoLoss,
    summarizeTransport,
    type TransportSummary,
    type RawStat,
    type StreamOwner,
    type VideoTrackDebug,
} from "$lib/utils/callStats";
import {
    isAutoBitrate,
    shareBitrateCap,
    shareStartBitrate,
} from "$lib/utils/screenShareBitrate";
import { UplinkTracker } from "$lib/utils/uplinkTracker";
import { UplinkMemory } from "$lib/utils/uplinkMemory";
import { adjustedMaxbr, copyStartHints } from "$lib/utils/callStartHint";
import { onPhone } from "$lib/utils/mobileNative";
import {
    codecsFromMimeTypes,
    codecFromMime,
    backupCodecFor,
    isBlockedMime,
    isDecodeStall,
    isMandatoryCodec,
    withoutBlocked,
    VIDEO_CODEC_LABELS,
    planCodecs,
    hevcFitsShare,
    DECODE_ATTRIBUTE,
    encodeDecodeAttribute,
    parseDecodeAttribute,
    type VideoCodec,
} from "$lib/utils/videoCodecs";
import {
    SilentDevices,
    WATCHING_ATTRIBUTE,
    buildWatchingMap,
    encodeWatchingAttribute,
    type WatchingMap,
} from "$lib/utils/shareWatchers";
import {
    LATTICE_WATCHING_TYPE,
    LatticeAnnouncer,
    LatticeWatchers,
    decodeLatticeWatching,
    deviceIdentity,
    encodeLatticeWatching,
    shareNumberOfTrack,
    type CallDevice,
} from "$lib/utils/latticeWatching";
import {
    PEER_ATTRIBUTES_TOPIC,
    PeerAttributeBook,
    decodePeerAttributes,
    encodePeerAttributes,
    peerAttribute,
    type AttributeRecord,
} from "$lib/utils/peerAttributes";
import {
    clearLiveUploadEstimate,
    noteUploadEstimate,
    uploadEstimate,
} from "$lib/stores/uploadEstimate.svelte";
import {
    createCallAudioGraph,
    type CallAudioGraph,
} from "$lib/audio/callAudioGraph";
import {
    createMicProcessor,
    PASSTHROUGH_CHAIN,
    type MicProcessor,
} from "$lib/audio/micProcessor";
import {
    captureFileShareStream,
    openFileShareElement,
    pickShareFile,
    playFileShare,
    releaseFileShareElement,
    waitForFileShareReady,
} from "$lib/stores/fileShare.svelte";
import { fileShareMaxBitrate } from "$lib/utils/fileShareBitrate";
import { showErrorToast } from "$lib/stores/toasts.svelte";
import { deepFilterSupported } from "$lib/audio/deepFilter";
import { contextNeedsResume } from "$lib/audio/keepContextRunning";
import { prepareDenoiser } from "$lib/audio/prepareDenoiser";
import { webnnActive } from "$lib/audio/webnnAccess";
import { gameRunning, onGameRunningChange } from "$lib/stores/runningGames";
import { acquireVoiceFilters } from "$lib/audio/voiceFilterLifetime";
import type { MicGainMode } from "$lib/utils/micGainMode";
import {
    noiseSuppressionUsesGpu,
    stepDownNoiseMode,
    type DenoiseBackend,
    type NoiseSuppressionMode,
} from "$lib/utils/noiseSuppressionMode";
import {
    planMicProcessing,
    type MicProcessingPlan,
    type MicTuning,
} from "$lib/utils/micProcessing";
import { matrixErrorMessage } from "$lib/utils/knock";
import {
    micNeedsRecovery,
    MIC_RECOVERY_DELAYS_MS,
} from "$lib/utils/micRecovery";
import { shouldRingPeers } from "$lib/utils/callNotify";
import {
    configureNativeShare,
    discardNativeSharePort,
    nativeShareAvailable,
    takeNativeSharePort,
    nativeStartsBeforeGrant,
    relaunchNativeShare,
    pickerOffersShareAudio,
    isMacDesktop,
    takeShareAudio,
    cancelShareAudioWait,
    releaseShareAudio,
    stopShareAudioCapture,
    type NativeSharePort,
    type ShareAudioResult,
} from "$lib/desktopScreenShare";
import {
    openShareAudioTrack,
    type ShareAudioTrack,
} from "$lib/audio/shareAudioTrack";
import {
    bindPluginCallHost,
    handlePluginCallData,
    pluginDataTrackPublished,
    pluginDataTrackUnpublished,
    pluginDataTracksRoomGone,
    scanPluginDataTracks,
} from "./callPluginData";
import type {
    AttachableTrack,
    CallTransport,
    CallTransportListener,
    RemoteParticipantView,
} from "./call/transport";
import {
    livekitTransport,
    type LivekitCallTransport,
} from "./call/livekitTransport";
import {
    livekitLocalPublisher,
    meshLocalMedia,
    standaloneLocalPublisher,
    type LocalPublisher,
} from "./call/localPublisher";
import {
    FullMeshTransport,
    meshIdentity,
    type MeshMember,
} from "./call/fullMesh/meshTransport";
import {
    joinUsesMesh,
    lacksIceServers,
    meshConsentServers,
    meshIceConfig,
    meshSenderDeviceMatches,
    meshTransportOf,
    ownMeshTransport,
    receivesOverMesh,
    type TurnCredentials,
} from "./call/fullMesh/meshPolicy";
import { advertiseMeshSubscribe } from "./call/fullMesh/sdkMembership";
import {
    onPluginTransportsChange,
    ownPluginTransport,
    pickedPluginTransport,
    registeredPluginTransports,
    PluginTransportInstance,
    type PluginTransportMember,
    type RegisteredTransport,
} from "./call/pluginTransport";
import type { MeshLocalMedia } from "./call/fullMesh/connection";
import { proxyBridge } from "$lib/proxyBridge";
import { serverName } from "$lib/utils/joinConsent";

type LivekitModule = typeof import("livekit-client");
type LivekitRoom = LivekitClient.Room;
type RemoteTrack = LivekitClient.RemoteTrack;
type RemoteTrackPublication = LivekitClient.RemoteTrackPublication;
type RemoteParticipant = LivekitClient.RemoteParticipant;
type LocalParticipant = LivekitClient.LocalParticipant;
type TrackPublication = LivekitClient.TrackPublication;
type Track = LivekitClient.Track;

/** livekit-client is ~half a megabyte of WebRTC that a text-only session
 *  never touches. It is fetched when a call starts; every value use in
 *  this file is inside the call region, and the loaded namespace is
 *  carried on ActiveVoiceCall so those uses cannot outrun the fetch. */
const livekit = lazyModule<LivekitModule>(() => import("livekit-client"));

interface ActiveVoiceCall {
    roomId: string;
    session: ReturnType<MatrixClient["matrixRTC"]["getRoomSession"]>;
    /** Where we publish: our own homeserver's SFU (multi-SFU). Null when
     *  our homeserver advertises none: then we publish on full mesh. */
    lkRoom: LivekitRoom | null;
    /** Our microphone, camera and screen share, whichever transport sends
     *  them (call/localPublisher.ts). */
    local: LocalPublisher;
    /** Direct connections (MSC4575): to members who publish only on full
     *  mesh, and, when we have no SFU, to everyone who receives us. */
    mesh: FullMeshTransport;
    /** Whether the user accepted that peer-to-peer connections show their
     *  IP address to the people at the other end. */
    meshConsent: boolean;
    /** Members we'd receive over the mesh but haven't asked the user about
     *  yet, so the prompt shows once per newcomer. */
    meshAsked: Set<string>;
    /** Each LiveKit connection as a CallTransport. */
    lkTransports: Map<LivekitRoom, LivekitCallTransport>;
    /** Plugin transports in use (zam.call.registerTransport), by
     *  registry key. */
    pluginTransports: Map<string, PluginTransportInstance>;
    /** The plugin transport we publish on, instead of an SFU or the mesh. */
    pluginPublish: RegisteredTransport | null;
    /** Our media as the plugin transport we publish on sends it. */
    pluginLocal: MeshLocalMedia | null;
    /** Plugin transports the user agreed to for this call, and those
     *  already asked about. */
    pluginAllowed: Set<string>;
    pluginAsked: Set<string>;
    publishKey: string;
    /** Multi-SFU: listen-only connections to the SFUs other members publish
     *  on, keyed by livekitTargetKey. lk-jwt-service only lets a homeserver's
     *  own users publish on its SFU, so everyone publishes at home and
     *  listens everywhere else. */
    remotes: Map<string, LivekitRoom>;
    /** Keys with a connect in flight, so a burst of membership changes
     *  doesn't open the same SFU twice. */
    remotesConnecting: Set<string>;
    /** SFUs we already told the user we couldn't reach (once per call). */
    remoteFailuresNotified: Set<string>;
    /** Active speakers per connection; the UI gets their union. */
    speakersByRoom: Map<CallTransport, string[]>;
    onMembershipsChanged: () => void;
    /** The loaded livekit-client namespace. Held here rather than read from
     *  a module global so the synchronous helpers below cannot reach for a
     *  Track enum before the chunk exists — an ActiveVoiceCall can only be
     *  constructed after the await. */
    lk: LivekitModule;
    audioEls: Set<HTMLAudioElement>;
    /** identity ("@user:server:DEVICE") → that publication's elements, so a
     *  per-user volume can be applied without disturbing anyone else. */
    elsByIdentity: Map<string, Set<HTMLAudioElement>>;
    /** Each subscribed audio track's element. Not `track.detach()`: LiveKit
     *  detaches before it emits TrackUnsubscribed, so that returns nothing
     *  there. */
    elByTrack: Map<AttachableTrack, HTMLAudioElement>;
    /** Web Audio path for boosted (>100%) and normalized users, built on
     *  first need. `false` once building failed: stay on plain elements. */
    audioGraph: CallAudioGraph | null | false;
    onMmError: (err: unknown) => void;
    onMyMembership: (room: Room, membership: string) => void;
    /** Watches our own call membership state for a moderator emptying it. */
    onMemberState: (event: MatrixEvent) => void;
    /** Our membership state events as they stood at join: a removal that is
     *  already there (an earlier kick) is not one of this call. */
    memberStateAtJoin: Set<string>;
    /** Remote SFUs that removed us (PARTICIPANT_REMOVED): not retried. */
    remotesRemoved: Set<string>;
    /** Remote SFUs that turned out to be a LiveKit room we are already in
     *  (one server reached by its lk-jwt-service and by its own URL), with
     *  the connection that covers them. */
    remotesCovered: Map<string, LivekitRoom>;
    /** What this device can send and decode (localVideoCodecs). */
    codecs: LocalVideoCodecs;
    /** End-to-end encryption, when the room is encrypted (setupCallE2EE). */
    e2ee: CallE2EE | null;
    /** identity -> media from them that failed to decrypt (debug panel). */
    decryptErrors: Map<string, number>;
    /** Undo for what the call attached outside its own objects (page
     *  listeners for mic recovery); run when the call leaves. */
    cleanups: Array<() => void>;
}

/** The SFU URL each connection was opened to (debug panel). */
const sfuUrlOf = new WeakMap<LivekitRoom, string>();
/** Which LiveKit room each connection is in (livekitRoomKey). */
const roomKeyOf = new WeakMap<LivekitRoom, string | null>();

let activeVoice: ActiveVoiceCall | null = null;

/** The call's lease on the voice filters (audio/voiceFilterLifetime): held
 *  from join until leave, so they stay loaded for the whole call. */
let callFilterLease: (() => void) | null = null;

/** Every LiveKit connection of a call: the publishing one first. */
function callLkRooms(call: ActiveVoiceCall): LivekitRoom[] {
    return [...(call.lkRoom ? [call.lkRoom] : []), ...call.remotes.values()];
}

/** Everything that carries the call's media: the SFUs and the mesh. */
function callTransports(call: ActiveVoiceCall): CallTransport[] {
    const out: CallTransport[] = [];
    for (const r of callLkRooms(call)) {
        const t = call.lkTransports.get(r);
        if (t) out.push(t);
    }
    out.push(call.mesh);
    out.push(...call.pluginTransports.values());
    return out;
}

/** Our own device, "@user:server:DEVICE". */
function ownDeviceIdentity(): string {
    const me = matrixClient?.getUserId();
    const device = matrixClient?.getDeviceId();
    return me && device ? `${me}:${device}` : "";
}

/** Everyone we receive, over any transport. Never ourselves: a second
 *  connection to the room we publish in shows us our own device. */
function callParticipants(call: ActiveVoiceCall): RemoteParticipantView[] {
    const own = ownDeviceIdentity();
    return callTransports(call)
        .flatMap((t) => t.participants())
        .filter((p) => p.identity !== own);
}

/** The participants of `room` that are this device ("@user:server:DEVICE"):
 *  two when it also listens there under its other kind of identity. */
function remotesNamed(room: LivekitRoom, identity: string) {
    return [...room.remoteParticipants.values()].filter(
        (p) => memberIdentity(p.identity) === identity,
    );
}

/** Learn who the call's members are on LiveKit (utils/rtcIdentity). What was
 *  filed under a hash before its membership arrived moves to its device. */
function rememberCallMembers(call: ActiveVoiceCall): void {
    const slot = callSlot(call);
    const learned = rememberRtcMembers([
        {
            userId: matrixClient?.getUserId() ?? "",
            deviceId: matrixClient?.getDeviceId() ?? "",
            memberId: slot.memberId,
        },
        ...call.session.memberships.map((m) => ({
            userId: m.userId,
            deviceId: m.deviceId,
            memberId: m.memberId,
        })),
    ]);
    if (!learned) return;
    const own = ownDeviceIdentity();
    for (const [raw, els] of [...call.elsByIdentity]) {
        const identity = memberIdentity(raw);
        if (identity === raw) continue;
        call.elsByIdentity.delete(raw);
        if (identity === own) {
            for (const [track, el] of [...call.elByTrack])
                if (els.has(el)) detachRemoteAudio(call, track);
            continue;
        }
        const known = call.elsByIdentity.get(identity) ?? new Set();
        call.elsByIdentity.set(identity, known);
        for (const el of els) {
            known.add(el);
            applyElementVolume(el, identity);
        }
    }
    for (const [userId, audio] of participantAudio)
        if (audio.videoHidden) applyVideoHiddenForUser(userId, true);
    if (activeVoice !== call) return;
    for (const room of callLkRooms(call))
        for (const p of room.remoteParticipants.values()) {
            const identity = memberIdentity(p.identity);
            if (identity !== p.identity) notifyPeerConnected(identity);
        }
}

function notifyPeerConnected(identity: string): void {
    if (identity === ownDeviceIdentity()) return;
    const userId = userIdFromIdentity(identity);
    for (const cb of peerConnectedSubscribers) {
        try {
            cb(userId);
        } catch (err) {
            console.warn("[voice] peer connected listener failed", err);
        }
    }
}
// Monotonic token for joinVoiceCall: a newer join bumps it, and any older
// in-flight invocation bails out at its next staleness check instead of
// reconnecting a room it no longer owns.
let voiceJoinSeq = 0;
// Serialize screen-share quality changes so concurrent setScreenShareQuality
// calls don't interleave their getParameters/setParameters on the sender
// (WebRTC requires each setParameters to be preceded by a fresh getParameters
// with nothing else calling setParameters in between).
let screenShareQualityChain: Promise<void> = Promise.resolve();
/** The desktop app's per-application share audio, published beside the
 *  screen share (LiveKit only publishes audio getDisplayMedia returns). */
let shareAudio: {
    call: ActiveVoiceCall;
    track: LivekitClient.LocalAudioTrack;
    handle: ShareAudioTrack;
} | null = null;
/** A local file the sharer plays and publishes as their screen share
 *  (startFileShare). `gen` ties async steps to this run. */
let fileShareRun: {
    call: ActiveVoiceCall;
    video: LivekitClient.LocalVideoTrack;
    audio: LivekitClient.LocalAudioTrack | null;
    stream: MediaStream;
} | null = null;
/** Bumped by every start and stop; an async file share step that finds it
 *  moved on has been replaced or stopped. */
let fileShareGen = 0;
let voicePlaybackMuted = false;
// The mic state the user last asked for; consulted after connect so a mute
// toggled during the connect window isn't clobbered.
let desiredMicMuted = false;
/** Whether a new call should start with the mic closed (a system hold);
 *  registered by the voice call store. */
let micClosedAtJoin: () => boolean = () => false;
export function setMicClosedAtJoin(fn: () => boolean): void {
    micClosedAtJoin = fn;
}
/** Push to talk / push to mute: the mic stays published and unmuted and only
 *  sends silence while the gate is shut, so to everyone else it is someone
 *  who stopped talking, not someone who muted (a LiveKit mute is announced
 *  to the whole call, and their clients show it and play its sound). */
let micGateOpen = true;
let micGateOpenAtJoin: () => boolean = () => true;
export function setMicGateOpenAtJoin(fn: () => boolean): void {
    micGateOpenAtJoin = fn;
}
/** Open or shut the push-to-talk gate on the live call's mic. */
export function setMicGateOpen(open: boolean): void {
    micGateOpen = open;
    const call = activeVoice;
    if (!call) return;
    enforceMicGate(call);
    syncMicSending(
        call.local.getTrack(call.lk.Track.Source.Microphone),
        micSending(),
    );
}
/** Whether the mic should be sending sound now: not muted, gate open. */
function micSending(): boolean {
    return !desiredMicMuted && micGateOpen;
}

/** Mic tracks that re-apply the gate when LiveKit swaps what they send. */
const gateWatched = new WeakSet<object>();

/** Keep a shut gate shut on the call's mic. LiveKit re-applies its own mute
 *  when it restarts a track (device switch) or changes its processor, but
 *  knows nothing of the gate, so the new track would start out sending:
 *  re-applied on those events, and checked on every speaking poll besides. */
function enforceMicGate(call: ActiveVoiceCall): void {
    const track = call.local.getTrack(call.lk.Track.Source.Microphone);
    if (!track) return;
    if (!gateWatched.has(track)) {
        gateWatched.add(track);
        const resync = () => {
            if (activeVoice === call) syncMicSending(track, micSending());
        };
        track.on(call.lk.TrackEvent.Restarted, resync);
        track.on(call.lk.TrackEvent.TrackProcessorUpdate, resync);
        // LiveKit pauses the upstream once the raw mic has been muted for 5s
        // (iOS mutes it whenever the app is in the background) and resumes it
        // by sending the RAW track, which bypasses Zam's mic chain and the
        // push-to-talk gate. Put the chain's output back once it has.
        track.on(call.lk.TrackEvent.UpstreamResumed, () => {
            setTimeout(() => {
                if (activeVoice !== call) return;
                void restoreProcessedUpstream(track);
            }, UPSTREAM_RESTORE_DELAY_MS);
        });
        watchMicRecovery(call, track as LivekitClient.LocalAudioTrack);
    }
    if (!micGateOpen) syncMicSending(track, false);
}

/** Get the call's mic back when the OS took it. iOS hands the mic to another
 *  app or to dictation while the PWA is backgrounded: the track ends, or
 *  LiveKit mutes it after its own restart fails. LiveKit only retries on
 *  foreground when the track is not muted, so the mic stays muted for good.
 *  Zam's own mute intent (desiredMicMuted) decides what the user wants.
 *  The page listeners are undone when the call leaves (call.cleanups). */
function watchMicRecovery(
    call: ActiveVoiceCall,
    track: LivekitClient.LocalAudioTrack,
): void {
    let running = false;
    const scheduleRecovery = () => {
        if (running) return;
        running = true;
        void runMicRecovery(call, track).finally(() => {
            running = false;
        });
    };
    track.on(call.lk.TrackEvent.Ended, scheduleRecovery);
    // A mute the user asked for is not a loss. Zam sets desiredMicMuted
    // before it mutes the track (setMicMuted), so the event from its own mute
    // is skipped here. The check in runMicRecovery covers the rest.
    track.on(call.lk.TrackEvent.Muted, () => {
        if (!desiredMicMuted) scheduleRecovery();
    });
    const onResume = () => {
        if (document.visibilityState === "visible") scheduleRecovery();
    };
    if (typeof document !== "undefined") {
        document.addEventListener("visibilitychange", onResume);
        call.cleanups.push(() =>
            document.removeEventListener("visibilitychange", onResume),
        );
    }
    if (typeof window !== "undefined") {
        window.addEventListener("pageshow", onResume);
        window.addEventListener("focus", onResume);
        call.cleanups.push(() => {
            window.removeEventListener("pageshow", onResume);
            window.removeEventListener("focus", onResume);
        });
    }
}

/** Walk MIC_RECOVERY_DELAYS_MS, recovering the mic while it is still needed.
 *  Stops as soon as the call ends, the track is replaced, or nothing is
 *  needed any more. The first delay lets LiveKit's own foreground restart
 *  run first. */
async function runMicRecovery(
    call: ActiveVoiceCall,
    track: LivekitClient.LocalAudioTrack,
): Promise<void> {
    const source = call.lk.Track.Source.Microphone;
    const stillOurs = () =>
        activeVoice === call && call.local.getTrack(source) === track;
    const needed = () =>
        micNeedsRecovery({
            wantSending: !desiredMicMuted,
            lkMuted: track.isMuted,
            readyState: track.mediaStreamTrack.readyState,
            trackMuted: track.mediaStreamTrack.muted,
            visible: document.visibilityState === "visible",
        });
    for (const delay of MIC_RECOVERY_DELAYS_MS) {
        await new Promise((r) => setTimeout(r, delay));
        if (!stillOurs() || !needed()) return;
        try {
            await recoverMicTrack(call, track);
        } catch (err) {
            console.warn("Mic recovery attempt failed:", err);
        }
    }
    if (stillOurs() && needed()) {
        console.warn("Mic recovery gave up; the microphone is still muted.");
        notifyVoiceNotice(t("client.micLostAfterBackground"));
    }
}

/** One recovery attempt: re-open the raw mic if the OS ended or holds it,
 *  then unmute LiveKit's mute unless the user wants it muted. */
async function recoverMicTrack(
    call: ActiveVoiceCall,
    track: LivekitClient.LocalAudioTrack,
): Promise<void> {
    const raw = track.mediaStreamTrack;
    if (raw.readyState !== "live" || raw.muted)
        await restartMicTrack(call, track);
    if (track.isMuted && !desiredMicMuted) await track.unmute();
    syncMicSending(track, micSending());
}

/** The device a local track captures. With a processor on it, the track's
 *  `mediaStreamTrack` is the processor's output instead, whose device id
 *  ("WebAudio-...") opens nothing. */
async function capturedDeviceId(
    track: LivekitClient.LocalTrack,
): Promise<string | undefined> {
    return (await track.getDeviceId(false)) || undefined;
}

/** Re-open the mic on the device it was using, falling back to the system
 *  default. Constraints come from the call's audioCaptureDefaults, which
 *  setVoiceCaptureConstraints keeps current. */
async function restartMicTrack(
    call: ActiveVoiceCall,
    track: LivekitClient.LocalAudioTrack,
): Promise<void> {
    const defaults = call.local.options.audioCaptureDefaults ?? {};
    const current = await capturedDeviceId(track);
    const exact = current ?? settingsState.audioInputDeviceId ?? undefined;
    // Exact first, as in setVoiceCaptureConstraints; then the default device.
    const attempts = exact ? [{ exact }, "default"] : ["default"];
    let failure: unknown = null;
    for (const deviceId of attempts) {
        try {
            await track.restartTrack({
                ...defaults,
                voiceIsolation: false,
                deviceId,
            });
            return;
        } catch (err) {
            console.warn(
                "Mic recovery restart failed (deviceId %o):",
                deviceId,
                err,
            );
            failure = err;
        }
    }
    throw failure;
}
// Whether the user currently wants the camera on. Intent, not LiveKit state:
// turning the camera off only MUTES the publication, so "is a camera track
// published" cannot answer this — see ensureVoiceDeviceWatch.
let desiredCameraOn = false;

// Output routing/volume for every tracked <audio> element. Captured from
// settings at join (account switches reload the page and re-read).
let voiceOutputDeviceId: string | null = null;
let voiceOutputVolume = 1;
// Incoming-voice normalization; captured at join like the above.
let voiceNormalize = false;
// Soundboard clip normalization; separate switch, captured the same way.
let soundNormalize = true;
// Vocal cut on screen-share sound (utils/shareVocalCut); captured at join.
let shareVocalCut: VocalCutMode = "off";

// Per-user local audio (slider + local mute), keyed by userId — one entry per
// human, applied to every device they are joined from. Primed from persisted
// settings at init and kept here so a track that subscribes later (a late
// joiner, or a reconnect re-subscribing everything) gets the right level.
let participantAudio = new Map<string, ParticipantAudio>();
/** Whether an element plays someone's voice or the sound of their share, so
 *  each follows its own slider. */
const elKind = new WeakMap<HTMLAudioElement, AudioKind>();

/** "@user:server:DEVICE" → "@user:server". Device ids never contain ":". */
function userIdFromIdentity(identity: string): string {
    return identity.slice(0, identity.lastIndexOf(":"));
}

// Whether the filters on other people's voices are off because this device was
// too slow for them (stopIncomingDenoise). For the life of the page; the saved
// switches per person stay as they are.
let incomingDenoiseOff = false;

/** Re-apply every voice's level and filter. */
function applyVoiceVolumes(call: ActiveVoiceCall): void {
    for (const [identity, els] of call.elsByIdentity)
        for (const el of els)
            if (elKind.get(el) === "voice") applyElementVolume(el, identity);
}

/** Take the filters off other people's voices: this device can't keep up with
 *  them. They go before our own mic's filter does, so its clock starts over. */
function stopIncomingDenoise(call: ActiveVoiceCall): void {
    if (activeVoice !== call || incomingDenoiseOff) return;
    console.warn("Noise suppression of others is too slow here: off");
    incomingDenoiseOff = true;
    applyVoiceVolumes(call);
    micWithProcessor(call).processor?.resetClock();
}

function ensureAudioGraph(call: ActiveVoiceCall): CallAudioGraph | null {
    if (call.audioGraph === null) {
        call.audioGraph =
            createCallAudioGraph({
                sinkId: voiceOutputDeviceId,
                muted: voicePlaybackMuted,
                normalize: voiceNormalize,
                normalizeSounds: soundNormalize,
                onSuspendedChange: () => refreshPlaybackBlocked(call),
                onDenoiseBehind: () => stopIncomingDenoise(call),
            }) ?? false;
        if (call.audioGraph) call.audioGraph.setVocalCutMode(shareVocalCut);
    }
    return call.audioGraph || null;
}

/** In speaking mode the graph listens to every remote voice to know when
 *  someone talks, but only while some share sound or soundboard clip carries
 *  the cut. */
function syncVoiceTaps(call: ActiveVoiceCall): void {
    const graph = call.audioGraph || null;
    if (!graph) return;
    if (shareVocalCut !== "speaking" || !graph.hasVocalCut) {
        graph.unwatchVoices();
        return;
    }
    for (const el of call.audioEls)
        if (elKind.get(el) === "voice") graph.watchVoice(el);
}

/** Apply a user's level to one of their elements. Up to 100% (and without
 *  normalization) the element's own volume does it; past that the element
 *  is routed through the Web Audio graph and muted, and stays routed for
 *  its lifetime so dragging across 100% doesn't hop paths. Where Web Audio
 *  is unavailable the level is capped at 100%. */
function applyElementVolume(el: HTMLAudioElement, identity: string): void {
    const call = activeVoice;
    const kind = elKind.get(el) ?? "voice";
    // A share the user stopped watching goes quiet with its picture.
    const gain =
        kind === "share" && call && isShareUnwatched(call, identity)
            ? 0
            : effectiveVolume(
                  voiceOutputVolume,
                  participantAudio.get(userIdFromIdentity(identity)),
                  kind,
              );
    let graph = call?.audioGraph || null;
    // Share sound with the vocal cut on goes through the graph's filters.
    const cut = kind === "share" && shareVocalCut !== "off";
    const denoise =
        kind === "voice" &&
        !!call &&
        !incomingDenoiseOff &&
        voiceDenoiseSupported() &&
        shouldDenoise(
            participantAudio.get(userIdFromIdentity(identity)),
            denoisedAttribute(call, identity),
        );
    if (
        call &&
        !graph?.has(el) &&
        (voiceNormalize || cut || denoise || needsBoost(gain))
    ) {
        graph = ensureAudioGraph(call);
        if (
            graph?.route(el, userIdFromIdentity(identity), {
                vocalCut: kind === "share",
            })
        )
            refreshPlaybackBlocked(call);
    }
    if (graph?.has(el)) {
        graph.setGain(el, gain);
        graph.setDenoise(el, denoise);
        el.muted = true;
    } else {
        el.volume = Math.min(1, gain);
        el.muted = voicePlaybackMuted;
    }
}

function applyVolumeForUser(userId: string): void {
    if (!activeVoice) return;
    for (const [identity, els] of activeVoice.elsByIdentity) {
        if (userIdFromIdentity(identity) !== userId) continue;
        for (const el of els) applyElementVolume(el, identity);
    }
}

/** Seed persisted per-user levels before any call starts. */
export function primeParticipantAudio(
    map: Map<string, ParticipantAudio>,
): void {
    participantAudio = new Map(map);
}

export function setParticipantVolume(userId: string, volume: number): void {
    const current = participantAudio.get(userId) ?? DEFAULT_PARTICIPANT_AUDIO;
    participantAudio.set(userId, withVolume(current, volume));
    applyVolumeForUser(userId);
}

export function setParticipantShareVolume(
    userId: string,
    volume: number,
): void {
    const current = participantAudio.get(userId) ?? DEFAULT_PARTICIPANT_AUDIO;
    participantAudio.set(userId, withShareVolume(current, volume));
    applyVolumeForUser(userId);
}

/** Whether this user is sharing the sound of a screen or application right
 *  now, which is what makes a second volume slider worth showing. */
export function participantHasShareAudio(userId: string): boolean {
    if (!activeVoice) return false;
    return callParticipants(activeVoice).some(
        (p) =>
            userIdFromIdentity(p.identity) === userId &&
            p.tracks.some((t) => t.source === "screen_share_audio"),
    );
}

export function setParticipantLocalMute(userId: string, muted: boolean): void {
    const current = participantAudio.get(userId) ?? DEFAULT_PARTICIPANT_AUDIO;
    participantAudio.set(userId, withLocalMute(current, muted));
    applyVolumeForUser(userId);
}

/** Run noise suppression on someone's voice here, unless they already do.
 *  Asking for it gives all the filters a new chance where they were too slow. */
export function setParticipantDenoise(userId: string, denoise: boolean): void {
    const current = participantAudio.get(userId) ?? DEFAULT_PARTICIPANT_AUDIO;
    participantAudio.set(userId, withDenoise(current, denoise));
    if (denoise && incomingDenoiseOff) {
        incomingDenoiseOff = false;
        if (activeVoice) applyVoiceVolumes(activeVoice);
        return;
    }
    applyVolumeForUser(userId);
}

/** What `identity` said about filtering its own mic (DENOISED_ATTRIBUTE). */
function denoisedAttribute(
    call: ActiveVoiceCall,
    identity: string,
): string | undefined {
    return callAttribute(
        call,
        { identity, attributes: {} },
        DENOISED_ATTRIBUTE,
    );
}

/** Whether every device this user is heard from filters its own mic, so
 *  filtering them here would do nothing. */
export function participantFiltersOwnNoise(userId: string): boolean {
    const call = activeVoice;
    if (!call) return false;
    const ids = [...call.elsByIdentity]
        .filter(
            ([id, els]) =>
                userIdFromIdentity(id) === userId &&
                [...els].some((el) => elKind.get(el) === "voice"),
        )
        .map(([id]) => id);
    return (
        ids.length > 0 && ids.every((id) => denoisedAttribute(call, id) === "1")
    );
}

/** Mute just the sound of their screen or application share. */
export function setParticipantShareMute(
    userId: string,
    shareMuted: boolean,
): void {
    const current = participantAudio.get(userId) ?? DEFAULT_PARTICIPANT_AUDIO;
    participantAudio.set(userId, withShareMute(current, shareMuted));
    applyVolumeForUser(userId);
}

// Screen shares the user chose to watch, by identity. Opt-in: a remote share
// starts unwatched (paused and silent) until Watch is clicked. Per call and
// never saved: the next call starts with nothing watched.
const watchedShares = new WeakMap<ActiveVoiceCall, Set<string>>();

function isShareUnwatched(call: ActiveVoiceCall, identity: string): boolean {
    return watchedShares.get(call)?.has(identity) !== true;
}

function watchedShareIds(call: ActiveVoiceCall): string[] {
    return [...(watchedShares.get(call) ?? [])];
}

/** Stop or start watching someone's screen share: stops its video arriving
 *  and silences its sound, while the tile stays to start watching again. */
export function setShareWatched(identity: string, watched: boolean): void {
    const call = activeVoice;
    if (!call) return;
    let set = watchedShares.get(call);
    if (!set) watchedShares.set(call, (set = new Set()));
    if (watched) set.add(identity);
    else set.delete(identity);
    for (const p of callParticipants(call)) {
        if (p.identity !== identity) continue;
        for (const track of p.tracks)
            if (track.source === "screen_share") track.setEnabled(watched);
    }
    for (const lkRoom of callLkRooms(call)) {
        for (const pub of remotesNamed(lkRoom, identity).flatMap((p) => [
            ...p.videoTrackPublications.values(),
        ])) {
            if (pub.source !== call.lk.Track.Source.ScreenShare) continue;
            layerHolds.delete(pub);
            shareLayerMemories
                .get(call)
                ?.forget(`${identity}\u0000${String(pub.source)}`);
            if (watched) pub.setVideoQuality(call.lk.VideoQuality.HIGH);
        }
    }
    for (const el of call.elsByIdentity.get(identity) ?? [])
        applyElementVolume(el, identity);
    notifyCallVideo(call);
    announceWatching(call);
    notifyCallWatchers(call);
}

// The last `zam.watching` value we set in each LiveKit room, so an unchanged
// list is not re-sent. Keyed by the room object, so a room that reconnected
// or was rebuilt (a new object) always gets its value again.
const watchingSent = new WeakMap<LivekitRoom, string>();

/** Tell the call which shares we watch (mesh viewers are not reported).
 *  Sends only when the value changes. */
function announceWatching(call: ActiveVoiceCall): void {
    latticeWatching.get(call)?.announcer.update();
    if (activeVoice !== call || !call.lkRoom) return;
    announceWatchingTo(call, call.lkRoom);
}

function announceWatchingTo(call: ActiveVoiceCall, room: LivekitRoom): void {
    if (activeVoice !== call || room !== call.lkRoom) return;
    const value = encodeWatchingAttribute(watchedShareIds(call));
    if (watchingSent.get(room) === value) return;
    watchingSent.set(room, value);
    announceAttributes(room, { [WATCHING_ATTRIBUTE]: value });
}

// What we told each LiveKit room about ourselves (utils/peerAttributes), and
// what each room's participants told us. Keyed by the room object, so a
// rebuilt room starts clean.
const ownAttributes = new WeakMap<LivekitRoom, AttributeRecord>();
const peerAttributeBooks = new WeakMap<LivekitRoom, PeerAttributeBook>();

function peerBook(room: LivekitRoom): PeerAttributeBook {
    let book = peerAttributeBooks.get(room);
    if (!book) peerAttributeBooks.set(room, (book = new PeerAttributeBook()));
    return book;
}

/** Send our whole record to the room, or to just `to`. Only on our own SFU:
 *  on another homeserver's we are listen-only (no publishing, data
 *  included). Everyone in the call also listens on ours, so it reaches
 *  them all, and readers look across every connection (callAttribute). */
function sendOwnAttributes(room: LivekitRoom, to?: string): void {
    if (!activeVoice || room !== activeVoice.lkRoom) return;
    const own = ownAttributes.get(room);
    if (!own) return;
    void room.localParticipant
        .publishData(encodePeerAttributes(own), {
            reliable: true,
            topic: PEER_ATTRIBUTES_TOPIC,
            ...(to ? { destinationIdentities: [to] } : {}),
        })
        .catch((err: unknown) =>
            console.warn("Couldn't announce call attributes:", err),
        );
}

/** Tell everyone in `room` these values of ours. Sent as a data message
 *  (any caller may); also set as LiveKit attributes where the token allows
 *  it, for clients that only read those. */
function announceAttributes(room: LivekitRoom, attrs: AttributeRecord): void {
    if (!activeVoice || room !== activeVoice.lkRoom) return;
    ownAttributes.set(room, { ...ownAttributes.get(room), ...attrs });
    sendOwnAttributes(room);
    if (room.localParticipant.permissions?.canUpdateMetadata)
        void room.localParticipant.setAttributes(attrs).catch(() => {});
}

/** Tell the call whether our mic goes through a noise model. What is really
 *  running, not the setting: a model can fail or load late. Called on the
 *  speaking poll; sends only when it changes. */
function announceDenoised(call: ActiveVoiceCall): void {
    const room = call.lkRoom;
    if (!room || room.state !== call.lk.ConnectionState.Connected) return;
    const processor = (
        call.local.getTrack(call.lk.Track.Source.Microphone) as
            LivekitClient.LocalAudioTrack | undefined
    )?.getProcessor() as MicProcessor | undefined;
    const value =
        processor?.name === "zam-mic-processor" && processor.denoising
            ? "1"
            : "0";
    if ((ownAttributes.get(room)?.[DENOISED_ATTRIBUTE] ?? "0") === value)
        return;
    announceAttributes(room, { [DENOISED_ATTRIBUTE]: value });
}

/** A participant's value: what it sent on any connection of the call (it
 *  sends only on its own SFU, which may not be the one `p` came from), else
 *  its LiveKit attribute. */
function callAttribute(
    call: ActiveVoiceCall,
    p: { identity: string; attributes: Readonly<Record<string, string>> },
    key: string,
): string | undefined {
    for (const room of callLkRooms(call)) {
        for (const q of remotesNamed(room, memberIdentity(p.identity))) {
            const v = peerAttributeBooks.get(room)?.get(q.identity, key);
            if (v !== undefined) return v;
        }
    }
    return peerAttribute(undefined, p, key);
}

// Viewers on Lattice, which says who watches what in to-device messages
// instead of over the call (utils/latticeWatching).
const latticeWatching = new WeakMap<
    ActiveVoiceCall,
    { watchers: LatticeWatchers; announcer: LatticeAnnouncer }
>();

/** The other devices in the call, by membership. */
function otherCallDevices(call: ActiveVoiceCall): CallDevice[] {
    const me = matrixClient?.getUserId();
    const myDevice = matrixClient?.getDeviceId();
    return call.session.memberships
        .filter((m) => !(m.userId === me && m.deviceId === myDevice))
        .map((m) => ({ userId: m.userId, deviceId: m.deviceId }));
}

/** Whether `identity` tells us what it watches over the call, as Zam does. */
function announcesOverCall(call: ActiveVoiceCall, identity: string): boolean {
    return callLkRooms(call).some((room) =>
        remotesNamed(room, identity).some(
            (p) => callAttribute(call, p, WATCHING_ATTRIBUTE) !== undefined,
        ),
    );
}

/** The numbers of the shares `identity` runs; share 1 when none is known. */
function shareNumbersOf(call: ActiveVoiceCall, identity: string): number[] {
    const numbers = callLkRooms(call).flatMap((room) =>
        remotesNamed(room, identity)
            .flatMap((p) => [...p.videoTrackPublications.values()])
            .filter((pub) => pub.source === call.lk.Track.Source.ScreenShare)
            .map((pub) => shareNumberOfTrack(pub.trackName)),
    );
    return numbers.length > 0 ? numbers : [1];
}

/** Trade watching state with Lattice users for the length of the call. */
function startLatticeWatching(
    call: ActiveVoiceCall,
    client: MatrixClient,
): void {
    const deviceId = client.getDeviceId();
    const userId = client.getUserId();
    if (!client.getCrypto() || !deviceId || !userId) return;
    const live = () => activeVoice === call && matrixClient === client;
    const send = async (
        to: CallDevice[],
        content: ReturnType<typeof encodeLatticeWatching>,
    ) => {
        // In an unencrypted room nobody's devices are known until asked for.
        await client
            .getCrypto()
            ?.getUserDeviceInfo([...new Set(to.map((d) => d.userId))], true);
        if (!live()) return;
        await client.encryptAndSendToDevice(LATTICE_WATCHING_TYPE, to, {
            ...content,
        });
    };
    const watchers = new LatticeWatchers();
    const announcer = new LatticeAnnouncer({
        joined: () =>
            live() &&
            call.session.memberships.some(
                (m) => m.userId === userId && m.deviceId === deviceId,
            ),
        members: () => otherCallDevices(call),
        knowsZam: (d) => announcesOverCall(call, deviceIdentity(d)),
        content: () => {
            const watched = new Set(watchedShareIds(call));
            return encodeLatticeWatching(
                call.roomId,
                deviceId,
                otherCallDevices(call)
                    .filter((d) => watched.has(deviceIdentity(d)))
                    .map((d) => ({
                        ...d,
                        shares: shareNumbersOf(call, deviceIdentity(d)),
                    })),
            );
        },
        send: (to, content) =>
            void send(to, content).catch((err: unknown) =>
                console.warn("Couldn't tell Lattice what we watch:", err),
            ),
    });
    latticeWatching.set(call, { watchers, announcer });

    const onMembers = () => {
        if (!live()) return;
        watchers.setPresent(otherCallDevices(call).map(deviceIdentity));
        announcer.update();
        notifyCallWatchers(call);
    };
    const onToDevice = ({
        message,
        encryptionInfo,
    }: ReceivedToDeviceMessage) => {
        if (message.type !== LATTICE_WATCHING_TYPE || !live()) return;
        // Who watches is the sender, never what the content claims.
        if (!encryptionInfo || encryptionInfo.sender !== message.sender) return;
        const said = decodeLatticeWatching(message.content, call.roomId);
        if (!said) return;
        const from = encryptionInfo.senderDevice;
        if (from && from !== said.deviceId) return;
        watchers.receive(
            deviceIdentity({
                userId: message.sender,
                deviceId: said.deviceId,
            }),
            said.watching,
        );
        notifyCallWatchers(call);
    };
    call.session.on("memberships_changed" as never, onMembers as never);
    client.on(ClientEvent.ReceivedToDeviceMessage, onToDevice);
    call.cleanups.push(() => {
        announcer.stop();
        call.session.off("memberships_changed" as never, onMembers as never);
        client.off(ClientEvent.ReceivedToDeviceMessage, onToDevice);
    });
    onMembers();
}

/** Lattice users' watching lists, as buildWatchingMap takes them. Someone who
 *  also announces over the call is left out: that is the fresher word. */
function latticeSnapshots(call: ActiveVoiceCall) {
    const watchers = latticeWatching.get(call)?.watchers;
    if (!watchers) return [];
    return otherCallDevices(call).flatMap((d) => {
        const identity = deviceIdentity(d);
        const shares = watchers.watchedBy(identity);
        if (!shares || announcesOverCall(call, identity)) return [];
        return [{ identity, attribute: encodeWatchingAttribute(shares) }];
    });
}

// Devices whose app never says what it watches (Element Call, Element X).
// They receive every share, so they count as viewers of each.
const silentDevices = new WeakMap<ActiveVoiceCall, SilentDevices>();
let silentTimer: ReturnType<typeof setTimeout> | null = null;

/** The silent devices now; looks again when the next one's time is up. Only
 *  members connected to a call server count: nobody else is receiving. */
function readSilentDevices(call: ActiveVoiceCall): string[] {
    let devices = silentDevices.get(call);
    if (!devices) silentDevices.set(call, (devices = new SilentDevices()));
    const rooms = callLkRooms(call);
    devices.setConnected(
        otherCallDevices(call)
            .map(deviceIdentity)
            .filter((id) => rooms.some((r) => remotesNamed(r, id).length > 0)),
    );
    const { silent, nextInMs } = devices.read(
        (id) =>
            announcesOverCall(call, id) ||
            latticeWatching.get(call)?.watchers.watchedBy(id) !== undefined,
    );
    if (silentTimer) clearTimeout(silentTimer);
    silentTimer =
        nextInMs === null
            ? null
            : setTimeout(() => notifyCallWatchers(call), nextInMs);
    return silent;
}

type WatchersListener = (watching: WatchingMap, silent: string[]) => void;
const watchersSubscribers = new Set<WatchersListener>();

/** Fires with the current watching map, and the devices whose app never says
 *  what it watches, whenever either may have changed. */
export function onShareWatchersChanged(cb: WatchersListener): () => void {
    watchersSubscribers.add(cb);
    return () => watchersSubscribers.delete(cb);
}

function notifyCallWatchers(call: ActiveVoiceCall): void {
    if (activeVoice !== call) return;
    const rooms = callLkRooms(call).map((room) =>
        [...room.remoteParticipants.values()].map((p) => ({
            identity: memberIdentity(p.identity),
            attribute: callAttribute(call, p, WATCHING_ATTRIBUTE),
        })),
    );
    const ownIdentity = ownDeviceIdentity();
    const watching = buildWatchingMap(
        [...rooms, latticeSnapshots(call)],
        ownIdentity
            ? { identity: ownIdentity, shares: watchedShareIds(call) }
            : null,
    );
    const silent = readSilentDevices(call);
    for (const cb of watchersSubscribers) cb(watching, silent);
}

/** Whether our own screen share has system audio published (SFU or mesh). */
export function hasOwnShareAudio(): boolean {
    const call = activeVoice;
    if (!call) return false;
    return !!call.local.getTrack(call.lk.Track.Source.ScreenShareAudio);
}

/** Mute or unmute the sound of our own screen share, without ending it. */
export function setShareAudioMuted(muted: boolean): void {
    const call = activeVoice;
    if (!call) return;
    const track = call.local.getTrack(call.lk.Track.Source.ScreenShareAudio);
    if (!track) return;
    void (muted ? track.mute() : track.unmute()).catch((err: unknown) =>
        console.warn("Couldn't change the share audio:", err),
    );
}

export function setParticipantVideoHidden(
    userId: string,
    hidden: boolean,
): void {
    const current = participantAudio.get(userId) ?? DEFAULT_PARTICIPANT_AUDIO;
    participantAudio.set(userId, withVideoHidden(current, hidden));
    applyVideoHiddenForUser(userId, hidden);
}

function applyVideoHiddenForUser(userId: string, hidden: boolean): void {
    if (!activeVoice) return;
    for (const p of callParticipants(activeVoice)) {
        if (userIdFromIdentity(p.identity) !== userId) continue;
        for (const track of p.tracks)
            if (track.source === "camera") track.setEnabled(!hidden);
    }
}

function applyVoiceSink(el: HTMLAudioElement): void {
    const sinkEl = el as HTMLAudioElement & {
        setSinkId?: (id: string) => Promise<void>;
    };
    // "" selects the default sink; missing setSinkId (Android) → OS routes.
    void sinkEl.setSinkId?.(voiceOutputDeviceId ?? "").catch(() => {});
}

// Mid-call input unplug: on a track ending (livekit-client 2.20.1
// `handleTrackEnded`) LiveKit restarts the mic against `deviceId: "default"`,
// but restarts the camera against its existing NON-exact constraints — so the
// camera either lands on some other camera or fails and mutes. Hence the mic
// notice can promise a fallback and the camera notice cannot.
// One notice per kind per call.
// The devicechange listener is installed once and lives for the page: it bails
// when no call is active, so there is nothing to tear down.
let voiceDeviceWatchStarted = false;
let audioInputGoneNotified: ActiveVoiceCall | null = null;
let videoInputGoneNotified: ActiveVoiceCall | null = null;

const VOICE_DEVICE_NOTICE: Record<VoiceInputKind, string> = {
    audioinput: t("client.microphoneDisconnectedSwitchedToTheDefault"),
    videoinput: t("client.cameraDisconnected"),
};

/** The camera's REAL capture device, read off the live publication rather than
 *  `settingsState.videoInputDeviceId`: `setCameraEnabled` passes that id as a
 *  non-exact constraint, so the browser may have substituted another camera
 *  and warning about the saved one would be a phantom.
 *
 *  Deliberately NOT `isCameraEnabled`: that is `!isMuted`, and the unplug we
 *  are trying to report is exactly what makes LiveKit mute the track. The
 *  publication and its stopped MediaStreamTrack outlive that mute, which is
 *  what keeps the id readable — but it also means a non-null answer does NOT
 *  mean the camera is on, so callers gate on `desiredCameraOn` first.
 *
 *  Null when nothing was ever published, or if an engine ever stops reporting
 *  `deviceId` for a stopped track — both fail quiet (no notice). */
function activeCameraDeviceId(call: ActiveVoiceCall): string | null {
    const track = call.local.getTrack(
        call.lk.Track.Source.Camera,
    )?.mediaStreamTrack;
    return track?.getSettings().deviceId ?? null;
}

function ensureVoiceDeviceWatch(): void {
    if (voiceDeviceWatchStarted || !navigator.mediaDevices?.addEventListener)
        return;
    const onChange = async () => {
        const call = activeVoice;
        if (!call) return;
        // Snapshot before the await: LiveKit reacts to the same unplug, and
        // with a second camera present its restart succeeds onto that one —
        // reading afterwards would find a present device and stay silent.
        const cameraId = desiredCameraOn ? activeCameraDeviceId(call) : null;
        // null (not []) on failure: an empty list means "nothing is plugged
        // in", a rejection means "we do not know" — see voiceDeviceNotices.
        const devices = await navigator.mediaDevices
            .enumerateDevices()
            .catch(() => null);
        if (activeVoice !== call) return;
        const notices = voiceDeviceNotices({
            devices,
            audioInputId: settingsState.audioInputDeviceId,
            videoInputId: cameraId,
            audioNotified: audioInputGoneNotified === call,
            videoNotified: videoInputGoneNotified === call,
        });
        for (const kind of notices) {
            if (kind === "audioinput") audioInputGoneNotified = call;
            else videoInputGoneNotified = call;
            notifyVoiceNotice(VOICE_DEVICE_NOTICE[kind]);
        }
    };
    navigator.mediaDevices.addEventListener("devicechange", onChange);
    voiceDeviceWatchStarted = true;
}

type VoiceConnStateCb = (
    state: "connecting" | "connected" | "reconnecting" | null,
    roomId: string | null,
) => void;
const voiceConnStateSubscribers = new Set<VoiceConnStateCb>();
const activeSpeakerSubscribers = new Set<(memberIds: string[]) => void>();
const participantMuteSubscribers = new Set<
    (mutedIdentities: string[]) => void
>();

function notifyVoiceConnState(
    state: "connecting" | "connected" | "reconnecting" | null,
): void {
    const roomId = activeVoice?.roomId ?? null;
    for (const cb of voiceConnStateSubscribers) cb(state, roomId);
}

export function onVoiceConnStateChanged(cb: VoiceConnStateCb): () => void {
    voiceConnStateSubscribers.add(cb);
    return () => voiceConnStateSubscribers.delete(cb);
}

export function onActiveSpeakersChanged(
    cb: (memberIds: string[]) => void,
): () => void {
    activeSpeakerSubscribers.add(cb);
    return () => activeSpeakerSubscribers.delete(cb);
}

/**
 * Fires with every currently mic-muted remote identity whenever any of them
 * changes. Only meaningful for the call we are connected to — LiveKit reports
 * track mute state only for a room we have joined. Remote deafen is not
 * knowable and is never reported here.
 */
export function onParticipantMuteChanged(
    cb: (mutedIdentities: string[]) => void,
): () => void {
    participantMuteSubscribers.add(cb);
    return () => participantMuteSubscribers.delete(cb);
}

const videoTracksSubscribers = new Set<
    (tiles: VideoTileDescriptor[]) => void
>();

/** Fires with the current renderable video tiles (remote + local camera and
 *  screenshare) whenever any video track is added or removed. Emits [] on
 *  teardown. Only meaningful for the call we are connected to. */
export function onVideoTracksChanged(
    cb: (tiles: VideoTileDescriptor[]) => void,
): () => void {
    videoTracksSubscribers.add(cb);
    return () => videoTracksSubscribers.delete(cb);
}

/** Walk every connection's participants and collect subscribed video tracks
 *  as normalized inputs for buildVideoTiles(). Local tracks live on the
 *  publishing connection only. */
function currentVideoInputs(call: ActiveVoiceCall): VideoPublicationInput[] {
    const lk = call.lk;
    const out: VideoPublicationInput[] = [];
    const tileSource = (s: string): VideoSource | null =>
        s === "camera" ? "camera" : s === "screen_share" ? "screenshare" : null;
    for (const p of callParticipants(call))
        for (const view of p.tracks) {
            const source = tileSource(view.source);
            // A dead frame stays published in two ways: turning a camera off
            // MUTES its track (LiveKit unpublishes only screenshares), and a
            // stopped remote share can arrive as an SFU stream *pause* rather
            // than an unpublish. Either way skip it so the tile drops back to
            // the avatar / disappears instead of freezing on a black frame.
            // No track yet: not subscribed.
            // A share we stopped watching is paused by us, not by its
            // sharer: keep its tile so it can be watched again.
            const unwatched =
                source === "screenshare" && isShareUnwatched(call, p.identity);
            if (!source || !view.track || view.muted) continue;
            if (view.paused && !unwatched) continue;
            out.push({
                userId: userIdFromIdentity(p.identity),
                identity: p.identity,
                source,
                isLocal: false,
                track: view.track,
                ...(unwatched ? { unwatched: true } : {}),
            });
        }
    const ownIdentity = ownDeviceIdentity();
    const localTracks = call.local.tracks();
    for (const [source, r] of republishing)
        if (r.call === call && !localTracks.some((t) => t.source === source))
            localTracks.push(r.track);
    for (const track of localTracks) {
        if (track.kind !== lk.Track.Kind.Video || track.isMuted) continue;
        const source =
            track.source === lk.Track.Source.Camera
                ? "camera"
                : track.source === lk.Track.Source.ScreenShare
                  ? "screenshare"
                  : null;
        if (!source) continue;
        out.push({
            userId: userIdFromIdentity(ownIdentity),
            identity: ownIdentity,
            source,
            isLocal: true,
            track,
        });
    }
    return out;
}

const voiceErrorSubscribers = new Set<(message: string) => void>();

/** Fires when an established/joining call fails fatally (e.g. the server
 *  rejects our membership state event) and has been torn down. */
export function onVoiceCallError(cb: (message: string) => void): () => void {
    voiceErrorSubscribers.add(cb);
    return () => voiceErrorSubscribers.delete(cb);
}

const voiceNoticeSubscribers = new Set<(message: string) => void>();

/** Non-fatal call notices (device errors, silent mic): toast, no teardown.
 *  Kept separate from onVoiceCallError so error-sound logic never misfires. */
export function onVoiceNotice(cb: (message: string) => void): () => void {
    voiceNoticeSubscribers.add(cb);
    return () => voiceNoticeSubscribers.delete(cb);
}

function notifyVoiceNotice(message: string): void {
    for (const cb of voiceNoticeSubscribers) cb(message);
}

const micUnavailableSubscribers = new Set<(err: unknown) => void>();

/** Fires when a join carries on without a microphone (permission refused, none
 *  plugged in, in use elsewhere). The call stays up, muted, and unmuting asks
 *  for the mic again. */
export function onCallMicUnavailable(cb: (err: unknown) => void): () => void {
    micUnavailableSubscribers.add(cb);
    return () => micUnavailableSubscribers.delete(cb);
}

function notifyCallMicUnavailable(err: unknown): void {
    for (const cb of micUnavailableSubscribers) cb(err);
}

// --- GPU-process exits ------------------------------------------------------

/** A call waiting to reconnect for hardware video encoding after GPU exits:
 *  the timer runs until the GPU has stayed up for GPU_SETTLE_MS. */
let gpuReconnect: {
    call: ActiveVoiceCall;
    timer: ReturnType<typeof setTimeout> | null;
} | null = null;
/** When the GPU process last exited. */
let lastGpuExitAt = 0;
/** The sticky GPU notice on screen, replaced by the next one. */
let gpuNoticeId: number | null = null;
/** Chromium gave up on the GPU, which lasts for the rest of the run. */
let gpuGivenUp = false;
/** The GPU process crashed while a call encoded on the GPU (the desktop
 *  shell's electron/encodeCrash.cjs): every call encodes in software for the
 *  rest of the run, so no reconnect for hardware encoding. Later launches
 *  start with hardware encoding off. */
let hardwareEncodeFailed = false;
/** The last "encoding on the GPU" report sent to the desktop shell. */
let hardwareEncodingReported = false;

/** How long the GPU must stay up before a call reconnects to get hardware
 *  encoding back. Out of video memory (a game holding it), the GPU process
 *  exits again and again; reconnecting after each one cut the call's audio
 *  every time, while waiting keeps the call going with video in software. */
const GPU_SETTLE_MS = 15_000;

function showGpuNotice(message: string, action: ToastAction): void {
    if (gpuNoticeId !== null) dismissToast(gpuNoticeId);
    gpuNoticeId = showToast(message, { action, sticky: true });
}

/** How the GPU stands after its process exited: off by the user's choice,
 *  given up on by Chromium for the rest of this run (only a restart undoes
 *  that; the desktop app turns its crash limit off, so this is a fallback),
 *  or still in use. */
async function gpuStateAfterExit(): Promise<"off" | "given-up" | "on"> {
    try {
        const info = await window.desktop?.gpu?.info();
        if (!info) return "on";
        if (!info.hardwareAccelerationAtLaunch) return "off";
        const compositing = info.featureStatus?.gpu_compositing ?? "";
        return compositing.startsWith("disabled") ? "given-up" : "on";
    } catch {
        return "on";
    }
}

/** Whether we send video in `call` (camera or screen share): what a GPU exit
 *  moves to software encoding. Received video decodes in software until
 *  the next call, which is cheap enough not to cut the call for. */
function callSendsVideo(call: ActiveVoiceCall): boolean {
    return currentVideoInputs(call).some((v) => v.isLocal);
}

/** Chromium's GPU process exited. Every video encoder and decoder of this
 *  window's peer connections is in software from now on (webrtcRealm.ts);
 *  audio is unaffected, so the call carries on as it is. Once the GPU has
 *  stayed up for a while, a call that sends video reconnects with peer
 *  connections from a fresh window to encode on the GPU again. */
async function onGpuProcessGone(): Promise<void> {
    markWebrtcRealmStale();
    lastGpuExitAt = Date.now();
    const call = activeVoice;
    if (!call) return;
    const gpu = await gpuStateAfterExit();
    if (activeVoice !== call || gpu === "off" || gpuGivenUp) return;
    if (gpu === "given-up") {
        gpuGivenUp = true;
        cancelGpuReconnect();
        showGpuNotice(t("voiceCall.gpuGivenUp"), {
            label: t("voiceCall.restartZam"),
            run: () => window.desktop?.gpu?.relaunch(),
        });
        return;
    }
    scheduleGpuReconnect(call);
}

function cancelGpuReconnect(): void {
    if (gpuReconnect?.timer) clearTimeout(gpuReconnect.timer);
    gpuReconnect = null;
}

/** Reconnect `call` for hardware encoding once the GPU has settled, if it
 *  still needs it then. Also run when the call's video changes, so a camera
 *  turned on after a GPU exit gets there too. */
function scheduleGpuReconnect(call: ActiveVoiceCall): void {
    if (gpuGivenUp || hardwareEncodeFailed || !webrtcRealmStale()) return;
    if (gpuReconnect?.call === call && gpuReconnect.timer) return;
    cancelGpuReconnect();
    const pending: NonNullable<typeof gpuReconnect> = { call, timer: null };
    gpuReconnect = pending;
    const check = () => {
        pending.timer = null;
        if (gpuReconnect !== pending || activeVoice !== call) return;
        const wait = lastGpuExitAt + GPU_SETTLE_MS - Date.now();
        if (wait > 0) {
            pending.timer = setTimeout(check, wait);
            return;
        }
        // Nothing to win yet; the next video change looks again.
        if (!webrtcRealmStale() || !callSendsVideo(call)) return;
        gpuReconnect = null;
        if (!ensureFreshWebrtcRealm()) return;
        // Mesh connections keep the window they were made in until they
        // are next set up; only the SFU connections can be redone here.
        call.lkRoom?.once(call.lk.RoomEvent.Reconnected, () => {
            if (activeVoice !== call) return;
            showToast(t("voiceCall.gpuRecovered"), { tone: "accent" });
        });
        for (const lkRoom of callLkRooms(call))
            void lkRoom.simulateScenario("full-reconnect").catch((err) => {
                console.error("Call reconnect after a GPU exit failed:", err);
            });
    };
    pending.timer = setTimeout(check, 0);
}

/** The GPU encoder took the GPU process down. This window's WebRTC is already
 *  in software after the exit (webrtcRealm.ts); keep it there instead of
 *  reconnecting into the same crash, and pick codecs as if no GPU encodes. */
function onEncodeCrashed(): void {
    if (hardwareEncodeFailed) return;
    hardwareEncodeFailed = true;
    cancelGpuReconnect();
    if (activeVoice) activeVoice.codecs.hardware = [];
    showToast(t("voiceCall.gpuEncodeCrashed"), { sticky: true });
}

/** Tell the desktop shell whether a call encodes on the GPU, on change. */
function reportHardwareEncoding(encoding: boolean): void {
    if (encoding === hardwareEncodingReported) return;
    hardwareEncodingReported = encoding;
    window.desktop?.gpu?.setHardwareEncoding?.(encoding);
}

if (typeof window !== "undefined") {
    window.desktop?.gpu?.onProcessGone?.(() => void onGpuProcessGone());
    window.desktop?.gpu?.onEncodeCrashed?.(onEncodeCrashed);
}

let voicePlaybackBlocked = false;
const voicePlaybackBlockedSubscribers = new Set<(blocked: boolean) => void>();

/** Autoplay policy blocked remote audio; show "Enable audio" and call
 *  resumeVoicePlayback() from a user gesture. */
export function onVoicePlaybackBlockedChanged(
    cb: (blocked: boolean) => void,
): () => void {
    voicePlaybackBlockedSubscribers.add(cb);
    return () => voicePlaybackBlockedSubscribers.delete(cb);
}

function setVoicePlaybackBlocked(blocked: boolean): void {
    if (voicePlaybackBlocked === blocked) return;
    voicePlaybackBlocked = blocked;
    for (const cb of voicePlaybackBlockedSubscribers) cb(blocked);
}

/** Autoplay-blocked: a LiveKit connection can't play, or the Web Audio
 *  graph's context is held suspended. */
function refreshPlaybackBlocked(call: ActiveVoiceCall): void {
    if (activeVoice !== call) return;
    setVoicePlaybackBlocked(
        callTransports(call).some((t) => t.playbackBlocked) ||
            (!!call.audioGraph && call.audioGraph.suspended),
    );
}

export async function resumeVoicePlayback(): Promise<void> {
    const call = activeVoice;
    if (!call) return;
    await Promise.all([
        ...callTransports(call).map((t) => t.startAudio().catch(() => {})),
        call.audioGraph ? call.audioGraph.resume() : undefined,
    ]);
    refreshPlaybackBlocked(call);
}

export function getActiveVoiceRoomId(): string | null {
    return activeVoice?.roomId ?? null;
}

/** The homeserver's call transports: `/rtc/transports` (spec v1.20), then the
 *  older .well-known key, which many servers still only have. */
export async function configuredRtcFoci(): Promise<unknown[]> {
    if (!matrixClient) return [];
    const client = matrixClient;
    // startClient() doesn't pass clientWellKnownPollPeriod, so the SDK never
    // fetches .well-known on its own: do it once on demand (the SDK caches
    // it). A failed fetch just means no foci there, not a failed call.
    const wellKnown =
        client.getClientWellKnown() ??
        client.waitForClientWellKnown().catch(() => undefined);
    // A list that is slow to answer doesn't hold up the call...
    const [listed, wk] = await Promise.all([promptRtcTransports(), wellKnown]);
    const foci = (wk as Record<string, unknown> | undefined)?.[
        "org.matrix.msc4143.rtc_foci"
    ];
    if (Array.isArray(foci) && foci.length > 0)
        return homeserverFoci(listed, foci);
    // ...unless it is all there is. Treating "couldn't find out" as "no SFU"
    // would put a call on the full mesh although the homeserver has one.
    return listed.length ? listed : homeserverRtcTransports();
}

const RTC_TRANSPORTS_WAIT_MS = 3000;
const RTC_TRANSPORTS_TTL_MS = 10 * 60_000;
const rtcTransports = new WeakMap<
    MatrixClient,
    { at: number; list: Promise<unknown[]> }
>();

/** The transports our homeserver lists (MSC4143), kept a while; a server
 *  without the endpoint lists none. A failed request is asked again. */
function homeserverRtcTransports(): Promise<unknown[]> {
    const client = matrixClient;
    if (!client) return Promise.resolve([]);
    const cached = rtcTransports.get(client);
    if (cached && Date.now() - cached.at < RTC_TRANSPORTS_TTL_MS)
        return cached.list;
    const list = (async () => {
        try {
            const res = await client.http.authedRequest<{
                rtc_transports?: unknown;
                transports?: unknown;
            }>(Method.Get, "/rtc/transports", undefined, undefined, {
                prefix: ClientPrefix.V1,
            });
            // The spec names the list `transports`; drafts of MSC4143 had
            // `rtc_transports`.
            const found = res.transports ?? res.rtc_transports;
            return Array.isArray(found) ? found : [];
        } catch (err) {
            const status = (err as { httpStatus?: number }).httpStatus;
            if (status !== 404 && status !== 405) {
                rtcTransports.delete(client);
                console.warn(
                    "[call] couldn't read the homeserver's RTC transports",
                    err,
                );
            }
            return [];
        }
    })();
    rtcTransports.set(client, { at: Date.now(), list });
    return list;
}

/** homeserverRtcTransports, or none when it takes too long. */
function promptRtcTransports(): Promise<unknown[]> {
    return Promise.race([
        homeserverRtcTransports(),
        new Promise<unknown[]>((done) =>
            setTimeout(done, RTC_TRANSPORTS_WAIT_MS, []),
        ),
    ]);
}

/** Name the SFU's own URL in `target` when the homeserver offers the SFU by
 *  that URL alone: only a token says whether it is the one our
 *  lk-jwt-service serves. */
async function findSfuUrl(target: LivekitTarget, slot: SlotRef): Promise<void> {
    if (target.sfuUrl || isWsSfuUrl(target.serviceUrl)) return;
    const url = urlOnlySfu(await promptRtcTransports());
    if (!url) return;
    try {
        const token = await fetchSfuJwt(target, slot);
        if (sameSfuUrl(token.url, url)) target.sfuUrl = url;
    } catch (err) {
        console.warn("[call] couldn't check the homeserver's SFU URL", err);
    }
}

const ADVERTISED_SFU_TTL_MS = 10 * 60_000;
const WELL_KNOWN_TIMEOUT_MS = 8_000;
const advertisedSfus = new Map<string, { urls: string[]; at: number }>();

/** The LiveKit service URLs another homeserver's .well-known advertises.
 *  Cached a while; a failed fetch is not cached and reads as none. */
async function remoteAdvertisedSfus(server: string): Promise<string[]> {
    const cached = advertisedSfus.get(server);
    if (cached && Date.now() - cached.at < ADVERTISED_SFU_TTL_MS)
        return cached.urls;
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), WELL_KNOWN_TIMEOUT_MS);
    try {
        const res = await fetch(`https://${server}/.well-known/matrix/client`, {
            signal: abort.signal,
            credentials: "omit",
        });
        if (!res.ok) return [];
        const wk = (await res.json()) as Record<string, unknown> | null;
        const urls = livekitServiceUrls(wk?.["org.matrix.msc4143.rtc_foci"]);
        advertisedSfus.set(server, { urls, at: Date.now() });
        return urls;
    } catch (err) {
        console.warn(`[call] couldn't read ${server}'s advertised SFUs`, err);
        return [];
    } finally {
        clearTimeout(timer);
    }
}

/**
 * Whether `userId`'s homeserver advertises `serviceUrl` as its SFU. A file
 * transfer peer names its SFU in a to-device message, and connecting to it
 * sends our OpenID token there and shows it our address, so a peer may only
 * name the one its homeserver stands behind, not any server it likes.
 */
export async function sfuAdvertisedBy(
    userId: string,
    serviceUrl: string,
): Promise<boolean> {
    const server = serverName(userId);
    if (!server) return false;
    const own = matrixClient?.getUserId();
    const urls =
        own && serverName(own) === server
            ? livekitServiceUrls(await configuredRtcFoci())
            : await remoteAdvertisedSfus(server);
    return isAdvertisedServiceUrl(serviceUrl, urls);
}

/** A MatrixRTC slot and our member in it, for a homeserver token request. */
interface SlotRef {
    roomId: string;
    slotId: string;
    memberId: string;
}

/** The slot a call's own membership is in. */
function callSlot(call: ActiveVoiceCall): SlotRef {
    return {
        roomId: call.roomId,
        slotId: call.session.slotId,
        memberId: `${matrixClient?.getUserId()}:${matrixClient?.getDeviceId()}`,
    };
}

/** MSC4195: the homeserver issues the token for an SFU named by its
 *  WebSocket URL (tuwunel advertises no lk-jwt-service). The homeserver
 *  checks the room, the member and that it is the SFU of `server_name`. */
async function fetchHomeserverJwt(
    target: LivekitTarget,
    slot: SlotRef,
): Promise<{ url: string; jwt: string }> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const res = await matrixClient.http.authedRequest<{ jwt?: unknown }>(
        Method.Post,
        "/rtc/livekit/get_token",
        undefined,
        {
            ...(target.serverName ? { server_name: target.serverName } : {}),
            url: target.serviceUrl,
            room_id: slot.roomId,
            slot_id: slot.slotId,
            member_id: slot.memberId,
        },
        { prefix: ClientPrefix.V1 },
    );
    if (typeof res.jwt !== "string") throw new Error("no jwt in get_token");
    return { url: target.serviceUrl, jwt: res.jwt };
}

/** The error for a token request an lk-jwt-service refused. What it said goes
 *  in the log: the status alone doesn't tell its refusals apart. */
async function sfuRefusal(res: Response, serviceUrl: string): Promise<Error> {
    const said = (await res.text().catch(() => "")).slice(0, 300);
    console.warn(`[call] ${serviceUrl} answered ${res.status}: ${said}`);
    return new Error(
        t("client.voiceServerRejectedTheJoin", { status: res.status }),
    );
}

/** Ask an SFU's lk-jwt-service for a LiveKit token (legacy /sfu/get). On our
 *  own SFU it may publish; on another homeserver's it is listen-only. */
async function fetchSfuJwt(
    target: LivekitTarget,
    slot: SlotRef,
): Promise<{ url: string; jwt: string }> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    if (isWsSfuUrl(target.serviceUrl)) return fetchHomeserverJwt(target, slot);
    const openIdToken = await matrixClient.getOpenIdToken();
    await bypassProxyFor(target.serviceUrl);
    const res = await fetch(sfuJwtUrl(target.serviceUrl), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            room: target.alias,
            openid_token: openIdToken,
            device_id: matrixClient.getDeviceId(),
        }),
    });
    if (!res.ok) throw await sfuRefusal(res, target.serviceUrl);
    return (await res.json()) as { url: string; jwt: string };
}

/** Our homeserver's SFU, for a LiveKit room of the given name. */
export async function ownSfuTarget(
    alias: string,
): Promise<LivekitTarget | null> {
    return pickLivekitTransport([], await configuredRtcFoci(), alias);
}

/** A publishing and a subscribing peer connection, not LiveKit's default of
 *  one for both. In one connection the client offers and the SFU answers
 *  for incoming video, and LiveKit's SFU (1.13.10) answered H.264 with the
 *  payload type number the *sender's* browser used: 108 from Chromium 152,
 *  where a Chrome 157 viewer had offered 102/127. The viewer had no decoder
 *  under 108 and dropped every packet (no frames, no keyframe requests), so
 *  H.264 shares showed nothing between browser versions that number H.264
 *  differently; VP8 and HEVC keep the same numbers and were unaffected.
 *  With a subscribing connection the SFU offers and the viewer accepts its
 *  numbers. Seen live 2026-11-14 in the viewer's SDP. */
const SEPARATE_PEER_CONNECTIONS = { singlePeerConnection: false } as const;

/** Where a hidden room lives as a MatrixRTC slot: the Matrix room both
 *  devices are joined to, and the member ID this device joins it as. */
export interface HiddenSlot {
    roomId: string;
    memberId: string;
}

/**
 * Ask an SFU's lk-jwt-service for a token to a MatrixRTC slot (`/get_token`,
 * MSC4195 shape). An application-service lk-jwt-service only answers for a
 * Matrix room the caller has joined, so a made-up name on `/sfu/get` fails
 * there (502). Falls back to `/sfu/get` with the slot as the room name when
 * the service has no `/get_token`; every client asks a given SFU the same
 * way, so both ends still meet in one LiveKit room.
 */
async function fetchSlotJwt(
    target: LivekitTarget,
    slot: HiddenSlot,
): Promise<{ url: string; jwt: string }> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    if (isWsSfuUrl(target.serviceUrl))
        return fetchHomeserverJwt(target, {
            roomId: slot.roomId,
            slotId: target.alias,
            memberId: slot.memberId,
        });
    const openIdToken = await matrixClient.getOpenIdToken();
    await bypassProxyFor(target.serviceUrl);
    const res = await fetch(sfuGetTokenUrl(target.serviceUrl), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            room_id: slot.roomId,
            slot_id: target.alias,
            openid_token: openIdToken,
            member: {
                id: slot.memberId,
                claimed_user_id: matrixClient.getUserId(),
                claimed_device_id: matrixClient.getDeviceId(),
            },
        }),
    });
    if (getTokenUnsupported(res.status))
        return fetchSfuJwt(target, {
            roomId: slot.roomId,
            slotId: target.alias,
            memberId: slot.memberId,
        });
    if (!res.ok) throw await sfuRefusal(res, target.serviceUrl);
    return (await res.json()) as { url: string; jwt: string };
}

/** Join a LiveKit room no call knows about. Nothing goes in the Matrix room,
 *  so only someone told its name can find it (see fileTransfer.ts). `url` is
 *  the SFU's own WebSocket URL, as the token's issuer named it. */
export async function joinHiddenSfuRoom(
    target: LivekitTarget,
    slot: HiddenSlot,
) {
    const { url, jwt } = await fetchSlotJwt(target, slot);
    return { ...(await connectHiddenRoom(url, jwt)), url };
}

/** No LiveKit relay on this account's homeserver, so no hidden room exists. */
export class NoRelayError extends Error {
    constructor() {
        super(t("qrLogin.tokenNoRelay"));
        this.name = "NoRelayError";
    }
}

/** Connect to a LiveKit room with a token already in hand. Needs no Matrix
 *  client, so a device that is not signed in yet can use it. */
export async function connectHiddenRoom(url: string, jwt: string) {
    const lk = await livekit.load();
    await bypassProxyFor(url);
    const room = new lk.Room({ ...SEPARATE_PEER_CONNECTIONS });
    await room.connect(url, jwt, { autoSubscribe: false });
    return { room, lk };
}

/** One LiveKit token per member id for the same hidden slot, in order. Both
 *  tokens meet in one room; the caller hands one of them to another device. */
export async function hiddenSlotTokens(
    roomId: string,
    alias: string,
    memberIds: string[],
): Promise<{ url: string; jwt: string }[]> {
    const target = await ownSfuTarget(alias);
    if (!target) throw new NoRelayError();
    const tokens: { url: string; jwt: string }[] = [];
    for (const memberId of memberIds) {
        tokens.push(await fetchSlotJwt(target, { roomId, memberId }));
    }
    return tokens;
}

/** Remote identities with no open mic, across every connection. */
function notifyCallMutes(call: ActiveVoiceCall): void {
    if (activeVoice !== call) return;
    const peers = callParticipants(call).map((p) => ({
        identity: p.identity,
        micOn: p.tracks.some((t) => t.source === "microphone" && !t.muted),
    }));
    const muted = mutedIdentities(peers);
    for (const cb of participantMuteSubscribers) cb(muted);
}

function notifyCallVideo(call: ActiveVoiceCall): void {
    if (activeVoice !== call) return;
    const tiles = buildVideoTiles(currentVideoInputs(call));
    for (const cb of videoTracksSubscribers) cb(tiles);
    if (webrtcRealmStale()) scheduleGpuReconnect(call);
}

function notifyCallSpeakers(call: ActiveVoiceCall): void {
    if (activeVoice !== call) return;
    const ids = new Set<string>();
    for (const list of call.speakersByRoom.values())
        for (const id of list) ids.add(memberIdentity(id));
    // Our own speaking state comes from our mic, not the SFU's report of it,
    // which lags a round trip plus the server's smoothing.
    const own = call.lkRoom ? ownDeviceIdentity() : "";
    if (own) {
        ids.delete(own);
        if (localSpeaking.call === call && localSpeaking.speaking) ids.add(own);
    }
    for (const cb of activeSpeakerSubscribers) cb([...ids]);
}

const LOCAL_SPEAKING_LEVEL = 0.03;
const LOCAL_SPEAKING_HOLD_MS = 600;
const LOCAL_SPEAKING_POLL_MS = 100;

/** Our own mic's level, read locally for the speaking indicator. One per
 *  process: it follows the active call and closes when that call ends. */
const localSpeaking: {
    call: ActiveVoiceCall | null;
    timer: ReturnType<typeof setInterval> | null;
    ctx: AudioContext | null;
    analyser: AnalyserNode | null;
    track: MediaStreamTrack | null;
    samples: Float32Array<ArrayBuffer> | null;
    lastLoud: number;
    speaking: boolean;
} = {
    call: null,
    timer: null,
    ctx: null,
    analyser: null,
    track: null,
    samples: null,
    lastLoud: 0,
    speaking: false,
};

function stopLocalSpeaking(): void {
    if (localSpeaking.timer) clearInterval(localSpeaking.timer);
    void localSpeaking.ctx?.close().catch(() => {});
    localSpeaking.call = null;
    localSpeaking.timer = null;
    localSpeaking.ctx = null;
    localSpeaking.analyser = null;
    localSpeaking.track = null;
    localSpeaking.samples = null;
    localSpeaking.speaking = false;
}

function localMicLoud(call: ActiveVoiceCall): boolean {
    // Push to talk not held: nothing is sent, so nobody hears us speak.
    if (!micGateOpen) return false;
    const pub = call.local.getTrack(call.lk.Track.Source.Microphone) as
        LivekitClient.LocalAudioTrack | undefined;
    const track = pub && !pub.isMuted ? pub.mediaStreamTrack : null;
    if (!track || track.readyState !== "live") return false;
    if (localSpeaking.track !== track) {
        void localSpeaking.ctx?.close().catch(() => {});
        localSpeaking.ctx = null;
        localSpeaking.analyser = null;
        localSpeaking.track = track;
        try {
            const ctx = new AudioContext();
            const analyser = ctx.createAnalyser();
            analyser.fftSize = 512;
            ctx.createMediaStreamSource(new MediaStream([track])).connect(
                analyser,
            );
            localSpeaking.ctx = ctx;
            localSpeaking.analyser = analyser;
        } catch {
            return false;
        }
    }
    const analyser = localSpeaking.analyser;
    if (!analyser) return false;
    // iOS stops the context in the background; a stopped one reads silence.
    const speakCtx = localSpeaking.ctx;
    if (
        speakCtx &&
        contextNeedsResume(speakCtx.state) &&
        document.visibilityState === "visible"
    )
        void speakCtx.resume().catch(() => {});
    if (
        !localSpeaking.samples ||
        localSpeaking.samples.length !== analyser.fftSize
    ) {
        localSpeaking.samples = new Float32Array(analyser.fftSize);
    }
    const samples = localSpeaking.samples;
    analyser.getFloatTimeDomainData(samples);
    let sum = 0;
    for (let i = 0; i < samples.length; i++) {
        const v = samples[i];
        sum += v * v;
    }
    return Math.sqrt(sum / samples.length) > LOCAL_SPEAKING_LEVEL;
}

/** Start polling our mic for `call` (idempotent). Stops itself once the
 *  call is no longer the active one. */
function ensureLocalSpeaking(call: ActiveVoiceCall): void {
    if (localSpeaking.call === call) return;
    stopLocalSpeaking();
    localSpeaking.call = call;
    localSpeaking.timer = setInterval(() => {
        if (activeVoice !== call) {
            if (localSpeaking.call === call) stopLocalSpeaking();
            return;
        }
        enforceMicGate(call);
        announceDenoised(call);
        const now = Date.now();
        if (localMicLoud(call)) localSpeaking.lastLoud = now;
        const speaking = now - localSpeaking.lastLoud < LOCAL_SPEAKING_HOLD_MS;
        if (speaking === localSpeaking.speaking) return;
        localSpeaking.speaking = speaking;
        notifyCallSpeakers(call);
    }, LOCAL_SPEAKING_POLL_MS);
}

/** Remote audio from any transport: an element per track, at the sender's
 *  level and through the call's output. */
function attachRemoteAudio(
    call: ActiveVoiceCall,
    track: AttachableTrack,
    kind: AudioKind,
    identity: string,
): void {
    if (activeVoice !== call) return;
    const el = document.createElement("audio");
    elKind.set(el, kind);
    call.audioEls.add(el);
    call.elByTrack.set(track, el);
    // Named for DevTools' Media panel; the source is set inside.
    void runWithMediaTitle(
        el,
        `Call audio: ${identity} (${kind === "share" ? "screen share" : "voice"})`,
        () => track.attach(el),
    ).then(() => {
        if (activeVoice !== call || call.elByTrack.get(track) !== el) {
            // Left, or unsubscribed again, while it waited its turn.
            track.detach(el);
            el.remove();
            return;
        }
        applyVoiceSink(el);
        // LiveKit's startAudio() unmutes every attached element (ours
        // via resumeVoicePlayback, Safari's on each return to the
        // page), which would undo deafen and double up graph-routed
        // audio: put it back.
        el.addEventListener("volumechange", () => {
            if (activeVoice !== call) return;
            const want =
                voicePlaybackMuted ||
                (!!call.audioGraph && call.audioGraph.has(el));
            if (el.muted !== want) el.muted = want;
        });
        let els = call.elsByIdentity.get(identity);
        if (!els) {
            els = new Set();
            call.elsByIdentity.set(identity, els);
        }
        els.add(el);
        document.body.appendChild(el);
        // Last: routing into the graph reads the attached stream, and
        // the element must already be tracked for later level changes.
        applyElementVolume(el, identity);
        syncVoiceTaps(call);
    });
}

function detachRemoteAudio(
    call: ActiveVoiceCall,
    track: AttachableTrack,
): void {
    const el = call.elByTrack.get(track);
    if (!el) return;
    call.elByTrack.delete(track);
    elKind.delete(el);
    // Must leave the graph: a remote track is only disabled on
    // unsubscribe, and a rejoin can re-enable the same receiver track,
    // so a forgotten graph source would play again alongside the new
    // one (each rejoin adding another copy).
    if (call.audioGraph) call.audioGraph.remove(el);
    call.audioEls.delete(el);
    for (const [identity, els] of call.elsByIdentity) {
        els.delete(el);
        if (els.size === 0) call.elsByIdentity.delete(identity);
    }
    el.srcObject = null;
    el.remove();
    syncVoiceTaps(call);
}

/** A data message from someone in the call, over any transport. */
function handleCallData(
    call: ActiveVoiceCall,
    payload: Uint8Array,
    identity: string,
    topic: string | undefined,
): void {
    if (activeVoice !== call) return;
    // Plugin topics first: they are namespaced, so never core topics.
    if (topic && handlePluginCallData(topic, payload, identity)) return;
    if (topic === SHARE_HEALTH_TOPIC) {
        const health = decodeShareHealth(payload);
        if (health) shareRateCapOf(call).note(identity, health, Date.now());
        return;
    }
    if (topic === AUDIO_LOSS_TOPIC) {
        const loss = decodeLossReport(payload);
        if (loss !== null)
            reportedLossOf(call).note(identity, loss, Date.now());
        return;
    }
    if (topic !== SOUNDBOARD_TOPIC) return;
    // The `encryptionType` LiveKit passes cannot tell plaintext from
    // decrypted: its sender leaves the field unset on encrypted
    // packets, so every genuine one arrives as NONE. Filtering on it
    // dropped all soundboard messages in encrypted calls.
    const msg = decodeSoundboardMessage(payload);
    if (!msg) return;
    const userId = userIdFromIdentity(identity);
    const play = {
        userId,
        mxcUrl: msg.mxcUrl,
        shortcode: msg.shortcode,
        ...(msg.emoji ? { emoji: msg.emoji } : {}),
    };
    let audible = true;
    for (const gate of soundboardPlayGates) {
        try {
            if (!gate(play)) audible = false;
        } catch (err) {
            console.warn("[voice] soundboard play gate failed", err);
        }
    }
    if (audible) {
        void playSoundboardClip(call, userId, msg.mxcUrl);
        announceSoundboardPlay(play);
    }
    for (const cb of soundboardHeardSubscribers) {
        try {
            cb(play);
        } catch (err) {
            console.warn("[voice] soundboard listener failed", err);
        }
    }
}

/** What every transport of `call` reports to (call/transport.ts). */
function callListener(
    call: ActiveVoiceCall,
    transport: () => CallTransport,
): CallTransportListener {
    return {
        audioSubscribed: (track, source, identity) => {
            // Our own voice, heard over a second connection to our room.
            if (identity === ownDeviceIdentity()) return;
            if (source === "screen_share_audio") applyShareSmoothing(track);
            attachRemoteAudio(
                call,
                track,
                source === "screen_share_audio" ? "share" : "voice",
                identity,
            );
        },
        audioUnsubscribed: (track) => detachRemoteAudio(call, track),
        videoSubscribed: (view, identity) => {
            if (
                view.source === "camera" &&
                participantAudio.get(userIdFromIdentity(identity))?.videoHidden
            )
                view.setEnabled(false);
            if (
                view.source === "screen_share" &&
                isShareUnwatched(call, identity)
            )
                view.setEnabled(false);
            if (view.source === "screen_share") applyShareSmoothing(view.track);
        },
        changed: () => {
            notifyCallMutes(call);
            notifyCallVideo(call);
            notifyCallEncryption(call);
            refreshPlaybackBlocked(call);
        },
        speakers: (identities) => {
            ensureLocalSpeaking(call);
            call.speakersByRoom.set(transport(), identities);
            notifyCallSpeakers(call);
        },
        data: (payload, identity, topic) =>
            handleCallData(call, payload, identity, topic),
        dataTrackPublished: (room, track) =>
            pluginDataTrackPublished(room, track),
        dataTrackUnpublished: (sid) => pluginDataTrackUnpublished(sid),
        connectionFailed: (identity) =>
            void meshConnectionFailed(call, identity),
    };
}

/** A direct connection to someone never came up: say so, and what could
 *  help, instead of leaving them silent. */
async function meshConnectionFailed(
    call: ActiveVoiceCall,
    identity: string,
): Promise<void> {
    const turn = await homeserverTurn();
    if (activeVoice !== call) return;
    const userId = userIdFromIdentity(identity);
    const name =
        matrixClient?.getRoom(call.roomId)?.getMember(userId)?.name ?? userId;
    // Nothing of ours got us through a home router, unless the user already
    // let a public STUN server do it.
    const noServers = lacksIceServers(turn) && !settingsState.meshPublicStun;
    notifyVoiceNotice(
        noServers
            ? t("voiceCall.meshFailedNoServers", { name })
            : t("voiceCall.meshFailed", { name }),
    );
}

/** Keep a remote screen share at its full resolution instead of letting
 *  adaptiveStream size-cap it by the CSS/device size of the viewer's tile
 *  (on a cramped or high-DPI layout it dropped one viewer to the blurry
 *  half-size layer while another viewer saw crisp 1080p). Visibility changes
 *  remain active so off-screen/background shares still pause. */
function keepShareAtFullResolution(
    track: object,
    pub: object,
    lk: typeof LivekitClient,
): void {
    const t = track as {
        adaptiveStreamSettings?: { pixelDensity?: number | "screen" };
        off?: (event: string, listener: (...args: unknown[]) => void) => void;
    };
    if (t.adaptiveStreamSettings) {
        t.adaptiveStreamSettings = {
            ...t.adaptiveStreamSettings,
            pixelDensity: "screen",
        };
    }
    const p = pub as {
        handleVideoDimensionsChange?: (...args: unknown[]) => void;
        videoDimensionsAdaptiveStream?: unknown;
        emitTrackUpdate?: () => void;
    };
    if (typeof t.off === "function" && p.handleVideoDimensionsChange) {
        t.off(
            lk.TrackEvent.VideoDimensionsChanged,
            p.handleVideoDimensionsChange,
        );
        if (p.videoDimensionsAdaptiveStream !== undefined) {
            p.videoDimensionsAdaptiveStream = undefined;
            p.emitTrackUpdate?.();
        }
    }
}

/** One LiveKit connection of `call` (publishing or listen-only): its media
 *  through the shared listener, and what only LiveKit reports. */
function wireCallMedia(call: ActiveVoiceCall, lkRoom: LivekitRoom): void {
    const lk = call.lk;
    const transport: LivekitCallTransport = livekitTransport(
        lk,
        lkRoom,
        callListener(call, () => transport),
    );
    call.lkTransports.set(lkRoom, transport);
    // Counted for the debug panel: a viewer whose video arrives but never
    // decodes is told it doesn't decrypt (an older client, a missing key).
    lkRoom.on(
        lk.RoomEvent.EncryptionError,
        (_err: Error, participant?: { identity: string }) => {
            if (!participant || participant === lkRoom.localParticipant) return;
            const id = memberIdentity(participant.identity);
            call.decryptErrors.set(id, (call.decryptErrors.get(id) ?? 0) + 1);
        },
    );
    // What the people we publish to decode (utils/videoCodecs): LiveKit
    // hands over everyone's attributes on joining and reports changes.
    if (lkRoom === call.lkRoom) {
        lkRoom.on(lk.RoomEvent.LocalTrackUnpublished, () =>
            reapDeadTransceivers(call, lkRoom),
        );
        const codecsChanged = () => notifyCallCodecs(call);
        lkRoom.on(lk.RoomEvent.ParticipantConnected, codecsChanged);
        lkRoom.on(lk.RoomEvent.ParticipantDisconnected, codecsChanged);
        lkRoom.on(
            lk.RoomEvent.ParticipantAttributesChanged,
            (changed: Record<string, string>) => {
                if (DECODE_ATTRIBUTE in changed) codecsChanged();
            },
        );
        // Our share's sound comes and goes with the share (SFU publishes it).
        const shareAudioChanged = (pub: { source: unknown }) => {
            if (pub.source === lk.Track.Source.ScreenShareAudio)
                notifyCallVideo(call);
        };
        lkRoom.on(lk.RoomEvent.LocalTrackPublished, shareAudioChanged);
        lkRoom.on(
            lk.RoomEvent.LocalTrackPublished,
            (pub: { source: unknown }) => {
                reapGenerations.set(
                    lkRoom,
                    (reapGenerations.get(lkRoom) ?? 0) + 1,
                );
                if (pub.source === lk.Track.Source.ScreenShare)
                    retargetShareEncodings(call);
            },
        );
        lkRoom.on(lk.RoomEvent.LocalTrackUnpublished, shareAudioChanged);
    }
    // Each viewer announces on its own SFU only, and everyone listens on
    // everyone's, so what each room's people say is read from every room,
    // remote SFU rooms included. A reconnect may drop the attribute
    // server-side, so our announcement is re-sent.
    const watchersChanged = () => notifyCallWatchers(call);
    lkRoom.on(lk.RoomEvent.ParticipantConnected, watchersChanged);
    lkRoom.on(lk.RoomEvent.ParticipantDisconnected, watchersChanged);
    // Lattice names a device's shares by number, known once published.
    const sharesChanged = () => latticeWatching.get(call)?.announcer.update();
    lkRoom.on(lk.RoomEvent.TrackPublished, sharesChanged);
    lkRoom.on(lk.RoomEvent.TrackUnpublished, sharesChanged);
    // The same values over data messages (utils/peerAttributes): a newcomer
    // gets our record, and whoever we hear from first gets it back, in case
    // they joined before their data channel could take ours.
    lkRoom.on(lk.RoomEvent.ParticipantConnected, (p: { identity: string }) => {
        if (activeVoice !== call) return;
        sendOwnAttributes(lkRoom, p.identity);
        notifyPeerConnected(memberIdentity(p.identity));
    });
    lkRoom.on(
        lk.RoomEvent.ParticipantDisconnected,
        (p: { identity: string }) => {
            peerBook(lkRoom).forget(p.identity);
        },
    );
    lkRoom.on(
        lk.RoomEvent.DataReceived,
        (
            payload: Uint8Array,
            participant?: { identity: string },
            _kind?: unknown,
            topic?: string,
        ) => {
            if (topic !== PEER_ATTRIBUTES_TOPIC || !participant) return;
            if (activeVoice !== call) return;
            const attrs = decodePeerAttributes(payload);
            if (!attrs) return;
            const { first, changed } = peerBook(lkRoom).receive(
                participant.identity,
                attrs,
            );
            // Ours goes back on our own SFU, whichever one theirs came on.
            if (first && call.lkRoom)
                sendOwnAttributes(call.lkRoom, participant.identity);
            if (changed.includes(WATCHING_ATTRIBUTE)) watchersChanged();
            if (changed.includes(DECODE_ATTRIBUTE)) notifyCallCodecs(call);
            if (changed.includes(DENOISED_ATTRIBUTE))
                applyVolumeForUser(
                    userIdFromIdentity(memberIdentity(participant.identity)),
                );
        },
    );
    lkRoom.on(
        lk.RoomEvent.ParticipantAttributesChanged,
        (changed: Record<string, string>) => {
            if (WATCHING_ATTRIBUTE in changed) watchersChanged();
        },
    );
    lkRoom.on(lk.RoomEvent.Reconnected, () => {
        if (activeVoice !== call) return;
        announceWatchingTo(call, lkRoom);
        // After a full reconnect the others forgot us as we left.
        sendOwnAttributes(lkRoom);
        notifyCallWatchers(call);
    });
    lkRoom.on(lk.RoomEvent.AudioPlaybackStatusChanged, () =>
        refreshPlaybackBlocked(call),
    );
    lkRoom.on(
        lk.RoomEvent.TrackSubscribed,
        (track: object, pub: { source: unknown }) => {
            if (pub.source === lk.Track.Source.ScreenShare)
                keepShareAtFullResolution(track, pub, lk);
        },
    );
    lkRoom.on(lk.RoomEvent.Disconnected, () => {
        pluginDataTracksRoomGone(lkRoom);
        call.speakersByRoom.delete(transport);
    });
}

// Soundboard. A sound is sent as a reference (a data message naming the
// media); every client plays it locally, so each listener sets how loud each
// person's sounds are, apart from that person's voice. A sound not seen
// before is streamed while it downloads (soundStream.ts) and stored on the
// device (soundCache.ts); every later play decodes the stored copy.
const soundLimiter = createSenderLimiter(() => settingsState.soundIntervalMs);
/** Raw clips by mxc, most recently used last: the first stop before disk. */
const soundBytes = new Map<string, ArrayBuffer>();
const SOUND_MEMORY_MAX_BYTES = 8 * MAX_SOUND_BYTES;
let soundBytesTotal = 0;
const SOUND_DECODED_MAX_BYTES = 24 * 1024 * 1024;
interface SoundBufferCache {
    map: Map<string, AudioBuffer>;
    bytes: number;
}
const soundBuffers = new WeakMap<CallAudioGraph, SoundBufferCache>();
/** Streams still downloading, resolved with the file (null if cut short), so
 *  a second play of the same sound waits instead of downloading it again. */
const soundDownloads = new Map<string, Promise<ArrayBuffer | null>>();

function audioBufferBytes(buffer: AudioBuffer): number {
    return buffer.length * buffer.numberOfChannels * 4;
}

function getSoundBuffer(
    graph: CallAudioGraph,
    mxcUrl: string,
): AudioBuffer | null {
    const cache = soundBuffers.get(graph);
    if (!cache) return null;
    const hit = cache.map.get(mxcUrl);
    if (!hit) return null;
    // Refresh LRU position.
    cache.map.delete(mxcUrl);
    cache.map.set(mxcUrl, hit);
    return hit;
}

function rememberSoundBuffer(
    graph: CallAudioGraph,
    mxcUrl: string,
    buffer: AudioBuffer,
): void {
    let cache = soundBuffers.get(graph);
    if (!cache) {
        cache = { map: new Map(), bytes: 0 };
        soundBuffers.set(graph, cache);
    }
    const existing = cache.map.get(mxcUrl);
    if (existing) {
        cache.map.delete(mxcUrl);
        cache.bytes -= audioBufferBytes(existing);
    }
    cache.map.set(mxcUrl, buffer);
    cache.bytes += audioBufferBytes(buffer);
    for (const [key, entry] of [...cache.map.entries()]) {
        if (cache.bytes <= SOUND_DECODED_MAX_BYTES || key === mxcUrl) break;
        cache.map.delete(key);
        cache.bytes -= audioBufferBytes(entry);
    }
}

function forgetSoundBytes(mxcUrl: string): void {
    const old = soundBytes.get(mxcUrl);
    if (!old) return;
    soundBytes.delete(mxcUrl);
    soundBytesTotal -= old.byteLength;
}

function rememberSoundBytes(mxcUrl: string, bytes: ArrayBuffer): void {
    forgetSoundBytes(mxcUrl);
    soundBytes.set(mxcUrl, bytes);
    soundBytesTotal += bytes.byteLength;
    for (const key of [...soundBytes.keys()]) {
        if (soundBytesTotal <= SOUND_MEMORY_MAX_BYTES || key === mxcUrl) break;
        forgetSoundBytes(key);
    }
}

/** The clip from memory or the on-device cache; null when never downloaded. */
async function storedSoundBytes(mxcUrl: string): Promise<ArrayBuffer | null> {
    const held = soundBytes.get(mxcUrl);
    if (held) return held;
    const stored = await getCachedSound(mxcUrl);
    if (stored) rememberSoundBytes(mxcUrl, stored);
    return stored;
}

async function soundBuffer(
    graph: CallAudioGraph,
    mxcUrl: string,
    bytes: ArrayBuffer,
): Promise<AudioBuffer | null> {
    const have = getSoundBuffer(graph, mxcUrl);
    if (have) return have;
    // decodeAudioData detaches its input; keep the stored original intact.
    const buffer = await graph.decode(bytes.slice(0));
    // Cheap size limits can lie about the length once decoded. A file that
    // fails here will fail every time: stop keeping it.
    if (!buffer || buffer.duration > MAX_SOUND_SECONDS + 1) {
        forgetSoundBytes(mxcUrl);
        void deleteCachedSound(mxcUrl);
        return null;
    }
    rememberSoundBuffer(graph, mxcUrl, buffer);
    return buffer;
}

/** Stream a clip that is not stored yet, and store it when it has arrived.
 *  False when nothing started. */
function streamNewSound(
    call: ActiveVoiceCall,
    graph: CallAudioGraph,
    userId: string,
    mxcUrl: string,
    gain: number,
): boolean {
    const httpUrl = mxcToHttp(mxcUrl);
    if (!httpUrl) return false;
    let settle: (bytes: ArrayBuffer | null) => void = () => {};
    const pending = new Promise<ArrayBuffer | null>((r) => (settle = r));
    soundDownloads.set(mxcUrl, pending);
    const settled = (bytes: ArrayBuffer | null) => {
        if (soundDownloads.get(mxcUrl) === pending)
            soundDownloads.delete(mxcUrl);
        settle(bytes);
    };
    const stop = streamSound({
        graph,
        httpUrl,
        gain,
        maxBytes: MAX_SOUND_BYTES,
        maxSeconds: MAX_SOUND_SECONDS,
        onDownloaded(bytes) {
            rememberSoundBytes(mxcUrl, bytes);
            void putCachedSound(mxcUrl, bytes);
            settled(bytes);
        },
        onEnd() {
            soundLimiter.done(userId);
            settled(null);
            if (activeVoice === call) syncVoiceTaps(call);
        },
    });
    if (!stop) settled(null);
    return !!stop;
}

/** Play one soundboard clip from `userId` at their soundboard level. */
async function playSoundboardClip(
    call: ActiveVoiceCall,
    userId: string,
    mxcUrl: string,
): Promise<void> {
    const audio = participantAudio.get(userId);
    const gain = soundGain(
        voiceOutputVolume,
        audio?.soundVolume,
        !!audio?.muted,
    );
    if (gain <= 0 || voicePlaybackMuted) return;
    const arrivedAt = Date.now();
    if (!soundLimiter.allow(userId, arrivedAt)) return;
    let started = false;
    try {
        const graph = ensureAudioGraph(call);
        if (!graph || activeVoice !== call) return;
        let buffer = getSoundBuffer(graph, mxcUrl);
        if (!buffer) {
            let bytes = await storedSoundBytes(mxcUrl);
            if (!bytes) bytes = (await soundDownloads.get(mxcUrl)) ?? null;
            if (bytes) buffer = await soundBuffer(graph, mxcUrl, bytes);
        }
        if (activeVoice !== call) return;
        if (buffer && Date.now() - arrivedAt > SOUND_START_TTL_MS) return;
        if (buffer) {
            started =
                graph.playBuffer(buffer, gain, () => {
                    soundLimiter.done(userId);
                    if (activeVoice === call) syncVoiceTaps(call);
                }) !== null;
        } else {
            started = streamNewSound(call, graph, userId, mxcUrl, gain);
        }
        // Speaking mode's cut follows the voices; the clip's own chain counts
        // as a cut, so the voices must be watched while it plays.
        if (started) syncVoiceTaps(call);
    } catch (err) {
        console.warn("[voice] couldn't play soundboard clip", err);
    } finally {
        if (!started) soundLimiter.done(userId);
    }
}

interface SoundboardPlay {
    userId: string;
    mxcUrl: string;
    shortcode: string;
    /** The sender's emoji for the sound, when they sent one. */
    emoji?: string;
}
type SoundboardHeardCb = (sound: SoundboardPlay) => void;
const soundboardPlaySubscribers = new Set<SoundboardHeardCb>();

/** Anyone in the call played a soundboard sound meant to be heard here
 *  (a gated-off join sound is not), ourselves included. For the speaking
 *  indicator. */
export function onSoundboardPlay(cb: SoundboardHeardCb): () => void {
    soundboardPlaySubscribers.add(cb);
    return () => soundboardPlaySubscribers.delete(cb);
}

function announceSoundboardPlay(play: SoundboardPlay): void {
    for (const cb of soundboardPlaySubscribers) {
        try {
            cb(play);
        } catch (err) {
            console.warn("[voice] soundboard play listener failed", err);
        }
    }
}
const soundboardHeardSubscribers = new Set<SoundboardHeardCb>();

/** Someone else in the call played a soundboard sound. */
export function onSoundboardHeard(cb: SoundboardHeardCb): () => void {
    soundboardHeardSubscribers.add(cb);
    return () => soundboardHeardSubscribers.delete(cb);
}

/** Decides whether someone else's soundboard play is heard here. Every gate
 *  runs; one returning false drops the clip (it is still reported as heard). */
type SoundboardPlayGate = (sound: SoundboardPlay) => boolean;
const soundboardPlayGates = new Set<SoundboardPlayGate>();

export function onSoundboardPlayGate(cb: SoundboardPlayGate): () => void {
    soundboardPlayGates.add(cb);
    return () => soundboardPlayGates.delete(cb);
}

const peerConnectedSubscribers = new Set<(userId: string) => void>();

/** A peer's LiveKit participant connected to the call. */
export function onPeerConnected(cb: (userId: string) => void): () => void {
    peerConnectedSubscribers.add(cb);
    return () => peerConnectedSubscribers.delete(cb);
}

/** Send data to everyone who receives us: on our SFU, or over the mesh
 *  connections they opened to us when we publish there. */
async function publishCallData(
    call: ActiveVoiceCall,
    payload: Uint8Array<ArrayBuffer>,
    opts: {
        reliable: boolean;
        topic: string;
        destinationIdentities?: string[];
    },
): Promise<void> {
    if (call.lkRoom)
        await call.lkRoom.localParticipant.publishData(payload, opts);
    if (call.mesh.publishing) await call.mesh.publishData(payload, opts);
    // Call data goes where our media goes: over the plugin transport we
    // publish on, when it can carry data.
    const plugin = call.pluginPublish
        ? call.pluginTransports.get(call.pluginPublish.key)
        : undefined;
    if (plugin?.carriesData) await plugin.publishData(payload, opts);
}

// ── Disconnect from voice (com.zam.call.kick) ───────────────────────────────

/** Unsubscribes the kick listener of the call we are in. */
let callKickUnsub: (() => void) | null = null;
/** Kick event ids already applied, so a re-emitted decryption acts once. */
const appliedKickIds = new Set<string>();

/** Publications this module unsubscribed because their device was kicked, so
 *  the window's end restores exactly those and nothing else (autoSubscribe is
 *  off, so the app decides what it subscribes to). */
const subscriptionsCutForKick = new WeakSet<object>();

/** Stop receiving a kicked device's media on every LiveKit room of the call,
 *  and restore it when the window ends. A shared SFU room carries every member,
 *  so this works per track publication rather than per room connection. */
function applyKickedSubscriptions(call: ActiveVoiceCall): void {
    for (const room of callLkRooms(call)) {
        for (const p of room.remoteParticipants.values()) {
            const identity = memberIdentity(p.identity);
            const userId = userIdFromIdentity(identity);
            const deviceId = identity.slice(identity.lastIndexOf(":") + 1);
            const kicked = isCallDeviceKicked(call.roomId, userId, deviceId);
            for (const pub of p.trackPublications.values()) {
                if (kicked && pub.isSubscribed) {
                    pub.setSubscribed(false);
                    subscriptionsCutForKick.add(pub);
                } else if (!kicked && subscriptionsCutForKick.has(pub)) {
                    subscriptionsCutForKick.delete(pub);
                    pub.setSubscribed(true);
                }
            }
        }
    }
}

/** Re-read who is in the call after a kick starts or its window ends. */
function refreshCallRoster(call: ActiveVoiceCall): void {
    voiceCallState.voiceTick++;
    void syncRemoteSfus(call);
}

function scheduleKickRefresh(roomId: string, endTs: number): void {
    setTimeout(
        () => {
            if (activeVoice?.roomId === roomId) refreshCallRoster(activeVoice);
        },
        Math.max(0, endTs - Date.now()) + 50,
    );
}

/** Calls already ending because we were removed, so one removal seen several
 *  ways (the kick event, our emptied membership, the SFU) toasts once. */
const removedCalls = new WeakSet<ActiveVoiceCall>();

/** We were removed from the call (a moderator, or the SFU): end it for good
 *  and say so. Final: leaving stops the SDK's membership manager, which would
 *  otherwise re-send the membership the moderator emptied ("force re-join"),
 *  and nothing reconnects LiveKit after a leave. */
function endCallRemoved(call: ActiveVoiceCall, message: string): void {
    if (activeVoice !== call || removedCalls.has(call)) return;
    removedCalls.add(call);
    void leaveVoiceCall()
        .then(() => showToast(message))
        .catch(() => {});
}

/** A call membership state event in the call's room: when another user
 *  emptied ours (disconnectFromVoice does), we were removed. Covers a kick
 *  event this device missed or has not seen yet. */
function onOwnMemberStateEvent(
    call: ActiveVoiceCall,
    event: MatrixEvent,
): void {
    if (activeVoice !== call || !matrixClient) return;
    if (event.getRoomId() !== call.roomId) return;
    if (event.getType() !== EventType.GroupCallMemberPrefix) return;
    const eventId = event.getId();
    if (eventId && call.memberStateAtJoin.has(eventId)) return;
    const me = matrixClient.getUserId();
    const myDevice = matrixClient.getDeviceId();
    if (!me || !myDevice) return;
    const actor = callMembershipRemovedBy(
        {
            stateKey: event.getStateKey() ?? "",
            sender: event.getSender() ?? "",
            content: event.getContent(),
            ts: event.getTs(),
        },
        me,
        myDevice,
        Date.now(),
    );
    if (!actor) return;
    const room = matrixClient.getRoom(call.roomId);
    if (!room) return;
    const permitted = canDisconnectFromVoice(
        { userId: actor, rank: getUserPowerRank(room, actor) },
        { userId: me, rank: getUserPowerRank(room, me) },
        getRoomPowerLevels(room),
    );
    if (!permitted) return;
    endCallRemoved(
        call,
        t("callKick.removedFromVoice", { name: getMemberName(room, actor) }),
    );
}

/** A `com.zam.call.kick` in the call's room. Applied only when it is live, and
 *  only when its sender met the kick bar at the moment it arrived. */
function onCallKickEvent(event: MatrixEvent, room: Room): void {
    if (event.getType() !== CALL_KICK_EVENT_TYPE) return;
    const call = activeVoice;
    if (!call || call.roomId !== room.roomId || !matrixClient) return;
    const eventId = event.getId();
    if (eventId) {
        if (appliedKickIds.has(eventId)) return;
        if (appliedKickIds.size > 500) appliedKickIds.clear();
        appliedKickIds.add(eventId);
    }
    const kick = parseCallKickContent(event.getContent());
    const now = Date.now();
    if (!kick || !isLiveCallKick(event.getTs(), now)) return;
    const actor = event.getSender();
    if (!actor) return;
    const permitted = canDisconnectFromVoice(
        { userId: actor, rank: getUserPowerRank(room, actor) },
        { userId: kick.user_id, rank: getUserPowerRank(room, kick.user_id) },
        getRoomPowerLevels(room),
    );
    if (!permitted) return;

    const me = matrixClient.getUserId();
    const myDevice = matrixClient.getDeviceId();
    if (
        kick.user_id === me &&
        (!kick.device_id || kick.device_id === myDevice)
    ) {
        const name = getMemberName(room, actor);
        endCallRemoved(call, t("callKick.removedFromVoice", { name }));
        return;
    }
    const end = recordCallKick(room.roomId, kick.user_id, kick.device_id, now);
    scheduleKickRefresh(room.roomId, end);
    refreshCallRoster(call);
}

/** Who receives what we publish, over any transport. */
function callSubscriberIdentities(call: ActiveVoiceCall): string[] {
    const plugin = call.pluginPublish
        ? call.pluginTransports.get(call.pluginPublish.key)
        : undefined;
    return [
        ...(call.lkRoom
            ? [...call.lkRoom.remoteParticipants.values()].map(
                  (p) => p.identity,
              )
            : []),
        ...call.mesh.subscriberIdentities(),
        ...(plugin?.carriesData ? plugin.subscriberIdentities() : []),
    ];
}

/** Play a sound for everyone in the call, and for ourselves. False when not
 *  in a call or the send failed. */
export async function playSoundboardSound(sound: Sound): Promise<boolean> {
    const call = activeVoice;
    const me = matrixClient?.getUserId();
    if (!call || !me) return false;
    try {
        await publishCallData(
            call,
            encodeSoundboardMessage({
                mxcUrl: sound.mxcUrl,
                shortcode: sound.name,
                ...(sound.emoji ? { emoji: sound.emoji } : {}),
            }),
            { reliable: true, topic: SOUNDBOARD_TOPIC },
        );
    } catch (err) {
        console.warn("[voice] couldn't send soundboard clip", err);
        return false;
    }
    void playSoundboardClip(call, me, sound.mxcUrl);
    announceSoundboardPlay({
        userId: me,
        mxcUrl: sound.mxcUrl,
        shortcode: sound.name,
        ...(sound.emoji ? { emoji: sound.emoji } : {}),
    });
    return true;
}

export function setParticipantSoundVolume(
    userId: string,
    volume: number,
): void {
    const current = participantAudio.get(userId) ?? DEFAULT_PARTICIPANT_AUDIO;
    participantAudio.set(userId, withSoundVolume(current, volume));
}

// How long a join waits for the noise filter model (see joinVoiceCall).
const DENOISE_JOIN_WAIT_MS = 10_000;

// Retry an SFU we lost or couldn't reach, while the call still needs it.
const REMOTE_SFU_RETRY_MS = 10_000;

type RtcSession = ReturnType<MatrixClient["matrixRTC"]["getRoomSession"]>;

/** Where each of the session's members publishes, in membership order
 *  (oldest first); see memberPublishTransport. */
function memberPublishTransports(
    session: RtcSession,
    room: Room | null,
): unknown[] {
    // A legacy m.call.member's focus_active, which CallMembership no longer
    // exposes, read off the state event it was parsed from. An m.rtc.member
    // is a sticky event, not state, so it finds none (and has no such field).
    const focusSelections = new Map<string, string>();
    for (const ev of room?.currentState.getStateEvents(
        EventType.GroupCallMemberPrefix,
    ) ?? []) {
        const selection = ev.getContent().focus_active?.focus_selection;
        const id = ev.getId();
        if (id) focusSelections.set(id, String(selection));
    }
    const members = session.memberships.map((m) => ({
        transports: m.transports,
        focusSelection: focusSelections.get(m.eventId) ?? null,
    }));
    return members.map((_, i) => memberPublishTransport(members, i));
}

/** Forget a LiveKit connection's views (it disconnected or isn't wanted). */
function dropLkTransport(
    call: ActiveVoiceCall,
    lkRoom: LivekitRoom,
    immediate = false,
): void {
    const transport = call.lkTransports.get(lkRoom);
    call.lkTransports.delete(lkRoom);
    if (transport) call.speakersByRoom.delete(transport);
    const worker = roomWorkers.get(lkRoom);
    if (worker) {
        roomWorkers.delete(lkRoom);
        call.e2ee?.releaseWorker(worker, immediate);
    }
}

type RtcMembership = RtcSession["memberships"][number];

/**
 * For each membership: whether its mesh transport may be used, i.e. the
 * device it names sent the member event (MSC4575). Only an encrypted event
 * says which device sent it, as the Megolm sender key; a legacy
 * m.call.member state event is never encrypted and passes.
 */
async function meshSendersMatch(
    memberships: readonly RtcMembership[],
): Promise<boolean[]> {
    const senderKeys = memberships.map((m) => {
        if (!meshTransportOf(m.transports, m.deviceId)) return null;
        // CallMembership keeps its event private; the key is all we read.
        const event = (m as unknown as { matrixEvent?: unknown }).matrixEvent;
        const getSenderKey = (event as { getSenderKey?: () => string | null })
            ?.getSenderKey;
        return typeof getSenderKey === "function"
            ? getSenderKey.call(event)
            : null;
    });
    const users = [
        ...new Set(
            memberships.filter((_, i) => senderKeys[i]).map((m) => m.userId),
        ),
    ];
    const crypto = matrixClient?.getCrypto();
    const devices =
        users.length > 0 && crypto
            ? await crypto.getUserDeviceInfo(users, true).catch(() => null)
            : null;
    return memberships.map((m, i) =>
        meshSenderDeviceMatches(
            senderKeys[i],
            devices?.get(m.userId)?.get(m.deviceId)?.getIdentityKey(),
        ),
    );
}

/**
 * A legacy m.call.member's created_ts, which a refresh keeps and only a
 * rejoin changes; the mesh restarts its message count to a member who
 * rejoined. Undefined for a sticky m.rtc.member, whose timestamp is the
 * event's own and changes on every refresh.
 */
function legacyMembershipSince(m: RtcMembership): number | undefined {
    // CallMembership keeps its kind private.
    const kind = (m as unknown as { membershipData?: { kind?: unknown } })
        .membershipData?.kind;
    if (kind !== "session") return undefined;
    const since = m.createdTs();
    return Number.isFinite(since) ? since : undefined;
}

/** The latest syncRemoteSfus run per call: an older one that waited on the
 *  device check mustn't apply after it. */
const remoteSyncRun = new WeakMap<ActiveVoiceCall, number>();

/** Bring `call`'s receiving connections in line with where the other
 *  members publish: connect to new SFUs, drop ones nobody uses any more,
 *  and receive over the mesh whoever publishes only there. */
async function syncRemoteSfus(call: ActiveVoiceCall): Promise<void> {
    if (activeVoice !== call || !matrixClient) return;
    const run = (remoteSyncRun.get(call) ?? 0) + 1;
    remoteSyncRun.set(call, run);
    rememberCallMembers(call);
    const memberships = [...call.session.memberships];
    const sendersMatch = await meshSendersMatch(memberships);
    if (
        activeVoice !== call ||
        !matrixClient ||
        remoteSyncRun.get(call) !== run
    )
        return;
    const me = matrixClient.getUserId();
    const myDevice = matrixClient.getDeviceId();
    const published = memberPublishTransports(
        { memberships } as RtcSession,
        matrixClient.getRoom(call.roomId),
    );
    const others = memberships
        .map((m, i) => ({
            m,
            transport: published[i],
            senderOk: sendersMatch[i],
        }))
        .filter(
            ({ m }) =>
                !(m.userId === me && m.deviceId === myDevice) &&
                // A device a moderator disconnected is not received, over any
                // transport, until its kick window ends.
                !isCallDeviceKicked(call.roomId, m.userId, m.deviceId),
        );
    // Connecting to an SFU sends our OpenID token to it, so a member may only
    // name one its own homeserver advertises (sfuAdvertisedBy). Any other
    // named SFU is dropped, and we listen on our own SFU in its place.
    const checks = await Promise.all(
        others.map(async ({ m, transport }) => {
            const named = pickLivekitTransport([transport], [], call.roomId);
            if (!named) return true; // not an SFU; remoteLivekitTargets skips it
            // A WebSocket-URL SFU gets its token from our homeserver, which
            // checks the named server is in the room; no OpenID goes there.
            if (isWsSfuUrl(named.serviceUrl)) return true;
            return sfuAdvertisedBy(m.userId, named.serviceUrl);
        }),
    );
    if (
        activeVoice !== call ||
        !matrixClient ||
        remoteSyncRun.get(call) !== run
    )
        return;
    const verified = others.map(({ m, transport }, i) => {
        if (!checks[i]) return null;
        // Tokens for a WebSocket-URL SFU name its server: the member's own
        // unless the transport says otherwise.
        const named = pickLivekitTransport([transport], [], call.roomId);
        if (named && isWsSfuUrl(named.serviceUrl) && !named.serverName)
            return {
                ...(transport as object),
                server_name: serverName(m.userId),
            };
        return transport;
    });
    const wanted = remoteLivekitTargets(verified, call.publishKey, call.roomId);
    if (checks.some((ok) => !ok)) {
        const own = pickOwnLivekitTransport(
            await configuredRtcFoci(),
            call.roomId,
        );
        if (activeVoice !== call || remoteSyncRun.get(call) !== run) return;
        if (own) {
            const key = livekitTargetKey(own);
            if (key !== call.publishKey && !wanted.has(key))
                wanted.set(key, own);
        }
    }
    for (const [key, lkRoom] of call.remotes) {
        if (wanted.has(key)) continue;
        call.remotes.delete(key);
        dropLkTransport(call, lkRoom);
        void lkRoom.disconnect().catch(() => {});
    }
    const open = callLkRooms(call);
    for (const [key, covering] of call.remotesCovered)
        if (!wanted.has(key) || !open.includes(covering))
            call.remotesCovered.delete(key);
    for (const [key, target] of wanted)
        if (
            !call.remotes.has(key) &&
            !call.remotesCovered.has(key) &&
            !call.remotesConnecting.has(key) &&
            !call.remotesRemoved.has(key)
        )
            void connectRemoteSfu(call, key, target);
    applyKickedSubscriptions(call);
    syncMesh(
        call,
        others.map(({ m, transport, senderOk }) => ({
            userId: m.userId,
            deviceId: m.deviceId,
            memberId: m.memberId,
            since: legacyMembershipSince(m),
            overMesh:
                senderOk &&
                receivesOverMesh(transport, m.transports, m.deviceId),
        })),
    );
    syncPluginTransports(
        call,
        others.map(({ m, transport }) => ({
            userId: m.userId,
            deviceId: m.deviceId,
            memberId: m.memberId,
            picked: transport,
        })),
    );
    notifyCallMutes(call);
    notifyCallVideo(call);
    notifyCallSpeakers(call);
}

/** Calls already told that relay-only left someone unreachable. */
const meshUnreachableNotified = new WeakSet<ActiveVoiceCall>();

/** Tell the mesh who is in the call and whom to receive. Receiving someone
 *  new over the mesh shows them our IP address, so it waits for the user's
 *  yes when they haven't given it for this call. */
function syncMesh(
    call: ActiveVoiceCall,
    others: {
        userId: string;
        deviceId: string;
        memberId: string;
        since?: number;
        overMesh: boolean;
    }[],
): void {
    const unasked = others.filter(
        (o) =>
            o.overMesh && !call.meshConsent && !call.meshAsked.has(o.memberId),
    );
    if (unasked.length > 0) {
        for (const o of unasked) call.meshAsked.add(o.memberId);
        void homeserverTurn()
            .then((turn) =>
                requestMeshConsent({
                    joining: false,
                    publishing: false,
                    ...meshConsentServers(turn),
                }),
            )
            .then((answer) => {
                if (answer !== "allow" || activeVoice !== call) return;
                call.meshConsent = true;
                void syncRemoteSfus(call);
            });
    }
    const members: MeshMember[] = others.map((o) => ({
        userId: o.userId,
        deviceId: o.deviceId,
        memberId: o.memberId,
        since: o.since,
        subscribe: o.overMesh && call.meshConsent,
    }));
    call.mesh.setMembers(members);
    // Relay-only with nothing to relay through: say why they stay silent.
    if (members.some((m) => m.subscribe) && !meshUnreachableNotified.has(call))
        void callIceConfig().then((config) => {
            if (config || activeVoice !== call) return;
            if (meshUnreachableNotified.has(call)) return;
            meshUnreachableNotified.add(call);
            notifyVoiceNotice(t("voiceCall.meshPeerUnreachable"));
        });
}

/** Plugin transports (call/pluginTransport.ts): one instance per
 *  registered transport that we publish on or someone else does, made once
 *  the user agreed to it for this call. Instances of unregistered
 *  transports close. */
function syncPluginTransports(
    call: ActiveVoiceCall,
    others: {
        userId: string;
        deviceId: string;
        memberId: string;
        picked: unknown;
    }[],
): void {
    if (!matrixClient) return;
    const entries = registeredPluginTransports();
    for (const [key, inst] of call.pluginTransports) {
        if (entries.includes(inst.entry)) continue;
        call.pluginTransports.delete(key);
        call.speakersByRoom.delete(inst);
        void inst.close();
        if (inst.publishing)
            notifyVoiceNotice(
                t("voiceCall.pluginTransportGone", {
                    label: inst.entry.factory.label,
                }),
            );
    }
    const userId = matrixClient.getUserId()!;
    const deviceId = matrixClient.getDeviceId()!;
    for (const entry of entries) {
        const members: PluginTransportMember[] = others.map((o) => {
            const p = pickedPluginTransport(o.picked, o.deviceId);
            const on = p?.key === entry.key;
            return {
                userId: o.userId,
                deviceId: o.deviceId,
                memberId: o.memberId,
                publishes: on,
                data: on ? (p?.data ?? null) : null,
            };
        });
        const ours = call.pluginPublish === entry;
        const existing = call.pluginTransports.get(entry.key);
        if (existing) {
            existing.setMembers(members);
            continue;
        }
        if (!ours && !members.some((m) => m.publishes)) continue;
        if (!call.pluginAllowed.has(entry.key)) {
            askPluginTransport(call, entry);
            continue;
        }
        const inst: PluginTransportInstance = new PluginTransportInstance(
            entry,
            {
                client: matrixClient,
                roomId: call.roomId,
                slotId: call.session.slotId,
                own: { userId, deviceId, memberId: `${userId}:${deviceId}` },
                local: ours ? call.pluginLocal : null,
                listener: callListener(call, () => inst),
            },
        );
        call.pluginTransports.set(entry.key, inst);
        inst.setMembers(members);
        try {
            inst.start();
        } catch (err) {
            console.error(
                `[plugin ${entry.pluginId}] transport "${entry.factory.id}" create threw`,
                err,
            );
            call.pluginTransports.delete(entry.key);
            void inst.close();
            notifyVoiceNotice(
                t("voiceCall.pluginTransportFailed", {
                    label: entry.factory.label,
                }),
            );
        }
    }
}

/** Ask, once per call, before receiving someone over a plugin transport. */
function askPluginTransport(
    call: ActiveVoiceCall,
    entry: RegisteredTransport,
): void {
    if (call.pluginAsked.has(entry.key)) return;
    call.pluginAsked.add(entry.key);
    void requestMeshConsent({
        joining: false,
        publishing: false,
        plugin: pluginConsentInfo(entry),
    }).then((answer) => {
        if (answer !== "allow" || activeVoice !== call) return;
        call.pluginAllowed.add(entry.key);
        void syncRemoteSfus(call);
    });
}

function pluginConsentInfo(entry: RegisteredTransport): {
    label: string;
    exposesIp: boolean;
    thirdParty: string | null;
} {
    return {
        label: entry.factory.label,
        exposesIp: entry.factory.privacy.exposesIp,
        thirdParty: entry.factory.privacy.thirdParty,
    };
}

/** A plugin's answer; one that takes longer than `ms` counts as none. */
function pluginAnswer<T>(
    fn: () => T | Promise<T>,
    ms: number,
): Promise<T | undefined> {
    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => resolve(undefined), ms);
        Promise.resolve()
            .then(fn)
            .then(
                (v) => {
                    clearTimeout(timer);
                    resolve(v);
                },
                (err: unknown) => {
                    clearTimeout(timer);
                    reject(err);
                },
            );
    });
}

/**
 * Whether we publish on a plugin transport in `roomId`: the first one whose
 * `use` says so, once the user agrees. "cancel": the user didn't join.
 */
async function choosePluginPublish(
    roomId: string,
): Promise<{ entry: RegisteredTransport; data: unknown } | null | "cancel"> {
    for (const entry of registeredPluginTransports()) {
        const { factory } = entry;
        const use = factory.use;
        if (!use) continue;
        let wants: unknown = false;
        try {
            wants = await pluginAnswer(
                () => use.call(factory, { roomId }),
                3000,
            );
        } catch (err) {
            console.error(
                `[plugin ${entry.pluginId}] transport use threw`,
                err,
            );
        }
        if (wants !== true) continue;
        const answer = await requestMeshConsent({
            joining: true,
            publishing: true,
            plugin: pluginConsentInfo(entry),
        });
        if (answer === "cancel") return "cancel";
        if (answer !== "allow") return null;
        const describe = factory.describe;
        let data: unknown = null;
        try {
            if (describe)
                data = await pluginAnswer(
                    () => describe.call(factory, { roomId }),
                    10_000,
                );
        } catch (err) {
            console.error(
                `[plugin ${entry.pluginId}] transport describe threw`,
                err,
            );
            notifyVoiceNotice(
                t("voiceCall.pluginTransportFailed", { label: factory.label }),
            );
            return null;
        }
        return { entry, data };
    }
    return null;
}

// A plugin transport registered or unregistered mid-call: apply it now.
onPluginTransportsChange(() => {
    if (activeVoice) void syncRemoteSfus(activeVoice);
});

/** The connection we already have to the room `lkRoom` just joined, when its
 *  address didn't give that away. */
async function sameRoom(
    call: ActiveVoiceCall,
    lkRoom: LivekitRoom,
): Promise<LivekitRoom | null> {
    const sidOf = (r: LivekitRoom) =>
        Promise.race([
            r.getSid().catch(() => ""),
            new Promise<string>((done) => setTimeout(done, 2000, "")),
        ]);
    const sid = await sidOf(lkRoom);
    if (!sid) return null;
    for (const r of callLkRooms(call))
        if (r !== lkRoom && (await sidOf(r)) === sid) return r;
    return null;
}

async function connectRemoteSfu(
    call: ActiveVoiceCall,
    key: string,
    target: LivekitTarget,
): Promise<void> {
    call.remotesConnecting.add(key);
    const e2eeOptions = call.e2ee?.roomOptions();
    const lkRoom = new call.lk.Room({
        ...(e2eeOptions ? { e2ee: e2eeOptions } : {}),
        adaptiveStream: settingsState.adaptiveStream,
        ...SEPARATE_PEER_CONNECTIONS,
    });
    if (e2eeOptions) roomWorkers.set(lkRoom, e2eeOptions.worker);
    try {
        const { url, jwt } = await fetchSfuJwt(target, callSlot(call));
        if (activeVoice !== call) {
            dropLkTransport(call, lkRoom, true);
            return;
        }
        // The room we are in already, by its other address: a second
        // connection would play everyone twice.
        const roomKey = livekitRoomKey(url, jwt);
        const covering = callLkRooms(call).find(
            (r) => roomKey !== null && roomKeyOf.get(r) === roomKey,
        );
        if (covering) {
            call.remotesCovered.set(key, covering);
            const worker = roomWorkers.get(lkRoom);
            if (worker) {
                roomWorkers.delete(lkRoom);
                call.e2ee?.releaseWorker(worker, true);
            }
            return;
        }
        roomKeyOf.set(lkRoom, roomKey);
        wireCallMedia(call, lkRoom);
        lkRoom.on(call.lk.RoomEvent.Disconnected, (reason) => {
            // Dropped by the SFU or the network (our own disconnects remove
            // the entry first): forget it and try again shortly. Removed by
            // that SFU on purpose: stay away from it for the rest of the call.
            if (call.remotes.get(key) !== lkRoom) return;
            call.remotes.delete(key);
            dropLkTransport(call, lkRoom);
            notifyCallMutes(call);
            notifyCallVideo(call);
            notifyCallSpeakers(call);
            if (reason === call.lk.DisconnectReason.PARTICIPANT_REMOVED) {
                call.remotesRemoved.add(key);
                return;
            }
            setTimeout(() => void syncRemoteSfus(call), REMOTE_SFU_RETRY_MS);
        });
        await bypassProxyFor(url);
        if (call.e2ee) await lkRoom.setE2EEEnabled(true);
        sfuUrlOf.set(lkRoom, url);
        await lkRoom.connect(url, jwt);
        if (activeVoice !== call) {
            await lkRoom.disconnect().catch(() => {});
            dropLkTransport(call, lkRoom);
            return;
        }
        const twin = await sameRoom(call, lkRoom);
        if (activeVoice !== call || twin) {
            if (twin) call.remotesCovered.set(key, twin);
            dropLkTransport(call, lkRoom);
            await lkRoom.disconnect().catch(() => {});
            return;
        }
        call.remotes.set(key, lkRoom);
        scanPluginDataTracks(lkRoom);
        notifyCallMutes(call);
        // Listen-only here: we announce nothing on this SFU (the people
        // on it also listen on ours), but read what its people announce.
        notifyCallWatchers(call);
        notifyCallEncryption(call);
        call.remoteFailuresNotified.delete(key);
        // Settles anything that changed while connecting (incl. the SFU no
        // longer being wanted) and refreshes the merged views.
        void syncRemoteSfus(call);
    } catch (err) {
        await lkRoom.disconnect().catch(() => {});
        dropLkTransport(call, lkRoom, true);
        if (activeVoice !== call) return;
        console.warn("[voice] couldn't connect to", target.serviceUrl, err);
        if (!call.remoteFailuresNotified.has(key)) {
            call.remoteFailuresNotified.add(key);
            let server = target.serviceUrl;
            try {
                server = new URL(target.serviceUrl).host;
            } catch {
                /* not a URL: show it as-is */
            }
            notifyVoiceNotice(t("client.couldNotReachCallServer", { server }));
        }
        setTimeout(() => void syncRemoteSfus(call), REMOTE_SFU_RETRY_MS);
    } finally {
        call.remotesConnecting.delete(key);
    }
}

/**
 * Join the MatrixRTC voice call in a room.
 *
 * Resolves without joining when superseded mid-flight by a newer
 * `joinVoiceCall` or an explicit `leaveVoiceCall`; rejects on JWT or SFU
 * failure. A microphone that can't be had doesn't stop the join: the call
 * starts muted (`onCallMicUnavailable`). Observe the actual state via
 * `onVoiceConnStateChanged` / `getActiveVoiceRoomId`, not the returned
 * promise.
 */
/** How long a join waits for a room the first sync has not delivered yet. */
const JOIN_ROOM_WAIT_MS = 20_000;

/**
 * The room to join, waiting for it when it is not in the store yet. A call
 * answered from a notification (Bark's ring on iOS, a CallKit answer) can
 * start the app cold, and the join then runs before sync has the room.
 */
async function roomForJoin(
    client: MatrixClient,
    roomId: string,
): Promise<Room | null> {
    const handle = waitForRoomArrival<Room>(roomId, client.getRoom(roomId));
    if (handle.settled()) return handle.result;
    const onRoom = (room: Room) => handle.onRoomArrived(room.roomId, room);
    const timer = setTimeout(() => handle.onTimeout(), JOIN_ROOM_WAIT_MS);
    client.on(ClientEvent.Room, onRoom);
    try {
        return await handle.result;
    } finally {
        clearTimeout(timer);
        client.off(ClientEvent.Room, onRoom);
    }
}

export async function joinVoiceCall(roomId: string): Promise<void> {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    const owner = matrixClient;
    const room = await roomForJoin(owner, roomId);
    if (!room || matrixClient !== owner)
        throw new Error(t("client.unknownRoom"));
    const seq = ++voiceJoinSeq;
    // Start the chunk fetch now so it overlaps leaveVoiceCallInternal(), the
    // mic permission prompt and configuredRtcFoci(); it is awaited just
    // before the Room is constructed. The no-op catch only stops an
    // unhandled rejection if we bail out before that await — awaiting this
    // same promise below still throws.
    const livekitLoad = livekit.load();
    livekitLoad.catch(() => {});
    // The sticky-membership probe (only when the debug toggle is on) overlaps
    // the same startup I/O; it is awaited before the join. Never rejects.
    const stickyProbe = settingsState.stickyCallMembership
        ? stickyEventsAdvertised()
        : null;
    // Same for the noise filter: compiled now, awaited before the mic exists
    // so the call never starts unfiltered. Bounded, so a first download on a
    // slow link delays the join rather than blocking it.
    const joinChain = planMicProcessing(
        callNoiseMode(),
        settingsState.micGainMode,
        deepFilterSupported(),
        micTuning(),
    ).chain;
    const joinDenoise = joinChain?.denoise;
    const denoiseLoad = joinDenoise
        ? prepareDenoiser(
              joinDenoise,
              DENOISE_JOIN_WAIT_MS,
              joinChain?.feGpu ?? false,
              joinChain?.feNpu ?? false,
              joinChain?.phone ?? false,
          )
        : Promise.resolve(false);
    await leaveVoiceCallInternal();
    if (seq !== voiceJoinSeq) return; // superseded while leaving

    // Settle the mic permission before announcing membership. Refusing it (or
    // having no mic) still joins: listening and screen sharing don't need one.
    let micFailure: { err: unknown } | null = null;
    try {
        const probe = await navigator.mediaDevices.getUserMedia({
            audio: true,
        });
        probe.getTracks().forEach((t) => t.stop());
    } catch (err) {
        console.warn("Joining the call without a microphone:", err);
        micFailure = { err };
    }
    if (seq !== voiceJoinSeq) return;

    const session = matrixClient.matrixRTC.getRoomSession(room);
    const foci = await configuredRtcFoci();
    if (seq !== voiceJoinSeq) return;
    // Multi-SFU: publish on our own homeserver's SFU (the only one whose
    // lk-jwt-service lets us publish) and listen on everyone else's. A
    // homeserver without one publishes on full mesh instead (MSC4575):
    // another homeserver's SFU only gives us a listen-only token.
    const sfuTarget = pickOwnLivekitTransport(foci, roomId);
    // A plugin transport (zam.call.registerTransport) the plugin wants us
    // to publish on here, if the user agrees: then not on the SFU.
    const viaPlugin = await choosePluginPublish(roomId);
    if (seq !== voiceJoinSeq || viaPlugin === "cancel") return;
    const target = viaPlugin ? null : sfuTarget;

    const userId = matrixClient.getUserId()!;
    const deviceId = matrixClient.getDeviceId()!;
    // Peer-to-peer connections show our IP address to the other end: ask
    // before opening any. Who we'd receive over the mesh is known from the
    // memberships already there.
    const memberships = [...session.memberships];
    const sendersMatch = await meshSendersMatch(memberships);
    if (seq !== voiceJoinSeq) return;
    const picked = memberPublishTransports({ memberships } as RtcSession, room);
    const othersOverMesh = memberships
        .map((m, i) => ({ m, transport: picked[i], senderOk: sendersMatch[i] }))
        .filter(({ m }) => !(m.userId === userId && m.deviceId === deviceId))
        .map(
            ({ m, transport, senderOk }) =>
                senderOk &&
                receivesOverMesh(transport, m.transports, m.deviceId),
        );
    let meshConsent = false;
    if (joinUsesMesh({ ownHasSfu: !!target || !!viaPlugin, othersOverMesh })) {
        const answer = await requestMeshConsent({
            joining: true,
            publishing: !target && !viaPlugin,
            ...meshConsentServers(await homeserverTurn()),
        });
        if (seq !== voiceJoinSeq || answer === "cancel") return;
        meshConsent = answer === "allow";
    }
    const iceConfig = await callIceConfig();
    if (seq !== voiceJoinSeq) return;
    if (!target && !viaPlugin && !iceConfig)
        throw new Error(t("voiceCall.meshNeedsTurn"));

    // Snapshot the call's non-self peers BEFORE our own membership publishes,
    // so we can tell "starting a call" (ring the peer) from "answering one"
    // (stay silent). See the ring-send after session.join below.
    const callPeersBeforeJoin = getRoomCallMemberships(room)
        .map((m) => m.userId)
        .filter((id) => id !== userId);
    const lk = await livekitLoad;
    await denoiseLoad;
    if (seq !== voiceJoinSeq) return; // superseded while loading livekit
    // Sticky membership only when the toggle is on AND this homeserver
    // advertises MSC4354; otherwise the membership stays a state event.
    const unstableSendStickyEvents = stickyProbe ? await stickyProbe : false;
    if (seq !== voiceJoinSeq) return;
    // A GPU-process exit since the last call left this window's WebRTC in
    // software; this call's peer connections come from a fresh window.
    ensureFreshWebrtcRealm();
    const localCodecs = await localVideoCodecs(lk);
    platformBlocked = await platformUndecodable();
    if (seq !== voiceJoinSeq) return;
    // Element Call's rule: a call in an encrypted room is encrypted end to
    // end. Sending plain media into it would leave everyone else unable to
    // play ours, so a device that can't encrypt doesn't join. (The mesh is
    // end to end by itself: DTLS keyed over Olm.)
    const encrypted = room.hasEncryptionStateEvent();
    if (encrypted && !lk.isE2EESupported()) {
        throw new Error(tForPlatform("client.encryptedCallsUnsupported"));
    }
    const e2ee = encrypted ? await setupCallE2EE(lk, session) : null;
    if (seq !== voiceJoinSeq) {
        e2ee?.stop();
        return;
    }
    const micPlan = planMicProcessing(
        callNoiseMode(),
        settingsState.micGainMode,
        deepFilterSupported(),
        micTuning(),
    );
    const audioCaptureDefaults = {
        deviceId: settingsState.audioInputDeviceId ?? undefined,
        noiseSuppression: micPlan.noiseSuppression,
        echoCancellation: settingsState.echoCancellation,
        autoGainControl: micPlan.autoGainControl,
        // LiveKit's own defaults turn this on, which would stack the
        // platform's voice isolation on top of our denoiser (and make the
        // call sound different from the settings mic test, which never
        // asks for it).
        voiceIsolation: false,
        // No `processor` here: see setCallMicEnabled.
    };
    // `encryption` also covers data messages (LiveKit reads the two as one
    // setup). `e2ee` stays because LiveKit checks only that one to turn off
    // simulcast on iOS below 17.2.
    const e2eeOptions = target ? e2ee?.roomOptions() : undefined;
    const lkRoom = target
        ? new lk.Room({
              ...(e2eeOptions
                  ? { e2ee: e2eeOptions, encryption: e2eeOptions }
                  : {}),
              audioCaptureDefaults,
              // Each video publish sets its own backup codec
              // (videoCodecPublishOptions).
              // Speech, not the SDK's music preset: a lower bitrate that
              // holds up on lossy links. RED (redundancy that recovers
              // losses) doubles the audio bitrate, so it is off until the
              // link loses packets (sampleAudioRedundancy). Encrypted calls
              // never get RED, since LiveKit disables it under E2EE; they
              // carry the earlier frames in each packet's padding instead
              // (audio/redundancy).
              publishDefaults: {
                  backupCodec: false,
                  audioPreset: lk.AudioPresets.speech,
                  dtx: true,
                  red: false,
              },
              // Stop encoding simulcast layers (and codecs) no subscriber
              // is watching. Only this room publishes; remote SFUs are
              // receive-only.
              dynacast: true,
              // Receive side: subscribe at the size each tile is drawn at,
              // and pause video that is off screen. Needs track.attach()
              // (videoTrack).
              adaptiveStream: settingsState.adaptiveStream,
              ...SEPARATE_PEER_CONNECTIONS,
          })
        : null;
    // The worker that encodes this room's media, for a native screen share.
    if (lkRoom && e2eeOptions) roomWorkers.set(lkRoom, e2eeOptions.worker);
    const local = lkRoom
        ? livekitLocalPublisher(lk, lkRoom)
        : standaloneLocalPublisher(lk, audioCaptureDefaults);
    voiceOutputDeviceId = settingsState.audioOutputDeviceId;
    voiceOutputVolume = settingsState.callOutputVolume;
    voiceNormalize = settingsState.normalizeCallAudio;
    soundNormalize = settingsState.normalizeSoundboard;
    shareVocalCut = vocalCutMode(
        settingsState.shareVocalCut,
        settingsState.shareVocalCutOnlyTalking,
    );
    // The SDK's MembershipManager gives up for good on some failures (e.g.
    // a 403 on the call.member state PUT in rooms where we lack power) and
    // only reports it via this session event — without it we'd stay
    // connected to LiveKit, audible but invisible to everyone else.
    const onMmError = (err: unknown) => {
        if (activeVoice !== call) return;
        console.error("Voice call membership failed:", err);
        const detail = matrixErrorMessage(
            err,
            t("client.theServerRejectedItYouMay"),
        );
        for (const cb of voiceErrorSubscribers)
            cb(t("client.callMembershipFailed", { detail }));
        void leaveVoiceCall();
    };
    const onMyMembership = (room: Room, membership: string) => {
        // Someone removed me (kick/ban) or I left elsewhere while in this
        // call: the SFU connection + mic would otherwise stay live in a room
        // I'm no longer in. Tear down and say why.
        if (activeVoice !== call || room.roomId !== call.roomId) return;
        const me = matrixClient!.getUserId();
        if (!me) return;
        // Prefer the member object's cached event, but fall back to the live
        // state event — either can be missing after I leave from another device.
        const sender =
            room.getMember(me)?.events?.member?.getSender() ??
            room.currentState.getStateEvents("m.room.member", me)?.getSender();
        const msg = callEndedMembershipMessage(membership, sender, me);
        if (!msg) return;
        for (const cb of voiceErrorSubscribers) cb(msg);
        void leaveVoiceCall();
    };
    const memberId = `${userId}:${deviceId}`;
    const meshLocal = lkRoom ? null : meshLocalMedia(lk, local);
    const mesh: FullMeshTransport = new FullMeshTransport({
        client: matrixClient,
        roomId,
        slotId: session.slotId,
        own: { userId, deviceId, memberId },
        // Set below, once the call that holds the mesh exists; nothing
        // connects before setMembers.
        listener: null,
        local: meshLocal,
        rtcConfig: async (direct) => {
            const config = await callIceConfig(direct);
            if (!config) throw new Error("no ICE configuration");
            return config;
        },
    });
    const call: ActiveVoiceCall = {
        roomId,
        session,
        lkRoom,
        local,
        mesh,
        meshConsent: meshConsent || (!target && !viaPlugin),
        meshAsked: new Set(),
        lkTransports: new Map(),
        pluginTransports: new Map(),
        pluginPublish: viaPlugin?.entry ?? null,
        pluginLocal: viaPlugin ? meshLocal : null,
        pluginAllowed: new Set(viaPlugin ? [viaPlugin.entry.key] : []),
        pluginAsked: new Set(viaPlugin ? [viaPlugin.entry.key] : []),
        publishKey: target ? livekitTargetKey(target) : "",
        remotes: new Map(),
        remotesConnecting: new Set(),
        remoteFailuresNotified: new Set(),
        remotesRemoved: new Set(),
        remotesCovered: new Map(),
        speakersByRoom: new Map(),
        onMembershipsChanged: () => void syncRemoteSfus(call),
        lk,
        audioEls: new Set(),
        audioGraph: null,
        elsByIdentity: new Map(),
        elByTrack: new Map(),
        onMmError,
        onMyMembership,
        onMemberState: (event) => onOwnMemberStateEvent(call, event),
        memberStateAtJoin: new Set(
            (
                room.currentState.getStateEvents(
                    EventType.GroupCallMemberPrefix,
                ) ?? []
            )
                .filter((ev) =>
                    isDeviceCallMemberStateKey(
                        ev.getStateKey() ?? "",
                        userId,
                        deviceId,
                    ),
                )
                .map((ev) => ev.getId())
                .filter((id): id is string => !!id),
        ),
        codecs: localCodecs,
        e2ee,
        decryptErrors: new Map(),
        cleanups: [],
    };
    // The mesh's listener needed the call that holds the mesh.
    mesh.setListener(callListener(call, () => mesh));
    // Who was asked about at join counts as asked.
    for (const m of session.memberships) call.meshAsked.add(m.memberId);
    activeVoice = call;
    startLatticeWatching(call, matrixClient);
    callFilterLease?.();
    callFilterLease = acquireVoiceFilters();
    installDecodePreferences();
    ensureLocalSpeaking(call);
    startUploadSampling(call);
    ensureVoiceDeviceWatch();
    desiredMicMuted = !!micFailure || micClosedAtJoin();
    micGateOpen = micGateOpenAtJoin();
    desiredCameraOn = false;
    notifyVoiceConnState("connecting");
    if (micFailure) notifyCallMicUnavailable(micFailure.err);
    session.on("membership_manager_error" as never, onMmError as never);
    matrixClient.on("Room.myMembership" as never, onMyMembership as never);
    matrixClient.on("RoomState.events" as never, call.onMemberState as never);
    // Our own camera/screenshare tiles, whichever transport sends them.
    // Turning the camera off mutes it: an SFU room reports that as a
    // track event, standalone tracks through the mesh's view of them.
    local.onPublished(() => notifyCallVideo(call));
    meshLocal?.onChange(() => notifyCallVideo(call));
    local.onUnpublished((track) => {
        // However the share ended (our button, the OS's stop sharing),
        // its separately published audio ends with it.
        if (
            track.source === lk.Track.Source.ScreenShare &&
            !republishing.has(track.source)
        ) {
            stopShareAudio();
            // A file share that is unpublished from outside ends with its
            // playback (its own audio is unpublished with it).
            if (fileShareRun?.video === track) void stopFileShare();
        }
        notifyCallVideo(call);
    });

    try {
        // MSC4075 ring: if WE are the first into a DM call, the SDK sends an
        // rtc.notification ring once our membership lands, so the peer's
        // devices ring even with the app closed. It skips the ring itself if
        // someone else is already in the call by then; answering (a peer
        // already present at snapshot time) never asks for one.
        const ring = shouldRingPeers(
            getDirectRoomIds().has(roomId),
            callPeersBeforeJoin,
        );
        if (target) {
            await findSfuUrl(target, callSlot(call));
            if (seq !== voiceJoinSeq) return;
        }
        const transport = target
            ? ownLivekitMembership(target)
            : viaPlugin
              ? ownPluginTransport(
                    viaPlugin.entry.pluginId,
                    viaPlugin.entry.factory.id,
                    deviceId,
                    viaPlugin.data,
                )
              : ownMeshTransport(deviceId);
        // Advertises the SFU we publish on, as multi_sfu (or the mesh). A
        // client that reads multi_sfu takes foci_preferred[0], the same one.
        // We can receive over the mesh: say so in can_subscribe (MSC4575).
        advertiseMeshSubscribe();
        session.join({ userId, deviceId, memberId }, [transport], {
            membershipEventExpiryMs: 4 * 60 * 60 * 1000,
            // Debug toggle, gated on the homeserver's MSC4354 support.
            unstableSendStickyEvents,
            // Make our media key, send it to everyone's devices, and
            // report theirs (setupCallE2EE). Needed on the mesh too, to
            // read the SFUs of the others.
            manageMediaKeys: encrypted,
            ...(ring
                ? { notificationType: "ring" as const, callIntent: "audio" }
                : {}),
        });

        if (lkRoom && target) {
            await connectPublishingRoom(call, lkRoom, target, seq);
            if (seq !== voiceJoinSeq) return;
        }
        try {
            await setCallMicEnabled(call, !desiredMicMuted);
        } catch (err) {
            // The probe passed but the chosen device wouldn't open.
            console.warn("Joining the call without a microphone:", err);
            if (seq === voiceJoinSeq) {
                desiredMicMuted = true;
                notifyCallMicUnavailable(err);
            }
        }
        if (seq !== voiceJoinSeq) {
            await lkRoom?.disconnect().catch(() => {});
            return;
        }
        notifyVoiceConnState("connected");
        // Plugins may send and publish data from here until the call ends.
        bindPluginCallHost({
            roomId,
            participantIdentities: () => callSubscriberIdentities(call),
            publishData: (payload, opts) =>
                publishCallData(call, payload, opts),
            publishDataTrack: (name) =>
                lkRoom
                    ? lkRoom.localParticipant.publishDataTrack({ name })
                    : mesh.publishDataTrack(name),
        });
        for (const r of callLkRooms(call)) scanPluginDataTracks(r);
        refreshPlaybackBlocked(call);
        // Now listen on every other member's SFU and the mesh, and keep
        // that set in step with the call's membership.
        session.on(
            "memberships_changed" as never,
            call.onMembershipsChanged as never,
        );
        // Moderator "disconnect from voice" (com.zam.call.kick), live only.
        // Kicks are sent plaintext (see disconnectFromVoice), so the plain
        // timeline carries them; the decrypted listener still takes an
        // encrypted kick from an older client. Both go through the same
        // validation, and the event-id set keeps either from acting twice.
        callKickUnsub?.();
        const unsubPlain = onTimelineEvent((event, room) =>
            onCallKickEvent(event, room),
        );
        const unsubDecrypted = onDecryptedTimelineEvent((event, room) =>
            onCallKickEvent(event, room),
        );
        callKickUnsub = () => {
            unsubPlain();
            unsubDecrypted();
        };
        void syncRemoteSfus(call);
    } catch (err) {
        if (activeVoice === call) {
            await leaveVoiceCall();
            throw err;
        } else {
            // Superseded mid-join: tear down our own resources only. The
            // superseder's leave already left the RTC session; don't touch
            // the per-room session object a rejoin may be re-joining. Return
            // without throwing — the superseder owns the outcome, and the
            // function's doc contract says it resolves without joining when
            // superseded.
            for (const el of call.audioEls) el.remove();
            call.audioEls.clear();
            if (call.audioGraph) call.audioGraph.close();
            await Promise.allSettled([
                ...callLkRooms(call).map((r) => r.disconnect()),
                mesh.close(),
            ]);
            local.close();
            return;
        }
    }
}

/** Connect the SFU we publish on, with the events only it has. */
async function connectPublishingRoom(
    call: ActiveVoiceCall,
    lkRoom: LivekitRoom,
    target: LivekitTarget,
    seq: number,
): Promise<void> {
    const lk = call.lk;
    let connected = false;
    const { url, jwt } = await fetchSfuJwt(target, callSlot(call));
    if (seq !== voiceJoinSeq) return;
    roomKeyOf.set(lkRoom, livekitRoomKey(url, jwt));
    rememberCallMembers(call);

    wireCallMedia(call, lkRoom);
    lkRoom.on(lk.RoomEvent.Reconnecting, () => {
        if (activeVoice !== call) return;
        notifyVoiceConnState("reconnecting");
    });
    lkRoom.on(lk.RoomEvent.Reconnected, () => {
        if (activeVoice !== call) return;
        notifyVoiceConnState("connected");
    });
    lkRoom.on(lk.RoomEvent.Disconnected, (reason) => {
        // SFU kicked us or the connection died for good — tear down
        // fully and tell the user. User-initiated leaves null
        // activeVoice first, so this only fires on genuine drops.
        // LiveKit emits Disconnected while still Connecting when the
        // connect fails; the join's own catch reports that failure
        // exactly once, so only act here when we were connected.
        if (reason === lk.DisconnectReason.PARTICIPANT_REMOVED) {
            // Removed on purpose (a server-side kick): final, and said as such.
            if (activeVoice?.lkRoom === lkRoom)
                endCallRemoved(call, t("callKick.removedByServer"));
            return;
        }
        if (connected && activeVoice?.lkRoom === lkRoom) {
            for (const cb of voiceErrorSubscribers)
                cb(t("client.voiceCallDisconnected"));
            void leaveVoiceCall();
        }
    });
    let silenceNotified = false;
    lkRoom.on(lk.RoomEvent.LocalAudioSilenceDetected, () => {
        if (activeVoice !== call || silenceNotified) return;
        silenceNotified = true;
        notifyVoiceNotice(t("client.yourMicrophoneAppearsSilentCheckYour"));
    });
    lkRoom.on(lk.RoomEvent.MediaDevicesError, (e: Error, kind) => {
        if (activeVoice !== call) return;
        // LiveKit emits this BEFORE it rethrows the getUserMedia/
        // getDisplayMedia rejection, so it also fires on every ordinary
        // dismissal of a picker or permission prompt. Without this guard,
        // cancelling the screen-share picker toasts a bogus "Audio device
        // error", and a denied camera permission double-toasts alongside
        // setCameraEnabled's own (accurate) message. A mic that won't
        // open is reported the same way, by whoever tried to open it.
        if (isUserCancel(e) || kind === "audioinput") return;
        notifyVoiceNotice(t("client.audioDeviceError", { message: e.message }));
    });

    await bypassProxyFor(url);
    if (call.e2ee) await lkRoom.setE2EEEnabled(true);
    sfuUrlOf.set(lkRoom, url);
    await lkRoom.connect(url, jwt);
    installStartHint(lkRoom);
    connected = true;
    // Whoever was here first, muted, sent no event we were around for.
    notifyCallMutes(call);
    // The server's enabled codecs are known now.
    announceCodecs(call, lkRoom);
    announceWatching(call);
    notifyCallCodecs(call);
    notifyCallWatchers(call);
    notifyCallEncryption(call);
    if (seq !== voiceJoinSeq) await lkRoom.disconnect().catch(() => {});
}

/** What the uplink last carried, across calls (utils/uplinkMemory). */
const uplinkMemory = new UplinkMemory();
/** The network each call sends from (callStats localRouteKey). */
const publisherRoute = new WeakMap<ActiveVoiceCall, string>();

/** A reading from before the network changed says nothing about the new one. */
let uplinkMemoryWatched = false;
function forgetUplinkOnNetworkChange(): void {
    if (uplinkMemoryWatched) return;
    uplinkMemoryWatched = true;
    window.addEventListener("online", () => uplinkMemory.clear());
    window.addEventListener("offline", () => uplinkMemory.clear());
    // Missing on iOS and Firefox. Chromium also fires "change" for a new
    // round trip or downlink guess on the same network.
    const connection = (
        navigator as Navigator & {
            connection?: EventTarget & { type?: string };
        }
    ).connection;
    let type = connection?.type;
    connection?.addEventListener("change", () => {
        if (connection.type === type) return;
        type = connection.type;
        uplinkMemory.clear();
    });
}

interface StartBitrateInfo {
    cid?: string;
    maxbr: number;
    isScreenShare?: boolean;
}
interface StartBitrateTransport {
    setTrackCodecBitrate?(info: StartBitrateInfo): void;
}
const startHintInstalled = new WeakSet<object>();

/** Lower the rate LiveKit tells WebRTC to start a camera or share at
 *  (utils/callStartHint). LiveKit has no option for it, and calls this method
 *  once per published video, so the hint stays the same across negotiations: a
 *  changed one would restart WebRTC's estimate. On the prototype, because a
 *  full reconnect makes a new transport of the same class. */
function installStartHint(lkRoom: LivekitRoom): void {
    forgetUplinkOnNetworkChange();
    const publisher = (
        lkRoom.engine as
            { pcManager?: { publisher?: StartBitrateTransport } } | undefined
    )?.pcManager?.publisher;
    if (!publisher) return;
    const proto = Object.getPrototypeOf(publisher) as StartBitrateTransport;
    const original = proto.setTrackCodecBitrate;
    if (!original || startHintInstalled.has(proto)) return;
    startHintInstalled.add(proto);
    proto.setTrackCodecBitrate = function (
        this: StartBitrateTransport,
        info: StartBitrateInfo,
    ) {
        // Without a cid it is Firefox's audio bitrate.
        if (!info.cid) return original.call(this, info);
        const measured = activeVoice
            ? uplinkMemory.recall(
                  publisherRoute.get(activeVoice) ?? null,
                  Date.now(),
              )
            : null;
        const maxbr = adjustedMaxbr(info, onPhone(), measured);
        return original.call(this, { ...info, maxbr });
    };
}

/** TURN credentials from our homeserver, reused until they near expiry. Keyed
 *  by the account that fetched them: after a switch to another account (and
 *  so another homeserver) in the same page, the old server's credentials must
 *  not be handed out. */
let turnCache: {
    owner: string | null;
    creds: TurnCredentials | null;
    until: number;
} | null = null;

export async function homeserverTurn(): Promise<TurnCredentials | null> {
    const client = matrixClient;
    const owner = client?.getUserId() ?? null;
    if (turnCache && turnCache.owner === owner && Date.now() < turnCache.until)
        return turnCache.creds;
    let creds: TurnCredentials | null = null;
    let ttlMs = 5 * 60_000;
    try {
        const res = (await client?.turnServer()) as
            | {
                  uris?: unknown;
                  username?: unknown;
                  password?: unknown;
                  ttl?: unknown;
              }
            | undefined;
        const uris = Array.isArray(res?.uris)
            ? res.uris.filter((u): u is string => typeof u === "string")
            : [];
        if (uris.length > 0)
            creds = {
                uris,
                username:
                    typeof res?.username === "string"
                        ? res.username
                        : undefined,
                password:
                    typeof res?.password === "string"
                        ? res.password
                        : undefined,
            };
        // Fetch again well before the credentials run out.
        if (typeof res?.ttl === "number" && res.ttl > 0)
            ttlMs = Math.max(30_000, (res.ttl * 1000) / 2);
    } catch (err) {
        // No TURN: direct and host connections still work on open networks.
        console.warn("[full-mesh] no TURN server from the homeserver:", err);
    }
    turnCache = { owner, creds, until: Date.now() + ttlMs };
    return creds;
}

/** How mesh connections are set up now: relayed whenever the homeserver has
 *  a TURN server, else (or `direct`, after a relayed connection failed)
 *  direct; null when a relay is required and there is none. */
export async function callIceConfig(
    direct = false,
): Promise<RTCConfiguration | null> {
    return meshIceConfig(
        await homeserverTurn(),
        settingsState.meshRelayOnly,
        settingsState.meshPublicStun,
        direct,
    );
}

export async function leaveVoiceCall(): Promise<void> {
    // An explicit leave invalidates any in-flight join, which bails at its
    // next staleness check instead of resurrecting the call.
    voiceJoinSeq++;
    await leaveVoiceCallInternal();
}

// ── Calls a reload walked out of ────────────────────────────────────────
// A reload (or a closed window) never runs leaveVoiceCall, and the homeserver
// has no delayed leave event to send for us, so this device's membership stayed
// in the room for its whole 4 h expiry: everyone else kept a ghost of us in the
// call, and the reloaded page saw itself as already in it.

/** When this page started: a membership sent before then is a previous
 *  page's. */
const PAGE_STARTED = Date.now();

/** State keys of this device's live legacy call memberships in `room`. */
function ownMembershipStateKeys(
    client: MatrixClient,
    room: Room,
    sentBefore = Infinity,
): string[] {
    const me = client.getUserId();
    const device = client.getDeviceId();
    if (!me || !device) return [];
    const keys: string[] = [];
    for (const ev of room.currentState.getStateEvents(
        EventType.GroupCallMemberPrefix,
    ) ?? []) {
        const content = ev.getContent();
        if (ev.getSender() !== me || content.device_id !== device) continue;
        if (ev.getTs() >= sentBefore) continue;
        const key = ev.getStateKey();
        if (key) keys.push(key);
    }
    return keys;
}

function membershipStatePath(
    client: MatrixClient,
    roomId: string,
    stateKey: string,
): string {
    return (
        `${client.getHomeserverUrl().replace(/\/+$/, "")}/_matrix/client/v3/rooms/` +
        `${encodeURIComponent(roomId)}/state/` +
        `${encodeURIComponent(EventType.GroupCallMemberPrefix)}/` +
        encodeURIComponent(stateKey)
    );
}

/** Once synced: empty every call membership of this device that an earlier
 *  page left behind. Skipped while a call is joining or joined, which would
 *  be sending the same state key. */
export async function clearStaleOwnCallMemberships(): Promise<void> {
    const client = matrixClient;
    if (!client || activeVoice) return;
    const seq = voiceJoinSeq;
    const sends: Promise<unknown>[] = [];
    for (const room of client.getRooms()) {
        for (const key of ownMembershipStateKeys(client, room, PAGE_STARTED)) {
            if (activeVoice || seq !== voiceJoinSeq) break;
            sends.push(
                client.sendStateEvent(
                    room.roomId,
                    EventType.GroupCallMemberPrefix,
                    {} as never,
                    key,
                ),
            );
        }
    }
    await Promise.allSettled(sends);
}

/** The page is going away mid-call: drop the membership with a request that
 *  outlives the page (keepalive), since the SDK's own leave is async and is
 *  cut off. Whatever this misses, the sweep above clears on the next load. */
function leaveCallOnPageHide(): void {
    const call = activeVoice;
    const client = matrixClient;
    const token = client?.getAccessToken();
    if (!call || !client || !token) return;
    const room = client.getRoom(call.roomId);
    if (!room) return;
    for (const key of ownMembershipStateKeys(client, room)) {
        try {
            void fetch(membershipStatePath(client, call.roomId, key), {
                method: "PUT",
                keepalive: true,
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
                body: "{}",
            }).catch(() => {});
        } catch {
            // Best effort.
        }
    }
    for (const r of callLkRooms(call)) void r.disconnect().catch(() => {});
    void call.mesh.close();
    for (const p of call.pluginTransports.values()) void p.close();
}
if (typeof window !== "undefined")
    window.addEventListener("pagehide", leaveCallOnPageHide);

let voiceLeaveInFlight: Promise<void> | null = null;

async function leaveVoiceCallInternal(): Promise<void> {
    while (voiceLeaveInFlight) await voiceLeaveInFlight;
    const call = activeVoice;
    if (!call) return;
    const run = (async () => {
        activeVoice = null;
        for (const undo of call.cleanups.splice(0)) undo();
        if (silentTimer) clearTimeout(silentTimer);
        silentTimer = null;
        callFilterLease?.();
        callFilterLease = null;
        // Ends plugins' data tracks while the rooms are still up to unpublish.
        bindPluginCallHost(null);
        cancelGpuReconnect();
        // The room disconnect below unpublishes it; this stops the capture.
        stopShareAudio();
        // A file share stops its playback and capture with the call.
        void stopFileShare();
        cancelShareAudioWait();
        // The native helper must not outlive the call.
        discardNativeSharePort();
        if (nativeShare?.call === call) void nativeShare.handle.destroy();
        // These only ever hold the call they belong to; dropping them here
        // keeps a finished call's LiveKit Room and audio elements collectable.
        audioInputGoneNotified = null;
        videoInputGoneNotified = null;
        // Playback mute (deafen) is per-call state — a stale flag would attach
        // every remote track of the NEXT call muted while the UI shows undeafened.
        voicePlaybackMuted = false;
        // Notify subscribers before the network teardown below so the UI clears
        // instantly; the join seq guard protects a racing join.
        stopLocalSpeaking();
        for (const cb of activeSpeakerSubscribers) cb([]);
        for (const cb of participantMuteSubscribers) cb([]);
        for (const cb of videoTracksSubscribers) cb([]);
        for (const cb of codecSubscribers) cb(null);
        for (const cb of encryptionSubscribers) cb(null);
        call.e2ee?.stop();
        notifyVoiceConnState(null);
        setVoicePlaybackBlocked(false);
        call.session.off(
            "membership_manager_error" as never,
            call.onMmError as never,
        );
        matrixClient?.off(
            "Room.myMembership" as never,
            call.onMyMembership as never,
        );
        matrixClient?.off(
            "RoomState.events" as never,
            call.onMemberState as never,
        );
        call.session.off(
            "memberships_changed" as never,
            call.onMembershipsChanged as never,
        );
        callKickUnsub?.();
        callKickUnsub = null;
        appliedKickIds.clear();
        clearCallKicks();
        for (const el of call.audioEls) {
            el.srcObject = null;
            el.remove();
        }
        call.audioEls.clear();
        if (call.audioGraph) call.audioGraph.close();
        // In parallel, not SFU-first: the membership leave is what other
        // users' rosters see, and it must fit the account-switch and logout
        // windows even when the LiveKit teardown is slow (audit IMP-1).
        // Both settle quietly: a rejected disconnect means already gone.
        await Promise.allSettled([
            ...callLkRooms(call).map((r) => r.disconnect()),
            call.mesh.close(),
            ...[...call.pluginTransports.values()].map((p) => p.close()),
            call.session.leave(10_000),
        ]);
        // After the SFU disconnect, which stops the tracks it owns.
        call.local.close();
    })();
    voiceLeaveInFlight = run;
    try {
        await run;
    } finally {
        voiceLeaveInFlight = null;
    }
}

// The first-mic-track creation in flight, so a double unmute can't publish
// two microphones.
let micCreation: Promise<unknown> | null = null;

/** How long after LiveKit resumes the upstream to swap the chain back in:
 *  it emits the event before its own replaceTrack(raw) has run. */
const UPSTREAM_RESTORE_DELAY_MS = 250;

/** Send the mic chain's output again where LiveKit swapped the raw mic in. */
async function restoreProcessedUpstream(
    track: LivekitClient.LocalTrack,
): Promise<void> {
    const processed = (
        track as unknown as {
            processor?: { processedTrack?: MediaStreamTrack };
        }
    ).processor?.processedTrack;
    const sender = track.sender;
    if (
        !processed ||
        processed.readyState !== "live" ||
        !sender ||
        sender.track === processed ||
        track.isUpstreamPaused
    )
        return;
    try {
        await sender.replaceTrack(processed);
    } catch (err) {
        console.warn("Couldn't restore the processed mic:", err);
    }
    syncMicSending(track, micSending());
}

/** LiveKit mutes a mic by disabling its raw track only. A mic with Zam's chain
 *  sends `processedTrack` instead, so that is disabled too (and must start
 *  disabled when the chain is attached or swapped while muted). */
function syncMicSending(
    track: LivekitClient.LocalTrack | undefined,
    sending: boolean,
): void {
    if (!track) return;
    const processed = (
        track as unknown as {
            processor?: { processedTrack?: MediaStreamTrack };
        }
    ).processor?.processedTrack;
    if (processed) {
        processed.enabled = sending;
        return;
    }
    // No processor: the mic track itself is what's sent. A real mute has
    // LiveKit disable it already; the gate disables it without telling
    // anyone.
    if (!track.isMuted) track.mediaStreamTrack.enabled = sending;
}

/** Turn the call's mic on or off. Once a mic track exists this is LiveKit's
 *  own mute/unmute. Creating the FIRST one with Zam's mic chain on is done
 *  here instead: LiveKit applies an `audioCaptureDefaults.processor` inside
 *  createLocalTracks, before the track has the AudioContext setProcessor
 *  requires, so it always threw ("Audio context needs to be set on
 *  LocalAudioTrack"). localParticipant.createTracks gives the track its
 *  context; the processor goes on before publishing, so nothing unfiltered
 *  is ever sent. */
async function setCallMicEnabled(
    call: ActiveVoiceCall,
    enabled: boolean,
): Promise<void> {
    const local = call.local;
    const source = call.lk.Track.Source.Microphone;
    while (micCreation) await micCreation;
    const chain = planMicProcessing(
        callNoiseMode(),
        settingsState.micGainMode,
        deepFilterSupported(),
        micTuning(),
    ).chain;
    if (!enabled || !chain || local.getTrack(source)) {
        await local.setMicrophoneEnabled(enabled);
        syncMicSending(local.getTrack(source), enabled && micGateOpen);
        return;
    }
    const run = (async () => {
        const track = await local.createMicTrack();
        if (activeVoice !== call) {
            track.stop();
            return;
        }
        try {
            await track.setProcessor(
                createMicProcessor(chain, () => void onMicBehind(call)),
            );
        } catch (err) {
            // Better heard unprocessed than not at all.
            console.error("Mic processing failed, sending raw mic:", err);
            notifyVoiceNotice(
                t("client.couldnTApplyAudioProcessingChange", {
                    error: errorLabel(err),
                }),
            );
        }
        await local.publishTrack(track, { source });
        syncMicSending(track, micSending());
    })();
    micCreation = run;
    try {
        await run;
    } finally {
        micCreation = null;
    }
}

/** Returns false when the device refused (e.g. unmuting a dead mic) so the
 *  caller can roll the UI back to the truth. */
export async function setMicMuted(muted: boolean): Promise<boolean> {
    desiredMicMuted = muted;
    const call = activeVoice;
    if (!call) return true;
    try {
        await setCallMicEnabled(call, !muted);
        return true;
    } catch {
        // A failed unmute leaves the mic muted in reality.
        if (activeVoice === call && !muted) desiredMicMuted = true;
        return false;
    }
}

export function setVoicePlaybackMuted(muted: boolean): void {
    voicePlaybackMuted = muted;
    if (!activeVoice) return;
    const graph = activeVoice.audioGraph || null;
    graph?.setMuted(muted);
    // Routed elements stay muted: their audio plays from the graph's output.
    for (const el of activeVoice.audioEls)
        if (!graph?.has(el)) el.muted = muted;
}

/** Route call audio to an output device (null = system default). Applies to
 *  the live call and to future attaches; no-op where setSinkId is missing. */
export function setVoiceOutputDevice(deviceId: string | null): void {
    voiceOutputDeviceId = deviceId;
    if (!activeVoice) return;
    for (const el of activeVoice.audioEls) applyVoiceSink(el);
    if (activeVoice.audioGraph) activeVoice.audioGraph.setSink(deviceId);
}

/** Turn soundboard clip normalization on or off for the live call and later
 *  joins. Clips always play through the graph, so nothing is rerouted. */
export function setSoundboardNormalization(on: boolean): void {
    soundNormalize = on;
    if (!activeVoice) return;
    (activeVoice.audioGraph || null)?.setNormalizeSounds(on);
}

/** Turn incoming-voice normalization on or off for the live call and later
 *  joins. Turning it on routes everyone through the Web Audio graph; turning
 *  it off leaves them routed at unity normalization gain. */
export function setVoiceNormalization(on: boolean): void {
    voiceNormalize = on;
    if (!activeVoice) return;
    const graph = activeVoice.audioGraph || null;
    graph?.setNormalize(on);
    for (const [identity, els] of activeVoice.elsByIdentity)
        for (const el of els) applyElementVolume(el, identity);
}

/** Change the vocal cut on screen-share sound for the live call and later
 *  joins. Turning it on routes share sound through the Web Audio graph,
 *  where it stays (at a flat, pass-through cut) if it is turned off again. */
export function setShareVocalCut(mode: VocalCutMode): void {
    shareVocalCut = mode;
    const call = activeVoice;
    if (!call) return;
    if (call.audioGraph) call.audioGraph.setVocalCutMode(mode);
    for (const [identity, els] of call.elsByIdentity)
        for (const el of els)
            if (elKind.get(el) === "share") applyElementVolume(el, identity);
    syncVoiceTaps(call);
}

export function setVoiceOutputVolume(volume: number): void {
    voiceOutputVolume = Math.min(1, Math.max(0, volume));
    if (!activeVoice) return;
    for (const [identity, els] of activeVoice.elsByIdentity) {
        for (const el of els) applyElementVolume(el, identity);
    }
}

/** Switch a live call input device. LiveKit's restart stops the current
 *  track BEFORE acquiring the new device, so a failed switch (device held by
 *  another app, vanished id) leaves the published track ended and silent.
 *  On failure, restore the previous device (else the system default), point
 *  the saved selection back at the device actually in use (callers persist
 *  the pick before switching), and tell the user. Resolves either way; never
 *  throws. A muted mic is not covered: LiveKit defers its restart to unmute. */
async function switchInputWithRecovery(
    call: ActiveVoiceCall,
    kind: "audioinput" | "videoinput",
    deviceId: string,
    exact: boolean,
    what: string,
): Promise<void> {
    const source =
        kind === "audioinput"
            ? call.lk.Track.Source.Microphone
            : call.lk.Track.Source.Camera;
    const track = call.local.getTrack(source);
    const previousId = track && (await capturedDeviceId(track));
    const persist =
        kind === "audioinput" ? setAudioInputDeviceId : setVideoInputDeviceId;
    const trySwitch = async (id: string, ex: boolean): Promise<boolean> => {
        try {
            return (
                (await call.local.switchActiveDevice(kind, id, ex)) !== false
            );
        } catch {
            return false;
        }
    };
    if (await trySwitch(deviceId, exact)) return;
    if (activeVoice !== call) return;
    // exact: Chromium treats a bare (ideal) deviceId as a hint and hands back
    // the default device, which LiveKit then reports as a failed switch.
    if (
        previousId &&
        previousId !== "default" &&
        (await trySwitch(previousId, true))
    ) {
        persist(previousId);
        if (activeVoice === call)
            notifyVoiceNotice(t("client.couldnTSwitchToThatKept", { what }));
        return;
    }
    const onDefault = await trySwitch("default", false);
    if (onDefault) persist(null);
    if (activeVoice !== call) return;
    notifyVoiceNotice(
        onDefault
            ? t("client.couldnTSwitchToThatUsing", { what })
            : t("client.couldnTSwitchToThatPick", { what }),
    );
}

/** Switch the live call's microphone. A null deviceId selects the system
 *  default device live (previously this was a no-op that only took effect on
 *  the next join). */
export async function setVoiceInputDevice(
    deviceId: string | null,
): Promise<void> {
    const call = activeVoice;
    if (!call) return;
    // A real device uses exact:true (switchActiveDevice's default). System
    // default: LiveKit resolves the "default" sentinel to the OS default
    // input; exact:false so browsers without a literal "default" device id
    // (Firefox) fall back to their default instead of throwing.
    await switchInputWithRecovery(
        call,
        "audioinput",
        deviceId ?? "default",
        !!deviceId,
        t("client.deviceNounMicrophone"),
    );
}

/** getDisplayMedia rejects with NotAllowedError/AbortError when the user
 *  dismisses the OS picker — that is a choice, not a failure, so it must not
 *  toast. */
function isUserCancel(err: unknown): boolean {
    return (
        err instanceof DOMException &&
        (err.name === "NotAllowedError" || err.name === "AbortError")
    );
}

/** What ends and steers a native share: the Windows processor, or the
 *  Android source (which also stops the native plugin). */
interface NativeShareHandle {
    send(command: NativeShareCommand): void;
    destroy(): unknown;
    /** Plug a new helper's port in (the window was changed); false when the
     *  source is gone. Windows only. */
    swapHelper?(port: MessagePort): boolean;
}

/** Set while a source change is swapping or republishing the share: the old
 *  helper's "replaced" end is expected then, not the share ending. */
let changingShareSource = false;

/** A native screen share in progress (matrix/call/nativeShare.ts). */
interface NativeShareState {
    call: ActiveVoiceCall;
    handle: NativeShareHandle;
    /** The track the helper's placeholder frames are sent on. */
    track: MediaStreamTrack;
    /** The Android share's published track (null on Windows, where the
     *  capture's processor owns the publication). */
    published: LivekitClient.LocalTrack | null;
    /** A plain call's substitution worker (its sender transform). */
    worker: Worker | null;
    /** Encrypted room's E2EE worker holding the substitution port, if any. */
    e2eeWorker?: Worker | null;
    /** The bitrate last sent to the helper. */
    bitrate: number | null;
    /** The low simulcast layer's bitrate last sent (Windows helper). */
    lowBitrate?: number | null;
    /** Where the uplink collapsed under this share (utils/nativeShareBitrate
     *  UplinkCeiling), so the helper levels off below it. */
    uplink?: UplinkCeiling;
    timer: ReturnType<typeof setInterval> | null;
    /** What the helper reported it started with (encoder, size). */
    helper: NativeShareHelperInfo;
    /** The size last sent to the call server ("WxH"), so a repeat is skipped. */
    reportedSize: string | null;
}

/** What the helper has said: its start info, and its picture's size (the
 *  share's real size; its track is a 64x64 placeholder). */
interface NativeShareHelperInfo {
    info: NativeShareInfo | null;
    size: { width: number; height: number } | null;
}
let nativeShare: NativeShareState | null = null;
/** An Android share is being started (its consent prompt is up). */
let androidStarting = false;
/** Whether the share being started asked for the native helper. */
let nativeRequested = false;
/** Set once a native share failed here: later shares use the browser's
 *  capture for the rest of the page session. */
let nativeDisabled = false;
/** Each SFU room's E2EE worker (the encoder of an encrypted room). */
const roomWorkers = new WeakMap<LivekitRoom, Worker>();
const NATIVE_PORT_WAIT_MS = 1500;
/** How long a share waits for its helper's port. The helper's own fallbacks
 *  (OBS hook to window capture, GDI to WGC) run before its first frame, and
 *  electron/nativeShare.cjs startTimeoutMs gives them time: the page waits
 *  past that, or the share falls back to Chromium's bordered capture. */
function nativePortWaitMs(): number {
    // The helper has already started or failed by the grant: wait only for
    // the port's trip, which runs beside the grant's.
    if (nativeStartsBeforeGrant()) return NATIVE_PORT_WAIT_MS;
    return nativeShareStartWaitMs({
        obs: settingsState.obsGameCapture,
        gdi: settingsState.borderlessWindowCapture,
    });
}
/** How often the helper's bitrate follows WebRTC's uplink estimate. Fast
 *  enough to keep up with the estimate's own swings on a jittery link (2 s
 *  left the helper sending far over it, and the share stuttering). */
const NATIVE_TUNE_MS = 500;
/** How long a native share's publish waits for the helper's picture size. */
const NATIVE_SIZE_WAIT_MS = 1500;

/** Whether the share being picked will use the native helper: the setting,
 *  the Windows bridge, an SFU to publish to, and a way to substitute frames
 *  in this room (the E2EE worker, or RTCRtpScriptTransform when plain). */
function nativeWanted(call: ActiveVoiceCall): boolean {
    return (
        settingsState.nativeScreenShare &&
        !nativeDisabled &&
        !!call.lkRoom &&
        nativeShareAvailable() &&
        nativeShareSupported() &&
        (call.e2ee !== null || typeof RTCRtpScriptTransform === "function")
    );
}

/** Shared MediaStream name for ScreenShare + ScreenShareAudio so Chromium's
 *  RtpStreamsSynchronizer keeps A/V lip-sync aligned on both CPU and GPU shares. */
const SCREEN_SHARE_STREAM = "screen_share";

/** Publish options of a native share: H.264 (the helper's codec), two layers,
 *  and a frame-rate cap of twice the helper's, so the encoder never drops a
 *  placeholder frame (each one carries an AU). */
function nativeSharePublishOptions() {
    const fps = Number(settingsState.screenShareFps);
    return {
        stream: SCREEN_SHARE_STREAM,
        screenShareEncoding: {
            maxBitrate: nativeSenderBitrate(screenShareStartBitrate()),
            maxFramerate: fps * 2,
        },
        degradationPreference: "maintain-resolution" as const,
        videoCodec: "h264" as const,
        backupCodec: false as const,
        // The helper encodes a half-size layer too (--simulcast), and the
        // placeholder is published with two layers to carry it.
        simulcast: true,
    };
}

/** Take the helper's port for the share just picked and wire its frames in:
 *  into the E2EE worker, or as the sender's transform in a plain call. False
 *  (the browser's capture is used) when any part is missing. */
async function startNativeShare(
    call: ActiveVoiceCall,
    track: LivekitClient.LocalTrack,
    /** The helper port already taken for this pick (null: none came). When
     *  undefined, the port is waited for here. */
    known?: NativeSharePort | null,
): Promise<boolean> {
    const picked =
        known !== undefined
            ? known
            : await takeNativeSharePort(nativePortWaitMs());
    if (!picked) {
        console.warn(
            "[native share] no helper port; using the browser's capture",
        );
        return false;
    }
    const giveUp = (why: string): boolean => {
        picked.port.postMessage({ cmd: "stop" });
        picked.port.close();
        return noFallback(why);
    };
    // Chromium was given Zam's own frame in place of the window (main.cjs
    // resolveShareRequest): falling back would share Zam, so the share fails.
    const noFallback = (why: string): boolean => {
        if (picked.info.standIn)
            throw new Error(`native share: ${why}, and no window capture`);
        console.warn(`[native share] ${why}; using the browser's capture`);
        return false;
    };
    const lkRoom = call.lkRoom;
    if (!lkRoom || activeVoice !== call)
        return giveUp("the call isn't publishing to an SFU");
    const worker = call.e2ee ? roomWorkers.get(lkRoom) : undefined;
    const pc = call.e2ee ? null : publisherConnection(lkRoom);
    if (call.e2ee ? !worker : !pc)
        return giveUp("this room has no way to substitute frames");

    let processor: NativeShareProcessor | null = null;
    // Seed immediately from picked.info (opened by nativeShare.cjs before opening
    // the port) so reportSizeFrom & LiveKit's waitForDimensions resolve without
    // stalling 1.5s + 5.0s waiting for a duplicate started event.
    const helper: NativeShareHelperInfo = {
        info: picked.info.encoder ? (picked.info as NativeShareInfo) : null,
        size: nativeShareSize({
            event: "started",
            width: picked.info.width,
            height: picked.info.height,
        }),
    };
    processor = createNativeShareProcessor(picked.port, {
        fps: Number(settingsState.screenShareFps),
        layered: true,
        onInfo: nativeShareLogger(helper),
        onEnded: (reason) => {
            if (!processor || nativeShare?.handle !== processor) return;
            // A source change hands the share to a new helper; the old one's
            // "replaced" is not the share ending.
            if (changingShareSource && reason === "replaced") return;
            console.warn(
                `[native share] stopped: the helper ended (${reason}); the share is over`,
            );
            void setScreenShareEnabled(false);
        },
        onDestroy: () => {
            if (processor) endNativeShare(processor);
        },
    });
    // From here the port is ours to hand to a worker; no more messages to it.
    if (!processor) {
        picked.port.close();
        return noFallback("this browser can't take the helper's frames");
    }
    try {
        await (track as LivekitClient.LocalVideoTrack).setProcessor(processor);
    } catch (err) {
        console.error("Native share processor failed:", err);
        await processor.destroy();
        return noFallback("the track wouldn't take the helper");
    }
    const sub = processor.takeSubstitutionPort();
    const processed = processor.processedTrack;
    if (!sub || !processed) {
        await processor.destroy();
        return noFallback("the helper's track has no substitution port");
    }
    // LiveKit publishes with the track's size: give it the helper's picture
    // size, not the placeholder's, once the helper has said (it usually has
    // within a few hundred ms; a later size goes out as an update).
    reportSizeFrom(track, () => helper.size);
    const sizeBy = Date.now() + NATIVE_SIZE_WAIT_MS;
    while (!helper.size && Date.now() < sizeBy && activeVoice === call)
        await new Promise((resolve) => setTimeout(resolve, 50));
    let transformWorker: Worker | null = null;
    let e2eeWorker: Worker | null = null;
    if (call.e2ee && worker) {
        attachToE2EEWorker(worker, sub);
        e2eeWorker = worker;
    } else if (pc) {
        transformWorker = createSubstitutionWorker(sub);
        queueSenderTransform(pc, processed, transformWorker);
    }
    const state: NativeShareState = {
        call,
        handle: processor,
        track: processed,
        published: null,
        worker: transformWorker,
        e2eeWorker,
        bitrate: null,
        timer: setInterval(() => void tuneNativeBitrate(state), NATIVE_TUNE_MS),
        helper,
        reportedSize: null,
    };
    nativeShare = state;
    return true;
}

/** The helper's info messages, logged (started, stats, writer, error). */
function nativeShareLogger(
    helper: NativeShareHelperInfo,
): (info: NativeShareInfo) => void {
    const counts = { encoded: 0 };
    return (info) => {
        const size = nativeShareSize(info);
        if (size) {
            helper.size = size;
            // A new size mid-share (a resized window, a rotated phone).
            if (nativeShare?.helper === helper)
                void reportNativeShareSize(nativeShare);
        }
        if (info.event === "started") helper.info = info;
        else if (info.event === "stats") {
            const enc = info.encoded ?? 0;
            const perS = enc - counts.encoded;
            counts.encoded = enc;
            console.info(
                `[native share] helper: ${info.captureFps ?? "?"} captured/s, ${perS / 1} encoded/s, encode ${info.encodeMsAvg ?? "?"} ms avg`,
            );
        } else if (info.event === "preview")
            console.info(`[native share] preview: ${info.message ?? ""}`);
        else if (info.event === "writer")
            console.info(
                `[native share] capture worker: ${info.aus ?? 0} AUs in, ${info.writes ?? 0} placeholders written (2 s)`,
            );
        else if (info.event === "error")
            console.warn(`[native share] helper error: ${info.message ?? ""}`);
    };
}

/** Log the confirmed start once the helper's started info is in (up to 3 s),
 *  so the line carries the encoder and size. Skipped if the share ended. */
async function logNativeShareStartedOnceInfo(
    n: NativeShareState,
): Promise<void> {
    const end = Date.now() + 3000;
    while (!n.helper.info && Date.now() < end && nativeShare === n)
        await new Promise((resolve) => setTimeout(resolve, 50));
    if (nativeShare === n) logNativeShareStarted(n);
}

/** The confirmed-start log line: the room kind and what the helper reported
 *  (encoder and size). Called once the share is published and its sender
 *  took the substitution. */
function logNativeShareStarted(n: NativeShareState): void {
    const info = n.helper.info;
    const what = info
        ? `${info.encoder ?? "encoder"} ${info.width}x${info.height}${info.hardware ? " (hardware)" : " (software)"}`
        : "helper info not received yet";
    console.info(
        `[native share] started (${n.call.e2ee ? "encrypted room" : "plain room"}): ${what}`,
    );
}

/** Tell the call server the native share's real size (see reportSizeFrom),
 *  once it is published, and again whenever the helper's size changes. */
async function reportNativeShareSize(n: NativeShareState): Promise<void> {
    const size = n.helper.size;
    const room = n.call.lkRoom;
    if (!size || !room) return;
    const pub = room.localParticipant.getTrackPublication(
        n.call.lk.Track.Source.ScreenShare,
    );
    const sid = pub?.trackSid;
    // Android publishes its own track; on Windows the share's capture track
    // carries the helper as its processor.
    const ours = n.published
        ? pub?.track === n.published
        : (
              pub?.track as LivekitClient.LocalVideoTrack | undefined
          )?.getProcessor?.() === (n.handle as unknown);
    if (!sid || !ours) return;
    const key = `${size.width}x${size.height}`;
    if (n.reportedSize === key) return;
    n.reportedSize = key;
    try {
        await sendTrackSize(room, sid, size.width, size.height);
    } catch (err) {
        n.reportedSize = null;
        console.warn("[native share] couldn't send the share's size", err);
    }
}

/** Forget a native share once its processor is gone. */
function endNativeShare(handle: NativeShareHandle): void {
    const n = nativeShare;
    if (!n || n.handle !== handle) return;
    nativeShare = null;
    if (n.timer) clearInterval(n.timer);
    dropQueuedTransform(n.track);
    if (n.e2eeWorker) detachFromE2EEWorker(n.e2eeWorker);
    n.worker?.terminate();
}

/** Whether a published local video track is a native share's (Windows or
 *  Android), whose encoder is fixed: no codec ladder to walk. */
function isNativeShareTrack(track: LivekitClient.LocalTrack): boolean {
    return (
        track.getProcessor()?.name === NATIVE_SHARE_PROCESSOR ||
        (!!nativeShare && nativeShare.track === track.mediaStreamTrack)
    );
}

/** Send the helper the bitrate its uplink allows, when that changed. */
async function tuneNativeBitrate(n: NativeShareState): Promise<void> {
    if (nativeShare !== n || activeVoice !== n.call) return;
    const lkRoom = n.call.lkRoom;
    const pcm = lkRoom
        ? (
              lkRoom.engine as unknown as {
                  pcManager?: {
                      publisher?: { getStats?: () => Promise<RTCStatsReport> };
                  };
              }
          ).pcManager
        : undefined;
    const report = await pcm?.publisher?.getStats?.().catch(() => null);
    let available: number | null = null;
    if (report)
        for (const s of Array.from(report.values())) {
            const pair = s as RTCStats & {
                nominated?: boolean;
                availableOutgoingBitrate?: number;
            };
            if (
                pair.type === "candidate-pair" &&
                pair.nominated &&
                typeof pair.availableOutgoingBitrate === "number"
            )
                available = pair.availableOutgoingBitrate;
        }
    // Hold the helper under where the uplink last collapsed: it follows the
    // estimate at a constant bitrate, so without this it climbs into the
    // link's limit, crashes the estimate to the floor and climbs again.
    available = (n.uplink ??= new UplinkCeiling()).limit(available, Date.now());
    // ...and under what got through while the server reports loss or the
    // round trip swells (utils/uplinkTracker), which WebRTC's estimate only
    // reflects later.
    const held = uplinkTrackers.get(n.call)?.congestionHold(Date.now()) ?? null;
    if (held !== null && (available === null || held < available))
        available = held;
    if (n.published) {
        // Android: one layer, held under the viewers' cap as a whole.
        const target = nativeBitrateTarget(screenShareBitrateNow(), available);
        if (!nativeBitrateChanged(n.bitrate, target)) return;
        n.bitrate = target;
        n.handle.send({ cmd: "bitrate", bps: target });
        return;
    }
    // Windows: two layers. The full one follows the pick and the uplink;
    // the half-size one is what slow viewers are on, so it takes their cap.
    const target = nativeBitrateTarget(screenShareBitratePicked(), available);
    const cap = shareRateCaps.get(n.call)?.current() ?? null;
    const low = Math.max(
        100_000,
        Math.min(
            Math.floor(target / 4),
            SHARE_LOW_LAYER_MAX_BPS,
            cap ?? Infinity,
        ),
    );
    if (
        !nativeBitrateChanged(n.bitrate, target) &&
        !nativeBitrateChanged(n.lowBitrate ?? null, low)
    )
        return;
    n.bitrate = target;
    n.lowBitrate = low;
    n.handle.send({ cmd: "bitrate", bps: target, lowBps: low });
}

/** The screen-share quality settings, to notice a change mid-picker. */
function screenShareQualityKey(): string {
    return `${settingsState.screenShareResolution}|${settingsState.screenShareFps}|${screenShareBitratePicked()}`;
}

function shareAudioCapture(): boolean | LivekitClient.AudioCaptureOptions {
    const audio = pickerOffersShareAudio() || settingsState.shareSystemAudio;
    if (!audio || !isMacDesktop()) return audio;
    return {
        // Leaves Zam out, so the others don't hear themselves.
        restrictOwnAudio: true,
        // Naming any option turns on the voice processing of the rest.
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
        voiceIsolation: false,
    };
}

/** macOS hands over an already ended audio track when it doesn't allow Zam to
 *  record system audio, with no error: say so, as the share looks fine. */
function warnIfShareAudioDenied(call: ActiveVoiceCall): void {
    if (!isMacDesktop()) return;
    const source = call.lk.Track.Source;
    const audio = call.local.getTrack(
        source.ScreenShareAudio,
    )?.mediaStreamTrack;
    if (!audio) return;
    const warn = () => {
        audio.removeEventListener("ended", warn);
        const video = call.local.getTrack(source.ScreenShare)?.mediaStreamTrack;
        if (activeVoice === call && video?.readyState === "live")
            notifyVoiceNotice(t("client.couldNotShareScreenAudio"));
    };
    if (audio.readyState === "ended") return warn();
    // The permission prompt, or the capture failing, takes a moment.
    audio.addEventListener("ended", warn);
    setTimeout(() => audio.removeEventListener("ended", warn), 60_000);
}

/** The capture options of a screen share (the picker's audio choice, the
 *  resolution, and the content hint). Shared by the start and the source
 *  change, so both open the picker the same way. */
function screenShareCapture(): LivekitClient.ScreenShareCaptureOptions {
    return {
        // The desktop picker asks about audio itself (defaulting to this
        // setting), and per-application choices need it asked.
        audio: shareAudioCapture(),
        resolution: screenShareCaptureResolution(
            settingsState.screenShareResolution,
            Number(settingsState.screenShareFps),
        ),
        // A screen share is mostly text/UI: bias the encoder toward keeping
        // resolution sharp rather than dropping it to hold framerate under
        // load (which blurs text while scrolling). The opposite of camera
        // video — do NOT flip this back to "motion"/"maintain-framerate" for
        // the screen-share path.
        contentHint: "detail",
    };
}

/** Set the native helper up for the share about to be picked (or discard a
 *  stale port). Same arguments for a start and a source change. */
function configureShareNative(call: ActiveVoiceCall): void {
    nativeRequested = nativeWanted(call);
    const res = screenShareCaptureResolution(
        settingsState.screenShareResolution,
        Number(settingsState.screenShareFps),
    );
    configureNativeShare({
        enabled: nativeRequested,
        fps: res.frameRate,
        // Low until WebRTC has an uplink estimate; tuneNativeBitrate then
        // follows it up to the pick.
        bitrate: nativeBitrateTarget(screenShareBitratePicked(), null),
        simulcast: true,
        maxWidth: res.width,
        maxHeight: res.height,
        obsGameCapture: settingsState.obsGameCapture,
        borderlessWindowCapture: settingsState.borderlessWindowCapture,
    });
}

/** Re-send current native capture / quality settings to Electron main before
 *  answering the desktop ScreenSharePicker so picker toggles apply to the
 *  helper about to launch. */
export function syncNativeShareConfig(): void {
    const call = activeVoice;
    if (call) configureShareNative(call);
}

/** Publish options for one captured track of a screen share: a native
 *  share's H.264 placeholder (starting the helper, with `known` its port or
 *  null when none came; undefined waits for it), else the encoding and codec
 *  of the browser's capture. */
async function sharePublishOptions(
    call: ActiveVoiceCall,
    track: LivekitClient.LocalTrack,
    known?: NativeSharePort | null,
): Promise<LivekitClient.TrackPublishOptions> {
    if (track.kind === "video" && nativeRequested) {
        if (await startNativeShare(call, track, known))
            return nativeSharePublishOptions();
    }
    if (track.kind === "video") await trimShareForGpu(track);
    return {
        stream: SCREEN_SHARE_STREAM,
        screenShareEncoding: screenShareEncodingFor(
            screenShareStartBitrate(),
            Number(settingsState.screenShareFps),
        ),
        degradationPreference: "maintain-resolution",
        ...(track.kind === "video"
            ? shareCodecOptions(call, track)
            : videoCodecPublishOptions(call)),
    };
}

let screenShareToggleChain: Promise<boolean> = Promise.resolve(false);

/** Start/stop publishing a screen share (with system audio per settings).
 *  Serialized so overlapping toggles during helper startup never race on
 *  nativeRequested / ports or publish a fallback stand-in track. Returns
 *  whether a share is now being published. */
export function setScreenShareEnabled(on: boolean): Promise<boolean> {
    const run = screenShareToggleChain.then(
        () => runSetScreenShareEnabled(on),
        () => runSetScreenShareEnabled(on),
    );
    screenShareToggleChain = run;
    return run;
}

async function runSetScreenShareEnabled(on: boolean): Promise<boolean> {
    const call = activeVoice;
    if (!call) return false;
    await republishSettled(call.lk.Track.Source.ScreenShare);
    if (activeVoice !== call) return false;
    // A file share is a share too: a new screen share replaces it, and
    // turning the share off ends it.
    if (fileShareRun) {
        await stopFileShare();
        if (!on) return false;
        if (activeVoice !== call) return false;
    }
    if (androidShare.native) return setAndroidScreenShare(call, on);
    // The capture and encoding below are read now, but the desktop picker
    // (which offers the quality settings too) answers later: a change made
    // there is applied once the share is up.
    const startedWith = screenShareQualityKey();
    if (!on) {
        if (nativeShare?.call === call)
            console.info("[native share] stopping: the share was turned off");
        shareCapMemories.delete(call);
        shareRateCaps.get(call)?.reset();
    } else if (call.lkRoom) {
        reapGenerations.set(
            call.lkRoom,
            (reapGenerations.get(call.lkRoom) ?? 0) + 1,
        );
    }
    nativeRequested = on && nativeWanted(call);
    if (on) configureShareNative(call);
    else discardNativeSharePort();
    try {
        await call.local.setScreenShareEnabled(
            on,
            screenShareCapture(),
            (track) => sharePublishOptions(call, track),
        );
        if (on && nativeShare?.call === call && !call.e2ee && call.lkRoom) {
            // A plain call's share is only substituted if its sender took the
            // transform. If not, the placeholder would go out: stop and say so.
            const n = nativeShare;
            const pc = publisherConnection(call.lkRoom);
            if (pc && !senderHasTransform(pc, n.track)) {
                console.error(
                    "[native share] the sender didn't take the substitution transform; using the browser's capture from now on",
                );
                nativeDisabled = true;
                await runSetScreenShareEnabled(false);
                notifyVoiceNotice(t("client.couldNotStartScreenShare"));
                return false;
            }
        }
        if (on && nativeShare?.call === call) {
            void logNativeShareStartedOnceInfo(nativeShare);
            void reportNativeShareSize(nativeShare);
        }
        if (on) void superviseShareEncoder(call);
        else shareSupervision++;
        if (on) void publishShareAudio(call);
        else stopShareAudio();
        if (on) warnIfShareAudioDenied(call);
        if (on && screenShareQualityKey() !== startedWith)
            void setScreenShareQuality(
                settingsState.screenShareResolution,
                Number(settingsState.screenShareFps),
            );
        return on;
    } catch (err) {
        if (on) cancelShareAudioWait();
        if (nativeShare?.call === call) {
            console.warn(
                "[native share] stopped: the share failed to publish; using the browser's capture next time",
            );
            void nativeShare.handle.destroy();
        }
        if (isUserCancel(err)) return false;
        console.error("Screen share failed:", err);
        // Left the call while the picker was open: LiveKit already dropped
        // the late track, and a failure toast for an ended call is noise.
        if (activeVoice !== call) return false;
        notifyVoiceNotice(t("client.couldNotStartScreenShare"));
        return false;
    }
}

/** Android's share: no getDisplayMedia exists in the WebView, so the native
 *  plugin captures and encodes the screen, and the placeholder track it
 *  feeds is published here (the same substitution as Windows). */
async function setAndroidScreenShare(
    call: ActiveVoiceCall,
    on: boolean,
): Promise<boolean> {
    if (!on) {
        if (nativeShare?.call === call) await stopAndroidShare();
        return false;
    }
    if (nativeShare?.call === call) return true;
    if (androidStarting) return false;
    androidStarting = true;
    try {
        return await startAndroidShare(call);
    } catch (err) {
        console.error("Android screen share failed:", err);
        if (activeVoice === call)
            notifyVoiceNotice(t("client.couldNotStartScreenShare"));
        return false;
    } finally {
        androidStarting = false;
    }
}

async function startAndroidShare(call: ActiveVoiceCall): Promise<boolean> {
    const lkRoom = call.lkRoom;
    if (!lkRoom) {
        notifyVoiceNotice(t("client.couldNotStartScreenShare"));
        return false;
    }
    const encrypted = !!call.e2ee;
    // Checked before the plugin asks for consent: a room that can't be served
    // shouldn't prompt for a capture that would go nowhere.
    if (!androidRoomCanShare(androidShareEnv(), encrypted)) {
        notifyVoiceNotice(t("client.androidShareNeedsWebView"));
        return false;
    }
    const worker = call.e2ee ? roomWorkers.get(lkRoom) : undefined;
    const pc = call.e2ee ? null : publisherConnection(lkRoom);
    if (call.e2ee ? !worker : !pc) {
        notifyVoiceNotice(t("client.couldNotStartScreenShare"));
        return false;
    }
    const res = screenShareCaptureResolution(
        settingsState.screenShareResolution,
        Number(settingsState.screenShareFps),
    );
    const started = await startAndroidScreenShare({
        fps: res.frameRate,
        // Low until WebRTC has an uplink estimate; tuneNativeBitrate then
        // follows it up (an uncapped share would otherwise open at its cap).
        bitrate: nativeBitrateTarget(screenShareBitrateNow(), null),
        maxWidth: res.width,
        maxHeight: res.height,
    });
    // The user declined the system's capture consent: quietly nothing.
    if (!started) return false;

    const helper: NativeShareHelperInfo = { info: null, size: null };
    // Set once the source exists; the handle is what the state and the
    // plugin's stop go through.
    let source: NativeShareSource | null = null;
    const handle: NativeShareHandle = {
        send: (command) => source?.send(command),
        destroy: () => {
            source?.destroy();
            void stopAndroidScreenShare();
        },
    };
    const abandon = (why: string): false => {
        console.warn(`[native share] ${why}; the share is stopped`);
        handle.destroy();
        if (activeVoice === call)
            notifyVoiceNotice(t("client.couldNotStartScreenShare"));
        return false;
    };
    if (activeVoice !== call) {
        handle.destroy();
        return false;
    }
    source = createNativeShareSource(started.helper, {
        fps: res.frameRate,
        onInfo: nativeShareLogger(helper),
        onEnded: (reason) => {
            if (!source || nativeShare?.handle !== handle) return;
            console.warn(
                `[native share] stopped: the helper ended (${reason}); the share is over`,
            );
            notifyVoiceNotice(t("client.screenShareStopped"));
            void setScreenShareEnabled(false);
        },
    });
    if (!source) return abandon("the WebView can't hand frames to script");
    const sub = source.takeSubstitutionPort();
    if (!sub) return abandon("no substitution port");
    let transformWorker: Worker | null = null;
    if (call.e2ee && worker) attachToE2EEWorker(worker, sub);
    else if (pc) {
        transformWorker = createSubstitutionWorker(sub);
        queueSenderTransform(pc, source.track, transformWorker);
    }
    const track = new call.lk.LocalVideoTrack(source.track, undefined, false);
    if (started.info.width && started.info.height)
        helper.size = nativeShareSize({
            event: "size",
            width: started.info.width,
            height: started.info.height,
        });
    reportSizeFrom(track, () => helper.size);
    const state: NativeShareState = {
        call,
        handle,
        track: source.track,
        published: track,
        worker: transformWorker,
        e2eeWorker: call.e2ee ? (worker ?? null) : null,
        bitrate: null,
        timer: null,
        helper,
        reportedSize: null,
    };
    nativeShare = state;
    // The local tile shows the decoded preview, from the first frame on.
    registerNativePreview(source.track, source.previewTrack);
    try {
        await call.local.publishTrack(track, {
            source: call.lk.Track.Source.ScreenShare,
            stream: SCREEN_SHARE_STREAM,
            // Same encoding as the Windows share (see nativeSharePublishOptions).
            screenShareEncoding: {
                maxBitrate: nativeSenderBitrate(screenShareStartBitrate()),
                maxFramerate: res.frameRate * 2,
            },
            degradationPreference: "maintain-resolution",
            videoCodec: "h264",
            backupCodec: false,
            simulcast: false,
        });
    } catch (err) {
        console.error("Android screen share publish failed:", err);
        await stopAndroidShare();
        if (activeVoice === call)
            notifyVoiceNotice(t("client.couldNotStartScreenShare"));
        return false;
    }
    if (!call.e2ee && pc && !senderHasTransform(pc, source.track)) {
        console.error(
            "[native share] the sender didn't take the substitution transform; the share is stopped",
        );
        await stopAndroidShare();
        notifyVoiceNotice(t("client.couldNotStartScreenShare"));
        return false;
    }
    if (nativeShare !== state) return false;
    state.timer = setInterval(
        () => void tuneNativeBitrate(state),
        NATIVE_TUNE_MS,
    );
    void logNativeShareStartedOnceInfo(state);
    void reportNativeShareSize(state);
    return true;
}

/** Stop an Android share: unpublish its track (the UI follows the event),
 *  stop the placeholders, and stop the native capture. */
async function stopAndroidShare(): Promise<void> {
    const n = nativeShare;
    if (!n) return;
    nativeShare = null;
    if (n.timer) clearInterval(n.timer);
    dropQueuedTransform(n.track);
    if (n.e2eeWorker) detachFromE2EEWorker(n.e2eeWorker);
    n.worker?.terminate();
    if (n.published && activeVoice === n.call)
        await n.call.local.unpublishTrack(n.published).catch(() => {});
    n.handle.destroy();
}

/** Publish the audio the desktop picker set up for the share just started,
 *  if any. Failure leaves the share running without audio. */
async function publishShareAudio(call: ActiveVoiceCall): Promise<void> {
    await publishTakenShareAudio(call, await takeShareAudio());
}

/** Publish the app audio of a grant already taken (see takeShareAudio). The
 *  capture behind it is already running in main. Returns the published
 *  track, or null when there was nothing to publish. */
async function publishTakenShareAudio(
    call: ActiveVoiceCall,
    audio: ShareAudioResult | null,
): Promise<LivekitClient.LocalAudioTrack | null> {
    if (!audio || audio.kind === "none") return null;
    let handle: ShareAudioTrack | null = null;
    try {
        if (audio.kind !== "failed") handle = await openShareAudioTrack(audio);
    } catch (err) {
        console.error("Screen share audio failed:", err);
    }
    if (!handle) {
        releaseShareAudio(audio);
        if (activeVoice === call) {
            notifyVoiceNotice(t("client.couldNotShareScreenAudio"));
        }
        return null;
    }
    const local = call.local;
    const sharing = () =>
        activeVoice === call &&
        !!local.getTrack(call.lk.Track.Source.ScreenShare);
    if (!sharing()) {
        handle.close();
        stopShareAudioCapture();
        return null;
    }
    stopShareAudio();
    const track = new call.lk.LocalAudioTrack(handle.track, undefined, false);
    shareAudio = { call, track, handle };
    try {
        await local.publishTrack(track, {
            source: call.lk.Track.Source.ScreenShareAudio,
            stream: SCREEN_SHARE_STREAM,
            audioPreset: call.lk.AudioPresets.musicHighQualityStereo,
            forceStereo: true,
            dtx: false,
            red: false,
        });
    } catch (err) {
        console.error("Screen share audio publish failed:", err);
        if (shareAudio?.track === track) stopShareAudio();
        return null;
    }
    // The share may have ended while this published.
    if (!sharing() && shareAudio?.track === track) {
        stopShareAudio();
        return null;
    }
    notifyCallVideo(call);
    return track;
}

/** The source change in flight: a second press joins it instead of opening a
 *  second picker. */
let sourceChange: Promise<void> | null = null;

/** Stop a helper taken for a pick that is then not used (as the desktop
 *  bridge stops a port nobody takes). */
function stopPickedHelper(picked: NativeSharePort): void {
    picked.port.postMessage({ cmd: "stop" });
    picked.port.close();
}

/** "Change what you're sharing": open the picker and swap the published
 *  ScreenShare (and its audio) to the new source without unpublishing, so
 *  viewers keep the share tile. Where the swap can't be done in place (the
 *  full mesh, or the native helper kinds that differ) the share is republished
 *  instead. A cancelled picker leaves the share as it was. */
export function changeScreenShareSource(): Promise<void> {
    if (!sourceChange) {
        sourceChange = runChangeScreenShareSource().finally(() => {
            sourceChange = null;
        });
    }
    return sourceChange;
}

async function runChangeScreenShareSource(): Promise<void> {
    const call = activeVoice;
    if (!call || fileShareRun || androidShare.native) return;
    const source = call.lk.Track.Source.ScreenShare;
    const cur = call.local.getTrack(source);
    if (!cur) return;
    if (!call.lkRoom || !(cur instanceof call.lk.LocalVideoTrack)) {
        // Nothing to swap in place (the full mesh publishes its own tracks):
        // the share is stopped and started again.
        await setScreenShareEnabled(false);
        await setScreenShareEnabled(true);
        return;
    }
    // Config first, as a start does: the new grant's helper is launched for
    // the configuration in place when the picker answers.
    configureShareNative(call);
    let tracks: LivekitClient.LocalTrack[];
    try {
        tracks = await call.lk.createLocalScreenTracks(screenShareCapture());
    } catch (err) {
        // A grant's app audio may still turn up after a failed picker: take
        // it (or release it when it arrives) so its capture doesn't run on.
        void takeShareAudio(0).then((a) => {
            if (a) releaseShareAudio(a);
        });
        if (isUserCancel(err)) return;
        console.error("Screen share source change failed:", err);
        if (activeVoice === call)
            notifyVoiceNotice(t("client.couldNotStartScreenShare"));
        return;
    }
    const newVideo = tracks.find(
        (x): x is LivekitClient.LocalVideoTrack => x.kind === "video",
    );
    const newAudio = tracks.find(
        (x): x is LivekitClient.LocalAudioTrack => x.kind === "audio",
    );
    // The app audio of the new grant (Electron). Taken now: main has already
    // started its capture, if it has one.
    const appAudio = await takeShareAudio();
    // The helper port for the new grant, when the native helper is wanted.
    const nativePick = nativeRequested
        ? await takeNativeSharePort(nativePortWaitMs())
        : null;
    if (
        !newVideo ||
        activeVoice !== call ||
        call.local.getTrack(source) !== cur
    ) {
        // Nothing to swap to, or the call or share changed while the picker
        // was open: the new capture is dropped.
        for (const x of tracks) x.stop();
        if (appAudio) releaseShareAudio(appAudio);
        if (nativePick) stopPickedHelper(nativePick);
        return;
    }

    const curNative = isNativeShareTrack(cur);
    const newNative = !!nativePick;
    const n = nativeShare?.call === call ? nativeShare : null;
    const hasBackup =
        ((cur as unknown as { simulcastCodecs?: Map<unknown, unknown> })
            .simulcastCodecs?.size ?? 0) > 0;
    const trackHealthy =
        cur.mediaStreamTrack.readyState === "live" &&
        !!cur.sender &&
        cur.sender.transport?.state !== "closed";
    const progress: SourceChangeProgress = {
        videoDone: false,
        oldGone: false,
        pickUsed: false,
        audioUsed: false,
    };
    changingShareSource = true;
    try {
        if (
            curNative &&
            nativePick &&
            n &&
            n.track.readyState === "live" &&
            cur.sender?.transport?.state !== "closed" &&
            (cur.getProcessor() as unknown) === n.handle &&
            n.handle.swapHelper?.(nativePick.port)
        ) {
            // (b) native to native: the helper is swapped under the same
            // placeholder track, so the viewers' tile stays.
            progress.pickUsed = true;
            n.bitrate = null;
            n.lowBitrate = null;
            n.uplink = undefined;
            n.helper.info = nativePick.info.encoder
                ? (nativePick.info as NativeShareInfo)
                : null;
            n.helper.size = nativeShareSize({
                event: "started",
                width: nativePick.info.width,
                height: nativePick.info.height,
            });
            n.reportedSize = null;
            // The browser capture is only the fallback: stop it, so it
            // doesn't draw its border.
            newVideo.mediaStreamTrack.stop();
            progress.videoDone = true;
            void tuneNativeBitrate(n);
            void logNativeShareStartedOnceInfo(n);
            void reportNativeShareSize(n);
        } else if (!curNative && !newNative && trackHealthy && !hasBackup) {
            // (a) browser to browser: LiveKit moves the sender to the new
            // capture (through the crop processor, when there is one).
            newVideo.mediaStreamTrack.contentHint = "detail";
            await cur.replaceTrack(newVideo.mediaStreamTrack, {
                userProvidedTrack: false,
            });
            // From here the new capture is the live sender track.
            progress.videoDone = true;
            try {
                if (!cur.getProcessor()) await trimShareForGpu(cur);
                void setScreenShareQuality(
                    settingsState.screenShareResolution,
                    Number(settingsState.screenShareFps),
                );
                void superviseShareEncoder(call);
            } catch (err) {
                console.error("Screen share source trim failed:", err);
            }
        } else {
            // (c) republish: the old share is unpublished (its helper, if any,
            // ends with it) and the new source published in its place.
            await republishShareSource(
                call,
                cur,
                newVideo,
                nativePick,
                progress,
            );
            progress.videoDone = true;
        }
        // The share may have ended under us (a failed republish ends it).
        if (activeVoice !== call || !call.local.getTrack(source)) {
            newAudio?.stop();
            if (appAudio) releaseShareAudio(appAudio);
            return;
        }
        progress.audioUsed = true;
        await swapShareAudio(call, appAudio, newAudio);
    } catch (err) {
        console.error("Screen share source change failed:", err);
        if (!progress.videoDone) {
            // Nothing live was swapped: undo what this change took.
            for (const x of tracks) x.stop();
            if (nativePick && !progress.pickUsed) stopPickedHelper(nativePick);
            if (appAudio && !progress.audioUsed) releaseShareAudio(appAudio);
            // The old share is already unpublished: end it, so the state is
            // consistent (the tile goes, as a failed start's does).
            if (progress.oldGone)
                await setScreenShareEnabled(false).catch(() => {});
            if (activeVoice === call)
                notifyVoiceNotice(t("client.couldNotStartScreenShare"));
        } else {
            // The share is running on its new source: only its audio failed.
            if (appAudio && !progress.audioUsed) releaseShareAudio(appAudio);
            if (activeVoice === call)
                notifyVoiceNotice(t("client.couldNotShareScreenAudio"));
        }
    } finally {
        changingShareSource = false;
    }
    if (activeVoice === call) notifyCallVideo(call);
}

/** How far a source change got, so its failure handling knows what to undo:
 *  the old video gone, the new helper port handed off, the video swapped
 *  (the share goes on, so a later failure is audio only), the audio taken. */
interface SourceChangeProgress {
    videoDone: boolean;
    oldGone: boolean;
    pickUsed: boolean;
    audioUsed: boolean;
}

/** Path (c) of a source change: unpublish the share's current video and
 *  publish the new capture in its place (native or browser, by the pick).
 *  The old helper, if any, is ended here, so its end is not the share's. */
async function republishShareSource(
    call: ActiveVoiceCall,
    cur: LivekitClient.LocalTrack,
    newVideo: LivekitClient.LocalVideoTrack,
    nativePick: NativeSharePort | null,
    progress: SourceChangeProgress,
): Promise<void> {
    const source = call.lk.Track.Source.ScreenShare;
    if (nativeShare?.call === call) endNativeShare(nativeShare.handle);
    await whileRepublishing(call, source, cur, async () => {
        await call.local.unpublishTrack(cur);
        progress.oldGone = true;
        if (activeVoice !== call) {
            newVideo.stop();
            if (nativePick) stopPickedHelper(nativePick);
            return;
        }
        // From here the port belongs to the publish (startNativeShare).
        progress.pickUsed = true;
        await call.local.publishTrack(
            newVideo,
            await sharePublishOptions(call, newVideo, nativePick),
        );
    });
    if (nativeShare?.call === call) {
        const ns = nativeShare;
        const pc =
            call.e2ee || !call.lkRoom ? null : publisherConnection(call.lkRoom);
        // A plain call's share is only substituted if its sender took the
        // transform (as on a start): if not, the share stops and says so.
        if (pc && !senderHasTransform(pc, ns.track)) {
            console.error(
                "[native share] the sender didn't take the substitution transform; using the browser's capture from now on",
            );
            nativeDisabled = true;
            await setScreenShareEnabled(false);
            notifyVoiceNotice(t("client.couldNotStartScreenShare"));
            return;
        }
        void logNativeShareStartedOnceInfo(ns);
        void reportNativeShareSize(ns);
    }
    void superviseShareEncoder(call);
}

/** The audio of a source change. Electron's app audio (appAudio) is set up by
 *  main when the new grant is answered; main also stops the old capture then
 *  (appAudio.start calls stop first), so the old handle is closed here without
 *  calling stopShareAudioCapture (that would kill the new capture). Only when
 *  no new capture is wanted is the running one stopped. Browser audio
 *  (getDisplayMedia's own) replaces the old track in place, or is published
 *  when there was none. The mute state is kept. */
async function swapShareAudio(
    call: ActiveVoiceCall,
    appAudio: ShareAudioResult | null,
    browserAudio: LivekitClient.LocalAudioTrack | undefined,
): Promise<void> {
    const local = call.local;
    const audioSource = call.lk.Track.Source.ScreenShareAudio;
    const oldApp = shareAudio;
    // On Electron the app audio is the ScreenShareAudio publication itself, so
    // it is browser audio only when it isn't the app track (read before the
    // app audio is unpublished below).
    const audioPub = local.getTrack(audioSource) as
        LivekitClient.LocalAudioTrack | undefined;
    const oldBrowser =
        audioPub && audioPub !== oldApp?.track ? audioPub : undefined;
    const wasMuted = !!oldApp?.track.isMuted || !!audioPub?.isMuted;
    // The app audio wins only when there is no browser audio.
    const wantApp =
        !browserAudio &&
        (appAudio?.kind === "pcm" || appAudio?.kind === "device");
    // 1. Retire the old app audio (its capture is already the new one's, or
    //    stopped below).
    if (oldApp) {
        shareAudio = null;
        oldApp.handle.close();
        await local.unpublishTrack(oldApp.track).catch(() => {});
    }
    if (!wantApp && oldApp) stopShareAudioCapture();
    if (appAudio && !wantApp) releaseShareAudio(appAudio);
    // 2. Browser audio: in place of the old one, or as the first.
    let next: LivekitClient.LocalAudioTrack | null = null;
    if (browserAudio && oldBrowser) {
        await oldBrowser.replaceTrack(browserAudio.mediaStreamTrack, {
            userProvidedTrack: false,
        });
        next = oldBrowser;
    } else {
        if (oldBrowser) await local.unpublishTrack(oldBrowser).catch(() => {});
        if (browserAudio) {
            await local.publishTrack(
                browserAudio,
                await sharePublishOptions(call, browserAudio),
            );
            next = browserAudio;
        }
    }
    // 3. Or the app audio of the new grant.
    if (wantApp && appAudio)
        next = await publishTakenShareAudio(call, appAudio);
    // Keep the mute the user set (the store's flag follows the track).
    if (next) {
        if (next.isMuted !== wasMuted)
            await (wasMuted ? next.mute() : next.unmute()).catch(() => {});
    }
    voiceCallState.shareAudioMuted = !!next && wasMuted;
}

/** Share a local file as the call's screen share. Zam plays the file in a
 *  local element and publishes its captured video as ScreenShare and its
 *  sound as ScreenShareAudio, at a bitrate matched to the file (capped by the
 *  share's pick). The native helper is never used. Replaces a running screen
 *  share. Returns whether the file is now published. */
export async function startFileShare(file: File): Promise<boolean> {
    const call = activeVoice;
    if (!call) return false;
    await stopFileShare();
    if (activeVoice !== call) return false;
    if (call.local.getTrack(call.lk.Track.Source.ScreenShare)) {
        await setScreenShareEnabled(false);
        if (activeVoice !== call) return false;
    }
    const gen = ++fileShareGen;
    const live = () => activeVoice === call && gen === fileShareGen;
    const video = openFileShareElement(file, () => failFileShare(gen));
    const ready = await waitForFileShareReady(video);
    if (!ready) {
        // An element error has already failed the share (and bumped the
        // generation), so this only handles a release that didn't.
        failFileShare(gen);
        return false;
    }
    if (!live()) return false;
    playFileShare();
    const stream = captureFileShareStream(video);
    const videoSource = stream?.getVideoTracks()[0];
    if (!stream || !videoSource) {
        stream?.getTracks().forEach((track) => track.stop());
        failFileShare(gen);
        return false;
    }
    // Motion, not text: a played file moves, so keep the frame rate.
    videoSource.contentHint = "motion";
    const bitrate = fileShareMaxBitrate(
        file.size,
        video.duration,
        screenShareBitratePicked(),
    );
    const videoTrack = new call.lk.LocalVideoTrack(
        videoSource,
        undefined,
        false,
    );
    fileShareRun = { call, video: videoTrack, audio: null, stream };
    try {
        await call.local.publishTrack(videoTrack, {
            source: call.lk.Track.Source.ScreenShare,
            stream: SCREEN_SHARE_STREAM,
            screenShareEncoding: screenShareEncodingFor(
                bitrate,
                Number(settingsState.screenShareFps),
            ),
            degradationPreference: "maintain-framerate",
            ...shareCodecOptions(call, videoTrack),
        });
    } catch (err) {
        console.error("File share publish failed:", err);
        failFileShare(gen);
        return false;
    }
    if (!live()) return false;
    const audioSource = stream.getAudioTracks()[0];
    if (audioSource) {
        const audioTrack = new call.lk.LocalAudioTrack(
            audioSource,
            undefined,
            false,
        );
        try {
            await call.local.publishTrack(audioTrack, {
                source: call.lk.Track.Source.ScreenShareAudio,
                stream: SCREEN_SHARE_STREAM,
                audioPreset: call.lk.AudioPresets.musicHighQualityStereo,
                forceStereo: true,
                dtx: false,
                red: false,
            });
        } catch (err) {
            console.error("File share audio publish failed:", err);
            if (live()) showErrorToast(t("client.couldNotShareScreenAudio"));
        }
        if (live() && fileShareRun) fileShareRun.audio = audioTrack;
        else await call.local.unpublishTrack(audioTrack).catch(() => {});
    }
    if (!live()) return false;
    notifyCallVideo(call);
    return true;
}

/** A file share that can't play or publish: say so once, then stop it. */
function failFileShare(gen: number): void {
    if (gen !== fileShareGen) return;
    showErrorToast(t("fileShare.cannotPlay"));
    void stopFileShare();
}

/** Stop a file share: its playback, its captured tracks and its published
 *  tracks. Safe to call when none is running. */
export async function stopFileShare(): Promise<void> {
    fileShareGen++;
    const run = fileShareRun;
    fileShareRun = null;
    releaseFileShareElement();
    if (!run) return;
    if (activeVoice === run.call) {
        for (const track of [run.video, run.audio])
            if (track)
                await run.call.local.unpublishTrack(track).catch(() => {});
    }
    for (const track of run.stream.getTracks()) track.stop();
}

/** Stop and unpublish the share's own audio track, if there is one. */
function stopShareAudio(): void {
    const s = shareAudio;
    shareAudio = null;
    if (!s) return;
    s.handle.close();
    stopShareAudioCapture();
    if (activeVoice === s.call) {
        void s.call.local.unpublishTrack(s.track).catch(() => {});
        notifyCallVideo(s.call);
    }
}

/** Generation per room so delayed transceiver cleanup never negotiates concurrently
 *  with a freshly published share. */
const reapGenerations = new WeakMap<LivekitRoom, number>();

/** Stop the publisher's transceivers that an unpublish left empty
 *  (utils/deadTransceivers): LiveKit never does, so every share, camera
 *  toggle and codec republish kept its encoder's memory for the rest of the
 *  call. Waits for the unpublish's own negotiation to settle first. */
function reapDeadTransceivers(
    call: ActiveVoiceCall,
    lkRoom: LivekitRoom,
): void {
    const gen = reapGenerations.get(lkRoom) ?? 0;
    let tries = 0;
    const tick = () => {
        if (activeVoice !== call) return;
        if ((reapGenerations.get(lkRoom) ?? 0) !== gen) return;
        const pc = publisherConnection(lkRoom);
        if (!pc || pc.connectionState === "closed") return;
        const dead =
            pc.signalingState === "stable"
                ? deadTransceivers(pc.getTransceivers())
                : [];
        for (const t of dead) {
            try {
                t.stop();
            } catch {
                // Already stopping, or the connection is going away.
            }
        }
        if (dead.length > 0) {
            // Stopping sets the connection's negotiation-needed flag, and
            // LiveKit only negotiates when it publishes. Left set, the next
            // publish fires no negotiationneeded event, which is where a
            // plain call's native share attaches its substitution transform
            // (queueSenderTransform): negotiate now so the flag clears.
            void lkRoom.engine.negotiate().catch((err: unknown) => {
                console.warn(
                    "Renegotiating after stopping old transceivers failed:",
                    err,
                );
            });
            return;
        }
        if (++tries < 12) setTimeout(tick, 500);
    };
    setTimeout(tick, 500);
}

/** The screen share's cap: the user's pick as picked, or in automatic mode
 *  none in practice (utils/screenShareBitrate shareBitrateCap). Congestion
 *  control, not this, holds the share under the uplink. */
function screenShareBitratePicked(): number {
    return shareBitrateCap(settingsState.screenShareBitrate, uploadOverride());
}

/** What a share is published at: its cap, or a sane start when uncapped
 *  (LiveKit hints WebRTC's estimator to start at 90% of it). The top layer
 *  goes to the full cap right after publishing (retargetShareEncodings). */
function screenShareStartBitrate(): number {
    return shareStartBitrate(screenShareBitrateNow());
}

/** What the share sends now: the pick, held under what its viewers say
 *  they can take (see applyShareRateCap). */
function screenShareBitrateNow(): number {
    const picked = screenShareBitratePicked();
    const cap = activeVoice ? shareRateCaps.get(activeVoice)?.current() : null;
    return typeof cap === "number" ? Math.min(picked, cap) : picked;
}

/** Re-target the currently published screen share to a new quality without
 *  re-acquiring the capture: applyConstraints moves the running capture's
 *  resolution/fps, then the publish encoding (bitrate/framerate cap) follows.
 *  No-op when nothing is being shared. */
async function applyScreenShareQualityNow(
    resKey: string,
    fps: number,
): Promise<void> {
    const call = activeVoice;
    if (!call) return;
    const track = call.local.getTrack(call.lk.Track.Source.ScreenShare);
    // A file share's bitrate is matched to its file, not the picked quality.
    if (!track || fileShareRun?.video === track) return;
    const native = nativeShare;
    if (native?.call === call && isNativeShareTrack(track)) {
        // The helper holds its capture size from the share's start, so only
        // frame rate and bitrate move here (a new resolution applies to the
        // next share).
        const fps = Number(settingsState.screenShareFps);
        try {
            native.handle.send({ cmd: "fps", fps });
            const params = track.sender?.getParameters();
            if (
                track.sender &&
                params &&
                applyScreenShareEncoding(params, {
                    maxBitrate: nativeSenderBitrate(screenShareBitrateNow()),
                    maxFramerate: fps * 2,
                })
            ) {
                params.degradationPreference = "maintain-resolution";
                await track.sender.setParameters(params);
            }
            native.bitrate = null;
            await tuneNativeBitrate(native);
        } catch (err) {
            console.error("Native share quality change failed:", err);
        }
        return;
    }
    // None on the mesh: there each connection has its own (connection.ts).
    const sender = track.sender;
    try {
        // Apply the new capture constraints first, so the underlying capture
        // adjusts before we change the encoding bitrate/framerate caps. Use
        // ideal so a smaller capture doesn't throw OverconstrainedError.
        const { width, height, frameRate } = screenShareCaptureResolution(
            resKey,
            fps,
        );
        await track.mediaStreamTrack.applyConstraints({
            width: { ideal: width },
            height: { ideal: height },
            frameRate: { ideal: frameRate },
        });

        const params = sender?.getParameters();
        if (
            sender &&
            params &&
            applyScreenShareEncoding(
                params,
                screenShareEncodingFor(screenShareBitrateNow(), fps),
            )
        ) {
            // Match setScreenShareEnabled: screen content prefers a sharp
            // resolution over a steady framerate under load.
            params.degradationPreference = "maintain-resolution";
            await sender.setParameters(params);
        }
    } catch (err) {
        console.error("Screen share quality change failed:", err);
        if (activeVoice === call) {
            notifyVoiceNotice(t("client.couldnTChangeScreenShareQuality"));
        }
    }
}

export function setScreenShareQuality(
    resKey: string,
    fps: number,
): Promise<void> {
    screenShareQualityChain = screenShareQualityChain.then(() =>
        applyScreenShareQualityNow(resKey, fps),
    );
    return screenShareQualityChain;
}

/** Apply the capture settings (borderless window capture) to the running
 *  native share: a new helper is started for the same window and swapped in
 *  under the same track, as a source change does, so viewers keep the tile.
 *  No-op without a native window share; the share is untouched on failure. */
async function applyNativeCaptureNow(): Promise<void> {
    const call = activeVoice;
    const n = nativeShare;
    if (!call || n?.call !== call || !call.lkRoom) return;
    const track = call.local.getTrack(call.lk.Track.Source.ScreenShare);
    if (!track || !isNativeShareTrack(track)) return;
    if (!(track instanceof call.lk.LocalVideoTrack)) return;
    if ((track.getProcessor() as unknown) !== n.handle) return;
    configureShareNative(call);
    if (!(await relaunchNativeShare())) return;
    const picked = await takeNativeSharePort(NATIVE_PORT_WAIT_MS);
    if (!picked) return;
    if (
        activeVoice !== call ||
        nativeShare !== n ||
        call.local.getTrack(call.lk.Track.Source.ScreenShare) !== track ||
        !n.handle.swapHelper?.(picked.port)
    ) {
        stopPickedHelper(picked);
        return;
    }
    n.bitrate = null;
    n.lowBitrate = null;
    n.helper.info = picked.info.encoder
        ? (picked.info as NativeShareInfo)
        : null;
    n.helper.size = nativeShareSize({
        event: "started",
        width: picked.info.width,
        height: picked.info.height,
    });
    n.reportedSize = null;
    void logNativeShareStartedOnceInfo(n);
    void reportNativeShareSize(n);
}

/** Re-apply the native capture settings to a running share (see
 *  applyNativeCaptureNow). Queued behind source changes, so the two never
 *  swap helpers at once. */
export function applyScreenShareCaptureSettings(): Promise<void> {
    const run = (sourceChange ?? Promise.resolve())
        .catch(() => {})
        .then(() => applyNativeCaptureNow())
        .catch((err) =>
            console.error("Native share capture change failed:", err),
        );
    return run;
}

/** Start/stop publishing the camera, using the configured input device. The
 *  one way a call's camera starts, so "Disabled" in settings is enforced here
 *  whichever button, keybind or system control asked. */
export async function setCameraEnabled(on: boolean): Promise<boolean> {
    const call = activeVoice;
    if (!call) return false;
    if (on && settingsState.cameraDisabled) {
        notifyVoiceNotice(t("client.cameraIsDisabledInSettings"));
        return false;
    }
    await republishSettled(call.lk.Track.Source.Camera);
    if (activeVoice !== call) return false;
    try {
        await call.local.setCameraEnabled(
            on,
            { deviceId: settingsState.videoInputDeviceId ?? undefined },
            videoCodecPublishOptions(call),
        );
        // Disabled while it was starting (its permission prompt, say).
        if (on && settingsState.cameraDisabled) return setCameraEnabled(false);
        if (activeVoice === call) {
            desiredCameraOn = on;
            // Someone may have joined while it was starting who can't watch
            // the codec picked before. A no-op when it still fits.
            if (on && call.e2ee) void queueVideoRepublish();
        }
        return on;
    } catch (err) {
        console.error("Camera enable failed:", err);
        // Same as screen share: no toast once the call has ended.
        if (activeVoice !== call) return false;
        notifyVoiceNotice(t("client.couldNotStartTheCameraCheck"));
        return false;
    }
}

/** Switch the live call's camera. Null (system default) takes effect on the
 *  next enable. No-op when not sharing camera. */
export async function setVideoInputDevice(
    deviceId: string | null,
): Promise<void> {
    const call = activeVoice;
    if (!call || !deviceId) return;
    await republishSettled(call.lk.Track.Source.Camera);
    if (activeVoice !== call) return;
    await switchInputWithRecovery(
        call,
        "videoinput",
        deviceId,
        true,
        t("client.deviceNounCamera"),
    );
}

/** Put Zam's mic chain on a live mic track. Once attached the processor
 *  stays and is reconfigured in place (a pass-through when nothing is
 *  wanted): LiveKit's swap and stop paths can throw and drop the mic (see
 *  $lib/audio/micProcessor). A restart keeps it too: LiveKit re-inits it on
 *  the new track. */
async function applyMicProcessor(
    call: ActiveVoiceCall,
    track: LivekitClient.LocalAudioTrack,
    chain: MicProcessingPlan["chain"],
): Promise<void> {
    const current = track.getProcessor() as MicProcessor | undefined;
    if (current?.name === "zam-mic-processor") {
        await current.reconfigure(chain ?? PASSTHROUGH_CHAIN);
        return;
    }
    // Only attach where nothing is: setProcessor on a track that already has
    // a processor goes through the same throwing teardown.
    if (chain && !current)
        await track.setProcessor(
            createMicProcessor(chain, () => void onMicBehind(call)),
        );
}

// The lighter noise filter this device was moved to because the chosen one was
// too slow for it. For the life of the page, never written to the settings; a
// changed voice setting gives the user's choice a new chance.
let steppedDown: NoiseSuppressionMode | null = null;
/** The step down running now. Never rejects. */
let micStep: Promise<void> | null = null;

/** The noise filter to run on our mic: the setting, unless this device could
 *  not keep up with it. */
function callNoiseMode(): NoiseSuppressionMode {
    return steppedDown ?? settingsState.noiseSuppressionMode;
}

/** Our published mic and Zam's chain on it, as far as there are any. */
function micWithProcessor(call: ActiveVoiceCall): {
    track: LivekitClient.LocalAudioTrack | undefined;
    processor: MicProcessor | undefined;
} {
    const track = call.local.getTrack(call.lk.Track.Source.Microphone) as
        LivekitClient.LocalAudioTrack | undefined;
    const current = track?.getProcessor() as MicProcessor | undefined;
    return {
        track,
        processor: current?.name === "zam-mic-processor" ? current : undefined,
    };
}

/** Our mic's chain has been too slow for real time for several seconds, so
 *  what we send has gaps. Free some CPU: first the filters on other people's
 *  voices, which are optional, then a lighter filter for the mic itself. */
async function onMicBehind(call: ActiveVoiceCall): Promise<void> {
    // The report comes only once, so sit out a republish of the mic.
    while (micCreation) await micCreation.catch(() => {});
    if (activeVoice !== call || micStep) return;
    if (call.audioGraph && call.audioGraph.denoising) {
        stopIncomingDenoise(call);
        return;
    }
    const { track, processor } = micWithProcessor(call);
    if (!track || !processor) return;
    // Being reopened, for a changed setting or device: that decides what runs,
    // and starts the clock over.
    if (track.mediaStream?.getAudioTracks()[0]?.readyState === "ended") return;
    const { engine, backend } = processor.debug();
    const next = stepDownNoiseMode(engine, backend);
    if (!next) return;
    console.warn(
        `Noise suppression ${engine} (${backend}) is too slow here: ${next}`,
    );
    steppedDown = next;
    micStep = (
        next === "browser"
            ? // The browser's filter is a capture constraint.
              applyCaptureConstraints({
                  noiseSuppressionMode: next,
                  echoCancellation: settingsState.echoCancellation,
                  micGainMode: settingsState.micGainMode,
              })
            : followNoiseMode()
    ).finally(() => (micStep = null));
    await micStep;
}

/** The debug-screen mic chain tuning, as set now. */
function micTuning(): MicTuning {
    return {
        pauseGate: settingsState.micPauseGate,
        attenuationDb: settingsState.dfAttenuationDb,
        // A running game needs the GPU more; an NPU is not in its way.
        feGpu:
            !steppedDown &&
            !gameRunning() &&
            noiseSuppressionUsesGpu(
                settingsState.noiseSuppressionMode,
                settingsState.noiseSuppressionGpu,
            ),
        feNpu: !steppedDown && webnnActive(),
        phone: onPhone(),
    };
}

/** Give the live mic the noise model that fits now: on or off the GPU as a game
 *  starts or ends, or a smaller one (onMicBehind). Only the mic chain is
 *  rebuilt; the mic itself keeps running. */
async function followNoiseMode(): Promise<void> {
    const call = activeVoice;
    const track = call?.local.getTrack(call.lk.Track.Source.Microphone) as
        LivekitClient.LocalAudioTrack | undefined;
    if (!call || !track?.getProcessor()) return;
    const { chain } = planMicProcessing(
        callNoiseMode(),
        settingsState.micGainMode,
        deepFilterSupported(),
        micTuning(),
    );
    try {
        await applyMicProcessor(call, track, chain);
    } catch (err) {
        console.warn("Mic chain change failed:", err);
    }
}
onGameRunningChange(() => void followNoiseMode());

interface VoiceCaptureOptions {
    noiseSuppressionMode: NoiseSuppressionMode;
    echoCancellation: boolean;
    micGainMode: MicGainMode;
}

/** Live NS/EC/AGC change on the published mic track (no-op when not in a
 *  call — the next join reads the settings via audioCaptureDefaults). */
export async function setVoiceCaptureConstraints(
    opts: VoiceCaptureOptions,
): Promise<void> {
    steppedDown = null;
    // Ours has to come last, also on the track it restarts.
    if (micStep) await micStep;
    await applyCaptureConstraints(opts);
}

async function applyCaptureConstraints(
    opts: VoiceCaptureOptions,
): Promise<void> {
    const call = activeVoice;
    if (!call) return;
    const plan = planMicProcessing(
        opts.noiseSuppressionMode,
        opts.micGainMode,
        deepFilterSupported(),
        micTuning(),
    );
    const c = {
        noiseSuppression: plan.noiseSuppression,
        echoCancellation: opts.echoCancellation,
        autoGainControl: plan.autoGainControl,
        // restartTrack doesn't merge audioCaptureDefaults; see joinVoiceCall.
        voiceIsolation: false,
    };
    // Keep the defaults in step so a mic track created later (first unmute
    // after joining muted) gets the same constraints; setCallMicEnabled
    // reads the settings again for its processor.
    const defaults = call.local.options.audioCaptureDefaults;
    if (defaults) Object.assign(defaults, c);
    const source = call.lk.Track.Source.Microphone;
    const track = call.local.getTrack(source) as
        LivekitClient.LocalAudioTrack | undefined;
    if (!track) return;
    // Pass the current device along so restartTrack doesn't switch to the
    // OS default. Prefer the live track's device id, else the saved selection.
    // It must be `exact`: Chromium treats a bare (ideal) deviceId as a hint
    // and re-acquired the default mic in live testing. If the exact device
    // can't be re-opened, try it as a hint before giving up rather than
    // leaving the mic dead (the restart has already stopped the old track).
    // Muted, the selection comes first: LiveKit puts a switch off until the
    // unmute, and this restart would drop it.
    const deviceId = track.isMuted
        ? (settingsState.audioInputDeviceId ?? "default")
        : ((await capturedDeviceId(track)) ??
          settingsState.audioInputDeviceId ??
          undefined);
    const attempts = deviceId ? [{ exact: deviceId }, deviceId] : [undefined];
    let failure: unknown = null;
    for (const id of attempts) {
        // A restart after the call ended would open the mic again.
        if (activeVoice !== call) return;
        try {
            await track.restartTrack({ ...c, deviceId: id });
            failure = null;
            break;
        } catch (err) {
            console.warn("Mic restart failed (deviceId %o):", id, err);
            failure = err;
        }
    }
    while (micCreation) await micCreation.catch(() => {});
    // A processor on a track that is gone would never be taken down.
    if (activeVoice !== call || call.local.getTrack(source) !== track) return;
    if (!failure) {
        try {
            await applyMicProcessor(call, track, plan.chain);
        } catch (err) {
            failure = err;
        }
    }
    // A restart or a new processor brings a new processed track: keep it
    // silent while the mic is closed.
    syncMicSending(track, micSending());
    if (failure) {
        console.error("Voice capture constraints change failed:", failure);
        if (activeVoice === call)
            notifyVoiceNotice(
                t("client.couldnTApplyAudioProcessingChange", {
                    error: errorLabel(failure),
                }),
            );
    }
}

/** Short name for an error in a notice ("OverconstrainedError: deviceId"),
 *  so a report says what actually failed. */
function errorLabel(err: unknown): string {
    if (err instanceof Error || err instanceof DOMException) {
        const detail =
            (err as { constraint?: string }).constraint || err.message;
        return detail ? `${err.name}: ${detail}` : err.name;
    }
    return String(err);
}

/** Live srcObject streams of the call's remote <audio> elements (feeds the
 *  settings tab's incoming-audio meter; re-read on voiceTick changes). */
export function getRemoteAudioStreams(): MediaStream[] {
    if (!activeVoice) return [];
    const streams: MediaStream[] = [];
    for (const el of activeVoice.audioEls)
        if (el.srcObject instanceof MediaStream) streams.push(el.srcObject);
    return streams;
}

/** One participant as the call debug panel shows them. */
export interface CallDebugParticipant {
    identity: string;
    userId: string;
    /** LiveKit's server-side grade of THEIR connection: excellent/good/poor/lost. */
    quality: string;
    /** Their microphone's receive-side stats, or null when not subscribed. */
    audio: RawStat[] | null;
}

/** One LiveKit connection of the call (the publishing one, or a listen-only remote SFU). */
export interface CallDebugConnection {
    /** Stable across polls: the publish key, or the remote's key. */
    key: string;
    /** The SFU's service host, for display. */
    server: string;
    publishing: boolean;
    state: string;
    /** WebSocket signalling round trip, ms. */
    signalRttMs: number | null;
    region: string | null;
    serverVersion: string | null;
    publisher: RawStat[] | null;
    subscriber: RawStat[] | null;
    /** LiveKit's grade of OUR connection to this SFU. */
    localQuality: string;
    participants: CallDebugParticipant[];
    /** MediaStreamTrack id -> whose track it is and what it carries, so
     *  the RTP streams in the reports can be labelled. */
    owners: Record<string, StreamOwner>;
    /** Every camera and screen share on this connection, ours included. */
    videos: VideoTrackDebug[];
    /** The SFU's signalling URL, to ask how it is routed (proxy). */
    sfuUrl: string | null;
}

/** What the debug panel needs to know about one video track. */
function videoTrackDebug(
    call: ActiveVoiceCall,
    pub: TrackPublication,
    identity: string | null,
): VideoTrackDebug {
    const lk = call.lk;
    const track = pub.track as
        | (Track & {
              streamState?: unknown;
              attachedElements: HTMLMediaElement[];
          })
        | undefined;
    const mst = track?.mediaStreamTrack;
    const settings = (identity === null ? mst?.getSettings() : undefined) as
        (MediaTrackSettings & { displaySurface?: string }) | undefined;
    const els = (track?.attachedElements ?? []).filter(
        (el): el is HTMLVideoElement => el instanceof HTMLVideoElement,
    );
    let elementFrames: number | null = null;
    for (const el of els) {
        const q = el.getVideoPlaybackQuality?.();
        if (q) elementFrames = (elementFrames ?? 0) + q.totalVideoFrames;
    }
    const remote = pub as TrackPublication & {
        isSubscribed?: boolean;
        isEnabled?: boolean;
    };
    return {
        identity,
        source:
            pub.source === lk.Track.Source.ScreenShare
                ? "screen_share"
                : pub.source === lk.Track.Source.Camera
                  ? "camera"
                  : "unknown",
        subscribed: identity === null ? true : !!remote.isSubscribed,
        muted: pub.isMuted,
        enabled: identity === null ? true : remote.isEnabled !== false,
        streamPaused: track?.streamState === lk.Track.StreamState.Paused,
        trackState: mst?.readyState ?? null,
        trackMuted: mst ? mst.muted : null,
        captureWidth: settings?.width ?? null,
        captureHeight: settings?.height ?? null,
        captureFps: settings?.frameRate ?? null,
        displaySurface: settings?.displaySurface ?? null,
        elements: els.length,
        elementFrames,
        elementWidth: els[0]?.videoWidth ?? null,
        elementHeight: els[0]?.videoHeight ?? null,
        decryptErrors: identity ? (call.decryptErrors.get(identity) ?? 0) : 0,
    };
}

function connectionVideos(
    call: ActiveVoiceCall,
    lkRoom: LivekitRoom,
    publishing: boolean,
): VideoTrackDebug[] {
    const out: VideoTrackDebug[] = [];
    if (publishing)
        for (const pub of lkRoom.localParticipant.videoTrackPublications.values())
            out.push(videoTrackDebug(call, pub as TrackPublication, null));
    for (const p of lkRoom.remoteParticipants.values())
        for (const pub of p.videoTrackPublications.values())
            out.push(
                videoTrackDebug(
                    call,
                    pub as TrackPublication,
                    memberIdentity(p.identity),
                ),
            );
    return out;
}

/** Every track of this connection by MediaStreamTrack id: ours (both the
 *  captured track and a processor's output, which is what is sent) and each
 *  remote participant's subscribed ones. */
function trackOwners(lkRoom: LivekitRoom): Record<string, StreamOwner> {
    const owners: Record<string, StreamOwner> = {};
    const add = (
        track: unknown,
        source: string,
        identity: string | null,
    ): void => {
        const t = track as
            | {
                  mediaStreamTrack?: MediaStreamTrack;
                  processor?: { processedTrack?: MediaStreamTrack };
              }
            | undefined;
        const owner = { source: source as StreamOwner["source"], identity };
        for (const mst of [t?.mediaStreamTrack, t?.processor?.processedTrack])
            if (mst) owners[mst.id] = owner;
    };
    for (const pub of lkRoom.localParticipant.trackPublications.values())
        add(pub.track, pub.source, null);
    for (const p of lkRoom.remoteParticipants.values())
        for (const pub of p.trackPublications.values())
            add(pub.track, pub.source, memberIdentity(p.identity));
    return owners;
}

/** Desktop and Android, when calls are set to go direct (electron/proxy.cjs,
 *  ZamProxy.java): name a call server (token service or SFU) before
 *  connecting to it, so its host skips the proxy. Media needs nothing: every IP address goes direct
 *  in that mode. The homeserver's own host is never named, so a call
 *  server sharing it keeps the homeserver on the proxy. Widgets that open
 *  their own LiveKit connection (widgetHost.ts) use this too. Resolves once
 *  the rules apply; never throws. */
export async function bypassProxyFor(url: string): Promise<void> {
    const proxy = proxyBridge();
    if (!proxy) return;
    try {
        const host = new URL(url).hostname;
        const homeserver = matrixClient
            ? new URL(matrixClient.getHomeserverUrl()).hostname
            : null;
        if (host === homeserver) return;
        await proxy.callTargets([host]);
    } catch {
        /* the call goes on with the rules it has */
    }
}

// --- end-to-end encryption ----------------------------------------------------
//
// Element Call's scheme, so the two can share an encrypted call (its
// sdk/src/media-backend/livekit): every participant encrypts with a key of
// its own. matrix-js-sdk makes ours and sends it to each participant's
// devices over Matrix (manageMediaKeys), then reports every key with the
// LiveKit identity it belongs to; each goes to LiveKit as HKDF key material
// for that identity. Every LiveKit connection gets a worker of its own, as
// one worker gets confused by streams from several rooms.

interface CallE2EE {
    /** `e2ee` options for a new LiveKit Room. */
    roomOptions: () => {
        keyProvider: LivekitClient.BaseKeyProvider;
        worker: Worker;
    };
    /** Remove and terminate one room's worker when that room disconnects or
     *  fails to connect (delayed by default so active streams can flush). */
    releaseWorker: (worker: Worker, immediate?: boolean) => void;
    /** Earlier audio frames each outgoing packet carries (see
     *  audio/redundancy): 0 sends none. */
    setAudioRedundancy: (depth: number) => void;
    /** Stop listening for keys and end the workers. */
    stop: () => void;
}

const MEDIA_KEY_EVENT = "encryption_key_changed"; // MatrixRTCSessionEvent

async function setupCallE2EE(
    lk: LivekitModule,
    session: ReturnType<MatrixClient["matrixRTC"]["getRoomSession"]>,
): Promise<CallE2EE> {
    // Element Call's MatrixKeyProvider settings.
    class MatrixKeyProvider extends lk.BaseKeyProvider {
        constructor() {
            super({ ratchetWindowSize: 10, keyringSize: 256 });
        }
        setParticipantKey(key: CryptoKey, identity: string, index: number) {
            this.onSetEncryptionKey(key, identity, index);
        }
    }
    const keyProvider = new MatrixKeyProvider();
    const onKey = (
        key: Uint8Array<ArrayBuffer>,
        index: number,
        _membership: unknown,
        identity: string,
    ) => {
        crypto.subtle
            .importKey("raw", key, "HKDF", false, ["deriveBits", "deriveKey"])
            .then(
                (material) =>
                    keyProvider.setParticipantKey(material, identity, index),
                (err: unknown) =>
                    console.error("Couldn't import a call media key:", err),
            );
    };
    session.on(MEDIA_KEY_EVENT as never, onKey as never);
    session.reemitEncryptionKeys();
    const { default: E2EEWorker } =
        await import("$lib/audio/redundancy/e2eeWorker?worker");
    const workers = new Set<Worker>();
    const terminated = new WeakSet<Worker>();
    return {
        roomOptions: () => {
            const worker = new E2EEWorker();
            workers.add(worker);
            return { keyProvider, worker };
        },
        releaseWorker: (worker, immediate = false) => {
            workers.delete(worker);
            if (terminated.has(worker)) return;
            terminated.add(worker);
            if (immediate) {
                worker.terminate();
            } else {
                // After the room has disconnected, which flushes its streams.
                setTimeout(() => worker.terminate(), 5000);
            }
        },
        setAudioRedundancy: (depth) => {
            for (const worker of workers)
                worker.postMessage({ kind: ZAM_REDUNDANCY, data: { depth } });
        },
        stop: () => {
            session.off(MEDIA_KEY_EVENT as never, onKey as never);
            // After the rooms have disconnected, which flushes their streams.
            const remaining = [...workers].filter((w) => !terminated.has(w));
            workers.clear();
            for (const w of remaining) terminated.add(w);
            if (remaining.length === 0) return;
            setTimeout(() => {
                for (const worker of remaining) worker.terminate();
            }, 5000);
        },
    };
}

export interface CallEncryptionState {
    /** Whether we encrypt, and expect others to. */
    encrypted: boolean;
    /** In an encrypted call, who sends unencrypted media (an app without
     *  encryption): we still play it, since LiveKit passes a participant's
     *  frames through when the server marks their tracks unencrypted, but
     *  they can't play ours. User ids, once each. */
    unencrypted: string[];
}

const encryptionSubscribers = new Set<
    (state: CallEncryptionState | null) => void
>();

/** Fires with the call's encryption state whenever it changes; null when the
 *  call ends. */
export function onCallEncryptionChanged(
    cb: (state: CallEncryptionState | null) => void,
): () => void {
    encryptionSubscribers.add(cb);
    return () => encryptionSubscribers.delete(cb);
}

function notifyCallEncryption(call: ActiveVoiceCall): void {
    if (activeVoice !== call) return;
    const unencrypted = new Set<string>();
    if (call.e2ee) {
        for (const lkRoom of callLkRooms(call))
            for (const p of lkRoom.remoteParticipants.values())
                for (const pub of p.trackPublications.values())
                    if (!pub.isEncrypted)
                        unencrypted.add(
                            userIdFromIdentity(memberIdentity(p.identity)),
                        );
    }
    const state: CallEncryptionState = {
        encrypted: call.e2ee !== null,
        unencrypted: [...unencrypted].sort(),
    };
    for (const cb of encryptionSubscribers) cb(state);
}

// --- video codecs -------------------------------------------------------------

interface LocalVideoCodecs {
    /** What this browser can send that LiveKit will publish as asked. */
    send: VideoCodec[];
    /** What it can decode; announced to the others. */
    decode: VideoCodec[];
    /** The sendable ones it encodes on the GPU. */
    hardware: VideoCodec[];
}

const WEBRTC_MIME: Record<VideoCodec, string> = {
    av1: "video/AV1",
    h265: "video/H265",
    vp9: "video/VP9",
    h264: "video/H264",
    vp8: "video/VP8",
};

function rtpCodecMimes(kind: "send" | "receive"): string[] {
    try {
        const win = webrtcWindow();
        const api = kind === "send" ? win.RTCRtpSender : win.RTCRtpReceiver;
        return (
            api.getCapabilities?.("video")?.codecs.map((c) => c.mimeType) ?? []
        );
    } catch {
        return [];
    }
}

async function localVideoCodecs(lk: LivekitModule): Promise<LocalVideoCodecs> {
    // LiveKit quietly publishes its default instead of AV1, VP9 or HEVC where
    // it doesn't trust the browser's support, so those aren't offered there.
    const send = codecsFromMimeTypes(rtpCodecMimes("send")).filter((c) =>
        c === "av1"
            ? lk.supportsAV1()
            : c === "vp9"
              ? lk.supportsVP9()
              : c === "h265"
                ? lk.supportsH265()
                : true,
    );
    const hardware = await Promise.all(
        send.map(async (codec) => {
            try {
                const info =
                    await webrtcWindow().navigator.mediaCapabilities.encodingInfo(
                        {
                            type: "webrtc",
                            video: {
                                contentType: WEBRTC_MIME[codec],
                                width: 1920,
                                height: 1080,
                                bitrate: 4_000_000,
                                framerate: 30,
                            },
                        },
                    );
                return info.powerEfficient ? codec : null;
            } catch {
                return null;
            }
        }),
    );
    // MediaCapabilities still says power efficient after the encoder
    // crashed the GPU: nothing is encoded on the GPU for the rest of the run.
    if (hardwareEncodeFailed) hardware.fill(null);
    // The receiver's capability list is what the call server and the other
    // participants go by, and it can name codecs no decoder here backs. Ask
    // MediaCapabilities too, and keep only what it confirms.
    const listed = codecsFromMimeTypes(rtpCodecMimes("receive"));
    const decode = await Promise.all(
        listed.map(async (codec) => {
            if (isMandatoryCodec(codec)) return codec;
            try {
                const info =
                    await webrtcWindow().navigator.mediaCapabilities.decodingInfo(
                        {
                            type: "webrtc",
                            video: {
                                contentType: WEBRTC_MIME[codec],
                                width: 1920,
                                height: 1080,
                                bitrate: 4_000_000,
                                framerate: 30,
                            },
                        },
                    );
                return info.supported ? codec : null;
            } catch {
                return codec; // can't tell: believe the capability list
            }
        }),
    );
    return {
        send,
        decode: decode.filter((c): c is VideoCodec => c !== null),
        hardware: hardware.filter((c): c is VideoCodec => c !== null),
    };
}

/** What we can send on the publishing connection: our codecs, less any the
 *  server doesn't accept (it lists those once connected). */
function sendableCodecs(call: ActiveVoiceCall): VideoCodec[] {
    // On the mesh the browsers negotiate the codec themselves.
    if (!call.lkRoom) return call.codecs.send;
    const enabled =
        (
            call.lkRoom.localParticipant as unknown as {
                enabledPublishVideoCodecs?: { mime: string }[];
            }
        ).enabledPublishVideoCodecs ?? [];
    if (enabled.length === 0) return call.codecs.send;
    const allowed = codecsFromMimeTypes(enabled.map((c) => c.mime));
    return call.codecs.send.filter((c) => allowed.includes(c));
}

/** The codec part of a video publish: the picked codec if we can send it,
 *  and for anything but VP8/H.264 an H.264 (or VP8) backup. The server asks
 *  for the backup only once a viewer can't decode the main stream, and sends
 *  it to them alone; everyone else keeps the picked codec. */
function codecPlan(call: ActiveVoiceCall, without: VideoCodec[] = []) {
    return planCodecs(
        settingsState.callVideoCodec,
        sendableCodecs(call).filter((c) => !without.includes(c)),
        peerDecode(call),
        call.e2ee !== null,
        call.codecs.hardware,
    );
}

function videoCodecPublishOptions(
    call: ActiveVoiceCall,
    without: VideoCodec[] = [],
) {
    const { current, backup } = codecPlan(call, without);
    return {
        videoCodec: current,
        backupCodec: backup ? { codec: backup } : false,
        backupCodecPolicy: call.lk.BackupCodecPolicy.SIMULCAST,
    } as const;
}

/** Whether a screen share in `codec` is sent as simulcast layers. Not H.264:
 *  when the SFU moved a viewer from one H.264 layer to another it forwarded
 *  the new layer before that layer's next keyframe, and a viewer can't start
 *  H.264 mid-stream, so the picture froze until one came (3 to 11 s, measured
 *  live 2026-11-14 with LiveKit 1.13.10: packets arriving, no frame
 *  assembled). The SFU switches layers on its own as its bandwidth estimate
 *  moves, so busy content froze over and over. One layer has nothing to
 *  switch between. H.264 matters: it's the only encoder some machines have
 *  (NVIDIA on Linux). */
function shareSimulcast(_codec: VideoCodec | undefined): boolean {
    // Back on for every codec: without a lower layer the SFU forwards a share
    // into a viewer's link even when it doesn't fit (measured on LiveKit
    // 1.13.11: no pause, ~60% loss, 0 frames). Layer switches are now rare:
    // the viewer holds itself on the low layer once the top one keeps
    // struggling, with no probe back up (utils/shareLayerHold), and encrypted
    // H.264 keyframes no longer get dropped by viewers (utils/h264ClearPps).
    return true;
}

/** The codec options for a screen share, once its capture exists: HEVC only
 *  where the capture can't trip its encoder (utils/videoCodecs hevcFitsShare),
 *  otherwise the next pick, which has a software encoder to fall back on. */
function shareCodecOptions(
    call: ActiveVoiceCall,
    track: LivekitClient.LocalTrack,
) {
    // The helper's frames are H.264 whatever the picks say.
    if (track.getProcessor()?.name === NATIVE_SHARE_PROCESSOR)
        return {
            videoCodec: "h264" as const,
            backupCodec: false as const,
            simulcast: true,
        };
    const options = shareCodecPick(call, track);
    return { ...options, simulcast: shareSimulcast(options.videoCodec) };
}

function shareCodecPick(
    call: ActiveVoiceCall,
    track: LivekitClient.LocalTrack,
) {
    // Never back onto a codec this capture's encoder already failed on.
    const failed = [...(failedShareCodecs.get(track) ?? [])];
    const options = videoCodecPublishOptions(call, failed);
    if (options.videoCodec !== "h265") return options;
    // Trimmed frames suit the encoder whatever is shared.
    if (track.getProcessor()?.name === SHARE_CROP_PROCESSOR) return options;
    const settings =
        track.mediaStreamTrack.getSettings() as MediaTrackSettings & {
            displaySurface?: string;
        };
    return hevcFitsShare(settings)
        ? options
        : videoCodecPublishOptions(call, [...failed, "h265"]);
}

/** Send a screen share trimmed to sizes a GPU encoder takes (a few pixels
 *  off the right and bottom at most), so a tab or window can stay on the GPU
 *  codec. Where the browser can't, or the trim fails, the share goes out
 *  untrimmed and shareCodecOptions keeps it off HEVC. */
// The share's encoder ladder (utils/shareCrop shareEncoderSteps). A GPU
// encoder can refuse a frame size or fail to start; Chrome then sends nothing,
// or switches codec by itself, which the SFU doesn't forward. So after each
// publish the share's sender is watched, and on failure the share moves to
// the next trim or codec.
const SHARE_CHECK_MS = 1000;
/** Seconds in which the capture delivered frames but the encoder made none
 *  before an encoder counts as failed. */
const SHARE_CHECKS_BEFORE_FAILING = 6;
/** Codecs a capture's encoder already failed on, so a later codec switch
 *  (republishVideo) doesn't put it back on one. */
const failedShareCodecs = new WeakMap<
    LivekitClient.LocalTrack,
    Set<VideoCodec>
>();
let shareSupervision = 0;

/** Whether `track`'s encoder makes `codec` frames. Waits while nothing is
 *  being sent (no one watching: the server pauses every layer), and gives up
 *  waiting (true) once `live` says the share moved on. */
async function shareEncoderWorks(
    track: LivekitClient.LocalTrack,
    codec: VideoCodec,
    live: () => boolean,
): Promise<boolean> {
    const sender = track.sender;
    if (!sender) return true;
    let firstFrames: number | null = null;
    let lastSource: number | null = null;
    let checks = 0;
    while (checks < SHARE_CHECKS_BEFORE_FAILING) {
        await new Promise((resolve) => setTimeout(resolve, SHARE_CHECK_MS));
        if (!live() || track.mediaStreamTrack.readyState === "ended")
            return true;
        const report = await sender.getStats().catch(() => null);
        if (!report) continue;
        let frames = 0;
        let sending = false;
        let otherCodec = false;
        // Frames the capture handed the encoder. A still screen or tab
        // delivers none, so its encoder has nothing to make: that is not a
        // failure (counting it as one walked healthy shares down the ladder).
        let source = null as number | null;
        report.forEach((s: RTCStats & Record<string, unknown>) => {
            if (
                s.type === "media-source" &&
                s.kind === "video" &&
                typeof s.frames === "number"
            )
                source = Math.max(source ?? 0, s.frames);
            if (s.type !== "outbound-rtp" || s.kind !== "video") return;
            if (s.active === false) return;
            sending = true;
            frames += typeof s.framesEncoded === "number" ? s.framesEncoded : 0;
            const c =
                typeof s.codecId === "string"
                    ? (report.get(s.codecId) as { mimeType?: string })
                    : undefined;
            const sent = c?.mimeType ? codecFromMime(c.mimeType) : null;
            if (sent && sent !== codec) otherCodec = true;
        });
        // Chrome gave up on the encoder and switched codec itself.
        if (otherCodec) return false;
        if (!sending) {
            firstFrames = null;
            checks = 0;
            continue;
        }
        if (firstFrames === null) firstFrames = frames;
        else if (frames > firstFrames) return true;
        // Only a second in which the capture delivered frames counts against
        // the encoder. Without the capture's count (no media-source stats)
        // there is no telling, so only a codec switch counts as failing.
        const fed =
            source !== null && lastSource !== null && source > lastSource;
        if (source !== null) lastSource = source;
        if (fed) checks++;
    }
    return false;
}

/** Watch the share just published and walk it down the ladder until its
 *  encoder makes frames: each GPU codec at each trim, then software. */
async function superviseShareEncoder(call: ActiveVoiceCall): Promise<void> {
    const generation = ++shareSupervision;
    const lp = call.lkRoom?.localParticipant;
    if (!lp) return;
    const source = call.lk.Track.Source.ScreenShare;
    const pub = lp.getTrackPublication(source);
    const track = pub?.videoTrack;
    const first = pub?.options?.videoCodec as VideoCodec | undefined;
    if (!pub || !track || !first) return;
    // A native share is H.264 with a fixed encoder: no ladder to walk.
    if (isNativeShareTrack(track)) return;
    const live = () =>
        activeVoice === call &&
        generation === shareSupervision &&
        lp.getTrackPublication(source)?.videoTrack === track;
    const processor = track.getProcessor() as ShareCropProcessor | undefined;
    const trimming = processor?.name === SHARE_CROP_PROCESSOR;
    const settings =
        track.mediaStreamTrack.getSettings() as MediaTrackSettings & {
            displaySurface?: string;
        };
    const failed = failedShareCodecs.get(track) ?? new Set<VideoCodec>();
    failedShareCodecs.set(track, failed);
    const steps = shareEncoderSteps({
        first,
        ranked: codecPlan(call).available.filter((c) => !failed.has(c)),
        hardware: call.codecs.hardware,
        software: ["h264", "vp8"],
        canTrim: trimming,
        allowWithoutTrim: (c) => c !== "h265" || hevcFitsShare(settings),
    });
    for (let i = 0; i < steps.length; i++) {
        const step = steps[i];
        const codec = step.codec as VideoCodec;
        if (i > 0) {
            if (trimming && step.align !== null)
                processor!.setAlign(step.align);
            console.warn(
                `Screen share encoder failed on ${steps[i - 1].codec}` +
                    `${steps[i - 1].align ? ` (${steps[i - 1].align}px)` : ""}` +
                    `, trying ${codec}${step.align ? ` (${step.align}px)` : ""}`,
            );
            const backup = call.e2ee
                ? null
                : backupCodecFor(codec, sendableCodecs(call));
            try {
                await whileRepublishing(call, source, track, async () => {
                    await lp.unpublishTrack(track, false);
                    if (activeVoice !== call) {
                        track.stop();
                        return;
                    }
                    await publishWithRetry(lp, track, {
                        ...pub.options,
                        source,
                        videoCodec: codec,
                        backupCodec: backup ? { codec: backup } : false,
                        simulcast: shareSimulcast(codec),
                    });
                });
            } catch (err) {
                console.error("Screen share encoder fallback failed:", err);
                return;
            }
            if (activeVoice !== call) return;
        }
        if (await shareEncoderWorks(track, codec, live)) return;
        if (!live()) return;
        if (steps[i + 1]?.codec !== codec) failed.add(codec);
    }
    console.error("No encoder could send this screen share");
    notifyVoiceNotice(t("client.couldNotStartScreenShare"));
}

async function trimShareForGpu(track: LivekitClient.LocalTrack): Promise<void> {
    const processor = createShareCropProcessor();
    if (!processor) return;
    try {
        await (track as LivekitClient.LocalVideoTrack).setProcessor(processor);
    } catch (err) {
        console.error("Screen share trim failed:", err);
    }
}

/** Codecs this platform lists but can't show, known from how it is set up
 *  (filled in at the start of a call, see platformUndecodable). */
let platformBlocked: VideoCodec[] = [];

/** Codecs left out of what we decode: the user's list plus the platform's. */
function blockedCodecs(): VideoCodec[] {
    // Debug override: offer and accept every codec the browser lists.
    if (settingsState.ignoreCodecSupport) return [];
    return [
        ...new Set([...settingsState.blockedDecodeCodecs, ...platformBlocked]),
    ];
}

/** The Flatpak's NVIDIA video decoding (Settings > Debug) is the only way
 *  Chromium decodes HEVC on Linux, and what it produces for HEVC is a black
 *  picture, while H.264 and VP9 through the same path are fine. Treat HEVC
 *  as undecodable there so senders use H.264 instead. */
async function platformUndecodable(): Promise<VideoCodec[]> {
    try {
        const info = await window.desktop?.gpu?.info();
        return info?.nvidiaVideo?.activeAtLaunch ? ["h265"] : [];
    } catch {
        return [];
    }
}

/** What this device tells the call it can watch: what it has, less what is
 *  known not to work (settings). */
function localDecode(call: ActiveVoiceCall): VideoCodec[] {
    return withoutBlocked(call.codecs.decode, blockedCodecs());
}

/** The blocked-codec list changed (Settings, or a stream that never decoded):
 *  tell everyone and renegotiate what we receive. */
export function refreshDecodeSupport(): void {
    const call = activeVoice;
    if (!call) return;
    if (call.lkRoom) announceCodecs(call, call.lkRoom);
    resubscribeVideo(call);
}

/** Hold incoming screen shares back by the user's smoothing delay, so a
 *  jittery connection fills the buffer instead of showing as stalls and
 *  catch-up bursts. 0 puts the browser's own choice back. */
function applyShareSmoothing(track: unknown): void {
    const t = track as { setPlayoutDelay?: (seconds: number) => void } | null;
    try {
        t?.setPlayoutDelay?.(settingsState.shareSmoothingMs / 1000);
    } catch {
        // A receiver that is gone, or a browser without the hint.
    }
}

/** Re-apply the smoothing delay to the shares (video and share audio) already arriving. */
export function refreshShareSmoothing(): void {
    const call = activeVoice;
    if (!call) return;
    const share = call.lk.Track.Source.ScreenShare;
    const shareAudioSource = call.lk.Track.Source.ScreenShareAudio;
    for (const lkRoom of callLkRooms(call))
        for (const p of lkRoom.remoteParticipants.values()) {
            for (const pub of p.videoTrackPublications.values())
                if (pub.source === share) applyShareSmoothing(pub.track);
            for (const pub of p.audioTrackPublications.values())
                if (pub.source === shareAudioSource)
                    applyShareSmoothing(pub.track);
        }
}

/** Drop and re-take video subscriptions so the server offers them again
 *  and, with the codecs we can't show now out of our answer (see
 *  installDecodePreferences), sends the backup stream instead. */
function resubscribeVideo(call: ActiveVoiceCall): void {
    const camera = call.lk.Track.Source.Camera;
    const share = call.lk.Track.Source.ScreenShare;
    for (const lkRoom of callLkRooms(call))
        for (const p of lkRoom.remoteParticipants.values())
            for (const pub of p.videoTrackPublications.values()) {
                if (pub.source !== camera && pub.source !== share) continue;
                pub.setSubscribed(false);
                setTimeout(() => {
                    if (activeVoice === call) pub.setSubscribed(true);
                }, 500);
            }
}

let decodePreferencesInstalled = false;

/** The codecs a subscription is answered with come from the browser's
 *  capability list, so a codec listed but not working here would still be
 *  accepted, and the server would send it instead of the H.264 backup. Take
 *  the blocked ones out of every video receiver once the server's offer is
 *  in. Does nothing while nothing is blocked. */
function installDecodePreferences(): void {
    if (decodePreferencesInstalled) return;
    if (
        typeof RTCPeerConnection === "undefined" ||
        typeof RTCRtpReceiver === "undefined" ||
        !RTCRtpReceiver.getCapabilities
    )
        return;
    decodePreferencesInstalled = true;
    // On the RTCPeerConnection of every window calls use (webrtcRealm).
    onWebrtcRealm(patchDecodePreferences);
    onWebrtcRealm(patchBaselineAnswer);
    onWebrtcRealm(patchAnswerStartHint);
    onWebrtcRealm(patchNativeShareTransform);
}

/** A plain call's native share is sent through a substitution transform,
 *  attached at the sender's first negotiation (queueSenderTransform). After a
 *  GPU exit the call fully reconnects on new peer connections (webrtcRealm,
 *  scheduleGpuReconnect) and LiveKit publishes the same track again on a new
 *  transceiver, where nothing attached it: viewers got the raw 64x64 grey
 *  placeholders for the rest of the share. Queue it again wherever that track
 *  is added. The worker takes any number of transforms. */
function patchNativeShareTransform(pc: typeof RTCPeerConnection): void {
    const original = pc.prototype.addTransceiver;
    pc.prototype.addTransceiver = function (
        this: RTCPeerConnection,
        ...args: Parameters<RTCPeerConnection["addTransceiver"]>
    ) {
        const n = nativeShare;
        const [source] = args;
        if (n?.worker && typeof source !== "string" && source === n.track)
            queueSenderTransform(this, source, n.worker);
        return original.apply(this, args);
    };
}

// No temporal layers (L1T3) on H.264/HEVC: Zam used to add them where the
// GPU encoder offered them, and viewers then saw the share jump back a frame
// or two several times a second (measured on a local LiveKit 1.13.11:
// Chromium-encoded H.264, 49 backward jumps in 30 s with L1T3, none
// without). Simulcast gives a slow viewer a lighter stream instead.

/** The server's answer names H.264 profile 42e01f, which GPU encoders aren't
 *  offered, so the share is encoded in software (see utils/h264Profile).
 *  Only where this browser lists 42001f as a send format of its own. */
function patchBaselineAnswer(pc: typeof RTCPeerConnection): void {
    const original = pc.prototype.setRemoteDescription;
    pc.prototype.setRemoteDescription = function (
        this: RTCPeerConnection,
        ...args: Parameters<RTCPeerConnection["setRemoteDescription"]>
    ) {
        const [description] = args;
        if (
            description?.type === "answer" &&
            description.sdp &&
            settingsState.h264ProfileFix
        ) {
            const sends =
                webrtcWindow().RTCRtpSender.getCapabilities?.("video");
            const hasBaseline = sends?.codecs.some((c) =>
                c.sdpFmtpLine?.includes("profile-level-id=42001f"),
            );
            if (hasBaseline) {
                args[0] = {
                    type: "answer",
                    sdp: baselineH264Answer(description.sdp),
                };
            }
        }
        return original.apply(this, args);
    } as RTCPeerConnection["setRemoteDescription"];
}

/** WebRTC reads the start hint from the answer, where the server's has none
 *  for H.264 (utils/callStartHint copyStartHints). */
function patchAnswerStartHint(pc: typeof RTCPeerConnection): void {
    const original = pc.prototype.setRemoteDescription;
    pc.prototype.setRemoteDescription = function (
        this: RTCPeerConnection,
        ...args: Parameters<RTCPeerConnection["setRemoteDescription"]>
    ) {
        const [description] = args;
        if (description?.type === "answer" && description.sdp) {
            const offer = this.localDescription?.sdp;
            if (offer)
                args[0] = {
                    type: "answer",
                    sdp: copyStartHints(offer, description.sdp),
                };
        }
        return original.apply(this, args);
    } as RTCPeerConnection["setRemoteDescription"];
}

function patchDecodePreferences(pc: typeof RTCPeerConnection): void {
    const original = pc.prototype.setRemoteDescription;
    pc.prototype.setRemoteDescription = async function (
        this: RTCPeerConnection,
        ...args: Parameters<RTCPeerConnection["setRemoteDescription"]>
    ) {
        const result = await original.apply(this, args);
        const blocked = blockedCodecs();
        if (blocked.length > 0 && args[0]?.type === "offer") {
            try {
                const codecs =
                    webrtcWindow().RTCRtpReceiver.getCapabilities(
                        "video",
                    )?.codecs;
                const kept = codecs?.filter(
                    (c) => !isBlockedMime(c.mimeType, blocked),
                );
                if (kept && codecs && kept.length < codecs.length) {
                    for (const tr of this.getTransceivers()) {
                        if (tr.receiver.track.kind !== "video") continue;
                        if (tr.direction === "inactive") continue;
                        try {
                            tr.setCodecPreferences(kept);
                        } catch {
                            /* leave this one as negotiated */
                        }
                    }
                }
            } catch {
                /* keep the original answer */
            }
        }
        return result;
    } as RTCPeerConnection["setRemoteDescription"];
}

// A received video stream that has delivered data for a few samples and
// decoded nothing means this device can't decode its codec.
const decodeWatch = new Map<string, { samples: number }>();

async function checkDecodeHealth(call: ActiveVoiceCall): Promise<void> {
    // In an encrypted call a stream whose frames can't be decrypted (no key
    // yet, an older client) never reaches the decoder either, which looks
    // the same as a decoder that doesn't work. Don't blame the codec there;
    // the announced decode list and the Settings picker still apply.
    if (call.e2ee !== null) return;
    // Debug override: let a codec that doesn't decode fail visibly.
    if (settingsState.ignoreCodecSupport) return;
    if (!call.lkRoom) return;
    const pcm = (
        call.lkRoom.engine as
            | {
                  pcManager?: {
                      subscriber?: {
                          getStats(): Promise<RTCStatsReport> | undefined;
                      };
                  };
              }
            | undefined
    )?.pcManager;
    const stats = await reportValues(pcm?.subscriber?.getStats());
    if (!stats || activeVoice !== call) return;
    const byId = new Map(stats.map((s) => [s.id, s]));
    const seen = new Set<string>();
    for (const s of stats) {
        if (s.type !== "inbound-rtp" || (s.kind ?? s.mediaType) !== "video")
            continue;
        seen.add(s.id);
        const w = decodeWatch.get(s.id) ?? { samples: 0 };
        w.samples++;
        decodeWatch.set(s.id, w);
        const mime = String(byId.get(String(s.codecId ?? ""))?.mimeType ?? "");
        const codec = codecFromMime(mime);
        if (
            !codec ||
            isMandatoryCodec(codec) ||
            isBlockedMime(mime, blockedCodecs()) ||
            !isDecodeStall({
                bytes: Number(s.bytesReceived) || 0,
                framesDecoded: Number(s.framesDecoded) || 0,
                samples: w.samples,
            })
        )
            continue;
        setBlockedDecodeCodecs([...settingsState.blockedDecodeCodecs, codec]);
        notifyVoiceNotice(
            t("client.codecCouldNotBeDecoded", {
                codec: VIDEO_CODEC_LABELS[codec],
            }),
        );
        refreshDecodeSupport();
    }
    for (const id of [...decodeWatch.keys()])
        if (!seen.has(id)) decodeWatch.delete(id);
}

/** Tell the call what we decode. Only our own SFU carries it (we are
 *  listen-only on others); remote publishers also listen there. */
function announceCodecs(call: ActiveVoiceCall, lkRoom: LivekitRoom): void {
    if (activeVoice !== call) return;
    announceAttributes(lkRoom, {
        [DECODE_ATTRIBUTE]: encodeDecodeAttribute(localDecode(call)),
    });
}

/** What each participant we publish to decodes; null for those who didn't
 *  say. */
function peerDecode(call: ActiveVoiceCall): (VideoCodec[] | null)[] {
    // Debug override: treat every peer as not having said, so the picked
    // codec is sent even to someone who reports they can't decode it.
    const room = call.lkRoom;
    if (!room) return [];
    if (settingsState.ignoreCodecSupport)
        return [...room.remoteParticipants.values()].map(() => null);
    return [...room.remoteParticipants.values()].map((p) =>
        parseDecodeAttribute(callAttribute(call, p, DECODE_ATTRIBUTE)),
    );
}

export interface CallCodecState {
    /** What we can send. */
    sendable: VideoCodec[];
    /** What we can send that everyone who said what they decode can watch. */
    available: VideoCodec[];
    /** The sendable codecs this device encodes on the GPU. */
    hardware: VideoCodec[];
    /** What our camera and screen share use. */
    current: VideoCodec;
    /** What the user picked; differs from `current` in an encrypted call
     *  while someone can't watch the pick. */
    picked: VideoCodec;
    /** Whether the call is end-to-end encrypted. */
    encrypted: boolean;
}

const codecSubscribers = new Set<(state: CallCodecState | null) => void>();

/** Fires with the call's codec choices whenever they change; null when the
 *  call ends. */
export function onCallCodecsChanged(
    cb: (state: CallCodecState | null) => void,
): () => void {
    codecSubscribers.add(cb);
    return () => codecSubscribers.delete(cb);
}

function notifyCallCodecs(call: ActiveVoiceCall): void {
    if (activeVoice !== call) return;
    const plan = codecPlan(call);
    const state: CallCodecState = {
        sendable: sendableCodecs(call),
        available: plan.available,
        hardware: call.codecs.hardware,
        current: plan.current,
        // Automatic never differs from what it sends.
        picked:
            settingsState.callVideoCodec === "auto"
                ? plan.current
                : settingsState.callVideoCodec,
        encrypted: call.e2ee !== null,
    };
    for (const cb of codecSubscribers) cb(state);
    // Encrypted, the codec follows who's in the call (planCodecs): move what
    // we're sending when that changes. A no-op when it already matches.
    if (call.e2ee) queueVideoRepublish();
}

/** Our video tracks being unpublished to come straight back (another codec,
 *  another captured source), by source. Until they are back the camera or
 *  share still counts as on, and turning it on or off waits: a toggle in
 *  between found nothing published, so "off" was undone when the track came
 *  back and "on" published a second camera that no button could stop. */
const republishing = new Map<
    string,
    {
        call: ActiveVoiceCall;
        track: LivekitClient.LocalTrack;
        done: Promise<void>;
    }
>();

/** Run `swap`, which unpublishes `track` and publishes it (or what replaces
 *  it) again. */
async function whileRepublishing(
    call: ActiveVoiceCall,
    source: LivekitClient.Track.Source,
    track: LivekitClient.LocalTrack,
    swap: () => Promise<void>,
): Promise<void> {
    let finish = () => {};
    const done = new Promise<void>((resolve) => (finish = resolve));
    const entry = { call, track, done };
    republishing.set(source, entry);
    try {
        await swap();
    } finally {
        if (republishing.get(source) === entry) republishing.delete(source);
        finish();
        notifyCallVideo(call);
    }
}

/** Resolves once no track of `source` is being republished. */
async function republishSettled(
    source: LivekitClient.Track.Source,
): Promise<void> {
    for (let r = republishing.get(source); r; r = republishing.get(source))
        await r.done;
}

let codecSwitchChain: Promise<void> = Promise.resolve();

/** Pick the codec for the camera and screen share, and move whatever is
 *  being sent now over to it. A published track can't change codec, so each
 *  is unpublished and published again: viewers see it drop for a moment. */
export function switchCallVideoCodec(codec: VideoCodec): Promise<void> {
    setCallVideoCodec(codec);
    const call = activeVoice;
    if (call) notifyCallCodecs(call);
    return queueVideoRepublish();
}

/** Republish the camera and screen share wherever their codec isn't the
 *  one codecPlan wants. */
function queueVideoRepublish(): Promise<void> {
    codecSwitchChain = codecSwitchChain.then(async () => {
        const c = activeVoice;
        if (!c) return;
        for (const source of [
            c.lk.Track.Source.Camera,
            c.lk.Track.Source.ScreenShare,
        ])
            await republishVideo(c, source);
    });
    return codecSwitchChain;
}

/** publishTrack, tried once more after a short wait: publishing right after
 *  an unpublish occasionally fails while the server is still dropping the
 *  old track. */
async function publishWithRetry(
    lp: LivekitRoom["localParticipant"],
    track: Parameters<LivekitRoom["localParticipant"]["publishTrack"]>[0],
    options: Parameters<LivekitRoom["localParticipant"]["publishTrack"]>[1],
): Promise<void> {
    try {
        await lp.publishTrack(track, options);
    } catch (err) {
        const media =
            "mediaStreamTrack" in track ? track.mediaStreamTrack : track;
        if (media.readyState === "ended") throw err;
        await new Promise((resolve) => setTimeout(resolve, 500));
        await lp.publishTrack(track, options);
    }
}

async function republishVideo(
    call: ActiveVoiceCall,
    source: LivekitClient.Track.Source,
): Promise<void> {
    if (!call.lkRoom) return;
    const lp = call.lkRoom.localParticipant;
    const pub = lp.getTrackPublication(source);
    const track = pub?.videoTrack;
    if (!pub || !track) return;
    // A native share's sender can't be rebuilt here (its transform would be
    // lost), and it is H.264 already.
    if (track.getProcessor()?.name === NATIVE_SHARE_PROCESSOR) return;
    const codecOptions =
        source === call.lk.Track.Source.ScreenShare
            ? shareCodecOptions(call, track)
            : videoCodecPublishOptions(call);
    if (pub.options?.videoCodec === codecOptions.videoCodec) return;
    // What it was published with, to go back to if the new codec won't start.
    const previous = { ...pub.options, source };
    const options = { ...pub.options, ...codecOptions, source };
    if (source === call.lk.Track.Source.ScreenShare) {
        options.screenShareEncoding = screenShareEncodingFor(
            screenShareStartBitrate(),
            Number(settingsState.screenShareFps),
        );
    }
    await whileRepublishing(call, source, track, async () => {
        try {
            await lp.unpublishTrack(track, false);
            if (activeVoice !== call) {
                track.stop();
                return;
            }
            await publishWithRetry(lp, track, options);
            if (source === call.lk.Track.Source.ScreenShare)
                void superviseShareEncoder(call);
        } catch (err) {
            console.error("Video codec switch failed:", err);
            if (activeVoice === call) {
                // The old publication is already gone, so a failure here would
                // end the share. Put it back the way it was while the capture
                // still runs.
                try {
                    await publishWithRetry(lp, track, previous);
                } catch (restoreErr) {
                    console.error(
                        "Couldn't restore the video track:",
                        restoreErr,
                    );
                }
                notifyVoiceNotice(t("client.couldNotSwitchVideoCodec"));
            }
        }
    });
}

// Viewer health and redundancy run every UPLOAD_SAMPLE_MS. The upload itself
// (stores/uploadEstimate.svelte, utils/uplinkTracker) is followed every
// second, only while we send video, since with just a microphone WebRTC
// barely probes and reads far too low.
const UPLOAD_SAMPLE_MS = 3000;

function startUploadSampling(call: ActiveVoiceCall): void {
    clearLiveUploadEstimate();
    const holdTimer = setInterval(() => {
        if (activeVoice !== call) {
            clearInterval(holdTimer);
            if (!activeVoice) reportHardwareEncoding(false);
            return;
        }
        void holdShareLayers(call);
        void sampleUpload(call);
    }, 1000);
    const timer = setInterval(() => {
        if (activeVoice !== call) {
            clearInterval(timer);
            clearLiveUploadEstimate();
            return;
        }
        void checkDecodeHealth(call);
        void sampleAudioRedundancy(call);
        void reportShareHealth(call);
        applyShareRateCap(call);
    }, UPLOAD_SAMPLE_MS);
}

const micRedundancy = new WeakMap<ActiveVoiceCall, RedundancyController>();

// Viewer feedback on screen shares (utils/shareViewerFeedback).

const shareRateCaps = new WeakMap<ActiveVoiceCall, ShareRateCap>();
/** Each watched share's last inbound counters, by room and track sid. */
const shareCounters = new WeakMap<
    LivekitRoom,
    Map<string, InboundShareCounters>
>();

function shareRateCapOf(call: ActiveVoiceCall): ShareRateCap {
    let c = shareRateCaps.get(call);
    if (!c) {
        c = new ShareRateCap();
        shareRateCaps.set(call, c);
    }
    return c;
}

/** The cap our share last held, kept across a restart of the share (a new
 *  resolution republishes it). Per call, so it goes with the call. */
const shareCapMemories = new WeakMap<ActiveVoiceCall, ShareCapMemory>();
/** Our own share: one per call, so identity + source is just this. */
const OWN_SHARE_KEY = "self\u0000screen";

function shareCapMemoryOf(call: ActiveVoiceCall): ShareCapMemory {
    let m = shareCapMemories.get(call);
    if (!m) {
        m = new ShareCapMemory();
        shareCapMemories.set(call, m);
    }
    return m;
}

const NO_COUNTERS: InboundShareCounters = {
    packetsReceived: 0,
    packetsLost: 0,
    freezeCount: 0,
};

/** The bitrate our screen share is held at because a viewer can't keep up,
 *  or null when it sends what was picked. */
export function shareBitrateHeldAt(): number | null {
    return activeVoice
        ? (shareRateCaps.get(activeVoice)?.current() ?? null)
        : null;
}

/** Zam's encodings for a published (non-native) share's sender: with more
 *  than one layer, the top layer at the pick and the viewers' cap on the
 *  lower ones (the slow viewers are the ones on them); with one layer, the
 *  pick held under the cap. */
function applyShareLayers(params: RTCRtpSendParameters): boolean {
    const fps = Number(settingsState.screenShareFps);
    const layered = (params.encodings?.length ?? 0) > 1;
    if (!layered)
        return applyScreenShareEncoding(
            params,
            screenShareEncodingFor(screenShareBitrateNow(), fps),
        );
    const cap = activeVoice
        ? (shareRateCaps.get(activeVoice)?.current() ?? null)
        : null;
    return applyScreenShareEncoding(
        params,
        screenShareEncodingFor(screenShareBitratePicked(), fps),
        cap,
    );
}

/** Re-apply the share's encodings as Zam sets them (utils/screenShareEncoding:
 *  the low simulcast layer held to what a slow link carries). LiveKit builds
 *  the first encodings itself on every publish, with a low layer at a quarter
 *  of the top, which didn't fit the links it is there for. It also lifts the
 *  top layer from the start bitrate it was published at to the full cap. */
function retargetShareEncodings(call: ActiveVoiceCall): void {
    screenShareQualityChain = screenShareQualityChain.then(async () => {
        if (activeVoice !== call) return;
        const track = call.local.getTrack(call.lk.Track.Source.ScreenShare);
        if (!track || fileShareRun?.video === track) return;
        const sender = track.sender;
        const params = sender?.getParameters();
        if (!sender || !params) return;
        if (isNativeShareTrack(track)) {
            const fps = Number(settingsState.screenShareFps);
            const layered = (params.encodings?.length ?? 0) > 1;
            const cap = layered
                ? (shareRateCaps.get(call)?.current() ?? null)
                : null;
            // On a 2-layer native share, the top layer stays at the user's
            // picked bitrate while only the lower layer takes the viewer cap;
            // clamping top to screenShareBitrateNow() previously crushed the
            // full layer to <=1.2 Mbps whenever any viewer struggled.
            const topBitrate = layered
                ? screenShareBitratePicked()
                : screenShareBitrateNow();
            if (
                !applyScreenShareEncoding(
                    params,
                    {
                        maxBitrate: nativeSenderBitrate(topBitrate),
                        maxFramerate: fps * 2,
                    },
                    cap !== null ? nativeSenderBitrate(cap) : null,
                    Math.min(fps * 2, SHARE_LOW_LAYER_MAX_FPS * 2),
                )
            )
                return;
        } else if (!applyShareLayers(params)) return;
        params.degradationPreference = "maintain-resolution";
        await sender.setParameters(params).catch((err: unknown) => {
            console.warn("[share] couldn't set the share's layers:", err);
        });
    });
}

/** The layer each share was last held on, per call (utils/shareLayerMemory). */
const shareLayerMemories = new WeakMap<ActiveVoiceCall, ShareLayerMemory>();

function shareLayerMemoryOf(call: ActiveVoiceCall): ShareLayerMemory {
    let m = shareLayerMemories.get(call);
    if (!m) {
        m = new ShareLayerMemory();
        shareLayerMemories.set(call, m);
    }
    return m;
}

/** Each watched simulcast share's layer hold (utils/shareLayerHold) and its
 *  last inbound counters. */
const layerHolds = new WeakMap<
    object,
    {
        hold: ShareLayerHold;
        prev: {
            id: string;
            received: number;
            lost: number;
            decoded: number;
        } | null;
    }
>();

/** As a viewer, once a second: put each watched simulcast share on the low
 *  layer once its top layer keeps struggling, and keep it there, so the
 *  server doesn't flip the viewer between layers (a keyframe wait each
 *  time). */
async function holdShareLayers(call: ActiveVoiceCall): Promise<void> {
    const share = call.lk.Track.Source.ScreenShare;
    const now = Date.now();
    for (const lkRoom of callLkRooms(call))
        for (const p of lkRoom.remoteParticipants.values())
            for (const pub of p.videoTrackPublications.values()) {
                const track = pub.track;
                if (pub.source !== share || !track || !pub.isEnabled) continue;
                if (!pub.simulcasted) continue;
                // Per share, not per publication: a republished share is a
                // new publication, and resumes the layer held for it before.
                const memoryKey = `${memberIdentity(p.identity)}\u0000${String(pub.source)}`;
                const memory = shareLayerMemoryOf(call);
                let state = layerHolds.get(pub);
                if (!state) {
                    const recalled = memory.recall(memoryKey, now);
                    state = {
                        hold: new ShareLayerHold(recalled ?? "high", now),
                        prev: null,
                    };
                    layerHolds.set(pub, state);
                    if (recalled === "low")
                        pub.setVideoQuality(call.lk.VideoQuality.LOW);
                }
                memory.remember(memoryKey, state.hold.current(), now);
                const report = await track
                    .getRTCStatsReport()
                    .catch(() => undefined);
                if (activeVoice !== call) return;
                let r: RTCInboundRtpStreamStats | null = null;
                for (const s of report?.values() ?? [])
                    if (
                        (s as RTCStats).type === "inbound-rtp" &&
                        (s as RTCInboundRtpStreamStats).kind === "video"
                    )
                        r = s as RTCInboundRtpStreamStats;
                if (!r) continue;
                const cur = {
                    id: r.id,
                    received: r.packetsReceived ?? 0,
                    lost: r.packetsLost ?? 0,
                    decoded: r.framesDecoded ?? 0,
                };
                const prev = state.prev;
                state.prev = cur;
                if (!prev || prev.id !== cur.id) continue;
                const received = cur.received - prev.received;
                const lost = Math.max(0, cur.lost - prev.lost);
                const change = state.hold.sample(
                    {
                        loss:
                            received + lost > 0 ? lost / (received + lost) : 0,
                        stalled: received > 0 && cur.decoded === prev.decoded,
                    },
                    now,
                );
                if (change === "low")
                    pub.setVideoQuality(call.lk.VideoQuality.LOW);
            }
}

/** Whether we hold ourselves on a simulcast share's low layer, or the share
 *  has one layer: only then does our trouble with it ask the sharer to cut
 *  its bitrate (otherwise the low layer is the fix, and one slow viewer
 *  shouldn't lower the share for everyone). */
function shareReportsCount(pub: object & { simulcasted?: boolean }): boolean {
    if (!pub.simulcasted) return true;
    // A sample from just after the drop still describes the top layer.
    return (
        (layerHolds.get(pub)?.hold.heldLowFor(Date.now()) ?? 0) >=
        UPLOAD_SAMPLE_MS + 1000
    );
}

/** As a viewer: tell each sharer we watch how its share arrives. */
async function reportShareHealth(call: ActiveVoiceCall): Promise<void> {
    const share = call.lk.Track.Source.ScreenShare;
    for (const lkRoom of callLkRooms(call)) {
        let counters = shareCounters.get(lkRoom);
        if (!counters) {
            counters = new Map();
            shareCounters.set(lkRoom, counters);
        }
        const seen = new Set<string>();
        for (const p of lkRoom.remoteParticipants.values()) {
            for (const pub of p.videoTrackPublications.values()) {
                const track = pub.track;
                if (pub.source !== share || !track || !pub.isEnabled) continue;
                const sid = pub.trackSid;
                seen.add(sid);
                const report = await track
                    .getRTCStatsReport()
                    .catch(() => undefined);
                if (activeVoice !== call) return;
                let cur: InboundShareCounters | null = null;
                for (const s of report?.values() ?? []) {
                    const r = s as RTCInboundRtpStreamStats & {
                        freezeCount?: number;
                    };
                    if (r.type !== "inbound-rtp" || r.kind !== "video")
                        continue;
                    cur = {
                        packetsReceived: r.packetsReceived ?? 0,
                        packetsLost: r.packetsLost ?? 0,
                        freezeCount: r.freezeCount ?? 0,
                        bytesReceived: r.bytesReceived ?? 0,
                    };
                }
                const paused =
                    track.streamState === call.lk.Track.StreamState.Paused;
                const health = shareHealthBetween(
                    counters.get(sid) ?? null,
                    cur ?? NO_COUNTERS,
                    paused,
                    UPLOAD_SAMPLE_MS / 1000,
                );
                if (cur) counters.set(sid, cur);
                if (!health || (!cur && !paused)) continue;
                if (!shareReportsCount(pub)) continue;
                void lkRoom.localParticipant
                    .publishData(encodeShareHealth(health), {
                        reliable: true,
                        topic: SHARE_HEALTH_TOPIC,
                        destinationIdentities: [p.identity],
                    })
                    .catch(() => {});
            }
        }
        for (const sid of [...counters.keys()])
            if (!seen.has(sid)) counters.delete(sid);
    }
}

/** The bitrate a one-layer share's viewer cap cuts down from: the pick, or
 *  in automatic mode (no cap of its own) what the uplink carries now, so the
 *  first cut lands under what is actually sent rather than a third off
 *  SHARE_AUTO_MAX_BPS. */
function shareCapReference(): number {
    const picked = screenShareBitratePicked();
    if (!isAutoBitrate(settingsState.screenShareBitrate)) return picked;
    const live = uploadEstimate.live;
    return live !== null ? Math.min(picked, live) : shareStartBitrate(picked);
}

/** As a sharer: hold the share's bitrate under what its viewers take. A
 *  share sent as one layer (H.264, every native share) leaves the call server
 *  nothing lighter for a viewer who can't keep up, so without this it pauses
 *  and resumes them or forwards into loss: the stutter and rubber-banding
 *  people saw while the picture itself looked sharp. */
function applyShareRateCap(call: ActiveVoiceCall): void {
    const cap = shareRateCapOf(call);
    const track = call.local.getTrack(call.lk.Track.Source.ScreenShare);
    if (!track) {
        // The share is stopping or restarting (a new resolution republishes
        // it): keep the cap it held, so the next share resumes from it
        // rather than climbing back from the top into the same stutter.
        const held = cap.current();
        if (held !== null)
            shareCapMemoryOf(call).remember(OWN_SHARE_KEY, held, Date.now());
        cap.reset();
        return;
    }
    const before = cap.current();
    if (before === null) {
        const now = Date.now();
        const remembered = shareCapMemoryOf(call).take(OWN_SHARE_KEY, now);
        if (remembered !== null)
            cap.seed(remembered, screenShareBitratePicked(), now);
    }
    // With simulcast the cap is for the low layer (applyShareLayers), so it
    // is measured from that layer's own bitrate, not the top's.
    const layered = (track.sender?.getParameters().encodings?.length ?? 0) > 1;
    const reference = layered
        ? Math.min(
              Math.floor(screenShareBitratePicked() / 4),
              SHARE_LOW_LAYER_MAX_BPS,
          )
        : shareCapReference();
    const after = cap.update(reference, Date.now());
    if (after === before) return;
    console.info(
        after === null
            ? "[share] viewers keep up again; sending at the picked bitrate"
            : `[share] a viewer can't keep up; share bitrate held at ${Math.round(after / 1000)} kbps`,
    );
    const native = nativeShare;
    if (native?.call === call && isNativeShareTrack(track)) {
        // The helper's own encoder makes the bitrate; its tuning reads
        // screenShareBitrateNow.
        native.bitrate = null;
        native.lowBitrate = null;
        void tuneNativeBitrate(native);
        if (layered) retargetShareEncodings(call);
        return;
    }
    screenShareQualityChain = screenShareQualityChain.then(async () => {
        if (activeVoice !== call) return;
        const sender = call.local.getTrack(
            call.lk.Track.Source.ScreenShare,
        )?.sender;
        const params = sender?.getParameters();
        if (!sender || !params || !applyShareLayers(params)) return;
        params.degradationPreference = "maintain-resolution";
        await sender.setParameters(params).catch((err: unknown) => {
            console.warn("[share] couldn't change the share bitrate:", err);
        });
    });
}
const reportedLoss = new WeakMap<ActiveVoiceCall, ReportedLoss>();
const redundancyDepth = new WeakMap<ActiveVoiceCall, number>();
const congestionCaps = new WeakMap<ActiveVoiceCall, CongestionCap>();
const lastSubscriberSample = new WeakMap<LivekitRoom, TransportSummary>();
const lastLossReport = new WeakMap<
    ActiveVoiceCall,
    { loss: number; at: number }
>();

function reportedLossOf(call: ActiveVoiceCall): ReportedLoss {
    let r = reportedLoss.get(call);
    if (!r) {
        r = new ReportedLoss();
        reportedLoss.set(call, r);
    }
    return r;
}

function congestionCapOf(call: ActiveVoiceCall): CongestionCap {
    let c = congestionCaps.get(call);
    if (!c) {
        c = new CongestionCap();
        congestionCaps.set(call, c);
    }
    return c;
}

/** The worst share of audio packets lost on the way in over the last sample,
 *  across the call's connections, or null before there is a second sample. */
async function sampleListeningLoss(
    call: ActiveVoiceCall,
): Promise<number | null> {
    let worst: number | null = null;
    for (const room of callLkRooms(call)) {
        const pcm = (
            room.engine as
                | {
                      pcManager?: {
                          subscriber?: {
                              getStats(): Promise<RTCStatsReport> | undefined;
                          };
                      };
                  }
                | undefined
        )?.pcManager;
        const stats = await reportValues(pcm?.subscriber?.getStats());
        if (!stats) continue;
        const summary = summarizeTransport(
            stats,
            Date.now(),
            lastSubscriberSample.get(room) ?? null,
        );
        lastSubscriberSample.set(room, summary);
        if (summary.intervalAudioLoss !== null)
            worst = Math.max(worst ?? 0, summary.intervalAudioLoss);
    }
    return worst;
}

/** Tell the call how much audio we lose on the way in, when it is any. */
function reportListeningLoss(call: ActiveVoiceCall, loss: number | null): void {
    const now = Date.now();
    const last = lastLossReport.get(call) ?? { loss: 0, at: 0 };
    const send = nextLossReport(loss, last, now);
    if (send === null) return;
    lastLossReport.set(call, { loss: send, at: now });
    void publishCallData(call, encodeLossReport(send), {
        reliable: true,
        topic: AUDIO_LOSS_TOPIC,
    }).catch(() => {});
}

/**
 * Send audio with redundancy while anyone in the call loses packets (ours
 * on the way out, or a listener's, which they report to us) and stop once
 * the call is clean again (utils/audioRedundancy). The copies are held down
 * while the round trip shows a queue on our uplink: there they only add delay.
 * Encrypted calls repeat the earlier frames inside each packet
 * (audio/redundancy), which costs nothing to switch. The others turn RED on by
 * republishing the mic, which briefly cuts the other end's audio, so they wait
 * for the queue to go before they do, and never turn it back off: at most one
 * switch per call. A muted mic waits and picks the change up on a later
 * sample.
 */
async function sampleAudioRedundancy(call: ActiveVoiceCall): Promise<void> {
    // The mesh carries Opus's own FEC only: RED is LiveKit's publish option.
    if (!call.lkRoom) return;
    const lp = call.lkRoom.localParticipant;
    const source = call.lk.Track.Source.Microphone;
    const listening = await sampleListeningLoss(call);
    if (activeVoice !== call) return;
    reportListeningLoss(call, listening);
    const pcm = (
        call.lkRoom.engine as
            | {
                  pcManager?: {
                      publisher?: {
                          getStats(): Promise<RTCStatsReport> | undefined;
                      };
                  };
              }
            | undefined
    )?.pcManager;
    const stats = await reportValues(pcm?.publisher?.getStats());
    if (activeVoice !== call) return;
    const now = Date.now();
    const route = stats && localRouteKey(stats);
    if (route) publisherRoute.set(call, route);
    const sending = stats ? summarizeTransport(stats, now).outgoingLoss : null;
    const cap = congestionCapOf(call).sample(
        stats && outgoingAudioRtt(stats),
        route,
        now,
    );
    // Nothing sampled on our uplink yet says nothing, but listeners' reports
    // still count.
    const loss = Math.max(sending ?? 0, reportedLossOf(call).worst(now));
    let controller = micRedundancy.get(call);
    if (!controller) {
        // Only encrypted calls can switch redundancy off without a republish.
        controller = new RedundancyController(!call.e2ee);
        micRedundancy.set(call, controller);
    }
    const change = controller.push(loss, now);
    if (call.e2ee) {
        const depth = Math.min(controller.depth(), cap);
        if (redundancyDepth.get(call) !== depth) {
            redundancyDepth.set(call, depth);
            call.e2ee.setAudioRedundancy(depth);
        }
        return;
    }
    if (change === null) return;
    const pub = lp.getTrackPublication(source);
    if (!pub?.track || pub.isMuted || micCreation || (change && cap < 2)) {
        // Not now: the next sample decides again.
        controller.undo(change);
        return;
    }
    if (!(await republishMicRed(call, change))) controller.undo(change);
}

/** Republish the mic with RED on or off. Returns whether the new setting
 *  took effect, so the caller can try again on a later sample when it did
 *  not (and not believe a latched-on setting that never went out). */
async function republishMicRed(
    call: ActiveVoiceCall,
    red: boolean,
): Promise<boolean> {
    if (!call.lkRoom) return false;
    const lp = call.lkRoom.localParticipant;
    const source = call.lk.Track.Source.Microphone;
    while (micCreation) await micCreation;
    const pub = lp.getTrackPublication(source);
    const track = pub?.audioTrack;
    if (!pub || !track || activeVoice !== call) return false;
    const previous = { ...pub.options, source };
    // Held in micCreation so a mute or unmute during the swap waits for it
    // rather than creating a second track.
    const run = (async () => {
        try {
            await lp.unpublishTrack(track, false);
            if (activeVoice !== call) {
                track.stop();
                return false;
            }
            await publishWithRetry(lp, track, { ...previous, red });
            return true;
        } catch (err) {
            console.error("Mic redundancy switch failed:", err);
            if (activeVoice === call) {
                try {
                    await publishWithRetry(lp, track, previous);
                } catch (restoreErr) {
                    console.error("Couldn't restore the mic:", restoreErr);
                }
            }
            return false;
        }
    })();
    micCreation = run;
    try {
        return await run;
    } finally {
        micCreation = null;
    }
}

/** Each call's uplink, followed while it sends video. */
const uplinkTrackers = new WeakMap<ActiveVoiceCall, UplinkTracker>();

async function sampleUpload(call: ActiveVoiceCall): Promise<void> {
    if (!call.lkRoom) return;
    const lp = call.lkRoom.localParticipant;
    const sendingVideo = [
        call.lk.Track.Source.ScreenShare,
        call.lk.Track.Source.Camera,
    ].some((source) => {
        const pub = lp.getTrackPublication(source);
        return !!pub?.track && !pub.isMuted;
    });
    let tracker = uplinkTrackers.get(call);
    if (!sendingVideo) {
        reportHardwareEncoding(false);
        // Audio alone says nothing about the uplink; a later share starts
        // from a fresh reading.
        if (tracker?.current() != null) {
            tracker.reset();
            lastPublisherSample.delete(call);
            if (activeVoice === call) noteUploadEstimate(null);
        }
        return;
    }
    const pcm = (
        call.lkRoom.engine as
            | {
                  pcManager?: {
                      publisher?: {
                          getStats(): Promise<RTCStatsReport> | undefined;
                      };
                  };
              }
            | undefined
    )?.pcManager;
    const stats = await reportValues(pcm?.publisher?.getStats());
    if (!stats || activeVoice !== call) return;
    reportHardwareEncoding(
        stats.some(
            (s) =>
                s.type === "outbound-rtp" &&
                s.kind === "video" &&
                s.active !== false &&
                s.powerEfficientEncoder === true,
        ),
    );
    const now = Date.now();
    const summary = summarizeTransport(
        stats,
        now,
        lastPublisherSample.get(call) ?? null,
    );
    lastPublisherSample.set(call, summary);
    if (!tracker) {
        tracker = new UplinkTracker();
        uplinkTrackers.set(call, tracker);
    }
    const bps = tracker.sample(
        {
            available: availableOutgoingBitrate(stats),
            sent: summary.sendKbps === null ? null : summary.sendKbps * 1000,
            loss: outgoingVideoLoss(stats),
            rttMs: summary.mediaRttMs,
        },
        now,
    );
    noteUploadEstimate(bps);
    const route = localRouteKey(stats);
    if (route) publisherRoute.set(call, route);
    uplinkMemory.note(bps, route, now);
}

/** The previous publisher-transport sample of a call, for send rates. */
const lastPublisherSample = new WeakMap<ActiveVoiceCall, TransportSummary>();

async function reportValues(
    report: Promise<RTCStatsReport | undefined> | undefined,
): Promise<RawStat[] | null> {
    try {
        const r = await report;
        return r ? ([...r.values()] as RawStat[]) : null;
    } catch {
        return null;
    }
}

function serverHost(key: string): string {
    const serviceUrl = key.split("|")[0];
    try {
        return new URL(serviceUrl).host;
    } catch {
        return serviceUrl;
    }
}

/** What processes our own mic in this call, and whether it keeps up. */
export interface CallMicDebug {
    /** What runs, which can differ from the setting. Null without a mic. */
    engine: NoiseSuppressionMode | null;
    backend: DenoiseBackend | null;
    /** Speed of the mic's audio clock, 1 being real time. Less means gaps. */
    ratio: number | null;
    /** Whether the chosen filter was too slow here and a lighter one runs. */
    steppedDown: boolean;
    /** Whether the filters on other people's voices were too slow here. */
    incomingOff: boolean;
}

/** For the debug panel. Null when not in a call. */
export function getCallMicDebug(): CallMicDebug | null {
    const call = activeVoice;
    if (!call) return null;
    const { track, processor } = micWithProcessor(call);
    const {
        engine = null,
        backend = null,
        ratio = null,
    } = processor?.debug() ?? {};
    // applyCaptureConstraints keeps the defaults in step with the mic.
    const plain = call.local.options.audioCaptureDefaults?.noiseSuppression
        ? "browser"
        : "off";
    return {
        engine: engine ?? (track ? plain : null),
        backend,
        ratio,
        steppedDown: steppedDown !== null,
        incomingOff: incomingDenoiseOff,
    };
}

/**
 * A raw stats snapshot of every connection of the active call, for the debug
 * panel (utils/callStats folds it). Null when not in a call. Reads LiveKit's
 * transports through `engine.pcManager`, which is public on the engine but
 * not part of the documented surface, so every step is optional: a library
 * update that moves it degrades to empty transports, never a throw.
 */
export async function getCallDebugStats(): Promise<
    CallDebugConnection[] | null
> {
    const call = activeVoice;
    if (!call) return null;
    const entries: [string, LivekitRoom, boolean][] = [
        ...(call.lkRoom
            ? [
                  [call.publishKey, call.lkRoom, true] as [
                      string,
                      LivekitRoom,
                      boolean,
                  ],
              ]
            : []),
        ...[...call.remotes].map(
            ([key, r]) => [key, r, false] as [string, LivekitRoom, boolean],
        ),
    ];
    // Each peer-to-peer connection shows as a connection of its own.
    const mesh = Promise.all(
        call.mesh
            .debugConnections()
            .map(
                async ({
                    role,
                    identity,
                    state,
                    pc,
                }): Promise<CallDebugConnection> => {
                    const stats = await reportValues(pc.getStats());
                    return {
                        key: `mesh:${role}:${identity}`,
                        server: `${role === "publisher" ? "→" : "←"} ${identity} (peer-to-peer)`,
                        publishing: role === "publisher",
                        state,
                        signalRttMs: null,
                        region: null,
                        serverVersion: null,
                        publisher: role === "publisher" ? stats : null,
                        subscriber: role === "subscriber" ? stats : null,
                        localQuality: "",
                        participants: [],
                        owners: {},
                        videos: [],
                        sfuUrl: null,
                    };
                },
            ),
    );
    const sfus = Promise.all(
        entries.map(async ([key, lkRoom, publishing]) => {
            const engine = lkRoom.engine as
                | {
                      pcManager?: {
                          publisher?: {
                              getStats(): Promise<RTCStatsReport> | undefined;
                          };
                          subscriber?: {
                              getStats(): Promise<RTCStatsReport> | undefined;
                          };
                      };
                      client?: { rtt?: number };
                  }
                | undefined;
            const pcm = engine?.pcManager;
            const [publisher, subscriber, participants] = await Promise.all([
                reportValues(pcm?.publisher?.getStats()),
                reportValues(pcm?.subscriber?.getStats()),
                Promise.all(
                    [...lkRoom.remoteParticipants.values()].map(async (p) => {
                        const pub = p.getTrackPublication(
                            call.lk.Track.Source.Microphone,
                        );
                        return {
                            identity: memberIdentity(p.identity),
                            userId: userIdFromIdentity(
                                memberIdentity(p.identity),
                            ),
                            quality: String(p.connectionQuality),
                            audio: pub?.track
                                ? await reportValues(
                                      pub.track.getRTCStatsReport(),
                                  )
                                : null,
                        };
                    }),
                ),
            ]);
            const rtt = engine?.client?.rtt;
            return {
                key,
                server: serverHost(key),
                publishing,
                state: String(lkRoom.state),
                signalRttMs: typeof rtt === "number" && rtt > 0 ? rtt : null,
                region: lkRoom.serverInfo?.region || null,
                serverVersion: lkRoom.serverInfo?.version || null,
                publisher,
                subscriber,
                localQuality: String(lkRoom.localParticipant.connectionQuality),
                participants,
                owners: trackOwners(lkRoom),
                videos: connectionVideos(call, lkRoom, publishing),
                sfuUrl: sfuUrlOf.get(lkRoom) ?? null,
            };
        }),
    );
    return [...(await sfus), ...(await mesh)];
}

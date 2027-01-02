import { tForPlatform } from "$lib/i18n/appText";
import { t } from "$lib/i18n";
import { untrack } from "svelte";
import { bindingFor } from "$lib/stores/keybinds.svelte";
import {
    joinVoiceCall,
    leaveVoiceCall,
    setMicMuted,
    setMicClosedAtJoin,
    setMicGateOpen,
    setMicGateOpenAtJoin,
    setVoicePlaybackMuted,
    onVoiceSessionsChanged,
    onSoundboardHeard,
    onSoundboardPlay,
    onSoundboardPlayGate,
    onPeerConnected,
    playSoundboardSound,
    onVoiceConnStateChanged,
    onActiveSpeakersChanged,
    onVoiceCallError,
    onVoiceNotice,
    onVoicePlaybackBlockedChanged,
    onParticipantMuteChanged,
    onCallMicUnavailable,
    setParticipantVolume,
    setParticipantShareVolume,
    setParticipantSoundVolume,
    setParticipantLocalMute,
    setParticipantDenoise,
    setParticipantShareMute,
    setShareWatched,
    setShareAudioMuted,
    hasOwnShareAudio,
    onShareWatchersChanged,
    setParticipantVideoHidden,
    primeParticipantAudio,
    getRoom,
    getMemberName,
    getDirectRoomIds,
    getRoomCallMemberships,
    setScreenShareEnabled,
    changeScreenShareSource as changeCallScreenShare,
    startFileShare,
    stopFileShare,
    setCameraEnabled,
    setVideoInputDevice,
    onVideoTracksChanged,
    onCallCodecsChanged,
    onCallEncryptionChanged,
    fetchOwnExtendedProfile,
    selfHasActiveCall,
    setOwnProfileField,
    clearStaleOwnCallMemberships,
    getOwnUserId,
    getOwnDeviceId,
    getRoomRejoinState,
    holdSlidingSyncRoom,
} from "$lib/matrix/client";
import {
    PROFILE_FIELDS,
    buildCall,
    planFieldWrite,
    type ExtendedProfile,
} from "$lib/utils/extendedProfile";
import { setCachedProfile } from "$lib/stores/profileFields.svelte";
import {
    nextFocus,
    newRemoteShares,
    type VideoTileDescriptor,
} from "$lib/utils/videoTiles";
import type { WatchingMap } from "$lib/utils/shareWatchers";
import { callWidgetKey } from "$lib/utils/callWidgets";
import type { CallCodecState, CallEncryptionState } from "$lib/matrix/client";
import { fileShareState, pickShareFile } from "$lib/stores/fileShare.svelte";
import { androidShare } from "$lib/stores/androidScreenShare.svelte";
import {
    DEFAULT_PARTICIPANT_AUDIO,
    withVolume,
    withShareVolume,
    withSoundVolume,
    withLocalMute,
    withDenoise,
    withShareMute,
    withVideoHidden,
    type ParticipantAudio,
} from "$lib/utils/participantAudio";
import {
    toggleMute,
    toggleDeafen,
    usersFromIdentities,
    shownSpeakingUserIds,
    RECENTLY_LEFT_WINDOW_MS,
    type MuteState,
    type VoiceConnState,
    type LastLeftCall,
} from "$lib/utils/voiceCall";
import {
    diffPeerSounds,
    nextSelfSound,
    flagCallError,
    soundGate,
    INITIAL_SELF_SOUND_STATE,
    type SelfSoundState,
    type CallSoundName,
} from "$lib/utils/callSounds";
import { playCallSound, configureCallSounds } from "$lib/audio/soundEffects";
import {
    PendingJoinBlips,
    copiedSoundName,
    rememberHeardSound,
    type HeardSound,
    type RosterEntry,
} from "$lib/utils/joinSound";
import { getAvailableSoundPacks, getJoinSound } from "$lib/matrix/soundboard";
import { soundIndicatorMs, type Sound } from "$lib/utils/soundboard";
import {
    createSoundPlayTracker,
    type SoundPlayMark,
} from "$lib/utils/soundConfetti";
export type { SoundPlayMark };
import {
    settingsState,
    setParticipantAudioSetting,
} from "$lib/stores/settings.svelte";
import { auth } from "$lib/stores/auth.svelte";
import {
    retireToast,
    showErrorToast,
    showToast,
} from "$lib/stores/toasts.svelte";
import {
    readScoped,
    removeScoped,
    writeScoped,
} from "$lib/utils/scopedStorage";
import {
    CALL_HEARTBEAT_MS,
    CALL_RECORD_KEY,
    buildCallRecord,
    hasOtherCallParticipants,
    isCallRecordExpired,
    parseCallRecord,
    shouldOfferRejoin,
} from "$lib/utils/callRejoin";
import {
    UPDATE_REJOIN_POLL_MS,
    nextUpdateRejoinStep,
    type UpdateRejoinRecord,
    type UpdateRejoinStep,
} from "$lib/utils/updateRejoin";
import {
    clearUpdateRejoinRecord,
    readUpdateRejoinRecord,
    setUpdateRejoinSource,
} from "$lib/updateRejoin";
import { interfaceState, showCallView } from "$lib/stores/interface.svelte";
import { navigateToRoom, roomsState } from "$lib/stores/rooms.svelte";
import { callPipState, closePipWindow } from "$lib/stores/callPip.svelte";
import { matrixErrorMessage } from "$lib/utils/knock";
import { micErrorAction, micErrorMessage } from "$lib/utils/micErrorMessage";
import { isChunkLoadError } from "$lib/utils/chunkLoadError";
import {
    startNativeCall,
    stopNativeCall,
    onNativeCallEvent,
    releaseNativeLockScreen,
    resumeNativeCall,
    setNativeAudioRoute,
    getNativeAudioRoute,
    type NativeAudioRoute,
} from "$lib/nativeCall";
import { prefetchDenoiser } from "$lib/audio/prepareDenoiser";
import { onPhone } from "$lib/utils/mobileNative";

/** Leaves startup (sync, crypto, room list) the bandwidth first. */
const MODEL_PREFETCH_DELAY_MS = 15_000;

/** LiveKit now arrives in its own chunk, so joining can fail on the chunk
 *  fetch rather than on anything Matrix-shaped. The browser caches a failed
 *  module fetch in its module map and never evicts it, so every later join in
 *  this page fails instantly and identically — retrying is pointless and only
 *  a reload clears it. Say that, instead of toasting the raw
 *  "Failed to fetch dynamically imported module: …/CkYjDUEM.js". */
const CHUNK_LOAD_MESSAGE = tForPlatform(
    "voiceCall.couldnTLoadTheCallComponent",
);

// Active-call view state plus a tick for "who is in a call" derivations
// anywhere in the app (room list, banners). Media/SDK wiring stays in
// $lib/matrix/client; this store only mirrors it for the UI.

class VoiceCallState {
    roomId = $state<string | null>(null);
    connState = $state<VoiceConnState>(null);
    micMuted = $state(false);
    deafened = $state(false);
    mutedByDeafen = $state(false);
    speakingMemberIds = $state<string[]>([]);
    voiceTick = $state(0);
    /** Room id of a join in flight (gUM prompt → connected); UI disables
     *  join buttons while set. */
    joinPendingRoomId = $state<string | null>(null);
    /** Autoplay policy blocked remote audio ("Enable audio" in the panel). */
    playbackBlocked = $state(false);
    /** Remote identities ("@user:server:DEVICE") whose mic is muted. Only
     *  populated for the call we are connected to. */
    mutedIdentities = $state<string[]>([]);
    /** Speaking users, aggregated across all their devices — the roster is
     *  per-user (earliest device) but LiveKit speaking/mute is per user:device,
     *  so a second-device speak/mute must still light the single row. */
    /** Users playing a soundboard sound right now, with the latest sound's
     *  emoji (null when it has none) and a counter that changes on every play.
     *  Cleared when the call ends. */
    soundPlays = $state<Record<string, SoundPlayMark>>({});
    /** Active confetti bursts per user; each play stacks a new burst that
     *  runs to completion without cutting off earlier bursts. */
    soundConfetti = $state<Record<string, SoundPlayMark[]>>({});
    // Single source for every speaking indicator. Deafened lights nothing;
    // a soundboard play lights its user even with the mic closed (everyone
    // else hears it). Our own mic closed never lights our own tile.
    speakingUserIds = $derived(
        shownSpeakingUserIds({
            identities: this.speakingMemberIds,
            soundUserIds: Object.keys(this.soundPlays),
            ownUserId: getOwnUserId(),
            micMuted: this.micMuted,
            deafened: this.deafened,
        }),
    );
    /** Who watches which screen share (see utils/shareWatchers). */
    shareWatchers = $state<WatchingMap>({});
    /** Devices whose app never says what it watches: counted as watching. */
    silentDevices = $state<string[]>([]);
    /** Our own screen share has system audio published. */
    ownShareAudio = $state(false);
    /** Our own share's sound is muted (reset when a share starts or ends). */
    shareAudioMuted = $state(false);
    mutedUserIds = $derived(usersFromIdentities(this.mutedIdentities));
    /** When the current call first connected — held across reconnects so a
     *  blip doesn't reset the timer. Null when not in a call. */
    connectedAt = $state<number | null>(null);
    /** Set when THIS device leaves/tears down a room's call; read by the call
     *  surfaces to suppress the solo-leave "Join" flicker for a short window
     *  (isRecentlyLeftHere). Per-room. Cleared on connect. */
    lastLeftCall = $state<LastLeftCall | null>(null);
    /** Renderable video tiles for the current call (remote + local). */
    videoTiles = $state<VideoTileDescriptor[]>([]);
    /** Which video codecs we can send in this call, which everyone can
     *  watch, and the one in use. Null outside a call. */
    codecs = $state<CallCodecState | null>(null);
    /** Whether the call is end-to-end encrypted, and who isn't. Null
     *  outside a call. */
    encryption = $state<CallEncryptionState | null>(null);
    /** Whether WE are currently publishing a screen share / camera. Derived
     *  from videoTiles so the browser's native "Stop sharing" bar flips it. */
    screenSharing = $state(false);
    cameraOn = $state(false);
    /** The tile promoted to the spotlight, or null for the plain grid. */
    focusedTileKey = $state<string | null>(null);
    /** Room widgets opened as tiles in this call. Local to this device: no
     *  room events. Cleared when the call ends. */
    callWidgetIds = $state<string[]>([]);
    /** Android: the system held the call (a cellular call was answered).
     *  Mic and playback are muted underneath the user's own mute state. */
    onHold = $state(false);
    /** Push to talk is held / push to mute is held (Settings > Keybinds).
     *  Like a system hold, they close the mic underneath the user's own
     *  mute state without changing it. */
    pushToTalkHeld = $state(false);
    pushToMuteHeld = $state(false);
    /** Android: current audio route and the routes on offer, as the system
     *  call stack reports them. Null route = no route control here. */
    audioRoute = $state<NativeAudioRoute | null>(null);
    availableAudioRoutes = $state<NativeAudioRoute[]>([]);
    /** Sounds others played in this call, newest first, so the listener can
     *  copy one to their own soundboard. Cleared when the call ends. */
    heardSounds = $state<HeardSound[]>([]);
}

export const voiceCallState = new VoiceCallState();

// ── Call presence on the profile (MSC4426 m.call) ──────────────────────────
// Best effort throughout: a server without extended profiles, or one that
// disallows the field, must never get in the way of a call.

/** Profile keys we wrote for the current call, so leaving deletes only those. */
// ── Soundboard plays on the speaking indicator ─────────────────────────────
const soundPlayTracker = createSoundPlayTracker(
    ({ soundPlays, soundConfetti }) => {
        voiceCallState.soundPlays = soundPlays;
        voiceCallState.soundConfetti = soundConfetti;
    },
);

/** The pack entry a played sound came from, when we can see it. */
function knownCallSound(mxcUrl: string): Sound | undefined {
    const room = voiceCallState.roomId ? getRoom(voiceCallState.roomId) : null;
    return getAvailableSoundPacks(room)
        .flatMap((pack) => pack.sounds)
        .find((s) => s.mxcUrl === mxcUrl);
}

let publishedCallKeys: string[] = [];

async function publishCallStatus(joinedAtMs: number): Promise<void> {
    if (!settingsState.shareCallStatus) return;
    try {
        const profile = await fetchOwnExtendedProfile();
        if (!profile) return;
        const ops = planFieldWrite(
            profile,
            PROFILE_FIELDS.call,
            buildCall(joinedAtMs),
        );
        for (const op of ops) await setOwnProfileField(op.key, op.value);
        publishedCallKeys = ops.map((op) => op.key);
        refreshOwnProfileCache();
    } catch {
        // Not supported, not allowed, or offline: the call carries on.
    }
}

async function clearCallStatus(): Promise<void> {
    const keys = publishedCallKeys;
    publishedCallKeys = [];
    if (keys.length === 0) return;
    await Promise.allSettled(keys.map((key) => setOwnProfileField(key, null)));
    refreshOwnProfileCache();
}

function refreshOwnProfileCache(): void {
    fetchOwnExtendedProfile()
        .then((profile: ExtendedProfile | null) => {
            if (auth.userId) setCachedProfile(auth.userId, profile);
        })
        .catch(() => {});
}

/**
 * A crashed or closed app never got to clear its call field. Once synced, drop
 * one that no device of ours is actually in a call for.
 */
async function clearStaleCallStatus(): Promise<void> {
    try {
        if (voiceCallState.roomId || selfHasActiveCall()) return;
        const profile = await fetchOwnExtendedProfile();
        if (!profile) return;
        const keys = [
            PROFILE_FIELDS.call.stable,
            PROFILE_FIELDS.call.unstable,
        ].filter((key) => profile[key] !== undefined);
        await Promise.allSettled(
            keys.map((key) => setOwnProfileField(key, null)),
        );
        if (keys.length > 0) refreshOwnProfileCache();
    } catch {
        // Best effort.
    }
}

// ── Rejoin after a restart (utils/callRejoin) ──────────────────────────────
// While in a call, a per-account record names the room and refreshes a
// heartbeat. A deliberate leave or the call ending clears it. A crash or a
// close leaves it behind, and the next start may offer a rejoin. Never joins
// by itself: the prompt's Rejoin runs the same joinCall as the call button.

let recordTimer: ReturnType<typeof setInterval> | null = null;
let rejoinToastId: number | null = null;

function writeCallRecord(roomId: string, joinedAt: number): void {
    writeScoped(
        CALL_RECORD_KEY,
        auth.userId,
        JSON.stringify(
            buildCallRecord({
                roomId,
                joinedAt,
                now: Date.now(),
                video: voiceCallState.cameraOn || voiceCallState.screenSharing,
            }),
        ),
    );
}

function stopCallRecordTimer(): void {
    if (recordTimer !== null) {
        clearInterval(recordTimer);
        recordTimer = null;
    }
}

function startCallRecord(roomId: string, joinedAt: number): void {
    stopCallRecordTimer();
    writeCallRecord(roomId, joinedAt);
    recordTimer = setInterval(() => {
        const current = voiceCallState.roomId;
        if (current) writeCallRecord(current, joinedAt);
    }, CALL_HEARTBEAT_MS);
}

/** The call ended or was left on purpose: nothing to rejoin. */
function stopCallRecord(): void {
    stopCallRecordTimer();
    removeScoped(CALL_RECORD_KEY, auth.userId);
}

/** Once synced: offer to rejoin a call the last session was in, if it is
 *  recent, we are still in its room and someone else is still in the call. */
function offerRejoinIfRecorded(): void {
    if (voiceCallState.roomId !== null) return;
    const raw = readScoped(CALL_RECORD_KEY, auth.userId);
    if (raw === null) return;
    const record = parseCallRecord(raw);
    if (!record || isCallRecordExpired(record, Date.now())) {
        removeScoped(CALL_RECORD_KEY, auth.userId);
        return;
    }
    const state = getRoomRejoinState(record.roomId);
    const offer = shouldOfferRejoin({
        record,
        now: Date.now(),
        roomJoined: state?.joined ?? false,
        othersInCall: hasOtherCallParticipants(state?.memberships ?? [], {
            userId: getOwnUserId(),
            deviceId: getOwnDeviceId(),
        }),
        alreadyInCall: false,
    });
    if (!offer) return;
    const roomId = record.roomId;
    const roomName = getRoom(roomId)?.name || roomId;
    rejoinToastId = showToast(
        t(
            record.kind === "video"
                ? "voiceCall.rejoinVideoPrompt"
                : "voiceCall.rejoinVoicePrompt",
            { room: roomName },
        ),
        {
            tone: "accent",
            sticky: true,
            // Dismissing (close or Rejoin) forgets the call for good.
            onDismiss: () => removeScoped(CALL_RECORD_KEY, auth.userId),
            action: {
                label: t("voiceCall.rejoin"),
                run: () => {
                    rejoinToastId = null;
                    if (voiceCallState.roomId === null) void joinCall(roomId);
                },
            },
        },
    );
}

// ── Rejoin after an update (utils/updateRejoin) ────────────────────────────
// An update applied mid-call (a reload or a restart) leaves a record behind;
// the next start rejoins that call by itself, with the same mute and deafen
// state, as long as it is soon, the same account, and the call is still on.

/** A rejoin after an update joins with the mic closed when it was muted, so
 *  it never opens for a moment before the mute state is restored. */
let joinMicClosed = false;

/** The update rejoin still waiting for its room (at most one at a time). */
let updateRejoinWait: { cancel(): void } | null = null;

/** Wait for the room and its call members after boot, then rejoin or fall back
 *  to the crash-rejoin offer. The record is cleared once decided. The room is
 *  held subscribed meanwhile: the room list state carries no call membership,
 *  so without it the call would never show its members. */
function startUpdateRejoin(
    record: UpdateRejoinRecord,
    bootAt: number,
    sweep: Promise<void>,
): void {
    updateRejoinWait?.cancel();
    const release = holdSlidingSyncRoom(record.roomId);
    let settled = false;
    let timer: ReturnType<typeof setInterval> | undefined;
    const stop = (): void => {
        settled = true;
        if (timer !== undefined) clearInterval(timer);
        if (updateRejoinWait === handle) updateRejoinWait = null;
    };
    const handle = {
        cancel(): void {
            stop();
            release();
        },
    };
    const check = (): void => {
        if (settled) return;
        const state = getRoomRejoinState(record.roomId);
        const step: UpdateRejoinStep = nextUpdateRejoinStep({
            record,
            bootAt,
            now: Date.now(),
            userId: auth.userId,
            roomJoined: state?.joined ?? false,
            othersInCall: hasOtherCallParticipants(state?.memberships ?? [], {
                userId: getOwnUserId(),
                deviceId: getOwnDeviceId(),
            }),
            alreadyInCall:
                voiceCallState.roomId !== null ||
                voiceCallState.joinPendingRoomId !== null,
        });
        if (step === "wait") return;
        stop();
        clearUpdateRejoinRecord();
        if (step === "rejoin") {
            // The hold stays until the join has settled.
            void sweep
                .then(() => rejoinAfterUpdate(record))
                .finally(() => release());
        } else {
            release();
            offerRejoinIfRecorded();
        }
    };
    updateRejoinWait = handle;
    check();
    if (!settled) timer = setInterval(check, UPDATE_REJOIN_POLL_MS);
}

async function rejoinAfterUpdate(record: UpdateRejoinRecord): Promise<void> {
    if (
        voiceCallState.roomId !== null ||
        voiceCallState.joinPendingRoomId !== null
    )
        return;
    // Deafened from the first remote track on, not after the join settles.
    setVoicePlaybackMuted(record.deafened);
    joinMicClosed = record.micMuted;
    try {
        await joinCall(record.roomId);
    } finally {
        joinMicClosed = false;
    }
    if (voiceCallState.roomId !== record.roomId) {
        // The join failed: a deafen left set would mute the next call.
        if (voiceCallState.roomId === null) setVoicePlaybackMuted(false);
        return;
    }
    applyMuteState(
        {
            micMuted: record.micMuted,
            deafened: record.deafened,
            mutedByDeafen: record.mutedByDeafen,
        },
        currentMuteState(),
    );
}

/** Subscribe the store to client voice events. Call once from the app shell. */
export function initVoiceCall(): () => void {
    // A call joined on hold starts muted; one joined in push to talk starts
    // with the gate shut (silent, not muted). A rejoin after an update keeps
    // the mic closed when it was muted before.
    setMicClosedAtJoin(() => voiceCallState.onHold || joinMicClosed);
    // What an update about to apply records, to rejoin after it.
    const unsubUpdateRejoin = setUpdateRejoinSource(() => ({
        userId: auth.userId,
        roomId: voiceCallState.roomId,
        inCall: voiceCallState.connState !== null,
        micMuted: voiceCallState.micMuted,
        deafened: voiceCallState.deafened,
        mutedByDeafen: voiceCallState.mutedByDeafen,
    }));
    setMicGateOpenAtJoin(() => !micGated());
    // The sound engine mirrors persisted settings once per boot (account
    // switches hard-reload, so this is also the per-account init).
    configureCallSounds({
        volume: settingsState.callSoundsVolume,
        enabled: settingsState.callSoundsEnabled,
        sinkId: settingsState.audioOutputDeviceId,
    });
    primeParticipantAudio(settingsState.participantAudio);
    // Get the noise filter's files onto the device ahead of the first call,
    // once startup has settled (DeepFilterNet3's on web/PWA only: the apps
    // ship it; a plugin filter's wherever it runs).
    const prefetchTimer = setTimeout(() => {
        const mode = settingsState.noiseSuppressionMode;
        // A plugin filter's files, or DeepFilterNet3's (also where the
        // plugin filter can't run here).
        if (mode !== "browser" && mode !== "off")
            void prefetchDenoiser(mode, onPhone());
    }, MODEL_PREFETCH_DELAY_MS);

    let selfSound: SelfSoundState = INITIAL_SELF_SOUND_STATE;
    let peerEntries: RosterEntry[] | null = null;
    const lastPlayed = new Map<CallSoundName, number>();
    let recentlyLeftTimer: ReturnType<typeof setTimeout> | null = null;
    const clearRecentlyLeftTimer = () => {
        if (recentlyLeftTimer !== null) {
            clearTimeout(recentlyLeftTimer);
            recentlyLeftTimer = null;
        }
    };
    const PEER_SETTLE_MS = 2500;
    let lastRosterChangeAt = 0;
    const playGated = (name: CallSoundName) => {
        const now = Date.now();
        if (!soundGate(lastPlayed.get(name) ?? null, now)) return;
        lastPlayed.set(name, now);
        playCallSound(name);
    };
    const rosterEntries = (roomId: string | null): RosterEntry[] => {
        const room = roomId ? getRoom(roomId) : null;
        return room
            ? getRoomCallMemberships(room).map((m) => ({
                  id: `${m.userId}:${m.deviceId}`,
                  userId: m.userId,
              }))
            : [];
    };
    // A peer's join: the blip, unless their join sound (a soundboard play)
    // arrives first and replaces it (joinSound.ts).
    const joinBlips = new PendingJoinBlips({
        clock: {
            now: () => Date.now(),
            setTimer: (run, ms) => setTimeout(run, ms),
            clearTimer: (handle) =>
                clearTimeout(handle as ReturnType<typeof setTimeout>),
        },
        onBlip: () => playGated("peerJoin"),
    });
    // Our first connect: send our join sound as a soundboard play, or the
    // selfJoin blip when there is none or the send fails.
    const announceJoin = () => {
        const joinSound = getJoinSound();
        if (!joinSound) {
            playCallSound("selfJoin");
            return;
        }
        void playSoundboardSound(joinSound).then((sent) => {
            if (!sent) playCallSound("selfJoin");
        });
    };

    // Whether the active call relies on JS timers that must stay unthrottled
    // while the Electron window is occluded (DeepFilterNet3 drive timer,
    // mic/incoming voice normalization timers, speaking-mode vocal cut timer,
    // or an active screen share). The default FastEnhancer + AGC2 voice call
    // runs purely on AudioWorklet + WebRTC threads, so Electron can keep
    // backgroundThrottling enabled.
    const callNeedsTimers = (): boolean =>
        voiceCallState.screenSharing ||
        settingsState.noiseSuppressionMode === "deepfilter" ||
        settingsState.micGainMode === "normalize" ||
        settingsState.normalizeCallAudio ||
        settingsState.normalizeSoundboard ||
        (settingsState.shareVocalCut && settingsState.shareVocalCutOnlyTalking);
    let lastReportedNeedsTimers: boolean | null = null;

    const unsubSessions = onVoiceSessionsChanged(() => {
        voiceCallState.voiceTick++;
        if (voiceCallState.connState !== "connected" || !voiceCallState.roomId)
            return;
        const entries = rosterEntries(voiceCallState.roomId);
        const me = auth.userId ?? "";
        const prev = peerEntries;
        const sounds = diffPeerSounds(
            prev?.map((m) => m.id) ?? null,
            entries.map((m) => m.id),
            me,
        );
        if (sounds.length) lastRosterChangeAt = Date.now();
        // A new user (not just a new device of someone already here) may
        // have a join sound coming: their blip waits for it.
        if (prev !== null) {
            const prevUsers = new Set(prev.map((m) => m.userId));
            const nowUsers = new Set(entries.map((m) => m.userId));
            for (const userId of nowUsers)
                if (userId !== me && !prevUsers.has(userId))
                    joinBlips.joined(userId);
            for (const userId of prevUsers)
                if (userId !== me && !nowUsers.has(userId))
                    joinBlips.left(userId);
        }
        for (const sound of sounds) {
            if (sound !== "peerJoin") playGated(sound);
        }
        peerEntries = entries;
    });
    const unsubConn = onVoiceConnStateChanged((state, roomId) => {
        const prevRoomId = voiceCallState.roomId;
        const { sound, state: nextState } = nextSelfSound(state, selfSound);
        selfSound = nextState;
        if (sound === "selfJoin") announceJoin();
        else if (sound) playCallSound(sound);
        if (state === "connected" && voiceCallState.connState !== "connected") {
            // Baseline the roster silently: peers already in the call when
            // we arrive must not bloop.
            peerEntries = rosterEntries(roomId);
            // Only the FIRST connect anchors the clock: a reconnect arrives
            // here as reconnecting → connected without passing through null.
            if (voiceCallState.connectedAt === null) {
                voiceCallState.connectedAt = Date.now();
                void publishCallStatus(voiceCallState.connectedAt);
            }
            voiceCallState.lastLeftCall = null;
            clearRecentlyLeftTimer();
            // Connected here, so no prompt to rejoin is needed any more.
            if (rejoinToastId !== null) {
                retireToast(rejoinToastId);
                rejoinToastId = null;
            }
            if (roomId && voiceCallState.connectedAt !== null)
                startCallRecord(roomId, voiceCallState.connectedAt);
            // The system may have reported the route before we were
            // listening for it; later changes arrive as events.
            void getNativeAudioRoute().then((info) => {
                if (info?.route && voiceCallState.roomId) {
                    voiceCallState.audioRoute = info.route;
                    voiceCallState.availableAudioRoutes = info.available;
                }
            });
        }
        // Android: run the call as a phone call — a foreground service so it
        // survives backgrounding / screen-off, registered with the system
        // call stack. Re-sent on every state change (idempotent natively) so
        // a mic permission granted mid-join reaches the service on connect.
        if (state !== null && roomId && state !== voiceCallState.connState)
            startNativeCall(
                roomId,
                getRoom(roomId)?.name ?? "",
                getDirectRoomIds().has(roomId),
            );
        // Desktop: run the call's processes above normal priority, and only
        // disable background throttling when JS-timer stages or screen sharing
        // are active.
        if (state === "connected") {
            const needsTimers = callNeedsTimers();
            lastReportedNeedsTimers = needsTimers;
            window.desktop?.call?.setActive(true, { needsTimers });
        } else if (state === null) {
            lastReportedNeedsTimers = null;
            window.desktop?.call?.setActive(false);
        }
        voiceCallState.connState = state;
        voiceCallState.roomId = state === null ? null : roomId;
        if (state === null) {
            stopNativeCall();
            stopCallRecord();
            voiceCallState.onHold = false;
            voiceCallState.audioRoute = null;
            voiceCallState.availableAudioRoutes = [];
            peerEntries = null;
            joinBlips.clear();
            voiceCallState.micMuted = false;
            voiceCallState.deafened = false;
            voiceCallState.mutedByDeafen = false;
            voiceCallState.speakingMemberIds = [];
            voiceCallState.shareWatchers = {};
            voiceCallState.silentDevices = [];
            voiceCallState.ownShareAudio = false;
            voiceCallState.shareAudioMuted = false;
            voiceCallState.mutedIdentities = [];
            voiceCallState.connectedAt = null;
            voiceCallState.playbackBlocked = false;
            voiceCallState.videoTiles = [];
            voiceCallState.screenSharing = false;
            voiceCallState.cameraOn = false;
            voiceCallState.focusedTileKey = null;
            voiceCallState.callWidgetIds = [];
            voiceCallState.heardSounds = [];
            soundPlayTracker.clear();
            callPipState.dismissed = false;
            void clearCallStatus();
            if (prevRoomId) {
                clearRecentlyLeftTimer();
                voiceCallState.lastLeftCall = {
                    roomId: prevRoomId,
                    ts: Date.now(),
                };
                // Date.now() in the call-surface $deriveds is not reactive, so a
                // persistent self-only roster would otherwise stay frozen at
                // recentlyLeftHere=true past the window with no tick to recompute it.
                // One deterministic tick bump at window expiry restores "Join".
                recentlyLeftTimer = setTimeout(() => {
                    recentlyLeftTimer = null;
                    untrack(() => {
                        voiceCallState.voiceTick++;
                    });
                }, RECENTLY_LEFT_WINDOW_MS);
            }
        }
        voiceCallState.voiceTick++;
    });
    const unsubPeerConnected = onPeerConnected((userId) =>
        joinBlips.connected(userId),
    );
    // A soundboard play from a joiner still waiting for their blip is their
    // join sound: it plays only when join sounds are on, else the blip does.
    const unsubGate = onSoundboardPlayGate(({ userId }) => {
        const verdict = joinBlips.play(
            userId,
            settingsState.callSoundsEnabled && settingsState.customJoinSounds,
            settingsState.callSoundsEnabled,
        );
        if (verdict.blip) playGated("peerJoin");
        return verdict.play;
    });
    const unsubHeard = onSoundboardHeard(
        ({ userId, mxcUrl, shortcode, emoji }) => {
            const known = knownCallSound(mxcUrl);
            // The sender's emoji first: they may play from a pack we can't
            // see (their own), which is the common case.
            const shown = emoji ?? known?.emoji;
            voiceCallState.heardSounds = rememberHeardSound(
                voiceCallState.heardSounds,
                {
                    mxcUrl,
                    name: known?.name ?? copiedSoundName(shortcode),
                    ...(shown ? { emoji: shown } : {}),
                    userId,
                    at: Date.now(),
                },
            );
        },
    );
    const unsubPlay = onSoundboardPlay(({ userId, mxcUrl, emoji }) => {
        const known = knownCallSound(mxcUrl);
        soundPlayTracker.mark(
            userId,
            emoji ?? known?.emoji ?? null,
            soundIndicatorMs(known?.info?.duration),
        );
    });
    const unsubSpeakers = onActiveSpeakersChanged((ids) => {
        voiceCallState.speakingMemberIds = ids;
    });
    const unsubWatchers = onShareWatchersChanged((watching, silent) => {
        voiceCallState.shareWatchers = watching;
        voiceCallState.silentDevices = silent;
    });
    const unsubMutes = onParticipantMuteChanged((ids) => {
        const prev = new Set(voiceCallState.mutedIdentities);
        voiceCallState.mutedIdentities = ids;
        // A peer who just joined starts out looking muted and then unmutes
        // as their mic publishes; that is the join sound's job, not ours.
        if (
            voiceCallState.connState !== "connected" ||
            Date.now() - lastRosterChangeAt < PEER_SETTLE_MS
        )
            return;
        const next = new Set(ids);
        if ([...next].some((id) => !prev.has(id))) playGated("mute");
        else if ([...prev].some((id) => !next.has(id))) playGated("unmute");
    });
    const unsubError = onVoiceCallError((msg) => {
        selfSound = flagCallError(selfSound);
        showErrorToast(msg);
    });
    const unsubNotice = onVoiceNotice((msg) => showErrorToast(msg));
    const unsubNoMic = onCallMicUnavailable((err) => {
        voiceCallState.micMuted = true;
        showErrorToast(
            micErrorMessage(err) ?? t("voiceCall.joinedWithoutAMicrophone"),
            micErrorAction(err),
        );
    });
    // Android system call stack: hang-up / hold / mute from the notification,
    // a headset, the car, or a cellular call taking over.
    const unsubNative = [
        onNativeCallEvent("hangUp", () => leaveCall()),
        onNativeCallEvent("hold", ({ held }) => applySystemHold(held)),
        onNativeCallEvent("systemMute", ({ muted }) => {
            if (voiceCallState.roomId && muted !== voiceCallState.micMuted)
                toggleCallMute();
        }),
        onNativeCallEvent("audioRoute", ({ route, available }) => {
            voiceCallState.audioRoute = route ?? null;
            voiceCallState.availableAudioRoutes = available ?? [];
        }),
    ];
    const unsubBlocked = onVoicePlaybackBlockedChanged((blocked) => {
        voiceCallState.playbackBlocked = blocked;
    });
    let prevVideoKeys: string[] = [];
    const unsubCodecs = onCallCodecsChanged((codecs) => {
        voiceCallState.codecs = codecs;
    });
    const unsubEncryption = onCallEncryptionChanged((encryption) => {
        voiceCallState.encryption = encryption;
    });
    const unsubVideo = onVideoTracksChanged((tiles) => {
        voiceCallState.videoTiles = tiles;
        const sharingNow = tiles.some(
            (t) => t.isLocal && t.source === "screenshare",
        );
        // A new share (or the end of one) starts with its sound unmuted.
        if (sharingNow !== voiceCallState.screenSharing)
            voiceCallState.shareAudioMuted = false;
        voiceCallState.screenSharing = sharingNow;
        voiceCallState.ownShareAudio = hasOwnShareAudio();
        voiceCallState.cameraOn = tiles.some(
            (t) => t.isLocal && t.source === "camera",
        );
        voiceCallState.focusedTileKey = nextFocus(
            prevVideoKeys,
            tiles,
            voiceCallState.focusedTileKey,
            voiceCallState.callWidgetIds.map(callWidgetKey),
        );
        const newShares = newRemoteShares(prevVideoKeys, tiles);
        announceNewShares(newShares);
        if (newShares.length > 0) callPipState.dismissed = false;
        prevVideoKeys = tiles.map((t) => t.key);
        voiceCallState.voiceTick++;
    });
    // Once the first sync lands, sweep a call field left behind by a crash.
    let swept = false;
    const stopSweep = $effect.root(() => {
        $effect(() => {
            const synced =
                auth.syncState === "SYNCING" || auth.syncState === "PREPARED";
            if (!synced || swept) return;
            swept = true;
            untrack(() => {
                // Read at boot, before the sweep may drop our own membership.
                // An update applied mid-call rejoins by itself (once the room
                // and its call members have loaded); otherwise a call the last
                // session was in is only offered.
                const bootAt = Date.now();
                const updateRejoin = readUpdateRejoinRecord();
                if (!updateRejoin) offerRejoinIfRecorded();
                // A membership a reload left behind, then the call field. The
                // rejoin waits for both, so neither clears what it sets up.
                const sweep = clearStaleOwnCallMemberships()
                    .catch(() => {})
                    .then(() => clearStaleCallStatus())
                    .catch(() => {});
                if (updateRejoin)
                    startUpdateRejoin(updateRejoin, bootAt, sweep);
            });
        });
        // Re-notify Electron if timer needs flip mid-call (screen share
        // toggled, or mic processing switched to/from deepfilter or normalize).
        $effect(() => {
            const connected = voiceCallState.connState === "connected";
            const needsTimers = callNeedsTimers();
            if (!connected) {
                lastReportedNeedsTimers = null;
                return;
            }
            if (lastReportedNeedsTimers === needsTimers) return;
            lastReportedNeedsTimers = needsTimers;
            untrack(() => {
                window.desktop?.call?.setActive(true, { needsTimers });
            });
        });
    });
    return () => {
        clearTimeout(prefetchTimer);
        unsubUpdateRejoin();
        updateRejoinWait?.cancel();
        stopCallRecordTimer();
        stopSweep();
        clearRecentlyLeftTimer();
        unsubSessions();
        unsubConn();
        unsubHeard();
        unsubPlay();
        soundPlayTracker.clear();
        unsubPeerConnected();
        unsubGate();
        joinBlips.clear();
        unsubSpeakers();
        unsubWatchers();
        unsubMutes();
        unsubError();
        unsubNotice();
        unsubNoMic();
        for (const unsub of unsubNative) unsub();
        unsubBlocked();
        unsubVideo();
        unsubCodecs();
        unsubEncryption();
    };
}

export async function joinCall(roomId: string): Promise<void> {
    if (voiceCallState.joinPendingRoomId) return; // a join is already in flight
    voiceCallState.joinPendingRoomId = roomId;
    try {
        await joinVoiceCall(roomId);
    } catch (err) {
        console.error("Failed to join voice call:", err);
        // An Accept from the lock screen that never became a call must not
        // leave the app showing over it.
        releaseNativeLockScreen();
        showErrorToast(
            isChunkLoadError(err)
                ? CHUNK_LOAD_MESSAGE
                : matrixErrorMessage(
                      err,
                      t("voiceCall.couldNotJoinTheVoiceCall"),
                  ),
        );
    } finally {
        voiceCallState.joinPendingRoomId = null;
    }
}

export function leaveCall(): void {
    void leaveVoiceCall();
}

/** Push to talk is on when the setting is on and it has a key: then the mic
 *  only opens while that key is held. */
export function pushToTalkEnabled(): boolean {
    return settingsState.pushToTalk && bindingFor("pushToTalk") !== null;
}

/** Push to talk not held, or push to mute held: the mic sends silence but
 *  stays unmuted, so the rest of the call sees someone who stopped talking,
 *  not a mute (their clients show a mute and play its sound). */
function micGated(): boolean {
    return (
        voiceCallState.pushToMuteHeld ||
        (pushToTalkEnabled() && !voiceCallState.pushToTalkHeld)
    );
}

function applyMicGate(): void {
    if (!voiceCallState.roomId) return;
    setMicGateOpen(!micGated());
    // A system hold is a real mute: the line is taken for something else.
    const closed = voiceCallState.micMuted || voiceCallState.onHold;
    void setMicMuted(closed).then((ok) => {
        if (ok || closed || voiceCallState.roomId === null) return;
        // Push to talk found no mic to open: show that, as a failed unmute does.
        voiceCallState.micMuted = true;
        showErrorToast(t("voiceCall.couldNotUnmuteYourMicrophoneCheck"));
    });
}

export function setPushToTalkHeld(held: boolean): void {
    if (voiceCallState.pushToTalkHeld === held) return;
    voiceCallState.pushToTalkHeld = held;
    if (voiceCallState.roomId && pushToTalkEnabled())
        playCallSound(held ? "pttOn" : "pttOff");
    applyMicGate();
}

export function setPushToMuteHeld(held: boolean): void {
    if (voiceCallState.pushToMuteHeld === held) return;
    voiceCallState.pushToMuteHeld = held;
    applyMicGate();
}

/** Re-apply the gate after push to talk was bound or unbound. */
export function refreshMicGate(): void {
    applyMicGate();
}

function applyMuteState(next: MuteState, prev: MuteState): void {
    voiceCallState.micMuted = next.micMuted;
    voiceCallState.deafened = next.deafened;
    voiceCallState.mutedByDeafen = next.mutedByDeafen;
    // A system hold keeps both muted underneath, whatever the user toggles.
    setVoicePlaybackMuted(next.deafened || voiceCallState.onHold);
    void setMicMuted(next.micMuted || voiceCallState.onHold).then((ok) => {
        if (ok || voiceCallState.roomId === null) return;
        // The device refused — roll the UI back to the truth and say so.
        voiceCallState.micMuted = prev.micMuted;
        voiceCallState.deafened = prev.deafened;
        voiceCallState.mutedByDeafen = prev.mutedByDeafen;
        setVoicePlaybackMuted(prev.deafened);
        showErrorToast(
            next.micMuted
                ? t("voiceCall.couldNotMuteYourMicrophone")
                : t("voiceCall.couldNotUnmuteYourMicrophoneCheck"),
        );
    });
}

export function toggleCallMute(): void {
    const prev = currentMuteState();
    const next = toggleMute(prev);
    if (voiceCallState.roomId) playCallSound(next.micMuted ? "mute" : "unmute");
    applyMuteState(next, prev);
}

export function toggleCallDeafen(): void {
    const prev = currentMuteState();
    const next = toggleDeafen(prev);
    if (voiceCallState.roomId)
        playCallSound(next.deafened ? "deafen" : "undeafen");
    applyMuteState(next, prev);
}

function currentMuteState(): MuteState {
    return {
        micMuted: voiceCallState.micMuted,
        deafened: voiceCallState.deafened,
        mutedByDeafen: voiceCallState.mutedByDeafen,
    };
}

export function participantAudioFor(userId: string): ParticipantAudio {
    return (
        settingsState.participantAudio.get(userId) ?? DEFAULT_PARTICIPANT_AUDIO
    );
}

/** Set a user's local volume: persist it and apply it to any live elements.
 *  Settable for a call we haven't joined — it applies when they subscribe. */
export function setUserVolume(userId: string, volume: number): void {
    const next = withVolume(participantAudioFor(userId), volume);
    setParticipantAudioSetting(userId, next);
    setParticipantVolume(userId, next.volume);
}

/** The same for the sound of the screen or application they share. */
export function setUserShareVolume(userId: string, volume: number): void {
    const next = withShareVolume(participantAudioFor(userId), volume);
    setParticipantAudioSetting(userId, next);
    setParticipantShareVolume(userId, next.shareVolume);
}

/** The same for their soundboard clips. */
export function setUserSoundVolume(userId: string, volume: number): void {
    const next = withSoundVolume(participantAudioFor(userId), volume);
    setParticipantAudioSetting(userId, next);
    setParticipantSoundVolume(userId, next.soundVolume);
}

export function setUserLocalMute(userId: string, muted: boolean): void {
    const next = withLocalMute(participantAudioFor(userId), muted);
    setParticipantAudioSetting(userId, next);
    setParticipantLocalMute(userId, next.muted);
}

/** Mute just the sound of their screen or application share. */
export function setUserShareMute(userId: string, muted: boolean): void {
    const next = withShareMute(participantAudioFor(userId), muted);
    setParticipantAudioSetting(userId, next);
    setParticipantShareMute(userId, next.shareMuted);
}

/** Run noise suppression on someone's voice on this device. */
export function setUserDenoise(userId: string, denoise: boolean): void {
    const next = withDenoise(participantAudioFor(userId), denoise);
    setParticipantAudioSetting(userId, next);
    setParticipantDenoise(userId, denoise);
}

/** Stop watching someone's screen share for the rest of this call. Leaves
 *  the spotlight and the system picture-in-picture window if it was there. */
export function stopWatchingShare(tile: VideoTileDescriptor): void {
    if (voiceCallState.focusedTileKey === tile.key)
        voiceCallState.focusedTileKey = null;
    if (callPipState.pinnedKey === tile.key) closePipWindow();
    setShareWatched(tile.identity, false);
}

export function watchShare(tile: VideoTileDescriptor): void {
    setShareWatched(tile.identity, true);
}

/** Mute or unmute the sound of our own screen share while it keeps going. */
export function toggleShareAudioMute(): void {
    const next = !voiceCallState.shareAudioMuted;
    voiceCallState.shareAudioMuted = next;
    setShareAudioMuted(next);
}

export function setUserVideoHidden(userId: string, hidden: boolean): void {
    const next = withVideoHidden(participantAudioFor(userId), hidden);
    setParticipantAudioSetting(userId, next);
    setParticipantVideoHidden(userId, next.videoHidden);
}

export async function toggleScreenShare(): Promise<void> {
    await setScreenShareEnabled(!voiceCallState.screenSharing);
}

/** Whether "Change what you're sharing" is offered: our own screen share is
 *  running. Not for a file share (it has no picker to reopen) nor Android's
 *  native share (it has none either). */
export function canChangeShareSource(): boolean {
    return (
        voiceCallState.screenSharing &&
        !fileShareState.active &&
        !androidShare.native
    );
}

/** Reopen the picker for the running share and swap its source in place. */
export async function changeScreenShareSource(): Promise<void> {
    if (!canChangeShareSource()) return;
    await changeCallScreenShare();
}

/** The "Share a file" control: stops the file share when one runs, else asks
 *  for a file and shares it. */
export function toggleFileShare(): void {
    if (fileShareState.active) {
        void stopFileShare();
        return;
    }
    pickShareFile((file) => void startFileShare(file));
}

export async function toggleCamera(): Promise<void> {
    const on = await setCameraEnabled(!voiceCallState.cameraOn);
    // A video call is not held to the ear: move it off the earpiece.
    if (on && voiceCallState.audioRoute === "earpiece")
        setNativeAudioRoute("speaker");
}

/** Stop the call's camera now: it was just disabled in settings. */
export function stopCallCamera(): void {
    void setCameraEnabled(false);
}

/** Mute both ways while the system holds the call, then restore whatever the
 *  user's own mute / deafen state is. Their state is never touched. */
function applySystemHold(held: boolean): void {
    if (!voiceCallState.roomId) return;
    voiceCallState.onHold = held;
    setVoicePlaybackMuted(held || voiceCallState.deafened);
    void setMicMuted(voiceCallState.micMuted || held);
}

/** Take the call off a system hold (the other call is over). */
export function resumeHeldCall(): void {
    resumeNativeCall();
    applySystemHold(false);
}

/** Android: speaker on, or back to the private route (headset if one is
 *  connected, else the earpiece). */
export function toggleSpeaker(): void {
    const available = voiceCallState.availableAudioRoutes;
    if (voiceCallState.audioRoute !== "speaker") {
        setNativeAudioRoute("speaker");
        return;
    }
    const next = (["bluetooth", "wired", "earpiece"] as const).find((r) =>
        available.includes(r),
    );
    if (next) setNativeAudioRoute(next);
}

/** Whether the call this device is in fills the main pane right now. Reactive
 *  when read from a $derived. */
export function isCallViewShowing(): boolean {
    const roomId = voiceCallState.roomId;
    return (
        !!roomId &&
        interfaceState.callViewRoomId === roomId &&
        roomsState.activeRoomId === roomId &&
        !roomsState.showInbox &&
        !roomsState.draftDm
    );
}

/** Promote a tile to the spotlight; clicking the focused tile again clears it. */
/**
 * Someone started sharing their screen while this device isn't showing the
 * call: say so, with a button that opens the call on their share. A share
 * only shows in the call view, so without this it went unnoticed.
 */
function announceNewShares(shares: VideoTileDescriptor[]): void {
    const roomId = voiceCallState.roomId;
    if (!roomId || shares.length === 0) return;
    if (isCallViewShowing()) return;
    const share = shares[0];
    const room = getRoom(roomId);
    const name = (room && getMemberName(room, share.userId)) || share.userId;
    showToast(t("voiceCall.startedSharing", { name }), {
        tone: "accent",
        action: {
            label: t("voiceCall.watch"),
            run: () => {
                navigateToRoom(roomId);
                showCallView(roomId);
                voiceCallState.focusedTileKey = share.key;
            },
        },
    });
}

export function focusTile(key: string): void {
    voiceCallState.focusedTileKey =
        voiceCallState.focusedTileKey === key ? null : key;
}

export function clearFocus(): void {
    voiceCallState.focusedTileKey = null;
}

/** Shows a room widget as a tile in the call. Opening it also spotlights it:
 *  the user just asked to see it. */
export function openCallWidget(id: string): void {
    if (!voiceCallState.callWidgetIds.includes(id))
        voiceCallState.callWidgetIds = [...voiceCallState.callWidgetIds, id];
    voiceCallState.focusedTileKey = callWidgetKey(id);
}

/** Removes a widget tile from the call. Drops the spotlight if it had it. */
export function closeCallWidget(id: string): void {
    voiceCallState.callWidgetIds = voiceCallState.callWidgetIds.filter(
        (w) => w !== id,
    );
    if (voiceCallState.focusedTileKey === callWidgetKey(id))
        voiceCallState.focusedTileKey = null;
}

export function toggleCallWidget(id: string): void {
    if (voiceCallState.callWidgetIds.includes(id)) closeCallWidget(id);
    else openCallWidget(id);
}

export function setCallVideoInputDevice(deviceId: string | null): void {
    void setVideoInputDevice(deviceId);
}

/**
 * Type contracts for the Zam plugin host API. Pure types only — no runtime,
 * no SDK/DOM imports. `ZamPluginApi` is the `zam` object a plugin's onload
 * receives; the value types below are what each extension point stores in the
 * registry. Grown as extension points are wired; keep it the single source of
 * truth for the plugin contract.
 */
import type { Manifest } from "./manifest";
import type { SettingsSchema } from "./settingsSchema";

/** One undo handle. `dispose()` is idempotent by contract. */
export interface Disposable {
    dispose(): void;
}

interface PluginCommandBase {
    name: string;
    aliases?: string[];
    description: string;
    argKind?: "none" | "text" | "user" | "roomAlias";
}

/** Action command — MessageInput calls `run(ctx)`; the host composes nothing.
 *  The default plugin-command flavor (sample plugin, third-party tools). */
export interface PluginActionCommand extends PluginCommandBase {
    run(ctx: { roomId: string; arg: string }): void | Promise<void>;
}

/** Transform/emote command — the host composes a standard `m.text`/`m.emote`
 *  from the command's pure `transform` (text-transform) or the raw arg (emote),
 *  routed through the SAME core send path as a built-in slash command, so
 *  markdown, mentions, thread targeting and reply-clear are all preserved.
 *  Used by the built-in fun commands. `transform` MUST be pure and MUST NOT
 *  throw (the host guards, but treat it as a contract). */
export interface PluginTransformCommand extends PluginCommandBase {
    kind: "text-transform" | "emote";
    /** text-transform: rewrite the arg into the body. Omit for emote (body = arg). */
    transform?: (arg: string) => string;
    /** text-transform: send verbatim, bypassing markdown (like core /plain). */
    plain?: boolean;
    /** A missing arg is a usage error (shows a toast, sends nothing). */
    requiresArg?: boolean;
    /** Popup hint, e.g. "[message]" / "<message>". */
    argHint?: string;
}

export type PluginCommand = PluginActionCommand | PluginTransformCommand;

export interface ComposerButton {
    id: string;
    label: string;
    icon?: string;
    onClick(ctx: {
        roomId: string;
        anchor: HTMLElement;
        /** Root event id when opened from a thread composer, else null —
         *  lets a plugin post to the active thread (e.g. sticker send). */
        threadRootId: string | null;
    }): void | Promise<void>;
}

export interface ComposerAction {
    id: string;
    label: string;
    icon?: string;
    onSelect(ctx: { roomId: string }): void | Promise<void>;
}

export interface MessageActionItem {
    id: string;
    label: string;
    icon?: string;
    /** `msgtype` is the event's `msgtype` (`m.audio`, `m.text`, ...), so an
     *  action can limit itself to one kind of message. */
    when?(ctx: { roomId: string; eventId: string; msgtype: string }): boolean;
    onSelect(ctx: {
        roomId: string;
        eventId: string;
        msgtype: string;
    }): void | Promise<void>;
}

export type MessageDecorator = (ctx: {
    roomId: string;
    eventId: string;
    senderId: string;
}) => { badge?: string; tooltip?: string } | null;

/** Text shown under a voice message (a transcript, say). `busy` shows a
 *  spinner in place of, or beside, the text. */
export interface MessageAnnotation {
    text?: string;
    busy?: boolean;
}

export type MessageAnnotator = (ctx: {
    roomId: string;
    eventId: string;
    msgtype: string;
}) => MessageAnnotation | null;

export interface MessageEmbed {
    match(url: string): boolean;
    render(
        el: HTMLElement,
        ctx: {
            url: string;
            /**
             * Set `el`'s content from an HTML string, sanitized by the host
             * through `sanitizeMatrixHtml` (Matrix allowlist: no <script>,
             * event handlers, <style>, <iframe>, non-mxc <img src>). This is
             * the host-sanitized render path (spec §6/§7). A plugin may also
             * build DOM imperatively on `el` (its own full-trust DOM, like
             * ui.openPopover); only `ctx.html` is host-sanitized. The Matrix
             * allowlist also strips `class` and `style` attributes; for custom
             * styling build DOM on `el` rather than via `ctx.html`.
             */
            html(markup: string): void;
        },
    ): void | (() => void);
}

/** One GIF in a provider's results. `url` and `previewUrl` must be http(s). */
export interface GifProviderItem {
    id: string;
    /** Full-size media: what gets sent when `pageUrl` is absent. */
    url: string;
    /** A page link sent in place of `url`, so the message carries a readable
     *  link. */
    pageUrl?: string;
    /** Small still or animated image for the grid. */
    previewUrl: string;
    /** Small mp4 for the grid; tiles animate sooner than with an image. */
    previewVideoUrl?: string;
    width?: number;
    height?: number;
}

/** A source of GIFs, shown as its own tab in the GIF picker. */
export interface GifProvider {
    /** Unique within the plugin. */
    id: string;
    /** The tab's name. */
    label: string;
    /** An empty `query` asks for trending/featured GIFs. `page` starts at 1
     *  and grows as the user scrolls; the picker never skips one. A thrown
     *  error shows a "try again" message. */
    search(
        query: string,
        page: number,
    ): Promise<{ items: GifProviderItem[]; hasNext: boolean }>;
}

export interface HeaderButton {
    id: string;
    label: string;
    icon?: string;
    render(el: HTMLElement, ctx: { roomId: string }): void | (() => void);
}

/** A section of the room settings dialog (beside General, Access, ...). */
export interface RoomSettingsTabRegistration {
    id: string;
    label: string;
    /** Whether the room gets this tab. Defaults to every room and space. */
    when?(ctx: { roomId: string; isSpace: boolean }): boolean;
    /** Runs each time the tab is opened; the cleanup when it is left or the
     *  dialog closes. */
    render(
        el: HTMLElement,
        ctx: { roomId: string; isSpace: boolean },
    ): void | (() => void);
}

/** A page of the app settings dialog, listed under the "Plugins" group. */
export interface SettingsPageRegistration {
    id: string;
    label: string;
    render(el: HTMLElement): void | (() => void);
}

/** A section of the Debug settings page, below Zam's own debug tools. For
 *  developer tooling (inspecting or writing raw data), not user settings. */
export interface DebugSectionRegistration {
    id: string;
    /** Heading shown above the section. */
    title: string;
    render(el: HTMLElement): void | (() => void);
}

/** What a member list row shows beside a user. `subtitle` is the second
 *  line (a status, say); `badge` a short tag after the name. */
export interface MemberDecoration {
    badge?: string;
    subtitle?: string;
    tooltip?: string;
}

export type MemberDecorator = (ctx: {
    roomId: string;
    userId: string;
}) => MemberDecoration | null;

/** A button on a user's profile card. */
export interface UserActionItem {
    id: string;
    label: string;
    when?(ctx: UserActionContext): boolean;
    onSelect(ctx: UserActionContext): void | Promise<void>;
}

export interface UserActionContext {
    userId: string;
    /** The room the card was opened from. */
    roomId: string;
    isSelf: boolean;
}

/** Plugin content inside a user's profile card, under the profile fields. */
export interface ProfileSectionRegistration {
    id: string;
    render(el: HTMLElement, ctx: UserActionContext): void | (() => void);
}

/** An entry in a room's right-click / long-press menu in the room list. */
export interface RoomActionItem {
    id: string;
    label: string;
    when?(ctx: { roomId: string; isSpace: boolean }): boolean;
    onSelect(ctx: { roomId: string; isSpace: boolean }): void | Promise<void>;
}

/** A colour for a mention badge: "accent" (brand), "success", "warning" or
 *  "muted". */
export type MentionBadgeColor = "accent" | "success" | "warning" | "muted";

/** What a mention badge's `match()` is given for one timeline event. */
export interface MentionBadgeEvent {
    /** The decrypted content. */
    content: unknown;
    sender: string;
    /** Origin server timestamp, ms. */
    ts: number;
    /** The event type, e.g. "m.room.message". */
    type: string;
}

/** A second counter beside the red mention badge. Zam counts the unread,
 *  loaded events that mention you and that `match` accepts; those leave the
 *  red count and show on this badge (`label` as the tooltip). An event counts
 *  for the first badge that matches it. A throwing `match` counts as no
 *  match. Needs the "messages:read" capability. */
export interface MentionBadgeSpec {
    id?: string;
    label: string;
    color: MentionBadgeColor;
    match(event: MentionBadgeEvent): boolean;
}

/** Renders timeline events Zam has no view of its own for: a custom event
 *  type (`eventType`, e.g. "com.example.superreact"), or a custom `msgtype`
 *  of `m.room.message`. Zam's own types can't be taken over. */
export interface MessageRenderer {
    eventType?: string;
    msgtype?: string;
    render(el: HTMLElement, ctx: MessageRenderContext): void | (() => void);
}

export interface MessageRenderContext {
    roomId: string;
    eventId: string;
    sender: string;
    type: string;
    /** A copy of the (latest edit of the) content. */
    content: Record<string, unknown>;
    timestamp: number;
    isOwn: boolean;
}

/** Named parts of Zam's window, for zam.dom.region. Each is marked with a
 *  `data-zam-region` attribute, which is also fine to use in CSS. */
export type ZamRegion =
    | "app"
    | "space-sidebar"
    | "room-list"
    | "room-header"
    | "timeline"
    | "composer"
    | "member-list"
    | "call";

export interface DomObserver {
    /** Runs for every element matching the selector, now and as they
     *  appear. A function it returns runs when the element leaves the page
     *  or the observer is disposed. */
    added(el: HTMLElement): void | (() => void);
}

export interface OverlayOptions {
    render(el: HTMLElement): void | (() => void);
    /** Let the overlay take clicks. Off by default: clicks go through it to
     *  Zam, except on children that set `pointer-events: auto`. */
    interactive?: boolean;
}

export interface ShortcutRegistration {
    keys: string;
    /** What it does, shown in the keyboard shortcuts dialog (Ctrl+/). */
    description: string;
    run(): void | Promise<void>;
}

export interface PanelRegistration {
    id: string;
    title: string;
    render(el: HTMLElement): void | (() => void);
}

/** Rewrites the URL a link preview is fetched from (the link itself, as
 *  shown and opened, is unchanged). Return the URL to request instead. */
export type PreviewUrlTransform = (url: string) => string;

export type OutgoingTextTransform = (
    text: string,
    ctx: { roomId: string },
) => string;

export type OutgoingContentTransform = (
    content: Record<string, unknown>,
    ctx: { roomId: string },
) => Record<string, unknown>;

export interface OutgoingFileContext {
    roomId: string;
    /** Aborted when the user removes the attachment or cancels the send. Stop
     *  working then; whatever the transform returns is dropped. */
    signal: AbortSignal;
    /** Moves the attachment's progress bar. `fraction` is 0 to 1. */
    onProgress(fraction: number): void;
}

export type OutgoingFileTransform = (
    file: File,
    ctx: OutgoingFileContext,
) => File | Promise<File>;

export type DoubleTapHandler = (ctx: {
    roomId: string;
    eventId: string;
    isOwn: boolean;
}) => void;

export type SwipeThreshold = "short" | "far";

export type SwipeHandler = (ctx: {
    roomId: string;
    eventId: string;
    isOwn: boolean;
    canEdit: boolean;
    threshold: SwipeThreshold;
}) => void;

export interface SwipeOptions {
    /** Share of the screen width (0-100) a leftward swipe must reach to count as
     *  the far (edit) threshold. Read at each gesture start; core falls back to
     *  its default when no plugin supplies one. */
    editDistancePercent?: () => number;
}

export type PluginEventName =
    | "message"
    | "message-sent"
    | "timeline"
    | "reaction-added"
    | "member-join"
    | "typing"
    | "room-enter"
    | "room-update"
    | "notification"
    | "sync";

/** A timeline event as plugins see it: a plain copy, never a MatrixEvent. */
export interface PluginTimelineEvent {
    roomId: string;
    eventId: string;
    sender: string;
    type: string;
    content: Record<string, unknown>;
    timestamp: number;
    isOwn: boolean;
    /** False for events that came in with the first sync after start-up
     *  (history, not news). */
    isLive: boolean;
}

/** What each `events.on` name hands its handler. */
export interface PluginEventMap {
    /** A new message, sticker, poll or file offer in a room's main
     *  timeline (not thread replies or edits). */
    message: PluginTimelineEvent;
    /** Same as "message"; kept for older plugins. */
    timeline: PluginTimelineEvent;
    /** The server accepted an event sent from this device. */
    "message-sent": {
        roomId: string;
        eventId: string;
        type: string;
        content: Record<string, unknown>;
    };
    "reaction-added": {
        roomId: string;
        eventId: string;
        sender: string;
        /** The reacted-to event and the reaction key (an emoji or mxc://). */
        targetEventId: string | null;
        key: string | null;
        relatesTo: unknown;
        isOwn: boolean;
        isLive: boolean;
    };
    /** Someone joined a room you are in (after start-up). */
    "member-join": { roomId: string; userId: string; displayName: string };
    /** Who is typing in a room changed. Excludes you. */
    typing: { roomId: string; userIds: string[] };
    /** The user opened a room (`roomId` null: left for a non-room view). */
    "room-enter": { roomId: string | null; previousRoomId: string | null };
    "room-update": Record<string, never>;
    /** Zam showed a desktop notification for a message. */
    notification: {
        roomId: string;
        eventId: string;
        title: string;
        body: string;
    };
    sync: { state: "PREPARED" | "RECONNECTED" };
}

export interface EventSubscription {
    event: PluginEventName;
    handler: (payload: unknown) => void;
}

/** Plain, serializable recent-message summary — never a live MatrixEvent. */
export interface PluginTimelineMessage {
    eventId: string;
    sender: string;
    msgtype: string;
    body: string;
    timestamp: number;
    isRedacted: boolean;
    isOwn: boolean;
}

/** Plain, serializable room summary handed to plugins — never a live Room. */
export interface PluginRoomSummary {
    roomId: string;
    name: string;
    topic: string | null;
    memberCount: number;
    /** http avatar URL (already proxied from mxc), or null. */
    avatarUrl: string | null;
    /** m.room.join_rules value ("invite"/"public"/…); "invite" if unset. */
    joinRule: string;
    isSpace: boolean;
}

/** One loaded event, for matrix.getEvent. */
export interface PluginEventSummary {
    eventId: string;
    roomId: string;
    sender: string;
    type: string;
    /** Latest edit's content; a copy. */
    content: Record<string, unknown>;
    timestamp: number;
    isRedacted: boolean;
    isOwn: boolean;
}

/** One custom image on a message, for matrix.getEventImages. */
export interface PluginEventImage {
    /** emoticon: an inline custom emoji in the message's formatted_body;
     *  reaction: a custom (mxc) reaction key on the message;
     *  sticker: the message itself is an m.sticker;
     *  attachedSticker: a sticker someone dropped onto the message. */
    kind: "emoticon" | "reaction" | "sticker" | "attachedSticker";
    /** The image's mxc:// URI, or null when the image is encrypted (use getMedia with sourceEventId). */
    mxc: string | null;
    /** Shortcode without colons, if known. */
    shortcode: string | null;
    /** The sticker's or image's body / alt text, if any. */
    body: string | null;
    /** The event's info block (mimetype, w, h, size) for stickers, if any. */
    info: Record<string, unknown> | null;
    /** The event that carries the image: the message for emoticon and sticker,
     *  the m.reaction event (null when several people reacted; take any) for reaction,
     *  the attachment event for attachedSticker. */
    sourceEventId: string | null;
}

export interface PluginPresenceState {
    presence: "online" | "unavailable" | "offline";
    statusMsg: string | null;
    /** Unix ms of the user's last activity, if known. */
    lastActiveAt: number | null;
    currentlyActive: boolean;
}

/** Plain member summary — never a live RoomMember. */
export interface PluginMemberSummary {
    userId: string;
    displayName: string | null;
    avatarUrl: string | null;
    powerLevel: number;
}

/** Plain, serializable sticker payload a plugin sends — the compose side of
 *  `m.sticker` (rendering stays core, interop rule). Structurally satisfied by
 *  the object the sticker picker yields on select. */
export interface PluginSticker {
    mxcUrl: string;
    body?: string;
    shortcode?: string;
    info?: object;
}

/** One running instance of a mic filter, in the chain's 48 kHz context. */
export interface MicFilterInstance {
    /** Input 0: the mic (mono). Output 0: the filtered mic. */
    node: AudioNode;
    /** Output carrying the unfiltered mic delayed to line up with output 0,
     *  if the filter has one: Zam's pause gate then quietens what the filter
     *  leaves between words. Without it, no gate. */
    dryOutput?: number;
    /** Zam sets this: call it if the filter stops coping mid-stream (too
     *  slow, its backend died) and Zam swaps FastEnhancer in. */
    onFailure: ((reason: string) => void) | null;
    /** Release everything; the node is already disconnected. */
    close(): void;
}

/** What Zam asks of a noise filter when building it. */
export interface MicFilterOptions {
    /** Most the filter may take off any part of the signal, in dB (the
     *  Debug settings slider; 25 by default, 100 is effectively unlimited). A
     *  filter without such a cap can ignore it. */
    attenuationDb: number;
}

/** A rule for embedded pages (zam.frames): a script, a referrer, or both. */
export interface FrameScript {
    /** Each names at least a whole origin, e.g. "https://www.youtube.com/"
     *  or "https://www.youtube.com/embed/". */
    urlPrefixes: string[];
    /** Source run in the frame's page, as with a <script> there. */
    script?: string;
    /** Sent as the Referer when a frame loads a matching URL, in place of
     *  Zam's own address (an absolute http(s) URL, e.g.
     *  "https://example.com/"). With several rules, the first added wins. */
    referrer?: string;
}

/** A noise filter for the user's own microphone (zam.audio). It appears in
 *  Settings > Voice & Audio > Noise suppression; Zam's AGC (WebRTC AGC2), soft clipper
 *  and (with dryOutput) pause gate run after it, and FastEnhancer stands in
 *  wherever it can't run. */
export interface MicFilter {
    id: string;
    label: string;
    /** One sentence for the settings page. */
    description?: string;
    /** False where it can't run (e.g. a device it found too slow): Zam goes
     *  straight to FastEnhancer. Defaults to true. */
    available?(): boolean;
    /** Ahead of a call: get ready so create() is quick. "failed" means it
     *  won't run here (Zam readies FastEnhancer instead); "timeout" that
     *  it is still getting ready. */
    prepare?(timeoutMs: number): Promise<"ready" | "timeout" | "failed">;
    /** Background download of its files, some time after startup. */
    prefetch?(): Promise<void>;
    /** Build an instance for `ctx` (48 kHz). Throw if it can't run here. */
    create(
        ctx: AudioContext,
        opts?: MicFilterOptions,
    ): Promise<MicFilterInstance>;
}

interface PluginPresenceBase {
    /** The plugin's own name for the entry: setting the same id again
     *  replaces it. */
    id: string;
    /** Unix ms when the entry stops counting. Omit and Zam keeps it on the
     *  profile until it is cleared or the plugin unloads. At most 15 minutes
     *  ahead. */
    expiry?: number;
    /** Up to 3, http(s) links only. */
    buttons?: { label: string; url: string }[];
}

/** Rich presence (MSC4544): what the user is doing, on their profile. */
export interface PluginPresenceActivity extends PluginPresenceBase {
    kind: "activity";
    name: string;
    state?: string;
    details?: string;
    /** Unix ms, shown as elapsed or remaining time. */
    since?: number;
    until?: number;
    /** mxc:// URIs (zam.matrix.uploadMedia). A small icon needs a large one. */
    largeIconUrl?: string;
    smallIconUrl?: string;
    largeIconTooltip?: string;
    smallIconTooltip?: string;
}

export interface PluginPresenceMusic extends PluginPresenceBase {
    kind: "music";
    track: string;
    artist?: string;
    album?: string;
    playerName?: string;
    /** mxc:// URI. */
    coverUrl?: string;
    /** Unix ms; both or neither. */
    progress?: { since: number; until: number };
}

export type PluginPresence = PluginPresenceActivity | PluginPresenceMusic;

/** A button in the call screen's control bar (zam.call.addControl). */
export interface CallControl {
    id: string;
    label: string;
    /** An SVG path (`d`) drawn in a 24x24 box. */
    icon?: string;
    /** Whether it shows as switched on (accent colour). Read on every
     *  repaint of the bar, so keep it cheap; call `zam.call.refreshUi()`
     *  after the answer changes. */
    active?(): boolean;
    onClick(ctx: { roomId: string; anchor: HTMLElement }): void | Promise<void>;
}

/** An area of the call screen between the tiles and the control bar, shown
 *  while open (zam.call.openPanel). */
export interface CallPanelRegistration {
    id: string;
    title: string;
    /** Runs each time the call screen shows the panel; the cleanup when it
     *  closes or the call screen goes away. The panel's width is the call
     *  screen's, its height your content's (the host caps it at 60% of the
     *  screen and scrolls past that). */
    render(el: HTMLElement, ctx: { roomId: string }): void | (() => void);
}

/** Content laid over each participant's tile in the call screen. */
export interface CallTileDecoration {
    id: string;
    /** `el` covers the tile and lets clicks through, except on children that
     *  set `pointer-events: auto`. */
    render(
        el: HTMLElement,
        ctx: { roomId: string; userId: string },
    ): void | (() => void);
}

/** A data packet from someone in the call (zam.call.onData). */
export interface PluginCallPacket {
    payload: Uint8Array;
    /** Matrix ID of the sender. */
    userId: string;
    /** The sender's device, when known. */
    deviceId: string | null;
    topic: string;
}

export interface PluginDataTrackFrame {
    payload: Uint8Array;
    /** The publisher's timestamp for the frame (ms), if it set one. */
    timestamp: number | null;
}

/** A data track you publish into the call. */
export interface PluginLocalDataTrack {
    readonly name: string;
    /** Send one frame to everyone subscribed. Resolves false when the frame
     *  was dropped (the track is unpublished, or the connection can't keep
     *  up). */
    push(payload: Uint8Array, timestamp?: number): Promise<boolean>;
    unpublish(): Promise<void>;
}

/** A data track someone else publishes in the call. */
export interface PluginRemoteDataTrack {
    readonly name: string;
    readonly userId: string;
    readonly deviceId: string | null;
    /** Start receiving frames; only those sent after this call arrive.
     *  Disposing stops them (the last one stops the subscription). */
    subscribe(onFrame: (frame: PluginDataTrackFrame) => void): Disposable;
    /** Runs when the publisher unpublishes or the call ends. */
    onEnded(cb: () => void): Disposable;
}

/** What a track carries in the call. */
export type PluginCallSource =
    "microphone" | "camera" | "screen_share" | "screen_share_audio";

/** One of our own published tracks, as a plugin transport sends it. */
export interface PluginLocalPublication {
    /** Stable for the track's life. */
    readonly id: string;
    readonly kind: "audio" | "video";
    readonly source: PluginCallSource;
    /** What to send now (with Zam's audio processing applied); null sends
     *  nothing. */
    readonly track: MediaStreamTrack | null;
    readonly muted: boolean;
}

/** Someone else in the call, as a plugin transport sees them. */
export interface PluginCallPeer {
    /** "@user:server:DEVICE", the identity every call transport uses. */
    readonly identity: string;
    readonly userId: string;
    readonly deviceId: string;
    /** They publish their media on this transport (it is the transport
     *  their membership picks), so we receive them through it. */
    readonly publishes: boolean;
    /** Their membership's `data` for this transport (what their `describe`
     *  returned: an address, say), when they publish on it. */
    readonly data: Record<string, unknown> | null;
}

/** A remote track a plugin transport hands to Zam (ctx.remote.addTrack). */
export interface PluginRemoteTrackHandle {
    /** Whether Zam wants it: false while the user hides that video, so the
     *  transport can stop asking for it. Always true for audio. */
    readonly enabled: boolean;
    onEnabledChange(cb: (enabled: boolean) => void): Disposable;
    /** The publisher muted it on purpose. */
    setMuted(muted: boolean): void;
    /** Take it out of the call (the peer stopped it, or left). */
    end(): void;
}

/** What Zam gives a plugin transport for one call. */
export interface PluginCallTransportContext {
    readonly roomId: string;
    readonly slotId: string;
    readonly own: { userId: string; deviceId: string; identity: string };
    /** We publish our own media on this transport in this call. */
    readonly publishing: boolean;
    /** Our microphone, camera and screen share, captured and processed as
     *  for any other transport. Empty unless `publishing`. */
    readonly local: {
        publications(): readonly PluginLocalPublication[];
        /** Tracks came or went, were muted, or their track changed. */
        onChange(cb: () => void): Disposable;
    };
    /** Media received over the transport, shown and played like any other
     *  participant's: tiles, volume, mute, speaking indicators. */
    readonly remote: {
        /** `track` is any live MediaStreamTrack (a
         *  MediaStreamTrackGenerator fed decoded frames, say). One per
         *  source per peer; adding the same source again replaces it. */
        addTrack(
            identity: string,
            opts: { source: PluginCallSource; track: MediaStreamTrack },
        ): PluginRemoteTrackHandle;
        /** Who speaks now, among the peers received over this transport. */
        setSpeakers(identities: readonly string[]): void;
        /** A frame a peer's `sendData` produced (see PluginCallTransport).
         *  Ignored unless the sender is a current member. */
        deliverData(identity: string, frame: Uint8Array): void;
    };
    /** Olm-encrypted to-device messages to and from the same transport on
     *  other members' devices, scoped to this call. Content is JSON. */
    readonly signalling: {
        send(
            peer: { userId: string; deviceId: string },
            content: Record<string, unknown>,
        ): Promise<void>;
        onMessage(
            handler: (
                from: { userId: string; deviceId: string; identity: string },
                content: Record<string, unknown>,
            ) => void,
        ): Disposable;
    };
}

/** One call's instance of a plugin transport. */
export interface PluginCallTransport {
    /** Everyone else in the call, now and on every change. */
    setMembers(peers: readonly PluginCallPeer[]): void;
    /** Sends one opaque frame, which Zam encodes (call data: the soundboard,
     *  plugin topics), to the identities in `to`, or to everyone the
     *  transport reaches when `to` is null. The plugin carries the frame
     *  unchanged, reliably and in order when `reliable`. Optional: without
     *  it the transport carries no call data, only media. Data tracks
     *  (publishDataTrack) do not travel over plugin transports. */
    sendData?(
        to: readonly string[] | null,
        frame: Uint8Array,
        opts: { reliable: boolean },
    ): void | Promise<void>;
    /** Identities (members' `memberId`s) this transport currently delivers
     *  our data to. Optional, with `sendData`; absent means none. */
    reachable?(): readonly string[];
    /** The call ended or the plugin unloaded. */
    close(): void | Promise<void>;
}

/** A way to carry call media that is not WebRTC through an SFU or the full
 *  mesh (an overlay network, say) (zam.call.registerTransport). */
export interface PluginCallTransportFactory {
    /** Stable within the plugin (letters, digits, `.`, `_`, `-`; max 64). */
    id: string;
    /** Shown to the user ("I2P"). */
    label: string;
    /** For the consent dialog: whether people at the other end can see
     *  the user's IP address, and the third party the media passes
     *  through, if any. */
    privacy: { exposesIp: boolean; thirdParty: string | null };
    /** Whether to publish our own media on this transport in `roomId`
     *  instead of the homeserver's SFU (the plugin's own setting, say).
     *  Asked when joining; false (or absent) publishes as usual and only
     *  receives over this transport from members who publish on it. Only
     *  members whose client has the same plugin hear someone who publishes
     *  on it. */
    use?(ctx: { roomId: string }): boolean | Promise<boolean>;
    /** Published in our call membership when we publish on this
     *  transport, as `data`: what others need to reach us (an address).
     *  Keep it small and JSON. */
    describe?(ctx: {
        roomId: string;
    }): Record<string, unknown> | Promise<Record<string, unknown>>;
    /** One instance per call. Zam asks the user before the first one in a
     *  call (with `privacy`); declined, no instance is made. */
    create(ctx: PluginCallTransportContext): PluginCallTransport;
}

/** What zam.network.fetch takes of the browser's RequestInit. */
export type PluginFetchInit = Pick<
    RequestInit,
    "method" | "headers" | "body" | "cache" | "redirect" | "signal"
>;

/** A TCP connection (zam.network.connectTcp). */
export interface PluginTcpSocket {
    readonly remoteHost: string;
    readonly remotePort: number;
    /** Resolves once handed to the OS. */
    write(data: Uint8Array | string): Promise<void>;
    onData(cb: (data: Uint8Array) => void): Disposable;
    /** The connection closed (`error` set when it failed). Runs once. */
    onClose(cb: (error: string | null) => void): Disposable;
    close(): void;
}

/** A UDP socket (zam.network.openUdp). */
export interface PluginUdpSocket {
    /** The local port it is bound to. */
    readonly localPort: number;
    send(host: string, port: number, data: Uint8Array): Promise<void>;
    onMessage(
        cb: (msg: { host: string; port: number; data: Uint8Array }) => void,
    ): Disposable;
    onClose(cb: (error: string | null) => void): Disposable;
    close(): void;
}

/** The live synth (zam.midi.openSynth). Channels are 0-15, the rest 0-127
 *  unless stated. */
export interface PluginMidiSynth {
    noteOn(channel: number, note: number, velocity: number): void;
    noteOff(channel: number, note: number): void;
    /** Pick the instrument (General MIDI program) for a channel. */
    programChange(channel: number, program: number): void;
    controlChange(channel: number, controller: number, value: number): void;
    /** 0 to 16383; 8192 is centre. */
    pitchBend(channel: number, value: number): void;
    /** Silence every sounding note (all channels, or one). */
    allNotesOff(channel?: number): void;
    /** Another player (a MIDI message in the timeline, or another plugin's
     *  synth) took the engine; the synth stops and ignores further notes.
     *  Open it again to carry on. */
    onPreempted(cb: () => void): Disposable;
    /** Give the engine up. */
    close(): void;
}

/** A song playing on the sound bank (zam.midi.play). */
export interface PluginMidiPlayer {
    /** Start or resume. Call it from a click: browsers only allow audio
     *  then. */
    play(): void;
    pause(): void;
    /** Seconds. */
    seek(time: number): void;
    /** The song's length in seconds. */
    readonly duration: number;
    onTime(cb: (currentTime: number, duration: number) => void): Disposable;
    onEnded(cb: () => void): Disposable;
    /** Another player took the engine; it stays where it was and play()
     *  picks it up again. */
    onPreempted(cb: () => void): Disposable;
    /** Audio was blocked (not started from a click). */
    onBlocked(cb: () => void): Disposable;
    close(): void;
}

interface PluginRingtoneBase {
    /** Stable within the plugin (letters, digits, `.`, `_`, `-`; max 64). The
     *  user's choice is stored as `plugin:<pluginId>:<id>`. */
    id: string;
    /** Shown in the ringtone picker, as "name (Plugin Name)". */
    name: string;
}

/** A ringtone that loops an audio file. `src` is an https:, blob: (e.g. from
 *  zam.assets.url) or data: URL. Plays at the ringtone volume. */
export interface PluginRingtoneAudio extends PluginRingtoneBase {
    src: string;
    start?: never;
    stop?: never;
}

/** A ringtone the plugin makes itself (WebAudio, MIDI through zam.midi, ...).
 *  `start` runs when the call rings and may return a promise; it has about two
 *  seconds to start sounding. `stop` runs on answer, decline, the caller giving
 *  up, the ring's ten-second limit, or the plugin unloading. If `start` throws,
 *  rejects or hangs, Zam calls `stop` and rings the built-in tone instead, so a
 *  call always rings. `stop` can run more than once, and before `start` has
 *  settled, so make it idempotent. */
export interface PluginRingtoneCallback extends PluginRingtoneBase {
    src?: never;
    start(): void | Promise<void>;
    stop(): void;
}

export type PluginRingtone = PluginRingtoneAudio | PluginRingtoneCallback;

/** The `zam` object a plugin's `onload` receives (spec §6). */
/** An OpenID token as the homeserver returns it (`zam.matrix.getOpenIdToken`). */
export interface PluginOpenIdToken {
    access_token: string;
    token_type: string;
    /** The homeserver to check the token with. */
    matrix_server_name: string;
    /** Seconds until it expires. */
    expires_in: number;
}

export interface ZamPluginApi {
    app: { version: string };
    plugin: { id: string; manifest: Manifest };

    commands: { register(cmd: PluginCommand): Disposable };

    composer: {
        addButton(btn: ComposerButton): Disposable;
        addAction(action: ComposerAction): Disposable;
        startReply(ctx: { roomId: string; eventId: string }): void;
        /** Start inline edit of your own text message (double-tap-reply's
         *  "edit" action). No-op if the event is not your own editable text. */
        startEdit(ctx: { roomId: string; eventId: string }): void;
        /** Append text to the active composer for the room (URL-as-text rail).
         *  Targets the main composer; no-op if none is mounted for the room. */
        insertText(ctx: { roomId: string; text: string }): void;
    };

    messages: {
        transformOutgoing(fn: OutgoingTextTransform): Disposable;
        transformOutgoingContent(fn: OutgoingContentTransform): Disposable;
        /** Replace an attachment before it is uploaded, e.g. with a smaller
         *  copy. Return the same file to leave it alone; it is also kept when
         *  the transform throws or returns anything but a File. Runs as soon
         *  as the file is attached (on send for shares, in a chat with no room
         *  yet, or with pre-uploads off), before Zam's upload size check,
         *  metadata removal and encryption. The result can be reused if the
         *  upload is retried. Files sent directly to someone's device are not
         *  passed. */
        transformOutgoingFile(fn: OutgoingFileTransform): Disposable;
        /** Rewrite the URL a link preview is requested for, e.g. to route a
         *  site the homeserver cannot reach through a mirror. */
        transformPreviewUrl(fn: PreviewUrlTransform): Disposable;
        /** Give status links (`/<user>/status/<id>`) on more hosts the tweet
         *  card x.com links get, e.g. other embed mirrors or Nitter instances.
         *  Takes hostnames ("mirror.example", "www." is ignored) or URLs;
         *  entries that are neither are skipped. The tweet still comes from
         *  FxTwitter; the added host is not contacted for the card. To
         *  change the list, dispose and add again. */
        addTweetHosts(hosts: string[]): Disposable;
        onDoubleTap(handler: DoubleTapHandler): Disposable;
        /** Fired when a message row is swiped left past a threshold (item 6).
         *  short = reply intent, far = edit intent (gated on canEdit: your own
         *  editable text message). Detection stays core; the action is the plugin's. */
        onSwipe(handler: SwipeHandler, options?: SwipeOptions): Disposable;
        addAction(action: MessageActionItem): Disposable;
        decorate(fn: MessageDecorator): Disposable;
        /** Text under a voice message (`m.audio`) with the sender's waveform,
         *  e.g. a transcript. The function runs again for every message each
         *  time `refresh()` is called, so keep it cheap and pure. */
        annotate(fn: MessageAnnotator): Disposable;
        /** Re-run the `annotate` functions after the plugin's own data
         *  changed. */
        refresh(): void;
        registerEmbed(embed: MessageEmbed): Disposable;
        /** Show a custom event type or msgtype in the timeline (see
         *  MessageRenderer). Throws for types Zam renders itself. */
        registerRenderer(renderer: MessageRenderer): Disposable;
    };

    /** The GIF picker. */
    gifs: {
        /** Add a tab with GIFs from another source. Items with a non-http(s)
         *  URL are dropped. */
        registerProvider(provider: GifProvider): Disposable;
    };

    room: {
        addHeaderButton(btn: HeaderButton): Disposable;
        /** A tab of the room settings dialog. */
        addSettingsTab(tab: RoomSettingsTabRegistration): Disposable;
    };

    /** The room list. */
    rooms: {
        /** An entry in a room's context menu. */
        addAction(action: RoomActionItem): Disposable;
        /** A counter beside the red mention badge in the room list and space
         *  bar, for the mentions `match` accepts. Needs the "messages:read"
         *  capability. */
        addMentionBadge(spec: MentionBadgeSpec): Disposable;
    };

    /** The member list and profile cards. */
    members: {
        /** A badge and/or second line beside users in the member list. Runs
         *  for every visible member each time the list or `refresh()`
         *  changes, so keep it cheap; fetch elsewhere and refresh. */
        decorate(fn: MemberDecorator): Disposable;
        /** Re-run the `decorate` functions after the plugin's data changed. */
        refresh(): void;
        /** A button on profile cards. */
        addAction(action: UserActionItem): Disposable;
        /** Content on profile cards. */
        addProfileSection(section: ProfileSectionRegistration): Disposable;
    };

    /** Where the user is. */
    navigation: {
        /** The open room, or null when another view (inbox, space home) is
         *  showing. Listen to the "room-enter" event for changes. */
        getActiveRoomId(): string | null;
        /** Open a room, switching space if needed; with `eventId`, scroll to
         *  that message. */
        openRoom(roomId: string, opts?: { eventId?: string }): void;
    };

    /**
     * Zam's own DOM. Plugins run in the page with full access, but Zam's
     * markup is Svelte's: it re-renders and drops what a plugin changed, and
     * removing or moving its nodes breaks it. So: read it, decorate it with
     * `style()` and classes, put your own nodes beside it or in an overlay,
     * and treat anything not named here (a Tailwind class, nesting depth) as
     * changeable without notice. The stable hooks are `data-zam-region`,
     * `data-event-id` and `data-sender` on message rows, `data-user-id` on
     * member rows and `data-room-id` on room list rows.
     */
    dom: {
        region(name: ZamRegion): HTMLElement | null;
        /** The row of a message in the open timeline, if it is on screen. */
        messageElement(eventId: string): HTMLElement | null;
        /** Watch for elements matching a CSS selector (see DomObserver). */
        observe(selector: string, observer: DomObserver): Disposable;
        /** Set inline styles (CSS property names, e.g. "transform",
         *  "--my-var") on any element; disposing, or unloading the plugin,
         *  puts the old values back. */
        style(el: HTMLElement, props: Record<string, string>): Disposable;
    };

    shortcuts: { register(sc: ShortcutRegistration): Disposable };

    ui: {
        openPopover(opts: {
            anchor: HTMLElement;
            render(el: HTMLElement): void | (() => void);
            /** Accessible name of the popover dialog; defaults to the plugin's name. */
            label?: string;
        }): Disposable;
        /** A side panel beside the timeline, opened with `openPanel`. */
        registerPanel(panel: PanelRegistration): Disposable;
        /** Open a registered panel for a room (the active one if omitted),
         *  closing whatever side panel was open. */
        openPanel(id: string, opts?: { roomId?: string }): void;
        /** Close this plugin's panel if one is open. */
        closePanel(): void;
        /** A layer over the whole window (effects, animations, games). */
        addOverlay(opts: OverlayOptions): Disposable;
        /** A page of the app settings, for more than a `settings` schema
         *  can express. */
        addSettingsPage(page: SettingsPageRegistration): Disposable;
        /** A section on the Debug settings page, for developer tools. Runs
         *  each time the page is shown; the cleanup when it is left. */
        addDebugSection(section: DebugSectionRegistration): Disposable;
        /** Show a short notice as a toast ("title: body"; long text is
         *  cut). Not an OS notification. */
        notify(opts: { title?: string; body: string }): void;
        /** Add CSS to the app (a theme, a tweak), after Zam's own styles and
         *  before the user's custom CSS. Removed when the returned handle is
         *  disposed or the plugin unloads. Call it again for a new stylesheet;
         *  each call is its own. The theme's colours are variables set on <html>
         *  (`--zam-bg`, ...), so override them with `!important`. */
        addStyles(css: string): Disposable;
    };

    events: {
        on<K extends PluginEventName>(
            event: K,
            handler: (payload: PluginEventMap[K]) => void,
        ): Disposable;
    };

    matrix: {
        sendMessage(roomId: string, content: object): Promise<void>;
        /**
         * Send an image message (m.image) with the given url and info.
         * **IMPORTANT:** This sends PLAINTEXT (unencrypted) even in encrypted
         * rooms. Prefer `sendMedia` for new code, which encrypts attachments in
         * encrypted rooms.
         */
        sendImage(
            roomId: string,
            file: { url: string; info?: object; body?: string },
        ): Promise<void>;
        /** Send a standard `m.sticker` (compose side of the sticker picker).
         *  `thread.rootEventId` targets a thread; omit for the main timeline. */
        sendSticker(
            roomId: string,
            sticker: PluginSticker,
            thread?: { rootEventId: string },
        ): Promise<void>;
        /**
         * Upload a Blob and send it as a media message (m.image/m.video/m.audio/m.file).
         * **Encrypts attachments in encrypted rooms** (except m.video, which is queued).
         * Prefer this over `uploadMedia` + `sendImage` for new plugin code.
         */
        sendMedia(
            roomId: string,
            blob: Blob,
            opts?: {
                name?: string;
                type?: string;
                body?: string;
                msgtype?: string;
            },
        ): Promise<void>;
        getRoomSummary(roomId: string): PluginRoomSummary | null;
        getMembers(roomId: string): PluginMemberSummary[];
        react(roomId: string, eventId: string, key: string): Promise<void>;
        /** The logged-in user's Matrix ID, or null if not logged in. Lets a
         *  decorator/handler tell "is this mine?" from a bare senderId. */
        getCurrentUserId(): string | null;
        /** The attachment of an `m.audio`, `m.video`, `m.image` or `m.file`
         *  message, downloaded and decrypted if the room is encrypted. Rejects
         *  when the event is not found or has no attachment. */
        getMedia(
            roomId: string,
            eventId: string,
        ): Promise<{ blob: Blob; mimetype: string }>;
        /**
         * A `blob:` URL of a full-size `mxc://` image, for `<img src>` and CSS
         * `url()` (the img-src CSP allows blob:). Fetched with the session token,
         * and JPEG XL / HEIF are transcoded to PNG where the engine can't show
         * them, which a plain authed download URL cannot do. An animated JXL
         * comes out as its first frame only. Cached per mxc; a URL is revoked
         * when evicted (least recently used, 128 kept) or on sign-out, so call
         * again instead of keeping one. Rejects when the image is missing or
         * cannot be loaded. Needs no capability.
         */
        getImageUrl(mxc: string): Promise<string>;
        /** Last `limit` renderable messages in the room (default 20, max 100),
         *  chronological, as plain summaries — never live MatrixEvents. */
        getRecentMessages(
            roomId: string,
            limit?: number,
        ): PluginTimelineMessage[];
        /**
         * Upload a Blob/File and resolve to its `mxc://` URL, e.g. to then
         * `sendImage`. **Uploads PLAINTEXT (unencrypted)** even in encrypted rooms.
         * Prefer `sendMedia` for new code, which encrypts in encrypted rooms.
         * Rejects if not logged in / upload fails.
         */
        uploadMedia(
            file: Blob,
            opts?: { name?: string; type?: string },
        ): Promise<{ mxcUrl: string }>;
        /** Redact one of YOUR OWN events (unsend). Rejects if the event is not
         *  yours or not found — a plugin cannot redact others' messages here. */
        redactOwn(
            roomId: string,
            eventId: string,
            reason?: string,
        ): Promise<void>;
        /** Send an event of any non-state type (a custom one such as
         *  "com.example.superreact", say), encrypted in encrypted rooms.
         *  Resolves with its event id once the server has it. */
        sendEvent(
            roomId: string,
            type: string,
            content: Record<string, unknown>,
        ): Promise<{ eventId: string }>;
        /** One event the client has loaded, or null. */
        getEvent(roomId: string, eventId: string): PluginEventSummary | null;
        /** Every custom image on a loaded event: inline custom emoji, custom
         *  reaction keys, an m.sticker body, and stickers dropped onto it.
         *  Empty when the room or event is not loaded. */
        getEventImages(roomId: string, eventId: string): PluginEventImage[];
        /** The rooms (not spaces) and spaces you have joined. */
        getRooms(): PluginRoomSummary[];
        /** A room state event's content, or null if unset. */
        getState(
            roomId: string,
            type: string,
            stateKey?: string,
        ): Record<string, unknown> | null;
        /** Every state event of a type, one per state key. */
        listState(
            roomId: string,
            type: string,
        ): {
            stateKey: string;
            sender: string;
            content: Record<string, unknown>;
        }[];
        /** Whether you have the power level to send that state event type. */
        canSetState(roomId: string, type: string): boolean;
        /** Set a room state event (needs the power level for it). */
        setState(
            roomId: string,
            type: string,
            content: Record<string, unknown>,
            stateKey?: string,
        ): Promise<void>;
        /** Your account data (synced to all your devices), or null. With
         *  `roomId`, your data for that room. */
        getAccountData(
            type: string,
            roomId?: string,
        ): Record<string, unknown> | null;
        setAccountData(
            type: string,
            content: Record<string, unknown>,
            roomId?: string,
        ): Promise<void>;
        /** A user's global display name and avatar, from the server. */
        getProfile(
            userId: string,
        ): Promise<{ displayName: string | null; avatarUrl: string | null }>;
        /** A user's whole extended profile (every field, custom ones too) from
         *  Zam's cache, or null when none is loaded yet. The cache is kept on
         *  disk and shared with the app, so this is right at once for most
         *  people after a restart or an account switch. It also loads a
         *  missing profile, or refreshes an old one, in the background:
         *  `onProfileChange` says when that brings something new. Fields are
         *  whatever the user wrote, so check them before use. */
        getCachedProfile(userId: string): Record<string, unknown> | null;
        /** Called with the user ID when a profile arrives in Zam's cache or
         *  changes there. Also fires for profiles you did not ask for. */
        onProfileChange(handler: (userId: string) => void): Disposable;
        /** A user's online status as Zam last heard it, or null when the
         *  server sends none. */
        getPresence(userId: string): PluginPresenceState | null;
        /**
         * A new short-lived OpenID token, which proves the user's Matrix ID to
         * a server: that server passes it to the homeserver's
         * `/_matrix/federation/v1/openid/userinfo`. It is not the access token
         * and cannot act on the account, but whoever holds it can pass as the
         * user to other services that accept these tokens, so send it only to
         * a server the user agreed to. Needs the "openid" capability.
         */
        getOpenIdToken(): Promise<PluginOpenIdToken>;
    };

    storage: {
        get<T>(k: string, fb?: T): T;
        set(k: string, v: unknown): void;
        delete(k: string): void;
    };

    settings: {
        define(schema: SettingsSchema): void;
        get<T>(k: string, fb?: T): T;
        onChange(
            handler: (values: Record<string, unknown>) => void,
        ): Disposable;
    };

    /** Files listed in the manifest's `assets`, from the plugin's pinned
     *  commit, checked against their SHA-256 and kept on the device. Repo
     *  plugins only. */
    assets: {
        get(path: string): Promise<ArrayBuffer>;
        /** A blob: URL (a worklet or worker module, a wasm file); revoke it
         *  when done. */
        url(path: string, type?: string): Promise<string>;
        /** Whether it is on the device already (no download needed). */
        cached(path: string): Promise<boolean>;
    };

    /** Needs the "audio" capability. */
    audio: {
        registerMicFilter(filter: MicFilter): Disposable;
    };

    /** Incoming-call ringtones. Each one shows in Settings > Voice & Audio >
     *  Ringing once registered, and rings in place of the built-in tone while
     *  it is selected. Throws on an invalid ringtone or a duplicate id. */
    ringtones: {
        register(ringtone: PluginRingtone): Disposable;
    };

    /** The plugin's own native code (manifest `native`): desktop and
     *  Android apps, needs the "native" capability, and runs only after the
     *  user agrees in a system dialog. Zam downloads and checks the files,
     *  then starts the platform's host: on desktop a script in a utility
     *  process (it receives each port as a {type: "connect"} message on
     *  process.parentPort); on Android a class loaded into the app
     *  (moe.crafty.matrix.PluginNativeHost). Each connect() is a new
     *  MessagePort to it; send only strings and ArrayBuffers over it, and
     *  don't transfer the buffers (copy them): Electron drops transferred
     *  ones, Android's ports carry nothing else. */
    native: {
        available(): boolean;
        connect(): Promise<MessagePort>;
    };

    /** Rules for the pages embedded in Zam (a YouTube player, say). For
     *  every iframe whose URL starts with one of `urlPrefixes`, the desktop
     *  app sends `referrer` as its Referer, and runs `script` each time it
     *  finishes loading its DOM, in that page's own context (where the
     *  plugin's own code can't reach across origins). Desktop only, needs
     *  the "frames" capability; elsewhere inject() does nothing. */
    frames: {
        available(): boolean;
        inject(rule: FrameScript): Disposable;
    };

    /** Rich presence (MSC4544), the "Playing ..." / "Listening to ..." card
     *  on profiles. */
    presence: {
        /** Put an entry on the user's profile, or replace the one with the
         *  same id. Needs the "presence" capability. It appears under the
         *  plugin's name in Settings > Rich presence, where the user can
         *  switch it off; then nothing is published, and set() still
         *  succeeds. Malformed entries throw. Disposing clears the entry. */
        set(entry: PluginPresence): Disposable;
        /** Take one entry (or, with no id, all of this plugin's) off. */
        clear(id?: string): void;
        /** Current entries on a user's profile (the logged-in user when
         *  omitted), from what Zam has loaded; asks the server for a fresh
         *  copy in the background when it is older than a minute. */
        get(userId?: string): PluginPresence[];
    };

    /** The voice call you are in, and the call screen. Needs the "call"
     *  capability. Everything
     *  here is private to your plugin: topics and track names are scoped to
     *  its id, so only copies of the same plugin (on other users' devices)
     *  see them, and core messages (soundboard and the like) can't be read or
     *  forged. Nothing is stored; late joiners miss earlier packets. */
    call: {
        /** The room whose call you are in, or null. */
        getRoomId(): string | null;
        /** Runs when you join (the room id) or leave (null) a call. */
        onChange(handler: (roomId: string | null) => void): Disposable;
        /** Send a data packet to the call (or just `to`, Matrix IDs).
         *  Reliable packets (the default) are ordered and at most 15000
         *  bytes; lossy ones (`reliable: false`) at most 1300. Rejects when
         *  you are not in a call. */
        sendData(
            topic: string,
            payload: Uint8Array,
            opts?: { reliable?: boolean; to?: string[] },
        ): Promise<void>;
        /** A button in the call screen's control bar. */
        addControl(control: CallControl): Disposable;
        /** Register an area of the call screen; it stays hidden until
         *  `openPanel`. */
        addPanel(panel: CallPanelRegistration): Disposable;
        /** Show or hide a panel this plugin registered. Several can be open
         *  at once. Panels only appear while the call screen is open. */
        openPanel(id: string): void;
        closePanel(id?: string): void;
        /** Content over each participant's tile. */
        addTileDecoration(decoration: CallTileDecoration): Disposable;
        /** Re-read the `active` of controls after your state changed. */
        refreshUi(): void;
        /** Packets other copies of the plugin send to `topic`. */
        onData(
            topic: string,
            handler: (packet: PluginCallPacket) => void,
        ): Disposable;
        /** Publish a data track: a stream of frames for steady or
         *  high-rate data. Rejects when you are not in a call; unpublished
         *  when the call ends. */
        publishDataTrack(name: string): Promise<PluginLocalDataTrack>;
        /** Data tracks other copies of the plugin publish, including those
         *  already there. */
        onDataTrack(
            handler: (track: PluginRemoteDataTrack) => void,
        ): Disposable;
        /** Carry call media over the plugin's own network, beside the
         *  SFU and the full mesh. Needs the "call:transport" capability.
         *  Applies from the next call joined (or the current one's next
         *  membership change). Throws on a duplicate or invalid id. */
        registerTransport(factory: PluginCallTransportFactory): Disposable;
    };

    /** Raw sockets and HTTP requests. The sockets work in the desktop and
     *  mobile apps. They need the "sockets"
     *  capability, and the manifest's `sockets` must list every endpoint
     *  ("tcp:127.0.0.1:7656", "udp:*:*"; `*` matches any host or port): a
     *  connection or datagram anywhere else throws. Sockets close when the
     *  plugin unloads. */
    network: {
        available(): boolean;
        connectTcp(host: string, port: number): Promise<PluginTcpSocket>;
        /** Bind a UDP socket (`localHost` defaults to 127.0.0.1, port 0
         *  picks a free one). */
        openUdp(opts?: {
            localHost?: string;
            localPort?: number;
        }): Promise<PluginUdpSocket>;
        /** Whether `fetch` below gets past CORS here (the desktop app). */
        fetchAvailable(): boolean;
        /** Like the browser's fetch, but on the desktop made by Zam itself:
         *  CORS does not apply, and the user's proxy and Chromium's HTTP
         *  cache do. Elsewhere it is the browser's fetch, so the server has
         *  to allow the request. Never sends the user's cookies. Needs the
         *  "fetch" capability, and the manifest's `fetch` must list every
         *  site, those it redirects to included ("https://example.org",
         *  "https://*.example.org", "https://*"; IP addresses and localhost
         *  only by name): anything else rejects. The body streams; read it to
         *  the end or cancel it. Aborted when the plugin unloads. */
        fetch(url: string | URL, init?: PluginFetchInit): Promise<Response>;
    };

    /** Zam's MIDI synth: the sound bank behind MIDI messages in the
     *  timeline. One thing plays at a time (a plugin's synth or player, or a
     *  message), and a new one takes the engine from the last. Local audio
     *  only: it is not sent into a call. Needs the "midi" capability. */
    midi: {
        /** Whether this device can play MIDI (an AudioWorklet and a sound
         *  bank). */
        available(): Promise<boolean>;
        /** Open the live synth. Call it from a click (browsers only start
         *  audio then); rejects if audio is blocked, resolves null when
         *  MIDI can't play here. */
        openSynth(): Promise<PluginMidiSynth | null>;
        /** Load a standard MIDI file into a player; null when MIDI can't
         *  play here. Playback starts with `play()`. Throws on a file that
         *  is not MIDI. */
        play(midi: ArrayBuffer | Uint8Array): Promise<PluginMidiPlayer | null>;
    };

    /** Full-power escape hatch (full-trust model). Returns the live matrix-js-sdk
     *  client instance (or null before login). You own the stability + safety risk —
     *  this is unmediated SDK access that can change across app refactors. Prefer the
     *  curated `matrix.*` API where it covers your need. */
    unsafe: {
        getClient(): unknown;
    };
}

/** The shape a plugin bundle's default export (or built-in module) satisfies. */
export interface PluginModule {
    onload(zam: ZamPluginApi): void | Promise<void>;
    onunload?(): void | Promise<void>;
}

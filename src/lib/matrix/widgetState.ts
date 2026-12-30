/**
 * Lightweight room widget state reads, watches, and writes. Kept separate
 * from `widgetHost.ts` so entry-chunk components do not statically pull
 * `matrix-widget-api` and `ZamWidgetDriver` before a widget is opened.
 */
import { RoomStateEvent, type MatrixEvent } from "matrix-js-sdk";
import { getRoomDisplayName, getRooms } from "$lib/matrix/client";
import { approveOwnWidget } from "$lib/stores/widgets.svelte";
import {
    captureClient,
    getClient,
    ownedClientOrThrow,
} from "$lib/matrix/runtime";
import {
    mxcToHttp,
    fetchMediaBytes,
    fetchDecryptedBytes,
    uploadContent,
    uploadEncryptedBytes,
} from "$lib/matrix/media";
import type { EncryptedFileInfo } from "$lib/utils/decryptAttachment";
import {
    BUNDLE_FALLBACK_URL,
    BUNDLE_MAX_BYTES,
    buildBundleStateData,
    bundleNameFromFilename,
    readBundleManifest,
    type WidgetBundleRef,
    type WidgetBundleSource,
} from "$lib/utils/widgetBundle";
import {
    WIDGET_STATE_TYPES,
    dedupeWidgets,
    isCallWidget,
    parseWidgetState,
    type RoomWidget,
    type WidgetUrlContext,
} from "$lib/utils/widgetStateParse";

export const WIDGET_STATE_TYPE = "im.vector.modular.widgets";
export const APP_CLIENT_ID = "moe.crafty.zam";
/** A widget avatar must be an mxc URI (no http, no whitespace). */
const MXC_URI = /^mxc:\/\/[^/\s]+\/[^/\s]+$/;

export function isWidgetStateType(type: string): boolean {
    return (WIDGET_STATE_TYPES as readonly string[]).includes(type);
}

/** The widgets in a room, without Element Call widgets, de-duplicated and sorted. */
export function listRoomWidgets(roomId: string): RoomWidget[] {
    const room = getClient()?.getRoom(roomId);
    if (!room) return [];
    const found: RoomWidget[] = [];
    for (const type of WIDGET_STATE_TYPES) {
        for (const ev of room.currentState.getStateEvents(type)) {
            const w = parseWidgetState(
                type,
                ev.getStateKey() ?? "",
                ev.getContent(),
                ev.getSender() ?? "",
            );
            if (w && !isCallWidget(w)) found.push(w);
        }
    }
    return dedupeWidgets(found);
}

/** Calls `cb` when a widget state entry in `roomId` changes. Returns the unsubscribe. */
export function onRoomWidgetsChange(
    roomId: string,
    cb: () => void,
): () => void {
    const client = getClient();
    if (!client) return () => {};
    const handler = (event: MatrixEvent) => {
        if (event.getRoomId() !== roomId) return;
        if (!isWidgetStateType(event.getType())) return;
        cb();
    };
    client.on(RoomStateEvent.Events as never, handler as never);
    return () => {
        client.off(RoomStateEvent.Events as never, handler as never);
    };
}

/** Whether the current user may add or remove widgets in `roomId`. */
export function canManageWidgets(roomId: string): boolean {
    const client = getClient();
    const me = client?.getUserId();
    const room = client?.getRoom(roomId);
    if (!client || !me || !room) return false;
    return room.currentState.maySendStateEvent(WIDGET_STATE_TYPE, me);
}

/**
 * Joined rooms where the current user may add widgets, with display names,
 * sorted by name. Used by pickers that add a widget to a chosen room.
 */
export function listWidgetTargetRooms(): { roomId: string; name: string }[] {
    return getRooms()
        .filter((r) => canManageWidgets(r.roomId))
        .map((r) => ({ roomId: r.roomId, name: getRoomDisplayName(r) }))
        .sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Writes one widget state entry under `state.id` in `roomId`, with the current
 * user as creator. Shared by new widgets and in-place updates. Throws on failure.
 */
async function sendRoomWidgetState(
    roomId: string,
    state: {
        stateType: string;
        id: string;
        type: string;
        url: string;
        name: string;
        data: object;
        waitForIframeLoad: boolean;
        /** The widget's avatar (mxc); omitted from the content when absent. */
        avatarUrl?: string | null;
    },
): Promise<void> {
    const client = ownedClientOrThrow(captureClient());
    const me = client.getUserId();
    if (!me) throw new Error("not logged in");
    const content = {
        type: state.type,
        url: state.url.trim(),
        name: state.name.trim(),
        data: state.data,
        creatorUserId: me,
        id: state.id,
        waitForIframeLoad: state.waitForIframeLoad,
        ...(state.avatarUrl && MXC_URI.test(state.avatarUrl)
            ? { avatar_url: state.avatarUrl }
            : {}),
    };
    const widget = parseWidgetState(state.stateType, state.id, content, me);
    if (!widget) {
        throw new Error("widget url must be an http(s) address");
    }
    await client.sendStateEvent(
        roomId,
        state.stateType as never,
        content as never,
        state.id,
    );
    // The user chose this content, so it loads without a load card. Keyed from
    // the same parse the frame uses, so the approval matches what it looks up.
    approveOwnWidget(me, roomId, widget);
}

/** Sends a new widget state entry for `roomId` and returns its generated id. Throws on failure. */
async function sendNewRoomWidget(
    roomId: string,
    fields: {
        type: string;
        url: string;
        name: string;
        data: object;
        avatarUrl?: string | null;
    },
): Promise<string> {
    const id = `zam_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    await sendRoomWidgetState(roomId, {
        ...fields,
        stateType: WIDGET_STATE_TYPE,
        id,
        waitForIframeLoad: true,
    });
    return id;
}

/** Adds a widget entry to `roomId` and returns its generated id. Throws on failure. */
export async function addRoomWidget(
    roomId: string,
    opts: { url: string; name: string; type?: string },
): Promise<string> {
    return sendNewRoomWidget(roomId, {
        type: opts.type ?? "m.custom",
        url: opts.url,
        name: opts.name,
        data: {},
    });
}

/**
 * Adds a bundle widget: the state carries only the encrypted file pointer,
 * and `url` is the fallback page other clients show. Returns its id.
 */
export async function addBundleWidget(
    roomId: string,
    opts: {
        name: string;
        file: EncryptedFileInfo & { url: string };
        source?: WidgetBundleSource;
        /** The widget's icon (mxc), shown as its avatar. */
        avatarUrl?: string | null;
    },
): Promise<string> {
    return sendNewRoomWidget(roomId, {
        type: "m.custom",
        url: BUNDLE_FALLBACK_URL,
        name: opts.name,
        data: buildBundleStateData(opts.file, opts.source),
        avatarUrl: opts.avatarUrl,
    });
}

/**
 * Uploads a widget icon (PNG bytes) unencrypted to the media repo and returns
 * its mxc URI. Icons are public avatars, so they are not encrypted.
 */
export async function uploadWidgetIcon(bytes: ArrayBuffer): Promise<string> {
    const owner = captureClient();
    const uri = await uploadContent(
        new File([bytes], "icon.png", { type: "image/png" }),
    );
    ownedClientOrThrow(owner);
    return uri;
}

/**
 * Replaces the file and name of an existing bundle widget. The state event
 * keeps the widget's type, id and state key (the url is reset to the current
 * fallback page), so the widget's stored data
 * (keyed by room and widget id) carries over. The updater becomes the creator,
 * since they chose this content. Throws on failure.
 */
export async function updateBundleWidget(
    roomId: string,
    widget: RoomWidget,
    opts: {
        name: string;
        file: EncryptedFileInfo & { url: string };
        source?: WidgetBundleSource;
        /** A new icon (mxc). When absent, the widget keeps its current avatar. */
        avatarUrl?: string | null;
    },
): Promise<void> {
    await sendRoomWidgetState(roomId, {
        stateType: widget.stateType,
        id: widget.id,
        type: widget.type,
        // The current fallback url, so a widget added before it gained its
        // template variables picks them up on its next update.
        url: BUNDLE_FALLBACK_URL,
        name: opts.name,
        data: buildBundleStateData(opts.file, opts.source),
        waitForIframeLoad: widget.waitForIframeLoad,
        avatarUrl: opts.avatarUrl ?? widget.avatarUrl,
    });
}

/**
 * Prepares a widget bundle from its HTML bytes. Rejects files over
 * BUNDLE_MAX_BYTES. Reads the optional manifest name, then reuses `existing`
 * (an encrypted file already in the media repo) or encrypts and uploads the
 * bytes.
 */
export async function prepareBundleFromBytes(
    html: ArrayBuffer,
    existing?: EncryptedFileInfo & { url: string },
): Promise<{ name?: string; file: EncryptedFileInfo & { url: string } }> {
    if (html.byteLength > BUNDLE_MAX_BYTES) {
        throw new Error("Widget file is too large (10 MB limit)");
    }
    const text = new TextDecoder("utf-8", { fatal: false }).decode(html);
    const { name } = readBundleManifest(text);
    const owner = captureClient();
    const file = existing ?? (await uploadEncryptedBytes(owner, html));
    ownedClientOrThrow(owner);
    return { name, file };
}

// The last few bundles' HTML, so reopening a widget does not download it again.
// Keyed by the ciphertext's hash with its key: a changed file is a new entry.
const BUNDLE_CACHE_MAX = 4;
const bundleHtmlCache = new Map<string, string>();

/** Downloads and decrypts a bundle's HTML, or gives the copy kept from an
 *  earlier open. Throws if the integrity hash fails. */
export async function loadWidgetBundleHtml(
    bundle: WidgetBundleRef,
    signal?: AbortSignal,
): Promise<string> {
    const { url, hashes, key, iv } = bundle.file;
    const cacheKey = [url, hashes.sha256, key.k, iv].join("|");
    const cached = bundleHtmlCache.get(cacheKey);
    if (cached !== undefined) {
        bundleHtmlCache.delete(cacheKey);
        bundleHtmlCache.set(cacheKey, cached);
        return cached;
    }
    const bytes = await fetchDecryptedBytes(
        bundle.file,
        BUNDLE_MAX_BYTES,
        signal,
    );
    const html = new TextDecoder("utf-8", { fatal: false }).decode(bytes);
    bundleHtmlCache.set(cacheKey, html);
    while (bundleHtmlCache.size > BUNDLE_CACHE_MAX) {
        const oldest = bundleHtmlCache.keys().next().value;
        if (oldest === undefined) break;
        bundleHtmlCache.delete(oldest);
    }
    return html;
}

/**
 * Adds a room HTML file (an `m.file` message) as a bundle widget. An encrypted
 * file is reused in place, so the bytes are not uploaded again; a plain one is
 * downloaded and re-encrypted. Returns the new widget id.
 */
export async function addBundleWidgetFromFileContent(
    roomId: string,
    content: {
        body?: string;
        filename?: string;
        url?: string;
        file?: EncryptedFileInfo & { url: string };
    },
): Promise<string> {
    const owner = captureClient();
    let bytes: ArrayBuffer;
    if (content.file) {
        bytes = await fetchDecryptedBytes(content.file, BUNDLE_MAX_BYTES);
    } else {
        const http = mxcToHttp(content.url);
        if (!http) throw new Error("file has no media url");
        bytes = await fetchMediaBytes(http, BUNDLE_MAX_BYTES);
    }
    const { name, file } = await prepareBundleFromBytes(bytes, content.file);
    ownedClientOrThrow(owner);
    return addBundleWidget(roomId, {
        name:
            name ??
            bundleNameFromFilename(content.filename ?? content.body ?? ""),
        file,
    });
}

/** Removes a widget entry by sending an empty state event for its key. */
export async function removeRoomWidget(
    roomId: string,
    w: RoomWidget,
): Promise<void> {
    const client = ownedClientOrThrow(captureClient());
    await client.sendStateEvent(
        roomId,
        w.stateType as never,
        {} as never,
        w.id,
    );
}

/** The template variables for `roomId`, taken from the current user and client. */
export function widgetUrlContext(
    roomId: string,
    theme: "light" | "dark",
    language: string,
): WidgetUrlContext | null {
    const client = getClient();
    const userId = client?.getUserId();
    if (!client || !userId) return null;
    const ownMember = client
        .getRoom(roomId)
        ?.currentState.getStateEvents("m.room.member", userId);
    const content = ownMember?.getContent() ?? {};
    const displayName =
        typeof content.displayname === "string" && content.displayname
            ? content.displayname
            : userId;
    // The mxc string is passed through, as Element does.
    const avatarUrl =
        typeof content.avatar_url === "string" ? content.avatar_url : "";
    return {
        userId,
        displayName,
        avatarUrl,
        roomId,
        deviceId: client.getDeviceId() ?? "",
        baseUrl: client.baseUrl,
        theme,
        language,
        clientId: APP_CLIENT_ID,
    };
}

/**
 * The name of a room the user is in, or its id. Used to label the timeline
 * capabilities a widget asks for in the consent dialogs.
 */
export function roomLabelFor(roomId: string): string {
    const room = getClient()?.getRoom(roomId);
    if (!room || room.getMyMembership() !== "join") return roomId;
    return getRoomDisplayName(room) || roomId;
}

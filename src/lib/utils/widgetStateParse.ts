/**
 * Lightweight widget state parsing helpers, split from `widgets.ts` so callers
 * that only inspect room widget state do not pull `matrix-widget-api` into
 * the initial entry chunk.
 */
import { jitsiConferenceUrl } from "./jitsiWidget";
import { parseWidgetBundle, type WidgetBundleRef } from "./widgetBundle";

/** Both state types rooms use for widgets; `m.widget` is the newer one. */
export const WIDGET_STATE_TYPES = [
    "im.vector.modular.widgets",
    "m.widget",
] as const;
export type WidgetStateType = (typeof WIDGET_STATE_TYPES)[number];

export interface RoomWidget {
    /** state_key */
    id: string;
    stateType: WidgetStateType;
    /** content.type (e.g. "m.custom", "jitsi", "m.etherpad") */
    type: string;
    /** Raw template url from content. */
    url: string;
    /** content.name, falling back to the url host. */
    name: string;
    /** content.data or {}. */
    data: Record<string, unknown>;
    creatorUserId: string;
    senderId: string;
    waitForIframeLoad: boolean;
    /** content.avatar_url (mxc) or null. */
    avatarUrl: string | null;
    /** The encrypted bundle pointer in content.data, or null. */
    bundle: WidgetBundleRef | null;
}

const CALL_WIDGET_TYPES: ReadonlySet<string> = new Set([
    "m.call",
    "io.element.call",
    "org.matrix.msc3401.call",
]);

function isPlainObject(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Parses the url if it is an absolute http(s) URL, else null. */
export function parseHttpUrl(raw: string): URL | null {
    try {
        const parsed = new URL(raw);
        return parsed.protocol === "http:" || parsed.protocol === "https:"
            ? parsed
            : null;
    } catch {
        return null;
    }
}

/**
 * Parses one widget state event. Returns null for anything that is not a
 * usable widget: an unknown state type, an empty state key, removed (empty)
 * content, a missing type or url, or a url that is not http(s).
 */
export function parseWidgetState(
    stateType: string,
    stateKey: string,
    content: unknown,
    sender: string,
): RoomWidget | null {
    if (!(WIDGET_STATE_TYPES as readonly string[]).includes(stateType))
        return null;
    const id = stateKey.trim();
    if (!id) return null;
    if (!isPlainObject(content) || Object.keys(content).length === 0)
        return null;

    const type = typeof content.type === "string" ? content.type.trim() : "";
    const rawUrl = typeof content.url === "string" ? content.url.trim() : "";
    if (!type || !rawUrl) return null;
    const parsed = parseHttpUrl(rawUrl);
    if (!parsed) return null;
    const data = isPlainObject(content.data) ? content.data : {};
    // A Jitsi widget's own url is Element's wrapper page, which cannot be
    // framed here. Its meeting page is what loads, so that is the url the
    // consent card, lists and approvals name (see jitsiWidget.ts).
    const jitsi = jitsiConferenceUrl({ type, data });
    const effective = jitsi ?? parsed;

    const declaredName =
        typeof content.name === "string" ? content.name.trim() : "";
    const creator =
        typeof content.creatorUserId === "string" && content.creatorUserId
            ? content.creatorUserId
            : sender;
    const avatar =
        typeof content.avatar_url === "string" &&
        content.avatar_url.startsWith("mxc://")
            ? content.avatar_url
            : null;

    return {
        id,
        stateType: stateType as WidgetStateType,
        type,
        url: jitsi ? jitsi.href : rawUrl,
        name: declaredName || effective.host,
        data,
        creatorUserId: creator,
        senderId: sender,
        waitForIframeLoad:
            typeof content.waitForIframeLoad === "boolean"
                ? content.waitForIframeLoad
                : true,
        avatarUrl: avatar,
        bundle: parseWidgetBundle(content.data),
    };
}

/** JSON with object keys sorted at every depth, so key order never matters. */
function stableJson(value: unknown): string {
    if (Array.isArray(value)) return `[${value.map(stableJson).join(",")}]`;
    if (isPlainObject(value)) {
        const parts = Object.keys(value)
            .sort()
            .map((k) => `${JSON.stringify(k)}:${stableJson(value[k])}`);
        return `{${parts.join(",")}}`;
    }
    return JSON.stringify(value) ?? "null";
}

/**
 * A string that changes exactly when the widget's frame must be rebuilt: its
 * id, url, data, bundle file and creator. Sync re-delivers the state event as
 * a new object with the same content, which gives the same string. Name and
 * avatar do not affect what the frame loads, so they are left out.
 */
export function widgetFrameIdentity(widget: RoomWidget): string {
    return JSON.stringify([
        widget.id,
        widget.url,
        stableJson(widget.data),
        widget.bundle?.file.url ?? null,
        widget.creatorUserId,
    ]);
}

/** Element Call widgets: hidden, because Zam has native MatrixRTC calls. */
export function isCallWidget(w: Pick<RoomWidget, "type">): boolean {
    return CALL_WIDGET_TYPES.has(w.type);
}

/**
 * One entry per widget id. The same id under both state types keeps the
 * `m.widget` entry. The result is sorted by name, then id.
 */
export function dedupeWidgets(list: RoomWidget[]): RoomWidget[] {
    const byId = new Map<string, RoomWidget>();
    for (const w of list) {
        const existing = byId.get(w.id);
        if (
            !existing ||
            (w.stateType === "m.widget" && existing.stateType !== "m.widget")
        ) {
            byId.set(w.id, w);
        }
    }
    return [...byId.values()].sort(
        (a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id),
    );
}

export interface WidgetUrlContext {
    userId: string;
    displayName: string;
    avatarUrl: string;
    roomId: string;
    deviceId: string;
    baseUrl: string;
    theme: "light" | "dark";
    language: string;
    /** "moe.crafty.zam" */
    clientId: string;
}

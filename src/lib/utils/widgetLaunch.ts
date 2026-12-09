/**
 * Pure helpers for "widget launch" messages: an ordinary m.image (a captioned
 * image, MSC2530 style) or m.text that also carries a namespaced field naming a
 * room widget and some data for it. Other clients show the plain message; Zam
 * adds an Open control that opens the widget and hands it the data. No SDK or
 * DOM runtime imports, so everything here is unit-testable.
 */
import type { RoomWidget } from "$lib/utils/widgets";

/** The content key holding the launch request. */
export const WIDGET_LAUNCH_KEY = "moe.crafty.widget_launch";

/** The toWidget action that hands an open widget its launch data. */
export const WIDGET_LAUNCH_ACTION = "moe.crafty.widget_launch";

/** Message types that may carry a launch request. */
const LAUNCH_MSGTYPES: ReadonlySet<string> = new Set(["m.image", "m.text"]);

/**
 * Largest launch data accepted, as serialized JSON characters. It goes into
 * the bundle frame's query string, so it is kept small.
 */
export const WIDGET_LAUNCH_MAX_DATA = 4096;

export interface WidgetLaunch {
    /** The room widget's id (state_key) that sent the message. May be "". */
    widgetId: string;
    /** The bundle source id (repo widget id) to fall back on. May be "". */
    bundle: string;
    /** Opaque data for the widget. */
    data: Record<string, unknown>;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
        return false;
    }
    const proto = Object.getPrototypeOf(value);
    return proto === Object.prototype || proto === null;
}

/**
 * Reads the launch request from a message's content. Returns null unless the
 * message is an m.image or m.text whose field is version 1, with string
 * `widget_id` and `bundle` (at least one non-empty) and a plain-object `data`
 * that serializes within WIDGET_LAUNCH_MAX_DATA. Never throws.
 */
export function parseWidgetLaunch(content: unknown): WidgetLaunch | null {
    try {
        if (!isPlainObject(content)) return null;
        if (
            typeof content.msgtype !== "string" ||
            !LAUNCH_MSGTYPES.has(content.msgtype)
        ) {
            return null;
        }
        const raw = content[WIDGET_LAUNCH_KEY];
        if (!isPlainObject(raw) || raw.v !== 1) return null;
        const { widget_id: widgetId, bundle, data } = raw;
        if (typeof widgetId !== "string" || typeof bundle !== "string") {
            return null;
        }
        if (!widgetId && !bundle) return null;
        if (!isPlainObject(data)) return null;
        const json = JSON.stringify(data);
        if (json.length > WIDGET_LAUNCH_MAX_DATA) return null;
        return { widgetId, bundle, data: JSON.parse(json) };
    } catch {
        return null;
    }
}

/**
 * The room widget a launch request opens: the widget with its `widget_id`,
 * unless that is a bundle installed from a different source; otherwise the
 * first bundle widget installed from the `bundle` source id. Null when the
 * room has neither.
 */
export function findLaunchWidget(
    widgets: readonly RoomWidget[],
    launch: Pick<WidgetLaunch, "widgetId" | "bundle">,
): RoomWidget | null {
    if (launch.widgetId) {
        const byId = widgets.find((w) => w.id === launch.widgetId);
        const sourceId = byId?.bundle?.source?.id;
        if (byId && (!launch.bundle || !sourceId || sourceId === launch.bundle))
            return byId;
    }
    if (launch.bundle) {
        const byBundle = widgets.find(
            (w) => w.bundle?.source?.id === launch.bundle,
        );
        if (byBundle) return byBundle;
    }
    return null;
}

/** The first repo listing a widget entry with id `bundle`, in repo order. */
export function findLaunchRepoEntry<E extends { id: string }>(
    repos: readonly { ref: string; widgets: readonly E[] }[],
    bundle: string,
): { ref: string; entry: E } | null {
    if (!bundle) return null;
    for (const repo of repos) {
        const entry = repo.widgets.find((w) => w.id === bundle);
        if (entry) return { ref: repo.ref, entry };
    }
    return null;
}

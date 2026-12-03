/**
 * Backing store for the localStorage shim inside bundle widgets. Each bundle
 * widget in a room gets its own string map, kept per Zam account in
 * localStorage through scopedStorage. The total size is capped so a bundle
 * cannot fill the origin's storage quota.
 */
import { readScoped, scopedKey, writeScoped } from "$lib/utils/scopedStorage";

/** Total size cap per widget: the sum of key and value lengths. */
export const BUNDLE_STORAGE_MAX_CHARS = 2 * 1024 * 1024;

const STORAGE_BASE = "zam_widget_storage";

/** The bridge message type a bundle frame posts for storage access. */
export const BUNDLE_STORAGE_MESSAGE_TYPE = "zam-widget-storage";

export type BundleStorageOp =
    | { op: "set"; key: string; value: string }
    | { op: "remove"; key: string }
    | { op: "clear" };

type StorageMap = Record<string, string>;

/** In-memory copy per scoped key, so repeated ops skip the JSON parse. */
const cache = new Map<string, StorageMap>();

function baseKey(roomId: string, widgetId: string): string {
    return `${STORAGE_BASE}:${roomId}|${widgetId}`;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Parses the stored JSON, keeping only string values. Tolerant of garbage. */
function parseStored(raw: string | null): StorageMap {
    if (raw === null) return {};
    try {
        const parsed: unknown = JSON.parse(raw);
        if (!isPlainObject(parsed)) return {};
        const out: StorageMap = {};
        for (const [k, v] of Object.entries(parsed)) {
            if (typeof v === "string") out[k] = v;
        }
        return out;
    } catch {
        return {};
    }
}

/** Loads the map for a widget, through the cache. */
function load(
    userId: string | null,
    roomId: string,
    widgetId: string,
): { map: StorageMap; key: string; base: string } {
    const base = baseKey(roomId, widgetId);
    const key = scopedKey(base, userId);
    let map = cache.get(key);
    if (!map) {
        map = parseStored(readScoped(base, userId));
        cache.set(key, map);
    }
    return { map, key, base };
}

function totalSize(map: StorageMap): number {
    let total = 0;
    for (const [k, v] of Object.entries(map)) total += k.length + v.length;
    return total;
}

/** The stored string map for one bundle widget. Never throws. */
export function readBundleStorage(
    userId: string | null,
    roomId: string,
    widgetId: string,
): StorageMap {
    return { ...load(userId, roomId, widgetId).map };
}

/**
 * Applies one storage operation and persists it. Returns false, applying
 * nothing, when the op is malformed or a set would take the total over
 * BUNDLE_STORAGE_MAX_CHARS.
 */
export function applyBundleStorageOp(
    userId: string | null,
    roomId: string,
    widgetId: string,
    op: BundleStorageOp,
): boolean {
    if (!isPlainObject(op)) return false;
    const { map, base } = load(userId, roomId, widgetId);
    const next: StorageMap = { ...map };
    if (op.op === "set") {
        if (typeof op.key !== "string" || typeof op.value !== "string") {
            return false;
        }
        next[op.key] = op.value;
    } else if (op.op === "remove") {
        if (typeof op.key !== "string") return false;
        delete next[op.key];
    } else if (op.op === "clear") {
        for (const k of Object.keys(next)) delete next[k];
    } else {
        return false;
    }
    if (totalSize(next) > BUNDLE_STORAGE_MAX_CHARS) return false;

    // The cache is keyed by the scoped key, which already includes the user.
    cache.set(scopedKey(base, userId), next);
    writeScoped(base, userId, JSON.stringify(next));
    return true;
}

/**
 * Validates the `op` part of a `zam-widget-storage` message. Returns the
 * operation, or null for anything malformed. Never throws.
 */
export function parseBundleStorageOp(data: unknown): BundleStorageOp | null {
    if (!isPlainObject(data) || data.type !== BUNDLE_STORAGE_MESSAGE_TYPE) {
        return null;
    }
    if (data.op === "set") {
        if (typeof data.key !== "string" || typeof data.value !== "string") {
            return null;
        }
        return { op: "set", key: data.key, value: data.value };
    }
    if (data.op === "remove") {
        return typeof data.key === "string"
            ? { op: "remove", key: data.key }
            : null;
    }
    if (data.op === "clear") return { op: "clear" };
    return null;
}

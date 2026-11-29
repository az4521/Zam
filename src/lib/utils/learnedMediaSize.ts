// Natural sizes of media this session has already loaded, by URL. A row the
// timeline unmounts and mounts again (utils/timelineWindow) would otherwise
// draw media the sender gave no dimensions for at 0×0 until it reloads, then
// grow and shove everything around it. Sizes come from the browser
// (naturalWidth, videoWidth), never from event content.
//
// Sizes are also persisted per account (see bindLearnedMediaSizes) so the
// first paint after a restart already reserves the right box. Only media keys
// that are stable across homeservers and query strings are persisted: mxc URIs,
// and Matrix media download/thumbnail URLs reduced to their mxc URI. Anything
// else is kept for this session only.
//
// An image can also carry a tiny preview (a few hundred bytes of pixels taken
// once it has loaded, see utils/mediaPreview), kept and persisted with its
// size. After a restart an encrypted image's placeholder shows it blurred
// while the real file downloads and decrypts.

import { createSubscriber } from "svelte/reactivity";
import { safeDimension } from "./mediaDimensions";
import { isMediaPreview } from "./mediaPreviewFormat";

/** Cap on remembered sizes, both in memory and in the persisted record. */
export const LEARNED_SIZES_MAX = 5000;

/** Longest key accepted at all. Keys come from event content and previews. */
const MAX_KEY_LENGTH = 2048;

/** Cap on remembered previews; only the newest keys keep theirs. */
export const LEARNED_PREVIEWS_MAX = 1500;

/**
 * One persisted entry: `[key, width, height]`, or with a preview data URI as
 * a fourth element. Keys are already normalised.
 */
export type LearnedSizeEntry =
    | [key: string, width: number, height: number]
    | [key: string, width: number, height: number, preview: string];

interface Slot {
    width: number;
    height: number;
    preview?: string;
    /** Whether this key is stable enough to persist (see normaliseKey). */
    durable: boolean;
}

// Map iteration order is the recency order: the first key is the oldest.
const sizes = new Map<string, Slot>();

// Readers inside $derived/$effect subscribe here, so a size learned, hydrated
// or cleared later re-runs them. Subscribers are only tracked while an effect
// reads them; an unchanged re-learn does not notify (see learnMediaSize).
const listeners = new Set<() => void>();
const subscribeToSizes = createSubscriber((update) => {
    listeners.add(update);
    return () => {
        listeners.delete(update);
    };
});

function notifySizesChanged(): void {
    for (const update of [...listeners]) update();
}

// Matrix server names: hostname, optional port, or a bracketed IPv6 literal.
const SERVER_NAME = "[A-Za-z0-9.\\-:\\[\\]]+";
const MEDIA_ID = "[A-Za-z0-9_\\-]+";
const MXC_RE = new RegExp(`^mxc://(${SERVER_NAME})/(${MEDIA_ID})$`);
// /_matrix/client/v1/media/{download,thumbnail}/... and the legacy
// /_matrix/media/{v1,v3,r0}/{download,thumbnail}/... paths.
const MATRIX_MEDIA_PATH_RE = new RegExp(
    `^/_matrix/(?:client/v1/media|media/(?:v\\d+|r0))/(?:download|thumbnail)/(${SERVER_NAME})/(${MEDIA_ID})/?$`,
);

interface NormalisedKey {
    key: string;
    durable: boolean;
}

/**
 * The storage key for a media URL or mxc URI, and whether it may be persisted.
 *
 * - `mxc://server/id`, with any query or fragment dropped: durable.
 * - Matrix media download/thumbnail URLs on any base URL: reduced to the mxc
 *   URI, so the key survives a homeserver or base-URL change, and thumbnail
 *   size parameters (`?width=`) are dropped. Durable.
 * - Any other URL: kept as given for this session only. Third-party URLs can
 *   carry tokens or sizing parameters of unknown shape, so they are not written
 *   to storage.
 */
function normaliseKey(raw: string | null | undefined): NormalisedKey | null {
    if (typeof raw !== "string" || raw.length === 0) return null;
    if (raw.length > MAX_KEY_LENGTH) return null;
    if (raw.startsWith("mxc://")) {
        const m = MXC_RE.exec(raw.split(/[?#]/, 1)[0]!);
        if (m) return { key: `mxc://${m[1]}/${m[2]}`, durable: true };
        return { key: raw, durable: false };
    }
    let url: URL;
    try {
        url = new URL(raw);
    } catch {
        return { key: raw, durable: false };
    }
    if (url.protocol !== "https:" && url.protocol !== "http:")
        return { key: raw, durable: false };
    const m = MATRIX_MEDIA_PATH_RE.exec(url.pathname);
    if (m) return { key: `mxc://${m[1]}/${m[2]}`, durable: true };
    return { key: raw, durable: false };
}

function trimToCap(): void {
    while (sizes.size > LEARNED_SIZES_MAX) {
        sizes.delete(sizes.keys().next().value!);
    }
}

/**
 * Remember the natural size of `key`. A no-op for an unusable key or size.
 * Re-learning the same size only refreshes its recency; a changed size marks
 * the store dirty for the next persist.
 */
export function learnMediaSize(
    key: string | null | undefined,
    width: number,
    height: number,
): void {
    const n = normaliseKey(key);
    const w = safeDimension(width);
    const h = safeDimension(height);
    if (!n || w === null || h === null) return;
    const prev = sizes.get(n.key);
    sizes.delete(n.key);
    if (prev && prev.width === w && prev.height === h) {
        sizes.set(n.key, prev);
        return;
    }
    // A preview of a different size is of a different picture.
    sizes.set(n.key, { width: w, height: h, durable: n.durable });
    trimToCap();
    notifySizesChanged();
    if (n.durable) markDirty();
}

export function learnedMediaSize(
    key: string | null | undefined,
): { width: number; height: number } | undefined {
    subscribeToSizes();
    const n = normaliseKey(key);
    if (!n) return undefined;
    const slot = sizes.get(n.key);
    return slot ? { width: slot.width, height: slot.height } : undefined;
}

/**
 * Remember `preview` (see utils/mediaPreviewFormat) for `key`. `width`/`height` (the
 * size it was made from) are only used when no size is known for the key yet.
 * A no-op for an unusable key, size or preview.
 */
export function learnMediaPreview(
    key: string | null | undefined,
    width: number,
    height: number,
    preview: string,
): void {
    const n = normaliseKey(key);
    const w = safeDimension(width);
    const h = safeDimension(height);
    if (!n || w === null || h === null || !isMediaPreview(preview)) return;
    const prev = sizes.get(n.key);
    if (prev?.preview === preview) return;
    sizes.delete(n.key);
    // The preview may be made from a smaller copy than the original (a kept
    // tile), so a size already learned for the key stands.
    sizes.set(
        n.key,
        prev
            ? { ...prev, preview }
            : { width: w, height: h, durable: n.durable, preview },
    );
    trimToCap();
    notifySizesChanged();
    if (n.durable) markDirty();
}

/** The remembered preview data URI of `key`, if any. */
export function learnedMediaPreview(
    key: string | null | undefined,
): string | undefined {
    subscribeToSizes();
    const n = normaliseKey(key);
    if (!n) return undefined;
    return sizes.get(n.key)?.preview;
}

/** An `onload` for an `<img>`: remember its natural size under `key`. */
export function learnImageSize(key: string | null | undefined) {
    return (e: Event) => {
        const img = e.currentTarget as HTMLImageElement;
        learnMediaSize(key, img.naturalWidth, img.naturalHeight);
    };
}

/**
 * Sanitise a persisted record's `sizes` value. Anything that is not a
 * well-formed, already-normalised durable key with two usable dimensions is
 * dropped. The newest `LEARNED_SIZES_MAX` entries are kept (the record is in
 * oldest-first order).
 */
export function sanitizeMediaSizeEntries(raw: unknown): LearnedSizeEntry[] {
    if (!Array.isArray(raw)) return [];
    const out: LearnedSizeEntry[] = [];
    for (const item of raw) {
        if (!Array.isArray(item) || (item.length !== 3 && item.length !== 4))
            continue;
        const [key, width, height, preview] = item as unknown[];
        if (typeof key !== "string") continue;
        const n = normaliseKey(key);
        if (!n || !n.durable || n.key !== key) continue;
        const w = safeDimension(width);
        const h = safeDimension(height);
        if (w === null || h === null) continue;
        if (item.length === 3) out.push([key, w, h]);
        else if (isMediaPreview(preview))
            out.push([key, w, h, preview as string]);
    }
    return out.slice(-LEARNED_SIZES_MAX);
}

/** The durable entries, oldest first: what gets persisted. */
export function learnedMediaSizeSnapshot(): LearnedSizeEntry[] {
    const out: LearnedSizeEntry[] = [];
    for (const [key, slot] of sizes) {
        if (slot.durable) out.push([key, slot.width, slot.height]);
    }
    // Previews ride on the newest entries only, so the record stays small.
    let previews = 0;
    for (let i = out.length - 1; i >= 0; i--) {
        if (previews >= LEARNED_PREVIEWS_MAX) break;
        const entry = out[i]!;
        const preview = sizes.get(entry[0])?.preview;
        if (!preview) continue;
        out[i] = [entry[0], entry[1], entry[2], preview];
        previews++;
    }
    return out;
}

/**
 * Merge persisted entries into memory. Entries already learned this session
 * are fresher and win; loaded entries go in front of them (older). Marks the
 * store ready to persist, so nothing is written before the stored record has
 * been read (a save of a partial map would erase the rest).
 */
export function hydrateLearnedMediaSizes(raw: unknown): void {
    const loaded = sanitizeMediaSizeEntries(raw);
    const fresh = new Map<string, Slot>();
    for (const [key, width, height, preview] of loaded) {
        const live = sizes.get(key);
        if (live) {
            // Learned again this session before the record loaded: keep the
            // stored preview if it is of the same picture.
            if (
                !live.preview &&
                preview &&
                live.width === width &&
                live.height === height
            )
                live.preview = preview;
            continue;
        }
        fresh.set(
            key,
            preview
                ? { width, height, durable: true, preview }
                : { width, height, durable: true },
        );
    }
    const existing = [...sizes];
    sizes.clear();
    for (const [key, slot] of fresh) sizes.set(key, slot);
    for (const [key, slot] of existing) sizes.set(key, slot);
    trimToCap();
    notifySizesChanged();
    ready = true;
    scheduleSave();
}

// ---- persistence ----

/**
 * Where durable sizes are written. `id` identifies the owner (one account);
 * binding a different id drops the in-memory sizes of the previous owner.
 */
export interface LearnedSizeSink {
    id: string;
    save(entries: LearnedSizeEntry[]): Promise<void>;
}

const SAVE_DEBOUNCE_MS = 3000;

let sink: LearnedSizeSink | null = null;
/** True once the stored record has been merged in (see hydrate). */
let ready = false;
let dirty = false;
let saveTimer: ReturnType<typeof setTimeout> | null = null;
let listening = false;

function markDirty(): void {
    dirty = true;
    scheduleSave();
}

function scheduleSave(): void {
    if (!sink || !ready || !dirty || saveTimer) return;
    saveTimer = setTimeout(() => {
        saveTimer = null;
        void flushLearnedMediaSizes();
    }, SAVE_DEBOUNCE_MS);
}

/**
 * Write pending durable sizes now. Resolves once the save has settled. The
 * entries are captured synchronously, so a caller that clears memory right
 * after this still saves what was learned.
 */
export function flushLearnedMediaSizes(): Promise<void> {
    if (saveTimer) {
        clearTimeout(saveTimer);
        saveTimer = null;
    }
    const current = sink;
    if (!current || !ready || !dirty) return Promise.resolve();
    dirty = false;
    try {
        return current.save(learnedMediaSizeSnapshot()).catch(() => {});
    } catch {
        return Promise.resolve();
    }
}

function listenForHide(): void {
    if (listening || typeof document === "undefined") return;
    listening = true;
    document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "hidden")
            void flushLearnedMediaSizes();
    });
    window.addEventListener("pagehide", () => void flushLearnedMediaSizes());
}

/**
 * Start persisting for the account `next.id`. Binding the account already bound
 * is a no-op; a different one first flushes and drops the previous account's
 * sizes. Nothing is written until hydrateLearnedMediaSizes has run.
 */
export function bindLearnedMediaSizes(next: LearnedSizeSink): void {
    if (sink?.id === next.id) return;
    void unbindLearnedMediaSizes();
    sink = next;
    ready = false;
    listenForHide();
}

/**
 * Stop persisting and forget the in-memory sizes. The returned promise settles
 * after the final flush, so a caller wiping the stored record can wait for it.
 */
export function unbindLearnedMediaSizes(): Promise<void> {
    const done = flushLearnedMediaSizes();
    sink = null;
    ready = false;
    dirty = false;
    sizes.clear();
    notifySizesChanged();
    return done;
}

// Mirrors the Customization panel's settings to the homeserver as account
// data under `moe.crafty.matrix.customization`, so they follow the account
// across devices the way favourite GIFs already do.
//
// Model: the server is the source of truth once a LIVE sync has landed;
// localStorage remains the synchronous boot cache, so a cold start paints the
// right theme with no flash and an offline boot keeps working.
//
// Scalar settings are last-writer-wins. Custom theme presets are merged, never
// replaced: each device keeps what it has, and deletions travel as tombstones
// (see utils/themePresetMerge). Nothing is seeded or uploaded until a live
// sync has been processed, because a cache-only boot holds stale data that
// would otherwise overwrite the server copy.

import {
    getClient,
    loadCustomizationRaw,
    onAccountData,
    onLiveSyncDelivered,
    persistCustomization,
} from "$lib/matrix/client";
import {
    applyCustomization,
    customizationSnapshot,
    mergeRemotePresets,
    setCustomizationListener,
} from "$lib/stores/settings.svelte";
import {
    buildCustomizationContent,
    canonicalJson,
    sanitizeCustomization,
} from "$lib/utils/customization";
import { onSessionTeardown } from "$lib/utils/sessionCleanup";
import type { PresetCollection } from "$lib/utils/themePresetMerge";

/** Coalesce bursts of changes (dragging a slider, typing a date pattern)
 *  into one PUT rather than one per keystroke. */
const UPLOAD_DEBOUNCE_MS = 500;

const CUSTOMIZATION_TYPE = "moe.crafty.matrix.customization";

/** Set once a live sync response has been processed. Until then the account
 *  data may come from the IndexedDB cache, so nothing is merged or uploaded. */
let live = false;
/** Canonical form of the last content we sent. Guards the echo: our own write
 *  comes back as an account-data event, which must not upload again. */
let lastSynced: string | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;

function presetsOf(raw: Record<string, unknown>): PresetCollection {
    const s = sanitizeCustomization(raw);
    return {
        presets: s.themePresets ?? {},
        tombstones: s.themePresetTombstones ?? {},
    };
}

/**
 * Reconcile this device with the server copy the SDK holds.
 *
 * `pulled` is true when the call follows a server update: its scalar settings
 * are then adopted. A local change passes false, so an older server value
 * cannot revert it. Presets are merged in both cases.
 */
function sync(pulled: boolean): void {
    if (!live || !getClient()) return;

    const raw = loadCustomizationRaw();
    if (raw) {
        mergeRemotePresets(presetsOf(raw));
        if (pulled) applyCustomization(sanitizeCustomization(raw));
    }

    const snapshot = customizationSnapshot();
    // Absent on the server and nothing preset-related here to seed: do not
    // create the event from a pull (the stored cache may be a stale copy).
    if (
        pulled &&
        !raw &&
        Object.keys(snapshot.themePresets ?? {}).length === 0
    ) {
        return;
    }

    const content = buildCustomizationContent(raw, snapshot);
    const serialized = canonicalJson(sanitizeCustomization(content));
    // Already the server's content (nothing to do), or already on its way.
    if (raw && serialized === canonicalJson(sanitizeCustomization(raw))) {
        lastSynced = serialized;
        return;
    }
    if (serialized === lastSynced) return;

    lastSynced = serialized;
    persistCustomization(content).catch((err) => {
        // Forget the payload so the next change retries rather than being
        // skipped as already-synced. Each upload is the full merged content,
        // so a later upload subsumes this failed one.
        lastSynced = null;
        console.error("Failed to sync customization settings", err);
    });
}

function scheduleUpload(): void {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
        timer = null;
        sync(false);
    }, UPLOAD_DEBOUNCE_MS);
}

function pull(): void {
    sync(true);
}

// A sign-out or client stop: the next live sync is a fresh start.
onSessionTeardown(() => {
    live = false;
    lastSynced = null;
});

/** Call once on app mount. Returns a cleanup function. */
export function initCustomizationSync(): () => void {
    const unsubLive = onLiveSyncDelivered(() => {
        live = true;
        pull();
    });
    const unsubAccount = onAccountData((type) => {
        if (type === CUSTOMIZATION_TYPE) pull();
    });
    setCustomizationListener(scheduleUpload);

    return () => {
        if (timer) {
            clearTimeout(timer);
            timer = null;
        }
        setCustomizationListener(null);
        lastSynced = null;
        unsubLive();
        unsubAccount();
    };
}

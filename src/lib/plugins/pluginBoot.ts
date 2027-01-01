/**
 * Plugin boot glue — the live glue; the second sanctioned client.ts-adjacent
 * consumer (via the store); wires the pure loader's injected ops to the item-2
 * store; does fetch → Blob → import(blobUrl) for repo bundles; persists the
 * per-device enabled set to localStorage["zam_plugins"].
 */
import { t } from "$lib/i18n";
import { originalRelation } from "$lib/utils/eventRelation";
import {
    createPluginLoader,
    type LoadablePlugin,
    type LoaderHostOps,
} from "./loader";
import { BUILTIN_PLUGINS } from "./builtins/index";
import {
    getCachedBundle,
    putCachedBundle,
    isCachedBundleUsable,
    isCacheFallbackAllowed,
} from "./bundleCache";
import {
    parsePersistedState,
    serializePersistedState,
    emptyPersistedState,
    type PersistedPluginState,
} from "./pluginPersist";
import type { PluginModule } from "./types";
import type { Manifest } from "./manifest";
import {
    createPluginHost,
    disposePluginHost,
    setInstalledPlugin,
    markPluginEnabled,
    markPluginError,
    setPluginRepos,
    addPluginRepo,
    removePluginRepo,
    removeInstalledPlugin,
    enabledPluginIds,
} from "$lib/stores/plugins.svelte";
import {
    normalizeRepoRef,
    parseIndex,
    pinnedFileUrl,
    repoKey,
    isCommitSha,
} from "./repo";
import { resolveCommitSha } from "./commitSha";
import { parseManifest } from "./manifest";
import { satisfiesMinAppVersion } from "./semver";
import { checkInstallId, decideRepoLoad } from "./pluginPin";
import { deleteCachedBundle } from "./bundleCache";
import { deletePluginFiles, putLocalPluginFiles } from "./pluginAssets";
import {
    directoryUnder,
    filesFromDirectory,
    filesUnder,
    findPluginDirs,
    readLocalPlugin,
} from "./localPlugin";
import {
    canPickDirectory,
    deleteLocalHandle,
    deleteRepoHandle,
    ensureReadable,
    getLocalHandle,
    isAndroidFolderRef,
    listRepoHandles,
    saveLocalHandle,
    saveRepoHandle,
    type LocalFolderRef,
} from "./localHandles";
import { readAndroidFolder } from "./androidFolder";
import {
    HOSTED_PLUGINS_PATH,
    keepsHostedPlugin,
    scanHostedPlugins,
    type HostedPlugin,
} from "./hostedPlugins";
import { readsRuntimeConfig } from "$lib/runtimeConfig";
import { removePluginNative } from "./pluginNative";
import { APP_VERSION } from "$lib/update";
import { hostBridge } from "./hostBridge";
import { openPluginPopover } from "./pluginPopover.svelte";
import { showPluginNotify } from "./pluginNotify";
import { dispatchPluginEvent } from "./pluginDispatch";
import type { PluginIndexEntry } from "./repo";
import {
    buildSyncPayload,
    parseSyncPayload,
    summarizePull,
    type PluginSyncPayload,
    type LocalSyncSnapshot,
    type PullSummary,
} from "./pluginSync";
import {
    computeUpdateStatus,
    pluginsToAutoUpdate,
    type InstalledForUpdate,
} from "./updateCheck";
// Sanctioned host consumer of the SDK boundary (like hostApi.ts) — sync writes
// self-scoped account data; plugins never import client.ts.
import { persistPluginSync, loadPluginSync } from "../matrix/pluginHost";
import {
    getOwnUserId,
    onAnyTyping,
    onClearRoomEvent,
    onMemberJoin,
    onOwnEventSent,
    onRoomUpdate,
    onSyncPrepared,
    onSyncReconnected,
    setPluginTimelineTypes,
} from "../matrix/client";
import { setOutgoingFileTransform } from "../matrix/media";
import type { MatrixEvent, Room } from "matrix-js-sdk";
import type { PluginEventMap, PluginEventName } from "./types";
import { rendererEventTypes } from "./pluginRenderers";
import { applyFileTransforms } from "./outgoingTransforms";
import { belongsToMainTimeline } from "../utils/threadModel";
import { isPollStartEventType } from "../utils/pollContent";
import { isFileOfferEventType } from "../utils/fileTransfer";
import { watchActiveRoom } from "./pluginNav.svelte";
import { readPluginSettings, writePluginSettings } from "./pluginSettingsStore";
import {
    installedPlugins,
    pluginPrefs,
    setGlobalAutoUpdateState,
    setPluginAutoUpdateState,
    setUpdateAvailable,
    setPluginNeedsUpdate,
    setInstalledPluginSha,
    pluginRegistry,
} from "$lib/stores/plugins.svelte";

const STORAGE_KEY = "zam_plugins";

// --- persisted per-device state ---
function readState(): PersistedPluginState {
    try {
        return parsePersistedState(localStorage.getItem(STORAGE_KEY));
    } catch {
        return emptyPersistedState();
    }
}
function writeState(state: PersistedPluginState): void {
    try {
        localStorage.setItem(STORAGE_KEY, serializePersistedState(state));
    } catch {
        /* private mode / quota — best-effort */
    }
}
function setEnabledFlag(pluginId: string, enabled: boolean): void {
    const state = readState();
    const existing = state.plugins[pluginId];
    if (existing) existing.enabled = enabled;
    else {
        // Fall back to the installed record's shape so a persisted entry is
        // always well-formed even if enable is called before boot seeded it.
        const b = BUILTIN_PLUGINS.find((p) => p.manifest.id === pluginId);
        state.plugins[pluginId] = {
            enabled,
            source: b ? "builtin" : "repo",
        };
    }
    writeState(state);
}

// --- auto-update get/set (persist + store mirror) ---

export function getGlobalAutoUpdate(): boolean {
    return readState().autoUpdate;
}

export function setGlobalAutoUpdate(v: boolean): void {
    const state = readState();
    state.autoUpdate = v;
    writeState(state);
    setGlobalAutoUpdateState(v);
}

export function getPluginAutoUpdate(id: string): boolean | undefined {
    return readState().plugins[id]?.autoUpdate;
}

export function setPluginAutoUpdate(id: string, v: boolean | undefined): void {
    const state = readState();
    const entry = state.plugins[id];
    if (entry) {
        if (v === undefined) delete entry.autoUpdate;
        else entry.autoUpdate = v;
        writeState(state);
    }
    setPluginAutoUpdateState(id, v);
}

// --- SHA resolution ---

// --- loader wired to the item-2 store ---
const ops: LoaderHostOps = {
    createHost: (id, manifest) => createPluginHost(id, manifest),
    disposeHost: (id) => disposePluginHost(id),
    markEnabled: (id, enabled) => markPluginEnabled(id, enabled),
    markError: (id, error) => markPluginError(id, error),
};
const loader = createPluginLoader(ops);

// --- module import: built-in (direct) + repo (blob-import) ---
async function blobImport(code: string): Promise<PluginModule> {
    const url = URL.createObjectURL(
        new Blob([code], { type: "text/javascript" }),
    );
    try {
        const mod = (await import(/* @vite-ignore */ url)) as {
            default?: PluginModule;
        } & Partial<PluginModule>;
        const resolved = mod.default ?? (mod as PluginModule);
        if (typeof resolved?.onload !== "function") {
            throw new Error("plugin bundle has no onload export");
        }
        return resolved;
    } finally {
        URL.revokeObjectURL(url);
    }
}

function builtinLoadable(
    manifest: Manifest,
    module: PluginModule,
): LoadablePlugin {
    return { manifest, source: "builtin", load: () => Promise.resolve(module) };
}

function localLoadable(manifest: Manifest): LoadablePlugin {
    return {
        manifest,
        source: "local",
        async load() {
            const cached = await getCachedBundle(manifest.id);
            if (!cached?.code)
                throw new Error(
                    "The plugin's files are gone from this device. Reload its folder.",
                );
            return blobImport(cached.code);
        },
    };
}

/** `code` is given for what was just fetched, so it runs even when the device
 *  can't store it (private mode). */
function hostedLoadable(manifest: Manifest, code?: string): LoadablePlugin {
    return {
        manifest,
        source: "hosted",
        async load() {
            const source = code ?? (await getCachedBundle(manifest.id))?.code;
            // The scan that follows boot downloads it again and starts it.
            if (!source) throw new Error("not on this device yet");
            return blobImport(source);
        },
    };
}

function hostedBase(): string {
    return window.location.origin + HOSTED_PLUGINS_PATH;
}

/** Folder of a hosted plugin on the server; undefined for one from a zip. */
function hostedUrl(location: string): string | undefined {
    return location.endsWith("/") ? hostedBase() + location : undefined;
}

function repoLoadable(manifest: Manifest, repoRef: string): LoadablePlugin {
    return {
        manifest,
        source: "repo",
        async load() {
            const ref = normalizeRepoRef(repoRef);
            const state = readState();
            const persisted = state.plugins[manifest.id];

            // Get pinned SHA from persisted state (if present and valid)
            const pinnedSha =
                persisted?.sha && isCommitSha(persisted.sha)
                    ? persisted.sha
                    : null;

            // Get path from persisted state, fall back to plugins/<id>
            const pluginPath = persisted?.path || `plugins/${manifest.id}`;

            // Check cache
            const cached = await getCachedBundle(manifest.id);
            const cacheUsable = isCachedBundleUsable(
                cached,
                manifest.version,
                pinnedSha || undefined,
            );
            const hasAnyCache = !!cached;

            // Try to resolve SHA if unpinned (migration path)
            let resolvedSha: string | null = null;
            if (!pinnedSha) {
                try {
                    resolvedSha = await resolveCommitSha(ref);
                } catch {
                    // Resolve failed — will be handled by decideRepoLoad
                }
            }

            // Decide what to do
            const decision = decideRepoLoad({
                pinnedSha,
                cacheUsable,
                hasAnyCache,
                resolvedSha,
            });

            // Record SHA if migration succeeded
            if (decision.record && persisted) {
                persisted.sha = decision.record;
                persisted.path = pluginPath;
                writeState(state);
                setInstalledPluginSha(manifest.id, decision.record);
            }

            if (decision.kind === "needs-update") {
                setPluginNeedsUpdate(manifest.id, true);
                throw new Error(
                    `Needs update: couldn't resolve ${ref.owner}/${ref.repo}@${ref.branch} and no cache available`,
                );
            }
            setPluginNeedsUpdate(manifest.id, false);

            if (decision.kind === "cache") {
                if (!cached) throw new Error("cache decision but no cache"); // shouldn't happen
                return blobImport(cached.code);
            }

            // decision.kind === "fetch"
            const sha = decision.sha;
            let res: Response;
            try {
                res = await fetch(
                    pinnedFileUrl(ref, sha, pluginPath, manifest.entry),
                );
            } catch (e) {
                // Network error: fall back to any cache
                if (isCacheFallbackAllowed(cached, sha))
                    return blobImport(cached.code);
                throw e;
            }

            if (!res.ok) {
                // Offline / 404: fall back to any cache if we have one
                if (isCacheFallbackAllowed(cached, sha))
                    return blobImport(cached.code);
                throw new Error(`fetch bundle ${res.status}`);
            }

            const code = await res.text();
            await putCachedBundle({
                pluginId: manifest.id,
                version: manifest.version,
                code,
                cachedAt: Date.now(),
                sha,
            });
            return blobImport(code);
        },
    };
}

// Cache the loadable per installed plugin so enablePlugin (item-4 UI) can
// re-enable without rebuilding boot state.
const loadables = new Map<string, LoadablePlugin>();

function emit<K extends PluginEventName>(
    name: K,
    payload: PluginEventMap[K],
): void {
    dispatchPluginEvent(
        pluginRegistry.eventSubs.map((e) => e.value),
        name,
        payload,
    );
}

/** Zam's notification path tells plugins it showed one (AppShell). */
export function emitPluginNotification(
    payload: PluginEventMap["notification"],
): void {
    emit("notification", payload);
}

/** Whether a cleartext event counts as a "message" for plugins: what the
 *  main timeline shows as one (not edits or thread replies). */
function isPluginMessage(event: MatrixEvent, timelineTypes: Set<string>) {
    const type = event.getType();
    if (
        type !== "m.room.message" &&
        type !== "m.sticker" &&
        !isPollStartEventType(type) &&
        !isFileOfferEventType(type) &&
        !timelineTypes.has(type)
    )
        return false;
    if (event.isRedacted()) return false;
    if (event.getContent()?.["m.relates_to"]?.rel_type === "m.replace")
        return false;
    return belongsToMainTimeline({
        relatesTo: originalRelation(event),
        eventId: event.getId() ?? "",
    });
}

function timelinePayload(
    event: MatrixEvent,
    room: Room,
    isLive: boolean,
): PluginEventMap["message"] {
    const sender = event.getSender() ?? "";
    return {
        roomId: room.roomId,
        eventId: event.getId() ?? "",
        sender,
        type: event.getType(),
        // Shallow-clone so a plugin that mutates the handed-out content
        // can't corrupt the SDK's stored event (full-trust footgun).
        content: { ...event.getContent() },
        timestamp: event.getTs(),
        isOwn: sender === getOwnUserId(),
        isLive,
    };
}

/** Subscribe the client events and fan them out to plugin `events.on(...)`
 *  handlers. Payloads are plain + serializable (never live SDK objects),
 *  matching the §6 boundary. dispatchPluginEvent reads
 *  pluginRegistry.eventSubs at fire time, so late-registered subs are seen.
 *  Encrypted events are handed over once they decrypt (onClearRoomEvent).
 *  Returns an unsubscribe-all. */
function initEventBus(): () => void {
    const unsubs: Array<() => void> = [];

    unsubs.push(
        onClearRoomEvent((event, room, isLive) => {
            if (event.getType() === "m.reaction") {
                const rel = event.getContent()["m.relates_to"] as
                    { event_id?: unknown; key?: unknown } | undefined;
                const sender = event.getSender() ?? "";
                emit("reaction-added", {
                    roomId: room.roomId,
                    eventId: event.getId() ?? "",
                    sender,
                    targetEventId:
                        typeof rel?.event_id === "string" ? rel.event_id : null,
                    key: typeof rel?.key === "string" ? rel.key : null,
                    relatesTo: rel ?? null,
                    isOwn: sender === getOwnUserId(),
                    isLive,
                });
                return;
            }
            const types = rendererEventTypes(
                pluginRegistry.messageRenderers.map((e) => e.value),
            );
            if (!isPluginMessage(event, types)) return;
            const payload = timelinePayload(event, room, isLive);
            emit("message", payload);
            emit("timeline", { ...payload });
        }),
    );

    unsubs.push(
        onOwnEventSent((event, room) => {
            emit("message-sent", {
                roomId: room.roomId,
                eventId: event.getId() ?? "",
                type: event.getType(),
                content: { ...event.getContent() },
            });
        }),
    );

    unsubs.push(
        onMemberJoin((roomId, userId, displayName) =>
            emit("member-join", { roomId, userId, displayName }),
        ),
    );

    unsubs.push(
        onAnyTyping((roomId, userIds) => emit("typing", { roomId, userIds })),
    );

    unsubs.push(
        watchActiveRoom((roomId, previousRoomId) =>
            emit("room-enter", { roomId, previousRoomId }),
        ),
    );

    unsubs.push(onRoomUpdate(() => emit("room-update", {})));
    unsubs.push(onSyncPrepared(() => emit("sync", { state: "PREPARED" })));
    unsubs.push(
        onSyncReconnected(() => emit("sync", { state: "RECONNECTED" })),
    );

    return () => {
        for (const u of unsubs) {
            try {
                u();
            } catch {
                /* best-effort teardown */
            }
        }
    };
}

export function initPlugins(): () => void {
    // Wire the imperative UI seam item 8 owns: zam.ui.openPopover routes
    // through hostBridge.openPopover (hostApi.ts). Set once at boot.
    hostBridge.openPopover = openPluginPopover;
    // zam.ui.notify: a neutral toast.
    hostBridge.notify = showPluginNotify;

    // Custom event types a plugin renders join the timeline. Memoized on the
    // registry tick: the timeline filter asks once per event.
    let typesTick = -1;
    let types = new Set<string>();
    setPluginTimelineTypes(() => {
        if (typesTick !== pluginRegistry.tick) {
            typesTick = pluginRegistry.tick;
            types = rendererEventTypes(
                pluginRegistry.messageRenderers.map((e) => e.value),
            );
        }
        return types;
    });

    setOutgoingFileTransform({
        run: (file, ctx) =>
            applyFileTransforms(
                file,
                pluginRegistry.outgoingFileTransforms.map((e) => e.value),
                ctx,
            ),
        key: () =>
            pluginRegistry.outgoingFileTransforms
                .map((e) => e.entryId)
                .join(","),
    });

    // Fan client events out to plugin events.on(...) handlers (no-ops safely if
    // the client is not ready yet; the on* helpers guard internally).
    const disposeEventBus = initEventBus();

    const state = readState();
    setPluginRepos(state.repos);
    setGlobalAutoUpdateState(state.autoUpdate);
    for (const [id, entry] of Object.entries(state.plugins)) {
        if (typeof entry.autoUpdate === "boolean")
            setPluginAutoUpdateState(id, entry.autoUpdate);
    }

    // 1) Register built-ins (respect a persisted enable override).
    const toBoot: LoadablePlugin[] = [];
    for (const b of BUILTIN_PLUGINS) {
        const persisted = state.plugins[b.manifest.id];
        const enabled = persisted ? persisted.enabled : b.defaultEnabled;
        setInstalledPlugin({
            manifest: b.manifest,
            source: "builtin",
            enabled,
            error: null,
        });
        const l = builtinLoadable(b.manifest, b.module);
        loadables.set(b.manifest.id, l);
        if (enabled) toBoot.push(l);
    }

    // 2) Register persisted repo installs (item 4 populates these; forward-safe).
    const builtinIds = BUILTIN_PLUGINS.map((p) => p.manifest.id);
    for (const [id, entry] of Object.entries(state.plugins)) {
        if (builtinIds.includes(id)) continue;
        if (entry.source === "local" && entry.manifest) {
            setInstalledPlugin({
                manifest: entry.manifest,
                source: "local",
                enabled: entry.enabled,
                error: null,
            });
            const l = localLoadable(entry.manifest);
            loadables.set(id, l);
            if (entry.enabled) toBoot.push(l);
            continue;
        }
        if (entry.source === "hosted" && entry.manifest && entry.location) {
            // Only the web build has a server of its own to install from.
            if (!readsRuntimeConfig()) continue;
            setInstalledPlugin({
                manifest: entry.manifest,
                source: "hosted",
                enabled: entry.enabled,
                error: null,
                hostedUrl: hostedUrl(entry.location),
            });
            const l = hostedLoadable(entry.manifest);
            loadables.set(id, l);
            if (entry.enabled) toBoot.push(l);
            continue;
        }
        if (entry.source !== "repo" || !entry.manifest || !entry.repoRef)
            continue;
        // (Plugins whose id collides with a built-in id are skipped above:
        // shouldn't happen, but defense in depth against persisted corruption.)
        setInstalledPlugin({
            manifest: entry.manifest,
            source: "repo",
            enabled: entry.enabled,
            error: null,
            repoRef: entry.repoRef,
            sha: entry.sha,
            path: entry.path || `plugins/${id}`,
        });
        const l = repoLoadable(entry.manifest, entry.repoRef);
        loadables.set(id, l);
        if (entry.enabled) toBoot.push(l);
    }

    // 3) Boot-load enabled plugins (built-ins first, each error-isolated).
    //    Then bring the server's own plugins up to date.
    let stopped = false;
    void loader
        .bootLoad(toBoot)
        .then(() => syncHostedPlugins(() => stopped))
        .catch((e) => console.warn("[plugins] hosted plugins:", e));
    const stopRepoWatch = startLocalRepoWatch();

    // Disposer: unsubscribe the event bus + disable every loaded plugin.
    return () => {
        stopped = true;
        stopRepoWatch();
        disposeEventBus();
        for (const id of [...loadables.keys()]) {
            if (loader.isLoaded(id)) void loader.disable(id);
        }
    };
}

/** Install, update and remove the plugins the server's owner put in its plugins
 *  folder (SELF_HOSTING.md). They are on by default; a user's choice to turn one
 *  off is kept, also while the server doesn't have it. A copy the user installed
 *  from a repo or a folder wins over the server's. */
async function syncHostedPlugins(stopped: () => boolean): Promise<void> {
    if (stopped() || !readsRuntimeConfig()) return;

    // Zips whose every plugin is still stored here need no second read.
    const knownStamps: Record<string, string> = {};
    const incomplete = new Set<string>();
    for (const [id, e] of Object.entries(readState().plugins)) {
        if (e.source !== "hosted" || !e.manifest || !e.location) continue;
        if (e.stamp && (await getCachedBundle(id))?.code)
            knownStamps[e.location] = e.stamp;
        else incomplete.add(e.location);
    }
    for (const location of incomplete) delete knownStamps[location];

    const scan = await scanHostedPlugins({
        base: hostedBase(),
        appVersion: APP_VERSION,
        knownStamps,
    });
    if (!scan || stopped()) return;
    for (const { location, error } of scan.errors)
        console.warn(`[plugins] ${HOSTED_PLUGINS_PATH}${location}: ${error}`);

    // The user's own copy wins. Its zip is read again next time, so the
    // server's takes over once the user removes theirs.
    const taken = scan.plugins.filter((p) => {
        const existing = installedPlugins[p.manifest.id];
        return existing && existing.source !== "hosted";
    });
    const reread = new Set(taken.map((p) => p.location));
    for (const p of scan.plugins) {
        if (stopped()) return;
        if (taken.includes(p)) continue;
        if (reread.has(p.location)) delete p.stamp;
        try {
            await installHostedPlugin(p);
        } catch (e) {
            console.warn(`[plugin ${p.manifest.id}] install failed`, e);
        }
    }

    const found = new Set(scan.plugins.map((p) => p.manifest.id));
    for (const [id, e] of Object.entries(readState().plugins)) {
        if (stopped()) return;
        if (e.source !== "hosted" || !e.manifest || found.has(id)) continue;
        if (e.location && keepsHostedPlugin(scan, e.location)) continue;
        const enabled = readState().plugins[id]?.enabled ?? true;
        await uninstallRepoPlugin(id);
        const state = readState();
        state.plugins[id] = { enabled, source: "hosted" };
        writeState(state);
    }
}

async function installHostedPlugin(p: HostedPlugin): Promise<void> {
    const { manifest, code, location, stamp } = p;
    const id = manifest.id;
    const cached = await getCachedBundle(id);
    const before = readState().plugins[id];
    const changed =
        !installedPlugins[id] ||
        cached?.code !== code ||
        before?.location !== location ||
        JSON.stringify(before.manifest) !== JSON.stringify(manifest);
    if (changed) {
        if (p.assets) await putLocalPluginFiles(id, p.assets);
        else await deletePluginFiles(id);
        await putCachedBundle({
            pluginId: id,
            version: manifest.version,
            code,
            cachedAt: Date.now(),
        });
    }

    const state = readState();
    const enabled = state.plugins[id]?.enabled ?? true;
    state.plugins[id] = { enabled, source: "hosted", manifest, location };
    if (stamp) state.plugins[id].stamp = stamp;
    writeState(state);
    if (!changed) return;

    setInstalledPlugin({
        manifest,
        source: "hosted",
        enabled,
        error: null,
        hostedUrl: hostedUrl(location),
    });
    const l = hostedLoadable(manifest, code);
    loadables.set(id, l);
    if (loader.isLoaded(id)) await loader.disable(id);
    if (enabled) await loader.enable(l);
}

export async function enablePlugin(pluginId: string): Promise<boolean> {
    const l = loadables.get(pluginId);
    if (!l) return false;
    const ok = await loader.enable(l);
    if (ok) setEnabledFlag(pluginId, true);
    return ok;
}

export async function disablePlugin(pluginId: string): Promise<void> {
    await loader.disable(pluginId);
    setEnabledFlag(pluginId, false);
}

export function getUserRepos(): string[] {
    return readState().repos;
}

/** Persist + reactively add a user repo (already normalized by canAddRepo). */
export function addRepo(normalizedRef: string): void {
    const state = readState();
    if (!state.repos.includes(normalizedRef)) {
        state.repos = [...state.repos, normalizedRef];
        writeState(state);
    }
    addPluginRepo(normalizedRef);
}

/** Persist + reactively remove a user repo. */
export function removeRepo(normalizedRef: string): void {
    const state = readState();
    state.repos = state.repos.filter((r) => r !== normalizedRef);
    writeState(state);
    removePluginRepo(normalizedRef);
}

/** Install a repo plugin: resolve SHA, fetch + validate manifest at that SHA,
 *  cache the bundle (NO code runs — enable is a separate explicit action),
 *  record it disabled with the pinned SHA. Returns {ok:false,error} on any
 *  failure — never throws to the caller. */
export async function installRepoPlugin(
    repoRef: string,
    entry: PluginIndexEntry,
): Promise<{ ok: boolean; error?: string }> {
    try {
        const ref = normalizeRepoRef(repoRef);

        // Check install id before doing any fetches
        const builtinIds = BUILTIN_PLUGINS.map((p) => p.manifest.id);
        const installed: Record<
            string,
            {
                source: "builtin" | "repo" | "local" | "hosted";
                repoRef?: typeof ref;
            }
        > = {};
        for (const [id, record] of Object.entries(installedPlugins)) {
            let recordRef: ReturnType<typeof normalizeRepoRef> | undefined;
            try {
                recordRef = record.repoRef
                    ? normalizeRepoRef(record.repoRef)
                    : undefined;
            } catch {
                recordRef = undefined;
            }
            installed[id] = { source: record.source, repoRef: recordRef };
        }
        const idError = checkInstallId({
            entryId: entry.id,
            manifestId: entry.id, // will be checked again after manifest fetch
            repoRef: ref,
            builtinIds,
            installed,
        });
        if (idError) return { ok: false, error: idError };

        // Try to get synced SHA from account data
        let sha: string | null = null;
        try {
            const syncData = loadPluginSync();
            const syncPayload = syncData ? parseSyncPayload(syncData) : null;
            if (syncPayload) {
                const syncEntry = syncPayload.plugins[entry.id];
                if (
                    syncEntry &&
                    syncEntry.repoRef &&
                    repoKey(normalizeRepoRef(syncEntry.repoRef)) ===
                        repoKey(ref) &&
                    syncEntry.sha &&
                    isCommitSha(syncEntry.sha)
                ) {
                    sha = syncEntry.sha;
                }
            }
        } catch {
            // Ignore sync errors — fall back to resolving
        }

        // If no valid synced SHA, resolve the branch
        if (!sha) {
            sha = await resolveCommitSha(ref);
        }

        // Fetch manifest at the pinned SHA
        const manRes = await fetch(
            pinnedFileUrl(ref, sha, entry.path, "manifest.json"),
        );
        if (!manRes.ok)
            return { ok: false, error: `manifest fetch ${manRes.status}` };
        const manifest = parseManifest(await manRes.json());

        // Re-check id now that we have the actual manifest
        const manifestIdError = checkInstallId({
            entryId: entry.id,
            manifestId: manifest.id,
            repoRef: ref,
            builtinIds,
            installed,
        });
        if (manifestIdError) return { ok: false, error: manifestIdError };

        if (
            manifest.minAppVersion &&
            !satisfiesMinAppVersion(APP_VERSION, manifest.minAppVersion)
        ) {
            return {
                ok: false,
                error: `requires app ${manifest.minAppVersion}+`,
            };
        }

        // Fetch bundle at the same SHA
        const bundleRes = await fetch(
            pinnedFileUrl(ref, sha, entry.path, manifest.entry),
        );
        if (!bundleRes.ok)
            return { ok: false, error: `bundle fetch ${bundleRes.status}` };
        const code = await bundleRes.text();

        // Cache with SHA
        await putCachedBundle({
            pluginId: manifest.id,
            version: manifest.version,
            code,
            cachedAt: Date.now(),
            sha,
        });

        setInstalledPlugin({
            manifest,
            source: "repo",
            enabled: false,
            error: null,
            repoRef,
            sha,
            path: entry.path,
        });

        // Persist with SHA and path
        const s = readState();
        s.plugins[manifest.id] = {
            enabled: false,
            source: "repo",
            repoRef,
            manifest,
            sha,
            path: entry.path,
        };
        writeState(s);
        loadables.set(manifest.id, repoLoadable(manifest, repoRef));
        return { ok: true };
    } catch (e) {
        return { ok: false, error: (e as Error).message };
    }
}

/** Load (or reload) a plugin from a folder on this device, for plugin
 *  development. `files` are the folder's files by relative path. The copy is
 *  kept on the device, so the plugin boots without the folder; reloading
 *  replaces it and, if the plugin was running, restarts it with the new code.
 *  A first load records the plugin disabled, like a repo install. Pass
 *  `expectedId` on a reload so a folder that now holds a different plugin is
 *  refused. Never throws. */
export async function loadLocalPlugin(
    files: Map<string, Blob>,
    opts: { handle?: LocalFolderRef; expectedId?: string } = {},
): Promise<{ ok: boolean; id?: string; error?: string }> {
    try {
        const { manifest, code, assets } = await readLocalPlugin(files);
        const id = manifest.id;
        if (opts.expectedId && id !== opts.expectedId)
            return {
                ok: false,
                error: `That folder holds "${id}", not "${opts.expectedId}"`,
            };
        if (BUILTIN_PLUGINS.some((p) => p.manifest.id === id))
            return {
                ok: false,
                error: t("pluginPin.cannotInstallPluginWithIdIt", {
                    manifestId: id,
                }),
            };
        const existing = installedPlugins[id];
        if (existing && existing.source !== "local")
            return {
                ok: false,
                error: t("pluginPin.pluginIsAlreadyInstalledFromA", {
                    manifestId: id,
                }),
            };
        if (
            manifest.minAppVersion &&
            !satisfiesMinAppVersion(APP_VERSION, manifest.minAppVersion)
        )
            return {
                ok: false,
                error: `requires app ${manifest.minAppVersion}+`,
            };

        await putLocalPluginFiles(id, assets);
        await putCachedBundle({
            pluginId: id,
            version: manifest.version,
            code,
            cachedAt: Date.now(),
        });

        const wasLoaded = loader.isLoaded(id);
        const wasEnabled = wasLoaded || (existing?.enabled ?? false);
        setInstalledPlugin({
            manifest,
            source: "local",
            enabled: wasEnabled,
            error: null,
        });
        const s = readState();
        s.plugins[id] = { enabled: wasEnabled, source: "local", manifest };
        writeState(s);
        loadables.set(id, localLoadable(manifest));
        if (opts.handle) await saveLocalHandle(id, opts.handle);

        if (wasLoaded) await disablePlugin(id);
        if (wasEnabled) await enablePlugin(id);
        return { ok: true, id };
    } catch (e) {
        return { ok: false, error: (e as Error).message };
    }
}

/** Load whatever plugins a picked folder holds: the folder itself when it has a
 *  manifest.json, otherwise every plugin folder inside it (a repo). Each gets
 *  its own sub-folder handle, so Reload re-reads just that plugin. With
 *  `expectedId` (a reload re-picked by hand) only the plugin with that id is
 *  loaded. Never throws; `error` joins what failed, `ids` is what loaded. */
export async function loadLocalFolder(
    files: Map<string, Blob>,
    opts: {
        handle?: FileSystemDirectoryHandle;
        /** Tree URI of a folder picked in the Android app. */
        androidTree?: string;
        expectedId?: string;
    } = {},
): Promise<{ ok: boolean; ids: string[]; error?: string }> {
    const dirs = findPluginDirs(files);
    if (!dirs.length) {
        // Nothing found: let the plugin reader say what's missing.
        const res = await loadLocalPlugin(files, {
            expectedId: opts.expectedId,
        });
        return { ok: res.ok, ids: [], error: res.error };
    }
    const ids: string[] = [];
    const errors: string[] = [];
    for (const dir of dirs) {
        let handle: LocalFolderRef | undefined;
        if (opts.androidTree)
            handle = { androidTree: opts.androidTree, sub: dir };
        try {
            if (opts.handle) handle = await directoryUnder(opts.handle, dir);
        } catch {
            /* no handle: Reload asks for the folder again */
        }
        const res = await loadLocalPlugin(filesUnder(files, dir), {
            handle,
            expectedId: opts.expectedId,
        });
        const label = dir ? `${dir}: ` : "";
        if (res.ok && res.id) ids.push(res.id);
        else if (
            dirs.length === 1 ||
            !res.error?.startsWith("That folder holds")
        )
            errors.push(label + res.error);
    }
    if (opts.expectedId && !ids.length && !errors.length)
        errors.push(`No plugin "${opts.expectedId}" in that folder`);
    // A repo (not a single plugin): remember the root so the watcher finds
    // plugin folders added to it later.
    if (opts.handle && dirs[0] !== "") await saveRepoHandle(opts.handle);
    return {
        ok: ids.length > 0 && !errors.length,
        ids,
        error: errors.join("\n") || undefined,
    };
}

const REPO_WATCH_MS = 3000;

/** Poll the picked repo folders and load any plugin folder that appears in them.
 *  Only read permission is used (no prompts). A folder is looked at once per
 *  session: when its plugin is already installed, or when loading it succeeded
 *  or failed (a failure is retried only once its manifest.json changes). Removing
 *  a plugin therefore sticks until the app restarts. Returns the stop function. */
export function startLocalRepoWatch(): () => void {
    if (!canPickDirectory()) return () => {};
    const seen = new Set<string>(); // "<root>/<folder>", handled this session
    const failed = new Map<string, number>(); // key -> manifest mtime that failed
    let scanning = false;
    let stopped = false;

    async function scanRoot(root: FileSystemDirectoryHandle) {
        const perm = root as unknown as {
            queryPermission(o: { mode: "read" }): Promise<string>;
        };
        if ((await perm.queryPermission({ mode: "read" })) !== "granted")
            return;
        const subs: FileSystemDirectoryHandle[] = [];
        const entries = (
            root as unknown as {
                values(): AsyncIterable<FileSystemHandle>;
            }
        ).values();
        for await (const h of entries)
            if (h.kind === "directory")
                subs.push(h as FileSystemDirectoryHandle);

        for (const sub of subs) {
            const key = `${root.name}/${sub.name}`;
            if (seen.has(key)) continue;
            let manifest: File;
            try {
                manifest = await (
                    await sub.getFileHandle("manifest.json")
                ).getFile();
            } catch {
                continue; // not a plugin folder
            }
            const stamp = manifest.lastModified;
            if (failed.get(key) === stamp) continue;
            let id: string;
            try {
                id = parseManifest(JSON.parse(await manifest.text())).id;
            } catch {
                failed.set(key, stamp);
                continue;
            }
            if (installedPlugins[id]) {
                seen.add(key);
                continue;
            }
            const res = await loadLocalPlugin(await filesFromDirectory(sub), {
                handle: sub,
            });
            if (res.ok) seen.add(key);
            else failed.set(key, stamp);
        }
    }

    async function tick() {
        if (document.hidden || scanning || stopped) return;
        scanning = true;
        try {
            for (const root of await listRepoHandles()) {
                try {
                    await scanRoot(root);
                } catch (e) {
                    // Folder moved or deleted: forget it. Other errors may be
                    // transient, so keep the handle.
                    if ((e as Error).name === "NotFoundError")
                        await deleteRepoHandle(root.name);
                }
            }
        } finally {
            scanning = false;
        }
    }

    const timer = setInterval(() => void tick(), REPO_WATCH_MS);
    return () => {
        stopped = true;
        clearInterval(timer);
    };
}

/** Re-read a local plugin from the folder it was loaded from. `needsPick` means
 *  the browser can't (or may no longer) read that folder without the user
 *  choosing it again. */
export async function reloadLocalPlugin(
    pluginId: string,
): Promise<{ ok: boolean; error?: string; needsPick?: boolean }> {
    const handle = await getLocalHandle(pluginId);
    if (handle && isAndroidFolderRef(handle)) {
        let files: Map<string, Blob>;
        try {
            files = filesUnder(
                await readAndroidFolder(handle.androidTree),
                handle.sub,
            );
        } catch {
            return { ok: false, needsPick: true }; // moved, deleted or revoked
        }
        return loadLocalPlugin(files, { handle, expectedId: pluginId });
    }
    if (!handle || !(await ensureReadable(handle)))
        return { ok: false, needsPick: true };
    let files: Map<string, Blob>;
    try {
        files = await filesFromDirectory(handle);
    } catch {
        return { ok: false, needsPick: true }; // moved or deleted
    }
    return loadLocalPlugin(files, { handle, expectedId: pluginId });
}

/** Uninstall a repo, local or hosted plugin: disable it, drop its loadable + cached
 *  bundle, remove its installed record, and delete its persisted entry. */
export async function uninstallRepoPlugin(pluginId: string): Promise<void> {
    if (loader.isLoaded(pluginId)) await loader.disable(pluginId);
    loadables.delete(pluginId);
    await deleteCachedBundle(pluginId);
    await deletePluginFiles(pluginId);
    await deleteLocalHandle(pluginId);
    removePluginNative(pluginId);
    removeInstalledPlugin(pluginId);
    setPluginNeedsUpdate(pluginId, false);
    const state = readState();
    delete state.plugins[pluginId];
    writeState(state);
}

/** Kill switch (spec §3.4): disable every currently-enabled plugin. */
export async function disableAllPlugins(): Promise<void> {
    for (const id of enabledPluginIds()) {
        await disablePlugin(id);
    }
}

// --- sync + update orchestration ---

/** Build the local plugin snapshot from persisted state + live settings. */
function localSnapshot(): LocalSyncSnapshot {
    const state = readState();
    const plugins: LocalSyncSnapshot["plugins"] = {};
    for (const [id, record] of Object.entries(installedPlugins)) {
        // A folder on this device can't be installed from elsewhere, and the
        // server's own plugins come from the server.
        if (record.source === "local" || record.source === "hosted") continue;
        const persisted = state.plugins[id];
        const schema = record.manifest.settings;
        const settings = schema ? readPluginSettings(id, schema) : undefined;
        plugins[id] = {
            enabled: record.enabled,
            source: record.source,
            version: record.manifest.version,
            repoRef: record.repoRef,
            autoUpdate: persisted?.autoUpdate,
            settings,
            sha: persisted?.sha,
        };
    }
    return { repos: state.repos, autoUpdate: state.autoUpdate, plugins };
}

/** Push the local plugin set + settings to account data. Never throws. */
export async function pushPluginSync(): Promise<{
    ok: boolean;
    error?: string;
}> {
    try {
        await persistPluginSync(buildSyncPayload(localSnapshot()));
        return { ok: true };
    } catch (e) {
        return { ok: false, error: (e as Error).message };
    }
}

/** Read remote account data and diff it against local state. Runs NO plugin
 *  code and mutates nothing — the summary drives the consent UI; applyPull does
 *  the work only after explicit confirmation. */
export async function getPullSummary(): Promise<{
    ok: boolean;
    summary?: PullSummary;
    payload?: PluginSyncPayload;
    error?: string;
}> {
    try {
        const raw = loadPluginSync();
        if (!raw)
            return {
                ok: false,
                error: t("pluginBoot.noPluginSyncDataOnYour"),
            };
        const payload = parseSyncPayload(raw);
        if (!payload)
            return {
                ok: false,
                error: t("pluginBoot.theSyncDataOnYourAccount"),
            };
        return {
            ok: true,
            summary: summarizePull(payload, localSnapshot()),
            payload,
        };
    } catch (e) {
        return { ok: false, error: (e as Error).message };
    }
}

/** Find a plugin's index entry in its repo, at `sha` when given (the synced
 *  commit) or else at the branch head. */
async function findRepoIndexEntry(
    repoRef: string,
    pluginId: string,
    sha?: string,
): Promise<PluginIndexEntry | null> {
    const ref = normalizeRepoRef(repoRef);
    const at = sha && isCommitSha(sha) ? sha : await resolveCommitSha(ref);
    const res = await fetch(pinnedFileUrl(ref, at, "index.json"));
    if (!res.ok) throw new Error(`index fetch ${res.status}`);
    return (
        parseIndex(await res.json()).plugins.find((e) => e.id === pluginId) ??
        null
    );
}

/** Apply a pulled payload: add repos, install repo plugins that are on the
 *  other device but not this one (pinned to the synced commit), then
 *  enable/disable + reset settings, and set the global auto-update flag.
 *  Only runs after the user confirmed the pull summary, which lists every
 *  plugin it will install, so no third-party code is fetched unannounced.
 *  Returns the ids that couldn't be installed. */
export async function applyPull(
    payload: PluginSyncPayload,
): Promise<{ failed: { id: string; error: string }[] }> {
    const failed: { id: string; error: string }[] = [];
    for (const ref of payload.repos) addRepo(ref);
    setGlobalAutoUpdate(payload.autoUpdate);
    for (const [id, entry] of Object.entries(payload.plugins)) {
        if (!installedPlugins[id] && entry.source === "repo" && entry.repoRef) {
            try {
                const indexEntry = await findRepoIndexEntry(
                    entry.repoRef,
                    id,
                    entry.sha,
                );
                if (!indexEntry) throw new Error("not found in repo index");
                const res = await installRepoPlugin(entry.repoRef, indexEntry);
                if (!res.ok) throw new Error(res.error ?? "install failed");
            } catch (e) {
                failed.push({ id, error: (e as Error).message });
                continue;
            }
        }
        const record = installedPlugins[id];
        if (!record) continue; // nothing to install it from (listed in summary)
        // Reset settings first so a plugin re-enabled below reads the pulled values.
        if (entry.settings && record.manifest.settings) {
            writePluginSettings(id, record.manifest.settings, entry.settings);
        }
        if (typeof entry.autoUpdate === "boolean")
            setPluginAutoUpdate(id, entry.autoUpdate);
        if (entry.enabled && !record.enabled) await enablePlugin(id);
        else if (!entry.enabled && record.enabled) await disablePlugin(id);
    }
    return { failed };
}

/** Given the latest versions seen in Browse indexes (keyed by repoKey), publish
 *  the update badges and auto-update any plugin whose effective policy allows it. */
export async function applyUpdateCheck(
    latestByRepo: Record<string, Record<string, string>>,
): Promise<void> {
    const installed: InstalledForUpdate[] = Object.values(installedPlugins).map(
        (r) => ({
            id: r.manifest.id,
            version: r.manifest.version,
            source: r.source,
            repoRef: r.repoRef ? normalizeRepoRef(r.repoRef) : undefined,
        }),
    );
    const status = computeUpdateStatus(installed, latestByRepo);
    const available: Record<string, string> = {};
    for (const s of status) if (s.hasUpdate) available[s.id] = s.latestVersion;
    setUpdateAvailable(available);

    const auto = pluginsToAutoUpdate(
        status,
        pluginPrefs.autoUpdate,
        pluginPrefs.perPlugin,
    );
    for (const id of auto) {
        const res = await updateRepoPlugin(id);
        // Surface a failed auto-update on the plugin's row; it keeps running
        // its pinned code.
        if (!res.ok)
            markPluginError(
                id,
                t("pluginBoot.autoUpdateFailed", {
                    value: res.error ?? "unknown",
                }),
            );
    }
}

/** Pull the newest bundle for an installed repo plugin: resolve SHA, fetch index
 *  + manifest + bundle at that SHA, re-cache, update the installed record with
 *  the new SHA, and reload if enabled. Preserves the enabled state (unlike
 *  install, which records disabled). */
export async function updateRepoPlugin(
    pluginId: string,
): Promise<{ ok: boolean; error?: string }> {
    try {
        const state = readState();
        const persisted = state.plugins[pluginId];
        if (!persisted || persisted.source !== "repo" || !persisted.repoRef)
            return { ok: false, error: "not an installed repo plugin" };
        const ref = normalizeRepoRef(persisted.repoRef);

        // Resolve SHA FIRST
        const sha = await resolveCommitSha(ref);

        // Fetch index.json at the resolved SHA to find the entry
        const indexRes = await fetch(pinnedFileUrl(ref, sha, "index.json"));
        if (!indexRes.ok)
            return { ok: false, error: `index fetch ${indexRes.status}` };
        // parseIndex drops entries with an unsafe path; the index at THIS
        // commit decides where the plugin lives now.
        const entry = parseIndex(await indexRes.json()).plugins.find(
            (e) => e.id === pluginId,
        );
        if (!entry)
            return {
                ok: false,
                error: `plugin ${pluginId} not found in repo index`,
            };
        const pluginPath = entry.path;

        // Fetch manifest at the pinned SHA
        const manRes = await fetch(
            pinnedFileUrl(ref, sha, pluginPath, "manifest.json"),
        );
        if (!manRes.ok)
            return { ok: false, error: `manifest fetch ${manRes.status}` };
        const manifest = parseManifest(await manRes.json());

        // Manifest id must match the plugin id
        if (manifest.id !== pluginId) {
            return {
                ok: false,
                error: `manifest id mismatch: expected ${pluginId}, got ${manifest.id}`,
            };
        }

        if (
            manifest.minAppVersion &&
            !satisfiesMinAppVersion(APP_VERSION, manifest.minAppVersion)
        )
            return {
                ok: false,
                error: `requires app ${manifest.minAppVersion}+`,
            };

        // Fetch bundle at the same SHA
        const bundleRes = await fetch(
            pinnedFileUrl(ref, sha, pluginPath, manifest.entry),
        );
        if (!bundleRes.ok)
            return { ok: false, error: `bundle fetch ${bundleRes.status}` };
        const code = await bundleRes.text();

        // Cache with SHA
        await putCachedBundle({
            pluginId: manifest.id,
            version: manifest.version,
            code,
            cachedAt: Date.now(),
            sha,
        });

        const wasLoaded = loader.isLoaded(pluginId);
        // A plugin the user enabled but that could not load (e.g. "needs
        // update") comes up once the update gives it a pinned bundle.
        const wasEnabled = wasLoaded || persisted.enabled;

        // Update record + persist with new SHA and path, preserving enabled state.
        setInstalledPlugin({
            manifest,
            source: "repo",
            enabled: wasEnabled,
            error: null,
            repoRef: persisted.repoRef,
            sha,
            path: pluginPath,
        });
        persisted.manifest = manifest;
        persisted.sha = sha;
        persisted.path = pluginPath;
        writeState(state);

        loadables.set(manifest.id, repoLoadable(manifest, persisted.repoRef));

        // Clear needs-update on success
        setPluginNeedsUpdate(pluginId, false);

        if (wasLoaded) await disablePlugin(pluginId);
        if (wasEnabled) await enablePlugin(pluginId);
        return { ok: true };
    } catch (e) {
        return { ok: false, error: (e as Error).message };
    }
}

<script lang="ts">
    import { t } from "$lib/i18n";
    import { onMount } from "svelte";
    import {
        installedPlugins,
        pluginRegistry,
        pluginRepos,
        pluginPrefs,
        pluginUpdates,
        pluginNeedsUpdate,
        markPluginError,
    } from "$lib/stores/plugins.svelte";
    import {
        enablePlugin,
        disablePlugin,
        addRepo,
        removeRepo,
        installRepoPlugin,
        uninstallRepoPlugin,
        loadLocalFolder,
        reloadLocalPlugin,
        disableAllPlugins,
        pushPluginSync,
        getPullSummary,
        applyPull,
        applyUpdateCheck,
        updateRepoPlugin,
        setGlobalAutoUpdate,
        setPluginAutoUpdate,
    } from "$lib/plugins/pluginBoot";
    import {
        OFFICIAL_REPO,
        mergeRepoList,
        canAddRepo,
        sortInstalledPlugins,
    } from "$lib/plugins/repoList";
    import {
        normalizeRepoRef,
        repoKey,
        type PluginIndexEntry,
        type ThemeIndexEntry,
        type WidgetIndexEntry,
    } from "$lib/plugins/repo";
    import { fetchRepoIndex } from "$lib/plugins/repoIndex";
    import { installRepoWidget } from "$lib/plugins/widgetRepo";
    import {
        findRepoThemePreset,
        installRepoTheme,
        updateRepoTheme,
    } from "$lib/plugins/themeRepo";
    import { compareVersions } from "$lib/plugins/semver";
    import {
        settingsState,
        setActivePreset,
        deleteCustomPreset,
    } from "$lib/stores/settings.svelte";
    import { resolveEffectiveColors } from "$lib/utils/themePalette";
    import { listWidgetTargetRooms } from "$lib/matrix/widgetHost";
    import { matrixErrorMessage } from "$lib/utils/knock";
    import { showErrorToast, showToast } from "$lib/stores/toasts.svelte";
    import {
        failedPullSubset,
        type PullSummary,
        type PluginSyncPayload,
    } from "$lib/plugins/pluginSync";
    import {
        filesFromDirectory,
        filesFromList,
    } from "$lib/plugins/localPlugin";
    import { canPickDirectory, pickDirectory } from "$lib/plugins/localHandles";
    import {
        canPickAndroidFolder,
        pickAndroidFolder,
    } from "$lib/plugins/androidFolder";
    import ToggleSwitch from "$lib/components/ui/ToggleSwitch.svelte";
    import {
        Settings,
        Trash2,
        RefreshCw,
        Power,
        TriangleAlert,
    } from "lucide-svelte";
    import PluginSettingsForm from "$lib/components/settings/PluginSettingsForm.svelte";
    import {
        interfaceState,
        openSubPage,
        clearSubPageIfOwner,
    } from "$lib/stores/interface.svelte";
    import { untrack } from "svelte";

    let { navSignal = 0 }: { navSignal?: number } = $props();

    // Installed list — reactively sorted, re-renders on tick
    const installedList = $derived(
        (void pluginRegistry.tick,
        sortInstalledPlugins(
            Object.values(installedPlugins).map((r) => ({
                id: r.manifest.id,
                name: r.manifest.name,
                version: r.manifest.version,
                author: r.manifest.author,
                source: r.source,
                enabled: r.enabled,
                error: r.error,
                repoRef: r.repoRef,
                sha: r.sha,
            })),
        )),
    );

    // Repos list — official first, user repos after
    const repoList = $derived(mergeRepoList(pluginRepos.refs));

    // Per-plugin busy state for enable/disable
    let busy = $state<Record<string, boolean>>({});

    // The plugin whose settings form is open in place (null = manager list).
    let settingsForPluginId = $state<string | null>(null);

    // Stable identity: it is the sub-page ownership token, so it must not be
    // recreated per render. Resets local state only (it runs from the store's own
    // close/supersede paths, so reaching back into the store here is wrong).
    function closeSettingsForm() {
        settingsForPluginId = null;
    }

    // Sync sub-view state
    let syncView = $state(false);
    let syncBusy = $state(false);
    let syncMessage = $state("");
    let syncError = $state("");
    let pullSummary = $state<PullSummary | null>(null);
    let pullPayload = $state<PluginSyncPayload | null>(null);
    let failedPullPayload = $state<PluginSyncPayload | null>(null);

    function openSync() {
        syncView = true;
        syncMessage = "";
        syncError = "";
        pullSummary = null;
        pullPayload = null;
        failedPullPayload = null;
    }
    function closeSync() {
        syncView = false;
        pullSummary = null;
        pullPayload = null;
        failedPullPayload = null;
    }

    // Reselecting the "Plugins" tab (or navigating to it) bumps `navSignal` in
    // AppSettings. Without a remount, re-assigning the already-active tab is a
    // no-op, so a plugin's settings form / the sync sub-view would stay open.
    // Snap back to the manager list whenever the signal changes. This reads ONLY
    // `navSignal`; its writes (settingsForPluginId, syncView, pull*) don't feed
    // back into navSignal, so it cannot self-retrigger. On the initial mount the
    // list is already showing, so the reset is a harmless no-op.
    $effect(() => {
        void navSignal;
        closeSettingsForm();
        closeSync();
    });

    async function doPush() {
        syncBusy = true;
        syncError = "";
        syncMessage = "";
        failedPullPayload = null;
        const res = await pushPluginSync();
        syncBusy = false;
        if (res.ok)
            syncMessage = t("pluginsSettings.pushedYourPluginSetToYour");
        else syncError = res.error ?? t("pluginsSettings.pushFailed");
    }

    async function doPullPreview() {
        syncBusy = true;
        syncError = "";
        syncMessage = "";
        pullSummary = null;
        pullPayload = null;
        failedPullPayload = null;
        const res = await getPullSummary();
        syncBusy = false;
        if (res.ok && res.summary && res.payload) {
            pullSummary = res.summary;
            pullPayload = res.payload;
        } else {
            syncError = res.error ?? t("pluginsSettings.pullFailed");
        }
    }

    async function runApplyPull(payload: PluginSyncPayload) {
        syncBusy = true;
        syncError = "";
        try {
            const { failed } = await applyPull(payload);
            pullSummary = null;
            pullPayload = null;
            syncMessage = t("pluginsSettings.appliedTheSyncedPluginSet");
            if (failed.length) {
                failedPullPayload = failedPullSubset(
                    payload,
                    failed.map((f) => f.id),
                );
                syncError = t("pluginsSettings.couldNotInstall", {
                    join: failed.map((f) => `${f.id} (${f.error})`).join(", "),
                });
            } else {
                failedPullPayload = null;
            }
        } finally {
            syncBusy = false;
        }
    }

    function doApplyPull() {
        if (pullPayload) void runApplyPull(pullPayload);
    }

    function retryFailedPull() {
        if (failedPullPayload) void runApplyPull(failedPullPayload);
    }

    // Global auto-update toggle
    async function toggleAutoUpdate(next: boolean) {
        setGlobalAutoUpdate(next);
    }

    // Per-plugin override select value: "default" | "on" | "off"
    function overrideValue(id: string): "default" | "on" | "off" {
        const v = pluginPrefs.perPlugin[id];
        return v === undefined ? "default" : v ? "on" : "off";
    }
    function setOverride(id: string, val: string) {
        setPluginAutoUpdate(id, val === "default" ? undefined : val === "on");
    }

    // Update a single repo plugin now
    let updateBusy = $state<Record<string, boolean>>({});
    let updateError = $state<Record<string, string>>({});
    async function doUpdate(id: string) {
        updateBusy[id] = true;
        delete updateError[id];
        markPluginError(id, null);
        const res = await updateRepoPlugin(id);
        if (!res.ok) {
            updateError[id] = res.error ?? t("pluginsSettings.updateFailed");
        } else {
            refreshUpdates();
        }
        updateBusy[id] = false;
    }

    function retryPluginError(p: (typeof installedList)[number]) {
        if (
            p.source === "repo" &&
            (pluginUpdates.available[p.id] || pluginNeedsUpdate[p.id] || !p.sha)
        ) {
            void doUpdate(p.id);
        } else {
            void toggle(p.id, true);
        }
    }

    // On DESKTOP only, register the form's close with the central dismiss stack so
    // Escape / back pops the form before the settings dialog. On mobile, AppSettings
    // already owns the sub-page slot for the plugins drill-down; claiming it here
    // would supersede AppSettings' handler and unmount this whole tab, so we skip it
    // (Escape on mobile returns straight to the settings category list — acceptable).
    // Mirrors AppSettings' untrack + clearSubPageIfOwner pattern to avoid
    // effect_update_depth_exceeded.
    $effect(() => {
        if (!settingsForPluginId || interfaceState.isMobile) return;
        untrack(() => openSubPage(closeSettingsForm));
        return () => clearSubPageIfOwner(closeSettingsForm);
    });

    async function toggle(id: string, next: boolean) {
        busy[id] = true;
        try {
            if (next) {
                await enablePlugin(id);
            } else {
                await disablePlugin(id);
            }
        } finally {
            busy[id] = false;
        }
    }

    // Remove is irreversible, so the trash button only arms an inline
    // Cancel/Remove step (audit UX-10); the second click uninstalls.
    let removePending = $state<string | null>(null);
    let removeError = $state<Record<string, string>>({});
    async function remove(id: string) {
        removePending = null;
        busy[id] = true;
        delete removeError[id];
        try {
            await uninstallRepoPlugin(id);
        } catch (err) {
            removeError[id] =
                err instanceof Error && err.message
                    ? t("pluginsSettings.couldnTRemovePlugin", {
                          message: err.message,
                      })
                    : t("pluginsSettings.couldnTRemovePlugin2");
        } finally {
            busy[id] = false;
        }
    }

    // Local-folder plugins (development)
    let localError = $state("");
    let localBusy = $state<string | null>(null); // plugin id, or "" while picking
    let folderInput: HTMLInputElement | undefined = $state();
    // The plugin a folder pick is for (a reload), or undefined for a new load.
    let pickFor: string | undefined;

    async function loadFolder(
        files: Map<string, Blob>,
        handle?: FileSystemDirectoryHandle,
        androidTree?: string,
    ) {
        const res = await loadLocalFolder(files, {
            handle,
            androidTree,
            expectedId: pickFor,
        });
        if (res.error) localError = res.error;
    }

    /** Ask for the plugin's folder (or a repo folder holding several). Where the browser can keep a handle to it,
     *  later reloads need no picking. */
    async function chooseFolder(forId?: string) {
        localError = "";
        pickFor = forId;
        if (canPickAndroidFolder()) {
            localBusy = forId ?? "";
            try {
                const picked = await pickAndroidFolder();
                if (picked)
                    await loadFolder(picked.files, undefined, picked.uri);
            } catch (e) {
                localError = (e as Error).message;
            } finally {
                localBusy = null;
            }
            return;
        }
        if (!canPickDirectory()) {
            folderInput?.click();
            return;
        }
        localBusy = forId ?? "";
        try {
            const handle = await pickDirectory();
            await loadFolder(await filesFromDirectory(handle), handle);
        } catch (e) {
            if ((e as Error).name !== "AbortError")
                localError = (e as Error).message;
        } finally {
            localBusy = null;
        }
    }

    async function onFolderInput(
        e: Event & { currentTarget: HTMLInputElement },
    ) {
        const input = e.currentTarget;
        const list = input.files;
        if (list?.length) {
            localBusy = pickFor ?? "";
            try {
                await loadFolder(filesFromList(list));
            } finally {
                localBusy = null;
            }
        }
        input.value = ""; // picking the same folder again must still fire
    }

    async function reloadLocal(id: string) {
        localError = "";
        localBusy = id;
        try {
            const res = await reloadLocalPlugin(id);
            if (res.needsPick) {
                localBusy = null;
                await chooseFolder(id);
            } else if (!res.ok) {
                localError = res.error ?? t("pluginsSettings.installFailed");
            }
        } finally {
            localBusy = null;
        }
    }

    // Repos add
    let repoInput = $state("");
    let repoError = $state("");

    function submitAddRepo() {
        const res = canAddRepo(
            pluginRepos.refs,
            repoInput,
            import.meta.env.DEV,
        );
        if (!res.ok) {
            repoError = res.reason ?? t("pluginsSettings.cannotAddThisRepo");
            return;
        }
        addRepo(res.normalized!);
        repoError = "";
        repoInput = "";
        void loadRepo(res.normalized!).then(refreshUpdates);
    }

    // Browse state per repo
    type BrowseState = {
        loading: boolean;
        entries: PluginIndexEntry[];
        widgets: WidgetIndexEntry[];
        themes: ThemeIndexEntry[];
        error: string | null;
    };
    let browse = $state<Record<string, BrowseState>>({});

    // Browse tabs: plugins, colour themes and room widgets, one list per repo.
    type BrowseTab = "plugins" | "themes" | "widgets";
    const BROWSE_TABS: BrowseTab[] = ["plugins", "themes", "widgets"];
    let browseTab = $state<BrowseTab>("plugins");

    /** The plugins a repo publishes (every index plugin entry is a plugin). */
    function repoPlugins(ref: string): PluginIndexEntry[] {
        return browse[ref]?.entries ?? [];
    }

    // Joined rooms the user can add widgets to. Recomputed when the tab opens.
    const targetRooms = $derived.by(() => {
        void browseTab;
        return listWidgetTargetRooms();
    });
    // Chosen room per widget row, keyed by `${repoRef}|${widgetId}`.
    let widgetTarget = $state<Record<string, string>>({});
    let widgetBusy = $state<Record<string, boolean>>({});

    async function addRepoWidget(
        repoRef: string,
        entry: WidgetIndexEntry,
        key: string,
        roomIdOverride?: string,
    ) {
        const roomId = roomIdOverride ?? widgetTarget[key];
        if (!roomId || widgetBusy[key]) return;
        widgetBusy[key] = true;
        try {
            await installRepoWidget(repoRef, entry.id, roomId);
            showToast(t("pluginsSettings.widgetAdded", { name: entry.name }), {
                tone: "accent",
            });
        } catch (err) {
            showErrorToast(
                matrixErrorMessage(err, t("pluginsSettings.widgetAddFailed")),
                {
                    label: t("common.retry"),
                    run: () => void addRepoWidget(repoRef, entry, key, roomId),
                },
            );
        } finally {
            widgetBusy[key] = false;
        }
    }

    // Repo themes: install, apply and update (see plugins/themeRepo.ts).
    let themeBusy = $state<Record<string, boolean>>({});

    async function addRepoTheme(
        repoRef: string,
        entry: ThemeIndexEntry,
        key: string,
    ) {
        if (themeBusy[key]) return;
        themeBusy[key] = true;
        try {
            const applied = await installRepoTheme(repoRef, entry);
            showToast(t("themeCode.applied", { name: applied.name }), {
                tone: "accent",
                action: {
                    label: t("themeCode.undo"),
                    run: () => {
                        if (!applied.reuse) deleteCustomPreset(applied.name);
                        setActivePreset(applied.prevActive);
                    },
                },
            });
        } catch (err) {
            showErrorToast(
                matrixErrorMessage(err, t("pluginsSettings.installFailed")),
                {
                    label: t("common.retry"),
                    run: () => void addRepoTheme(repoRef, entry, key),
                },
            );
        } finally {
            themeBusy[key] = false;
        }
    }

    async function refreshRepoTheme(
        presetName: string,
        repoRef: string,
        entry: ThemeIndexEntry,
        key: string,
    ) {
        if (themeBusy[key]) return;
        themeBusy[key] = true;
        try {
            await updateRepoTheme(presetName, repoRef, entry);
            showToast(
                t("themeRepo.updated", {
                    name: presetName,
                    version: entry.version,
                }),
                { tone: "accent" },
            );
        } catch (err) {
            showErrorToast(
                matrixErrorMessage(err, t("pluginsSettings.updateFailed")),
                {
                    label: t("common.retry"),
                    run: () =>
                        void refreshRepoTheme(presetName, repoRef, entry, key),
                },
            );
        } finally {
            themeBusy[key] = false;
        }
    }

    async function loadRepo(ref: string) {
        browse[ref] = {
            loading: true,
            entries: [],
            widgets: [],
            themes: [],
            error: null,
        };
        try {
            const index = await fetchRepoIndex(ref);
            browse[ref] = {
                loading: false,
                entries: index.plugins,
                widgets: index.widgets,
                themes: index.themes,
                error: null,
            };
        } catch (e) {
            browse[ref] = {
                loading: false,
                entries: [],
                widgets: [],
                themes: [],
                error: (e as Error).message,
            };
        }
    }

    // Initial Browse fetch on mount
    onMount(() => {
        (async () => {
            await Promise.all(
                mergeRepoList(pluginRepos.refs).map((r) => loadRepo(r.ref)),
            );
            refreshUpdates();
        })();
    });

    /** `owner/repo` for the installed row; the raw ref if it doesn't parse. */
    function repoLabel(ref: string): string {
        try {
            const r = normalizeRepoRef(ref);
            return `${r.owner}/${r.repo}`;
        } catch {
            return ref;
        }
    }

    function refreshUpdates() {
        const latestByRepo: Record<string, Record<string, string>> = {};
        for (const [ref, state] of Object.entries(browse)) {
            const key = repoKey(ref);
            if (!latestByRepo[key]) latestByRepo[key] = {};
            for (const entry of state.entries) {
                latestByRepo[key][entry.id] = entry.version;
            }
        }
        void applyUpdateCheck(latestByRepo);
    }

    // Install a repo plugin
    let installError = $state("");
    let installBusy = $state<string | null>(null);
    let failedInstall = $state<{
        ref: string;
        entry: PluginIndexEntry;
    } | null>(null);

    async function install(ref: string, entry: PluginIndexEntry) {
        if (installBusy !== null) return;
        installBusy = `${ref}|${entry.id}`;
        installError = "";
        failedInstall = null;
        try {
            const res = await installRepoPlugin(ref, entry);
            if (!res.ok) {
                installError = res.error ?? t("pluginsSettings.installFailed");
                failedInstall = { ref, entry };
            } else {
                // Clicking Install is the consent to run it: users kept
                // expecting an installed plugin to be on. Sync pulls install
                // through installRepoPlugin directly and keep their own flag.
                // A failed start shows on the row, as with the toggle.
                await enablePlugin(entry.id);
            }
        } finally {
            installBusy = null;
        }
    }

    // Disable all plugins
    async function disableAll() {
        await disableAllPlugins();
    }
</script>

{#if settingsForPluginId}
    <PluginSettingsForm
        pluginId={settingsForPluginId}
        onBack={closeSettingsForm}
    />
{:else if syncView}
    <div class="space-y-4">
        <button
            type="button"
            onclick={closeSync}
            class="text-sm text-zam-textMuted hover:text-zam-textPrimary"
        >
            {t("pluginsSettings.back")}
        </button>
        <p class="text-xs text-zam-textMuted">
            {t("pluginsSettings.syncYourEnabledPluginsSettingsTo")}
        </p>
        <div class="flex gap-2">
            <button
                type="button"
                onclick={doPush}
                disabled={syncBusy}
                class="flex-1 px-3 py-2 rounded text-sm font-semibold bg-zam-accent hover:bg-zam-accentHover text-white transition-colors disabled:opacity-50"
            >
                {t("pluginsSettings.pushToAccount")}
            </button>
            <button
                type="button"
                onclick={doPullPreview}
                disabled={syncBusy}
                class="flex-1 px-3 py-2 rounded text-sm font-semibold bg-zam-backgroundTertiary hover:bg-zam-messageHover text-zam-textPrimary transition-colors disabled:opacity-50"
            >
                {t("pluginsSettings.pullFromAccount")}
            </button>
        </div>
        {#if syncMessage}
            <p class="text-sm text-zam-textSecondary">{syncMessage}</p>
        {/if}
        {#if syncError}
            <div class="flex items-start gap-2" role="alert">
                <p class="text-sm text-zam-danger flex-1 min-w-0">
                    {syncError}
                </p>
                {#if failedPullPayload}
                    <button
                        type="button"
                        onclick={retryFailedPull}
                        disabled={syncBusy}
                        class="shrink-0 text-xs font-medium text-zam-accent hover:underline disabled:opacity-50"
                    >
                        {t("common.retry")}
                    </button>
                {/if}
            </div>
        {/if}
        {#if pullSummary}
            <div
                class="p-3 rounded bg-zam-backgroundTertiary space-y-2 text-sm"
            >
                <p class="font-semibold text-zam-textPrimary">
                    {t("pluginsSettings.thisPullWill")}
                </p>
                {#if pullSummary.reposToAdd.length}
                    <p class="text-zam-textSecondary">
                        {t("pluginsSettings.addRepos", {
                            join: pullSummary.reposToAdd.join(", "),
                        })}
                    </p>
                {/if}
                {#if pullSummary.toInstall.length}
                    <p class="text-zam-textSecondary">
                        {t("pluginsSettings.installFromRepos", {
                            join: pullSummary.toInstall
                                .map((p) => `${p.id} (${p.repoRef})`)
                                .join(", "),
                        })}
                    </p>
                {/if}
                {#if pullSummary.toEnable.length}
                    <p class="text-zam-textSecondary">
                        {t("pluginsSettings.enable", {
                            join: pullSummary.toEnable.join(", "),
                        })}
                    </p>
                {/if}
                {#if pullSummary.toDisable.length}
                    <p class="text-zam-textSecondary">
                        {t("pluginsSettings.disable", {
                            join: pullSummary.toDisable.join(", "),
                        })}
                    </p>
                {/if}
                {#if pullSummary.settingsChanges.length}
                    <p class="text-zam-textSecondary">
                        {t("pluginsSettings.updateSettingsFor", {
                            join: pullSummary.settingsChanges.join(", "),
                        })}
                    </p>
                {/if}
                {#if pullSummary.autoUpdateChange !== null}
                    <p class="text-zam-textSecondary">
                        {t("pluginsSettings.setAutoUpdate", {
                            value: pullSummary.autoUpdateChange ? "on" : "off",
                        })}
                    </p>
                {/if}
                {#if pullSummary.autoUpdateOverrides.length}
                    <p class="text-zam-textSecondary">
                        {t("pluginsSettings.setPerPluginAutoUpdate", {
                            join: pullSummary.autoUpdateOverrides
                                .map((o) => `${o.id}=${o.value ? "on" : "off"}`)
                                .join(", "),
                        })}
                    </p>
                {/if}
                {#if pullSummary.notInstalledHere.length}
                    <p class="text-zam-textMuted text-xs">
                        {t("pluginsSettings.notInstalledOnThisDeviceInstall", {
                            join: pullSummary.notInstalledHere
                                .map((n) => n.id)
                                .join(", "),
                        })}
                    </p>
                {/if}
                {#if pullSummary.reposToAdd.length === 0 && pullSummary.toInstall.length === 0 && pullSummary.toEnable.length === 0 && pullSummary.toDisable.length === 0 && pullSummary.settingsChanges.length === 0 && pullSummary.autoUpdateChange === null && pullSummary.autoUpdateOverrides.length === 0}
                    <p class="text-zam-textSecondary">
                        {t("pluginsSettings.nothingToChangeAlreadyInSync")}
                    </p>
                {/if}
                <div class="flex gap-2 pt-1">
                    <button
                        type="button"
                        onclick={doApplyPull}
                        disabled={syncBusy}
                        class="px-3 py-1.5 rounded text-sm font-semibold bg-zam-accent hover:bg-zam-accentHover text-white transition-colors disabled:opacity-50"
                    >
                        {t("pluginsSettings.apply")}
                    </button>
                    <button
                        type="button"
                        onclick={() => {
                            pullSummary = null;
                            pullPayload = null;
                            failedPullPayload = null;
                        }}
                        class="px-3 py-1.5 rounded text-sm font-semibold bg-zam-backgroundTertiary hover:bg-zam-messageHover text-zam-textPrimary transition-colors"
                    >
                        {t("common.cancel")}
                    </button>
                </div>
            </div>
        {/if}
    </div>
{:else}
    <div class="space-y-6">
        <!-- Installed -->
        <section>
            <p
                class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-3"
            >
                {t("pluginsSettings.installed")}
            </p>
            {#if installedList.length === 0}
                <p class="text-sm text-zam-textMuted text-center py-8">
                    {t("pluginsSettings.noPluginsInstalled")}
                </p>
            {:else}
                <div class="space-y-2">
                    {#each installedList as p (p.id)}
                        {@const hasSettings =
                            (installedPlugins[p.id]?.manifest.settings
                                ?.length ?? 0) > 0}
                        <div class="p-3 rounded bg-zam-backgroundTertiary">
                            <div class="flex items-start gap-3">
                                <div class="flex-1 min-w-0">
                                    <p
                                        class="text-sm font-medium text-zam-textPrimary"
                                    >
                                        {p.name}
                                    </p>
                                    <p class="text-xs text-zam-textMuted">
                                        v{p.version} · {p.author}
                                        {#if p.source === "repo" && p.repoRef}
                                            · {repoLabel(
                                                p.repoRef,
                                            )}{#if p.sha}@{p.sha.slice(
                                                    0,
                                                    7,
                                                )}{/if}
                                        {:else if p.source === "local"}
                                            · {t("pluginsSettings.localFolder")}
                                        {/if}
                                    </p>
                                    {#if p.error}
                                        <div
                                            class="flex items-center gap-1.5 mt-1"
                                            role="alert"
                                        >
                                            <TriangleAlert
                                                size={14}
                                                class="text-zam-danger flex-shrink-0"
                                            />
                                            <p
                                                class="text-xs text-zam-danger flex-1 min-w-0"
                                            >
                                                {p.error}
                                            </p>
                                            {#if p.source === "repo"}
                                                <button
                                                    type="button"
                                                    onclick={() =>
                                                        retryPluginError(p)}
                                                    disabled={updateBusy[
                                                        p.id
                                                    ] || busy[p.id]}
                                                    class="shrink-0 text-xs font-medium text-zam-accent hover:underline disabled:opacity-50"
                                                >
                                                    {t("common.retry")}
                                                </button>
                                            {/if}
                                        </div>
                                    {/if}
                                    {#if pluginUpdates.available[p.id] || pluginNeedsUpdate[p.id]}
                                        <div
                                            class="flex items-center gap-2 mt-1"
                                        >
                                            {#if pluginNeedsUpdate[p.id]}
                                                <span
                                                    class="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-zam-danger/20 text-zam-danger"
                                                >
                                                    {t(
                                                        "pluginsSettings.needsUpdate",
                                                    )}
                                                </span>
                                            {:else if pluginUpdates.available[p.id]}
                                                <span
                                                    class="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-zam-accent/20 text-zam-accent"
                                                >
                                                    {t(
                                                        "pluginsSettings.updateToV",
                                                        {
                                                            value: pluginUpdates
                                                                .available[
                                                                p.id
                                                            ],
                                                        },
                                                    )}
                                                </span>
                                            {/if}
                                            <button
                                                type="button"
                                                onclick={() => doUpdate(p.id)}
                                                disabled={updateBusy[p.id]}
                                                class="text-xs text-zam-accent hover:underline disabled:opacity-50"
                                            >
                                                {updateBusy[p.id]
                                                    ? t(
                                                          "pluginsSettings.updating",
                                                      )
                                                    : t(
                                                          "pluginsSettings.update",
                                                      )}
                                            </button>
                                        </div>
                                    {/if}
                                    {#if updateError[p.id]}
                                        <div
                                            class="flex items-start gap-2 mt-1"
                                            role="alert"
                                        >
                                            <p
                                                class="text-xs text-zam-danger flex-1 min-w-0"
                                            >
                                                {updateError[p.id]}
                                            </p>
                                            <button
                                                type="button"
                                                onclick={() => doUpdate(p.id)}
                                                disabled={updateBusy[p.id]}
                                                class="shrink-0 text-xs font-medium text-zam-accent hover:underline disabled:opacity-50"
                                            >
                                                {t("common.retry")}
                                            </button>
                                        </div>
                                    {/if}
                                    {#if removeError[p.id]}
                                        <p
                                            class="text-xs text-zam-danger mt-1"
                                            role="alert"
                                        >
                                            {removeError[p.id]}
                                        </p>
                                    {/if}
                                </div>
                                <div
                                    class="flex items-center gap-2 flex-shrink-0"
                                >
                                    {#if hasSettings}
                                        <button
                                            type="button"
                                            onclick={() =>
                                                (settingsForPluginId = p.id)}
                                            title={t(
                                                "pluginsSettings.pluginSettings",
                                            )}
                                            class="p-1.5 rounded text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover transition-colors"
                                        >
                                            <Settings size={16} />
                                        </button>
                                    {/if}
                                    <ToggleSwitch
                                        checked={p.enabled}
                                        onChange={(next) => toggle(p.id, next)}
                                        label={t("pluginsSettings.enable2", {
                                            name: p.name,
                                        })}
                                        title={busy[p.id]
                                            ? t("pluginsSettings.working")
                                            : undefined}
                                    />
                                </div>
                            </div>
                            {#if p.source !== "builtin"}
                                <div class="flex items-center gap-2 mt-2">
                                    {#if p.source === "repo"}
                                        <label
                                            class="flex items-center gap-2 min-w-0 text-xs text-zam-textMuted"
                                        >
                                            {t(
                                                "pluginsSettings.autoUpdateThisPlugin",
                                            )}
                                            <select
                                                value={overrideValue(p.id)}
                                                onchange={(e) =>
                                                    setOverride(
                                                        p.id,
                                                        e.currentTarget.value,
                                                    )}
                                                class="text-xs rounded bg-zam-backgroundSecondary text-zam-textMuted border border-zam-divider px-1 py-0.5"
                                            >
                                                <option value="default"
                                                    >{t(
                                                        "pluginsSettings.autoDefault",
                                                        {
                                                            value: pluginPrefs.autoUpdate
                                                                ? t(
                                                                      "pluginsSettings.autoOn",
                                                                  )
                                                                : t(
                                                                      "pluginsSettings.autoOff",
                                                                  ),
                                                        },
                                                    )}</option
                                                >
                                                <option value="on"
                                                    >{t(
                                                        "pluginsSettings.autoOn",
                                                    )}</option
                                                >
                                                <option value="off"
                                                    >{t(
                                                        "pluginsSettings.autoOff",
                                                    )}</option
                                                >
                                            </select>
                                        </label>
                                    {/if}
                                    <div
                                        class="flex items-center gap-2 flex-shrink-0 ms-auto"
                                    >
                                        {#if p.source === "local"}
                                            <button
                                                type="button"
                                                onclick={() =>
                                                    reloadLocal(p.id)}
                                                disabled={localBusy !== null}
                                                title={t(
                                                    "pluginsSettings.reloadFromFolder",
                                                )}
                                                class="px-2 py-1 rounded text-xs font-semibold text-zam-accent hover:bg-zam-messageHover transition-colors disabled:opacity-50"
                                            >
                                                {localBusy === p.id
                                                    ? t(
                                                          "pluginsSettings.reloading",
                                                      )
                                                    : t(
                                                          "pluginsSettings.reload",
                                                      )}
                                            </button>
                                        {/if}
                                        {#if removePending === p.id}
                                            <button
                                                type="button"
                                                onclick={() =>
                                                    (removePending = null)}
                                                class="px-2 py-1 rounded text-xs text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover transition-colors"
                                            >
                                                {t("common.cancel")}
                                            </button>
                                            <button
                                                type="button"
                                                onclick={() => remove(p.id)}
                                                aria-label={t(
                                                    "pluginsSettings.confirmRemove",
                                                    { name: p.name },
                                                )}
                                                class="px-2 py-1 rounded text-xs text-white bg-zam-danger hover:bg-zam-dangerHover transition-colors"
                                            >
                                                {t("common.remove")}
                                            </button>
                                        {:else}
                                            <button
                                                type="button"
                                                onclick={() =>
                                                    (removePending = p.id)}
                                                disabled={busy[p.id]}
                                                title={t(
                                                    "pluginsSettings.removePlugin",
                                                )}
                                                aria-label={t(
                                                    "pluginsSettings.remove",
                                                    { name: p.name },
                                                )}
                                                class="p-1.5 rounded text-zam-textMuted hover:text-zam-danger hover:bg-zam-messageHover transition-colors disabled:opacity-50"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        {/if}
                                    </div>
                                </div>
                            {/if}
                        </div>
                    {/each}
                </div>
            {/if}
        </section>

        <!-- Browse -->
        <section>
            <p
                class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-3"
            >
                {t("pluginsSettings.browse")}
            </p>
            {#if installError}
                <div class="flex items-start gap-2 mb-2" role="alert">
                    <p class="text-sm text-zam-danger flex-1 min-w-0">
                        {installError}
                    </p>
                    {#if failedInstall}
                        <button
                            type="button"
                            onclick={() =>
                                failedInstall &&
                                install(failedInstall.ref, failedInstall.entry)}
                            disabled={installBusy !== null}
                            class="shrink-0 text-xs font-medium text-zam-accent hover:underline disabled:opacity-50"
                        >
                            {t("common.retry")}
                        </button>
                    {/if}
                </div>
            {/if}
            <div
                class="flex items-center gap-1 mb-4 p-1 rounded bg-zam-backgroundTertiary"
                role="tablist"
            >
                {#each BROWSE_TABS as tab (tab)}
                    <button
                        type="button"
                        role="tab"
                        aria-selected={browseTab === tab}
                        onclick={() => (browseTab = tab)}
                        class="flex-1 py-1 text-xs rounded transition-colors {browseTab ===
                        tab
                            ? 'bg-zam-messageHover text-zam-textPrimary'
                            : 'text-zam-textMuted hover:text-zam-textPrimary'}"
                    >
                        {tab === "plugins"
                            ? t("pluginsSettings.tabPlugins")
                            : tab === "themes"
                              ? t("pluginsSettings.tabThemes")
                              : t("pluginsSettings.tabWidgets")}
                    </button>
                {/each}
            </div>
            <div class="space-y-4">
                {#each repoList as repo (repo.ref)}
                    <div>
                        <p
                            class="text-sm font-semibold text-zam-textPrimary mb-2"
                        >
                            {repo.ref}
                        </p>
                        {#if browse[repo.ref]?.loading}
                            <p class="text-xs text-zam-textMuted">
                                {t("pluginsSettings.loading")}
                            </p>
                        {:else if browse[repo.ref]?.error}
                            <p class="text-xs text-zam-textMuted">
                                {browse[repo.ref].error}
                            </p>
                        {:else if browseTab === "widgets"}
                            {#if !browse[repo.ref]?.widgets.length}
                                <p class="text-xs text-zam-textMuted">
                                    {t(
                                        "pluginsSettings.noWidgetsInThisRepoYet",
                                    )}
                                </p>
                            {:else}
                                {#if !targetRooms.length}
                                    <p class="text-xs text-zam-textMuted mb-2">
                                        {t(
                                            "pluginsSettings.noRoomsToAddWidget",
                                        )}
                                    </p>
                                {/if}
                                <div class="space-y-2">
                                    {#each browse[repo.ref].widgets as widget (widget.id)}
                                        {@const key = `${repo.ref}|${widget.id}`}
                                        <div
                                            class="flex flex-col gap-2 p-2 rounded bg-zam-backgroundSecondary"
                                        >
                                            <div>
                                                <p
                                                    class="text-sm font-medium text-zam-textPrimary"
                                                >
                                                    {widget.name}
                                                </p>
                                                <p
                                                    class="text-xs text-zam-textMuted"
                                                >
                                                    v{widget.version} · {widget.author}
                                                </p>
                                                <p
                                                    class="text-xs text-zam-textSecondary mt-0.5"
                                                >
                                                    {widget.description}
                                                </p>
                                            </div>
                                            <div
                                                class="flex items-center gap-2"
                                            >
                                                <select
                                                    value={widgetTarget[key] ??
                                                        ""}
                                                    onchange={(e) =>
                                                        (widgetTarget[key] =
                                                            e.currentTarget.value)}
                                                    aria-label={t(
                                                        "pluginsSettings.addWidgetToRoom",
                                                        { name: widget.name },
                                                    )}
                                                    disabled={!targetRooms.length}
                                                    class="flex-1 min-w-0 text-xs rounded bg-zam-backgroundTertiary text-zam-textPrimary border border-zam-divider px-1 py-1"
                                                >
                                                    <option value=""
                                                        >{t(
                                                            "pluginsSettings.chooseRoom",
                                                        )}</option
                                                    >
                                                    {#each targetRooms as room (room.roomId)}
                                                        <option
                                                            value={room.roomId}
                                                            >{room.name}</option
                                                        >
                                                    {/each}
                                                </select>
                                                <button
                                                    type="button"
                                                    onclick={() =>
                                                        addRepoWidget(
                                                            repo.ref,
                                                            widget,
                                                            key,
                                                        )}
                                                    disabled={!widgetTarget[
                                                        key
                                                    ] || widgetBusy[key]}
                                                    class="px-2.5 py-1 rounded text-xs font-semibold bg-zam-accent hover:bg-zam-accentHover text-white transition-colors disabled:opacity-50"
                                                    >{t(
                                                        "pluginsSettings.addToRoom",
                                                    )}</button
                                                >
                                            </div>
                                        </div>
                                    {/each}
                                </div>
                            {/if}
                        {:else if browseTab === "themes"}
                            {#if !browse[repo.ref]?.themes.length}
                                <p class="text-xs text-zam-textMuted">
                                    {t("pluginsSettings.noThemesInThisRepoYet")}
                                </p>
                            {:else}
                                <div class="space-y-2">
                                    {#each browse[repo.ref].themes as theme (theme.id)}
                                        {@const key = `${repo.ref}|${theme.id}`}
                                        {@const installedName =
                                            findRepoThemePreset(
                                                settingsState.themePresets,
                                                repo.ref,
                                                theme.id,
                                            )}
                                        {@const installedSource = installedName
                                            ? settingsState.themePresets[
                                                  installedName
                                              ]?.source
                                            : undefined}
                                        {@const palette =
                                            resolveEffectiveColors(
                                                theme.base,
                                                theme.colors,
                                            )}
                                        <div
                                            class="flex items-start gap-3 p-2 rounded bg-zam-backgroundSecondary"
                                        >
                                            <div class="flex-1 min-w-0">
                                                <p
                                                    class="text-sm font-medium text-zam-textPrimary"
                                                >
                                                    {theme.name}
                                                </p>
                                                <p
                                                    class="text-xs text-zam-textMuted"
                                                >
                                                    v{theme.version} · {theme.author}
                                                </p>
                                                <p
                                                    class="text-xs text-zam-textSecondary mt-0.5"
                                                >
                                                    {theme.description}
                                                </p>
                                                <div
                                                    class="flex gap-1 mt-1.5"
                                                    aria-hidden="true"
                                                >
                                                    {#each [palette.accent, palette.background, palette.backgroundSecondary, palette.textPrimary] as swatch, i (i)}
                                                        <span
                                                            class="w-4 h-4 rounded-sm border border-zam-divider"
                                                            style:background-color={swatch}
                                                        ></span>
                                                    {/each}
                                                </div>
                                            </div>
                                            <div
                                                class="flex flex-col items-end gap-1 shrink-0"
                                            >
                                                {#if !installedName}
                                                    <button
                                                        type="button"
                                                        onclick={() =>
                                                            addRepoTheme(
                                                                repo.ref,
                                                                theme,
                                                                key,
                                                            )}
                                                        disabled={themeBusy[
                                                            key
                                                        ]}
                                                        class="px-2.5 py-1 rounded text-xs font-semibold bg-zam-accent hover:bg-zam-accentHover text-white transition-colors disabled:opacity-50"
                                                        >{t(
                                                            "pluginsSettings.install",
                                                        )}</button
                                                    >
                                                {:else}
                                                    <span
                                                        class="px-2.5 py-1 rounded text-xs font-semibold bg-zam-backgroundTertiary text-zam-textMuted"
                                                        >{t(
                                                            "pluginsSettings.installed",
                                                        )}</span
                                                    >
                                                    {#if installedName !== settingsState.activePreset}
                                                        <button
                                                            type="button"
                                                            onclick={() =>
                                                                setActivePreset(
                                                                    installedName,
                                                                )}
                                                            class="px-2.5 py-1 rounded text-xs font-semibold bg-zam-backgroundTertiary hover:bg-zam-messageHover text-zam-textPrimary transition-colors"
                                                            >{t(
                                                                "themeRepo.apply",
                                                            )}</button
                                                        >
                                                    {/if}
                                                    {#if installedSource && compareVersions(theme.version, installedSource.version) > 0}
                                                        <button
                                                            type="button"
                                                            onclick={() =>
                                                                refreshRepoTheme(
                                                                    installedName,
                                                                    repo.ref,
                                                                    theme,
                                                                    key,
                                                                )}
                                                            disabled={themeBusy[
                                                                key
                                                            ]}
                                                            title={t(
                                                                "themeRepo.updateHint",
                                                                {
                                                                    version:
                                                                        theme.version,
                                                                },
                                                            )}
                                                            class="px-2.5 py-1 rounded text-xs font-semibold bg-zam-accent hover:bg-zam-accentHover text-white transition-colors disabled:opacity-50"
                                                            >{t(
                                                                "pluginsSettings.update",
                                                            )}</button
                                                        >
                                                    {/if}
                                                {/if}
                                            </div>
                                        </div>
                                    {/each}
                                </div>
                            {/if}
                        {:else if !repoPlugins(repo.ref).length}
                            <p class="text-xs text-zam-textMuted">
                                {t("pluginsSettings.noPluginsInThisRepoYet")}
                            </p>
                        {:else}
                            <div class="space-y-2">
                                {#each repoPlugins(repo.ref) as entry (entry.id)}
                                    {@const alreadyInstalled =
                                        entry.id in installedPlugins}
                                    <div
                                        class="flex items-start gap-3 p-2 rounded bg-zam-backgroundSecondary"
                                    >
                                        <div class="flex-1 min-w-0">
                                            <p
                                                class="text-sm font-medium text-zam-textPrimary"
                                            >
                                                {entry.name}
                                            </p>
                                            <p
                                                class="text-xs text-zam-textMuted"
                                            >
                                                v{entry.version} · {entry.author}
                                            </p>
                                            <p
                                                class="text-xs text-zam-textSecondary mt-0.5"
                                            >
                                                {entry.description}
                                            </p>
                                        </div>
                                        {#if alreadyInstalled}
                                            <span
                                                class="px-2.5 py-1 rounded text-xs font-semibold bg-zam-backgroundTertiary text-zam-textMuted"
                                                >{t(
                                                    "pluginsSettings.installed",
                                                )}</span
                                            >
                                        {:else}
                                            <button
                                                type="button"
                                                disabled={installBusy !== null}
                                                onclick={() =>
                                                    install(repo.ref, entry)}
                                                class="px-2.5 py-1 rounded text-xs font-semibold bg-zam-accent hover:bg-zam-accentHover text-white transition-colors disabled:opacity-50"
                                                >{t(
                                                    "pluginsSettings.install",
                                                )}</button
                                            >
                                        {/if}
                                    </div>
                                {/each}
                            </div>
                        {/if}
                    </div>
                {/each}
            </div>
        </section>

        <!-- Local folder (plugin development) -->
        <section>
            <p
                class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-3"
            >
                {t("pluginsSettings.localFolder")}
            </p>
            <div class="p-3 rounded bg-zam-backgroundTertiary space-y-3">
                <p class="text-xs text-zam-textPrimary font-medium">
                    {t("pluginsSettings.loadFromFolder")}
                </p>
                <p class="text-xs text-zam-textMuted">
                    {t("pluginsSettings.loadFromFolderHint")}
                </p>
                <input
                    bind:this={folderInput}
                    type="file"
                    webkitdirectory
                    multiple
                    class="hidden"
                    onchange={onFolderInput}
                />
                <button
                    type="button"
                    onclick={() => chooseFolder()}
                    disabled={localBusy !== null}
                    class="px-3 py-1.5 rounded text-sm font-semibold bg-zam-accent hover:bg-zam-accentHover text-white transition-colors disabled:opacity-50"
                    >{t("pluginsSettings.chooseFolder")}</button
                >
                {#if localError}
                    <p class="text-xs text-zam-danger" role="alert">
                        {localError}
                    </p>
                {/if}
            </div>
        </section>

        <!-- Repos -->
        <section>
            <p
                class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-3"
            >
                {t("pluginsSettings.repos")}
            </p>
            <div class="space-y-2 mb-4">
                {#each repoList as repo (repo.ref)}
                    <div
                        class="flex items-center gap-3 p-2 rounded bg-zam-backgroundTertiary"
                    >
                        <div class="flex-1 min-w-0">
                            <p class="text-sm text-zam-textPrimary truncate">
                                {repo.ref}
                            </p>
                            {#if repo.official}
                                <p class="text-xs text-zam-textMuted">
                                    {t("pluginsSettings.official")}
                                </p>
                            {/if}
                        </div>
                        {#if !repo.official}
                            <button
                                type="button"
                                onclick={() => removeRepo(repo.ref)}
                                title={t("pluginsSettings.removeRepo")}
                                class="p-1.5 rounded text-zam-textMuted hover:text-zam-danger hover:bg-zam-messageHover transition-colors"
                            >
                                <Trash2 size={16} />
                            </button>
                        {/if}
                    </div>
                {/each}
            </div>

            <div class="p-3 rounded bg-zam-backgroundTertiary space-y-3">
                <p class="text-xs text-zam-textPrimary font-medium">
                    {t("pluginsSettings.addARepo")}
                </p>
                <p class="text-xs text-zam-textMuted">
                    {t("pluginsSettings.thirdPartyReposRunFullTrust")}
                </p>
                <div class="flex gap-2">
                    <input
                        type="text"
                        bind:value={repoInput}
                        placeholder={t("pluginsSettings.ownerRepoOrGithubUrl")}
                        class="flex-1 px-2.5 py-1.5 rounded bg-zam-backgroundSecondary text-sm text-zam-textPrimary border border-zam-divider focus:border-zam-accent outline-none"
                        onkeydown={(e) => {
                            if (e.key === "Enter") submitAddRepo();
                        }}
                    />
                    <button
                        type="button"
                        onclick={submitAddRepo}
                        class="px-3 py-1.5 rounded text-sm font-semibold bg-zam-accent hover:bg-zam-accentHover text-white transition-colors"
                        >{t("pluginsSettings.addRepo")}</button
                    >
                </div>
                {#if repoError}
                    <p class="text-xs text-zam-danger">{repoError}</p>
                {/if}
            </div>
        </section>

        <!-- Actions -->
        <section>
            <p
                class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-3"
            >
                {t("common.actions")}
            </p>
            <div class="space-y-3">
                <button
                    type="button"
                    onclick={openSync}
                    class="w-full flex items-center justify-center gap-2 px-4 py-2 rounded bg-zam-backgroundTertiary text-sm font-semibold text-zam-textPrimary hover:bg-zam-messageHover transition-colors"
                >
                    <RefreshCw size={16} />
                    {t("pluginsSettings.syncPlugins")}
                </button>

                <button
                    type="button"
                    onclick={disableAll}
                    class="w-full flex items-center justify-center gap-2 px-4 py-2 rounded bg-zam-backgroundTertiary text-sm font-semibold text-zam-textPrimary hover:bg-zam-messageHover transition-colors"
                >
                    <Power size={16} />
                    {t("pluginsSettings.disableAllPlugins")}
                </button>

                <div
                    class="flex items-center gap-3 py-2 border-t border-zam-divider pt-3"
                >
                    <div class="flex-1 min-w-0">
                        <p class="text-sm text-zam-textPrimary">
                            {t("pluginsSettings.autoUpdatePlugins")}
                        </p>
                        <p class="text-xs text-zam-textMuted">
                            {t(
                                "pluginsSettings.automaticallyPullNewerVersionsOfRepo",
                            )}
                        </p>
                    </div>
                    <ToggleSwitch
                        checked={pluginPrefs.autoUpdate}
                        onChange={(next) => toggleAutoUpdate(next)}
                        label={t("pluginsSettings.autoUpdatePlugins")}
                    />
                </div>
            </div>
        </section>
    </div>
{/if}

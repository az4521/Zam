<script lang="ts">
    import { t } from "$lib/i18n";
    import AppearanceSettings from "$lib/components/settings/AppearanceSettings.svelte";
    import MessagesMediaSettings from "$lib/components/settings/MessagesMediaSettings.svelte";
    import GeneralSettings from "$lib/components/settings/GeneralSettings.svelte";
    import PrivacySafetySettings from "$lib/components/settings/PrivacySafetySettings.svelte";
    import PushDiagnostics from "$lib/components/settings/PushDiagnostics.svelte";
    import NotificationSettings from "$lib/components/settings/NotificationSettings.svelte";
    import ServerSettings from "$lib/components/settings/ServerSettings.svelte";
    import AboutSettings from "$lib/components/settings/AboutSettings.svelte";
    import DebugSettings from "$lib/components/settings/DebugSettings.svelte";
    import SessionSettings from "$lib/components/settings/SessionSettings.svelte";
    import SecuritySettings from "$lib/components/settings/SecuritySettings.svelte";
    import AccountSettings from "$lib/components/settings/AccountSettings.svelte";
    import CustomPackSettings from "$lib/components/settings/CustomPackSettings.svelte";
    import SoundPackEditor from "$lib/components/settings/SoundPackEditor.svelte";
    import SharedPackSettings from "$lib/components/settings/SharedPackSettings.svelte";
    import VoiceAudioSettings from "$lib/components/settings/VoiceAudioSettings.svelte";
    import KeybindSettings from "$lib/components/settings/KeybindSettings.svelte";
    import PluginsSettings from "$lib/components/settings/PluginsSettings.svelte";
    import { focusTrap } from "$lib/actions/focusTrap";
    import { fade } from "svelte/transition";
    import { motionOK } from "$lib/utils/motionPreference";
    import { tick, untrack } from "svelte";
    import { pluginRegistry } from "$lib/stores/plugins.svelte";
    import { pluginMount } from "$lib/plugins/pluginMount";
    import {
        interfaceState,
        openSubPage,
        clearSubPageIfOwner,
    } from "$lib/stores/interface.svelte";
    import {
        SETTINGS_TABS,
        settingsTabLabel,
        settingsNavView,
        isSettingsTabAvailable,
        visibleSettingsGroups,
        type SettingsTab,
    } from "$lib/utils/settingsNav";
    import {
        searchSettings,
        settingsSearchKeyAction,
        SETTINGS_SEARCH_INDEX,
        type SettingsSearchEntry,
    } from "$lib/utils/settingsSearch";
    import { findSettingRow } from "$lib/utils/settingRow";
    import { isDesktopTray } from "$lib/desktopTray";
    import RichPresenceSettings from "$lib/components/settings/RichPresenceSettings.svelte";
    import { Capacitor } from "@capacitor/core";
    import { scrollBehavior } from "$lib/utils/motionPreference";
    import { ChevronRight, ArrowLeft } from "lucide-svelte";

    interface Props {
        onClose: () => void;
        onLogout: () => void;
    }

    let { onClose, onLogout }: Props = $props();

    // null = "nothing drilled into yet": the mobile category list, or the
    // desktop default panel. Kept across a viewport change in both directions
    // so resizing/rotating never loses the user's place.
    let selectedTab = $state<SettingsTab | null>(
        interfaceState.settingsInitialTab,
    );

    const view = $derived(
        settingsNavView({ isMobile: interfaceState.isMobile, selectedTab }),
    );

    // Bumped on every settings-tab (re)selection. Reselecting the already-active
    // tab is a $state no-op for `selectedTab`, so this monotonic counter is what
    // signals a child panel (PluginsSettings) to reset its own sub-view state.
    let pluginsNavTick = $state(0);
    function selectTab(id: SettingsTab) {
        selectedTab = id;
        pluginsNavTick++;
    }

    // The content pane (desktop panel or mobile sub-page) is one scroll
    // container shared by every category, so a new category would otherwise
    // open at the previous category's scroll offset (#72). Reset it whenever
    // the selected category changes. Reading selectedTab only (not the
    // reselection tick) keeps a same-tab reselect from jumping the view.
    let contentEl = $state<HTMLElement | undefined>(undefined);
    $effect(() => {
        void selectedTab;
        untrack(() => {
            if (contentEl) contentEl.scrollTop = 0;
        });
    });

    // Tabs with no content on this platform (General off packaged desktop)
    // are hidden from the nav and from search (audit UX-12), as are search
    // entries for single settings this platform doesn't show. Both facts are
    // fixed for the page's lifetime, so a plain const is enough.
    const platform = {
        desktopTray: isDesktopTray(),
        nativeApp: Capacitor.isNativePlatform(),
        // Always: the Matrix widgets switch is on the page on every build.
        richPresence: true,
    };
    const coreGroups = visibleSettingsGroups(platform);
    // Plugin pages (zam.ui.addSettingsPage) get a group of their own.
    const pluginPages = $derived(
        (void pluginRegistry.tick,
        pluginRegistry.settingsPages.map((e) => ({
            id: `plugin:${e.entryId}` as SettingsTab,
            label: String(e.value.label),
            entry: e,
        }))),
    );
    const settingsGroups = $derived(
        pluginPages.length > 0
            ? [
                  ...coreGroups,
                  { title: t("settingsNav.plugins"), tabs: pluginPages },
              ]
            : coreGroups,
    );
    function tabLabel(id: SettingsTab): string {
        return (
            pluginPages.find((p) => p.id === id)?.label ?? settingsTabLabel(id)
        );
    }
    const searchIndex = SETTINGS_SEARCH_INDEX.filter(
        (e) =>
            isSettingsTabAvailable(e.tab, platform) &&
            (e.available?.(platform) ?? true),
    );

    let searchQuery = $state("");
    const searchResults = $derived(searchSettings(searchQuery, searchIndex));
    const searchActive = $derived(searchQuery.trim().length > 0);

    // Stable identity: it is the ownership token for the sub-page slot, so it
    // must NOT be recreated on every render. It resets local state ONLY — it
    // runs from inside the store's own close/supersede paths, so reaching back
    // into the store here would pop the wrong owner.
    function goBackToList() {
        selectedTab = null;
    }

    // A search result was chosen: navigate to the owning tab via the existing
    // selectedTab mechanism (drills in on mobile, selects the sidebar tab on
    // desktop) and clear the query so the normal panel shows. Scroll/highlight of
    // the target section is added in a later step; kept OUT of an $effect (it must
    // not retrigger) — this runs once, in the click handler.
    async function selectResult(entry: SettingsSearchEntry) {
        searchQuery = "";
        selectedTab = entry.tab;
        // Let the panel for the new tab render before we look for the anchor.
        await tick();
        if (!entry.anchor) return;
        const anchorEl = dialogEl?.querySelector<HTMLElement>(
            `[data-setting-anchor="${entry.anchor}"]`,
        );
        if (!anchorEl) return; // control not rendered (conditional / different layout) — landing on the tab is enough
        // Anchors mark sections shared by many settings; flash only the row.
        const el = findSettingRow(anchorEl, entry.label);
        el.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
        // Re-trigger the one-shot highlight even if it ran before: remove, force a
        // reflow, re-add. `.message-highlight` is animation-fill-mode:forwards and
        // fades to transparent, so a lingering class is harmless.
        el.classList.remove("message-highlight");
        void el.offsetWidth;
        el.classList.add("message-highlight");
    }

    // Escape clears a typed query before it closes the dialog; Enter opens the
    // top result. Stopping propagation keeps that Escape away from AppShell's
    // window handler, which would otherwise close the whole dialog.
    function onSearchKeydown(e: KeyboardEvent) {
        const action = settingsSearchKeyAction(
            e,
            searchQuery,
            searchResults.length,
        );
        if (!action) return;
        e.preventDefault();
        e.stopPropagation();
        if (action === "clear") searchQuery = "";
        else void selectResult(searchResults[0]);
    }

    // Register the mobile sub-page with the central dismiss stack so Escape and
    // the hardware back button pop it before closing the whole dialog.
    //
    // `openSubPage` READS `interfaceState.subPageClose` (to supersede a previous
    // owner) as well as writing it. Untracked, that read becomes a dependency of
    // this effect while the write invalidates it → the teardown clears the slot,
    // the body re-claims it, forever: `effect_update_depth_exceeded` (verified,
    // not theoretical). `untrack` keeps the slot out of the dependency set, so
    // the tracked dependencies are exactly what `view` reads — `isMobile` and
    // `selectedTab` — neither of which `openSubPage` writes, so there is no loop.
    $effect(() => {
        if (view.mode !== "detail") return;
        untrack(() => openSubPage(goBackToList));
        return () => clearSubPageIfOwner(goBackToList);
    });

    // Plain `let`, not `$state`: these are transition bookkeeping, not view
    // data. Reading them inside the effect below must register no dependency
    // (and `bind:this` writing a `$state` ref would retrigger it). Nothing
    // renders from them, so the non-reactivity the warning describes is the
    // whole point.
    // svelte-ignore non_reactive_update
    let backButtonEl: HTMLButtonElement | null = null;
    let categoryEls: Record<string, HTMLButtonElement | null> = {};
    let sidebarEls: Record<string, HTMLButtonElement | null> = {};
    let dialogEl: HTMLDivElement | null = null;
    let lastMode: string | null = null;

    // EVERY mode change destroys the element that had focus — drilling in,
    // backing out, and crossing the 768px breakpoint in either direction —
    // dropping focus to <body>, outside the focus trap, where the trap's
    // node-level keydown never fires and Tab escapes to the app shell behind
    // the modal. So re-anchor focus on every change, including into "desktop"
    // (never on first mount: focusTrap's rAF owns that). Writes no reactive
    // state, so it cannot retrigger itself.
    $effect(() => {
        const mode = view.mode;
        // Free: the effect already depends on `view`, so reading a second
        // property off the same object registers nothing new.
        const tab = mode === "list" ? null : view.tab;
        if (lastMode === null || lastMode === mode) {
            lastMode = mode;
            return;
        }
        lastMode = mode;
        // After the DOM is patched — `bind:this` has not necessarily landed yet.
        void tick().then(() => {
            if (mode === "detail") backButtonEl?.focus();
            else if (mode === "list") categoryEls[SETTINGS_TABS[0].id]?.focus();
            else if (tab) sidebarEls[tab]?.focus();
        });
    });
</script>

<div class="fixed inset-0 z-50 flex items-center justify-center p-0 md:p-4">
    <button
        type="button"
        aria-label={t("common.closeDialog")}
        class="absolute inset-0 bg-black/60"
        onclick={onClose}
    ></button>
    <!-- No `onEscape` on purpose: focusTrap's node-level keydown fires BEFORE
         <svelte:window onkeydown> reaches AppShell, so an onEscape here would
         close the whole dialog on the first Escape and the mobile sub-page could
         never be popped. Escape is owned by AppShell.dismissTopmost(). -->
    <div
        bind:this={dialogEl}
        role="dialog"
        aria-modal="true"
        aria-labelledby="app-settings-title"
        class="relative z-10 bg-zam-backgroundSecondary rounded-none md:rounded-xl shadow-2xl w-full max-w-2xl flex flex-col overflow-hidden h-[100dvh] md:h-[85dvh]"
        use:focusTrap
    >
        <!-- Header. On a mobile sub-page the close button is replaced by a back
             arrow and the title names the category. -->
        <div
            class="flex items-center gap-2 px-6 py-4 border-b border-zam-divider flex-shrink-0"
        >
            {#if view.mode === "detail"}
                <button
                    bind:this={backButtonEl}
                    onclick={goBackToList}
                    aria-label={t("appSettings.backToSettings")}
                    class="-ms-2 p-1.5 rounded text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover transition-colors flex-shrink-0"
                >
                    <ArrowLeft class="mirror:-scale-x-100" size={20} />
                </button>
            {/if}
            <h2
                id="app-settings-title"
                class="text-lg font-bold text-zam-textPrimary min-w-0 truncate flex-1"
            >
                {view.mode === "detail"
                    ? tabLabel(view.tab)
                    : t("common.settings")}
            </h2>
            <button
                onclick={onClose}
                aria-label={t("appSettings.closeSettings")}
                class="p-1.5 rounded text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover transition-colors flex-shrink-0"
            >
                <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path
                        d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"
                    />
                </svg>
            </button>
        </div>

        {#if view.mode !== "detail"}
            <div class="px-6 py-3 border-b border-zam-divider flex-shrink-0">
                <input
                    type="search"
                    bind:value={searchQuery}
                    onkeydown={onSearchKeydown}
                    placeholder={t("appSettings.searchSettings")}
                    aria-label={t("appSettings.searchSettings2")}
                    class="w-full px-3 py-2 rounded bg-zam-backgroundTertiary text-sm text-zam-textPrimary placeholder:text-zam-textMuted focus:outline-none focus:ring-2 focus:ring-zam-accent"
                />
            </div>
        {/if}

        <!-- Always mounted so screen readers announce count changes while typing. -->
        <p class="sr-only" aria-live="polite">
            {#if searchActive}
                {searchResults.length === 0
                    ? t("appSettings.noSettingsMatch")
                    : t("appSettings.resultCount", {
                          count: searchResults.length,
                      })}
            {/if}
        </p>

        {#if searchActive}
            <div
                class="flex-1 overflow-y-auto py-2"
                role="group"
                aria-label={t("common.searchResults")}
            >
                {#if searchResults.length === 0}
                    <p class="px-6 py-8 text-sm text-zam-textMuted text-center">
                        {t("appSettings.noSettingsMatch2", { searchQuery })}
                    </p>
                {:else}
                    {#each searchResults as result (result.tab + result.label)}
                        <button
                            type="button"
                            onclick={() => selectResult(result)}
                            class="w-full flex items-center justify-between gap-3 px-6 py-3 text-start hover:bg-zam-messageHover transition-colors"
                        >
                            <span
                                class="min-w-0 truncate text-sm text-zam-textPrimary"
                                >{result.label}</span
                            >
                            <span
                                class="flex-shrink-0 text-xs text-zam-textMuted"
                                >{settingsTabLabel(result.tab)}</span
                            >
                        </button>
                    {/each}
                {/if}
            </div>
        {:else if view.mode === "list"}
            <!-- Mobile root: drill-down category list. -->
            <nav class="flex-1 overflow-y-auto py-2">
                {#each settingsGroups as group (group.title)}
                    <div
                        class="px-6 pt-4 pb-1 text-xs font-semibold uppercase tracking-wide text-zam-textMuted"
                    >
                        {group.title}
                    </div>
                    {#each group.tabs as tab (tab.id)}
                        <button
                            bind:this={categoryEls[tab.id]}
                            onclick={() => selectTab(tab.id)}
                            class="w-full flex items-center justify-between gap-3 px-6 py-3.5 text-start text-base font-medium text-zam-textPrimary hover:bg-zam-messageHover active:bg-zam-messageHover transition-colors"
                        >
                            <span class="min-w-0 truncate">{tab.label}</span>
                            <ChevronRight
                                size={20}
                                aria-hidden="true"
                                class="mirror:-scale-x-100 flex-shrink-0 text-zam-textMuted"
                            />
                        </button>
                    {/each}
                {/each}
            </nav>
        {:else if view.mode === "detail"}
            <!-- Mobile sub-page: one category, full screen. -->
            <div
                bind:this={contentEl}
                class="flex-1 overflow-y-auto p-4 min-w-0"
            >
                {#key view.tab}
                    <div
                        in:fade={{ duration: motionOK() ? 120 : 0 }}
                        class="min-w-0"
                    >
                        {@render panel(view.tab)}
                    </div>
                {/key}
            </div>
        {:else}
            <!-- Desktop: category sidebar beside the active panel. -->
            <div class="flex flex-row flex-1 min-h-0">
                <nav
                    class="flex flex-col flex-shrink-0 w-40 gap-0.5 border-e border-zam-divider px-2 py-3 min-h-0 overflow-y-auto overscroll-contain"
                >
                    {#each settingsGroups as group (group.title)}
                        <div
                            class="px-3 pt-3 pb-1 text-xs font-semibold uppercase tracking-wide text-zam-textMuted"
                        >
                            {group.title}
                        </div>
                        {#each group.tabs as tab (tab.id)}
                            <button
                                bind:this={sidebarEls[tab.id]}
                                onclick={() => selectTab(tab.id)}
                                class="flex-shrink-0 w-full whitespace-nowrap text-start px-3 py-2 rounded text-sm font-medium transition-colors"
                                class:bg-zam-messageHover={view.tab === tab.id}
                                class:text-zam-textPrimary={view.tab === tab.id}
                                class:text-zam-textMuted={view.tab !== tab.id}
                                >{tab.label}</button
                            >
                        {/each}
                    {/each}
                </nav>

                <div
                    bind:this={contentEl}
                    class="flex-1 overflow-y-auto p-6 min-w-0"
                >
                    {#key view.tab}
                        <div
                            in:fade={{ duration: motionOK() ? 120 : 0 }}
                            class="min-w-0"
                        >
                            {@render panel(view.tab)}
                        </div>
                    {/key}
                </div>
            </div>
        {/if}
    </div>
</div>

{#snippet panel(tab: SettingsTab)}
    {#if tab === "account"}
        <AccountSettings {onLogout} />
    {:else if tab === "security"}
        <div class="space-y-8">
            <SecuritySettings />
            <SessionSettings />
        </div>
    {:else if tab === "privacy"}
        <PrivacySafetySettings />
    {:else if tab === "rich-presence"}
        <RichPresenceSettings />
    {:else if tab === "appearance"}
        <AppearanceSettings />
    {:else if tab === "messages-media"}
        <MessagesMediaSettings />
    {:else if tab === "notifications"}
        <NotificationSettings />
    {:else if tab === "voice"}
        <VoiceAudioSettings />
    {:else if tab === "keybinds"}
        <KeybindSettings />
    {:else if tab === "emotes"}
        <CustomPackSettings kind="emotes" />
        <SharedPackSettings />
        <section class="mt-8 space-y-3">
            <h2 class="text-lg font-semibold text-zam-textPrimary">
                {t("soundboard.title")}
            </h2>
            <SoundPackEditor />
        </section>
    {:else if tab === "general"}
        <GeneralSettings />
    {:else if tab === "plugins"}
        <PluginsSettings navSignal={pluginsNavTick} />
    {:else if tab === "server"}
        <ServerSettings />
    {:else if tab === "about"}
        <AboutSettings />
    {:else if tab === "debug"}
        <div class="space-y-6">
            <DebugSettings />
            <PushDiagnostics />
        </div>
    {:else}
        {@const page = pluginPages.find((p) => p.id === tab)}
        {#if page}
            <div
                data-zam-plugin={page.entry.pluginId}
                use:pluginMount={(el) => page.entry.value.render(el)}
            ></div>
        {/if}
    {/if}
{/snippet}

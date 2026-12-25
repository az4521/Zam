<script lang="ts">
    import { keyboardUsable } from "$lib/stores/keyboard.svelte";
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
    import { Search } from "lucide-svelte";
    import Avatar from "$lib/components/ui/Avatar.svelte";
    import GroupRow from "$lib/components/ui/GroupRow.svelte";
    import PhonePages from "$lib/components/ui/PhonePages.svelte";
    import SidebarRow from "$lib/components/ui/SidebarRow.svelte";
    import {
        ownAvatar,
        ownName,
        ownPresenceView,
        ownShownUserId,
    } from "$lib/stores/ownProfile.svelte";
    import { verificationStatusState } from "$lib/stores/verificationStatus.svelte";
    import { pageSlide } from "$lib/utils/pageTransition";
    import { settingsIcon } from "$lib/utils/settingsIcons";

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
    // fixed for the page's lifetime, except that a keyboard can show up.
    const platform = $derived({
        desktopTray: isDesktopTray(),
        nativeApp: Capacitor.isNativePlatform(),
        // Always: the Matrix widgets switch is on the page on every build.
        richPresence: true,
        keyboard: keyboardUsable(),
    });
    const coreGroups = $derived(visibleSettingsGroups(platform));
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
    const searchIndex = $derived(
        SETTINGS_SEARCH_INDEX.filter(
            (e) =>
                isSettingsTabAvailable(e.tab, platform) &&
                (e.available?.(platform) ?? true),
        ),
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

    let sidebarEls: Record<string, HTMLButtonElement | null> = $state({});
    let dialogEl: HTMLDivElement | null = null;
    let lastMode: string | null = null;

    // Crossing the 768px breakpoint destroys the element that had focus and drops
    // focus to <body>, outside the focus trap. Moves between the two phone pages
    // are PhonePages' job.
    $effect(() => {
        const mode = view.mode;
        const tab = mode === "list" ? null : view.tab;
        const crossed =
            lastMode !== null &&
            (lastMode === "desktop") !== (mode === "desktop");
        lastMode = mode;
        if (!crossed) return;
        void tick().then(() => {
            if (mode === "desktop" && tab) sidebarEls[tab]?.focus();
            else dialogEl?.querySelector("button")?.focus();
        });
    });

    // Phones: the search field hides behind the icon in the header.
    let searchOpen = $state(false);

    function closeSearch() {
        searchQuery = "";
        searchOpen = false;
    }

    // The account row at the top stands for the Account page.
    const phoneGroups = $derived(
        settingsGroups
            .map((group) => ({
                ...group,
                tabs: group.tabs.filter((tab) => tab.id !== "account"),
            }))
            .filter((group) => group.tabs.length > 0),
    );

    const ownPresence = $derived(ownPresenceView());

    function tabNotice(id: SettingsTab): string | undefined {
        const status = verificationStatusState.view;
        if (id !== "security" || status?.tone !== "warning") return undefined;
        return status.label;
    }
</script>

{#snippet searchField()}
    <input
        type="search"
        enterkeyhint="search"
        bind:value={searchQuery}
        onkeydown={onSearchKeydown}
        placeholder={t("appSettings.searchSettings")}
        aria-label={t("appSettings.searchSettings2")}
        class="field w-full"
    />
{/snippet}

{#snippet searchHits()}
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
                    <span class="min-w-0 truncate text-sm text-zam-textPrimary"
                        >{result.label}</span
                    >
                    <span class="flex-shrink-0 text-xs text-zam-textMuted"
                        >{settingsTabLabel(result.tab)}</span
                    >
                </button>
            {/each}
        {/if}
    </div>
{/snippet}

<div class="fixed inset-0 z-50 flex items-center justify-center p-0 md:p-4">
    <button
        type="button"
        aria-label={t("common.closeDialog")}
        class="absolute inset-0 bg-black/60 hidden md:block"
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
        class="relative z-10 bg-zam-backgroundSecondary rounded-none md:rounded-xl shadow-2xl w-full max-w-2xl flex flex-col overflow-hidden h-[100dvh] md:h-[85dvh] pt-safe md:pt-0"
        use:focusTrap
        transition:pageSlide|global={{ enabled: interfaceState.isMobile }}
    >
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

        {#if view.mode !== "desktop"}
            {@render phonePages()}
        {:else}
            <div
                class="flex items-center gap-2 px-6 py-4 border-b border-zam-divider flex-shrink-0"
            >
                <h2
                    id="app-settings-title"
                    class="text-lg font-bold text-zam-textPrimary min-w-0 truncate flex-1"
                >
                    {t("common.settings")}
                </h2>
                <button
                    onclick={onClose}
                    aria-label={t("appSettings.closeSettings")}
                    class="p-1.5 rounded text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover transition-colors flex-shrink-0"
                >
                    <svg
                        class="w-5 h-5"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path
                            d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"
                        />
                    </svg>
                </button>
            </div>

            <div class="px-6 py-3 border-b border-zam-divider flex-shrink-0">
                {@render searchField()}
            </div>
            {#if searchActive}
                {@render searchHits()}
            {:else}
                <!-- Desktop: category sidebar beside the active panel. -->
                <div class="flex flex-row flex-1 min-h-0">
                    <nav
                        class="flex flex-col flex-shrink-0 w-[196px] gap-0.5 border-e border-zam-divider px-2 py-3 min-h-0 overflow-y-auto overscroll-contain"
                    >
                        {#each settingsGroups as group (group.title)}
                            <div
                                class="px-2 pt-3 pb-1 text-xs font-semibold uppercase tracking-wide text-zam-textMuted"
                            >
                                {group.title}
                            </div>
                            {#each group.tabs as tab (tab.id)}
                                <SidebarRow
                                    bind:element={sidebarEls[tab.id]}
                                    label={tab.label}
                                    icon={settingsIcon(tab.id)}
                                    selected={view.tab === tab.id}
                                    onclick={() => selectTab(tab.id)}
                                />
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
        {/if}
    </div>
</div>

{#snippet phonePages()}
    <PhonePages
        titleId="app-settings-title"
        title={t("common.settings")}
        detailTitle={view.mode === "detail" ? tabLabel(view.tab) : null}
        onClose={searchOpen ? closeSearch : onClose}
        onBack={goBackToList}
    >
        {#snippet actions()}
            <button
                type="button"
                onclick={() =>
                    searchOpen ? closeSearch() : (searchOpen = true)}
                aria-label={t("appSettings.searchSettings2")}
                aria-expanded={searchOpen}
                class="w-11 h-11 flex-shrink-0 grid place-items-center text-zam-textMuted"
            >
                <Search size={20} />
            </button>
        {/snippet}

        {#if searchOpen}
            <div class="px-3 pt-3 flex-shrink-0">
                {@render searchField()}
            </div>
        {/if}
        {#if searchActive}
            {@render searchHits()}
        {:else}
            <nav class="flex-1 overflow-y-auto overscroll-contain p-3 pb-safe">
                <div class="row-group">
                    <GroupRow
                        title={settingsTabLabel("account")}
                        onclick={() => selectTab("account")}
                    >
                        <span class="relative flex-shrink-0 my-1">
                            <Avatar
                                src={ownAvatar()}
                                name={ownShownUserId() || "?"}
                                id={ownShownUserId()}
                                size={36}
                            />
                            {#if ownPresence.shown}
                                <span
                                    title={ownPresence.label}
                                    class="absolute -bottom-0.5 -end-0.5 w-3 h-3 rounded-full border-2 border-zam-raised {ownPresence.dotClass}"
                                ></span>
                            {/if}
                        </span>
                        <span class="flex-1 min-w-0">
                            <span
                                class="block truncate font-semibold streamer-hide"
                                >{ownName()}</span
                            >
                            <span
                                class="block truncate text-xs text-zam-textMuted streamer-hide"
                                >{ownShownUserId()}</span
                            >
                        </span>
                    </GroupRow>
                </div>
                {#each phoneGroups as group (group.title)}
                    <h3
                        class="mt-3.5 mb-1.5 text-xs font-semibold uppercase tracking-wide text-zam-textMuted"
                    >
                        {group.title}
                    </h3>
                    <div class="row-group">
                        {#each group.tabs as tab (tab.id)}
                            <GroupRow
                                title={tab.label}
                                icon={settingsIcon(tab.id)}
                                value={tabNotice(tab.id)}
                                valueClass="text-zam-warning"
                                onclick={() => selectTab(tab.id)}
                            />
                        {/each}
                    </div>
                {/each}
            </nav>
        {/if}

        {#snippet detail()}
            {#if view.mode === "detail"}
                {@render panel(view.tab)}
            {/if}
        {/snippet}
    </PhonePages>
{/snippet}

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

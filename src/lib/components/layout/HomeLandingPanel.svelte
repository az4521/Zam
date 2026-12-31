<script lang="ts">
    import MenuAttentionDot from "$lib/components/layout/MenuAttentionDot.svelte";
    import { untrack } from "svelte";
    import LoadingMessage from "$lib/components/ui/LoadingMessage.svelte";
    import { t } from "$lib/i18n";
    import {
        Check,
        ChevronRight,
        Compass,
        ExternalLink,
        Link,
        Menu,
        MessageCircle,
        Plus,
        X,
    } from "lucide-svelte";
    import { runtimeConfig } from "$lib/runtimeConfig";
    import { renderPlainTextWithTwemoji } from "$lib/utils/twemojiText";
    import { shownHomeSection } from "$lib/stores/rooms.svelte";
    import { auth, isOAuthSession } from "$lib/stores/auth.svelte";
    import {
        openAppSettingsTab,
        openModal,
    } from "$lib/stores/interface.svelte";
    import {
        getServerSoftware,
        getServerVersions,
        probeCallingSupport,
    } from "$lib/matrix/client";
    import { isSlidingSyncKnownSupported } from "$lib/matrix/slidingSyncPref";
    import {
        buildHomeserverSummary,
        type SummaryRow,
    } from "$lib/utils/homeserverSummary";
    import Portal from "$lib/components/ui/Portal.svelte";
    import RoomlessTools from "$lib/components/layout/RoomlessTools.svelte";
    import RoomDirectory from "$lib/components/layout/RoomDirectory.svelte";

    type QuickMode = "create-dm" | "create-room" | "join-room";

    let {
        isMobile,
        onMenuOpen,
        onQuickAction,
    }: {
        isMobile: boolean;
        onMenuOpen: () => void;
        /** Opens one of the QuickActions dialogs (AppShell's headless instance). */
        onQuickAction: (mode: QuickMode) => void;
    } = $props();

    // The split DMs section gets its own title; everything else is Home.
    const title = $derived(
        shownHomeSection() === "dms"
            ? t("spaceSidebar.directMessages")
            : shownHomeSection() === "outside"
              ? t("spaceSidebar.outsideSpaces")
              : t("homeLanding.title"),
    );

    // Set by the deployment in config.json, loaded before the app starts.
    const homeLinks = runtimeConfig().homeLinks ?? [];

    let exploreOpen = $state(false);

    function openExplore() {
        // Claim first; a same-id handover runs the outgoing close.
        openModal("room-directory", () => (exploreOpen = false));
        exploreOpen = true;
    }

    // Homeserver footer. Loaded when the panel mounts and again whenever the
    // active account changes; a superseded load is dropped, never shown.
    let summary = $state<SummaryRow[] | null>(null);
    let loadSeq = 0;

    async function loadSummary(userId: string) {
        const seq = ++loadSeq;
        summary = null;
        const [spec, software, calling] = await Promise.all([
            getServerVersions()
                .then((v) => ({
                    versions: v.versions,
                    unstableFeatures: v.unstableFeatures,
                }))
                .catch(() => null),
            getServerSoftware().catch(() => null),
            probeCallingSupport().catch(() => null),
        ]);
        if (seq !== loadSeq || auth.userId !== userId) return;
        summary = buildHomeserverSummary({
            url: auth.homeserverUrl,
            software,
            spec,
            calling,
            slidingKnownSupported: isSlidingSyncKnownSupported(userId),
            isOAuth: isOAuthSession(),
        });
    }

    $effect(() => {
        const userId = auth.userId;
        if (!userId) return;
        untrack(() => {
            loadSummary(userId).catch(() => {
                if (summary === null) summary = [];
            });
        });
    });

    const actions = $derived([
        {
            key: "explore",
            label: t("roomDirectory.exploreRooms"),
            icon: Compass,
            run: openExplore,
        },
        {
            key: "dm",
            label: t("quickActions.newDm"),
            icon: MessageCircle,
            run: () => onQuickAction("create-dm"),
        },
        {
            key: "join",
            label: t("quickActions.joinRoomByAddress"),
            icon: Link,
            run: () => onQuickAction("join-room"),
        },
        {
            key: "create",
            label: t("quickActions.createNewRoom"),
            icon: Plus,
            run: () => onQuickAction("create-room"),
        },
    ]);
</script>

<div class="relative flex-1 flex flex-col min-w-0 overflow-hidden">
    {#if isMobile}
        <div
            class="h-12 flex items-center gap-2 px-3 border-b border-zam-backgroundTertiary shrink-0"
        >
            <button
                onclick={onMenuOpen}
                class="icon-button relative p-1.5"
                aria-label={t("common.openRoomList")}
            >
                <Menu size={20} />
                <MenuAttentionDot />
            </button>
            <span class="font-semibold text-zam-textPrimary truncate min-w-0"
                >{title}</span
            >
            <RoomlessTools />
        </div>
    {:else}
        <div class="flex px-4 pt-3 shrink-0">
            <RoomlessTools search="label" />
        </div>
    {/if}

    <div class="flex-1 overflow-y-auto p-6 sm:p-8">
        <div
            class="min-h-full max-w-xl mx-auto flex flex-col items-center text-center gap-6"
        >
            <!-- Spacers above the content and above the footer centre the
                 content in the free space and keep the footer at the bottom. -->
            <div class="flex-1" aria-hidden="true"></div>
            <!-- Zam foreground mark, muted. Inline so it inherits currentColor. -->
            <svg
                class="w-24 h-24 sm:w-32 sm:h-32 text-zam-textMuted opacity-40 shrink-0"
                viewBox="0 0 566.92913 566.92915"
                fill="currentColor"
                aria-hidden="true"
                focusable="false"
            >
                <path
                    fill-rule="evenodd"
                    d="M 283.46456,60 C 126.91017,60 0,158.78512 0,280.6632 0,402.45054 126.72349,501.17672 283.11727,501.32356 v 0.006 h 0.34729 94.49007 188.97451 l -102.06,-51.12318 c 62.35818,-40.47611 102.06,-101.3911 102.06,-169.54284 0,-121.87812 -126.91019,-220.663242 -283.46458,-220.663242 z M 157.52015,186.06018 c 17.50204,0 31.68869,14.18668 31.68869,31.68869 0,17.50205 -14.18665,31.6887 -31.68869,31.6887 -17.50205,0 -31.68869,-14.18665 -31.68869,-31.6887 0,-17.50201 14.18664,-31.68869 31.68869,-31.68869 z m 252.0074,0 c 17.44424,0 31.57294,14.18665 31.57294,31.68869 0,17.50206 -14.1287,31.6887 -31.57294,31.6887 -17.44421,0 -31.57292,-14.18664 -31.57292,-31.6887 0,-17.50204 14.12871,-31.68869 31.57292,-31.68869 z M 189.21449,312.12035 H 377.949 c 8e-5,0.0389 0.006,0.0769 0.006,0.1158 0,34.6764 -42.25363,62.80137 -94.37431,62.80137 -52.12064,2e-5 -94.37149,-28.12497 -94.37149,-62.80137 0,-0.0389 0.006,-0.0769 0.006,-0.1158 z"
                />
            </svg>

            <h1 class="text-3xl font-bold text-zam-textPrimary">{title}</h1>

            {#if isMobile}
                <button
                    onclick={onMenuOpen}
                    class="flex items-center gap-2 px-4 py-2 rounded-full bg-zam-backgroundSecondary text-sm text-zam-textMuted"
                >
                    <span class="home-swipe-nudge flex text-zam-accent">
                        <ChevronRight size={18} />
                    </span>
                    {t("homeLanding.swipeHint")}
                </button>
            {/if}

            <div class="w-full grid grid-cols-1 sm:grid-cols-2 gap-3">
                {#each actions as action (action.key)}
                    {@const Icon = action.icon}
                    <button
                        onclick={action.run}
                        class="flex items-center gap-4 p-4 min-h-[4.5rem] rounded-lg bg-zam-backgroundSecondary hover:bg-hover text-start transition-colors"
                    >
                        <span
                            class="shrink-0 w-11 h-11 rounded-full bg-zam-background flex items-center justify-center text-zam-accent"
                            aria-hidden="true"
                        >
                            <Icon size={22} />
                        </span>
                        <span class="font-semibold text-zam-textPrimary"
                            >{action.label}</span
                        >
                    </button>
                {/each}
            </div>

            {#if homeLinks.length > 0}
                <section
                    class="w-full text-start"
                    aria-labelledby="home-links-heading"
                >
                    <h2
                        id="home-links-heading"
                        class="text-xs font-semibold uppercase tracking-wide text-zam-textMuted mb-3"
                    >
                        {t("homeLanding.links")}
                    </h2>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {#each homeLinks as link, i (i)}
                            <a
                                href={link.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                class="flex items-center gap-4 p-3 min-w-0 rounded-lg bg-zam-backgroundSecondary hover:bg-hover transition-colors"
                            >
                                <span
                                    class="shrink-0 w-11 h-11 rounded-full overflow-hidden bg-zam-background flex items-center justify-center text-xl text-zam-accent"
                                    aria-hidden="true"
                                >
                                    {#if link.icon}
                                        {@html renderPlainTextWithTwemoji(
                                            link.icon,
                                        )}
                                    {:else}
                                        <ExternalLink size={20} />
                                    {/if}
                                </span>
                                <span class="min-w-0">
                                    <span
                                        class="block truncate font-semibold text-zam-textPrimary"
                                        >{link.name}</span
                                    >
                                    <span
                                        class="block truncate text-sm text-zam-textMuted"
                                        >{link.host}</span
                                    >
                                </span>
                            </a>
                        {/each}
                    </div>
                </section>
            {/if}

            <div class="flex-1" aria-hidden="true"></div>

            <section
                class="w-full text-start pt-2 border-t border-zam-backgroundTertiary"
                aria-labelledby="home-homeserver-heading"
            >
                <h2
                    id="home-homeserver-heading"
                    class="text-xs font-semibold uppercase tracking-wide text-zam-textMuted mt-4 mb-3"
                >
                    {t("homeLanding.homeserver.heading")}
                </h2>
                {#if summary === null}
                    <LoadingMessage
                        message={t("serverSettings.scanningServer")}
                    />
                {:else}
                    <dl class="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
                        {#each summary as row (row.key)}
                            <div
                                class="flex items-center justify-between gap-3 min-w-0"
                            >
                                <dt
                                    class="text-xs sm:text-sm text-zam-textMuted shrink-0"
                                >
                                    {row.label}
                                </dt>
                                {#if row.kind === "value"}
                                    <dd
                                        class="text-sm text-zam-textSecondary min-w-0 truncate"
                                        class:font-mono={row.key === "url" ||
                                            row.key === "software"}
                                        title={row.value}
                                    >
                                        {row.value}
                                    </dd>
                                {:else if row.support === "yes"}
                                    <dd
                                        class="shrink-0 flex items-center"
                                        title={t("serverSettings.supported")}
                                    >
                                        <Check
                                            size={16}
                                            class="text-zam-textPositive"
                                            aria-hidden="true"
                                        />
                                        <span class="sr-only"
                                            >{t(
                                                "serverSettings.supported",
                                            )}</span
                                        >
                                    </dd>
                                {:else if row.support === "no"}
                                    <dd
                                        class="shrink-0 flex items-center"
                                        title={t("serverSettings.notSupported")}
                                    >
                                        <X
                                            size={16}
                                            class="text-zam-danger"
                                            aria-hidden="true"
                                        />
                                        <span class="sr-only"
                                            >{t(
                                                "serverSettings.notSupported",
                                            )}</span
                                        >
                                    </dd>
                                {:else}
                                    <dd
                                        class="shrink-0 flex items-center text-sm text-zam-textMuted"
                                        title={t("serverSettings.unknown")}
                                    >
                                        <span aria-hidden="true">?</span>
                                        <span class="sr-only"
                                            >{t("serverSettings.unknown")}</span
                                        >
                                    </dd>
                                {/if}
                            </div>
                        {/each}
                    </dl>
                {/if}
                <button
                    onclick={() => openAppSettingsTab("server")}
                    class="mt-3 text-xs text-zam-accent hover:underline"
                >
                    {t("homeLanding.homeserver.moreDetails")}
                </button>
            </section>
        </div>
    </div>
</div>

{#if exploreOpen}
    <Portal>
        <RoomDirectory />
    </Portal>
{/if}

<style>
    .home-swipe-nudge {
        animation: home-swipe-nudge 1.6s ease-in-out infinite;
    }
    :global([dir="rtl"]) .home-swipe-nudge {
        transform: scaleX(-1);
        animation: none;
    }
    @keyframes home-swipe-nudge {
        0%,
        100% {
            transform: translateX(0);
        }
        50% {
            transform: translateX(4px);
        }
    }
    @media (prefers-reduced-motion: reduce) {
        .home-swipe-nudge {
            animation: none;
        }
    }
</style>

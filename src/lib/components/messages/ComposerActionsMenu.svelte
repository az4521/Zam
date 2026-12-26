<script lang="ts">
    import { t } from "$lib/i18n";
    import { pluginRegistry } from "$lib/stores/plugins.svelte";
    import { mergeComposerActions } from "$lib/utils/pluginComposer";
    import { invitableGames } from "$lib/stores/richPresence.svelte";

    import {
        AudioLines,
        Camera,
        CalendarClock,
        ChartColumn,
        Check,
        Clock,
        FileText,
        Gamepad2,
        Image,
        LayoutGrid,
        MapPin,
        Menu,
        MessageSquareText,
        Mic,
        Send,
        Video,
    } from "lucide-svelte";
    import GalleryGrid from "$lib/components/messages/GalleryGrid.svelte";
    import type { GalleryItem, GalleryPickState } from "$lib/nativeGallery";
    import type { IconComponent } from "$lib/utils/settingsIcons";

    interface Props {
        /** `sheet`: the photo grid and a bar of buttons, in the phone apps. */
        layout?: "menu" | "sheet";
        roomId: string;
        onClose: () => void;
        onUpload: () => void;
        onPickPhotos?: () => void;
        onTakePhoto?: () => void;
        /** Set where the camera button takes only photos. */
        onRecordVideo?: () => void;
        onSendDirectly?: () => void;
        onCreatePoll?: () => void;
        /** Set only when the room has a sound pack available. */
        onSendSound?: () => void;
        onRecordVoice?: () => void;
        onShareLocation?: () => void;
        onCreateThread?: () => void;
        onInviteToGame?: () => void;
        onInsertTimestamp?: () => void;
        onScheduleMessage?: () => void;
        /** Set only when the user may manage the room's widgets. */
        onAddWidget?: () => void;
        /** For the photo grid of the sheet. */
        galleryPickState?: (uri: string) => GalleryPickState | undefined;
        /** How many photos are picked; from one on, the sheet has a Done button. */
        galleryPickCount?: number;
        onToggleGalleryItem?: (
            item: GalleryItem,
            thumbnailUrl?: string,
        ) => void;
    }
    let {
        layout = "menu",
        roomId,
        onClose,
        onUpload,
        onPickPhotos,
        onTakePhoto,
        onRecordVideo,
        onSendDirectly,
        onCreatePoll,
        onSendSound,
        onRecordVoice,
        onShareLocation,
        onCreateThread,
        onInviteToGame,
        onInsertTimestamp,
        onScheduleMessage,
        onAddWidget,
        galleryPickState,
        galleryPickCount = 0,
        onToggleGalleryItem,
    }: Props = $props();

    const FALLBACK_ICON =
        "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm1 10h-2v-6h2v6z";
    const items = $derived.by(() => {
        void pluginRegistry.tick;
        const core = [
            ...(onTakePhoto
                ? [
                      {
                          key: "camera",
                          label: t("composerActionsMenu.camera"),
                          run: () => onTakePhoto?.(),
                          icon: "M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4zM9 2 7.17 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-3.17L15 2H9zm3 15a5 5 0 1 1 0-10 5 5 0 0 1 0 10z",
                      },
                  ]
                : []),
            ...(onRecordVideo
                ? [
                      {
                          key: "video",
                          label: t("composerActionsMenu.recordVideo"),
                          run: () => onRecordVideo?.(),
                          icon: "M17 10.5V7a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3.5l4 4v-11l-4 4z",
                      },
                  ]
                : []),
            ...(onPickPhotos
                ? [
                      {
                          key: "photos",
                          label: t("composerActionsMenu.photosAndVideos"),
                          run: () => onPickPhotos?.(),
                          icon: "M21 19V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2zM8.5 13.5l2.5 3 3.5-4.5 4.5 6H5l3.5-4.5z",
                      },
                  ]
                : []),
            {
                key: "upload",
                label: onPickPhotos
                    ? t("composerActionsMenu.files")
                    : t("composerActionsMenu.uploadAFile"),
                run: () => onUpload(),
                icon: "M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z",
            },
            ...(onSendDirectly
                ? [
                      {
                          key: "direct",
                          label: t("composerActionsMenu.sendFileDirectly"),
                          run: () => onSendDirectly?.(),
                          icon: "M2 21l21-9L2 3v7l15 2-15 2v7z",
                      },
                  ]
                : []),
            ...(onCreatePoll
                ? [
                      {
                          key: "poll",
                          label: t("composerActionsMenu.createPoll"),
                          run: () => onCreatePoll(),
                          icon: "M5 9.2h3V19H5V9.2zM10.6 5h2.8v14h-2.8V5zm5.6 8H19v6h-2.8v-6z",
                      },
                  ]
                : []),
            // Filled version of the lucide AudioLines bars (this menu fills its icons).
            ...(onSendSound
                ? [
                      {
                          key: "sound",
                          label: t("common.sounds"),
                          run: () => onSendSound?.(),
                          icon: "M1 9a1 1 0 0 1 2 0v5a1 1 0 0 1-2 0zM5 5a1 1 0 0 1 2 0v13a1 1 0 0 1-2 0zM9 2a1 1 0 0 1 2 0v20a1 1 0 0 1-2 0zM13 7a1 1 0 0 1 2 0v9a1 1 0 0 1-2 0zM17 4a1 1 0 0 1 2 0v15a1 1 0 0 1-2 0zM21 9a1 1 0 0 1 2 0v5a1 1 0 0 1-2 0z",
                      },
                  ]
                : []),
            // Only with a running game someone could be invited to.
            ...(onInviteToGame && invitableGames().length > 0
                ? [
                      {
                          key: "invite-game",
                          label: t("composerActionsMenu.inviteToGame"),
                          run: () => onInviteToGame?.(),
                          icon: "M21 6H3c-1.1 0-2 .9-2 2v8c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm-10 7H8v3H6v-3H3v-2h3V8h2v3h3v2zm4.5 2c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm4-3c-.83 0-1.5-.67-1.5-1.5S18.67 9 19.5 9s1.5.67 1.5 1.5-.67 1.5-1.5 1.5z",
                      },
                  ]
                : []),
            ...(onRecordVoice
                ? [
                      {
                          key: "voice",
                          label: t("composerActionsMenu.recordVoiceMessage"),
                          run: () => onRecordVoice?.(),
                          icon: "M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2z",
                      },
                  ]
                : []),
            ...(onShareLocation
                ? [
                      {
                          key: "location",
                          label: t("composerActionsMenu.shareLocation"),
                          run: () => onShareLocation?.(),
                          icon: "M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z",
                      },
                  ]
                : []),
            ...(onScheduleMessage
                ? [
                      {
                          key: "schedule",
                          label: t("composerActionsMenu.scheduleMessage"),
                          run: () => onScheduleMessage?.(),
                          icon: "M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z",
                      },
                  ]
                : []),
            ...(onInsertTimestamp
                ? [
                      {
                          key: "timestamp",
                          label: t("composerActionsMenu.insertTimestamp"),
                          run: () => onInsertTimestamp?.(),
                          icon: "M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z",
                      },
                  ]
                : []),
            ...(onCreateThread
                ? [
                      {
                          key: "thread",
                          label: t("composerActionsMenu.createThread"),
                          run: () => onCreateThread?.(),
                          icon: "M21 6h-2v9H6v2c0 .55.45 1 1 1h11l4 4V7c0-.55-.45-1-1-1zm-4 6V3c0-.55-.45-1-1-1H3c-.55 0-1 .45-1 1v14l4-4h10c.55 0 1-.45 1-1z",
                      },
                  ]
                : []),
            // Filled 2x2 grid, the lucide LayoutGrid shape in this menu's fill style.
            ...(onAddWidget
                ? [
                      {
                          key: "widget",
                          label: t("widgets.add"),
                          run: () => onAddWidget?.(),
                          icon: "M3 3h8v8H3V3zm10 0h8v8h-8V3zM3 13h8v8H3v-8zm10 0h8v8h-8v-8z",
                      },
                  ]
                : []),
        ];
        return mergeComposerActions(
            core,
            pluginRegistry.composerActions,
            roomId,
        ).map((item) => ({ ...item, icon: item.icon || FALLBACK_ICON }));
    });
    const SHEET_ICONS: Record<string, IconComponent> = {
        video: Video,
        voice: Mic,
        poll: ChartColumn,
        location: MapPin,
        timestamp: Clock,
        schedule: CalendarClock,
        sound: AudioLines,
        "invite-game": Gamepad2,
        widget: LayoutGrid,
        direct: Send,
        thread: MessageSquareText,
    };
    // These are in the bar at the bottom of the sheet.
    const BAR_KEYS = ["photos", "upload", "camera"];

    type Item = (typeof items)[number];
    // A plugin may use any key, so only the built-in actions have one here.
    const keyOf = (item: Item) => ("entryId" in item ? "" : item.key);
    const byKey = (key: string) => items.find((item) => keyOf(item) === key);
    const moreItems = $derived(
        items.filter((item) => !BAR_KEYS.includes(keyOf(item))),
    );

    let sheetTab = $state<"photos" | "more">("photos");
    const showsPhotos = $derived(
        sheetTab === "photos" && !!onToggleGalleryItem && !!galleryPickState,
    );

    interface BarButton {
        label: string;
        icon: IconComponent;
        /** Set for a button that switches the page above. */
        tab?: "photos" | "more";
        run: () => void;
    }

    const barButtons = $derived.by(() => {
        const action = (key: string, icon: IconComponent): BarButton[] => {
            const item = byKey(key);
            if (!item) return [];
            return [{ label: item.label, icon, run: () => choose(item.run) }];
        };
        return [
            {
                label: t("composerActionsMenu.photosAndVideos"),
                icon: Image,
                tab: "photos",
                run: () => (sheetTab = "photos"),
            } satisfies BarButton,
            ...action("upload", FileText),
            ...action("camera", Camera),
            {
                label: t("composerActionsMenu.more"),
                icon: Menu,
                tab: "more",
                run: () => (sheetTab = "more"),
            } satisfies BarButton,
        ];
    });

    function choose(run: () => void | Promise<void>) {
        // Close this menu FIRST — it shares the single modal slot, so if `run`
        // opens another modal (e.g. the create-poll dialog), closing afterwards
        // would tear that freshly-opened modal right back down.
        onClose();
        try {
            const r = run();
            if (r && typeof (r as Promise<void>).then === "function")
                (r as Promise<void>).catch((err) =>
                    console.error("[zam] composer action threw", err),
                );
        } catch (err) {
            console.error("[zam] composer action threw", err);
        }
    }
</script>

{#if layout === "sheet"}
    <!-- The list of actions sets the height, also while the photos cover it: all
         of its rows fit, and switching the page does not resize the sheet. Only
         on a screen too short for the list does it scroll. The 2rem are the
         sheet's grab handle and border. -->
    <div
        class="relative flex flex-col min-h-[58vh] max-h-[calc(85vh_-_2rem_-_env(safe-area-inset-bottom,0px))]"
    >
        <div
            class="flex-1 min-h-0 overflow-y-auto overscroll-contain scrollbar-hide px-3 pb-20 {showsPhotos
                ? 'invisible'
                : ''}"
        >
            <div role="menu" class="row-group">
                {#each moreItems as item ("entryId" in item ? item.entryId : item.key)}
                    {@const Icon = SHEET_ICONS[keyOf(item)]}
                    <button
                        role="menuitem"
                        onclick={() => choose(item.run)}
                        class="min-h-11 flex items-center gap-3 px-3.5 text-start text-[15px] text-zam-textPrimary hover:bg-hover"
                    >
                        {#if Icon}
                            <Icon
                                size={20}
                                class="flex-shrink-0 text-zam-textMuted"
                            />
                        {:else}
                            <svg
                                class="w-5 h-5 text-zam-textMuted flex-shrink-0"
                                fill="currentColor"
                                viewBox="0 0 24 24"><path d={item.icon} /></svg
                            >
                        {/if}
                        <span class="min-w-0 truncate">{item.label}</span>
                    </button>
                {/each}
            </div>
        </div>
        {#if showsPhotos && onToggleGalleryItem && galleryPickState}
            <div class="absolute inset-0">
                <GalleryGrid
                    pickState={galleryPickState}
                    onToggle={onToggleGalleryItem}
                />
            </div>
            {#if galleryPickCount > 0}
                <!-- The picked photos are already attached, so this only closes. -->
                <button
                    type="button"
                    onclick={onClose}
                    class="absolute bottom-[4.75rem] end-4 h-12 ps-4 pe-5 flex items-center gap-2 rounded-full bg-zam-accent text-white text-[15px] font-medium shadow-xl active:brightness-125"
                >
                    <Check size={20} strokeWidth={3} />
                    <span
                        >{t("securitySettings.done")} ({galleryPickCount})</span
                    >
                </button>
            {/if}
        {/if}
        <div
            class="absolute bottom-2 inset-x-4 h-14 flex overflow-hidden rounded-xl bg-zam-backgroundSecondary border border-zam-divider shadow-xl"
        >
            {#each barButtons as button (button.label)}
                <button
                    type="button"
                    onclick={button.run}
                    aria-label={button.label}
                    aria-current={button.tab === sheetTab ? "true" : undefined}
                    class="relative flex-1 min-w-0 grid place-items-center focus-visible:-outline-offset-2 hover:bg-hover {button.tab ===
                    sheetTab
                        ? 'text-zam-textPrimary'
                        : 'text-zam-textMuted'}"
                >
                    <button.icon size={24} />
                    {#if button.tab === sheetTab}
                        <span
                            class="absolute bottom-0 inset-x-0 h-[3px] bg-zam-textPrimary"
                        ></span>
                    {/if}
                </button>
            {/each}
        </div>
    </div>
{:else}
    <div
        class="w-52 bg-zam-backgroundSecondary border border-zam-divider rounded-lg overflow-hidden shadow-lg py-1"
        role="menu"
    >
        {#each items as item ("entryId" in item ? item.entryId : item.key)}
            <button
                role="menuitem"
                onclick={() => choose(item.run)}
                class="w-full flex items-center gap-2.5 px-3 py-2 text-start text-sm text-zam-textPrimary hover:bg-hover transition-colors"
            >
                <svg
                    class="w-5 h-5 text-zam-textMuted flex-shrink-0"
                    fill="currentColor"
                    viewBox="0 0 24 24"><path d={item.icon} /></svg
                >
                {item.label}
            </button>
        {/each}
    </div>
{/if}

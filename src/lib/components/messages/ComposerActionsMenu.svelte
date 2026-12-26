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
        Clock,
        File,
        Gamepad2,
        Image,
        LayoutGrid,
        MapPin,
        MessageSquareText,
        Mic,
        Send,
    } from "lucide-svelte";
    import type { IconComponent } from "$lib/utils/settingsIcons";

    interface Props {
        /** `sheet`: large buttons and a grid, for a bottom sheet on phones. */
        layout?: "menu" | "sheet";
        roomId: string;
        onClose: () => void;
        onUpload: () => void;
        onPickPhotos?: () => void;
        onTakePhoto?: () => void;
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
    }
    let {
        layout = "menu",
        roomId,
        onClose,
        onUpload,
        onPickPhotos,
        onTakePhoto,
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
    // How the sheet shows each action: a shorter name and a coloured icon.
    const SHEET_LOOK: Record<
        string,
        { icon: IconComponent; color?: string; label?: string }
    > = {
        upload: { icon: File, label: t("composerActionsMenu.files") },
        photos: { icon: Image },
        camera: { icon: Camera },
        voice: {
            icon: Mic,
            color: "text-zam-danger",
            label: t("composerActionsMenu.voiceMessage"),
        },
        poll: {
            icon: ChartColumn,
            color: "text-zam-accent",
            label: t("composerActionsMenu.poll"),
        },
        location: {
            icon: MapPin,
            color: "text-zam-online",
            label: t("composerActionsMenu.location"),
        },
        thread: {
            icon: MessageSquareText,
            color: "text-zam-accent",
            label: t("composerActionsMenu.thread"),
        },
        timestamp: {
            icon: Clock,
            color: "text-zam-idle",
            label: t("composerActionsMenu.timestamp"),
        },
        schedule: { icon: CalendarClock, color: "text-zam-idle" },
        sound: { icon: AudioLines, color: "text-zam-online" },
        "invite-game": { icon: Gamepad2 },
        widget: { icon: LayoutGrid, label: t("composerActionsMenu.widget") },
        direct: { icon: Send },
    };
    const LARGE_KEYS = ["upload", "photos", "camera"];
    const SMALL_KEYS = Object.keys(SHEET_LOOK).filter(
        (key) => !LARGE_KEYS.includes(key),
    );

    type Item = (typeof items)[number];
    const keyOf = (item: Item) => ("entryId" in item ? "" : item.key);

    function inOrder(keys: string[]): Item[] {
        return keys.flatMap(
            (key) => items.find((item) => keyOf(item) === key) ?? [],
        );
    }

    const largeItems = $derived(inOrder(LARGE_KEYS));
    const smallItems = $derived([
        ...inOrder(SMALL_KEYS),
        // plugin actions come last
        ...items.filter((item) => !(keyOf(item) in SHEET_LOOK)),
    ]);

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

{#snippet sheetIcon(item: Item, color: string)}
    {@const look = SHEET_LOOK[keyOf(item)]}
    {#if look}
        <look.icon size={20} class="flex-shrink-0 {color}" />
    {:else}
        <svg
            class="w-5 h-5 text-zam-textMuted flex-shrink-0"
            fill="currentColor"
            viewBox="0 0 24 24"><path d={item.icon} /></svg
        >
    {/if}
{/snippet}

{#if layout === "sheet"}
    <div role="menu" class="px-3 pb-2">
        <div class="grid grid-cols-2 gap-x-2 px-1 pb-2">
            {#each smallItems as item ("entryId" in item ? item.entryId : item.key)}
                {@const look = SHEET_LOOK[keyOf(item)]}
                <button
                    role="menuitem"
                    onclick={() => choose(item.run)}
                    class="min-w-0 h-11 flex items-center gap-3 rounded text-start text-[15px] text-zam-textPrimary active:bg-zam-messageHover"
                >
                    {@render sheetIcon(
                        item,
                        look?.color ?? "text-zam-textMuted",
                    )}
                    <span class="min-w-0 truncate"
                        >{look?.label ?? item.label}</span
                    >
                </button>
            {/each}
        </div>
        <div class="attachment-buttons flex gap-0.5">
            {#each largeItems as item (keyOf(item))}
                <button
                    role="menuitem"
                    onclick={() => choose(item.run)}
                    class="flex-1 min-w-0 h-16 flex flex-col items-center justify-center gap-1.5 rounded bg-zam-raisedInSheet text-xs font-medium text-zam-textPrimary active:brightness-125"
                >
                    {@render sheetIcon(item, "")}
                    <span class="max-w-full truncate px-1"
                        >{SHEET_LOOK[keyOf(item)].label ?? item.label}</span
                    >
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
                class="w-full flex items-center gap-2.5 px-3 py-2 text-start text-sm text-zam-textPrimary hover:bg-zam-messageHover transition-colors"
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

<style>
    /* the corners of a group of rows, turned on its side */
    .attachment-buttons > :first-child {
        border-start-start-radius: 16px;
        border-end-start-radius: 16px;
    }

    .attachment-buttons > :last-child {
        border-start-end-radius: 16px;
        border-end-end-radius: 16px;
    }
</style>

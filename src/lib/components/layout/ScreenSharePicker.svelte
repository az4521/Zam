<script lang="ts">
    import Select from "$lib/components/ui/Select.svelte";
    import { t } from "$lib/i18n";
    import { ChevronDown, ChevronRight } from "lucide-svelte";
    // Electron-only. The main process arbitrates getDisplayMedia() and pushes
    // the screen/window list here; this dialog collects the choice and sends it
    // back. It deliberately does NOT join the shared modal slot: it exists only
    // on desktop (no mobile back button to route), it is driven by a main-process
    // request rather than by app navigation, and it must be dismissable even if
    // another layer holds the slot.
    import Portal from "$lib/components/ui/Portal.svelte";
    import { focusTrap } from "$lib/actions/focusTrap";
    import {
        onScreenShareRequest,
        onScreenShareCancel,
        onScreenShareAudioApps,
        respondToScreenShare,
    } from "$lib/desktopScreenShare";
    import {
        shapeDisplaySources,
        groupDisplaySources,
        shareAudioOptions,
        defaultShareAudioChoice,
        type DisplaySource,
        withShareApps,
        type ShareAudioOffer,
    } from "$lib/utils/displaySources";
    import { settingsState } from "$lib/stores/settings.svelte";
    import { syncNativeShareConfig } from "$lib/matrix/livekitCall";
    import ScreenShareQualityChips from "./ScreenShareQualityChips.svelte";
    import { SCREEN_RESOLUTIONS } from "$lib/utils/voiceCall";

    // Quality used to be a separate popover before this dialog; it lives
    // here now so a share is one dialog. Changes apply once the share starts
    // (setScreenShareEnabled), and live from the share's gear afterwards.
    let showQuality = $state(false);

    let requestId = $state<number | null>(null);
    let sources = $state<DisplaySource[]>([]);
    // The share's audio, chosen before clicking a source (a click shares).
    let audioOffer = $state<ShareAudioOffer | null>(null);
    const audioOptions = $derived(shareAudioOptions(audioOffer));
    let audioChoice = $state("none");

    const groups = $derived(groupDisplaySources(sources));
    const generalAudio = $derived(audioOptions.filter((o) => !o.app));
    const appAudio = $derived(audioOptions.filter((o) => o.app));

    // Subscribe once on mount; no reactive reads, so this effect never re-runs.
    $effect(() => {
        const unsubRequest = onScreenShareRequest((req) => {
            requestId = req.requestId;
            sources = shapeDisplaySources(req.sources);
            audioOffer = req.audio ?? null;
            audioChoice = defaultShareAudioChoice(
                audioOptions,
                settingsState.shareSystemAudio,
            );
        });
        const unsubCancel = onScreenShareCancel((id) => {
            if (requestId === id) close();
        });
        const unsubApps = onScreenShareAudioApps((update) => {
            if (requestId !== update.requestId || !audioOffer) return;
            audioOffer = withShareApps(audioOffer, update.apps, audioChoice);
        });
        return () => {
            unsubApps();
            unsubRequest();
            unsubCancel();
        };
    });

    function close() {
        requestId = null;
        sources = [];
        audioOffer = null;
    }

    function pick(source: DisplaySource) {
        if (requestId === null) return;
        syncNativeShareConfig();
        respondToScreenShare(
            requestId,
            source.id,
            source.name,
            audioOptions.length ? audioChoice : "none",
        );
        close();
    }

    function cancel() {
        if (requestId === null) return;
        respondToScreenShare(requestId, null);
        close();
    }
</script>

{#if requestId !== null}
    <Portal>
        <div
            class="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 p-4"
            role="presentation"
            onclick={(e) => {
                if (e.target === e.currentTarget) cancel();
            }}
        >
            <div
                class="flex max-h-[80vh] w-full max-w-3xl flex-col overflow-hidden rounded-lg bg-zam-backgroundSecondary shadow-xl"
                role="dialog"
                aria-modal="true"
                aria-labelledby="screenshare-picker-title"
                use:focusTrap={{ onEscape: cancel }}
            >
                <div class="border-b border-zam-divider px-4 py-3">
                    <h2
                        id="screenshare-picker-title"
                        class="text-base font-semibold text-zam-textPrimary"
                    >
                        {t("screenSharePicker.chooseWhatToShare")}
                    </h2>
                </div>

                <div class="flex-1 overflow-y-auto px-4 py-3">
                    {#each [{ label: t("screenSharePicker.screens"), items: groups.screens }, { label: t("screenSharePicker.windows"), items: groups.windows }] as group (group.label)}
                        {#if group.items.length}
                            <h3
                                class="mb-2 mt-1 text-xs font-semibold uppercase tracking-wide text-zam-textMuted"
                            >
                                {group.label}
                            </h3>
                            <div
                                class="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-3"
                            >
                                {#each group.items as source (source.id)}
                                    <button
                                        type="button"
                                        class="group flex flex-col overflow-hidden rounded border border-transparent bg-zam-background text-start hover:border-zam-accent focus-visible:border-zam-accent"
                                        onclick={() => pick(source)}
                                    >
                                        <div
                                            class="flex aspect-video w-full items-center justify-center bg-black/40"
                                        >
                                            {#if source.thumbnailDataUrl}
                                                <img
                                                    src={source.thumbnailDataUrl}
                                                    alt=""
                                                    class="max-h-full max-w-full object-contain"
                                                />
                                            {:else}
                                                <span
                                                    class="text-xs text-zam-textMuted"
                                                    >{t(
                                                        "screenSharePicker.noPreview",
                                                    )}</span
                                                >
                                            {/if}
                                        </div>
                                        <span
                                            class="truncate px-2 py-1.5 text-xs text-zam-textSecondary group-hover:text-zam-textPrimary"
                                            title={source.name}
                                        >
                                            {source.name}
                                        </span>
                                    </button>
                                {/each}
                            </div>
                        {/if}
                    {/each}
                </div>

                {#if showQuality}
                    <div
                        id="screenshare-picker-quality"
                        class="border-t border-zam-divider px-4 py-3 space-y-3 max-h-[40vh] overflow-y-auto"
                    >
                        <ScreenShareQualityChips />
                    </div>
                {/if}
                <div
                    class="flex flex-wrap items-center justify-end gap-2 border-t border-zam-divider px-4 py-3"
                >
                    <button
                        type="button"
                        onclick={() => (showQuality = !showQuality)}
                        aria-expanded={showQuality}
                        aria-controls="screenshare-picker-quality"
                        class="me-auto rounded px-3 py-2 text-sm text-zam-textSecondary hover:text-zam-textPrimary hover:bg-zam-messageHover"
                        >{#if showQuality}<ChevronDown
                                size={12}
                                class="inline-block align-[-2px]"
                            />{:else}<ChevronRight
                                size={12}
                                class="inline-block align-[-2px]"
                            />{/if}
                        {t("screenSharePicker.quality", {
                            quality: `${SCREEN_RESOLUTIONS.find((r) => r.key === settingsState.screenShareResolution)?.label ?? settingsState.screenShareResolution} · ${settingsState.screenShareFps} fps`,
                        })}</button
                    >
                    {#if audioOptions.length}
                        <label
                            class="flex min-w-0 max-w-full items-center gap-2 text-sm text-zam-textSecondary"
                        >
                            {t("screenSharePicker.audio")}
                            <Select
                                label={t("screenSharePicker.audio")}
                                class="min-w-0 max-w-[20rem]"
                                bind:value={audioChoice}
                            >
                                {#each generalAudio as option (option.value)}
                                    <option value={option.value}
                                        >{option.label}</option
                                    >
                                {/each}
                                {#if appAudio.length}
                                    <optgroup
                                        label={t("screenSharePicker.audioApps")}
                                    >
                                        {#each appAudio as option (option.value)}
                                            <option value={option.value}
                                                >{option.label}</option
                                            >
                                        {/each}
                                    </optgroup>
                                {/if}
                            </Select>
                        </label>
                    {/if}
                    <button
                        type="button"
                        class="rounded px-4 py-2 text-sm text-zam-textSecondary hover:text-zam-textPrimary"
                        onclick={cancel}
                    >
                        {t("common.cancel")}
                    </button>
                </div>
            </div>
        </div>
    </Portal>
{/if}

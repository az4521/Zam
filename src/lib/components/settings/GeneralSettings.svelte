<script lang="ts">
    import { t } from "$lib/i18n";
    import { onMount } from "svelte";
    import ToggleSwitch from "$lib/components/ui/ToggleSwitch.svelte";
    import ProxySettings from "./ProxySettings.svelte";
    import { proxyBridge } from "$lib/proxyBridge";
    import {
        setMinimizeToTrayOnClose,
        settingsState,
    } from "$lib/stores/settings.svelte";
    import { isDesktopTray, setMinimizeToTray } from "$lib/desktopTray";

    const autostart =
        typeof window !== "undefined" ? window.desktop?.autostart : undefined;

    let autostartInfo = $state<DesktopAutostartInfo | null>(null);
    let autostartFailed = $state(false);

    onMount(() => {
        autostart
            ?.info()
            .then((info) => (autostartInfo = info))
            .catch(() => {});
    });

    function onToggleMinimizeToTray(next: boolean): void {
        setMinimizeToTrayOnClose(next);
        setMinimizeToTray(next);
    }

    async function onToggleStartMinimized(next: boolean): Promise<void> {
        if (!autostart?.setStartMinimized) return;
        try {
            autostartInfo = await autostart.setStartMinimized(next);
        } catch {
            // Left as it was: the switch shows the saved value.
        }
    }

    async function onToggleAutostart(next: boolean): Promise<void> {
        if (!autostart) return;
        autostartFailed = false;
        try {
            autostartInfo = await autostart.set(next);
            autostartFailed = autostartInfo.enabled !== next;
        } catch {
            autostartFailed = true;
        }
    }
</script>

<div class="space-y-6">
    {#if isDesktopTray()}
        <section data-setting-anchor="cust-behavior">
            <p
                class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-3"
            >
                {t("generalSettings.desktop")}
            </p>
            {#if autostartInfo?.available}
                <div
                    class="flex items-center gap-3 py-2 border-b border-zam-divider"
                >
                    <div class="flex-1 min-w-0">
                        <p class="text-sm text-zam-textPrimary">
                            {t("generalSettings.runAtStartup")}
                        </p>
                        <p class="text-xs text-zam-textMuted">
                            {t("generalSettings.startZamWhenYouLogIn")}
                        </p>
                        {#if autostartFailed}
                            <p class="text-xs text-zam-danger">
                                {t("generalSettings.runAtStartupFailed")}
                            </p>
                        {/if}
                    </div>
                    <ToggleSwitch
                        checked={autostartInfo.enabled}
                        onChange={onToggleAutostart}
                        label={t("generalSettings.runAtStartup")}
                    />
                </div>
                {#if autostart?.setStartMinimized && autostartInfo.startMinimized !== undefined}
                    <div
                        class="flex items-center gap-3 py-2 border-b border-zam-divider"
                    >
                        <div class="flex-1 min-w-0">
                            <p class="text-sm text-zam-textPrimary">
                                {t("generalSettings.startMinimized")}
                            </p>
                            <p class="text-xs text-zam-textMuted">
                                {t("generalSettings.startMinimizedDesc")}
                            </p>
                        </div>
                        <ToggleSwitch
                            checked={autostartInfo.startMinimized}
                            disabled={!autostartInfo.enabled}
                            onChange={onToggleStartMinimized}
                            label={t("generalSettings.startMinimized")}
                        />
                    </div>
                {/if}
            {/if}
            <div
                class="flex items-center gap-3 py-2 border-b border-zam-divider"
            >
                <div class="flex-1 min-w-0">
                    <p class="text-sm text-zam-textPrimary">
                        {t("generalSettings.minimiseToTrayOnClose")}
                    </p>
                    <p class="text-xs text-zam-textMuted">
                        {t("generalSettings.keepZamRunningInTheSystem")}
                    </p>
                </div>
                <ToggleSwitch
                    checked={settingsState.minimizeToTrayOnClose}
                    onChange={onToggleMinimizeToTray}
                    label={t("generalSettings.minimiseToTrayOnClose")}
                />
            </div>
        </section>
    {/if}
    {#if proxyBridge()}
        <ProxySettings />
    {:else if !isDesktopTray()}
        <p class="text-sm text-zam-textMuted">
            {t("generalSettings.noGeneralSettingsAreAvailableOn")}
        </p>
    {/if}
</div>

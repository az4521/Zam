<script lang="ts">
    import SettingRow from "$lib/components/settings/SettingRow.svelte";
    import LoadingMessage from "$lib/components/ui/LoadingMessage.svelte";
    import { t } from "$lib/i18n";
    import {
        getServerCapabilities,
        getServerVersions,
        probeCallingSupport,
    } from "$lib/matrix/client";
    import { auth } from "$lib/stores/auth.svelte";
    import {
        labelUnstableFeature,
        serverSupports,
        specAtLeast,
        type GatedFeature,
    } from "$lib/utils/serverCapabilities";

    type Support = "yes" | "no" | "unknown";
    interface FeatureRow {
        label: string;
        support: Support;
    }

    let loading = $state(true);
    let error = $state("");
    let specVersions = $state<string[]>([]);
    let features = $state<FeatureRow[]>([]);
    let roomVersion = $state("");
    let unstableLabels = $state<string[]>([]);
    let callingFeatures = $state<FeatureRow[]>([]);

    function supportLabel(support: Support): { text: string; cls: string } {
        if (support === "yes") {
            return {
                text: t("serverSettings.supported"),
                cls: "text-zam-textPositive",
            };
        }
        if (support === "no") {
            return {
                text: t("serverSettings.notSupported"),
                cls: "text-zam-danger",
            };
        }
        return {
            text: t("serverSettings.unknown"),
            cls: "text-zam-textMuted",
        };
    }

    async function load() {
        loading = true;
        error = "";
        try {
            const [versions, capabilities, calling] = await Promise.all([
                getServerVersions(),
                getServerCapabilities(),
                probeCallingSupport(),
            ]);
            specVersions = versions.versions;
            const gate = (feature: GatedFeature): Support =>
                serverSupports(feature, capabilities) ? "yes" : "no";
            features = [
                {
                    label: t("serverSettings.changePassword"),
                    support: gate("changePassword"),
                },
                {
                    label: t("serverSettings.changeDisplayName"),
                    support: gate("setDisplayName"),
                },
                {
                    label: t("serverSettings.changeAvatar"),
                    support: gate("setAvatarUrl"),
                },
                {
                    label: t("serverSettings.manageEmailsPhoneNumbers"),
                    support: gate("change3pid"),
                },
                {
                    label: t("serverSettings.threads"),
                    support: specAtLeast(versions.versions, "v1.4")
                        ? "yes"
                        : "unknown",
                },
                {
                    label: t("serverSettings.privateReadReceipts"),
                    support:
                        specAtLeast(versions.versions, "v1.4") ||
                        versions.unstableFeatures["org.matrix.msc2285.stable"]
                            ? "yes"
                            : "unknown",
                },
            ];
            roomVersion =
                (capabilities["m.room_versions"] as { default?: string })
                    ?.default ?? "";
            unstableLabels = Object.entries(versions.unstableFeatures)
                .filter(([, enabled]) => enabled)
                .map(([name]) => labelUnstableFeature(name))
                .sort((a, b) => a.localeCompare(b));
            const asSupport = (ok: boolean): Support => (ok ? "yes" : "no");
            callingFeatures = [
                {
                    label: t("serverSettings.sfuDiscoveryRtcFoci"),
                    support: asSupport(calling.rtcFoci),
                },
                {
                    label: t("serverSettings.delayedEventsCallCleanup"),
                    support: asSupport(calling.delayedEvents),
                },
            ];
        } catch (loadError) {
            error =
                (loadError as Error)?.message ??
                t("serverSettings.failedToReadServerCapabilities");
        } finally {
            loading = false;
        }
    }

    $effect(() => {
        load();
    });
</script>

{#snippet featureRows(rows: FeatureRow[])}
    <dl class="value-group">
        {#each rows as feature (feature.label)}
            {@const support = supportLabel(feature.support)}
            <dt class="text-sm text-zam-textPrimary">{feature.label}</dt>
            <dd class="text-xs font-semibold {support.cls}">{support.text}</dd>
        {/each}
    </dl>
{/snippet}

<div class="space-y-6">
    {#if loading}
        <LoadingMessage message={t("serverSettings.scanningServer")} />
    {:else if error}
        <div class="space-y-2">
            <p class="text-sm text-zam-danger">{error}</p>
            <button type="button" onclick={load} class="button button-secondary"
                >{t("common.retry")}</button
            >
        </div>
    {:else}
        <p class="text-xs text-zam-textMuted">
            {t("serverSettings.what")}
            <span class="text-zam-textSecondary">{auth.homeserverUrl}</span>
            {t("serverSettings.advertisesItemsMarkedUnknownArenT")}
        </p>

        <section>
            <p class="section-heading mb-3">
                {t("serverSettings.accountMessaging")}
            </p>
            {@render featureRows(features)}
        </section>

        <section>
            <p class="section-heading mb-3">
                {t("serverSettings.voiceVideoCallingMatrixrtc")}
            </p>
            {@render featureRows(callingFeatures)}
        </section>

        <section>
            <p class="section-heading mb-3">
                {t("serverSettings.server")}
            </p>
            <SettingRow title={t("serverSettings.latestSpecVersion")}>
                <span class="text-sm text-zam-textMuted select-text"
                    >{specVersions.at(-1) ?? "-"}</span
                >
            </SettingRow>
            {#if roomVersion}
                <SettingRow title={t("serverSettings.defaultRoomVersion")}>
                    <span class="text-sm text-zam-textMuted select-text"
                        >{roomVersion}</span
                    >
                </SettingRow>
            {/if}
        </section>

        {#if unstableLabels.length > 0}
            <section>
                <p class="section-heading mb-3">
                    {t("serverSettings.advertisedFeatures", {
                        length: unstableLabels.length,
                    })}
                </p>
                <div class="flex flex-wrap gap-1.5">
                    {#each unstableLabels as feature}
                        <span class="chip text-zam-textSecondary"
                            >{feature}</span
                        >
                    {/each}
                </div>
            </section>
        {/if}
    {/if}
</div>

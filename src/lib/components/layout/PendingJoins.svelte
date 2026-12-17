<script lang="ts">
    import { t } from "$lib/i18n";
    import { RotateCw, X } from "lucide-svelte";
    import Avatar from "$lib/components/ui/Avatar.svelte";
    import { mxcToHttp } from "$lib/matrix/client";
    import {
        dismissJoin,
        joinsState,
        retryJoin,
    } from "$lib/stores/joins.svelte";
    import { formatElapsed } from "$lib/utils/joinProgress";

    // The Join dialog shows the join it is attached to; this lists the rest,
    // in every view, until each one lands or is dismissed.
    const detached = $derived(joinsState.entries.filter((e) => !e.attached));
</script>

{#if detached.length > 0}
    <div class="mb-2" role="group" aria-label={t("joins.section")}>
        <p
            class="px-2 py-1 text-xs font-semibold text-zam-textMuted uppercase tracking-wide"
        >
            {t("joins.section")}
        </p>
        {#each detached as join (join.key)}
            <div
                class="flex items-center gap-2 pe-1 py-1.5"
                style="padding-inline-start: 0.5rem;"
            >
                <Avatar
                    src={mxcToHttp(join.avatarMxc, 64)}
                    name={join.label}
                    id={join.roomId ?? join.key}
                    size={32}
                    rounded="lg"
                />
                <span class="flex-1 min-w-0 flex flex-col">
                    <span
                        class="text-sm text-zam-textSecondary truncate"
                        title={join.label}>{join.label}</span
                    >
                    {#if join.status === "running"}
                        <!-- Only the phase is announced; the timer ticks
                             outside the live region. -->
                        <span class="text-xs text-zam-textMuted truncate">
                            <span aria-live="polite"
                                >{join.phase === "loading"
                                    ? t("joins.phaseLoading")
                                    : t("joins.phaseJoining")}</span
                            >
                            <span class="tabular-nums"
                                >{formatElapsed(
                                    joinsState.now - join.startedAt,
                                )}</span
                            >
                        </span>
                    {:else}
                        <span
                            class="text-xs text-zam-danger truncate"
                            role="alert"
                            title={join.error ?? undefined}
                            >{join.errorShort}</span
                        >
                    {/if}
                </span>
                {#if join.status === "failed"}
                    <button
                        onclick={() => void retryJoin(join.key)}
                        class="flex-shrink-0 p-1 rounded text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover transition-colors"
                        title={t("common.retry")}
                        aria-label={t("common.retry")}
                    >
                        <RotateCw size={14} />
                    </button>
                    <button
                        onclick={() => dismissJoin(join.key)}
                        class="flex-shrink-0 p-1 rounded text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover transition-colors"
                        title={t("joins.dismiss")}
                        aria-label={t("joins.dismiss")}
                    >
                        <X size={14} />
                    </button>
                {/if}
            </div>
        {/each}
    </div>
{/if}

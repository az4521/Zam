<script lang="ts">
    import DisclosureArrow from "$lib/components/ui/DisclosureArrow.svelte";
    import { intlLocale, t } from "$lib/i18n";
    import { onMount } from "svelte";
    import {
        APP_VERSION,
        fetchReleaseList,
        openReleasePage,
    } from "$lib/update";
    import {
        pickReleaseForVersion,
        type ChangelogRelease,
    } from "$lib/utils/changelog";
    import { GITHUB_OWNER, GITHUB_REPO } from "$lib/utils/androidUpdate";
    import ReleaseNotesBody from "./ReleaseNotesBody.svelte";

    let releases = $state<ChangelogRelease[]>([]);
    let loading = $state(true);
    let failed = $state(false);

    const current = $derived(pickReleaseForVersion(releases, APP_VERSION));
    const older = $derived(
        current ? releases.filter((r) => r !== current) : releases,
    );

    onMount(async () => {
        try {
            releases = await fetchReleaseList(10);
        } catch {
            failed = true;
        } finally {
            loading = false;
        }
    });

    function formatDate(iso: string): string {
        if (!iso) return "";
        const d = new Date(iso);
        return Number.isNaN(d.getTime())
            ? ""
            : d.toLocaleDateString(intlLocale());
    }
</script>

<section>
    <p
        class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-2"
    >
        {t("whatsNew.whatSNew")}
    </p>

    {#if loading}
        <p class="text-sm text-zam-textMuted">
            {t("whatsNew.loadingReleaseNotes")}
        </p>
    {:else if failed || releases.length === 0}
        <p class="text-sm text-zam-textMuted">
            {t("whatsNew.releaseNotesUnavailable")}
            <button
                type="button"
                class="underline text-zam-accent hover:text-zam-textPrimary"
                onclick={() =>
                    openReleasePage(
                        `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases`,
                    )}
            >
                {t("whatsNew.viewOnGithub")}
            </button>
        </p>
    {:else}
        {#if current}
            <div class="py-2 border-b border-zam-divider">
                <p class="text-sm font-semibold text-zam-textPrimary mb-1">
                    {current.name}
                    {#if formatDate(current.published_at)}
                        <span class="text-xs text-zam-textMuted font-normal">
                            · {formatDate(current.published_at)}
                        </span>
                    {/if}
                </p>
                <ReleaseNotesBody body={current.body} />
            </div>
        {/if}
        {#each older as r (r.tag_name)}
            <details class="py-2 border-b border-zam-divider">
                <summary
                    class="text-sm text-zam-textPrimary cursor-pointer select-none"
                    ><DisclosureArrow />
                    {r.name}
                    {#if formatDate(r.published_at)}
                        <span class="text-xs text-zam-textMuted">
                            · {formatDate(r.published_at)}
                        </span>
                    {/if}
                </summary>
                <div class="mt-1">
                    <ReleaseNotesBody body={r.body} />
                </div>
            </details>
        {/each}
    {/if}
</section>

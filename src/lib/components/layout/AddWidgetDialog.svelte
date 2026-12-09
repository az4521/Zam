<script lang="ts">
    import { t } from "$lib/i18n";
    import { onDestroy, onMount } from "svelte";
    import {
        addBundleWidget,
        addRoomWidget,
        prepareBundleFromBytes,
    } from "$lib/matrix/widgetHost";
    import {
        bundleNameFromFilename,
        isWidgetHtmlFile,
    } from "$lib/utils/widgetBundle";
    import { parseWidgetAddress } from "$lib/utils/widgetAdd";
    import { matrixErrorMessage } from "$lib/utils/knock";
    import { closeModal } from "$lib/stores/interface.svelte";
    import { showErrorToast, showToast } from "$lib/stores/toasts.svelte";
    import { pluginRepos } from "$lib/stores/plugins.svelte";
    import { mergeRepoList } from "$lib/plugins/repoList";
    import { fetchRepoIndex } from "$lib/plugins/repoIndex";
    import { installRepoWidget } from "$lib/plugins/widgetRepo";
    import type { WidgetIndexEntry } from "$lib/plugins/repo";
    import ModalDialog from "$lib/components/ui/ModalDialog.svelte";
    import Portal from "$lib/components/ui/Portal.svelte";

    // Add a widget to the room by URL. The "add-widget" modal slot is claimed by
    // openAddWidgetDialog; success and dismissal both go through closeModal.
    // onAdded runs before closeModal on success, while the slot is still ours.
    interface Props {
        roomId: string;
        onAdded?: () => void;
    }

    let { roomId, onAdded }: Props = $props();

    let url = $state("");
    let name = $state("");
    let saving = $state(false);
    let error = $state("");
    let urlEl = $state<HTMLInputElement | null>(null);
    let fileEl = $state<HTMLInputElement | null>(null);

    // Widgets published by the official and user plugin repos (index.json).
    type RepoWidgetGroup = {
        ref: string;
        widgets: WidgetIndexEntry[];
        error: string | null;
    };
    let repoLoading = $state(true);
    let repoGroups = $state<RepoWidgetGroup[]>([]);
    let repoAdding = $state<string | null>(null);
    let mounted = true;
    onDestroy(() => {
        mounted = false;
    });

    async function loadRepoWidgets() {
        const refs = mergeRepoList(pluginRepos.refs).map((r) => r.ref);
        repoGroups = await Promise.all(
            refs.map(async (ref): Promise<RepoWidgetGroup> => {
                try {
                    const index = await fetchRepoIndex(ref);
                    return { ref, widgets: index.widgets, error: null };
                } catch (err) {
                    return {
                        ref,
                        widgets: [],
                        error: (err as Error).message,
                    };
                }
            }),
        );
        repoLoading = false;
    }

    async function addFromRepo(repoRef: string, entry: WidgetIndexEntry) {
        if ((mounted && saving) || repoAdding) return;
        const key = `${repoRef}|${entry.id}`;
        repoAdding = key;
        error = "";
        try {
            await installRepoWidget(repoRef, entry.id, roomId);
            showToast(t("widgets.addDialog.added"), { tone: "accent" });
            if (mounted) {
                onAdded?.();
                closeModal();
            }
        } catch (err) {
            showErrorToast(
                matrixErrorMessage(err, t("widgets.repos.addFailed")),
                {
                    label: t("common.retry"),
                    run: () => void addFromRepo(repoRef, entry),
                },
            );
        } finally {
            repoAdding = null;
        }
    }

    onMount(() => {
        urlEl?.focus();
        void loadRepoWidgets();
    });

    // Uploads one HTML file as a bundle widget: stored encrypted in the room
    // and run isolated from Zam.
    async function onFilePicked(e: Event) {
        const input = e.currentTarget as HTMLInputElement;
        const picked = input.files?.[0];
        input.value = "";
        if (!picked || saving) return;
        if (!isWidgetHtmlFile(picked.name, picked.type)) {
            error = t("widgets.bundle.notHtml");
            return;
        }
        saving = true;
        error = "";
        try {
            const prepared = await prepareBundleFromBytes(
                await picked.arrayBuffer(),
            );
            await addBundleWidget(roomId, {
                name:
                    name.trim() ||
                    prepared.name ||
                    bundleNameFromFilename(picked.name),
                file: prepared.file,
            });
            showToast(t("widgets.addDialog.added"), { tone: "accent" });
            onAdded?.();
            closeModal();
        } catch (err) {
            showErrorToast(
                matrixErrorMessage(err, t("widgets.bundle.addFailed")),
            );
        } finally {
            saving = false;
        }
    }

    async function submit() {
        if (saving) return;
        const href = parseWidgetAddress(url);
        if (!href) {
            error = t("widgets.addDialog.urlInvalid");
            return;
        }
        saving = true;
        error = "";
        try {
            await addRoomWidget(roomId, {
                url: href,
                name: name.trim() || new URL(href).host,
            });
            showToast(t("widgets.addDialog.added"), { tone: "accent" });
            onAdded?.();
            closeModal();
        } catch (err) {
            showErrorToast(
                matrixErrorMessage(err, t("widgets.addDialog.failed")),
            );
        } finally {
            saving = false;
        }
    }
</script>

<Portal>
    <ModalDialog
        onClose={closeModal}
        labelledBy="add-widget-title"
        panelClass="relative bg-zam-backgroundSecondary rounded-lg shadow-xl w-full max-w-md"
    >
        <form
            class="flex flex-col gap-4 p-6"
            onsubmit={(e) => {
                e.preventDefault();
                submit();
            }}
        >
            <h2
                id="add-widget-title"
                class="text-lg font-bold text-zam-textPrimary"
            >
                {t("widgets.addDialog.title")}
            </h2>
            <label class="flex flex-col gap-1.5">
                <span class="text-xs font-bold uppercase text-zam-textSecondary"
                    >{t("widgets.addDialog.url")}</span
                >
                <input
                    bind:this={urlEl}
                    bind:value={url}
                    type="text"
                    inputmode="url"
                    autocomplete="off"
                    placeholder="https://"
                    class="rounded bg-zam-backgroundTertiary px-3 py-2 text-sm text-zam-textPrimary outline-none focus:ring-2 focus:ring-zam-accent"
                />
            </label>
            <label class="flex flex-col gap-1.5">
                <span class="text-xs font-bold uppercase text-zam-textSecondary"
                    >{t("widgets.addDialog.name")}</span
                >
                <input
                    bind:value={name}
                    type="text"
                    autocomplete="off"
                    class="rounded bg-zam-backgroundTertiary px-3 py-2 text-sm text-zam-textPrimary outline-none focus:ring-2 focus:ring-zam-accent"
                />
            </label>
            <div class="flex flex-col gap-1.5">
                <button
                    type="button"
                    disabled={saving}
                    onclick={() => fileEl?.click()}
                    class="rounded bg-zam-backgroundTertiary px-4 py-2 text-sm font-medium text-zam-textPrimary hover:bg-zam-messageHover disabled:opacity-50"
                >
                    {t("widgets.bundle.upload")}
                </button>
                <input
                    bind:this={fileEl}
                    type="file"
                    accept=".html,.htm,text/html"
                    class="hidden"
                    onchange={onFilePicked}
                />
                <p class="text-xs text-zam-textMuted">
                    {t("widgets.bundle.helper")}
                </p>
            </div>
            <section class="flex flex-col gap-2">
                <h3 class="text-xs font-bold uppercase text-zam-textSecondary">
                    {t("widgets.repos.title")}
                </h3>
                {#if repoLoading}
                    <p class="text-xs text-zam-textMuted">
                        {t("widgets.repos.loading")}
                    </p>
                {:else}
                    {#each repoGroups as group (group.ref)}
                        {#if group.error}
                            <p class="text-xs text-zam-textMuted">
                                {group.ref}: {group.error}
                            </p>
                        {/if}
                    {/each}
                    {#if !repoGroups.some((g) => g.widgets.length)}
                        <p class="text-xs text-zam-textMuted">
                            {t("widgets.repos.empty")}
                        </p>
                    {:else}
                        <ul
                            class="flex flex-col gap-2 max-h-56 overflow-y-auto"
                        >
                            {#each repoGroups as group (group.ref)}
                                {#each group.widgets as widget (widget.id)}
                                    <li
                                        class="flex items-center gap-3 rounded bg-zam-backgroundTertiary px-3 py-2"
                                    >
                                        <div class="flex-1 min-w-0">
                                            <p
                                                class="text-sm font-medium text-zam-textPrimary truncate"
                                            >
                                                {widget.name}
                                            </p>
                                            <p
                                                class="text-xs text-zam-textMuted truncate"
                                            >
                                                v{widget.version} · {widget.author}
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            disabled={saving ||
                                                repoAdding !== null}
                                            onclick={() =>
                                                addFromRepo(group.ref, widget)}
                                            class="rounded bg-zam-accent px-3 py-1 text-xs font-medium text-white hover:bg-zam-accentHover disabled:opacity-50"
                                        >
                                            {repoAdding ===
                                            `${group.ref}|${widget.id}`
                                                ? t("common.saving")
                                                : t("widgets.addDialog.add")}
                                        </button>
                                    </li>
                                {/each}
                            {/each}
                        </ul>
                    {/if}
                {/if}
            </section>
            {#if error}
                <p class="text-sm text-zam-danger" role="alert">{error}</p>
            {/if}
            <div class="flex items-center gap-2">
                <div class="flex-1"></div>
                <button
                    type="button"
                    onclick={closeModal}
                    class="rounded px-4 py-2 text-sm font-medium text-zam-textPrimary hover:underline"
                >
                    {t("common.cancel")}
                </button>
                <button
                    type="submit"
                    disabled={saving}
                    class="rounded bg-zam-accent px-4 py-2 text-sm font-medium text-white hover:bg-zam-accentHover disabled:opacity-50"
                >
                    {saving ? t("common.saving") : t("widgets.addDialog.add")}
                </button>
            </div>
        </form>
    </ModalDialog>
</Portal>

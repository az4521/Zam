<script lang="ts">
    import { roomLabelFor } from "$lib/matrix/widgetHost";
    import { t, type MessageKey } from "$lib/i18n";
    import { untrack } from "svelte";
    import { ShieldAlert } from "lucide-svelte";
    import { describeCapability } from "$lib/utils/widgets";
    import {
        groupCapabilities,
        type WidgetPermissionGroup,
    } from "$lib/utils/widgetPermissionGroups";
    import { closeModal } from "$lib/stores/interface.svelte";
    import type { WidgetPrompt } from "$lib/stores/widgetPrompts.svelte";
    import ModalDialog from "$lib/components/ui/ModalDialog.svelte";
    import Portal from "$lib/components/ui/Portal.svelte";
    import { useWidgetPortal } from "$lib/components/layout/widgetPortalContext";

    // Rendered by WidgetFrame: portal into that frame's fullscreen wrapper or
    // window document, not the main body (see WidgetFrame).
    const portal = useWidgetPortal();
    import ToggleSwitch from "$lib/components/ui/ToggleSwitch.svelte";

    // The consent prompt for one widget request. WidgetFrame mounts it while
    // `widgetPrompts.current` is set and the "widget-capabilities" slot is ours,
    // keyed by prompt id. Closing it by any route settles the prompt as a denial
    // (the prompt's close handler), so Escape and back deny.
    //
    // Capabilities are shown as a few permission groups, each with one switch.
    // The raw capability strings stay available behind "Details".
    interface Props {
        prompt: WidgetPrompt;
    }

    let { prompt }: Props = $props();

    // Seeded once: each prompt is its own keyed instance, and the dialog is
    // modal, so the requested list cannot change under the user.
    let picked = $state<string[]>(untrack(() => [...prompt.capabilities]));
    let remember = $state(true);
    let openDetails = $state<Set<string>>(new Set());

    const isOpenId = untrack(() => prompt.mode === "openid");
    const groups: WidgetPermissionGroup[] = untrack(() =>
        isOpenId ? [] : groupCapabilities(prompt.capabilities, prompt.roomId),
    );
    const allPicked = $derived(
        prompt.capabilities.every((c) => picked.includes(c)),
    );
    const approveLabel = $derived(
        isOpenId || allPicked
            ? t("widgets.capabilities.approve")
            : t("widgets.capabilities.approveSelected"),
    );

    function approve() {
        const approved = isOpenId ? ["openid"] : [...picked];
        prompt.settle({ approved, remember });
        closeModal();
    }

    // The Deny button is an explicit refusal, recorded with the remember flag.
    function deny() {
        prompt.settle({ approved: [], remember });
        closeModal();
    }

    // Escape, backdrop and back dismiss: the prompt settles as dismissed and
    // nothing is recorded.
    function dismiss() {
        closeModal();
    }

    function capLabel(cap: string): string {
        const desc = describeCapability(cap, roomLabelFor);
        return t(desc.key as MessageKey, desc.params);
    }

    function groupChecked(group: WidgetPermissionGroup): boolean {
        return group.capabilities.every((c) => picked.includes(c));
    }

    function setGroup(group: WidgetPermissionGroup, on: boolean) {
        if (on) {
            const add = group.capabilities.filter((c) => !picked.includes(c));
            picked = [...picked, ...add];
        } else {
            const drop = new Set(group.capabilities);
            picked = picked.filter((c) => !drop.has(c));
        }
    }

    function toggleDetails(id: string) {
        const next = new Set(openDetails);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        openDetails = next;
    }
</script>

<Portal target={portal.current}>
    <ModalDialog
        onClose={dismiss}
        labelledBy="widget-capabilities-title"
        panelClass="relative flex max-h-[min(640px,90dvh)] w-full max-w-md flex-col overflow-hidden rounded-lg bg-zam-backgroundSecondary shadow-xl"
    >
        <form
            class="flex min-h-0 flex-col gap-4 overflow-y-auto p-6"
            onsubmit={(e) => {
                e.preventDefault();
                approve();
            }}
        >
            <div class="flex flex-col gap-1">
                <h2
                    id="widget-capabilities-title"
                    class="text-lg font-bold text-zam-textPrimary"
                >
                    {isOpenId
                        ? t("widgets.openId.title", {
                              widget: prompt.widgetName,
                          })
                        : t("widgets.capabilities.title", {
                              widget: prompt.widgetName,
                          })}
                </h2>
                <p class="font-mono text-xs text-zam-textMuted break-all">
                    {prompt.host}
                </p>
            </div>

            {#if isOpenId}
                <p class="text-sm text-zam-textSecondary">
                    {t("widgets.openId.description", { host: prompt.host })}
                </p>
            {:else}
                <p class="text-sm text-zam-textSecondary">
                    {t("widgets.capabilities.wantsTo", { host: prompt.host })}
                </p>
                <ul class="flex flex-col gap-3">
                    {#each groups as group (group.id)}
                        {@const title = t(
                            `widgets.perm.${group.id}.title` as MessageKey,
                        )}
                        <li class="flex items-start gap-3">
                            <div class="flex min-w-0 flex-1 flex-col gap-1">
                                <div class="flex items-center gap-1.5">
                                    <span
                                        class="text-sm font-medium text-zam-textPrimary"
                                        >{title}</span
                                    >
                                    {#if group.sensitive}
                                        <span
                                            role="img"
                                            class="inline-flex flex-shrink-0 text-zam-warning"
                                            title={t("widgets.perm.sensitive")}
                                            aria-label={t(
                                                "widgets.perm.sensitive",
                                            )}
                                        >
                                            <ShieldAlert
                                                size={14}
                                                aria-hidden="true"
                                            />
                                        </span>
                                    {/if}
                                </div>
                                <p class="text-xs text-zam-textMuted">
                                    {t(
                                        `widgets.perm.${group.id}.description` as MessageKey,
                                    )}
                                </p>
                                <button
                                    type="button"
                                    class="self-start text-xs font-medium text-zam-accent hover:underline"
                                    aria-expanded={openDetails.has(group.id)}
                                    onclick={() => toggleDetails(group.id)}
                                >
                                    {t("widgets.perm.details")}
                                </button>
                                {#if openDetails.has(group.id)}
                                    <ul
                                        class="flex list-disc flex-col gap-0.5 ps-4 text-xs text-zam-textMuted"
                                    >
                                        {#each group.capabilities as cap (cap)}
                                            <li class="break-words">
                                                {capLabel(cap)}
                                            </li>
                                        {/each}
                                    </ul>
                                {/if}
                            </div>
                            <ToggleSwitch
                                checked={groupChecked(group)}
                                onChange={(on) => setGroup(group, on)}
                                label={title}
                            />
                        </li>
                    {/each}
                </ul>
            {/if}

            <div class="flex flex-wrap items-center gap-2">
                <label
                    class="flex items-center gap-2 text-sm text-zam-textSecondary"
                >
                    <input
                        type="checkbox"
                        bind:checked={remember}
                        class="accent-zam-accent"
                    />
                    {t("widgets.capabilities.remember")}
                </label>
                <div class="flex-1"></div>
                <button
                    type="button"
                    onclick={deny}
                    class="rounded px-4 py-2 text-sm font-medium text-zam-textPrimary hover:underline"
                >
                    {t("widgets.capabilities.deny")}
                </button>
                <button
                    type="submit"
                    class="rounded bg-zam-accent px-4 py-2 text-sm font-medium text-white hover:bg-zam-accentHover"
                >
                    {approveLabel}
                </button>
            </div>
        </form>
    </ModalDialog>
</Portal>

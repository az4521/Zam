<script lang="ts">
    import DisclosureArrow from "$lib/components/ui/DisclosureArrow.svelte";
    import { roomLabelFor } from "$lib/matrix/widgetHost";
    import { t, type MessageKey } from "$lib/i18n";
    import type { Room } from "matrix-js-sdk";
    import { ShieldAlert } from "lucide-svelte";
    import { auth } from "$lib/stores/auth.svelte";
    import { closeModal } from "$lib/stores/interface.svelte";
    import { showToast } from "$lib/stores/toasts.svelte";
    import {
        effectiveApproval,
        recordWidgetApproval,
        resetWidgetApproval,
    } from "$lib/stores/widgetPrompts.svelte";
    import { getWidgetApproval } from "$lib/stores/widgets.svelte";
    import {
        describeCapability,
        widgetOrigin,
        type RoomWidget,
    } from "$lib/utils/widgets";
    import {
        groupCapabilities,
        type WidgetPermissionGroup,
    } from "$lib/utils/widgetPermissionGroups";
    import ModalDialog from "$lib/components/ui/ModalDialog.svelte";
    import Portal from "$lib/components/ui/Portal.svelte";

    // What the user has allowed and refused for one room widget, with a reset.
    // Read-only except for the reset: changing a single capability goes through
    // the consent prompt the next time the widget asks.
    interface Props {
        room: Room;
        widget: RoomWidget;
    }

    let { room, widget }: Props = $props();

    const roomId = $derived(room.roomId);
    const host = $derived(widgetOrigin(widget.url) ?? widget.url);
    const approval = $derived(effectiveApproval(auth.userId, roomId, widget));

    const allowedGroups = $derived<WidgetPermissionGroup[]>(
        approval ? groupCapabilities(approval.capabilities, roomId) : [],
    );
    const deniedGroups = $derived<WidgetPermissionGroup[]>(
        approval ? groupCapabilities(approval.denied, roomId) : [],
    );
    const showIdentityAllowed = $derived(approval?.openId === true);
    const showIdentityDenied = $derived(approval?.openId === false);
    const allowedEmpty = $derived(
        allowedGroups.length === 0 && !showIdentityAllowed,
    );
    const deniedEmpty = $derived(
        deniedGroups.length === 0 && !showIdentityDenied,
    );

    function capLabel(cap: string): string {
        const desc = describeCapability(cap, roomLabelFor);
        return t(desc.key as MessageKey, desc.params);
    }

    // Camera, microphone and screen sharing for this widget. The frame reloads
    // with the new setting. A grant made "just this once" stays session-only.
    function setMedia(on: boolean) {
        const remember =
            getWidgetApproval(auth.userId, roomId, widget) !== null;
        recordWidgetApproval(
            auth.userId,
            roomId,
            widget,
            { media: on },
            remember,
        );
    }

    function reset() {
        resetWidgetApproval(auth.userId, roomId, widget);
        showToast(t("widgets.permissions.resetDone"), { tone: "accent" });
        closeModal();
    }
</script>

{#snippet groupRows(list: WidgetPermissionGroup[])}
    <ul class="flex flex-col gap-3">
        {#each list as group (group.id)}
            {@const title = t(`widgets.perm.${group.id}.title` as MessageKey)}
            <li class="flex flex-col gap-1">
                <div class="flex items-center gap-1.5">
                    <span class="text-sm font-medium text-zam-textPrimary"
                        >{title}</span
                    >
                    {#if group.sensitive}
                        <span
                            role="img"
                            class="inline-flex flex-shrink-0 text-zam-warning"
                            title={t("widgets.perm.sensitive")}
                            aria-label={t("widgets.perm.sensitive")}
                        >
                            <ShieldAlert size={14} aria-hidden="true" />
                        </span>
                    {/if}
                </div>
                <p class="text-xs text-zam-textMuted">
                    {t(`widgets.perm.${group.id}.description` as MessageKey)}
                </p>
                <details class="text-xs text-zam-textMuted">
                    <summary
                        class="cursor-pointer self-start font-medium text-zam-accent hover:underline"
                        ><DisclosureArrow />
                        {t("widgets.perm.details")}
                    </summary>
                    <ul
                        class="mt-1 flex list-disc flex-col gap-0.5 ps-4 text-xs text-zam-textMuted"
                    >
                        {#each group.capabilities as cap (cap)}
                            <li class="break-words">{capLabel(cap)}</li>
                        {/each}
                    </ul>
                </details>
            </li>
        {/each}
    </ul>
{/snippet}

<Portal>
    <ModalDialog
        onClose={closeModal}
        labelledBy="widget-permissions-title"
        panelClass="relative flex max-h-[min(640px,90dvh)] w-full max-w-md flex-col overflow-hidden rounded-lg bg-zam-backgroundSecondary shadow-xl"
    >
        <div class="flex min-h-0 flex-col gap-5 overflow-y-auto p-6">
            <div class="flex flex-col gap-1">
                <h2
                    id="widget-permissions-title"
                    class="text-lg font-bold text-zam-textPrimary"
                >
                    {t("widgets.permissions.title", { widget: widget.name })}
                </h2>
                <p class="font-mono text-xs text-zam-textMuted break-all">
                    {host}
                </p>
            </div>

            {#if allowedEmpty && deniedEmpty}
                <p class="text-sm text-zam-textSecondary">
                    {t("widgets.permissions.none")}
                </p>
            {/if}

            {#if !allowedEmpty}
                <section class="flex flex-col gap-3">
                    <h3
                        class="text-xs font-semibold uppercase tracking-wide text-zam-textMuted"
                    >
                        {t("widgets.permissions.allowed")}
                    </h3>
                    {@render groupRows(allowedGroups)}
                    {#if showIdentityAllowed}
                        <p class="text-sm text-zam-textSecondary">
                            {t("widgets.permissions.identity")}
                        </p>
                    {/if}
                </section>
            {/if}

            {#if !deniedEmpty}
                <section class="flex flex-col gap-3">
                    <h3
                        class="text-xs font-semibold uppercase tracking-wide text-zam-textMuted"
                    >
                        {t("widgets.permissions.denied")}
                    </h3>
                    {@render groupRows(deniedGroups)}
                    {#if showIdentityDenied}
                        <p class="text-sm text-zam-textSecondary">
                            {t("widgets.permissions.identity")}
                        </p>
                    {/if}
                </section>
            {/if}

            {#if approval?.load}
                <label
                    class="flex items-start gap-2 border-t border-zam-divider pt-4 text-sm text-zam-textPrimary"
                >
                    <input
                        type="checkbox"
                        class="mt-0.5"
                        checked={approval.media}
                        onchange={(e) => setMedia(e.currentTarget.checked)}
                    />
                    <span class="flex flex-col gap-0.5">
                        <span>{t("widgets.permissions.media")}</span>
                        <span class="text-xs text-zam-textMuted"
                            >{t("widgets.permissions.mediaHint")}</span
                        >
                    </span>
                </label>
            {/if}

            <div class="flex flex-col gap-3 border-t border-zam-divider pt-4">
                <p class="text-xs text-zam-textMuted">
                    {t("widgets.permissions.resetHint")}
                </p>
                <div class="flex flex-wrap items-center justify-end gap-2">
                    <button
                        type="button"
                        onclick={closeModal}
                        class="rounded px-4 py-2 text-sm font-medium text-zam-textPrimary hover:underline"
                    >
                        {t("common.close")}
                    </button>
                    <button
                        type="button"
                        onclick={reset}
                        class="rounded bg-zam-danger px-4 py-2 text-sm font-medium text-white hover:bg-zam-dangerHover"
                    >
                        {t("widgets.permissions.reset")}
                    </button>
                </div>
            </div>
        </div>
    </ModalDialog>
</Portal>

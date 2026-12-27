<script lang="ts">
    import { t } from "$lib/i18n";
    import type { Room } from "matrix-js-sdk";
    import { Check, LayoutGrid } from "lucide-svelte";
    import Portal from "$lib/components/ui/Portal.svelte";
    import BottomSheet from "$lib/components/ui/BottomSheet.svelte";
    import { scale } from "svelte/transition";
    import { motionOK } from "$lib/utils/motionPreference";
    import { focusTrap } from "$lib/actions/focusTrap";
    import { placeMenu } from "$lib/actions/placeMenu";
    import { dismissOnOutsidePointer } from "$lib/actions/dismissOnOutsidePointer";
    import { interfaceState } from "$lib/stores/interface.svelte";
    import { roomsState } from "$lib/stores/rooms.svelte";
    import {
        voiceCallState,
        toggleCallWidget,
    } from "$lib/stores/voiceCall.svelte";
    import {
        canManageWidgets,
        listRoomWidgets,
        onRoomWidgetsChange,
    } from "$lib/matrix/widgetHost";
    import { widgetOrigin } from "$lib/utils/widgets";

    // Call-controls button: lists the room's widgets and opens or closes each
    // as a tile in this call. Hidden when the room has no widgets and the user
    // cannot add any.
    interface Props {
        room: Room;
        buttonClass: string;
        idleClass: string;
    }
    let { room, buttonClass, idleClass }: Props = $props();

    let tick = $state(0);
    $effect(() => {
        const rid = room.roomId;
        return onRoomWidgetsChange(rid, () => {
            tick++;
        });
    });

    const widgets = $derived.by(() => {
        void tick;
        void roomsState.roomsTick;
        return listRoomWidgets(room.roomId);
    });
    const canManage = $derived.by(() => {
        void roomsState.roomsTick;
        return canManageWidgets(room.roomId);
    });
    const visible = $derived(widgets.length > 0 || canManage);
    const openIds = $derived(
        new Set(
            voiceCallState.roomId === room.roomId
                ? voiceCallState.callWidgetIds
                : [],
        ),
    );

    let anchor = $state<{ x: number; y: number } | null>(null);
    let closedAt = 0;

    function close(): void {
        anchor = null;
        closedAt = performance.now();
    }

    function toggle(e: MouseEvent): void {
        e.stopPropagation();
        if (anchor) return close();
        // The popover dismisses itself on the pointerdown that precedes this
        // click, so leave it closed rather than reopening it.
        if (performance.now() - closedAt < 300) return;
        const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
        anchor = { x: r.left, y: r.top };
    }
</script>

{#snippet body()}
    <div class="space-y-1">
        <h3
            class="px-2 py-1 text-xs text-zam-textMuted uppercase font-semibold tracking-wide"
        >
            {t("callView.widgets")}
        </h3>
        {#if widgets.length === 0}
            <p class="px-2 py-1.5 text-sm text-zam-textMuted">
                {t("callView.noWidgets")}
            </p>
        {:else}
            <ul>
                {#each widgets as w (w.id)}
                    {@const open = openIds.has(w.id)}
                    <li>
                        <button
                            type="button"
                            onclick={() => toggleCallWidget(w.id)}
                            aria-label={open
                                ? t("callView.closeWidgetInCall", {
                                      widget: w.name,
                                  })
                                : t("callView.openWidgetInCall", {
                                      widget: w.name,
                                  })}
                            class="w-full flex items-center gap-2 px-2 py-1.5 rounded text-start hover:bg-hover transition-colors"
                        >
                            <span class="flex-1 min-w-0">
                                <span
                                    class="block text-sm font-semibold text-zam-textPrimary truncate"
                                    >{w.name}</span
                                >
                                <span
                                    class="block text-xs text-zam-textMuted truncate"
                                    >{widgetOrigin(w.url) ?? w.url}</span
                                >
                            </span>
                            {#if open}
                                <Check
                                    size={16}
                                    class="text-zam-accent flex-shrink-0"
                                    aria-hidden="true"
                                />
                            {/if}
                        </button>
                    </li>
                {/each}
            </ul>
        {/if}
    </div>
{/snippet}

{#if visible}
    <button
        type="button"
        onclick={toggle}
        class="{buttonClass} {anchor ? 'text-zam-accent' : idleClass}"
        title={t("callView.widgets")}
        aria-label={t("callView.widgets")}
        aria-haspopup="dialog"
        aria-expanded={!!anchor}
    >
        <LayoutGrid size={20} />
    </button>
{/if}
{#if anchor}
    <Portal>
        {#if interfaceState.isTouchscreen}
            <BottomSheet onClose={close}>
                <div class="p-4">{@render body()}</div>
            </BottomSheet>
        {:else}
            <div
                use:placeMenu={{ x: anchor.x, y: anchor.y }}
                use:focusTrap={{ onEscape: close }}
                use:dismissOnOutsidePointer={{ onDismiss: close }}
                in:scale|global={{
                    start: 0.92,
                    opacity: 0,
                    duration: motionOK() ? 120 : 0,
                }}
                class="fixed z-50 w-72 rounded-lg bg-zam-backgroundTertiary border border-zam-divider shadow-xl p-2 overflow-y-auto"
                role="dialog"
                aria-label={t("callView.widgets")}
            >
                {@render body()}
            </div>
        {/if}
    </Portal>
{/if}

<script lang="ts">
    import { t } from "$lib/i18n";
    import type { Room } from "matrix-js-sdk";
    import WidgetFrame from "$lib/components/layout/WidgetFrame.svelte";
    import WidgetSurfaceSlot from "$lib/components/layout/WidgetSurfaceSlot.svelte";
    import type { RoomWidget } from "$lib/utils/widgets";
    import { ArrowLeft } from "lucide-svelte";

    // A room widget in its own window (see stores/widgetWindows.svelte.ts).
    // The window's document is the one the store mounted this into.
    interface Props {
        room: Room;
        widget: RoomWidget;
        onReturn: () => void;
        /** Set in the desktop app: this window's frame name. The widget's
         *  surface (WidgetSurfaceSlot) moves here instead of a new frame
         *  loading, so the widget keeps its state. */
        surfaceHost?: string | null;
    }

    let { room, widget, onReturn, surfaceHost = null }: Props = $props();
</script>

<div
    class="h-full w-full flex flex-col bg-zam-backgroundSecondary text-zam-textPrimary"
>
    <div
        class="h-10 flex items-center gap-2 px-3 border-b border-zam-divider flex-shrink-0"
    >
        <h1 class="text-xs font-semibold truncate flex-1 min-w-0">
            {widget.name}
        </h1>
        <button
            type="button"
            onclick={onReturn}
            class="flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-zam-accent hover:underline whitespace-nowrap"
        >
            <ArrowLeft size={14} aria-hidden="true" />
            {t("widgets.returnToPanel")}
        </button>
    </div>
    <div class="flex-1 min-h-0 flex flex-col">
        {#if surfaceHost}
            <WidgetSurfaceSlot {room} {widget} hostName={surfaceHost} />
        {:else}
            <WidgetFrame {room} {widget} />
        {/if}
    </div>
</div>

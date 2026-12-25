<script lang="ts">
    import { onMount, type Snippet } from "svelte";
    import BottomSheet from "$lib/components/ui/BottomSheet.svelte";
    import Portal from "$lib/components/ui/Portal.svelte";
    import { clearSheetIfOwner, openSheet } from "$lib/stores/interface.svelte";

    interface Props {
        title: string;
        onClose: () => void;
        children: Snippet;
    }

    let { title, onClose, children }: Props = $props();

    // Escape and the back button close this sheet before the dialog under it.
    onMount(() => {
        const close = () => onClose();
        openSheet(close);
        return () => clearSheetIfOwner(close);
    });
</script>

<!-- A titled bottom sheet that can open on top of any dialog. -->
<Portal>
    <BottomSheet {onClose}>
        <h2
            class="px-4 pt-0.5 pb-1.5 text-base font-semibold text-zam-textPrimary"
        >
            {title}
        </h2>
        {@render children()}
    </BottomSheet>
</Portal>

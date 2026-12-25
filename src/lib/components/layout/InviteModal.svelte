<script lang="ts">
    import { t } from "$lib/i18n";
    import InvitePanel from "./InvitePanel.svelte";
    import FormDialog from "$lib/components/ui/FormDialog.svelte";
    import { closeModal, interfaceState } from "$lib/stores/interface.svelte";

    let { roomId }: { roomId: string } = $props();
</script>

<FormDialog title={t("common.invitePeople")} onClose={closeModal}>
    <!-- A swipe or a tap outside closes the sheet, so it needs no button. -->
    <InvitePanel
        {roomId}
        onClose={interfaceState.isMobile ? undefined : closeModal}
    />
</FormDialog>

<script lang="ts">
    import {
        CirclePlay,
        FolderPlus,
        LogIn,
        MessageSquare,
        Plus,
    } from "lucide-svelte";
    import MenuRow from "$lib/components/ui/MenuRow.svelte";
    import { t } from "$lib/i18n";
    import { canAddRoomToSpace } from "$lib/matrix/client";
    import {
        quickActionModes,
        type QuickActionMode,
    } from "$lib/utils/quickActions";

    interface Props {
        /** The space the menu belongs to; unset on Home. */
        spaceId?: string;
        /** Only the ways to get a new space, for the space bar. */
        compact?: boolean;
        onpick: (mode: QuickActionMode) => void;
    }

    let { spaceId, compact = false, onpick }: Props = $props();

    const modes = $derived(
        quickActionModes({
            spaceId,
            canAddToSpace: !!spaceId && canAddRoomToSpace(spaceId),
            compact,
        }),
    );
    const role = $derived(compact ? "menuitem" : undefined);
</script>

{#each modes as mode (mode)}
    {#if mode === "create-dm"}
        <MenuRow
            icon={MessageSquare}
            label={t("quickActions.newDm")}
            onclick={() => onpick(mode)}
        />
    {:else if mode === "create-room"}
        <MenuRow
            icon={Plus}
            label={spaceId
                ? t("quickActions.createRoomInSpace")
                : t("quickActions.createNewRoom")}
            onclick={() => onpick(mode)}
        />
    {:else if mode === "create-space"}
        <MenuRow
            {role}
            icon={spaceId ? FolderPlus : CirclePlay}
            label={spaceId
                ? t("quickActions.createSubspace")
                : t("quickActions.createNewSpace")}
            onclick={() => onpick(mode)}
        />
    {:else}
        <MenuRow
            {role}
            icon={LogIn}
            label={t("quickActions.joinRoomByAddress")}
            onclick={() => onpick(mode)}
        />
    {/if}
{/each}

<script lang="ts">
    import { t } from "$lib/i18n";
    import type { RoomNotificationSetting } from "$lib/matrix/pushRules";
    import { NOTIFICATION_LEVELS } from "$lib/utils/notificationLevels";

    interface Props {
        value: RoomNotificationSetting;
        onChange: (value: RoomNotificationSetting) => void;
    }

    let { value, onChange }: Props = $props();
</script>

<!-- The notification level of a room or space, at the top of its bottom sheet. -->
<div
    role="group"
    aria-label={t("common.notifications")}
    class="tile-group mx-3 mb-1.5"
>
    {#each NOTIFICATION_LEVELS as level (level.value)}
        <button
            type="button"
            onclick={() => onChange(level.value)}
            aria-label={level.label}
            aria-pressed={value === level.value}
            class="flex-1 min-w-0 h-14 flex flex-col items-center justify-center gap-1 rounded text-xs font-medium {value ===
            level.value
                ? 'bg-zam-accent text-white'
                : 'bg-zam-backgroundSecondary text-zam-textPrimary hover:bg-hover'}"
        >
            <level.icon size={20} />
            <span class="max-w-full truncate px-1">{level.shortLabel}</span>
        </button>
    {/each}
</div>

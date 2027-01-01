import { AtSign, Bell, BellOff, BellRing } from "lucide-svelte";
import { t } from "$lib/i18n";
import type { RoomNotificationSetting } from "$lib/matrix/pushRules";
import type { IconComponent } from "$lib/utils/settingsIcons";

interface NotificationLevel {
    value: RoomNotificationSetting;
    label: string;
    /** Fits below an icon, in a quarter of a phone's width. */
    shortLabel: string;
    icon: IconComponent;
}

/** The notification choices in the menus of rooms and spaces. */
export const NOTIFICATION_LEVELS: readonly NotificationLevel[] = [
    {
        value: "default",
        label: t("common.default"),
        shortLabel: t("common.default"),
        icon: Bell,
    },
    {
        value: "all",
        label: t("roomSettings.allMessages"),
        shortLabel: t("notificationLevel.all"),
        icon: BellRing,
    },
    {
        value: "mentions",
        label: t("roomSettings.mentionsOnly"),
        shortLabel: t("notificationLevel.mentions"),
        icon: AtSign,
    },
    {
        value: "mute",
        label: t("common.mute"),
        shortLabel: t("notificationLevel.mute"),
        icon: BellOff,
    },
];

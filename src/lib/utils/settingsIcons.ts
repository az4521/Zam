import {
    Activity,
    AtSign,
    Bell,
    Bug,
    DoorOpen,
    Hand,
    Hash,
    Info,
    Keyboard,
    Lock,
    MessageSquare,
    Mic,
    Palette,
    Puzzle,
    ScrollText,
    Server,
    Shield,
    ShieldCheck,
    SlidersHorizontal,
    Smile,
    User,
    Users,
} from "lucide-svelte";
import type { RoomSettingsTab } from "$lib/utils/roomSettingsNav";
import type { SettingsTab } from "$lib/utils/settingsNav";

/** Any lucide icon. */
export type IconComponent = typeof User;

type CoreTab<T extends string> = Exclude<T, `plugin:${number}`>;

const SETTINGS_ICONS: Record<CoreTab<SettingsTab>, IconComponent> = {
    account: User,
    security: ShieldCheck,
    privacy: Hand,
    "rich-presence": Activity,
    general: SlidersHorizontal,
    appearance: Palette,
    "messages-media": MessageSquare,
    notifications: Bell,
    voice: Mic,
    keybinds: Keyboard,
    emotes: Smile,
    plugins: Puzzle,
    server: Server,
    about: Info,
    debug: Bug,
};

const ROOM_SETTINGS_ICONS: Record<CoreTab<RoomSettingsTab>, IconComponent> = {
    general: Info,
    access: DoorOpen,
    notifications: Bell,
    security: Lock,
    permissions: Shield,
    members: Users,
    emotes: Smile,
    mentionGroups: AtSign,
    audit: ScrollText,
    rooms: Hash,
};

/** Icon of an app settings category. Plugin pages share the puzzle piece. */
export function settingsIcon(tab: SettingsTab): IconComponent {
    return SETTINGS_ICONS[tab as CoreTab<SettingsTab>] ?? Puzzle;
}

/** Icon of a room or space settings category. */
export function roomSettingsIcon(tab: RoomSettingsTab): IconComponent {
    return ROOM_SETTINGS_ICONS[tab as CoreTab<RoomSettingsTab>] ?? Puzzle;
}

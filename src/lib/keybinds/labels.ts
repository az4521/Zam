// Display names for keybind actions and categories (Settings > Keybinds and
// the Ctrl+/ list).
import { t, type MessageKey } from "$lib/i18n";
import type { KeybindAction, KeybindCategory } from "./keybinds";

export function keybindLabel(id: KeybindAction): string {
    const space = /^goToSpace(\d)$/.exec(id);
    if (space) return t("keybinds.action.goToSpace", { n: space[1] });
    return t(`keybinds.action.${id}` as MessageKey);
}

export function keybindCategoryLabel(c: KeybindCategory): string {
    return t(`keybinds.category.${c}` as MessageKey);
}

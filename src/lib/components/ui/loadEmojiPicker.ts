import { loadEmojiData, type EmojiCategory } from "$lib/data/emojis";
import { lazyOnce } from "$lib/utils/lazyOnce";
import { renderEmoji } from "$lib/utils/twemoji";

/** Keeps the decoded tab icons in memory until the picker draws them. */
let tabIcons: HTMLImageElement[] = [];

async function loadTabIcons(categories: EmojiCategory[]) {
    const holder = document.createElement("div");
    holder.innerHTML = categories
        .map((category) => renderEmoji(category.label, ""))
        .join("");
    tabIcons = [...holder.querySelectorAll("img")];
    await Promise.allSettled(tabIcons.map((icon) => icon.decode()));
}

/**
 * Loads the emoji picker together with the emoji list and the tab icons, so
 * that its first paint is complete.
 */
export const loadEmojiPicker = lazyOnce(async () => {
    const [picker] = await Promise.all([
        import("./EmojiPicker.svelte"),
        loadEmojiData().then((data) => loadTabIcons(data.categories)),
    ]);
    return picker;
});

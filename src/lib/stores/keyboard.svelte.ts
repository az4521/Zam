// Whether settings that need a keyboard make sense here. Browsers can't tell whether
// one is connected, so a phone counts as having one from the first key press that an
// on-screen keyboard can't send.

import { interfaceState } from "$lib/stores/interface.svelte";
import { isHardwareKeyPress } from "$lib/utils/hardwareKeyboard";

const keyboardState = $state({ seen: false });

/** Computers always have one. A phone does once a real key was pressed. */
export function keyboardUsable(): boolean {
    const isPhone = interfaceState.isMobile && interfaceState.isTouchscreen;
    return !isPhone || keyboardState.seen;
}

/** Start listening for a real keyboard. Returns the unsubscribe function. */
export function watchKeyboard(target: Window = window): () => void {
    const onKeydown = (event: KeyboardEvent) => {
        if (!isHardwareKeyPress(event)) return;
        keyboardState.seen = true;
        stop();
    };
    const stop = () => target.removeEventListener("keydown", onKeydown, true);
    target.addEventListener("keydown", onKeydown, true);
    return stop;
}

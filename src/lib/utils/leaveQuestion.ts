// The browser's own "leave this page?" question, for work that a reload or a
// closed tab would lose. No imports from the app: update.ts runs before the rest
// of it is loaded.
import { Capacitor } from "@capacitor/core";

function ask(event: BeforeUnloadEvent): void {
    event.preventDefault();
    event.returnValue = ""; // older browsers
}

/** Ask before the page goes, until stopAskingBeforeLeaving. Only a browser can:
 *  in Electron such a handler blocks quitting without a word. */
export function askBeforeLeaving(): void {
    if (window.desktop || Capacitor.isNativePlatform()) return;
    window.addEventListener("beforeunload", ask);
}

/** Also for a reload the app has already prepared (sync stopped, stores
 *  deleted): staying would leave the user on a broken page. */
export function stopAskingBeforeLeaving(): void {
    window.removeEventListener("beforeunload", ask);
}

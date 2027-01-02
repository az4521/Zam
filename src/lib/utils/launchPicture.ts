/**
 * When the Android app may save a picture of the screen for its next start
 * (src/lib/launchPicture.ts), and when the page shows the screen it replaces.
 */

export interface LaunchPictureState {
    /** The signed-in app's first screen is up, not the login or the splash. */
    shellShown: boolean;
    /** A dialog, also one that asks for consent. */
    modal: boolean;
    sheet: boolean;
    subPage: boolean;
    sidebar: boolean;
    lightbox: boolean;
    debugPanel: boolean;
    /** A call on screen, its video over the app, or one ringing. */
    call: boolean;
    /** A device verification, or a request for one. */
    verification: boolean;
    encryptionSetup: boolean;
    messageSelection: boolean;
    streamerMode: boolean;
}

/**
 * Only the plain app: anything opened over it is gone after a start, and may
 * show what should not be kept in a picture (settings, the recovery key).
 */
export function launchPictureAllowed(state: LaunchPictureState): boolean {
    const { shellShown, ...blockers } = state;
    return shellShown && !Object.values(blockers).includes(true);
}

/** Whether nothing between this element and the page's root is see-through. */
function isOpaque(el: Element): boolean {
    for (let e: Element | null = el; e; e = e.parentElement)
        if (parseFloat(getComputedStyle(e).opacity) < 1) return false;
    return true;
}

/**
 * Whether the app's first screen is up, with its fades over: the splash gone,
 * and a message on screen where a chat is expected.
 */
export function firstScreenShown(expectsChat: boolean): boolean {
    if (document.querySelector("[data-splash]")) return false;
    const shown = document.querySelector(
        expectsChat
            ? '[data-zam-region="timeline"] [data-row-index]'
            : '[data-zam-region="app"]',
    );
    return shown !== null && isOpaque(shown);
}

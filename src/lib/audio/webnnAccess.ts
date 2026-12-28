/**
 * Whether this run may use WebNN for noise suppression: the desktop option is
 * on and the app was started with it (electron/webnn.cjs). Asked once, as the
 * page loads, so the mic code can read it without waiting.
 */
let active = false;

const bridge = () =>
    typeof window === "undefined" ? undefined : window.desktop?.gpu?.webnn;

void bridge()
    ?.active()
    .then((on) => (active = on))
    .catch(() => {});

export function webnnActive(): boolean {
    return active;
}

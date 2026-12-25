/** Keys that on-screen keyboards don't send. Letters are left out: an iOS on-screen
 *  keyboard can report them like a real one. */
const HARDWARE_ONLY_CODES =
    /^(Tab|Escape|Arrow(Up|Down|Left|Right)|F\d{1,2}|(Control|Alt|Meta)(Left|Right))$/;

/** Whether this key press can only come from a real keyboard. */
export function isHardwareKeyPress(event: {
    code: string;
    isTrusted: boolean;
}): boolean {
    return event.isTrusted && HARDWARE_ONLY_CODES.test(event.code);
}

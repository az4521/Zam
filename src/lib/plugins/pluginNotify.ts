/**
 * zam.ui.notify: a plugin's short notice, shown as a neutral toast.
 * Kept pure so the text shaping is testable; pluginBoot wires it to the
 * toast store through hostBridge.notify.
 */
import { showToast } from "../stores/toasts.svelte";

/** Longest toast text a plugin can produce; the rest is cut with "...". */
export const NOTIFY_MAX_CHARS = 300;

/** The toast text for a notify call, or null when there is nothing to show. */
export function pluginNotifyText(opts: unknown): string | null {
    if (!opts || typeof opts !== "object") return null;
    const o = opts as { title?: unknown; body?: unknown };
    const body = typeof o.body === "string" ? o.body.trim() : "";
    const title = typeof o.title === "string" ? o.title.trim() : "";
    const text = title && body ? `${title}: ${body}` : title || body;
    if (!text) return null;
    return text.length > NOTIFY_MAX_CHARS
        ? `${text.slice(0, NOTIFY_MAX_CHARS - 3)}...`
        : text;
}

/** Show a plugin's notice as a neutral (non-error) toast. */
export function showPluginNotify(opts: unknown): void {
    const text = pluginNotifyText(opts);
    if (text !== null) showToast(text, { tone: "accent" });
}

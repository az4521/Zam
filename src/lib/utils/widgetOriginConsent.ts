/**
 * Pure rules for the first-load warning on room widgets. Loading a widget
 * connects the browser directly to the widget's host, which sees the user's IP
 * address and browser, so the user confirms each remote origin once per
 * account before any request goes out. No SDK or store imports here.
 */
import { widgetOrigin } from "./widgets";

/**
 * True when the widget URL (already templated) must wait for the user's
 * confirmation: it has a remote origin this account has not confirmed yet.
 * The app's own origin never prompts, because widgets on it are refused as
 * unsafe elsewhere. An unparsable URL never prompts either; it is refused as
 * unsafe too.
 */
export function needsWidgetOriginConsent(
    url: string,
    appOrigin: string,
    consented: readonly string[],
): boolean {
    const origin = widgetOrigin(url);
    if (!origin) return false;
    const app = widgetOrigin(appOrigin) ?? appOrigin;
    if (origin === app) return false;
    return !consented.includes(origin);
}

/**
 * True when the templated URL carries the user's Matrix ID, as the raw text or
 * as the percent-encoded form `$matrix_user_id` substitutes (so the ID reaches
 * the widget host).
 */
export function widgetUrlSendsUserId(
    url: string,
    userId: string | null,
): boolean {
    if (!userId) return false;
    if (url.includes(userId) || url.includes(encodeURIComponent(userId))) {
        return true;
    }
    try {
        return decodeURIComponent(url).includes(userId);
    } catch {
        return false;
    }
}

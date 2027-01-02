import { lazyOnce } from "$lib/utils/lazyOnce";
import { isMeteredConnection } from "$lib/utils/networkMetered";

/**
 * Loaders of the views that open from a button. The view's own code and its
 * buttons share them, so a button can start the load before the click (see
 * warmView). Keep this file to `import()` calls: a static import of a view
 * would put it in the main script.
 */
export const loadAppSettings = lazyOnce(() => import("./AppSettings.svelte"));
export const loadRoomSettings = lazyOnce(() => import("./RoomSettings.svelte"));
export const loadMessageSearchPanel = lazyOnce(
    () => import("./MessageSearchPanel.svelte"),
);
export const loadInboxPanel = lazyOnce(() => import("./InboxPanel.svelte"));
export const loadPinnedMessagesPanel = lazyOnce(
    () => import("./PinnedMessagesPanel.svelte"),
);
export const loadNotificationsPanel = lazyOnce(
    () => import("./NotificationsPanel.svelte"),
);
export const loadRoomlessNotifications = lazyOnce(
    () => import("./RoomlessNotifications.svelte"),
);
export const loadThreadsListPanel = lazyOnce(
    () => import("./ThreadsListPanel.svelte"),
);
export const loadRoomMediaPanel = lazyOnce(
    () => import("./RoomMediaPanel.svelte"),
);
export const loadWidgetsPanel = lazyOnce(() => import("./WidgetsPanel.svelte"));

/**
 * Start loading a view the user is about to open; pass it to `jumpIntent`.
 * Does nothing on a metered connection. A failure stays silent here, because
 * opening the view loads it again and reports the problem.
 */
export function warmView(load: () => Promise<unknown>): void {
    if (isMeteredConnection()) return;
    void load().catch(() => {});
}

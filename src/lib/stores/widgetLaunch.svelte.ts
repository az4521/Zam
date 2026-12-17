// Opening a room widget from a widget launch message (see utils/widgetLaunch).
// The tap finds the widget, opens it in the widgets panel (or the call view,
// when it is a tile in this room's call), and hands it the message's data:
// straight away to a frame that is already mounted, or on the next frame mount
// for that widget. A room without the widget is offered the repo widget of the
// same bundle id, through the "widget-launch-add" modal (AppShell).

import { t } from "$lib/i18n";
import {
    interfaceState,
    openModal,
    openSidebar,
    showCallView,
} from "$lib/stores/interface.svelte";
import { setActiveWidget } from "$lib/stores/widgets.svelte";
import { voiceCallState } from "$lib/stores/voiceCall.svelte";
import { navigateToRoom, roomsState } from "$lib/stores/rooms.svelte";
import { pluginRepos } from "$lib/stores/plugins.svelte";
import { showToast } from "$lib/stores/toasts.svelte";
import { canManageWidgets, listRoomWidgets } from "$lib/matrix/widgetState";
import { mergeRepoList } from "$lib/plugins/repoList";
import { fetchRepoIndex } from "$lib/plugins/repoIndex";
import type { WidgetIndexEntry } from "$lib/plugins/repo";
import {
    findLaunchRepoEntry,
    findLaunchWidget,
    type WidgetLaunch,
} from "$lib/utils/widgetLaunch";

type LaunchData = Record<string, unknown>;

/** Launch data stays waiting this long for its widget's frame to mount. */
const PENDING_TTL_MS = 2 * 60 * 1000;

const key = (roomId: string, widgetId: string) => `${roomId}\n${widgetId}`;

// Not reactive: only read and written from event handlers and effects.
let pending: {
    roomId: string;
    widgetId: string;
    data: LaunchData;
    at: number;
} | null = null;
const launchers = new Map<string, (data: LaunchData) => void>();

/**
 * Registers the mounted frame of a widget, so a launch reaches it directly.
 * Returns the unregister function (it removes only this registration).
 */
export function registerWidgetLauncher(
    roomId: string,
    widgetId: string,
    launch: (data: LaunchData) => void,
): () => void {
    const k = key(roomId, widgetId);
    launchers.set(k, launch);
    return () => {
        if (launchers.get(k) === launch) launchers.delete(k);
    };
}

/** The launch data waiting for this widget's next frame, taken once. */
export function takePendingWidgetLaunch(
    roomId: string,
    widgetId: string,
): LaunchData | null {
    const p = pending;
    if (!p || p.roomId !== roomId || p.widgetId !== widgetId) return null;
    pending = null;
    return Date.now() - p.at <= PENDING_TTL_MS ? p.data : null;
}

/** Shows `widgetId` of `roomId` and hands it `data`. */
export function showLaunchedWidget(
    roomId: string,
    widgetId: string,
    data: LaunchData,
): void {
    if (roomsState.activeRoomId !== roomId) navigateToRoom(roomId);
    const launcher = launchers.get(key(roomId, widgetId));
    if (launcher) {
        pending = null;
        launcher(data);
    } else {
        pending = { roomId, widgetId, data, at: Date.now() };
    }
    if (
        voiceCallState.roomId === roomId &&
        voiceCallState.callWidgetIds.includes(widgetId)
    ) {
        showCallView(roomId);
        return;
    }
    setActiveWidget(roomId, widgetId);
    if (interfaceState.sidebar !== "widgets") openSidebar("widgets", () => {});
}

/** The repo widget offered for a launch message in a room without it. */
export const widgetLaunchOffer = $state<{
    current: {
        roomId: string;
        repoRef: string;
        entry: WidgetIndexEntry;
        data: LaunchData;
    } | null;
}>({ current: null });

let looking = false;

/** Widget entries of every configured repo. A repo that fails is skipped. */
async function repoWidgets(): Promise<
    { ref: string; widgets: WidgetIndexEntry[] }[]
> {
    const refs = mergeRepoList(pluginRepos.refs).map((r) => r.ref);
    const results = await Promise.allSettled(refs.map(fetchRepoIndex));
    return refs.map((ref, i) => {
        const r = results[i];
        return {
            ref,
            widgets: r.status === "fulfilled" ? r.value.widgets : [],
        };
    });
}

/**
 * The tap on a widget launch message in `roomId`. Opens the widget, or, for
 * someone who may add widgets here, offers the repo widget with the launch's
 * bundle id. Anyone else is told the room does not have it.
 */
export async function openWidgetLaunch(
    roomId: string,
    launch: WidgetLaunch,
): Promise<void> {
    const widget = findLaunchWidget(listRoomWidgets(roomId), launch);
    if (widget) {
        showLaunchedWidget(roomId, widget.id, launch.data);
        return;
    }
    if (!canManageWidgets(roomId)) {
        showToast(t("widgetLaunch.notInRoom"));
        return;
    }
    if (looking) return;
    looking = true;
    try {
        const found = findLaunchRepoEntry(await repoWidgets(), launch.bundle);
        if (!found) {
            showToast(t("widgetLaunch.notInRepos"));
            return;
        }
        openModal("widget-launch-add", () => {
            widgetLaunchOffer.current = null;
        });
        widgetLaunchOffer.current = {
            roomId,
            repoRef: found.ref,
            entry: found.entry,
            data: launch.data,
        };
    } finally {
        looking = false;
    }
}

// The signed-in user's name, avatar and presence as Zam shows them to the user:
// the profile footer and the account row in settings. Each getter reads the state
// it depends on, so call it inside a $derived or a template.

import { getOwnAvatarUrl, getOwnDisplayName } from "$lib/matrix/client";
import { auth } from "$lib/stores/auth.svelte";
import { ownIndicatorPresence } from "$lib/stores/presence.svelte";
import { roomsState } from "$lib/stores/rooms.svelte";
import { settingsState } from "$lib/stores/settings.svelte";
import {
    dndInEffect,
    presenceDot,
    presenceDotClass,
    presenceLabel,
} from "$lib/utils/presence";
import { presenceControlsShown } from "$lib/utils/profilePresence";
import { aliasUserLocalpart, shownUserId } from "$lib/utils/streamerAlias";

export function ownAvatar() {
    void roomsState.roomsTick;
    return getOwnAvatarUrl();
}

/** The server profile's display name, falling back to the localpart. In streamer
 *  mode, the alias. Null while signed out. */
export function ownName(): string | null {
    void roomsState.roomsTick;
    const id = auth.userId;
    if (!id) return null;
    if (settingsState.streamerMode) return aliasUserLocalpart(id);
    return getOwnDisplayName()?.trim() || id.split(":")[0].replace("@", "");
}

export function ownShownUserId(): string {
    return auth.userId
        ? shownUserId(auth.userId, settingsState.streamerMode)
        : "";
}

export function ownPresenceView() {
    // The chosen state, not the server's: tuwunel reports the highest state
    // across all our sessions, so an away pick would never show.
    const state = ownIndicatorPresence();
    const dndOn = dndInEffect(
        settingsState.ownPresence,
        settingsState.doNotDisturb,
    );
    return {
        dotClass: presenceDotClass(presenceDot(state)),
        label: presenceLabel(state),
        shown:
            dndOn ||
            presenceControlsShown(
                settingsState.presenceUnsupported,
                settingsState.shareProfilePresence,
            ),
    };
}

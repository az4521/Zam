// Using an emoji of a pack that is not enabled turns the pack on for every
// room, so its other emoji and its stickers show up in the pickers. Such an
// emoji is found by typing its `:shortcode:` (getCustomEmojis).
import type { Room } from "matrix-js-sdk";
import { t } from "$lib/i18n";
import {
    getUnenabledPacksUsed,
    isPackGlobal,
    setPackGlobal,
} from "$lib/matrix/client";
import { captureClient, ownedClient } from "$lib/matrix/runtime";
import { emoticonsFromHtml } from "$lib/utils/messageBody";
import { roomsState } from "./rooms.svelte";
import { showErrorToast, showToast } from "./toasts.svelte";

interface PackRef {
    roomId: string;
    stateKey: string;
    name: string;
}

// Packs the user turned off again from the toast: not enabled a second time
// until Zam restarts.
const declined = new Set<string>();
const keyOf = (p: PackRef) => `${p.roomId}:${p.stateKey}`;

// All enabled packs are one account data event, so changes go one by one.
let queue: Promise<unknown> = Promise.resolve();

function setPacks(
    packs: PackRef[],
    enabled: boolean,
    owner: ReturnType<typeof captureClient>,
): Promise<PackRef[]> {
    const run = queue.then(async () => {
        const changed: PackRef[] = [];
        for (const p of packs) {
            if (!ownedClient(owner)) break;
            if (isPackGlobal(p.roomId, p.stateKey) === enabled) continue;
            await setPackGlobal(p.roomId, p.stateKey, enabled);
            changed.push(p);
        }
        if (changed.length > 0) roomsState.roomsTick++;
        return changed;
    });
    queue = run.catch(() => {});
    return run;
}

/**
 * Enable the packs of the emoji in an outgoing message. `html` is its
 * formatted body, `before` that of the message it edits: emoji already in
 * there were not typed now. Never throws and never delays the send.
 */
export function enablePacksUsed(
    html: string | null | undefined,
    room: Room | undefined,
    before?: string,
): void {
    const old = new Set(emoticonsFromHtml(before).map((e) => e.mxcUrl));
    const used = emoticonsFromHtml(html).filter((e) => !old.has(e.mxcUrl));
    const packs = getUnenabledPacksUsed(used, room, roomsState.activeSpaceId)
        .flatMap(({ roomId, stateKey, name }): PackRef[] =>
            roomId === undefined || stateKey === undefined
                ? []
                : [{ roomId, stateKey, name }],
        )
        .filter((p) => !declined.has(keyOf(p)));
    if (packs.length === 0) return;

    const owner = captureClient();
    const failed = (err: unknown) => {
        console.warn("Changing the enabled emoji packs failed:", err);
        if (ownedClient(owner))
            showErrorToast(t("sharedPackSettings.failedToSave"));
    };
    setPacks(packs, true, owner)
        .then((enabled) => {
            if (enabled.length === 0 || !ownedClient(owner)) return;
            showToast(
                t("sharedPackSettings.autoEnabled", {
                    name: enabled.map((p) => p.name).join(", "),
                }),
                {
                    tone: "accent",
                    action: {
                        label: t("sharedPackSettings.undo"),
                        run: () => {
                            for (const p of enabled) declined.add(keyOf(p));
                            setPacks(enabled, false, owner).catch(failed);
                        },
                    },
                },
            );
        })
        .catch(failed);
}

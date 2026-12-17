// The simulcast layer a viewer last held for a remote screen share, kept per
// share (participant identity + track source) rather than per publication.
// A share that is republished (a sharer's resolution change makes a new track
// and publication) would otherwise start the viewer back on the top layer and
// re-probe a link it already proved too thin for. Bounded and expiring, and
// lives on a call, so it goes with the call.

import type { ShareLayer } from "./shareLayerHold";

/** How long a held layer is remembered after it was last seen: long enough
 *  to cover a resolution or codec republish mid-share, short enough that
 *  stopping a share and starting a new one (e.g. after switching to GPU
 *  encoding) starts fresh on the top layer. */
export const SHARE_LAYER_MEMORY_MS = 15_000;
/** Shares remembered at once (a call has a handful at most). */
const SHARE_LAYER_MEMORY_MAX = 16;

export class ShareLayerMemory {
    private last = new Map<string, { layer: ShareLayer; at: number }>();

    /** Record the layer a share is held on now. */
    remember(key: string, layer: ShareLayer, now: number): void {
        this.last.delete(key);
        this.last.set(key, { layer, at: now });
        while (this.last.size > SHARE_LAYER_MEMORY_MAX) {
            const oldest = this.last.keys().next().value;
            if (oldest === undefined) break;
            this.last.delete(oldest);
        }
    }

    /** The layer last held for a share, or null when none is known or it has
     *  expired. Reading does not forget it: a share can come back many times. */
    recall(key: string, now: number): ShareLayer | null {
        const r = this.last.get(key);
        if (!r) return null;
        if (now - r.at > SHARE_LAYER_MEMORY_MS) {
            this.last.delete(key);
            return null;
        }
        return r.layer;
    }

    /** Clear any remembered low layer (e.g. when a viewer toggles Watch on). */
    forget(key: string): void {
        this.last.delete(key);
    }
}

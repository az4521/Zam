import { describe, expect, it } from "vitest";
import { flushSync, untrack } from "svelte";
import v8 from "node:v8";
import vm from "node:vm";

class OuterStore {
    tick = $state(0);
}

function forceGc(): void {
    v8.setFlagsFromString("--expose_gc");
    const gc = vm.runInNewContext("gc") as () => void;
    gc();
}

function mountAndUnmount(store: OuterStore): WeakRef<{ tag: string }> {
    let ref!: WeakRef<{ tag: string }>;
    const destroy = $effect.root(() => {
        const pinned = { tag: "leaked-context" };
        ref = new WeakRef(pinned);

        const tabs = $derived.by(() => {
            void store.tick;
            return [{ source: pinned }];
        });
        const active = $derived(tabs[0]);
        const source = $derived(active?.source);

        $effect(() => {
            untrack(() => source);
        });
    });

    flushSync();
    destroy();
    flushSync();
    return ref;
}

describe("Svelte 5 derived untrack leak (#18827)", () => {
    it("does not retain derived chains read via untrack() inside an effect after teardown", async () => {
        const store = new OuterStore();
        const ref = mountAndUnmount(store);

        // Trigger a write on the outer long-lived signal as happens in real usage.
        store.tick += 1;
        flushSync();

        // WeakRef targets are guaranteed to remain alive until the current turn ends.
        await new Promise((r) => setTimeout(r, 0));
        forceGc();
        forceGc();
        expect(ref.deref()).toBeUndefined();
    });
});

import { getContext, setContext } from "svelte";

// WidgetFrame provides the portal target for its dialogs. The target is read
// through a getter, so a change (entering or leaving fullscreen) reaches the
// dialogs without re-creating them.
const KEY = Symbol("widget-portal-target");

interface WidgetPortalContext {
    readonly current: HTMLElement | undefined;
}

export function provideWidgetPortal(get: () => HTMLElement | undefined): void {
    setContext<WidgetPortalContext>(KEY, {
        get current() {
            return get();
        },
    });
}

/** The widget's portal target, or undefined outside a widget frame (the
 *  Portal then uses the main document body). */
export function useWidgetPortal(): WidgetPortalContext {
    return (
        getContext<WidgetPortalContext | undefined>(KEY) ?? {
            current: undefined,
        }
    );
}

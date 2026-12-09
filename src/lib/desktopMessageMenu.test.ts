import { afterEach, describe, expect, it, vi } from "vitest";
import {
    installDesktopMessageMenu,
    publishMessageMenu,
} from "./desktopMessageMenu";

function installMockDesktopBridge() {
    let listener: ((key: string) => void) | null = null;
    const setMessageActions = vi.fn();
    const onMessageAction = vi.fn((cb: (key: string) => void) => {
        listener = cb;
        return () => {
            if (listener === cb) listener = null;
        };
    });
    (window as unknown as { desktop?: unknown }).desktop = {
        contextMenu: { setMessageActions, onMessageAction },
    };
    return {
        setMessageActions,
        fireAction(key: string) {
            listener?.(key);
        },
    };
}

describe("desktopMessageMenu", () => {
    afterEach(() => {
        delete (window as unknown as { desktop?: unknown }).desktop;
    });

    it("clears the published callback after an action fires", () => {
        const bridge = installMockDesktopBridge();
        const unsub = installDesktopMessageMenu();
        const run = vi.fn();

        publishMessageMenu([{ key: "reply", label: "Reply" }], run);
        bridge.fireAction("reply");
        bridge.fireAction("reply");

        expect(run).toHaveBeenCalledTimes(1);
        expect(run).toHaveBeenCalledWith("reply");
        unsub();
    });

    it("clears the callback when its returned disposer is called", () => {
        const bridge = installMockDesktopBridge();
        const unsub = installDesktopMessageMenu();
        const run = vi.fn();

        const dispose = publishMessageMenu(
            [{ key: "reply", label: "Reply" }],
            run,
        );
        dispose();
        bridge.fireAction("reply");

        expect(run).not.toHaveBeenCalled();
        unsub();
    });

    it("does not clear a newer publish when an older disposer runs", () => {
        const bridge = installMockDesktopBridge();
        const unsub = installDesktopMessageMenu();
        const oldRun = vi.fn();
        const newRun = vi.fn();

        const disposeOld = publishMessageMenu(
            [{ key: "old", label: "Old" }],
            oldRun,
        );
        const disposeNew = publishMessageMenu(
            [{ key: "new", label: "New" }],
            newRun,
        );
        disposeOld();
        bridge.fireAction("new");

        expect(oldRun).not.toHaveBeenCalled();
        expect(newRun).toHaveBeenCalledTimes(1);
        expect(newRun).toHaveBeenCalledWith("new");

        disposeNew();
        unsub();
    });
});

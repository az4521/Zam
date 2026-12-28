import { beforeEach, describe, expect, it, vi } from "vitest";

async function load() {
    vi.resetModules();
    return import("./settings.svelte");
}

// Each test loads the whole store twice, which can pass 5 s on a busy machine.
describe("pop-up and taskbar flash settings", { timeout: 30_000 }, () => {
    beforeEach(() => localStorage.clear());

    it("keeps what the setting for both was set to", async () => {
        const first = await load();
        first.setDesktopAlertMode("none");
        for (const key of Object.keys(localStorage))
            if (key.includes("taskbarFlashMode")) localStorage.removeItem(key);
        const { settingsState } = await load();
        expect(settingsState.desktopAlertMode).toBe("none");
        expect(settingsState.taskbarFlashMode).toBe("none");
    });

    it("changes one without the other, also after a restart", async () => {
        const first = await load();
        first.setDesktopAlertMode("none");
        expect(first.settingsState.taskbarFlashMode).toBe("all");
        const second = await load();
        expect(second.settingsState.taskbarFlashMode).toBe("all");
        second.setTaskbarFlashMode("loud");
        expect(second.settingsState.desktopAlertMode).toBe("none");
    });
});

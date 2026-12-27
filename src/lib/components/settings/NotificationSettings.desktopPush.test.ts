import { afterEach, describe, expect, it, vi } from "vitest";
import { flushSync, mount, tick, unmount } from "svelte";
import NotificationSettings from "./NotificationSettings.svelte";
import type { DesktopPushStatus } from "$lib/desktopPush";

const KDE = { name: "org.unifiedpush.Distributor.kde", label: "KDE" };
const base: DesktopPushStatus = {
    enabled: false,
    distributor: null,
    distributors: [KDE],
    endpoint: null,
    gateway: null,
    error: null,
};

let instance: Record<string, unknown> | null = null;
let host: HTMLElement | null = null;

async function settle() {
    for (let i = 0; i < 4; i++) await tick();
    flushSync();
}

async function render(
    status: DesktopPushStatus,
    { supported = true, after = status, service = "unifiedpush" } = {},
) {
    const setEnabled = vi.fn(async () => after);
    (window as unknown as { desktop: unknown }).desktop = {
        push: {
            supported,
            service,
            info: async () => status,
            setEnabled,
            onStatus: () => () => {},
            onOpen: () => () => {},
        },
    };
    host = document.createElement("div");
    document.body.appendChild(host);
    instance = mount(NotificationSettings, { target: host });
    await settle();
    return setEnabled;
}

const toggle = () =>
    host!.querySelector<HTMLButtonElement>(
        '[aria-label="Notify me while Zam is closed"]',
    );

afterEach(() => {
    if (instance) unmount(instance);
    instance = null;
    host?.remove();
    host = null;
    delete (window as unknown as { desktop?: unknown }).desktop;
});

describe("NotificationSettings while Zam is closed", () => {
    it("is hidden where there is no push service to use", async () => {
        await render(base, { supported: false });
        expect(toggle()).toBeNull();
    });

    it("turns on and names the service", async () => {
        const setEnabled = await render(base, {
            after: {
                ...base,
                enabled: true,
                distributor: KDE.name,
                endpoint: "https://p.example/x",
            },
        });
        toggle()!.click();
        await settle();
        expect(setEnabled).toHaveBeenCalledWith(true, undefined);
        expect(host!.textContent).toContain(
            "Currently using UnifiedPush (KDE).",
        );
    });

    it("says what is missing without a distributor", async () => {
        await render({ ...base, distributors: [] });
        expect(toggle()!.disabled).toBe(true);
        expect(host!.textContent).toContain("install KUnifiedPush");
    });

    it("explains a distributor with no push server", async () => {
        await render({ ...base, enabled: true, error: "ACTION_REQUIRED" });
        expect(host!.textContent).toContain("has no push server yet");
    });
});

describe("NotificationSettings while Zam is closed, on Windows", () => {
    const wns = { ...base, distributors: [] };
    const service = "wns";

    it("can be switched on with no distributor to choose", async () => {
        const setEnabled = await render(wns, {
            service,
            after: { ...wns, enabled: true, endpoint: "https://wns/x" },
        });
        expect(host!.textContent).not.toContain("UnifiedPush");
        toggle()!.click();
        await settle();
        expect(setEnabled).toHaveBeenCalledWith(true, undefined);
        expect(host!.textContent).toContain("Windows starts Zam");
    });

    it("says what it is waiting for or missing", async () => {
        await render({ ...wns, installing: true }, { service });
        expect(host!.textContent).toContain("Installing the Windows App");
        unmount(instance!);
        instance = null;
        host!.remove();
        await render(
            { ...wns, enabled: true, error: "NO_RUNTIME" },
            { service },
        );
        expect(host!.textContent).toContain("Runtime is missing");
    });
});

import { afterEach, describe, expect, it, vi } from "vitest";
import { flushSync, mount, unmount } from "svelte";
import GpuExperiments from "./GpuExperiments.svelte";

let instance: ReturnType<typeof mount> | null = null;
let host: HTMLElement | null = null;

function setup(over: Record<string, unknown> = {}) {
    const debug = {
        get: vi.fn(async () => ({
            definitions: [
                { id: "NVD_10BIT", group: "driver", values: ["nv12", "p010"] },
                { id: "extraSwitches", group: "chromium", values: null },
                { id: "NVD_LOG", group: "logs", values: ["on", "verbose"] },
            ],
            options: {},
            applied: {},
            paused: false,
            logging: false,
            ...over,
        })),
        set: vi.fn(async (o: Record<string, string>) => o),
        readLog: vi.fn(async () => "a log line"),
        clearLog: vi.fn(async () => {}),
    };
    const relaunch = vi.fn();
    (window as unknown as { desktop: unknown }).desktop = {
        gpu: { debug, relaunch, info: async () => ({}) },
    };
    return { debug, relaunch };
}

async function render() {
    host = document.createElement("div");
    document.body.append(host);
    instance = mount(GpuExperiments, { target: host });
    await vi.waitFor(() => {
        flushSync();
        expect(host!.textContent).toContain("GPU experiments");
    });
}

const button = (name: string) =>
    [...host!.querySelectorAll("button")].find(
        (b) => b.textContent?.trim() === name,
    );

afterEach(() => {
    if (instance) unmount(instance);
    instance = null;
    host?.remove();
    delete (window as unknown as { desktop?: unknown }).desktop;
});

describe("GpuExperiments", () => {
    it("saves a choice, offers a restart, and takes it back", async () => {
        const { debug, relaunch } = setup();
        await render();
        expect(button("Restart")).toBeUndefined();
        const select = host!.querySelector("select")!;
        select.value = "p010";
        select.dispatchEvent(new Event("change", { bubbles: true }));
        await vi.waitFor(() =>
            expect(debug.set).toHaveBeenCalledWith({ NVD_10BIT: "p010" }),
        );
        flushSync();
        button("Restart")!.click();
        expect(relaunch).toHaveBeenCalled();
        button("Reset all")!.click();
        await vi.waitFor(() => expect(debug.set).toHaveBeenLastCalledWith({}));
        flushSync();
        expect(button("Restart")).toBeUndefined();
    });

    it("turns every log on at once and shows the log", async () => {
        const { debug } = setup();
        await render();
        button("Turn on all logs")!.click();
        await vi.waitFor(() =>
            expect(debug.set.mock.calls[0]?.[0]).toMatchObject({
                ZAM_GPU_LOG: "on",
                NVD_LOG: "verbose",
            }),
        );
        button("Show log")!.click();
        await vi.waitFor(() => {
            flushSync();
            expect(host!.textContent).toContain("a log line");
        });
    });

    it("says when a failed start left the options out", async () => {
        setup({ paused: true, options: { NVD_10BIT: "p010" } });
        await render();
        expect(host!.textContent).toContain(
            "The last start with these options",
        );
    });
});

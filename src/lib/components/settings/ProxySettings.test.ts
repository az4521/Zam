import { describe, it, expect, afterEach, vi } from "vitest";
import { mount, unmount, flushSync, tick } from "svelte";
import ProxySettings from "./ProxySettings.svelte";

let instance: Record<string, unknown> | null = null;
let host: HTMLElement | null = null;

function info(extra: Partial<DesktopProxyInfo> = {}): DesktopProxyInfo {
    return {
        mode: "system",
        rules: "",
        bypass: "",
        pacUrl: "",
        calls: "default",
        launchFlags: [],
        callBypassAddresses: [],
        callBypassAvailable: true,
        error: null,
        ...extra,
    };
}

function setup(initial: DesktopProxyInfo) {
    const proxy = {
        info: vi.fn(async () => initial),
        set: vi.fn(async (p: DesktopProxyPrefs) => info({ ...p })),
        callTargets: vi.fn(async () => {}),
    };
    (window as unknown as { desktop: unknown }).desktop = { proxy };
    return proxy;
}

async function render() {
    host = document.createElement("div");
    document.body.appendChild(host);
    instance = mount(ProxySettings, { target: host });
    await vi.waitFor(() => {
        flushSync();
        if (!host!.querySelector("#proxy-mode")) throw new Error("not yet");
    });
    await tick();
    flushSync();
}

function select(id: string, value: string) {
    const el = host!.querySelector<HTMLSelectElement>(`#${id}`)!;
    el.value = value;
    el.dispatchEvent(new Event("change"));
    flushSync();
}

function type(id: string, value: string) {
    const el = host!.querySelector<HTMLInputElement>(`#${id}`)!;
    el.value = value;
    el.dispatchEvent(new Event("input"));
    flushSync();
}

const saveButton = () =>
    [...host!.querySelectorAll("button")].find(
        (b) => b.textContent?.trim() === "Save",
    )!;

afterEach(() => {
    if (instance) unmount(instance);
    instance = null;
    host?.remove();
    delete (window as unknown as { desktop?: unknown }).desktop;
});

describe("ProxySettings", () => {
    it("saves a manual proxy with calls going direct", async () => {
        const proxy = setup(info());
        await render();
        expect(saveButton().disabled).toBe(true);
        select("proxy-mode", "manual");
        type("proxy-rules", "socks5://127.0.0.1:9050");
        select("proxy-calls", "direct");
        expect(saveButton().disabled).toBe(false);
        saveButton().click();
        await vi.waitFor(() => expect(proxy.set).toHaveBeenCalled());
        expect(proxy.set.mock.calls[0][0]).toEqual({
            mode: "manual",
            rules: "socks5://127.0.0.1:9050",
            bypass: "",
            username: "",
            password: "",
            isolate: false,
            pacUrl: "",
            calls: "direct",
        });
    });

    it("saves a sign-in, or isolation in its place", async () => {
        const proxy = setup(info({ username: "", password: "" }));
        await render();
        select("proxy-mode", "manual");
        type("proxy-rules", "socks5://127.0.0.1:9050");
        type("proxy-username", "az");
        type("proxy-password", " pw ");
        saveButton().click();
        await vi.waitFor(() => expect(proxy.set).toHaveBeenCalled());
        expect(proxy.set.mock.calls[0][0]).toMatchObject({
            username: "az",
            password: " pw ",
            isolate: false,
        });
        await vi.waitFor(() => expect(saveButton().disabled).toBe(true));
        host!.querySelector<HTMLButtonElement>("[role=switch]")!.click();
        flushSync();
        expect(host!.querySelector("#proxy-username")).toBeNull();
        saveButton().click();
        await vi.waitFor(() => expect(proxy.set).toHaveBeenCalledTimes(2));
        expect(proxy.set.mock.calls[1][0]).toMatchObject({ isolate: true });
    });

    it("hides the sign-in when the native app is too old for it", async () => {
        setup(info({ mode: "manual" }));
        await render();
        expect(host!.querySelector("#proxy-rules")).not.toBeNull();
        expect(host!.querySelector("#proxy-username")).toBeNull();
        expect(host!.querySelector("[role=switch]")).toBeNull();
    });

    it("shows the launch flags in system mode", async () => {
        setup(
            info({ launchFlags: ["--proxy-server=socks5://127.0.0.1:9050"] }),
        );
        await render();
        expect(host!.textContent).toContain(
            "--proxy-server=socks5://127.0.0.1:9050",
        );
    });

    it("warns that calls can't bypass the OS proxy settings", async () => {
        setup(info());
        await render();
        select("proxy-calls", "direct");
        expect(host!.textContent).toContain(
            "Calls can't bypass the system proxy settings",
        );
        select("proxy-mode", "manual");
        expect(host!.textContent).not.toContain(
            "Calls can't bypass the system proxy settings",
        );
    });

    it("offers only what Android supports", async () => {
        setup(
            info({
                modes: ["system", "direct", "manual"],
                callModes: ["default", "direct"],
            }),
        );
        await render();
        const options = (id: string) =>
            [...host!.querySelectorAll<HTMLOptionElement>(`#${id} option`)].map(
                (o) => o.value,
            );
        expect(options("proxy-mode")).not.toContain("pac");
        expect(options("proxy-calls")).not.toContain("proxy");
        select("proxy-mode", "manual");
        expect(host!.textContent).toContain("socks5:// or http://");
    });

    it("keeps the draft when the new setting is rejected", async () => {
        const proxy = setup(info());
        proxy.set.mockResolvedValueOnce(info({ error: "Invalid proxy rules" }));
        await render();
        select("proxy-mode", "manual");
        type("proxy-rules", "bogus://x");
        saveButton().click();
        await vi.waitFor(() =>
            expect(host!.textContent).toContain("Invalid proxy rules"),
        );
        expect(
            host!.querySelector<HTMLInputElement>("#proxy-rules")!.value,
        ).toBe("bogus://x");
    });

    it("says when the WebView can't set a proxy", async () => {
        setup(info({ supported: false }));
        host = document.createElement("div");
        document.body.appendChild(host);
        instance = mount(ProxySettings, { target: host });
        await vi.waitFor(() => {
            flushSync();
            expect(host!.textContent).toContain("can't set a proxy");
        });
        expect(host.querySelector("#proxy-mode")).toBeNull();
    });

    it("renders nothing outside the desktop app", async () => {
        host = document.createElement("div");
        document.body.appendChild(host);
        instance = mount(ProxySettings, { target: host });
        flushSync();
        expect(host.textContent?.trim()).toBe("");
    });
});

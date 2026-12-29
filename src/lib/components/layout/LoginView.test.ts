import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flushSync, mount, tick, unmount } from "svelte";

const HOME = "https://matrix.example.org";
const config = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));
const login = vi.hoisted(() => vi.fn());

vi.mock("$app/state", () => ({
    page: { state: {}, url: new URL("http://x") },
}));
vi.mock("$app/navigation", () => ({ replaceState: () => {} }));
vi.mock("$lib/runtimeConfig", async (importOriginal) => ({
    ...(await importOriginal<typeof import("$lib/runtimeConfig")>()),
    runtimeConfig: () => config.value,
}));
vi.mock("$lib/webPush", async (importOriginal) => ({
    ...(await importOriginal<typeof import("$lib/webPush")>()),
    requestWebPushPermission: async () => {},
}));
vi.mock("$lib/matrix/client", async (importOriginal) => ({
    ...(await importOriginal<typeof import("$lib/matrix/client")>()),
    getLoginOptions: async (baseUrl: string) => ({
        baseUrl,
        options: { password: true, loginToken: false, sso: null },
        oauth: null,
    }),
    login,
}));

import LoginView from "./LoginView.svelte";

let instance: Record<string, unknown> | null = null;

beforeEach(() => {
    config.value = { defaultHomeserver: HOME };
    login.mockReset().mockResolvedValue({ userId: "@me:example.org" });
    window.matchMedia ??= (() => ({
        matches: false,
        addEventListener() {},
        removeEventListener() {},
    })) as never;
});

afterEach(() => {
    if (instance) unmount(instance);
    instance = null;
    document.body.replaceChildren();
});

async function settle() {
    for (let i = 0; i < 10; i++) await tick();
    flushSync();
}

async function render() {
    instance = mount(LoginView, {
        target: document.body,
        props: {
            isAddAccountMode: false,
            onAuthenticated: async () => {},
            onBackToActive: () => {},
        } as never,
    });
    await settle();
}

function type(id: string, value: string) {
    const field = document.querySelector<HTMLInputElement>(`#${id}`)!;
    field.value = value;
    field.dispatchEvent(new Event("input", { bubbles: true }));
}

const serverField = () => document.querySelector("#server");
const registerLink = () =>
    [...document.querySelectorAll("button")].find(
        (b) => b.textContent?.trim() === "Register",
    );

describe("LoginView", () => {
    it("offers another server and registration by default", async () => {
        await render();
        expect(serverField()).not.toBeNull();
        expect(registerLink()).toBeDefined();
    });

    it("signs in to the pinned server without showing it", async () => {
        config.value.disableCustomHomeserver = true;
        await render();
        expect(serverField()).toBeNull();
        expect(registerLink()).toBeDefined();

        type("username", "@me:elsewhere.org");
        type("password", "secret");
        await settle();
        document
            .querySelector("form")!
            .dispatchEvent(new Event("submit", { cancelable: true }));
        await settle();
        expect(login).toHaveBeenCalledOnce();
        expect(login.mock.calls[0].slice(0, 3)).toEqual([HOME, "me", "secret"]);
    });

    it("leaves registration out when it is turned off", async () => {
        config.value.disableRegistration = true;
        await render();
        expect(serverField()).not.toBeNull();
        expect(registerLink()).toBeUndefined();
    });
});

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const URL_A = "https://cdn.example/a";
const SAMPLE = { bytes: 1_000_000, firstByteMs: 100, bodyMs: 1000 };

class FakeConnection extends EventTarget {
    type: string | undefined = "wifi";
}

let connection: FakeConnection;
let store: typeof import("./networkEstimate");

async function load() {
    vi.resetModules();
    store = await import("./networkEstimate");
    store.noteTransfer(URL_A, "down", SAMPLE);
}

beforeEach(() => {
    connection = new FakeConnection();
    Object.defineProperty(navigator, "connection", {
        value: connection,
        configurable: true,
    });
});

afterEach(() => {
    store.resetNetworkEstimates();
    Reflect.deleteProperty(navigator, "connection");
});

describe("networkEstimate", () => {
    it("returns what was noted until it is reset", async () => {
        await load();
        expect(store.networkEstimate(URL_A, "down")?.bps).toBe(8_000_000);
        expect(store.networkEstimate(URL_A, "up")).toBeNull();
        store.resetNetworkEstimates();
        expect(store.networkEstimate(URL_A, "down")).toBeNull();
    });

    it("forgets everything when the device comes back online", async () => {
        await load();
        window.dispatchEvent(new Event("online"));
        expect(store.networkEstimate(URL_A, "down")).toBeNull();
    });

    it("forgets everything only when the kind of connection changes", async () => {
        await load();
        connection.dispatchEvent(new Event("change"));
        expect(store.networkEstimate(URL_A, "down")).not.toBeNull();

        connection.type = "cellular";
        connection.dispatchEvent(new Event("change"));
        expect(store.networkEstimate(URL_A, "down")).toBeNull();

        store.noteTransfer(URL_A, "down", SAMPLE);
        connection.dispatchEvent(new Event("change"));
        expect(store.networkEstimate(URL_A, "down")).not.toBeNull();
    });

    it("works without navigator.connection", async () => {
        Reflect.deleteProperty(navigator, "connection");
        await load();
        expect(store.networkEstimate(URL_A, "down")).not.toBeNull();
    });
});

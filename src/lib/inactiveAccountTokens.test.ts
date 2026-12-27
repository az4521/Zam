import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { IDBFactory } from "fake-indexeddb";
import { getCryptoOwnerLockName } from "$lib/utils/cryptoStore";

vi.mock("$lib/nativeSession", () => ({
    syncNativeAccounts: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("$lib/swAccounts", () => ({ syncServiceWorkerAccounts: vi.fn() }));

const KEY = "matrix_accounts";
const HS = "https://hs.example";
const ISSUER = "https://auth.example/";
const A = "@a:hs";
const B = "@b:hs";

/** Web Locks as far as this code uses them, shared by every "tab". */
function fakeLocks() {
    const held = new Map<string, Promise<unknown>>();
    return {
        query: async () => ({
            held: [...held.keys()].map((name) => ({ name, mode: "exclusive" })),
        }),
        request: async (name: string, ...rest: unknown[]) => {
            const fn = rest.at(-1) as () => unknown;
            const opts = rest[0] as { mode?: string };
            if (opts?.mode === "shared") return fn();
            while (held.has(name)) await held.get(name);
            const run = Promise.resolve(fn());
            held.set(name, run);
            try {
                return await run;
            } finally {
                held.delete(name);
            }
        },
    };
}

function account(userId: string, over: Record<string, unknown> = {}) {
    return {
        userId,
        deviceId: `DEV${userId}`,
        homeserverUrl: HS,
        accessToken: `${userId}-1`,
        refreshToken: `${userId}-r1`,
        accessTokenExpiresAt: Date.now() - 1000,
        oauth: { clientId: "cid", issuer: ISSUER },
        ...over,
    };
}

function store(over: Record<string, unknown> = {}) {
    localStorage.setItem(
        KEY,
        JSON.stringify({
            version: 1,
            activeUserId: A,
            accounts: [
                account(A, { accessTokenExpiresAt: Date.now() + 300_000 }),
                account(B, over),
            ],
        }),
    );
}

function storedB() {
    return JSON.parse(localStorage.getItem(KEY)!).accounts.find(
        (a: { userId: string }) => a.userId === B,
    );
}

/** The refresh tokens the provider was sent, in order. */
let sent: string[] = [];
/** Resolves the provider's answer when set; answers at once otherwise. */
let hold: Promise<void> | null = null;
let live = "";

async function loadTab() {
    vi.resetModules();
    const lock = await import("$lib/appPageLock");
    await lock.holdAppPageLock();
    return {
        lock,
        tokens: await import("./inactiveAccountTokens"),
        accounts: await import("$lib/stores/accounts.svelte"),
    };
}

beforeEach(() => {
    localStorage.clear();
    globalThis.indexedDB = new IDBFactory();
    sent = [];
    hold = null;
    live = `${B}-r1`;
    vi.stubGlobal("navigator", { locks: fakeLocks() });
    vi.stubGlobal(
        "fetch",
        vi.fn(async (url: string, init?: RequestInit) => {
            if (url.endsWith("/auth_metadata"))
                return new Response(
                    JSON.stringify({
                        issuer: ISSUER,
                        token_endpoint: `${ISSUER}token`,
                    }),
                );
            const rt = new URLSearchParams(String(init?.body)).get(
                "refresh_token",
            )!;
            sent.push(rt);
            await hold;
            // Single use, as strict providers have it.
            if (rt !== live)
                return new Response('{"error":"invalid_grant"}', {
                    status: 400,
                });
            live = `${B}-r${sent.length + 1}`;
            return new Response(
                JSON.stringify({
                    access_token: `${B}-${sent.length + 1}`,
                    refresh_token: live,
                    token_type: "Bearer",
                    expires_in: 300,
                }),
            );
        }),
    );
});

afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

describe("refreshInactiveAccount", () => {
    it("refreshes and stores the rotated pair, once for concurrent calls", async () => {
        store();
        const { tokens } = await loadTab();
        const [one, two] = await Promise.all([
            tokens.refreshInactiveAccount(B, `${B}-1`),
            tokens.refreshInactiveAccount(B, `${B}-1`),
        ]);
        expect(one).toEqual({ accessToken: `${B}-2` });
        expect(two).toEqual(one);
        expect(sent).toEqual([`${B}-r1`]);
        expect(storedB()).toMatchObject({
            accessToken: `${B}-2`,
            refreshToken: `${B}-r2`,
        });
    });

    it("uses the result of another tab's refresh instead of the used-up token", async () => {
        store();
        const first = await loadTab();
        const second = await loadTab();
        const results = await Promise.all([
            first.tokens.refreshInactiveAccount(B, `${B}-1`),
            second.tokens.refreshInactiveAccount(B, `${B}-1`),
        ]);
        expect(results).toEqual([
            { accessToken: `${B}-2` },
            { accessToken: `${B}-2` },
        ]);
        expect(sent).toHaveLength(1);
    });

    it("never refreshes the active account or one another tab runs", async () => {
        store();
        const { tokens } = await loadTab();
        const failed = { accessToken: null, refused: false };
        expect(await tokens.refreshInactiveAccount(A, `${A}-1`)).toEqual(
            failed,
        );
        let close!: () => void;
        void navigator.locks.request(
            getCryptoOwnerLockName(B, `DEV${B}`),
            () => new Promise<void>((r) => (close = r)),
        );
        expect(await tokens.refreshInactiveAccount(B, `${B}-1`)).toEqual(
            failed,
        );
        expect(sent).toEqual([]);
        close();
    });

    it("leaves the refresh to the hidden push page once the lock is released", async () => {
        store();
        const { tokens, lock } = await loadTab();
        lock.releaseAppPageLock();
        expect(await tokens.refreshInactiveAccount(B, `${B}-1`)).toEqual({
            accessToken: null,
            refused: false,
        });
        expect(sent).toEqual([]);
    });

    it("does not send a refused refresh token again", async () => {
        store();
        live = "something else";
        const { tokens } = await loadTab();
        const refused = { accessToken: null, refused: true };
        expect(await tokens.refreshInactiveAccount(B, `${B}-1`)).toEqual(
            refused,
        );
        expect(await tokens.refreshInactiveAccount(B, `${B}-1`)).toEqual(
            refused,
        );
        expect(sent).toHaveLength(1);
    });

    it("is waited for before the page is left, and nothing starts after", async () => {
        store();
        let answer!: () => void;
        hold = new Promise((r) => (answer = r));
        const { tokens } = await loadTab();
        void tokens.refreshInactiveAccount(B, `${B}-1`);
        await vi.waitFor(() => expect(sent).toHaveLength(1));
        let settled = false;
        const leaving = tokens
            .settleTokenRefreshes({ leave: true })
            .then(() => (settled = true));
        await Promise.resolve();
        expect(settled).toBe(false);
        answer();
        await leaving;
        expect(storedB().refreshToken).toBe(`${B}-r2`);
        await tokens.refreshInactiveAccount(B, `${B}-2`);
        expect(sent).toHaveLength(1);
    });
});

describe("startInactiveAccountRefresher", () => {
    it("keeps the token fresh ahead of its expiry", async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        store({ accessTokenExpiresAt: Date.now() + 300_000 });
        const { tokens } = await loadTab();
        const stop = tokens.startInactiveAccountRefresher();
        await vi.advanceTimersByTimeAsync(100_000);
        expect(sent).toHaveLength(0);
        await vi.advanceTimersByTimeAsync(60_000);
        await vi.waitFor(() => expect(sent).toHaveLength(1));
        await vi.waitFor(() => expect(storedB().accessToken).toBe(`${B}-2`));
        stop();
        await vi.advanceTimersByTimeAsync(600_000);
        expect(sent).toHaveLength(1);
    });
});

describe("registry shared between tabs", () => {
    it("does not write an older token pair over another tab's refresh", async () => {
        store();
        const stale = await loadTab();
        const other = await loadTab();
        await other.tokens.refreshInactiveAccount(B, `${B}-1`);
        // Any save by the first tab, such as its own account's refresh.
        await stale.accounts.updateTokens(A, {
            accessToken: `${A}-2`,
            refreshToken: `${A}-r2`,
            expiresAt: Date.now() + 600_000,
        });
        expect(storedB().refreshToken).toBe(`${B}-r2`);
    });
});

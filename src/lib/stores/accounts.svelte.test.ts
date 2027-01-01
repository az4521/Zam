import { beforeEach, describe, expect, it, vi } from "vitest";
import { IDBFactory } from "fake-indexeddb";

const REGISTRY_KEY = "matrix_accounts";
const alice = {
    userId: "@alice:example.org",
    accessToken: "token",
    deviceId: "DEV",
    homeserverUrl: "https://example.org",
};

/** The modules as a freshly loaded page has them. */
async function loadPage() {
    vi.resetModules();
    return {
        accounts: await import("./accounts.svelte"),
        backup: await import("$lib/utils/registryBackup"),
    };
}

describe("recoverRegistryFromBackup", () => {
    beforeEach(() => {
        localStorage.clear();
        globalThis.indexedDB = new IDBFactory();
    });

    async function signInAndClosePage() {
        const page = await loadPage();
        page.accounts.upsertAndActivate(alice);
        const raw = localStorage.getItem(REGISTRY_KEY)!;
        await page.backup.writeRegistryBackup(raw);
    }

    it("brings accounts back when localStorage was wiped", async () => {
        await signInAndClosePage();
        localStorage.clear();

        const { accounts } = await loadPage();
        expect(await accounts.recoverRegistryFromBackup()).toBe(true);
        expect(accounts.getActiveAccount()?.userId).toBe(alice.userId);
    });

    // The page can close before the backup hears about a sign-out.
    it("keeps a signed-out account signed out when its backup is stale", async () => {
        await signInAndClosePage();
        localStorage.setItem(
            REGISTRY_KEY,
            JSON.stringify({ version: 1, activeUserId: null, accounts: [] }),
        );

        const { accounts, backup } = await loadPage();
        expect(await accounts.recoverRegistryFromBackup()).toBe(false);
        expect(accounts.getActiveAccount()).toBeNull();
        expect(await backup.readRegistryBackup()).not.toContain(
            alice.accessToken,
        );
    });
});

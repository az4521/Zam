import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const REGISTRY_KEY = "matrix_accounts";

const mocks = vi.hoisted(() => {
    let resolveBackupRead: ((v: string | null) => void) | null = null;
    let resolveLeaveCall: (() => void) | null = null;
    let resolveReleaseClient: ((v: boolean) => void) | null = null;
    const replaceMock = vi.fn();
    const reloadMock = vi.fn();
    const abandonMock = vi.fn();
    const forgetPictureMock = vi.fn();
    return {
        getResolveBackupRead: () => resolveBackupRead,
        setResolveBackupRead: (fn: ((v: string | null) => void) | null) => {
            resolveBackupRead = fn;
        },
        getResolveLeaveCall: () => resolveLeaveCall,
        setResolveLeaveCall: (fn: (() => void) | null) => {
            resolveLeaveCall = fn;
        },
        getResolveReleaseClient: () => resolveReleaseClient,
        setResolveReleaseClient: (fn: ((v: boolean) => void) | null) => {
            resolveReleaseClient = fn;
        },
        replaceMock,
        reloadMock,
        abandonMock,
        forgetPictureMock,
    };
});

vi.mock("$lib/nativeSession", () => ({
    syncNativeAccounts: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("$lib/swAccounts", () => ({
    syncServiceWorkerAccounts: vi.fn(),
}));
vi.mock("$lib/nativeVault", () => ({
    kvGet: vi.fn().mockResolvedValue(null),
    kvSet: vi.fn().mockResolvedValue(undefined),
    vaultAvailable: () => false,
}));
vi.mock("$lib/utils/registryBackup", async (importOriginal) => {
    const actual =
        await importOriginal<typeof import("$lib/utils/registryBackup")>();
    return {
        ...actual,
        writeRegistryBackup: vi.fn().mockResolvedValue(undefined),
        readRegistryBackup: vi.fn(
            () =>
                new Promise<string | null>((resolve) => {
                    mocks.setResolveBackupRead(resolve);
                }),
        ),
    };
});
vi.mock("$lib/matrix/client", () => ({
    leaveVoiceCall: vi.fn(
        () =>
            new Promise<void>((resolve) => {
                mocks.setResolveLeaveCall(resolve);
            }),
    ),
    hasSendsInFlight: () => false,
    releaseClientForBackground: vi.fn(
        () =>
            new Promise<boolean>((resolve) => {
                mocks.setResolveReleaseClient(resolve);
            }),
    ),
    restartAfterBackgroundRelease: vi.fn().mockResolvedValue(false),
}));
vi.mock("$lib/matrix/runtime", () => ({
    getClient: () => ({}),
}));
vi.mock("$lib/matrix/syncLog", () => ({
    logSync: vi.fn(),
}));
vi.mock("$lib/pushDecrypt", () => ({
    setPushDecryptPageActive: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("$lib/stores/composerDrafts.svelte", () => ({
    saveDraftsForReload: vi.fn(),
}));
vi.mock("$lib/stores/voiceCall.svelte", () => ({
    voiceCallState: { roomId: null, joinPendingRoomId: null },
}));
vi.mock("$lib/stores/liveLocation.svelte", () => ({
    liveLocationState: { shares: new Map() },
}));
vi.mock("$lib/stores/outbox.svelte", () => ({
    hasOutboxItems: () => false,
}));
vi.mock("$lib/stores/attachmentSends.svelte", () => ({
    abandonAttachmentSends: mocks.abandonMock,
}));
vi.mock("$lib/stores/pageKeepAlive", () => ({
    pageKeepAliveHolds: () => 0,
}));
vi.mock("$lib/webPush", () => ({
    isIosHomeScreenApp: () => false,
}));
vi.mock("$lib/launchPicture", () => ({
    forgetLaunchPicture: mocks.forgetPictureMock,
}));
vi.mock("@capacitor/core", () => ({
    Capacitor: {
        isNativePlatform: () => true,
        getPlatform: () => "android",
    },
}));

function makeRegistry(
    activeUserId: string,
    overrides: Partial<
        Record<
            "@a:hs" | "@b:hs",
            {
                accessToken: string;
                refreshToken: string;
                accessTokenExpiresAt: number;
            }
        >
    > = {},
) {
    return {
        version: 1 as const,
        activeUserId,
        accounts: [
            {
                userId: "@a:hs",
                deviceId: "DEVA",
                homeserverUrl: "https://hs.example",
                oauth: { clientId: "cid", issuer: "https://auth.example" },
                accessToken: overrides["@a:hs"]?.accessToken ?? "tokA-1",
                refreshToken: overrides["@a:hs"]?.refreshToken ?? "refA-1",
                accessTokenExpiresAt:
                    overrides["@a:hs"]?.accessTokenExpiresAt ?? 1000,
            },
            {
                userId: "@b:hs",
                deviceId: "DEVB",
                homeserverUrl: "https://hs.example",
                oauth: { clientId: "cid", issuer: "https://auth.example" },
                accessToken: overrides["@b:hs"]?.accessToken ?? "tokB-1",
                refreshToken: overrides["@b:hs"]?.refreshToken ?? "refB-1",
                accessTokenExpiresAt:
                    overrides["@b:hs"]?.accessTokenExpiresAt ?? 1000,
            },
        ],
    };
}

describe("accountSwitch and registry races", () => {
    beforeEach(() => {
        vi.resetModules();
        localStorage.clear();
        mocks.setResolveBackupRead(null);
        mocks.setResolveLeaveCall(null);
        mocks.setResolveReleaseClient(null);
        mocks.replaceMock.mockReset();
        mocks.reloadMock.mockReset();
        mocks.abandonMock.mockReset();
        mocks.forgetPictureMock.mockReset();
        vi.stubGlobal("location", {
            ...window.location,
            replace: mocks.replaceMock,
            reload: mocks.reloadMock,
        });
    });

    afterEach(() => {
        vi.unstubAllGlobals();
        vi.useRealTimers();
    });

    it("switchActive preserves newer tokens written to localStorage while backgrounded", async () => {
        localStorage.setItem(
            REGISTRY_KEY,
            JSON.stringify(makeRegistry("@a:hs")),
        );
        const accountsMod = await import("./accounts.svelte");

        // HeadlessDecryptor rotated @b:hs's tokens in localStorage while app was backgrounded.
        localStorage.setItem(
            REGISTRY_KEY,
            JSON.stringify(
                makeRegistry("@a:hs", {
                    "@b:hs": {
                        accessToken: "tokB-2",
                        refreshToken: "refB-2",
                        accessTokenExpiresAt: 5000,
                    },
                }),
            ),
        );

        accountsMod.switchActive("@b:hs");

        expect(accountsMod.accountsState.registry.activeUserId).toBe("@b:hs");
        const b = accountsMod.accountsState.registry.accounts.find(
            (a) => a.userId === "@b:hs",
        );
        expect(b?.accessToken).toBe("tokB-2");
        expect(b?.refreshToken).toBe("refB-2");
        expect(b?.accessTokenExpiresAt).toBe(5000);
    });

    it("syncRefreshedTokensFromStorage does not clobber a concurrent switchActive", async () => {
        localStorage.setItem(
            REGISTRY_KEY,
            JSON.stringify(makeRegistry("@a:hs")),
        );
        const accountsMod = await import("./accounts.svelte");

        const syncPromise = accountsMod.syncRefreshedTokensFromStorage();
        // Concurrent tap switches to @b:hs while readRegistryBackup is awaiting.
        accountsMod.switchActive("@b:hs");

        // Backup resolves with a newer token for @a:hs while activeUserId in backup was @a:hs.
        const backup = makeRegistry("@a:hs", {
            "@a:hs": {
                accessToken: "tokA-2",
                refreshToken: "refA-2",
                accessTokenExpiresAt: 9000,
            },
        });
        mocks.getResolveBackupRead()?.(JSON.stringify(backup));
        await syncPromise;

        expect(accountsMod.accountsState.registry.activeUserId).toBe("@b:hs");
        const a = accountsMod.accountsState.registry.accounts.find(
            (acc) => acc.userId === "@a:hs",
        );
        expect(a?.accessToken).toBe("tokA-2");
    });

    it("switchToAccount activates synchronously and suppresses backgroundRelease reload", async () => {
        vi.useFakeTimers();
        localStorage.setItem(
            REGISTRY_KEY,
            JSON.stringify(makeRegistry("@a:hs")),
        );
        const accountsMod = await import("./accounts.svelte");
        const switchMod = await import("./accountSwitch");
        const bgMod = await import("$lib/backgroundRelease");

        const teardown = bgMod.initBackgroundRelease();

        // Simulate app going hidden for 2s to start background release.
        Object.defineProperty(document, "visibilityState", {
            configurable: true,
            get: () => "hidden",
        });
        document.dispatchEvent(new Event("visibilitychange"));
        await vi.advanceTimersByTimeAsync(1600);
        mocks.getResolveReleaseClient()?.(true);

        // User taps another account's notification: visibility returns to visible and switch starts.
        const switchPromise = switchMod.switchToAccount("@b:hs");
        expect(switchMod.isAccountSwitchInProgress()).toBe(true);
        expect(accountsMod.accountsState.registry.activeUserId).toBe("@b:hs");
        // The app can be killed while the switch waits below.
        expect(mocks.forgetPictureMock).toHaveBeenCalled();

        Object.defineProperty(document, "visibilityState", {
            configurable: true,
            get: () => "visible",
        });
        document.dispatchEvent(new Event("visibilitychange"));
        await Promise.resolve();
        await Promise.resolve();

        expect(mocks.reloadMock).not.toHaveBeenCalled();
        // Files go on uploading until the page really goes.
        expect(mocks.abandonMock).not.toHaveBeenCalled();

        mocks.getResolveLeaveCall()?.();
        await switchPromise;
        expect(mocks.replaceMock).toHaveBeenCalledWith("/");
        // First, or the browser would ask before it leaves.
        expect(mocks.abandonMock.mock.invocationCallOrder[0]).toBeLessThan(
            mocks.replaceMock.mock.invocationCallOrder[0],
        );

        teardown();
        switchMod.resetAccountSwitchForTests();
    });
});

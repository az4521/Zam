import { describe, expect, it } from "vitest";
import { emptyRegistry, type AccountRegistry } from "./accounts";
import { mergeNewerTokens, pickRecoveredRegistry } from "./registryBackup";

const account = {
    userId: "@alice:example.org",
    accessToken: "token",
    deviceId: "DEVICE",
    homeserverUrl: "https://example.org",
};
const full: AccountRegistry = {
    version: 1,
    activeUserId: account.userId,
    accounts: [account],
};

describe("pickRecoveredRegistry", () => {
    it("restores the backup into an empty registry", () => {
        expect(
            pickRecoveredRegistry(emptyRegistry(), JSON.stringify(full)),
        ).toEqual(full);
    });

    it("never overwrites a registry that still has accounts", () => {
        const other = { ...full, accounts: [{ ...account, userId: "@b:x" }] };
        expect(pickRecoveredRegistry(other, JSON.stringify(full))).toBeNull();
    });

    it("ignores a missing, corrupt or empty backup", () => {
        expect(pickRecoveredRegistry(emptyRegistry(), null)).toBeNull();
        expect(pickRecoveredRegistry(emptyRegistry(), undefined)).toBeNull();
        expect(pickRecoveredRegistry(emptyRegistry(), "{not json")).toBeNull();
        expect(
            pickRecoveredRegistry(
                emptyRegistry(),
                JSON.stringify(emptyRegistry()),
            ),
        ).toBeNull();
    });

    it("keeps an inactive registry inactive (expiry must not auto sign in)", () => {
        const inactive = { ...full, activeUserId: null };
        expect(
            pickRecoveredRegistry(emptyRegistry(), JSON.stringify(inactive))
                ?.activeUserId,
        ).toBeNull();
    });
});

describe("mergeNewerTokens", () => {
    const oauthAccount = {
        ...account,
        accessToken: "old-access",
        refreshToken: "old-refresh",
        accessTokenExpiresAt: 1_000,
        oauth: { clientId: "client", issuer: "https://auth.example.org/" },
    };
    const live: AccountRegistry = {
        version: 1,
        activeUserId: account.userId,
        accounts: [oauthAccount],
    };
    const withTokens = (over: Partial<typeof oauthAccount>) =>
        JSON.stringify({ ...live, accounts: [{ ...oauthAccount, ...over }] });

    it("takes a newer pair the backup kept and localStorage lost", () => {
        const merged = mergeNewerTokens(
            live,
            withTokens({
                accessToken: "new-access",
                refreshToken: "new-refresh",
                accessTokenExpiresAt: 2_000,
            }),
        );
        expect(merged?.accounts[0]).toEqual({
            ...oauthAccount,
            accessToken: "new-access",
            refreshToken: "new-refresh",
            accessTokenExpiresAt: 2_000,
        });
    });

    it("keeps the registry when it is as new or newer", () => {
        expect(mergeNewerTokens(live, JSON.stringify(live))).toBeNull();
        expect(
            mergeNewerTokens(
                live,
                withTokens({
                    refreshToken: "older",
                    accessTokenExpiresAt: 500,
                }),
            ),
        ).toBeNull();
    });

    it("never moves tokens onto another device or a missing account", () => {
        expect(
            mergeNewerTokens(
                live,
                withTokens({
                    deviceId: "OTHER",
                    refreshToken: "new-refresh",
                    accessTokenExpiresAt: 2_000,
                }),
            ),
        ).toBeNull();
        expect(
            mergeNewerTokens(
                emptyRegistry(),
                withTokens({
                    refreshToken: "new-refresh",
                    accessTokenExpiresAt: 2_000,
                }),
            ),
        ).toBeNull();
    });

    it("ignores a backup without a refresh token or expiry", () => {
        expect(
            mergeNewerTokens(
                live,
                withTokens({
                    refreshToken: undefined,
                    accessTokenExpiresAt: 2_000,
                }),
            ),
        ).toBeNull();
        expect(
            mergeNewerTokens(
                live,
                withTokens({
                    refreshToken: "new-refresh",
                    accessTokenExpiresAt: undefined,
                }),
            ),
        ).toBeNull();
        expect(mergeNewerTokens(live, null)).toBeNull();
        expect(mergeNewerTokens(live, "{not json")).toBeNull();
    });
});

import { describe, expect, it, vi } from "vitest";

vi.mock("$lib/matrix/client", () => ({
    finishOAuthTokens: vi.fn(),
    resolveHomeserver: vi.fn(),
}));
vi.mock("$lib/matrix/runtime", () => ({ getClient: () => null }));

import {
    checkCodeMatches,
    isTrustedApprovalUrl,
    serverAdvertisesQrLogin,
    waitForSecrets,
} from "./qrLoginRendezvous";

const versions = (features: Record<string, boolean>) =>
    vi.fn(async (_input: RequestInfo | URL) =>
        Response.json({ unstable_features: features }),
    );

describe("checkCodeMatches", () => {
    it("accepts the exact code, ignoring surrounding space", () => {
        expect(checkCodeMatches("42", " 42 ")).toBe(true);
    });
    it("rejects a different or empty code", () => {
        expect(checkCodeMatches("42", "24")).toBe(false);
        expect(checkCodeMatches("", "")).toBe(false);
    });
});

describe("waitForSecrets", () => {
    it("returns the secrets when they arrive in time", async () => {
        const cancel = vi.fn(async () => {});
        const result = await waitForSecrets(
            Promise.resolve({ secrets: { backup: 1 } }),
            50,
            cancel,
        );
        expect(result).toEqual({ secrets: { backup: 1 } });
        expect(cancel).not.toHaveBeenCalled();
    });
    it("gives up after the timeout and stops waiting", async () => {
        vi.useFakeTimers();
        try {
            const cancel = vi.fn(async () => {});
            const pending = new Promise<{ secrets?: number }>(() => {});
            const waiting = waitForSecrets(pending, 1000, cancel);
            await vi.advanceTimersByTimeAsync(1000);
            expect(await waiting).toBeUndefined();
            expect(cancel).toHaveBeenCalledTimes(1);
        } finally {
            vi.useRealTimers();
        }
    });
});

describe("isTrustedApprovalUrl", () => {
    const issuer = "https://account.example.org/";
    it("accepts the provider's own https origin", () => {
        expect(
            isTrustedApprovalUrl(
                "https://account.example.org/device?user_code=ABCD",
                issuer,
            ),
        ).toBe(true);
    });
    it("rejects another host, plain http and junk", () => {
        expect(isTrustedApprovalUrl("https://evil.example/", issuer)).toBe(
            false,
        );
        expect(
            isTrustedApprovalUrl("http://account.example.org/device", issuer),
        ).toBe(false);
        expect(isTrustedApprovalUrl("not a url", issuer)).toBe(false);
    });
});

describe("serverAdvertisesQrLogin", () => {
    it("reads the unstable feature flag", async () => {
        const yes = versions({ "org.matrix.msc4108": true });
        expect(await serverAdvertisesQrLogin("https://hs.test/", yes)).toBe(
            true,
        );
        expect(yes.mock.calls[0][0]).toBe(
            "https://hs.test/_matrix/client/versions",
        );
        expect(
            await serverAdvertisesQrLogin(
                "https://hs.test",
                versions({ "org.matrix.msc4108": false }),
            ),
        ).toBe(false);
    });
    it("is false when the server is unreachable", async () => {
        const down = vi.fn(async (_input: RequestInfo | URL) => {
            throw new Error("offline");
        });
        expect(await serverAdvertisesQrLogin("https://hs.test", down)).toBe(
            false,
        );
    });
    it("needs OAuth metadata too, not just the flag", async () => {
        // matrix.crafty.moe: advertises MSC4108, but its metadata 404s.
        const flagOnly = vi.fn(async (input: RequestInfo | URL) => {
            const url = String(input);
            if (url.endsWith("/_matrix/client/versions"))
                return Response.json({
                    unstable_features: { "org.matrix.msc4108": true },
                });
            return new Response("{}", { status: 404 });
        });
        expect(await serverAdvertisesQrLogin("https://hs.test", flagOnly)).toBe(
            false,
        );
        expect(flagOnly.mock.calls.map((c) => String(c[0]))).toEqual([
            "https://hs.test/_matrix/client/versions",
            "https://hs.test/_matrix/client/v1/auth_metadata",
            "https://hs.test/_matrix/client/unstable/org.matrix.msc2965/auth_metadata",
        ]);
    });
    it("accepts the unstable metadata path when the stable one is missing", async () => {
        const unstable = vi.fn(async (input: RequestInfo | URL) => {
            const url = String(input);
            if (url.endsWith("/_matrix/client/versions"))
                return Response.json({
                    unstable_features: { "org.matrix.msc4108": true },
                });
            if (url.includes("msc2965"))
                return Response.json({ issuer: "https://auth.hs.test/" });
            return new Response("{}", { status: 404 });
        });
        expect(await serverAdvertisesQrLogin("https://hs.test", unstable)).toBe(
            true,
        );
    });
});

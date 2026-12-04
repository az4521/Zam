import type { MatrixClient } from "matrix-js-sdk";
import { describe, expect, it, vi } from "vitest";

// An in-memory LiveKit: rooms by name, participants by identity. Data packets
// to a peer are dropped about 30% of the time, the way a lossy relay would.
const sim = vi.hoisted(() => {
    type Handler = (...args: unknown[]) => void;
    const rooms = new Map<string, Map<string, FakeRoom>>();
    let seed = 7;
    let dropRate = 0.3;
    const rand = () => {
        seed = (seed * 1103515245 + 12345) & 0x7fffffff;
        return seed / 0x7fffffff;
    };

    class FakeRoom {
        private readonly handlers = new Map<string, Handler[]>();
        readonly localParticipant: {
            publishData: (
                bytes: Uint8Array,
                opts: { topic?: string; destinationIdentities: string[] },
            ) => Promise<void>;
        };

        constructor(
            readonly alias: string,
            readonly identity: string,
        ) {
            this.localParticipant = {
                publishData: async (bytes, opts) => {
                    for (const dest of opts.destinationIdentities) {
                        if (rand() < dropRate) continue;
                        const target = rooms.get(alias)?.get(dest);
                        if (!target) continue;
                        setTimeout(
                            () =>
                                target.emit(
                                    "dataReceived",
                                    bytes,
                                    { identity },
                                    0,
                                    opts.topic,
                                ),
                            0,
                        );
                    }
                },
            };
        }

        on(event: string, fn: Handler): void {
            const list = this.handlers.get(event) ?? [];
            list.push(fn);
            this.handlers.set(event, list);
        }

        emit(event: string, ...args: unknown[]): void {
            for (const fn of this.handlers.get(event) ?? []) fn(...args);
        }

        async disconnect(): Promise<void> {
            rooms.get(this.alias)?.delete(this.identity);
        }
    }

    const importSpy = vi.fn(async (_bundle: unknown) => {});

    return {
        rooms,
        FakeRoom,
        importSpy,
        setDrop(rate: number) {
            dropRate = rate;
        },
        reset() {
            rooms.clear();
            seed = 7;
            dropRate = 0.3;
            importSpy.mockClear();
        },
    };
});

function fakeJwt(sub: string, room: string): string {
    const b64 = (o: unknown) =>
        Buffer.from(JSON.stringify(o)).toString("base64url");
    return `${b64({ alg: "none" })}.${b64({ sub, room })}.sig`;
}

function claimsOf(jwt: string): { sub: string; room: string } {
    return JSON.parse(Buffer.from(jwt.split(".")[1], "base64url").toString());
}

function uiaError(session: string): Error {
    return Object.assign(new Error("UIA required"), {
        httpStatus: 401,
        data: { flows: [{ stages: ["m.login.password"] }], session },
    });
}

vi.mock("$lib/matrix/client", () => {
    class NoRelayError extends Error {}
    const LK = { RoomEvent: { DataReceived: "dataReceived" } };
    return {
        NoRelayError,
        loginTokenOffered: vi.fn(async () => true),
        ownSfuTarget: vi.fn(async (alias: string) => ({
            serviceUrl: "wss://sfu.test",
            alias,
        })),
        hiddenSlotTokens: vi.fn(
            async (roomId: string, alias: string, memberIds: string[]) =>
                memberIds.map((memberId) => ({
                    url: "wss://sfu.test",
                    jwt: fakeJwt(`user-${memberId}`, alias),
                })),
        ),
        connectHiddenRoom: vi.fn(async (_url: string, jwt: string) => {
            const { sub, room } = claimsOf(jwt);
            const handle = new sim.FakeRoom(room, sub);
            if (!sim.rooms.has(room)) sim.rooms.set(room, new Map());
            sim.rooms.get(room)!.set(sub, handle);
            return { room: handle, lk: LK };
        }),
        requestLoginToken: vi.fn(
            async (auth?: { password?: string; session?: string }) => {
                if (!auth) throw uiaError("S1");
                if (auth.password !== "right") throw uiaError("S2");
                return { login_token: "LT-123", expires_in_ms: 60_000 };
            },
        ),
        loginWithSsoToken: vi.fn(async (baseUrl: string, token: string) => {
            if (token !== "LT-123") throw new Error("bad token");
            return {
                userId: "@alice:hs.test",
                accessToken: "access",
                deviceId: "NEWDEV",
                homeserverUrl: baseUrl,
            };
        }),
        resolveHomeserver: vi.fn(
            async (input: string) =>
                `https://${input.replace(/^https?:\/\//, "").replace(/\/$/, "")}`,
        ),
    };
});

vi.mock("$lib/matrix/runtime", () => ({
    getClient: () => ({
        getCrypto: () => ({ importSecretsBundle: sim.importSpy }),
    }),
}));

// Resend fast so a dropped packet costs milliseconds, not a second.
vi.mock("$lib/utils/tokenQrLogin", async (importOriginal) => {
    const actual =
        await importOriginal<typeof import("$lib/utils/tokenQrLogin")>();
    class FastLink extends actual.ReliableLink {
        constructor(
            send: (bytes: Uint8Array) => Promise<void>,
            opts: { resendMs?: number; maxTries?: number } = {},
        ) {
            super(send, { resendMs: 15, ...opts });
        }
    }
    return { ...actual, ReliableLink: FastLink };
});

import * as client from "$lib/matrix/client";
import { t } from "$lib/i18n";
import {
    linkDeviceByShowingTokenQr,
    serverSupportsLoginToken,
    signInByScanningTokenQr,
} from "./qrLoginToken";
import { TOKEN_QR_PREFIX } from "$lib/utils/tokenQrLogin";

function showerClient(rooms: { roomId: string; getMyMembership(): string }[]) {
    return {
        baseUrl: "https://hs.test",
        getDomain: () => "hs.test",
        getUserId: () => "@alice:hs.test",
        getRooms: () => rooms,
        getCrypto: () => ({
            exportSecretsBundle: vi.fn(async () => ({ secrets: "bundle" })),
        }),
    } as unknown as MatrixClient;
}

const JOINED = [{ roomId: "!room:hs.test", getMyMembership: () => "join" }];

function deferred<T>() {
    let resolve!: (v: T) => void;
    const promise = new Promise<T>((r) => (resolve = r));
    return { promise, resolve };
}

interface RunOptions {
    /** Shower's answer to the check code: compared with the scanner's. */
    codesMatch?: boolean;
    passwords?: (string | null)[];
    /** Typed server for the scanner. */
    scanBaseUrl?: string;
    showerRooms?: typeof JOINED;
}

/** Run both devices against each other; resolves with both outcomes. */
async function runPair(opts: RunOptions = {}) {
    const showerAbort = new AbortController();
    const scanAbort = new AbortController();
    const code = deferred<string>();
    let scannerCode = "";
    const passwords = [...(opts.passwords ?? ["right"])];
    const askPassword = vi.fn(async () =>
        passwords.length > 1 ? passwords.shift()! : passwords[0]!,
    );

    const shower = linkDeviceByShowingTokenQr({
        client: showerClient(opts.showerRooms ?? JOINED),
        signal: showerAbort.signal,
        onCode: (text) => code.resolve(text),
        onScanned: () => {},
        askCheckCode: async (expected) =>
            opts.codesMatch ?? expected === scannerCode,
        askPassword,
    });

    const scanner = code.promise.then((text) =>
        signInByScanningTokenQr({
            text,
            baseUrl: opts.scanBaseUrl ?? "",
            slidingSync: false,
            signal: scanAbort.signal,
            onCheckCode: (c) => (scannerCode = c),
            onSigningIn: () => {},
        }),
    );

    return { shower, scanner, showerAbort, scanAbort, askPassword, code };
}

describe("token QR sign-in between two devices", () => {
    it("hands over a login token and the secrets", async () => {
        sim.reset();
        const run = await runPair();
        const [showerDone, scanned] = await Promise.all([
            run.shower,
            run.scanner,
        ]);
        expect(showerDone).toBeUndefined();
        expect(scanned.session.deviceId).toBe("NEWDEV");
        expect(scanned.secretsImported).toBe(true);
        expect(sim.importSpy).toHaveBeenCalledWith({ secrets: "bundle" });
        expect(run.askPassword).toHaveBeenCalledTimes(1);
    });

    it("cancels both sides on a wrong check code", async () => {
        sim.reset();
        const run = await runPair({ codesMatch: false });
        await expect(run.shower).rejects.toMatchObject({
            message: t("qrLogin.codeMismatch"),
            kind: "cancelled",
        });
        await expect(run.scanner).rejects.toMatchObject({
            message: t("qrLogin.cancelledOther"),
            kind: "cancelled",
        });
        expect(sim.importSpy).not.toHaveBeenCalled();
    });

    it("asks for the password again after a wrong one", async () => {
        sim.reset();
        const run = await runPair({ passwords: ["nope", "right"] });
        const [, scanned] = await Promise.all([run.shower, run.scanner]);
        expect(scanned.session.deviceId).toBe("NEWDEV");
        expect(run.askPassword).toHaveBeenCalledTimes(2);
    });

    it("gives up after three wrong passwords", async () => {
        sim.reset();
        const run = await runPair({ passwords: ["nope"] });
        await expect(run.shower).rejects.toMatchObject({
            message: t("qrLogin.tokenPasswordWrong"),
        });
        await expect(run.scanner).rejects.toMatchObject({
            message: t("qrLogin.cancelledOther"),
        });
        expect(run.askPassword).toHaveBeenCalledTimes(3);
    });

    it("stops when the user gives up on the password", async () => {
        sim.reset();
        const run = await runPair({ passwords: [null] });
        await expect(run.shower).rejects.toMatchObject({ kind: "cancelled" });
        await expect(run.scanner).rejects.toMatchObject({
            message: t("qrLogin.cancelledOther"),
        });
    });

    it("refuses a code for another server before connecting", async () => {
        sim.reset();
        const run = await runPair({ scanBaseUrl: "other.test" });
        await expect(run.scanner).rejects.toMatchObject({
            message: t("qrLogin.wrongServer", { server: "hs.test" }),
        });
        // The scanner never reached the room, so the shower waits for a hello
        // until it is cancelled.
        run.showerAbort.abort();
        await expect(run.shower).rejects.toMatchObject({ kind: "cancelled" });
    });

    it("needs a room the account has joined", async () => {
        sim.reset();
        await expect(
            linkDeviceByShowingTokenQr({
                client: showerClient([]),
                signal: new AbortController().signal,
                onCode: () => {},
                onScanned: () => {},
                askCheckCode: async () => true,
                askPassword: async () => "right",
            }),
        ).rejects.toMatchObject({ message: t("qrLogin.tokenNoRoom") });
    });

    it("rejects text that is not a token code", async () => {
        sim.reset();
        await expect(
            signInByScanningTokenQr({
                text: `${TOKEN_QR_PREFIX}not-a-code`,
                baseUrl: "",
                slidingSync: false,
                signal: new AbortController().signal,
                onCheckCode: () => {},
                onSigningIn: () => {},
            }),
        ).rejects.toMatchObject({ message: t("qrLogin.notALoginCode") });
    });

    it("reports no relay when the homeserver has no SFU", async () => {
        sim.reset();
        vi.mocked(client.hiddenSlotTokens).mockRejectedValueOnce(
            new client.NoRelayError(),
        );
        await expect(
            linkDeviceByShowingTokenQr({
                client: showerClient(JOINED),
                signal: new AbortController().signal,
                onCode: () => {},
                onScanned: () => {},
                askCheckCode: async () => true,
                askPassword: async () => "right",
            }),
        ).rejects.toMatchObject({ message: t("qrLogin.tokenNoRelay") });
    });
});

describe("serverSupportsLoginToken", () => {
    it("needs both the capability and a relay", async () => {
        vi.mocked(client.loginTokenOffered).mockResolvedValueOnce(false);
        expect(await serverSupportsLoginToken()).toBe(false);
        vi.mocked(client.loginTokenOffered).mockResolvedValueOnce(true);
        vi.mocked(client.ownSfuTarget).mockResolvedValueOnce(null);
        expect(await serverSupportsLoginToken()).toBe(false);
        vi.mocked(client.loginTokenOffered).mockResolvedValueOnce(true);
        expect(await serverSupportsLoginToken()).toBe(true);
    });
});

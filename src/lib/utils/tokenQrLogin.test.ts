import { describe, expect, it } from "vitest";
import {
    ReliableLink,
    TOKEN_QR_PREFIX,
    decodeFrame,
    decodeTokenQr,
    encodeFrame,
    encodeTokenQr,
    generateChannelKey,
    isTokenQr,
    jwtSubject,
    openSecureChannel,
    type Frame,
    type TokenQrPayload,
} from "./tokenQrLogin";

const payload: TokenQrPayload = {
    baseUrl: "https://matrix.example.org",
    serverName: "matrix.example.org",
    userId: "@alice:matrix.example.org",
    livekitUrl: "wss://lk.example.org",
    jwt: "aaa.bbb.ccc",
    publicKey: "BASE64URLKEY",
    identity: "@alice:matrix.example.org|DEVICE",
};

function b64url(json: string): string {
    return btoa(json)
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "");
}

function tick(): Promise<void> {
    return new Promise((r) => setTimeout(r, 0));
}

async function channelPair() {
    const shower = await generateChannelKey();
    const scanner = await generateChannelKey();
    const showerSide = await openSecureChannel(
        "shower",
        shower,
        scanner.publicKey,
        shower.publicKey,
        scanner.publicKey,
    );
    const scannerSide = await openSecureChannel(
        "scanner",
        scanner,
        shower.publicKey,
        shower.publicKey,
        scanner.publicKey,
    );
    return { shower, scanner, showerSide, scannerSide };
}

describe("token QR payload", () => {
    it("round trips", () => {
        const text = encodeTokenQr(payload);
        expect(text.startsWith(TOKEN_QR_PREFIX)).toBe(true);
        expect(decodeTokenQr(text)).toEqual(payload);
    });

    it("trims surrounding whitespace", () => {
        expect(decodeTokenQr(`  ${encodeTokenQr(payload)}\n`)).toEqual(payload);
    });

    it("rejects a missing prefix", () => {
        const body = encodeTokenQr(payload).slice(TOKEN_QR_PREFIX.length);
        expect(decodeTokenQr(body)).toBeNull();
    });

    it("rejects a missing or empty field", () => {
        const withoutJwt = b64url(
            JSON.stringify({
                hs: "h",
                sn: "s",
                u: "@a:s",
                lk: "wss://l",
                pk: "k",
                id: "i",
            }),
        );
        expect(decodeTokenQr(TOKEN_QR_PREFIX + withoutJwt)).toBeNull();
        const emptyId = b64url(
            JSON.stringify({
                hs: "h",
                sn: "s",
                u: "@a:s",
                lk: "wss://l",
                jwt: "j",
                pk: "k",
                id: "",
            }),
        );
        expect(decodeTokenQr(TOKEN_QR_PREFIX + emptyId)).toBeNull();
    });

    it("rejects a non-string field", () => {
        const numeric = b64url(
            JSON.stringify({
                hs: 1,
                sn: "s",
                u: "@a:s",
                lk: "wss://l",
                jwt: "j",
                pk: "k",
                id: "i",
            }),
        );
        expect(decodeTokenQr(TOKEN_QR_PREFIX + numeric)).toBeNull();
    });

    it("rejects bad base64 and non-JSON", () => {
        expect(decodeTokenQr(TOKEN_QR_PREFIX + "!!!")).toBeNull();
        expect(decodeTokenQr(TOKEN_QR_PREFIX + b64url("not json"))).toBeNull();
        expect(decodeTokenQr(TOKEN_QR_PREFIX + b64url("[1,2]"))).toBeNull();
    });
});

describe("isTokenQr", () => {
    it("checks the prefix on strings and bytes", () => {
        const text = encodeTokenQr(payload);
        expect(isTokenQr(text)).toBe(true);
        expect(isTokenQr(`  ${text}`)).toBe(true);
        expect(isTokenQr("https://example.org")).toBe(false);
        expect(isTokenQr(new TextEncoder().encode(text))).toBe(true);
        expect(isTokenQr(new TextEncoder().encode("other"))).toBe(false);
        expect(isTokenQr([0xff, 0xfe, 0x00])).toBe(false);
    });
});

describe("jwtSubject", () => {
    it("reads the sub claim from the payload segment", () => {
        const jwt = `${b64url('{"alg":"none"}')}.${b64url('{"sub":"@alice:example.org"}')}.sig`;
        expect(jwtSubject(jwt)).toBe("@alice:example.org");
    });

    it("returns null when there is no usable subject", () => {
        expect(jwtSubject("nodots")).toBeNull();
        expect(jwtSubject(`h.${b64url("{}")}.s`)).toBeNull();
        expect(jwtSubject(`h.${b64url('{"sub":3}')}.s`)).toBeNull();
        expect(jwtSubject("h.!!!.s")).toBeNull();
    });
});

describe("secure channel", () => {
    it("derives the same check code on both ends and exchanges values both ways", async () => {
        const { showerSide, scannerSide } = await channelPair();
        expect(showerSide.checkCode).toMatch(/^\d{2}$/);
        expect(showerSide.checkCode).toBe(scannerSide.checkCode);

        const a = await showerSide.seal({ hello: "scanner", n: 1 });
        expect(await scannerSide.open(a)).toEqual({ hello: "scanner", n: 1 });

        const b = await scannerSide.seal({ token: "ok" });
        expect(await showerSide.open(b)).toEqual({ token: "ok" });

        const c = await showerSide.seal("second");
        expect(await scannerSide.open(c)).toBe("second");
    });

    it("rejects a tampered box", async () => {
        const { showerSide, scannerSide } = await channelPair();
        const box = await showerSide.seal({ secret: "value" });
        const i = 12;
        const tampered =
            box.slice(0, i) + (box[i] === "A" ? "B" : "A") + box.slice(i + 1);
        await expect(scannerSide.open(tampered)).rejects.toThrow();
    });

    it("rejects a replayed box", async () => {
        const { showerSide, scannerSide } = await channelPair();
        const first = await showerSide.seal(1);
        const second = await showerSide.seal(2);
        expect(await scannerSide.open(second)).toBe(2);
        await expect(scannerSide.open(second)).rejects.toThrow();
        await expect(scannerSide.open(first)).rejects.toThrow();
    });

    it("rejects a box sealed in the other direction", async () => {
        const { showerSide } = await channelPair();
        const box = await showerSide.seal({ own: true });
        await expect(showerSide.open(box)).rejects.toThrow();
    });
});

describe("frames", () => {
    it("round trips and returns null for garbage", () => {
        const frame: Frame = { t: "box", n: 3, c: "xyz" };
        expect(decodeFrame(encodeFrame(frame))).toEqual(frame);
        expect(decodeFrame(encodeFrame({ t: "ack", n: 3 }))).toEqual({
            t: "ack",
            n: 3,
        });
        expect(decodeFrame(new Uint8Array([1, 2, 3]))).toBeNull();
        expect(decodeFrame(encodeFrame({ t: "box", n: 0, c: "x" }))).toBeNull();
        expect(
            decodeFrame(new TextEncoder().encode('{"t":"hello","n":1}')),
        ).toBeNull();
    });
});

describe("ReliableLink", () => {
    it("delivers exactly once over a transport that drops the first sends", async () => {
        const got: Frame[] = [];
        let drops = 2;
        let attempts = 0;
        let b!: ReliableLink;
        const a: ReliableLink = new ReliableLink(
            async (bytes) => {
                attempts++;
                if (drops > 0) {
                    drops--;
                    return;
                }
                const f = b.receive(bytes);
                if (f) got.push(f);
            },
            { resendMs: 5, maxTries: 20 },
        );
        b = new ReliableLink(async (bytes) => {
            a.receive(bytes);
        });

        await a.sendBox("payload");
        await tick();
        expect(got).toEqual([{ t: "box", n: 1, c: "payload" }]);
        expect(attempts).toBe(3);
        a.close();
        b.close();
    });

    it("acks duplicates but returns them only once", async () => {
        const acks: Uint8Array[] = [];
        const link = new ReliableLink(async (bytes) => {
            acks.push(bytes);
        });
        const frame = encodeFrame({ t: "hello", n: 7, pk: "key" });
        expect(link.receive(frame)).toEqual({ t: "hello", n: 7, pk: "key" });
        expect(link.receive(frame)).toBeNull();
        await tick();
        expect(acks.length).toBe(2);
        expect(decodeFrame(acks[0])).toEqual({ t: "ack", n: 7 });
        expect(decodeFrame(acks[1])).toEqual({ t: "ack", n: 7 });
        link.close();
    });

    it("rejects with unacknowledged after maxTries", async () => {
        let sends = 0;
        const link = new ReliableLink(
            async () => {
                sends++;
            },
            { resendMs: 2, maxTries: 3 },
        );
        await expect(link.sendBox("x")).rejects.toThrow("unacknowledged");
        expect(sends).toBe(3);
        link.close();
    });

    it("rejects pending sends on close", async () => {
        const link = new ReliableLink(async () => {}, { resendMs: 1000 });
        const pending = link.sendHello("pk");
        const assertion = expect(pending).rejects.toThrow("closed");
        link.close();
        await assertion;
        await expect(link.sendBox("late")).rejects.toThrow("closed");
    });

    it("ignores frames after close", () => {
        const link = new ReliableLink(async () => {});
        link.close();
        expect(
            link.receive(encodeFrame({ t: "box", n: 1, c: "x" })),
        ).toBeNull();
    });
});

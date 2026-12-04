// QR sign-in for homeservers without OAuth. The shower shows a payload, the
// scanner joins the LiveKit room named in it, and both exchange ECDH-keyed
// boxes over LiveKit data messages. Data messages can be silently dropped by
// the SFU, so frames are numbered and acked (ReliableLink).

export const TOKEN_QR_PREFIX = "zamqr1:";
export const TOKEN_QR_TOPIC = "zam-qr-login";

const CHANNEL_CONTEXT = "zam-qr-login-v1";
const ECDH_P256 = { name: "ECDH", namedCurve: "P-256" } as const;
const encoder = new TextEncoder();

// WebCrypto needs buffers typed as plain ArrayBuffer (not ArrayBufferLike).
function owned(u: Uint8Array): Uint8Array<ArrayBuffer> {
    const out = new Uint8Array(new ArrayBuffer(u.length));
    out.set(u);
    return out;
}

export interface TokenQrPayload {
    baseUrl: string;
    serverName: string;
    userId: string;
    livekitUrl: string;
    jwt: string;
    publicKey: string;
    identity: string;
}

// Short keys keep the QR code small enough to scan reliably.
const SHORT_KEYS: Record<keyof TokenQrPayload, string> = {
    baseUrl: "hs",
    serverName: "sn",
    userId: "u",
    livekitUrl: "lk",
    jwt: "jwt",
    publicKey: "pk",
    identity: "id",
};

function bytesToB64url(bytes: Uint8Array): string {
    let bin = "";
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// Throws on anything that is not base64url.
function b64urlToBytes(s: string): Uint8Array<ArrayBuffer> {
    if (!/^[A-Za-z0-9_-]*$/.test(s) || s.length % 4 === 1)
        throw new Error("bad base64url");
    const std =
        s.replace(/-/g, "+").replace(/_/g, "/") +
        "=".repeat((4 - (s.length % 4)) % 4);
    const bin = atob(std);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
}

// Fatal so that invalid UTF-8 is rejected instead of silently replaced.
function utf8Decode(bytes: Uint8Array): string {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

function concatBytes(a: Uint8Array, b: Uint8Array): Uint8Array<ArrayBuffer> {
    const out = new Uint8Array(a.length + b.length);
    out.set(a, 0);
    out.set(b, a.length);
    return out;
}

export function encodeTokenQr(p: TokenQrPayload): string {
    const json = JSON.stringify({
        hs: p.baseUrl,
        sn: p.serverName,
        u: p.userId,
        lk: p.livekitUrl,
        jwt: p.jwt,
        pk: p.publicKey,
        id: p.identity,
    });
    return TOKEN_QR_PREFIX + bytesToB64url(encoder.encode(json));
}

export function decodeTokenQr(text: string): TokenQrPayload | null {
    if (typeof text !== "string") return null;
    const trimmed = text.trim();
    if (!trimmed.startsWith(TOKEN_QR_PREFIX)) return null;
    let parsed: unknown;
    try {
        parsed = JSON.parse(
            utf8Decode(b64urlToBytes(trimmed.slice(TOKEN_QR_PREFIX.length))),
        );
    } catch {
        return null;
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
        return null;
    const record = parsed as Record<string, unknown>;
    const out: Partial<TokenQrPayload> = {};
    for (const field of Object.keys(SHORT_KEYS) as (keyof TokenQrPayload)[]) {
        const value = record[SHORT_KEYS[field]];
        if (typeof value !== "string" || value === "") return null;
        out[field] = value;
    }
    return out as TokenQrPayload;
}

export function isTokenQr(input: string | ArrayLike<number>): boolean {
    let text: string;
    if (typeof input === "string") {
        text = input;
    } else {
        try {
            text = utf8Decode(Uint8Array.from(input));
        } catch {
            return false;
        }
    }
    return text.trim().startsWith(TOKEN_QR_PREFIX);
}

export function jwtSubject(jwt: string): string | null {
    const parts = jwt.split(".");
    if (parts.length < 2) return null;
    try {
        const claims: unknown = JSON.parse(utf8Decode(b64urlToBytes(parts[1])));
        if (claims && typeof claims === "object") {
            const sub = (claims as Record<string, unknown>).sub;
            if (typeof sub === "string" && sub !== "") return sub;
        }
    } catch {
        // Malformed token: no subject.
    }
    return null;
}

export interface ChannelKey {
    privateKey: CryptoKey;
    publicKey: string;
}

export async function generateChannelKey(): Promise<ChannelKey> {
    const pair = await crypto.subtle.generateKey(ECDH_P256, false, [
        "deriveBits",
    ]);
    const raw = await crypto.subtle.exportKey("raw", pair.publicKey);
    return {
        privateKey: pair.privateKey,
        publicKey: bytesToB64url(new Uint8Array(raw)),
    };
}

export interface SecureChannel {
    /** Two decimal digits, e.g. "07". Same on both ends. */
    checkCode: string;
    /** Encrypt a JSON value for the peer; returns an opaque string. */
    seal(value: unknown): Promise<string>;
    /** Decrypt the peer's box; throws on tampering, wrong direction, or a counter not greater than the last one opened (replay). */
    open(box: string): Promise<unknown>;
}

const COUNTER_BYTES = 8;
const TWO_POW_32 = 4294967296;

function writeCounter(buf: Uint8Array, offset: number, n: number): void {
    const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
    view.setUint32(offset, Math.floor(n / TWO_POW_32));
    view.setUint32(offset + 4, n >>> 0);
}

function readCounter(bytes: Uint8Array): number {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const hi = view.getUint32(0);
    const lo = view.getUint32(4);
    const n = hi * TWO_POW_32 + lo;
    if (!Number.isSafeInteger(n)) throw new Error("counter out of range");
    return n;
}

// 4 zero bytes then the 8-byte counter, so the counter is never reused per key.
function nonceFor(counter: number): Uint8Array<ArrayBuffer> {
    const iv = new Uint8Array(new ArrayBuffer(12));
    writeCounter(iv, 4, counter);
    return iv;
}

export async function openSecureChannel(
    role: "shower" | "scanner",
    own: ChannelKey,
    peerPublicKey: string,
    showerPublicKey: string,
    scannerPublicKey: string,
): Promise<SecureChannel> {
    const peer = await crypto.subtle.importKey(
        "raw",
        b64urlToBytes(peerPublicKey),
        ECDH_P256,
        false,
        [],
    );
    const shared = await crypto.subtle.deriveBits(
        { name: "ECDH", public: peer },
        own.privateKey,
        256,
    );

    // Both public keys in the salt bind the derived keys to this exact pairing.
    const salt = concatBytes(
        b64urlToBytes(showerPublicKey),
        b64urlToBytes(scannerPublicKey),
    );
    const hkdfKey = await crypto.subtle.importKey(
        "raw",
        shared,
        "HKDF",
        false,
        ["deriveBits"],
    );
    const okm = new Uint8Array(
        await crypto.subtle.deriveBits(
            {
                name: "HKDF",
                hash: "SHA-256",
                salt,
                info: owned(encoder.encode(CHANNEL_CONTEXT)),
            },
            hkdfKey,
            66 * 8,
        ),
    );
    const showerToScanner = okm.slice(0, 32);
    const scannerToShower = okm.slice(32, 64);
    const checkCode = String(((okm[64] << 8) | okm[65]) % 100).padStart(2, "0");

    const isShower = role === "shower";
    const sendBytes = isShower ? showerToScanner : scannerToShower;
    const recvBytes = isShower ? scannerToShower : showerToScanner;
    const sendDir = isShower ? "s2c" : "c2s";
    const recvDir = isShower ? "c2s" : "s2c";

    const sendKey = await crypto.subtle.importKey(
        "raw",
        sendBytes,
        "AES-GCM",
        false,
        ["encrypt"],
    );
    const recvKey = await crypto.subtle.importKey(
        "raw",
        recvBytes,
        "AES-GCM",
        false,
        ["decrypt"],
    );
    const sendAad = owned(encoder.encode(`${CHANNEL_CONTEXT}|${sendDir}`));
    const recvAad = owned(encoder.encode(`${CHANNEL_CONTEXT}|${recvDir}`));

    let sent = 0;
    let lastOpened = 0;

    return {
        checkCode,
        async seal(value: unknown): Promise<string> {
            // Counter is taken synchronously so concurrent seals never share one.
            const n = ++sent;
            const ct = await crypto.subtle.encrypt(
                {
                    name: "AES-GCM",
                    iv: nonceFor(n),
                    additionalData: sendAad,
                    tagLength: 128,
                },
                sendKey,
                owned(encoder.encode(JSON.stringify(value))),
            );
            const head = new Uint8Array(COUNTER_BYTES);
            writeCounter(head, 0, n);
            return bytesToB64url(concatBytes(head, new Uint8Array(ct)));
        },
        async open(box: string): Promise<unknown> {
            const raw = b64urlToBytes(box);
            if (raw.length < COUNTER_BYTES + 16)
                throw new Error("malformed box");
            const n = readCounter(raw.subarray(0, COUNTER_BYTES));
            if (n <= lastOpened) throw new Error("replayed box");
            const pt = await crypto.subtle.decrypt(
                {
                    name: "AES-GCM",
                    iv: nonceFor(n),
                    additionalData: recvAad,
                    tagLength: 128,
                },
                recvKey,
                owned(raw.subarray(COUNTER_BYTES)),
            );
            // Re-check after the await: a later box may have been opened meanwhile.
            if (n <= lastOpened) throw new Error("replayed box");
            lastOpened = n;
            return JSON.parse(utf8Decode(new Uint8Array(pt)));
        },
    };
}

export type Frame =
    | { t: "hello"; n: number; pk: string }
    | { t: "box"; n: number; c: string }
    | { t: "ack"; n: number };

export function encodeFrame(f: Frame): Uint8Array {
    return encoder.encode(JSON.stringify(f));
}

export function decodeFrame(bytes: Uint8Array): Frame | null {
    try {
        const v: unknown = JSON.parse(utf8Decode(bytes));
        if (!v || typeof v !== "object") return null;
        const r = v as Record<string, unknown>;
        const n = r.n;
        if (typeof n !== "number" || !Number.isSafeInteger(n) || n < 1)
            return null;
        if (r.t === "hello") {
            return typeof r.pk === "string" && r.pk !== ""
                ? { t: "hello", n, pk: r.pk }
                : null;
        }
        if (r.t === "box") {
            return typeof r.c === "string" && r.c !== ""
                ? { t: "box", n, c: r.c }
                : null;
        }
        if (r.t === "ack") return { t: "ack", n };
        return null;
    } catch {
        return null;
    }
}

export interface ReliableLinkOptions {
    resendMs?: number;
    maxTries?: number;
}

interface PendingSend {
    bytes: Uint8Array;
    tries: number;
    timer: ReturnType<typeof setTimeout> | undefined;
    resolve: () => void;
    reject: (e: Error) => void;
}

/**
 * Numbered frames with acks over a lossy transport. One instance per end.
 */
export class ReliableLink {
    private readonly transport: (bytes: Uint8Array) => Promise<void>;
    private readonly resendMs: number;
    private readonly maxTries: number;
    private nextN = 1;
    private readonly pending = new Map<number, PendingSend>();
    // Peer frame numbers already delivered, so a resent frame is not handed out twice.
    private readonly seen = new Set<number>();
    private closed = false;

    constructor(
        send: (bytes: Uint8Array) => Promise<void>,
        opts: ReliableLinkOptions = {},
    ) {
        this.transport = send;
        this.resendMs = opts.resendMs ?? 1000;
        this.maxTries = opts.maxTries ?? 60;
    }

    sendHello(pk: string): Promise<void> {
        const n = this.nextN++;
        return this.transmit(n, encodeFrame({ t: "hello", n, pk }));
    }

    sendBox(c: string): Promise<void> {
        const n = this.nextN++;
        return this.transmit(n, encodeFrame({ t: "box", n, c }));
    }

    receive(bytes: Uint8Array): Frame | null {
        if (this.closed) return null;
        const frame = decodeFrame(bytes);
        if (!frame) return null;
        if (frame.t === "ack") {
            const entry = this.pending.get(frame.n);
            if (entry) {
                this.pending.delete(frame.n);
                clearTimeout(entry.timer);
                entry.resolve();
            }
            return null;
        }
        // Ack every copy: the sender only stops resending once an ack gets through.
        this.fire(encodeFrame({ t: "ack", n: frame.n }));
        if (this.seen.has(frame.n)) return null;
        this.seen.add(frame.n);
        return frame;
    }

    close(): void {
        this.closed = true;
        this.pending.forEach((entry) => {
            clearTimeout(entry.timer);
            entry.reject(new Error("closed"));
        });
        this.pending.clear();
    }

    private transmit(n: number, bytes: Uint8Array): Promise<void> {
        if (this.closed) return Promise.reject(new Error("closed"));
        return new Promise<void>((resolve, reject) => {
            const entry: PendingSend = {
                bytes,
                tries: 0,
                timer: undefined,
                resolve,
                reject,
            };
            this.pending.set(n, entry);
            this.attempt(n, entry);
        });
    }

    private attempt(n: number, entry: PendingSend): void {
        entry.tries++;
        this.fire(entry.bytes);
        entry.timer = setTimeout(() => {
            if (this.pending.get(n) !== entry) return;
            if (entry.tries >= this.maxTries) {
                this.pending.delete(n);
                entry.reject(new Error("unacknowledged"));
                return;
            }
            this.attempt(n, entry);
        }, this.resendMs);
    }

    // A failed transport write is just a lost frame; the resend timer covers it.
    private fire(bytes: Uint8Array): void {
        Promise.resolve()
            .then(() => this.transport(bytes))
            .catch(() => {});
    }
}

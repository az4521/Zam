// QR sign-in for homeservers without OAuth, by MSC3882 login tokens.
//
// A signed-in device asks the homeserver for a one-time `m.login.token` and
// hands it to a new device over an end-to-end encrypted channel. The channel
// rides a hidden LiveKit room (see fileTransfer.ts): the signed-in device asks
// its SFU for two tokens to the same room, keeps one and puts the other in the
// QR code, so the new device can join without a Matrix account. Nothing is
// written to any Matrix room.
//
// Direction: the signed-in device SHOWS, the new device SCANS (or pastes).
// Once the token is in, the new device signs in and the signed-in device
// sends the account's secrets, so the new session arrives verified.

import type { CryptoApi } from "matrix-js-sdk/lib/crypto-api";
import type { MatrixClient } from "matrix-js-sdk";
import { t } from "$lib/i18n";
import {
    connectHiddenRoom,
    hiddenSlotTokens,
    loginTokenOffered,
    loginWithSsoToken,
    NoRelayError,
    ownSfuTarget,
    requestLoginToken,
    resolveHomeserver,
    type LoginResult,
} from "$lib/matrix/client";
import { getClient } from "$lib/matrix/runtime";
import { QrLoginError } from "$lib/matrix/qrLoginError";
import {
    decodeTokenQr,
    encodeTokenQr,
    generateChannelKey,
    jwtSubject,
    openSecureChannel,
    ReliableLink,
    TOKEN_QR_TOPIC,
    type ChannelKey,
    type SecureChannel,
} from "$lib/utils/tokenQrLogin";

const HELLO_WAIT_MS = 5 * 60 * 1000;
const LOGIN_WAIT_MS = 10 * 60 * 1000;
const DEVICE_WAIT_MS = 3 * 60 * 1000;
const SECRETS_WAIT_MS = 60 * 1000;
const DONE_WAIT_MS = 30 * 1000;
const DONE_ACK_WAIT_MS = 5 * 1000;
const PASSWORD_TRIES = 3;

type SecretsBundle = Awaited<
    ReturnType<NonNullable<CryptoApi["exportSecretsBundle"]>>
>;

/** What the two devices say to each other, inside the secure channel. */
type Message =
    | { type: "login_token"; token: string; expires_in_ms?: number }
    | { type: "device"; device_id: string }
    | { type: "secrets"; bundle: SecretsBundle | null }
    | { type: "done" }
    | { type: "cancel" };

type MessageType = Message["type"];

type HiddenRoomHandle = Awaited<ReturnType<typeof connectHiddenRoom>>;

function cancelledError(): QrLoginError {
    return new QrLoginError(t("qrLogin.cancelled"), "cancelled");
}

/** The error for a wait that ended: the user cancelled, or it ran out. */
function missing(signal: AbortSignal, expired: string): QrLoginError {
    return signal.aborted ? cancelledError() : new QrLoginError(expired);
}

function isMessage(value: unknown): value is Message {
    return (
        typeof value === "object" &&
        value !== null &&
        typeof (value as { type?: unknown }).type === "string"
    );
}

function randomToken(bytes: number): string {
    const raw = new Uint8Array(bytes);
    crypto.getRandomValues(raw);
    let binary = "";
    for (const b of raw) binary += String.fromCharCode(b);
    return btoa(binary)
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "");
}

/** Whether this account can issue login tokens and has a LiveKit relay. */
export async function serverSupportsLoginToken(): Promise<boolean> {
    try {
        return (
            (await loginTokenOffered()) &&
            (await ownSfuTarget("probe")) !== null
        );
    } catch {
        return false;
    }
}

/** A room this account has joined, preferring one on its own server. */
function joinedRoomId(client: MatrixClient): string | null {
    const domain = client.getDomain() ?? "";
    const joined = client
        .getRooms()
        .filter((r) => r.getMyMembership() === "join");
    const own = joined.find((r) => domain && r.roomId.endsWith(`:${domain}`));
    return (own ?? joined[0])?.roomId ?? null;
}

async function slotTokens(
    roomId: string,
    alias: string,
    memberIds: string[],
): Promise<{ url: string; jwt: string }[]> {
    try {
        return await hiddenSlotTokens(roomId, alias, memberIds);
    } catch (err) {
        if (err instanceof NoRelayError)
            throw new QrLoginError(t("qrLogin.tokenNoRelay"));
        throw err;
    }
}

// ------------------------------------------------------------- the channel

type Inbound = { kind: "hello"; pk: string } | { kind: "msg"; value: Message };

/** Items in arrival order; a waiter takes the first one it accepts. */
class Inbox {
    private items: Inbound[] = [];
    private wake: (() => void) | null = null;

    push(item: Inbound): void {
        this.items.push(item);
        const wake = this.wake;
        this.wake = null;
        wake?.();
    }

    /** The first item `pick` accepts, or null after `ms` or on abort. */
    async take<R>(
        pick: (item: Inbound) => R | undefined,
        ms: number,
        signal: AbortSignal,
    ): Promise<R | null> {
        const deadline = Date.now() + ms;
        for (;;) {
            while (this.items.length > 0) {
                const hit = pick(this.items.shift()!);
                if (hit !== undefined) return hit;
            }
            const left = deadline - Date.now();
            if (left <= 0 || signal.aborted) return null;
            await new Promise<void>((resolve) => {
                let timer: ReturnType<typeof setTimeout> | undefined;
                const done = () => {
                    clearTimeout(timer);
                    signal.removeEventListener("abort", done);
                    if (this.wake === done) this.wake = null;
                    resolve();
                };
                timer = setTimeout(done, left);
                signal.addEventListener("abort", done);
                this.wake = done;
            });
        }
    }
}

/**
 * One end of the hidden room: frames from the peer go through the reliable
 * link into an inbox; messages are sealed with the channel before sending.
 */
class HiddenLink {
    readonly link: ReliableLink;
    readonly inbox = new Inbox();
    private channel: SecureChannel | null = null;
    private readonly room: HiddenRoomHandle["room"];
    private readonly peer: string;

    constructor(
        room: HiddenRoomHandle["room"],
        lk: HiddenRoomHandle["lk"],
        peer: string,
    ) {
        this.room = room;
        this.peer = peer;
        this.link = new ReliableLink((bytes) =>
            room.localParticipant.publishData(new Uint8Array(bytes), {
                reliable: true,
                topic: TOKEN_QR_TOPIC,
                destinationIdentities: [peer],
            }),
        );
        room.on(
            lk.RoomEvent.DataReceived,
            (
                payload: Uint8Array,
                participant?: { identity: string },
                _kind?: unknown,
                topic?: string,
            ) => this.onData(payload, participant, topic),
        );
    }

    setChannel(channel: SecureChannel): void {
        this.channel = channel;
    }

    private onData(
        payload: Uint8Array,
        participant: { identity: string } | undefined,
        topic: string | undefined,
    ): void {
        // Only the peer we were told to expect; anyone else in the room is ignored.
        if (topic !== TOKEN_QR_TOPIC || participant?.identity !== this.peer)
            return;
        const frame = this.link.receive(payload);
        if (!frame) return;
        if (frame.t === "hello") {
            this.inbox.push({ kind: "hello", pk: frame.pk });
            return;
        }
        if (frame.t !== "box") return;
        const channel = this.channel;
        if (!channel) return;
        channel.open(frame.c).then(
            (value) => {
                if (isMessage(value)) this.inbox.push({ kind: "msg", value });
            },
            () => {
                // A box that does not open was not sealed by the peer; drop it.
            },
        );
    }

    /** The peer's hello (its public key), or throws when none comes in time. */
    async waitHello(signal: AbortSignal, expired: string): Promise<string> {
        const pk = await this.inbox.take(
            (item) => (item.kind === "hello" ? item.pk : undefined),
            HELLO_WAIT_MS,
            signal,
        );
        if (pk === null) throw missing(signal, expired);
        return pk;
    }

    /** The next message of one of `types`, or null on timeout or abort. */
    waitMessage(
        types: MessageType[],
        ms: number,
        signal: AbortSignal,
    ): Promise<Message | null> {
        return this.inbox.take(
            (item) =>
                item.kind === "msg" && types.includes(item.value.type)
                    ? item.value
                    : undefined,
            ms,
            signal,
        );
    }

    /** Send a message in the channel. Best effort: never throws. By default it
     *  does not wait for the peer's ack (the link keeps resending until it
     *  lands). With `waitMs`, waits for the ack up to that long, for a message
     *  sent just before the link closes: closing rejects anything unacked. */
    async send(value: Message, waitMs = 0): Promise<void> {
        const channel = this.channel;
        if (!channel) return;
        try {
            const box = await channel.seal(value);
            const sent = this.link.sendBox(box).catch(() => {});
            if (waitMs > 0) {
                await Promise.race([
                    sent,
                    new Promise((r) => setTimeout(r, waitMs)),
                ]);
            }
        } catch {
            // Nothing more to do; the other side times out.
        }
    }

    async close(): Promise<void> {
        this.link.close();
        await this.room.disconnect().catch(() => {});
    }
}

// ---------------------------------------------------- signed-in device (show)

export interface TokenShowLinkOptions {
    client: MatrixClient;
    signal: AbortSignal;
    /** Render as a QR code and show as copyable text. */
    onCode: (text: string) => void;
    onScanned: () => void;
    askCheckCode: (expected: string) => Promise<boolean>;
    /** Resolve null when the user gives up. */
    askPassword: () => Promise<string | null>;
}

interface UiaChallenge {
    session?: string;
}

/** The UIA challenge a 401 carries, or null for any other error. */
function uiaChallenge(err: unknown): UiaChallenge | null {
    const e = err as {
        httpStatus?: number;
        data?: { flows?: unknown; session?: unknown };
    };
    if (e?.httpStatus !== 401 || !e.data?.flows) return null;
    return {
        session:
            typeof e.data.session === "string" ? e.data.session : undefined,
    };
}

function httpStatusOf(err: unknown): number | undefined {
    return (err as { httpStatus?: number } | undefined)?.httpStatus;
}

type LoginToken = { login_token: string; expires_in_ms?: number };

/**
 * Mint a login token. The homeserver normally asks for the password first
 * (UIA), so the user is asked for it when the first request is challenged.
 */
async function mintLoginToken(
    client: MatrixClient,
    askPassword: () => Promise<string | null>,
    signal: AbortSignal,
): Promise<LoginToken> {
    try {
        return await requestLoginToken();
    } catch (err) {
        const challenge = uiaChallenge(err);
        if (!challenge) throw new QrLoginError(t("qrLogin.tokenNotOffered"));
        let session = challenge.session;
        for (let attempt = 1; ; attempt++) {
            if (signal.aborted) throw cancelledError();
            const password = await askPassword();
            if (signal.aborted || password === null) throw cancelledError();
            try {
                return await requestLoginToken({
                    type: "m.login.password",
                    identifier: {
                        type: "m.id.user",
                        user: client.getUserId() ?? "",
                    },
                    password,
                    session,
                });
            } catch (retry) {
                const status = httpStatusOf(retry);
                if (status !== 401 && status !== 403)
                    throw new QrLoginError(t("qrLogin.tokenNotOffered"));
                if (attempt >= PASSWORD_TRIES)
                    throw new QrLoginError(t("qrLogin.tokenPasswordWrong"));
                session = uiaChallenge(retry)?.session ?? session;
            }
        }
    }
}

async function exportSecretsBundle(
    client: MatrixClient,
): Promise<SecretsBundle | null> {
    try {
        return (await client.getCrypto()?.exportSecretsBundle?.()) ?? null;
    } catch {
        return null;
    }
}

/**
 * Show a QR code for a new device to scan; it signs in with a login token
 * this device mints, then gets the account's secrets over the channel.
 */
export async function linkDeviceByShowingTokenQr(
    opts: TokenShowLinkOptions,
): Promise<void> {
    const { client, signal } = opts;
    const roomId = joinedRoomId(client);
    if (!roomId) throw new QrLoginError(t("qrLogin.tokenNoRoom"));

    // Two tokens for one hidden room: ours, and the one the new device gets.
    const alias = `zam-qrlogin-${randomToken(16)}`;
    const [own, theirs] = await slotTokens(roomId, alias, [
        randomToken(12),
        randomToken(12),
    ]);
    const ownIdentity = jwtSubject(own.jwt);
    const scannerIdentity = jwtSubject(theirs.jwt);
    if (!ownIdentity || !scannerIdentity)
        throw new QrLoginError(t("qrLogin.failed"));
    if (signal.aborted) throw cancelledError();

    const key: ChannelKey = await generateChannelKey();
    const { room, lk } = await connectHiddenRoom(own.url, own.jwt);
    const hs = new HiddenLink(room, lk, scannerIdentity);
    let peerCancelled = false;
    try {
        if (signal.aborted) throw cancelledError();
        opts.onCode(
            encodeTokenQr({
                baseUrl: client.baseUrl,
                serverName: client.getDomain() ?? "",
                userId: client.getUserId() ?? "",
                livekitUrl: theirs.url,
                jwt: theirs.jwt,
                publicKey: key.publicKey,
                identity: ownIdentity,
            }),
        );

        const peerKey = await hs.waitHello(signal, t("qrLogin.expired"));
        opts.onScanned();
        const channel = await openSecureChannel(
            "shower",
            key,
            peerKey,
            key.publicKey,
            peerKey,
        );
        hs.setChannel(channel);

        const matched = await opts.askCheckCode(channel.checkCode);
        if (signal.aborted) throw cancelledError();
        if (!matched)
            throw new QrLoginError(t("qrLogin.codeMismatch"), "cancelled");

        const minted = await mintLoginToken(client, opts.askPassword, signal);
        if (signal.aborted) throw cancelledError();
        await hs.send({
            type: "login_token",
            token: minted.login_token,
            expires_in_ms: minted.expires_in_ms,
        });

        const reply = await hs.waitMessage(
            ["device", "cancel"],
            DEVICE_WAIT_MS,
            signal,
        );
        if (!reply) throw missing(signal, t("qrLogin.expired"));
        if (reply.type === "cancel") {
            peerCancelled = true;
            throw new QrLoginError(t("qrLogin.cancelledOther"), "cancelled");
        }

        const bundle = await exportSecretsBundle(client);
        if (signal.aborted) throw cancelledError();
        await hs.send({ type: "secrets", bundle });
        // The new device has its session by now; finish either way.
        await hs.waitMessage(["done"], DONE_WAIT_MS, signal);
    } catch (err) {
        if (!peerCancelled) await hs.send({ type: "cancel" });
        if (signal.aborted) throw cancelledError();
        throw err instanceof QrLoginError
            ? err
            : new QrLoginError(t("qrLogin.failed"));
    } finally {
        await hs.close();
    }
}

// -------------------------------------------------------- new device (scan)

export interface TokenScanSignInOptions {
    /** The code's text, as scanned or pasted. */
    text: string;
    /** The typed server address; "" when the user typed none. */
    baseUrl: string;
    slidingSync: boolean;
    signal: AbortSignal;
    onCheckCode: (code: string) => void;
    onSigningIn: () => void;
}

function sameServer(a: string, b: string): boolean {
    return a.replace(/\/$/, "") === b.replace(/\/$/, "");
}

/**
 * Sign this device in with a code a signed-in device shows: redeem the login
 * token it hands over, then import the account's secrets when it sends them.
 */
export async function signInByScanningTokenQr(
    opts: TokenScanSignInOptions,
): Promise<{ session: LoginResult; secretsImported: boolean }> {
    const { signal } = opts;
    const payload = decodeTokenQr(opts.text);
    if (!payload) throw new QrLoginError(t("qrLogin.notALoginCode"));

    // The account's own server, as the code names it; the tokens must come
    // from the provider the user asked for, not from whatever the code says.
    let base: string;
    try {
        base = await resolveHomeserver(payload.serverName, { quiet: true });
    } catch {
        throw new QrLoginError(t("qrLogin.failed"));
    }
    if (opts.baseUrl.trim()) {
        const typed = await resolveHomeserver(opts.baseUrl, {
            quiet: true,
        }).catch(() => opts.baseUrl);
        if (!sameServer(typed, base))
            throw new QrLoginError(
                t("qrLogin.wrongServer", { server: payload.serverName }),
            );
    }

    const key = await generateChannelKey();
    const { room, lk } = await connectHiddenRoom(
        payload.livekitUrl,
        payload.jwt,
    );
    const hs = new HiddenLink(room, lk, payload.identity);
    let peerCancelled = false;
    try {
        const channel = await openSecureChannel(
            "scanner",
            key,
            payload.publicKey,
            payload.publicKey,
            key.publicKey,
        );
        hs.setChannel(channel);
        // Show the code first; the hello is resent until the shower acks it.
        void hs.link.sendHello(key.publicKey).catch(() => {});
        if (signal.aborted) throw cancelledError();
        opts.onCheckCode(channel.checkCode);

        const reply = await hs.waitMessage(
            ["login_token", "cancel"],
            LOGIN_WAIT_MS,
            signal,
        );
        if (!reply) throw missing(signal, t("qrLogin.expired"));
        if (reply.type === "cancel") {
            peerCancelled = true;
            throw new QrLoginError(t("qrLogin.cancelledOther"), "cancelled");
        }
        if (reply.type !== "login_token")
            throw new QrLoginError(t("qrLogin.failed"));

        opts.onSigningIn();
        // Past this point the session exists: a later abort does not undo it.
        const session = await loginWithSsoToken(
            base,
            reply.token,
            opts.slidingSync,
        );
        await hs.send({ type: "device", device_id: session.deviceId });

        const secrets = await hs.waitMessage(
            ["secrets"],
            SECRETS_WAIT_MS,
            signal,
        );
        let secretsImported = false;
        if (secrets?.type === "secrets" && secrets.bundle) {
            try {
                const crypto = getClient()?.getCrypto();
                if (crypto?.importSecretsBundle) {
                    await crypto.importSecretsBundle(secrets.bundle);
                    secretsImported = true;
                }
            } catch (err) {
                // Signed in but unverified; the usual verification still works.
                console.warn("[qr-login] could not import secrets", err);
            }
        }
        // The link closes next; wait for the ack so the shower does not wait out its timeout.
        await hs.send({ type: "done" }, DONE_ACK_WAIT_MS);
        return { session, secretsImported };
    } catch (err) {
        if (!peerCancelled) await hs.send({ type: "cancel" });
        if (signal.aborted) throw cancelledError();
        throw err instanceof QrLoginError
            ? err
            : new QrLoginError(t("qrLogin.failed"));
    } finally {
        await hs.close();
    }
}

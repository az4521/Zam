// Web Push message encryption (RFC 8291 over RFC 8188 "aes128gcm"), the
// receiving side. A UnifiedPush distributor on Linux passes pushes on as they
// arrived, so Zam holds the keys and opens them itself. On Android the
// UnifiedPush library does this, and in a browser the browser.

const crypto = require("crypto");

const CURVE = "prime256v1";
const SALT_BYTES = 16;
const POINT_BYTES = 65;
const TAG_BYTES = 16;
const HEADER_BYTES = SALT_BYTES + 4 + 1 + POINT_BYTES;

/** A device's keys, base64url. `p256dh` and `auth` go to whoever sends. */
function createPushKeys() {
    const ecdh = crypto.createECDH(CURVE);
    ecdh.generateKeys();
    // The number itself: its leading zero bytes are left out otherwise.
    const secret = Buffer.alloc(32);
    const key = ecdh.getPrivateKey();
    key.copy(secret, 32 - key.length);
    return {
        p256dh: ecdh.getPublicKey().toString("base64url"),
        auth: crypto.randomBytes(16).toString("base64url"),
        secret: secret.toString("base64url"),
    };
}

const hkdf = (secret, salt, info, length) =>
    Buffer.from(crypto.hkdfSync("sha256", secret, salt, info, length));

/** The message, or null when it was not encrypted for these keys. */
function decryptPush(keys, body) {
    if (body.length < HEADER_BYTES + TAG_BYTES + 1) return null;
    if (body[SALT_BYTES + 4] !== POINT_BYTES) return null;
    try {
        const salt = body.subarray(0, SALT_BYTES);
        const sender = body.subarray(SALT_BYTES + 5, HEADER_BYTES);
        const ecdh = crypto.createECDH(CURVE);
        ecdh.setPrivateKey(Buffer.from(keys.secret, "base64url"));
        const ikm = hkdf(
            ecdh.computeSecret(sender),
            Buffer.from(keys.auth, "base64url"),
            Buffer.concat([
                Buffer.from("WebPush: info\0"),
                Buffer.from(keys.p256dh, "base64url"),
                sender,
            ]),
            32,
        );
        const cek = hkdf(ikm, salt, "Content-Encoding: aes128gcm\0", 16);
        const nonce = hkdf(ikm, salt, "Content-Encoding: nonce\0", 12);
        const decipher = crypto.createDecipheriv("aes-128-gcm", cek, nonce);
        decipher.setAuthTag(body.subarray(body.length - TAG_BYTES));
        const padded = Buffer.concat([
            decipher.update(
                body.subarray(HEADER_BYTES, body.length - TAG_BYTES),
            ),
            decipher.final(),
        ]);
        // Zeros pad the end, after a 2 that marks the last (here only) record.
        let end = padded.length - 1;
        while (end >= 0 && padded[end] === 0) end--;
        return end >= 0 && padded[end] === 2 ? padded.subarray(0, end) : null;
    } catch {
        return null;
    }
}

module.exports = { createPushKeys, decryptPush };

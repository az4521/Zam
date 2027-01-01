const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createPushKeys, decryptPush } = require("./webPushCrypto.cjs");

// The worked example of RFC 8291, section 5 and appendix A.
const KEYS = {
    p256dh: "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4",
    auth: "BTBZMqHH6r4Tts7J_aSIgg",
    secret: "q1dXpw3UpT5VOmu_cf_v6ih07Aems3njxI-JWgLcM94",
};
const MESSAGE = Buffer.from(
    "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN",
    "base64url",
);

test("opens the RFC's example", () => {
    assert.equal(
        decryptPush(KEYS, MESSAGE).toString(),
        "When I grow up, I want to be a watermelon",
    );
});

test("refuses other keys, changed messages and plain ones", () => {
    assert.equal(decryptPush(createPushKeys(), MESSAGE), null);
    const changed = Buffer.from(MESSAGE);
    changed[changed.length - 1] ^= 1;
    assert.equal(decryptPush(KEYS, changed), null);
    assert.equal(
        decryptPush(KEYS, Buffer.from('{"notification":{"room_id":"!r"}}')),
        null,
    );
    assert.equal(decryptPush(KEYS, Buffer.alloc(0)), null);
});

test("makes keys of the sizes servers check for", () => {
    const keys = createPushKeys();
    assert.equal(Buffer.from(keys.p256dh, "base64url").length, 65);
    assert.equal(Buffer.from(keys.auth, "base64url").length, 16);
    assert.equal(Buffer.from(keys.secret, "base64url").length, 32);
});

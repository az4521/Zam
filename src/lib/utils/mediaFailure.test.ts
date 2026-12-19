import { describe, it, expect } from "vitest";
import { webcrypto } from "node:crypto";
import {
    classifyMediaFailure,
    mediaFailureLabel,
    MediaFetchError,
} from "./mediaFailure";
import {
    createStreamDecryptor,
    decryptAttachment,
    type EncryptedFileInfo,
} from "./decryptAttachment";

const subtle = webcrypto.subtle as unknown as SubtleCrypto;
const MB = 1024 * 1024;

// The case that prompted this: a 22.6 MiB video on another server, viewed
// through a homeserver that fetches remote media up to 20 MiB.
const overLimit = { size: 23_729_263, limit: 20 * MB, remote: true };

/** A well-formed EncryptedFile whose hash cannot match any ciphertext here. */
const file: EncryptedFileInfo = {
    key: { k: btoa(String.fromCharCode(...new Uint8Array(32))) },
    iv: btoa(String.fromCharCode(...new Uint8Array(16))),
    hashes: { sha256: btoa(String.fromCharCode(...new Uint8Array(32))) },
};

async function rejection(p: Promise<unknown>): Promise<unknown> {
    try {
        await p;
    } catch (err) {
        return err;
    }
    throw new Error("expected a rejection");
}

describe("classifyMediaFailure", () => {
    it("blames the server's media limit for a refused remote file over it", () => {
        const err = new MediaFetchError("Failed: 400", 400);
        expect(classifyMediaFailure(err, overLimit)).toEqual({
            kind: "tooLarge",
            size: overLimit.size,
            limit: overLimit.limit,
        });
    });

    it("calls a refused file a download failure when it is within the limit", () => {
        const err = new MediaFetchError("Failed: 404", 404);
        expect(
            classifyMediaFailure(err, { ...overLimit, size: 20 * MB }),
        ).toEqual({ kind: "download" });
    });

    it("does not blame the limit for a file on the user's own server", () => {
        const err = new MediaFetchError("Failed: 400", 400);
        expect(
            classifyMediaFailure(err, { ...overLimit, remote: false }),
        ).toEqual({ kind: "download" });
    });

    it("does not blame the limit when the size or limit is unknown", () => {
        const err = new MediaFetchError("Failed: 400", 400);
        expect(classifyMediaFailure(err, { ...overLimit, size: null })).toEqual(
            { kind: "download" },
        );
        expect(
            classifyMediaFailure(err, { ...overLimit, limit: null }),
        ).toEqual({ kind: "download" });
    });

    it("calls a network failure a download failure, never a decrypt failure", () => {
        expect(
            classifyMediaFailure(new TypeError("Failed to fetch"), overLimit),
        ).toEqual({ kind: "download" });
    });

    it("calls an integrity failure of a whole download a decrypt failure", async () => {
        const err = await rejection(
            decryptAttachment(new ArrayBuffer(64), file, subtle),
        );
        expect(classifyMediaFailure(err, overLimit)).toEqual({
            kind: "decrypt",
        });
    });

    it("calls an integrity failure of a streamed download a decrypt failure", async () => {
        const decryptor = await createStreamDecryptor(file, subtle);
        await decryptor.push(new Uint8Array(64));
        const err = await rejection(decryptor.finish());
        expect(classifyMediaFailure(err, overLimit)).toEqual({
            kind: "decrypt",
        });
    });

    it("calls a malformed key a decrypt failure", async () => {
        // The hash matches, so the decrypt gets as far as decoding the key.
        const ciphertext = new ArrayBuffer(16);
        const digest = new Uint8Array(
            await subtle.digest("SHA-256", ciphertext),
        );
        const err = await rejection(
            decryptAttachment(
                ciphertext,
                {
                    ...file,
                    key: { k: "A" },
                    hashes: { sha256: btoa(String.fromCharCode(...digest)) },
                },
                subtle,
            ),
        );
        expect(classifyMediaFailure(err, overLimit)).toEqual({
            kind: "decrypt",
        });
    });
});

describe("mediaFailureLabel", () => {
    it("names both the file's size and the server's limit", () => {
        const label = mediaFailureLabel(
            { kind: "tooLarge", size: overLimit.size, limit: overLimit.limit },
            "video",
        );
        expect(label).toContain("23 MB");
        expect(label).toContain("20 MB");
    });
});

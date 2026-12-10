import { describe, expect, it } from "vitest";
import { parseRefAdvertisement, shaForBranch } from "./gitRefs";

const SHA_MAIN = "a".repeat(40);
const SHA_DEV = "b".repeat(40);
const SHA_TAG = "c".repeat(40);
const SHA_PEEL = "d".repeat(40);
const SHA_FEAT = "e".repeat(40);

function pkt(payload: string): string {
    const len = new TextEncoder().encode(payload).length + 4;
    return len.toString(16).padStart(4, "0") + payload;
}

function advertisement(lines: string[]): string {
    return (
        pkt("# service=git-upload-pack\n") +
        "0000" +
        lines.map((l) => pkt(l)).join("") +
        "0000"
    );
}

describe("parseRefAdvertisement", () => {
    it("parses a normal advertisement", () => {
        const text = advertisement([
            `${SHA_MAIN} refs/heads/main\n`,
            `${SHA_DEV} refs/heads/dev\n`,
        ]);
        const refs = parseRefAdvertisement(text);
        expect(refs.get("refs/heads/main")).toBe(SHA_MAIN);
        expect(refs.get("refs/heads/dev")).toBe(SHA_DEV);
        expect(refs.size).toBe(2);
    });

    it("strips capabilities after the NUL on the first ref line", () => {
        const text = advertisement([
            `${SHA_MAIN} HEAD\0multi_ack thin-pack symref=HEAD:refs/heads/main agent=git/2.45.0\n`,
            `${SHA_MAIN} refs/heads/main\n`,
        ]);
        const refs = parseRefAdvertisement(text);
        expect(refs.get("HEAD")).toBe(SHA_MAIN);
        expect(refs.has("HEAD\0multi_ack")).toBe(false);
        expect(refs.get("refs/heads/main")).toBe(SHA_MAIN);
    });

    it("keeps peeled tag entries distinct from the tag object", () => {
        const text = advertisement([
            `${SHA_TAG} refs/tags/v1\n`,
            `${SHA_PEEL} refs/tags/v1^{}\n`,
        ]);
        const refs = parseRefAdvertisement(text);
        expect(refs.get("refs/tags/v1")).toBe(SHA_TAG);
        expect(refs.get("refs/tags/v1^{}")).toBe(SHA_PEEL);
    });

    it("lowercases SHAs and accepts sha256 length", () => {
        const upper = "A".repeat(40);
        const refs = parseRefAdvertisement(
            advertisement([`${upper} refs/heads/main\n`]),
        );
        expect(refs.get("refs/heads/main")).toBe("a".repeat(40));
        const sha256 = "f".repeat(64);
        const refs2 = parseRefAdvertisement(
            advertisement([`${sha256} refs/heads/main\n`]),
        );
        expect(refs2.get("refs/heads/main")).toBe(sha256);
    });

    it("accepts plain newline-separated lines", () => {
        const refs = parseRefAdvertisement(
            `${SHA_MAIN} refs/heads/main\n${SHA_DEV} refs/heads/dev\n`,
        );
        expect(refs.get("refs/heads/dev")).toBe(SHA_DEV);
    });

    it("ignores malformed lines without throwing", () => {
        const text = `${SHA_MAIN} refs/heads/main\nnot a ref line\nzz short\n\n`;
        const refs = parseRefAdvertisement(text);
        expect(refs.get("refs/heads/main")).toBe(SHA_MAIN);
        expect(refs.size).toBe(1);
    });

    it("returns an empty map for garbage input", () => {
        expect(parseRefAdvertisement("").size).toBe(0);
        expect(parseRefAdvertisement("\u0000\u0001garbage").size).toBe(0);
        expect(parseRefAdvertisement("ffff")).toEqual(new Map());
        expect(parseRefAdvertisement(undefined as unknown as string).size).toBe(
            0,
        );
    });
});

describe("shaForBranch", () => {
    const refs = parseRefAdvertisement(
        advertisement([
            `${SHA_MAIN} HEAD\0caps\n`,
            `${SHA_MAIN} refs/heads/main\n`,
            `${SHA_FEAT} refs/heads/feature/x\n`,
            `${SHA_TAG} refs/tags/v1\n`,
            `${SHA_PEEL} refs/tags/v1^{}\n`,
            `${SHA_TAG} refs/tags/only\n`,
        ]),
    );

    it("finds a branch", () => {
        expect(shaForBranch(refs, "main")).toBe(SHA_MAIN);
    });

    it("finds a branch with a slash", () => {
        expect(shaForBranch(refs, "feature/x")).toBe(SHA_FEAT);
    });

    it("prefers the peeled commit for a tag", () => {
        expect(shaForBranch(refs, "v1")).toBe(SHA_PEEL);
    });

    it("falls back to the tag object when there is no peeled entry", () => {
        expect(shaForBranch(refs, "only")).toBe(SHA_TAG);
    });

    it("resolves the literal HEAD", () => {
        expect(shaForBranch(refs, "HEAD")).toBe(SHA_MAIN);
    });

    it("returns null for a missing branch or empty name", () => {
        expect(shaForBranch(refs, "nope")).toBeNull();
        expect(shaForBranch(refs, "")).toBeNull();
    });
});

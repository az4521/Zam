import { describe, it, expect } from "vitest";
import { checkPusherGateway, mergeGatewayStatus } from "./pusherVerification";

const EXPECTED = "https://sygnal.example.com/_matrix/push/v1/notify";
const OURS = "moe.crafty.matrix";
const OURS_WEB = "moe.crafty.matrix.webpush";

describe("checkPusherGateway — verify the homeserver routes pushes to our gateway", () => {
    it("reports 'none' when the account has no pushers", () => {
        const r = checkPusherGateway(EXPECTED, [OURS, OURS_WEB], []);
        expect(r.status).toBe("none");
        expect(r.ours).toBe(0);
        expect(r.mismatchedUrls).toEqual([]);
        expect(r.expectedUrl).toBe(EXPECTED);
    });

    it("ignores pushers that belong to OTHER apps entirely", () => {
        const r = checkPusherGateway(
            EXPECTED,
            [OURS],
            [
                {
                    app_id: "im.other.app",
                    url: "https://evil.example/notify",
                    format: "event_id_only",
                },
            ],
        );
        // Not our pusher, so it neither counts nor trips a mismatch.
        expect(r.status).toBe("none");
        expect(r.ours).toBe(0);
    });

    it("reports 'verified' when our pusher points at the expected gateway", () => {
        const r = checkPusherGateway(
            EXPECTED,
            [OURS, OURS_WEB],
            [{ app_id: OURS, url: EXPECTED, format: "event_id_only" }],
        );
        expect(r.status).toBe("verified");
        expect(r.ours).toBe(1);
        expect(r.mismatchedUrls).toEqual([]);
    });

    it("verifies across several of our pushers when all match", () => {
        const r = checkPusherGateway(
            EXPECTED,
            [OURS, OURS_WEB],
            [
                { app_id: OURS, url: EXPECTED, format: "event_id_only" },
                { app_id: OURS_WEB, url: EXPECTED, format: "event_id_only" },
                {
                    app_id: "im.other.app",
                    url: "https://elsewhere/notify",
                    format: "event_id_only",
                },
            ],
        );
        expect(r.status).toBe("verified");
        expect(r.ours).toBe(2);
    });

    it("reports 'mismatch' and the actual URL when the homeserver rerouted us", () => {
        const rogue = "https://rogue.example/_matrix/push/v1/notify";
        const r = checkPusherGateway(
            EXPECTED,
            [OURS],
            [{ app_id: OURS, url: rogue, format: "event_id_only" }],
        );
        expect(r.status).toBe("mismatch");
        expect(r.ours).toBe(1);
        expect(r.mismatchedUrls).toEqual([rogue]);
    });

    it("treats a missing data.url on our pusher as a mismatch", () => {
        const r = checkPusherGateway(
            EXPECTED,
            [OURS],
            [{ app_id: OURS, url: undefined, format: "event_id_only" }],
        );
        expect(r.status).toBe("mismatch");
        expect(r.mismatchedUrls.length).toBe(1);
        // A placeholder, not an empty string, so the UI can render it.
        expect(r.mismatchedUrls[0]).not.toBe("");
    });

    it("flags a mismatch even if another of our pushers is correct", () => {
        const rogue = "https://rogue.example/notify";
        const r = checkPusherGateway(
            EXPECTED,
            [OURS, OURS_WEB],
            [
                { app_id: OURS, url: EXPECTED, format: "event_id_only" },
                { app_id: OURS_WEB, url: rogue, format: "event_id_only" },
            ],
        );
        expect(r.status).toBe("mismatch");
        expect(r.ours).toBe(2);
        expect(r.mismatchedUrls).toEqual([rogue]);
    });

    it("de-duplicates repeated mismatching URLs", () => {
        const rogue = "https://rogue.example/notify";
        const r = checkPusherGateway(
            EXPECTED,
            [OURS],
            [
                { app_id: OURS, url: rogue, format: "event_id_only" },
                { app_id: OURS, url: rogue, format: "event_id_only" },
            ],
        );
        expect(r.status).toBe("mismatch");
        expect(r.mismatchedUrls).toEqual([rogue]);
    });

    it("compares byte-exactly — a trailing-slash difference is a mismatch", () => {
        const r = checkPusherGateway(
            EXPECTED,
            [OURS],
            [{ app_id: OURS, url: EXPECTED + "/", format: "event_id_only" }],
        );
        expect(r.status).toBe("mismatch");
    });

    it("supports allowFullFormat option when enabled", () => {
        const rDefault = checkPusherGateway(
            EXPECTED,
            [OURS],
            [{ app_id: OURS, url: EXPECTED, format: undefined }],
            null,
            false,
        );
        expect(rDefault.status).toBe("mismatch");

        const rAllowed = checkPusherGateway(
            EXPECTED,
            [OURS],
            [{ app_id: OURS, url: EXPECTED, format: undefined }],
            null,
            true,
        );
        expect(rAllowed.status).toBe("verified");
    });
});

describe("checkPusherGateway — format and payload are checked, not just the URL", () => {
    const TAG = "abcdefghijklmnopqrstuv";
    const good = {
        app_id: OURS,
        url: EXPECTED,
        format: "event_id_only",
        default_payload: { zam_tag: TAG },
    };

    it("verifies when URL, format and tag all match", () => {
        const r = checkPusherGateway(EXPECTED, [OURS], [good], TAG);
        expect(r.status).toBe("verified");
    });

    it("flags a homeserver that keeps the URL but drops event_id_only", () => {
        const r = checkPusherGateway(
            EXPECTED,
            [OURS],
            [{ ...good, format: undefined }],
            TAG,
        );
        expect(r.status).toBe("mismatch");
        expect(r.mismatchedUrls.length).toBe(1);
    });

    it("flags a format other than event_id_only", () => {
        const r = checkPusherGateway(
            EXPECTED,
            [OURS],
            [{ ...good, format: "full" }],
            TAG,
        );
        expect(r.status).toBe("mismatch");
    });

    it("flags a rewritten default_payload tag when one is expected", () => {
        const r = checkPusherGateway(
            EXPECTED,
            [OURS],
            [
                {
                    ...good,
                    default_payload: { zam_tag: "someoneelsestagvalue1" },
                },
            ],
            TAG,
        );
        expect(r.status).toBe("mismatch");
    });

    it("flags a missing default_payload tag when one is expected", () => {
        const r = checkPusherGateway(
            EXPECTED,
            [OURS],
            [{ ...good, default_payload: undefined }],
            TAG,
        );
        expect(r.status).toBe("mismatch");
    });

    it("does not look at the tag when none is expected", () => {
        const r = checkPusherGateway(
            EXPECTED,
            [OURS],
            [{ ...good, default_payload: undefined }],
        );
        expect(r.status).toBe("verified");
    });
});

describe("mergeGatewayStatus", () => {
    const UP = "https://ntfy.example/_matrix/push/v1/notify";

    it("verifies when both halves verify, summing our pushers", () => {
        const r = mergeGatewayStatus(
            checkPusherGateway(
                EXPECTED,
                [OURS],
                [{ app_id: OURS, url: EXPECTED, format: "event_id_only" }],
            ),
            checkPusherGateway(
                UP,
                [OURS],
                [{ app_id: OURS, url: UP, format: "event_id_only" }],
            ),
        );
        expect(r).toEqual({
            status: "verified",
            ours: 2,
            expectedUrl: EXPECTED,
            mismatchedUrls: [],
        });
    });

    it("a mismatch on either half wins", () => {
        const r = mergeGatewayStatus(
            checkPusherGateway(
                EXPECTED,
                [OURS],
                [{ app_id: OURS, url: EXPECTED, format: "event_id_only" }],
            ),
            checkPusherGateway(
                UP,
                [OURS],
                [
                    {
                        app_id: OURS,
                        url: "https://evil.example/notify",
                        format: "event_id_only",
                    },
                ],
            ),
        );
        expect(r.status).toBe("mismatch");
        expect(r.mismatchedUrls).toEqual(["https://evil.example/notify"]);
    });

    it("is none when neither half has pushers", () => {
        const r = mergeGatewayStatus(
            checkPusherGateway(EXPECTED, [OURS], []),
            checkPusherGateway(UP, [OURS], []),
        );
        expect(r.status).toBe("none");
    });
});

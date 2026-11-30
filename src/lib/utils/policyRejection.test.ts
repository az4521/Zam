import { describe, expect, it } from "vitest";
import {
    isPolicyServerRejection,
    policyErrorText,
    policyRejectionOf,
} from "./policyRejection";
import { matrixErrorMessage } from "./knock";

/** A MatrixError as the SDK builds it: errcode, data, and a prefixed message. */
function matrixError(
    status: number,
    body: Record<string, unknown>,
): Record<string, unknown> {
    return {
        errcode: body.errcode,
        httpStatus: status,
        data: body,
        message: `MatrixError: [${status}] ${String(body.error ?? "")}`,
    };
}

const TUWUNEL = matrixError(403, {
    errcode: "M_FORBIDDEN",
    error: "Event was rejected by the room's policy server.",
});
const SYNAPSE = matrixError(403, {
    errcode: "M_FORBIDDEN",
    error: "This message has been rejected as probable spam",
});

describe("policyRejectionOf", () => {
    it("recognises tuwunel's refusal, with no reason worth repeating", () => {
        expect(policyRejectionOf(TUWUNEL)).toEqual({ reason: null });
    });

    it("recognises Synapse's refusal, with no reason worth repeating", () => {
        expect(policyRejectionOf(SYNAPSE)).toEqual({ reason: null });
    });

    it("recognises an MSC4387 safety error and lists its harms", () => {
        const err = matrixError(400, {
            errcode: "ORG.MATRIX.MSC4387_SAFETY",
            error: "Content blocked",
            harms: ["org.matrix.msc4387.spam", "nsfw_content"],
        });
        expect(policyRejectionOf(err)).toEqual({
            reason: "Content blocked: spam, nsfw content",
        });
    });

    it("accepts the stable M_SAFETY errcode", () => {
        expect(
            isPolicyServerRejection(
                matrixError(400, { errcode: "M_SAFETY", error: "No" }),
            ),
        ).toBe(true);
    });

    it("keeps a specific server reason", () => {
        const err = matrixError(403, {
            errcode: "M_FORBIDDEN",
            error: "Rejected by policy server: images are not allowed here.",
        });
        expect(policyRejectionOf(err)).toEqual({
            reason: "Rejected by policy server: images are not allowed here",
        });
    });

    it("reads a bare message without data", () => {
        expect(
            isPolicyServerRejection({
                errcode: "M_FORBIDDEN",
                message:
                    "MatrixError: [403] Event was rejected by the room's policy server.",
            }),
        ).toBe(true);
    });

    it("ignores ordinary forbidden errors without context", () => {
        expect(
            isPolicyServerRejection(
                matrixError(403, {
                    errcode: "M_FORBIDDEN",
                    error: "You don't have permission to post that to the room.",
                }),
            ),
        ).toBe(false);
    });

    it("ignores other errcodes even when the text mentions policy", () => {
        expect(
            isPolicyServerRejection(
                matrixError(429, {
                    errcode: "M_LIMIT_EXCEEDED",
                    error: "policy server rate limit",
                }),
            ),
        ).toBe(false);
    });

    it("ignores junk", () => {
        expect(isPolicyServerRejection(null)).toBe(false);
        expect(isPolicyServerRejection("M_FORBIDDEN")).toBe(false);
        expect(isPolicyServerRejection(new Error("boom"))).toBe(false);
    });

    describe("with room context", () => {
        const plain = matrixError(403, {
            errcode: "M_FORBIDDEN",
            error: "Forbidden",
        });

        it("counts a bare forbidden when the user may send", () => {
            expect(
                isPolicyServerRejection(plain, {
                    roomHasPolicyServer: true,
                    userCanSend: true,
                }),
            ).toBe(true);
        });

        it("counts spam wording in a policy room", () => {
            expect(
                isPolicyServerRejection(
                    matrixError(403, {
                        errcode: "M_FORBIDDEN",
                        error: "Detected as SPAM",
                    }),
                    { roomHasPolicyServer: true, userCanSend: false },
                ),
            ).toBe(true);
        });

        it("not when the user lacks power and nothing names policy", () => {
            expect(
                isPolicyServerRejection(plain, {
                    roomHasPolicyServer: true,
                    userCanSend: false,
                }),
            ).toBe(false);
        });

        it("not in a room without a policy server", () => {
            expect(
                isPolicyServerRejection(plain, {
                    roomHasPolicyServer: false,
                    userCanSend: true,
                }),
            ).toBe(false);
        });
    });
});

describe("policyErrorText", () => {
    it("gives the same text for every server's refusal", () => {
        const a = policyErrorText(TUWUNEL);
        expect(a).toBeTruthy();
        expect(policyErrorText(SYNAPSE)).toBe(a);
    });

    it("includes a useful reason", () => {
        const text = policyErrorText(
            matrixError(400, {
                errcode: "M_SAFETY",
                error: "Images are not allowed",
            }),
        );
        expect(text).toContain("Images are not allowed");
        expect(text).not.toBe(policyErrorText(TUWUNEL));
    });

    it("is null for other errors", () => {
        expect(policyErrorText(new Error("network"))).toBeNull();
    });
});

describe("matrixErrorMessage", () => {
    it("shows the policy text instead of the raw server string", () => {
        expect(matrixErrorMessage(TUWUNEL, "fallback")).toBe(
            policyErrorText(TUWUNEL),
        );
    });
});

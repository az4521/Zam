/**
 * One place that decides whether a failed request was refused by the room's
 * MSC4284 policy server, and the one user-facing text for it. Every send error
 * surface (composer toasts, the failed-message row, reactions, edits,
 * redactions, state changes) goes through here, so the same localized message
 * appears whichever path the refusal came back on.
 *
 * What homeservers actually return (checked against their source):
 * - tuwunel: 403 M_FORBIDDEN "Event was rejected by the room's policy server."
 * - Synapse: 403 M_FORBIDDEN "This message has been rejected as probable spam"
 * - MSC4387 servers: errcode ORG.MATRIX.MSC4387_SAFETY (stable M_SAFETY) with a
 *   `harms` list; matrix-js-sdk turns these into a MatrixSafetyError.
 *
 * SDK-free: reads the MatrixError shape (errcode, data.error, data.harms)
 * structurally so it can be unit-tested with plain objects.
 */
import { t } from "$lib/i18n";

export interface PolicyRejection {
    /** The server's own wording, when it says more than "rejected". */
    reason: string | null;
}

const SAFETY_ERRCODES = new Set(["M_SAFETY", "ORG.MATRIX.MSC4387_SAFETY"]);

/** Server texts that only restate the refusal: not worth repeating. */
const GENERIC_REASONS: RegExp[] = [
    /^event was rejected by the room'?s policy server\.?$/i,
    /^this (message|event) has been rejected as (probable )?spam\.?$/i,
];

/** A forbidden error whose text names a policy server or spam check. */
const POLICY_TEXT = /policy server|probable spam|rejected as spam/i;

interface ErrorShape {
    errcode?: unknown;
    message?: unknown;
    data?: { errcode?: unknown; error?: unknown; harms?: unknown };
}

function str(v: unknown): string | undefined {
    return typeof v === "string" && v.trim() ? v.trim() : undefined;
}

function errcodeOf(e: ErrorShape): string | undefined {
    return str(e.errcode) ?? str(e.data?.errcode);
}

/** The server's error text, without the SDK's "MatrixError: [403] " prefix. */
function serverTextOf(e: ErrorShape): string | undefined {
    return (
        str(e.data?.error) ??
        str(e.message)?.replace(/^MatrixError:\s*(\[\d+\]\s*)?/, "")
    );
}

/** `org.matrix.msc4387.spam` -> `spam`, `nsfw_content` -> `nsfw content`. */
function harmLabel(harm: string): string {
    const last = harm.split(".").pop() ?? harm;
    return last.replace(/[_-]+/g, " ").trim();
}

function harmsOf(e: ErrorShape): string[] {
    const raw = e.data?.harms;
    if (!Array.isArray(raw)) return [];
    const out: string[] = [];
    for (const h of raw) {
        const s = str(h);
        if (s) {
            const label = harmLabel(s);
            if (label && !out.includes(label)) out.push(label);
        }
    }
    return out;
}

/**
 * The policy refusal in `err`, or null when it is something else.
 *
 * Without context only unambiguous signals count (a safety errcode, or a
 * forbidden error whose text names a policy server). With `context`, in a room
 * that has a policy server, a M_FORBIDDEN also counts when its text mentions
 * policy or spam at all, or when the user has the power to send (so it cannot
 * be a plain power-level denial).
 */
export function policyRejectionOf(
    err: unknown,
    context?: { roomHasPolicyServer: boolean; userCanSend: boolean },
): PolicyRejection | null {
    if (typeof err !== "object" || err === null) return null;
    const e = err as ErrorShape;
    const errcode = errcodeOf(e);
    const text = serverTextOf(e);

    let refused = false;
    if (errcode && SAFETY_ERRCODES.has(errcode.toUpperCase())) {
        refused = true;
    } else if (errcode === "M_FORBIDDEN") {
        refused =
            POLICY_TEXT.test(text ?? "") ||
            (!!context?.roomHasPolicyServer &&
                (context.userCanSend || /policy|spam/i.test(text ?? "")));
    }
    if (!refused) return null;

    // The SDK appends " (harm, harm)" to a safety error's message; data.error
    // is the server's own text, so harms are added back from data.harms.
    const harms = harmsOf(e);
    const serverText =
        text && !GENERIC_REASONS.some((re) => re.test(text)) ? text : undefined;
    const parts = [serverText, harms.length ? harms.join(", ") : undefined]
        .filter((p): p is string => !!p)
        .map((p) => p.replace(/\.$/, ""));
    return { reason: parts.length ? parts.join(": ") : null };
}

/** True when `err` is a policy server refusing the event. */
export function isPolicyServerRejection(
    err: unknown,
    context?: { roomHasPolicyServer: boolean; userCanSend: boolean },
): boolean {
    return policyRejectionOf(err, context) !== null;
}

/** The localized text for a refusal. */
export function policyRejectionMessage(rejection: PolicyRejection): string {
    return rejection.reason
        ? t("sendError.blockedByPolicyServerReason", {
              reason: rejection.reason,
          })
        : t("sendError.blockedByPolicyServer");
}

/**
 * The localized policy text when `err` is a policy refusal, else null, so a
 * caller with its own generic text can do `policyErrorText(err) ?? t(...)`.
 */
export function policyErrorText(
    err: unknown,
    context?: { roomHasPolicyServer: boolean; userCanSend: boolean },
): string | null {
    const rejection = policyRejectionOf(err, context);
    return rejection ? policyRejectionMessage(rejection) : null;
}

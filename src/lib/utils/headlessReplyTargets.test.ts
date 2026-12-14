import { describe, expect, it } from "vitest";
import { encryptionTargets } from "./headlessReplyTargets";

const member = (userId: string, membership: string) => ({
    state_key: userId,
    content: { membership },
});

describe("encryptionTargets", () => {
    const members = [
        member("@a:x", "join"),
        member("@b:x", "invite"),
        member("@c:x", "ban"),
        member("@d:x", "knock"),
        member("@a:x", "join"),
        { content: { membership: "join" } },
    ];

    it("includes invited members unless history is joined-only", () => {
        expect(encryptionTargets(members, "shared")).toEqual(["@a:x", "@b:x"]);
        expect(encryptionTargets(members, undefined)).toEqual(["@a:x", "@b:x"]);
        expect(encryptionTargets(members, "joined")).toEqual(["@a:x"]);
    });
});

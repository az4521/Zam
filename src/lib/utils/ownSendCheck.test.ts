import { describe, expect, it } from "vitest";
import { ownSendProblem, type OwnSendView } from "./ownSendCheck";

const fine: OwnSendView = {
    context: null,
    roomCurrent: true,
    inList: true,
    rowMounted: true,
    atBottom: true,
};

describe("ownSendProblem", () => {
    it("says nothing when the message is on screen", () => {
        expect(ownSendProblem(fine)).toBeNull();
    });

    it("names what kept it off screen", () => {
        expect(
            ownSendProblem({
                ...fine,
                context: "read",
                inList: false,
                rowMounted: false,
            }),
        ).toBe(
            "own send not on screen: context=read room=current list=no row=no bottom=yes",
        );
    });

    it("reports a stale Room object", () => {
        expect(ownSendProblem({ ...fine, roomCurrent: false })).toContain(
            "room=stale",
        );
    });
});

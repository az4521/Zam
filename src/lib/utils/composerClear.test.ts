import { describe, it, expect } from "vitest";
import { composerTextAfterSend, storedDraftAfterSend } from "./composerClear";

const ROOM = "!a:example.org";

describe("composerTextAfterSend", () => {
    it("clears when the user is still in the target room and has not typed since", () => {
        expect(
            composerTextAfterSend({
                currentRoomId: ROOM,
                targetRoomId: ROOM,
                currentText: "hi",
                textAtSend: "hi",
            }),
        ).toBe("");
    });

    it("clears an identical empty composer (a file-only send)", () => {
        expect(
            composerTextAfterSend({
                currentRoomId: ROOM,
                targetRoomId: ROOM,
                currentText: "",
                textAtSend: "",
            }),
        ).toBe("");
    });

    it("keeps only what was typed after the sent caption", () => {
        expect(
            composerTextAfterSend({
                currentRoomId: ROOM,
                targetRoomId: ROOM,
                currentText: "hi and more",
                textAtSend: "hi",
            }),
        ).toBe("and more");
    });

    it("trims leading spaces and newlines of the typed remainder", () => {
        expect(
            composerTextAfterSend({
                currentRoomId: ROOM,
                targetRoomId: ROOM,
                currentText: "hi\n  \nnext line",
                textAtSend: "hi",
            }),
        ).toBe("next line");
    });

    it("keeps interior and trailing characters of the remainder verbatim", () => {
        expect(
            composerTextAfterSend({
                currentRoomId: ROOM,
                targetRoomId: ROOM,
                currentText: "cap\n\nsecond  \n",
                textAtSend: "cap",
            }),
        ).toBe("second  \n");
    });

    it("does not clear after a room switch: the composer holds another room's draft", () => {
        expect(
            composerTextAfterSend({
                currentRoomId: "!b:example.org",
                targetRoomId: ROOM,
                currentText: "hi",
                textAtSend: "hi",
            }),
        ).toBeNull();
    });

    it("leaves the composer alone when the caption was edited inside", () => {
        expect(
            composerTextAfterSend({
                currentRoomId: ROOM,
                targetRoomId: ROOM,
                currentText: "something else entirely",
                textAtSend: "hi",
            }),
        ).toBeNull();
    });

    it("leaves the composer alone when the user edited the start of the caption", () => {
        expect(
            composerTextAfterSend({
                currentRoomId: ROOM,
                targetRoomId: ROOM,
                currentText: "Hi and more",
                textAtSend: "hi",
            }),
        ).toBeNull();
    });

    it("does not treat an empty capture as a prefix of typed text", () => {
        expect(
            composerTextAfterSend({
                currentRoomId: ROOM,
                targetRoomId: ROOM,
                currentText: "typed while nothing was sent",
                textAtSend: "",
            }),
        ).toBeNull();
    });
});

describe("storedDraftAfterSend", () => {
    it("returns null when there is no stored draft at all", () => {
        expect(
            storedDraftAfterSend({ storedText: null, textAtSend: "hi" }),
        ).toBeNull();
    });

    it("clears when the stored draft is exactly the text we just sent", () => {
        expect(
            storedDraftAfterSend({ storedText: "hi", textAtSend: "hi" }),
        ).toBe("");
    });

    it("clears when both the stored draft and the sent text are empty", () => {
        expect(storedDraftAfterSend({ storedText: "", textAtSend: "" })).toBe(
            "",
        );
    });

    it("keeps only the typed suffix of a draft the user extended after Send", () => {
        expect(
            storedDraftAfterSend({
                storedText: "hi\n\nthe invoice is attached too",
                textAtSend: "hi",
            }),
        ).toBe("the invoice is attached too");
    });

    it("leaves a stored draft that differs entirely from what we sent", () => {
        expect(
            storedDraftAfterSend({
                storedText: "an unrelated draft",
                textAtSend: "hi",
            }),
        ).toBeNull();
    });

    it("leaves a stored draft that is only a whitespace variation of what we sent", () => {
        // Verbatim: " hi" does not start with the sent "hi", so it is not ours.
        expect(
            storedDraftAfterSend({ storedText: " hi", textAtSend: "hi" }),
        ).toBeNull();
    });

    it("leaves a stored draft the user rewrote to different text of the same length", () => {
        expect(
            storedDraftAfterSend({ storedText: "yo", textAtSend: "hi" }),
        ).toBeNull();
    });

    it("leaves a stored draft that differs from what we sent only in case", () => {
        expect(
            storedDraftAfterSend({ storedText: "Hi", textAtSend: "hi" }),
        ).toBeNull();
    });

    it("leaves a stored draft alone when nothing was sent but the draft is not empty", () => {
        expect(
            storedDraftAfterSend({ storedText: "keep me", textAtSend: "" }),
        ).toBeNull();
    });
});

import { describe, expect, it } from "vitest";
import { createProfileQueue, type ProfileQueue } from "./profileQueue";

function drain(queue: ProfileQueue): string[] {
    const out: string[] = [];
    for (let id = queue.next(); id !== undefined; id = queue.next())
        out.push(id);
    return out;
}

describe("profile queue", () => {
    it("serves a card before older normal and row entries", () => {
        const queue = createProfileQueue();
        queue.add("row1", "row");
        queue.add("row2", "row");
        queue.add("sender", "normal");
        queue.add("card", "card");
        expect(queue.nextLane()).toBe("card");
        expect(drain(queue)).toEqual(["card", "sender", "row1", "row2"]);
        expect(queue.nextLane()).toBeUndefined();
    });

    it("returns an id moved from row to card once", () => {
        const queue = createProfileQueue();
        queue.add("a", "row");
        queue.add("b", "row");
        queue.add("b", "card");
        expect(queue.size).toBe(2);
        expect(drain(queue)).toEqual(["b", "a"]);
    });

    it("does not move an id down, nor back within its lane", () => {
        const queue = createProfileQueue();
        queue.add("a", "card");
        queue.add("b", "normal");
        queue.add("c", "normal");
        queue.add("a", "row");
        queue.add("b", "normal");
        expect(drain(queue)).toEqual(["a", "b", "c"]);
    });

    it("keepRows drops only row entries outside the set", () => {
        const queue = createProfileQueue();
        queue.add("card", "card");
        queue.add("sender", "normal");
        queue.add("gone", "row");
        queue.add("kept", "row");
        queue.keepRows(new Set(["kept"]));
        expect(queue.has("gone")).toBe(false);
        expect(drain(queue)).toEqual(["card", "sender", "kept"]);
    });

    it("clear empties every lane", () => {
        const queue = createProfileQueue();
        queue.add("a", "card");
        queue.add("b", "normal");
        queue.add("c", "row");
        queue.clear();
        expect(queue.size).toBe(0);
        expect(queue.next()).toBeUndefined();
    });
});

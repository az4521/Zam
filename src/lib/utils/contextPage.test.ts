import { describe, expect, it } from "vitest";
import { contextEventsNewestFirst } from "./contextPage";

const ev = (id: unknown) => ({ event_id: id });
const ids = (list: { event_id?: unknown }[]) => list.map((e) => e.event_id);

describe("contextEventsNewestFirst", () => {
    it("orders newest first", () => {
        const res = {
            event: ev("b"),
            events_before: [ev("a"), ev("z")],
            events_after: [ev("c"), ev("d")],
        };
        expect(ids(contextEventsNewestFirst(res))).toEqual([
            "d",
            "c",
            "b",
            "a",
            "z",
        ]);
        expect(ids(res.events_after)).toEqual(["c", "d"]);
        expect(ids(res.events_before)).toEqual(["a", "z"]);
    });

    it("drops repeats and entries without an id", () => {
        const res = {
            event: ev("b"),
            events_before: [ev("b"), ev(undefined), ev("a")],
            events_after: [ev(7), ev("c"), ev("c")],
        };
        expect(ids(contextEventsNewestFirst(res))).toEqual(["c", "b", "a"]);
    });

    it("accepts missing arrays", () => {
        expect(ids(contextEventsNewestFirst({ event: ev("b") }))).toEqual([
            "b",
        ]);
    });
});

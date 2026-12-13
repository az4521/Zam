import { describe, expect, it } from "vitest";
import { moveSameTickNoteOffs } from "./midiNoteOrder";

interface Ev {
    tick: number;
    type: "on" | "off" | "cc";
    key?: number;
}
const on = (tick: number, key: number): Ev => ({ tick, type: "on", key });
const off = (tick: number, key: number): Ev => ({ tick, type: "off", key });
const cc = (tick: number): Ev => ({ tick, type: "cc" });

function repair(events: Ev[]): { events: Ev[]; moved: number } {
    const copy = [...events];
    const moved = moveSameTickNoteOffs(
        copy,
        (e) => e.tick,
        (e) => (e.type === "cc" ? null : { on: e.type === "on", key: e.key! }),
    );
    return { events: copy, moved };
}

describe("moveSameTickNoteOffs", () => {
    it("moves the old note's off ahead of a repeated note's on", () => {
        const { events, moved } = repair([
            on(0, 60),
            on(10, 60),
            off(10, 60),
            off(20, 60),
        ]);
        expect(moved).toBe(1);
        expect(events).toEqual([
            on(0, 60),
            off(10, 60),
            on(10, 60),
            off(20, 60),
        ]);
    });

    it("handles several keys at once, as chords repeat", () => {
        const { events, moved } = repair([
            on(0, 60),
            on(0, 64),
            on(10, 60),
            on(10, 64),
            on(10, 67),
            off(10, 60),
            off(10, 64),
            off(20, 60),
            off(20, 64),
            off(20, 67),
        ]);
        expect(moved).toBe(2);
        expect(events.slice(2, 7)).toEqual([
            off(10, 60),
            off(10, 64),
            on(10, 60),
            on(10, 64),
            on(10, 67),
        ]);
    });

    it("leaves a lone zero-length note alone", () => {
        const input = [on(10, 60), off(10, 60), on(20, 60), off(30, 60)];
        const { events, moved } = repair(input);
        expect(moved).toBe(0);
        expect(events).toEqual(input);
    });

    it("keeps a doubled note playing when one copy is zero-length", () => {
        const { events, moved } = repair([
            on(10, 60),
            on(10, 60),
            off(10, 60),
            off(20, 60),
        ]);
        expect(moved).toBe(1);
        expect(events).toEqual([
            off(10, 60),
            on(10, 60),
            on(10, 60),
            off(20, 60),
        ]);
    });

    it("lets doubled notes run on and re-attack", () => {
        // Two copies of each note, each written on, on, then both offs.
        const { events, moved } = repair([
            on(0, 60),
            on(0, 60),
            off(10, 60),
            on(10, 60),
            on(10, 60),
            off(10, 60),
            on(20, 60),
            on(20, 60),
            off(20, 60),
            off(20, 60),
            off(30, 60),
        ]);
        expect(moved).toBe(3);
        expect(events.slice(2, 6)).toEqual([
            off(10, 60),
            off(10, 60),
            on(10, 60),
            on(10, 60),
        ]);
        expect(events.slice(6, 10)).toEqual([
            off(20, 60),
            off(20, 60),
            on(20, 60),
            on(20, 60),
        ]);
    });

    it("never leaves the new note without an end", () => {
        // The key is never let go after the tick: moving the off would leave
        // the second note ringing to the end of the song.
        const input = [on(0, 60), on(10, 60), off(10, 60)];
        const { moved } = repair(input);
        expect(moved).toBe(0);
    });

    it("leaves files written off-then-on as they are", () => {
        const input = [on(0, 60), off(10, 60), on(10, 60), off(20, 60)];
        const { events, moved } = repair(input);
        expect(moved).toBe(0);
        expect(events).toEqual(input);
    });

    it("keeps other events in place and keys apart", () => {
        const { events, moved } = repair([
            on(0, 60),
            cc(10),
            on(10, 61),
            on(10, 60),
            off(10, 60),
            off(20, 60),
            off(20, 61),
        ]);
        expect(moved).toBe(1);
        expect(events.slice(1, 5)).toEqual([
            off(10, 60),
            cc(10),
            on(10, 61),
            on(10, 60),
        ]);
    });

    it("leaves a zero-length note beside an ending one", () => {
        const { events, moved } = repair([
            on(0, 60),
            on(10, 62),
            off(10, 60),
            off(10, 62),
            off(20, 62),
        ]);
        // Key 62 has no note from before the tick: its off is zero-length.
        expect(moved).toBe(0);
        expect(events[2]).toEqual(off(10, 60));
    });
});

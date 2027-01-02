import { beforeEach, describe, expect, it } from "vitest";
import { UplinkMemory } from "./uplinkMemory";

const WIFI = "host|192.0.2.1";
const MOBILE = "host|198.51.100.7";
const MINUTE = 60_000;

describe("UplinkMemory", () => {
    let memory: UplinkMemory;
    beforeEach(() => {
        memory = new UplinkMemory();
    });

    /** One reading a second from `from` to `to` (ms); each reads its time. */
    function notes(from: number, to: number, route: string | null = WIFI) {
        for (let at = from; at <= to; at += 1000)
            memory.note(1_000_000 + at, route, at);
    }

    it("keeps nothing before the readings have settled", () => {
        notes(0, 9_000);
        expect(memory.recall(WIFI, 9_000)).toBeNull();
    });

    it("keeps the latest reading once they have", () => {
        notes(0, 11_000);
        expect(memory.recall(WIFI, 11_000)).toBe(1_011_000);
    });

    it("starts settling again after a gap", () => {
        notes(0, 8_000);
        notes(12_000, 21_000);
        expect(memory.recall(WIFI, 21_000)).toBeNull();
        notes(22_000, 22_000);
        expect(memory.recall(WIFI, 22_000)).toBe(1_022_000);
    });

    it("keeps the settled value while a later run has not settled", () => {
        notes(0, 11_000);
        notes(20_000, 25_000);
        expect(memory.recall(WIFI, 25_000)).toBe(1_011_000);
    });

    it("forgets after ten minutes", () => {
        notes(0, 10_000);
        expect(memory.recall(WIFI, 10_000 + 9 * MINUTE)).toBe(1_010_000);
        expect(memory.recall(WIFI, 10_000 + 11 * MINUTE)).toBeNull();
    });

    it("answers only for the route it measured, or an unknown one", () => {
        notes(0, 11_000);
        expect(memory.recall(MOBILE, 11_000)).toBeNull();
        expect(memory.recall(null, 11_000)).toBe(1_011_000);
    });

    it("drops the value when readings come from a new route", () => {
        notes(0, 11_000);
        notes(12_000, 20_000, MOBILE);
        expect(memory.recall(null, 20_000)).toBeNull();
        notes(21_000, 22_000, MOBILE);
        expect(memory.recall(MOBILE, 22_000)).toBe(1_022_000);
    });

    it("ignores an empty reading", () => {
        notes(0, 11_000);
        memory.note(null, WIFI, 12_000);
        expect(memory.recall(WIFI, 12_000)).toBe(1_011_000);
    });

    it("forgets everything on clear, the settling included", () => {
        notes(0, 11_000);
        memory.clear();
        expect(memory.recall(WIFI, 11_000)).toBeNull();
        notes(12_000, 13_000);
        expect(memory.recall(WIFI, 13_000)).toBeNull();
    });
});

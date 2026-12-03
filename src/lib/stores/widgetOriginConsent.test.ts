import { beforeEach, describe, expect, it } from "vitest";
import {
    getWidgetOriginConsents,
    recordWidgetOriginConsent,
} from "./widgets.svelte";

const ALICE = "@alice:example.org";
const BOB = "@bob:example.org";
const ORIGIN = "https://widgets.example.net";

describe("widget origin consent", () => {
    beforeEach(() => {
        localStorage.clear();
    });

    it("is empty until an origin is recorded", () => {
        expect(getWidgetOriginConsents(ALICE)).toEqual([]);
    });

    it("records an origin once, per account", () => {
        recordWidgetOriginConsent(ALICE, ORIGIN);
        recordWidgetOriginConsent(ALICE, ORIGIN);
        expect(getWidgetOriginConsents(ALICE)).toEqual([ORIGIN]);
        expect(getWidgetOriginConsents(BOB)).toEqual([]);
    });

    it("ignores malformed stored data", () => {
        localStorage.setItem(`zam_widget_origin_consent:${ALICE}`, "{not json");
        expect(getWidgetOriginConsents(ALICE)).toEqual([]);
    });
});

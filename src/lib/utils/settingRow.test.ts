import { describe, expect, it } from "vitest";
import { findSettingRow } from "./settingRow";

function section(html: string): HTMLElement {
    const el = document.createElement("section");
    el.innerHTML = html;
    return el;
}

const ROWS = `
  <h3>Messages</h3>
  <div id="a"><div><p>Show Matrix IDs</p><p>Show full ids.</p></div><button role="switch"></button></div>
  <div id="b"><div><p>Read receipt avatars</p><p>Use Private read receipts in Privacy.</p></div><button role="switch"></button></div>
  <div id="c"><div><p>Check spelling</p><p>Underline words.</p></div><button role="switch"></button></div>
`;

describe("findSettingRow", () => {
    it("returns the row holding the matching label and its control", () => {
        const s = section(ROWS);
        expect(findSettingRow(s, "Check spelling").id).toBe("c");
        expect(findSettingRow(s, "show matrix ids").id).toBe("a");
    });

    it("does not match a description that mentions the label mid-text", () => {
        const s = section(ROWS);
        expect(findSettingRow(s, "Private read receipts")).toBe(s);
    });

    it("falls back to the section when nothing shows the label", () => {
        const s = section(ROWS);
        expect(findSettingRow(s, "Something else")).toBe(s);
    });

    it("prefers an exact label over a prefix match", () => {
        const s = section(`
          <div id="x"><span>Time format (24h)</span><select></select></div>
          <div id="y"><span>Time format</span><select></select></div>`);
        expect(findSettingRow(s, "Time format").id).toBe("y");
    });

    it("uses a prefix match when no exact one exists", () => {
        const s = section(
            `<div id="x"><span>Time format (24h)</span><select></select></div>`,
        );
        expect(findSettingRow(s, "Time format").id).toBe("x");
    });
});

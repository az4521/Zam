import { beforeEach, describe, expect, it, vi } from "vitest";
import {
    chooseOption,
    readSelectOptions,
    selectedOptionLabel,
} from "./selectOptions";

let select: HTMLSelectElement;

beforeEach(() => {
    const host = document.createElement("div");
    host.innerHTML = `
        <select>
            <option value="none">No
                audio</option>
            <optgroup label="Apps">
                <option value="a" selected>Player</option>
                <option value="b" disabled>Game</option>
            </optgroup>
        </select>`;
    select = host.querySelector("select")!;
});

describe("readSelectOptions", () => {
    it("keeps the groups, the order and the state of each option", () => {
        const groups = readSelectOptions(select);

        expect(groups).toEqual([
            {
                label: null,
                options: [
                    { label: "No audio", selected: false, disabled: false },
                ],
            },
            {
                label: "Apps",
                options: [
                    { label: "Player", selected: true, disabled: false },
                    { label: "Game", selected: false, disabled: true },
                ],
            },
        ]);
    });

    it("returns nothing when the select is empty", () => {
        select.replaceChildren();

        expect(readSelectOptions(select)).toEqual([]);
        expect(selectedOptionLabel(select)).toBe("");
    });
});

describe("chooseOption", () => {
    it("changes the value and tells the listeners once", () => {
        const onChange = vi.fn();
        select.addEventListener("change", onChange);

        chooseOption(select, 0);

        expect(select.value).toBe("none");
        expect(selectedOptionLabel(select)).toBe("No audio");
        expect(onChange).toHaveBeenCalledTimes(1);
    });

    it("stays quiet when the option is already chosen", () => {
        const onChange = vi.fn();
        select.addEventListener("change", onChange);

        chooseOption(select, 1);

        expect(onChange).not.toHaveBeenCalled();
    });
});

import { afterEach, describe, expect, it } from "vitest";
import {
    firstScreenShown,
    launchPictureAllowed,
    type LaunchPictureState,
} from "./launchPicture";

const plain: LaunchPictureState = {
    shellShown: true,
    modal: false,
    sheet: false,
    subPage: false,
    sidebar: false,
    lightbox: false,
    debugPanel: false,
    call: false,
    verification: false,
    encryptionSetup: false,
    messageSelection: false,
    streamerMode: false,
};

describe("launchPictureAllowed", () => {
    it("allows the plain app", () => {
        expect(launchPictureAllowed(plain)).toBe(true);
    });

    it("refuses outside the app", () => {
        expect(launchPictureAllowed({ ...plain, shellShown: false })).toBe(
            false,
        );
    });

    it.each(Object.keys(plain).filter((k) => k !== "shellShown"))(
        "refuses with %s",
        (field) => {
            expect(launchPictureAllowed({ ...plain, [field]: true })).toBe(
                false,
            );
        },
    );
});

describe("firstScreenShown", () => {
    afterEach(() => {
        document.body.innerHTML = "";
    });

    function show(rows: string, appStyle = "", timelineStyle = ""): void {
        document.body.innerHTML = `<div data-zam-region="app" style="${appStyle}">
            <div data-zam-region="timeline" style="${timelineStyle}">${rows}</div>
        </div>`;
    }

    it("waits for a message in a chat", () => {
        show("");
        expect(firstScreenShown(true)).toBe(false);
        show('<div data-row-index="0"></div>');
        expect(firstScreenShown(true)).toBe(true);
    });

    it("waits for the fades of the messages and the app", () => {
        const row = '<div data-row-index="0"></div>';
        show(row, "", "opacity: 0.4");
        expect(firstScreenShown(true)).toBe(false);
        show(row, "opacity: 0.9");
        expect(firstScreenShown(true)).toBe(false);
    });

    it("needs no message where no chat opens", () => {
        show("");
        expect(firstScreenShown(false)).toBe(true);
        show("", "opacity: 0.5");
        expect(firstScreenShown(false)).toBe(false);
    });

    it("waits for the splash to go", () => {
        show('<div data-row-index="0"></div>');
        document.body.insertAdjacentHTML(
            "beforeend",
            "<div data-splash></div>",
        );
        expect(firstScreenShown(true)).toBe(false);
        expect(firstScreenShown(false)).toBe(false);
    });
});

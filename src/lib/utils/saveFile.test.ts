import { afterEach, describe, expect, it, vi } from "vitest";
import { saveBlob } from "./saveFile";

describe("saveBlob", () => {
    const rawSvg =
        '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script><stop></stop></svg>';

    afterEach(() => {
        vi.restoreAllMocks();
        delete (window as { desktop?: unknown }).desktop;
    });

    it("saves exact SVG bytes via an inert application/octet-stream object URL while inferring .svg filename", async () => {
        let capturedBlob: Blob | null = null;
        const createObjectURL = vi
            .spyOn(URL, "createObjectURL")
            .mockImplementation((obj: Blob | MediaSource) => {
                capturedBlob = obj as Blob;
                return "blob:mock-svg";
            });
        vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});

        const originalCreateElement = document.createElement.bind(document);
        let clickedAnchor: HTMLAnchorElement | null = null;
        vi.spyOn(document, "createElement").mockImplementation(
            (tagName: string) => {
                const el = originalCreateElement(tagName);
                if (tagName.toLowerCase() === "a") {
                    clickedAnchor = el as HTMLAnchorElement;
                    vi.spyOn(el, "click").mockImplementation(() => {});
                }
                return el;
            },
        );

        await saveBlob(
            new Blob([rawSvg], { type: "image/svg+xml" }),
            "diagram",
            {
                mime: "image/svg+xml",
            },
        );

        expect(createObjectURL).toHaveBeenCalledTimes(1);
        expect(capturedBlob).not.toBeNull();
        expect(capturedBlob!.type).toBe("application/octet-stream");
        expect(await capturedBlob!.text()).toBe(rawSvg);
        expect(clickedAnchor).not.toBeNull();
        expect(clickedAnchor!.download).toBe("diagram.svg");
        expect(clickedAnchor!.href).toBe("blob:mock-svg");
    });

    it("saves exact bytes via quiet desktop saveToDownloads without creating an object URL", async () => {
        const saveToDownloads = vi.fn().mockResolvedValue(undefined);
        (window as { desktop?: unknown }).desktop = { saveToDownloads };
        const createObjectURL = vi.spyOn(URL, "createObjectURL");

        await saveBlob(
            new Blob([rawSvg], { type: "application/octet-stream" }),
            "diagram",
            { quiet: true, mime: "image/svg+xml" },
        );

        expect(createObjectURL).not.toHaveBeenCalled();
        expect(saveToDownloads).toHaveBeenCalledTimes(1);
        const [name, buf] = saveToDownloads.mock.calls[0] as [
            string,
            ArrayBuffer,
        ];
        expect(name).toBe("diagram.svg");
        expect(new TextDecoder().decode(buf)).toBe(rawSvg);
    });
});

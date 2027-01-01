import { describe, expect, it } from "vitest";
import { formatUpdateSize, updateAssetSize } from "./updateSize";

const asset = (name: string, size?: number) => ({
    name,
    size,
    browser_download_url: `https://github.com/az4521/Zam/releases/download/v1.2.3/${name}`,
});
const assets = [
    asset("Zam-1.2.3-arm64.dmg", 1),
    asset("zam-1.2.3.apk", 2),
    asset("Zam-1.2.3.AppImage", 3),
    asset("zam-bundle-1.2.3.zbundle", 4),
    asset("zam-bundle.json", 5),
    asset("Zam-Portable-1.2.3.exe", 6),
    asset("Zam-Setup-1.2.3.exe", 7),
    asset("Zam-Setup-1.2.3.exe.blockmap", 8),
];

describe("updateAssetSize", () => {
    it("takes the web bundle on every platform", () => {
        expect(updateAssetSize(assets, "bundle", "android")).toBe(4);
        expect(updateAssetSize(assets, "bundle", "linux-x64")).toBe(4);
    });

    it("takes the file each platform installs", () => {
        expect(updateAssetSize(assets, "shell", "android")).toBe(2);
        expect(updateAssetSize(assets, "shell", "win32-x64")).toBe(7);
        expect(updateAssetSize(assets, "shell", "darwin-arm64")).toBe(1);
    });

    it("says nothing when the size is not known", () => {
        expect(updateAssetSize(assets, "shell", "linux-x64")).toBeUndefined();
        expect(updateAssetSize([], "shell", "android")).toBeUndefined();
        expect(
            updateAssetSize([asset("a.zbundle")], "bundle", "android"),
        ).toBeUndefined();
    });
});

it("formats a size in whole megabytes", () => {
    expect(formatUpdateSize(40908478)).toBe("39 MB");
    expect(formatUpdateSize(1000)).toBe("1 MB");
});

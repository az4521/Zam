// Run with: node --test electron/clipboardImage.test.cjs

const test = require("node:test");
const assert = require("node:assert/strict");
const { clipboardImageEntries } = require("./clipboardImage.cjs");

const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 1, 2]);
const jpeg = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 3]);

test("a JPEG original goes next to the PNG, bytes unchanged", async () => {
    const e = clipboardImageEntries(png.buffer, jpeg, "win32");
    const key = 'electron application/osclipboard;format="JFIF"';
    assert.deepEqual(Object.keys(e), ["image/png", key]);
    assert.deepEqual(new Uint8Array(await e[key].arrayBuffer()), jpeg);
});

test("only a PNG without a real JPEG", () => {
    for (const other of [undefined, null, "x", png]) {
        assert.deepEqual(Object.keys(clipboardImageEntries(png, other)), [
            "image/png",
        ]);
    }
});

test("nothing without a real PNG", () => {
    for (const bad of [undefined, "x", jpeg, new ArrayBuffer(0)]) {
        assert.equal(clipboardImageEntries(bad, jpeg), null);
    }
});

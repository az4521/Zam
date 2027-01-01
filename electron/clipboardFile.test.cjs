// Run with: node --test electron/clipboardFile.test.cjs

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { fileURLToPath } = require("node:url");
const {
    clipboardFilesSupported,
    createClipboardFiles,
    jpegFileName,
} = require("./clipboardFile.cjs");

test("file names are safe and say JPEG", () => {
    assert.equal(jpegFileName("photo.jpg"), "photo.jpg");
    assert.equal(jpegFileName("Photo.JPEG"), "Photo.JPEG");
    assert.equal(jpegFileName("photo.png"), "photo.jpg");
    assert.equal(jpegFileName("evil.exe"), "evil.jpg");
    assert.equal(jpegFileName("..\\..\\a/b.jpg"), ".._.._a_b.jpg");
    assert.equal(jpegFileName(".."), "image.jpg");
    assert.equal(jpegFileName("con.jpg"), "image-con.jpg");
    for (const none of [undefined, "", "  ", 5])
        assert.equal(jpegFileName(none), "image.jpg");
    assert.ok(jpegFileName("x".repeat(500)).length < 120);
});

test("only where other apps can read the path", () => {
    assert.equal(clipboardFilesSupported("win32"), true);
    assert.equal(clipboardFilesSupported("darwin"), true);
    assert.equal(clipboardFilesSupported("linux"), false);
});

test("keeps one file, and none after closing", async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "zam-clip-test-"));
    try {
        const files = createClipboardFiles(root);
        const a = await files.create(Buffer.from([1, 2]), "a b#%.jpg");
        const aPath = fileURLToPath(a.url);
        assert.equal(path.basename(aPath), "a b#%.jpg");
        assert.deepEqual([...fs.readFileSync(aPath)], [1, 2]);
        files.commit(a);
        const b = await files.create(Buffer.from([3]), "b.jpg");
        // Still on the clipboard until the next write is done.
        assert.ok(fs.existsSync(aPath));
        files.commit(b);
        assert.ok(!fs.existsSync(aPath));
        assert.ok(fs.existsSync(fileURLToPath(b.url)));
        files.close();
        assert.deepEqual(fs.readdirSync(root), []);
        files.wipe();
        assert.ok(!fs.existsSync(root));
    } finally {
        fs.rmSync(root, { recursive: true, force: true });
    }
});

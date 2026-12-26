// The temporary file behind a copied JPEG. Chromium-based apps read only the
// PNG from the clipboard, but paste a copied file as it is, so on Windows and
// macOS the original also goes on as a file.
//
// It may be a decrypted picture from an encrypted room, so it lives in Zam's
// own data folder and only one is kept: the next copy, quitting Zam and
// starting Zam each delete it.
//
// Not on Linux: a Flatpak or Snap app cannot read the path, and would then
// paste nothing at all instead of the PNG.

const fs = require("node:fs");
const path = require("node:path");
const { randomUUID } = require("node:crypto");
const { pathToFileURL } = require("node:url");

function clipboardFilesSupported(platform = process.platform) {
    return platform === "win32" || platform === "darwin";
}

/** A name that is safe on every system and ends in .jpg or .jpeg. */
function jpegFileName(name) {
    let base = typeof name === "string" ? name : "";
    base = base
        // eslint-disable-next-line no-control-regex
        .replace(
            /[\\/:*?"<>|\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,
            "_",
        )
        .trim();
    const ext = /\.jpe?g$/i.exec(base)?.[0] ?? ".jpg";
    // Any other extension would be wrong for these bytes.
    base = base.replace(/\.[a-z0-9]{2,5}$/i, "");
    // Windows ignores trailing dots and spaces, and reserves device names.
    base = Array.from(base)
        .slice(0, 100)
        .join("")
        .replace(/[. ]+$/, "");
    if (!base || /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(base))
        base = `image${base ? `-${base}` : ""}`;
    return base + ext;
}

function createClipboardFiles(root) {
    let current = null;
    const remove = (dir) =>
        fs.rmSync(dir, { recursive: true, force: true, maxRetries: 2 });

    return {
        /** Write the bytes and return the file's URL. `commit` or `discard`
         *  it once the clipboard write is done. */
        async create(bytes, name) {
            const dir = path.join(root, randomUUID());
            await fs.promises.mkdir(dir, { recursive: true, mode: 0o700 });
            const file = path.join(dir, jpegFileName(name));
            try {
                await fs.promises.writeFile(file, bytes, { mode: 0o600 });
            } catch (err) {
                this.discard({ dir });
                throw err;
            }
            return { dir, url: pathToFileURL(file).href };
        },
        /** `made` (null for a copy without a file) is on the clipboard now:
         *  the one before it is not needed. */
        commit(made) {
            const old = current;
            current = made?.dir ?? null;
            if (old) this.discard({ dir: old });
        },
        discard(made) {
            try {
                remove(made.dir);
            } catch (err) {
                // In use by another app: the next start removes it.
                console.warn("Could not delete a copied image", err);
            }
        },
        /** Remove what an earlier run left behind (a crash). Only the running
         *  instance may call this. */
        wipe() {
            this.discard({ dir: root });
        },
        /** On quit: this process's own file only. */
        close() {
            this.commit(null);
        },
    };
}

module.exports = {
    clipboardFilesSupported,
    createClipboardFiles,
    jpegFileName,
};

// What Zam's "Copy image" puts on the OS clipboard. Kept apart from main.cjs so
// it can be tested without Electron.

/** Bytes that came over IPC as a Buffer, or null when they are not `magic`'s format. */
function imageBytes(data, magic) {
    let buf;
    if (data instanceof ArrayBuffer) buf = Buffer.from(data);
    else if (ArrayBuffer.isView(data))
        buf = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
    else return null;
    return magic.every((b, i) => buf[i] === b) ? buf : null;
}

const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47];
const JPEG_MAGIC = [0xff, 0xd8, 0xff];

/** The OS's own name for JPEG data on the clipboard. */
function jpegFormat(platform) {
    if (platform === "win32") return "JFIF";
    if (platform === "darwin") return "public.jpeg";
    return "image/jpeg";
}

/**
 * The ClipboardItem entries for a copied image, or null without a usable PNG.
 * PNG is the format every app takes; a JPEG original goes next to it with its
 * own bytes, for apps that take JPEG. It goes under the OS format name: Electron
 * 45 takes an "image/jpeg" entry too, but turns it into a bitmap, or drops it
 * when there is a PNG (measured on Windows).
 */
function clipboardImageEntries(png, jpeg, platform = process.platform) {
    const pngBytes = imageBytes(png, PNG_MAGIC);
    if (!pngBytes) return null;
    const entries = {
        "image/png": new Blob([pngBytes], { type: "image/png" }),
    };
    const jpegBytes = imageBytes(jpeg, JPEG_MAGIC);
    if (jpegBytes) {
        const format = jpegFormat(platform);
        entries[`electron application/osclipboard;format="${format}"`] =
            new Blob([jpegBytes]);
    }
    return entries;
}

/**
 * Put a copied image on `clipboard`: the entries above and, for a JPEG where
 * `files` is given (see clipboardFile.cjs), the original as a file, which is
 * what Chromium-based apps paste. False when there is no usable PNG.
 */
async function writeClipboardImage(
    { clipboard, ClipboardItem, files },
    { png, jpeg, name },
) {
    const entries = clipboardImageEntries(png, jpeg);
    if (!entries) return false;
    const bytes = files ? imageBytes(jpeg, JPEG_MAGIC) : null;
    let made = null;
    if (bytes) {
        try {
            made = await files.create(bytes, name);
        } catch (err) {
            // A full disk must not stop the plain copy.
            console.warn("Could not write the copied image to a file", err);
        }
    }
    if (made) entries["text/uri-list"] = `${made.url}\r\n`;
    try {
        await clipboard.write([new ClipboardItem(entries)]);
    } catch (err) {
        if (made) files.discard(made);
        throw err;
    }
    files?.commit(made);
    return true;
}

module.exports = { clipboardImageEntries, writeClipboardImage };

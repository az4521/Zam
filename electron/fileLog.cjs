// A small append-only log file for the main process and the updater. The
// packaged app has no console to read, so a failure in the background (an
// installer that did not run, a renderer that died) would otherwise leave no
// trace. Writes are synchronous on purpose: the lines must reach disk even when
// the process is about to die. The file is truncated once at start when it has
// grown past maxBytes, and rotated to <file>.old while running if it exceeds
// rotateBytes, so a crash loop can never fill disk or stall on giant appends.
const fs = require("fs");

const DEFAULT_MAX_BYTES = 1024 * 1024;
const DEFAULT_ROTATE_BYTES = 10 * 1024 * 1024;

function format(arg) {
    if (arg instanceof Error) return arg.stack || arg.message;
    if (typeof arg === "string") return arg;
    try {
        return JSON.stringify(arg);
    } catch {
        return String(arg);
    }
}

function createFileLog(
    file,
    { maxBytes = DEFAULT_MAX_BYTES, rotateBytes = DEFAULT_ROTATE_BYTES } = {},
) {
    let bytesWritten = 0;
    try {
        const size = fs.statSync(file).size;
        if (size > maxBytes) {
            fs.truncateSync(file, 0);
            bytesWritten = 0;
        } else {
            bytesWritten = size;
        }
    } catch {
        // No file yet: nothing to trim.
    }

    const rotate = () => {
        try {
            fs.renameSync(file, `${file}.old`);
            bytesWritten = 0;
            return;
        } catch {
            // Fall back to in-place truncation if rename fails (e.g. file locked).
        }
        try {
            fs.truncateSync(file, 0);
            bytesWritten = 0;
        } catch {
            // Unwritable: nothing more we can do.
        }
    };

    const write = (level, args) => {
        const text = args.map(format).join(" ");
        const line = `${new Date().toISOString()} ${level} ${text}\n`;
        const lineBytes = Buffer.byteLength(line, "utf8");
        if (bytesWritten > 0 && bytesWritten + lineBytes > rotateBytes) {
            rotate();
        }
        try {
            fs.appendFileSync(file, line);
            bytesWritten += lineBytes;
        } catch {
            // Unwritable (disk full, folder gone): there is nowhere else to say so.
        }
    };

    return {
        file,
        info: (...args) => write("info", args),
        warn: (...args) => write("warn", args),
        error: (...args) => write("error", args),
        // electron-updater's logger calls this for chatty detail; keep it out.
        debug: () => {},
    };
}

module.exports = { createFileLog, DEFAULT_MAX_BYTES, DEFAULT_ROTATE_BYTES };

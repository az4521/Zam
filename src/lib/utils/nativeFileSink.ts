// Writing a file into the phone's Downloads a block at a time, through the
// native FileTransfer plugin (android/.../FileTransferPlugin.java and
// ios/App/App/Plugins/FileTransferPlugin.swift). Used by direct file transfers
// (fileTransferSink.ts) and by attachment downloads (saveFile.ts, media.ts).
//
// The MediaSaver plugin takes a whole file as one base64 string, which costs
// several times the file's size in memory and kills the app on a large one.
import { registerPlugin } from "@capacitor/core";
import { BLOCK_SIZE, bytesToBase64 } from "$lib/utils/fileTransfer";

export class StorageFullError extends Error {}

interface FileTransferPlugin {
    open(options: {
        filename: string;
        mimeType: string;
        size: number;
    }): Promise<{ id: string }>;
    write(options: {
        id: string;
        position: number;
        data: string;
    }): Promise<void>;
    finish(options: { id: string }): Promise<void>;
    abort(options: { id: string }): Promise<void>;
    keepRunning(): Promise<void>;
    letStop(): Promise<void>;
}

export const FileTransfer = registerPlugin<FileTransferPlugin>("FileTransfer");

export interface NativeSink {
    write(position: number, data: Uint8Array<ArrayBuffer>): Promise<void>;
    /** Make the file visible to the user. */
    finish(): Promise<void>;
    /** Throw away what was written. */
    abort(): Promise<void>;
}

/** WebView's binary route to native code. Older WebViews don't have it. */
interface BlockChannel {
    postMessage(data: ArrayBuffer): void;
    onmessage: ((e: { data: string }) => void) | null;
}

const BLOCK_HEADER_BYTES = 4 + 8 + 36;

let nextBlockSequence = 0;
const blocksWaiting = new Map<
    number,
    { resolve: () => void; reject: (err: Error) => void }
>();

/** Writes over the binary channel, or null where there isn't one. Sends
 *  blocks without the Capacitor bridge's cost (FileTransferPlugin.java). The
 *  channel is one object however many transfers run, so replies are matched
 *  by sequence number across all of them. */
function blockWriter(
    id: string,
): ((position: number, data: Uint8Array) => Promise<void>) | null {
    const channel = (window as unknown as { zamFileBlocks?: BlockChannel })
        .zamFileBlocks;
    if (!channel) return null;
    channel.onmessage ??= (e) => {
        const [sequence, outcome] = e.data.split(":");
        const job = blocksWaiting.get(Number(sequence));
        blocksWaiting.delete(Number(sequence));
        if (outcome === "ok") job?.resolve();
        else job?.reject(Object.assign(new Error(outcome), { code: outcome }));
    };
    const idBytes = new TextEncoder().encode(id);
    return (position, data) =>
        new Promise((resolve, reject) => {
            const sequence = nextBlockSequence++;
            const frame = new Uint8Array(BLOCK_HEADER_BYTES + data.length);
            const view = new DataView(frame.buffer);
            view.setUint32(0, sequence);
            view.setBigUint64(4, BigInt(position));
            frame.set(idBytes, 12);
            frame.set(data, BLOCK_HEADER_BYTES);
            blocksWaiting.set(sequence, { resolve, reject });
            channel.postMessage(frame.buffer);
        });
}

/** Start a file in Downloads. `size` is for the free-space check; 0 when it is
 *  not known. Nothing shows in Downloads until `finish()`. */
export async function openNativeSink(
    name: string,
    mimeType: string,
    size: number,
): Promise<NativeSink> {
    let id: string;
    try {
        ({ id } = await FileTransfer.open({ filename: name, mimeType, size }));
    } catch (err) {
        if ((err as { code?: string }).code === "STORAGE_FULL")
            throw new StorageFullError();
        throw err;
    }
    const write =
        blockWriter(id) ??
        ((position, data) =>
            FileTransfer.write({ id, position, data: bytesToBase64(data) }));
    return {
        write,
        finish: () => FileTransfer.finish({ id }),
        abort: () => FileTransfer.abort({ id }).catch(() => {}),
    };
}

/**
 * Save everything `read` yields (null at the end) as one file in Downloads,
 * holding about one block in memory. A `read` that rejects discards the file,
 * so a source that verifies its bytes at the end can be saved as it arrives.
 */
export async function saveChunksNatively(
    read: () => Promise<Uint8Array | null>,
    name: string,
    mimeType: string,
    size: number,
): Promise<void> {
    const sink = await openNativeSink(name, mimeType, size);
    try {
        const block = new Uint8Array(BLOCK_SIZE);
        let filled = 0;
        let position = 0;
        const flush = async () => {
            if (filled === 0) return;
            await sink.write(position, block.subarray(0, filled));
            position += filled;
            filled = 0;
        };
        for (;;) {
            const chunk = await read();
            if (!chunk) break;
            for (let at = 0; at < chunk.length;) {
                const n = Math.min(BLOCK_SIZE - filled, chunk.length - at);
                block.set(chunk.subarray(at, at + n), filled);
                filled += n;
                at += n;
                if (filled === BLOCK_SIZE) await flush();
            }
        }
        await flush();
        await sink.finish();
    } catch (err) {
        await sink.abort();
        if ((err as { code?: string } | null)?.code === "STORAGE_FULL")
            throw new StorageFullError();
        throw err;
    }
}

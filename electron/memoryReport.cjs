// Settings > Debug memory report: where Chromium's memory goes, by process
// and allocator. It records a moment of the memory-infra trace category (what
// chrome://tracing's memory view reads), which breaks the GPU process down
// into textures, shared images, transfer buffers and so on, and the renderer
// into tile memory, image caches, V8 and the DOM. Task Manager only shows a
// total, which says nothing about what to fix.
//
// Since Electron 45 contentTracing only writes Perfetto protobuf (no JSON), so
// the few fields this needs are read straight off the wire format below.

const fs = require("fs");
const path = require("path");

// Allocators below this are noise in a report read by eye.
const MIN_BYTES = 512 * 1024;

// Field numbers from perfetto/protos/perfetto/trace/: Trace.packet = 1;
// TracePacket.track_descriptor = 60, .memory_tracker_snapshot = 73;
// TrackDescriptor.process = 3; ProcessDescriptor.pid = 1, .process_name = 6;
// MemoryTrackerSnapshot.process_memory_dumps = 3; ProcessSnapshot.pid = 1,
// .allocator_dumps = 2; MemoryNode.absolute_name = 2, .size_bytes = 4.
const F = {
    packet: 1,
    trackDescriptor: 60,
    memorySnapshot: 73,
    tdProcess: 3,
    pdPid: 1,
    pdName: 6,
    processDumps: 3,
    psPid: 1,
    psNodes: 2,
    nodeName: 2,
    nodeSize: 4,
};

/** Yield [field, value] for one protobuf message; varints as numbers. */
function* protoFields(bytes) {
    let p = 0;
    const varint = () => {
        let result = 0;
        let mul = 1;
        let b;
        do {
            if (p >= bytes.length) throw new Error("truncated varint");
            b = bytes[p++];
            result += (b & 0x7f) * mul;
            mul *= 128;
        } while (b & 0x80);
        return result;
    };
    while (p < bytes.length) {
        const key = varint();
        const field = Math.floor(key / 8);
        const type = key & 7;
        if (type === 0) yield [field, varint()];
        else if (type === 2) {
            const len = varint();
            if (p + len > bytes.length) throw new Error("truncated field");
            yield [field, bytes.subarray(p, p + len)];
            p += len;
        } else if (type === 1) p += 8;
        else if (type === 5) p += 4;
        else throw new Error(`unsupported wire type ${type}`);
    }
}

const utf8 = new TextDecoder();

/**
 * Turn a Perfetto memory-infra trace into, per process, its allocators down
 * to two levels (`gpu`, `gpu/shared_images`), largest first. A parent's size
 * includes its children's. Each process answers every periodic dump with its
 * own snapshot packet; the last one per process wins.
 */
function summarizeMemoryTrace(bytes) {
    const names = {};
    const latest = new Map();
    for (const [f, packet] of protoFields(bytes)) {
        if (f !== F.packet || typeof packet === "number") continue;
        for (const [g, value] of protoFields(packet)) {
            if (typeof value === "number") continue;
            if (g === F.trackDescriptor) {
                for (const [h, proc] of protoFields(value)) {
                    if (h !== F.tdProcess || typeof proc === "number") continue;
                    let pid;
                    let name;
                    for (const [i, v] of protoFields(proc)) {
                        if (i === F.pdPid) pid = v;
                        else if (i === F.pdName && typeof v !== "number") {
                            name = utf8.decode(v);
                        }
                    }
                    if (pid !== undefined && name) names[pid] = name;
                }
            } else if (g === F.memorySnapshot) {
                for (const [h, dump] of protoFields(value)) {
                    if (h !== F.processDumps || typeof dump === "number") {
                        continue;
                    }
                    let pid;
                    const allocators = {};
                    for (const [i, v] of protoFields(dump)) {
                        if (i === F.psPid) pid = v;
                        else if (i === F.psNodes && typeof v !== "number") {
                            let nodeName;
                            let size;
                            for (const [j, w] of protoFields(v)) {
                                if (j === F.nodeName && typeof w !== "number") {
                                    nodeName = utf8.decode(w);
                                } else if (j === F.nodeSize) size = w;
                            }
                            if (nodeName && size) allocators[nodeName] = size;
                        }
                    }
                    if (pid !== undefined) latest.set(pid, allocators);
                }
            }
        }
    }
    const processes = [];
    for (const [pid, allocators] of latest) {
        const rows = [];
        for (const [name, bytes] of Object.entries(allocators)) {
            if (name === "global" || name.startsWith("global/")) continue;
            if (name.split("/").length > 2) continue;
            if (bytes >= MIN_BYTES) rows.push([name, bytes]);
        }
        rows.sort((a, b) => b[1] - a[1]);
        processes.push({
            pid,
            name: names[pid] ?? `pid ${pid}`,
            allocators: rows,
        });
    }
    return processes;
}

/** Record ~1.5 s of memory-infra dumps and summarize the last one. */
async function recordMemoryReport(contentTracing, tmpDir) {
    await contentTracing.startRecording({
        included_categories: ["disabled-by-default-memory-infra"],
        excluded_categories: ["*"],
        memory_dump_config: {
            triggers: [{ mode: "detailed", periodic_interval_ms: 500 }],
        },
    });
    await new Promise((r) => setTimeout(r, 1500));
    const file = await contentTracing.stopRecording(
        path.join(tmpDir, `zam-memory-${process.pid}-${Date.now()}.pftrace`),
    );
    try {
        return summarizeMemoryTrace(await fs.promises.readFile(file));
    } finally {
        fs.promises.rm(file, { force: true }).catch(() => {});
    }
}

module.exports = { summarizeMemoryTrace, recordMemoryReport };

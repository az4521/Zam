// Screen-share audio on Linux without PipeWire's venmic (appAudio.cjs): real
// PulseAudio servers, and PipeWire ones where venmic can't load. Pure (no
// Electron, no processes), so it is unit-tested
// (src/lib/utils/pulseAudio.test.ts).
//
// PulseAudio can record one playing stream without touching where it goes
// (`parec --monitor-stream`), but not "everything except one app". So each
// wanted stream gets its own parec, and PcmMixer adds them up.

const RATE = 48000;
const CHANNELS = 2;
const PRIME_FRAMES = 1440; // 30 ms queued before a stream is heard
const MAX_FRAMES = 7200; // 150 ms: past this it is cut back to PRIME_FRAMES

/** The streams in `LC_ALL=C pactl list sink-inputs`:
 *  [{ index, driver, props }]. */
function parseSinkInputs(text) {
    const out = [];
    let cur = null;
    for (const line of String(text || "").split(/\r?\n/)) {
        const head = /^Sink Input #(\d+)\s*$/.exec(line);
        if (head) {
            cur = { index: Number(head[1]), driver: "", props: {} };
            out.push(cur);
            continue;
        }
        if (!cur) continue;
        const driver = /^\tDriver: (.*)$/.exec(line);
        if (driver) {
            cur.driver = driver[1].trim();
            continue;
        }
        const prop = /^\t\t([\w.-]+) = "(.*)"\s*$/.exec(line);
        if (prop) cur.props[prop[1]] = prop[2].replace(/\\(["\\])/g, "$1");
    }
    return out;
}

/** Zam's own streams: by name, or by pid and binary together. A pid alone
 *  isn't enough, since each Flatpak counts its own (see shareAudio.cjs). */
function isSelf(props, self) {
    if (self.names.has(props["application.name"])) return true;
    return (
        self.pids.has(Number(props["application.process.id"])) &&
        props["application.process.binary"] === self.binary
    );
}

/** Streams that play other streams again (loopbacks, equalizers): capturing
 *  them too would double the sound, and bring Zam's own back in. */
function isRepeater({ driver, props }) {
    return (
        driver.startsWith("module-") ||
        ["filter", "abstract"].includes(props["media.role"]) ||
        props["node.virtual"] === "true" ||
        props["application.id"] === "com.github.wwmm.easyeffects" ||
        /^easyeffects$/i.test(props["application.name"] || "")
    );
}

const NAME_KEYS = [
    "application.name",
    "application.process.binary",
    "media.name",
];

function nameOf(props) {
    const key = NAME_KEYS.find((k) => props[k]?.trim());
    return key ? { key, value: props[key] } : null;
}

/** The applications the picker lists, one entry each. */
function groupPulseApps(inputs, self) {
    const byId = new Map();
    for (const input of inputs) {
        if (isSelf(input.props, self) || isRepeater(input)) continue;
        const name = nameOf(input.props);
        if (!name) continue;
        const id = `pa:${name.key}:${name.value}`;
        if (byId.has(id)) continue;
        byId.set(id, {
            id,
            name: name.value.slice(0, 128),
            active: false,
            target: { mode: "pulse", app: name },
        });
    }
    return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/** The indexes of the streams a target covers; no app means all but Zam. */
function wantedInputs(inputs, target, self) {
    return inputs
        .filter((input) => {
            if (isSelf(input.props, self)) return false;
            if (!target.app) return !isRepeater(input);
            const name = nameOf(input.props);
            return (
                name?.key === target.app.key && name.value === target.app.value
            );
        })
        .map((input) => input.index);
}

/** Adds up interleaved float32 stereo streams that arrive in bursts. Each is
 *  queued a little before it is heard, and again after it runs dry. */
class PcmMixer {
    constructor() {
        this.sources = new Map();
    }

    add(id) {
        this.sources.set(id, {
            chunks: [],
            frames: 0,
            offset: 0, // samples of chunks[0] already played
            rest: null, // bytes of an unfinished frame
            playing: false,
        });
    }

    remove(id) {
        this.sources.delete(id);
    }

    /** Queue raw bytes, which may end in the middle of a frame. */
    push(id, chunk) {
        const s = this.sources.get(id);
        if (!s) return;
        const buf = s.rest ? Buffer.concat([s.rest, chunk]) : chunk;
        const bytes = CHANNELS * 4;
        const usable = buf.length - (buf.length % bytes);
        s.rest = usable < buf.length ? Buffer.from(buf.subarray(usable)) : null;
        if (!usable) return;
        const copy = new ArrayBuffer(usable); // 4-aligned, unlike a Buffer
        new Uint8Array(copy).set(buf.subarray(0, usable));
        s.chunks.push(new Float32Array(copy));
        s.frames += usable / bytes;
        if (s.frames > MAX_FRAMES) this.take(s, s.frames - PRIME_FRAMES, null);
    }

    /** Move frames off a queue, adding them to `out` when given. */
    take(s, frames, out) {
        let left = frames * CHANNELS;
        let at = 0;
        while (left > 0 && s.chunks.length) {
            const chunk = s.chunks[0];
            const n = Math.min(left, chunk.length - s.offset);
            if (out)
                for (let i = 0; i < n; i++) out[at + i] += chunk[s.offset + i];
            at += n;
            left -= n;
            s.offset += n;
            if (s.offset === chunk.length) {
                s.chunks.shift();
                s.offset = 0;
            }
        }
        s.frames -= frames;
    }

    /** The next `frames` of the mix; silence where there is nothing. */
    pull(frames) {
        const out = new Float32Array(frames * CHANNELS);
        for (const s of this.sources.values()) {
            if (!s.playing && s.frames >= PRIME_FRAMES) s.playing = true;
            if (!s.playing) continue;
            const n = Math.min(frames, s.frames);
            this.take(s, n, out);
            if (n < frames) s.playing = false;
        }
        for (let i = 0; i < out.length; i++)
            out[i] = Math.max(-1, Math.min(1, out[i]));
        return out;
    }
}

module.exports = {
    RATE,
    CHANNELS,
    parseSinkInputs,
    groupPulseApps,
    wantedInputs,
    PcmMixer,
};

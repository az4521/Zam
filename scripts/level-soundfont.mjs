/**
 * Evens out the loudness between the three unrelated banks a bank built by
 * build-soundfont.mjs is made from (Phoenix MT-32, microgm, GeneralUser GS),
 * which are mastered at different levels:
 *
 *   node scripts/level-soundfont.mjs [in.sf3] [out.sf3] [--dry-run]
 *
 * (both default to static/soundfonts/default.sf3; ffmpeg must be on PATH).
 *
 * Each melodic preset is played through spessasynth (the synth the app
 * renders MIDI with) at three pitches, velocity 100, dry, and its loudness is
 * the loudest 100 ms window of K-weighted power (BS.1770 weighting),
 * averaged over the notes. A short window reads every note at its peak, so a
 * note that fades (piano, mallets) is not taken for quieter than a held one.
 *
 * Each source bank is then turned down as a whole until its median preset
 * matches the quietest bank's median, so the balance between the presets of
 * one bank (a cello against a piano) stays as its author set it. Drum kits
 * move with their bank. The few presets still more than OUTLIER_DB over that
 * level are brought down to it. Flattening every preset to one level was
 * tried first: it pushed sustained instruments well under the piano and
 * moved real songs further from how they are meant to sound.
 *
 * Only preset attenuation changes: samples, instruments and every level
 * inside a preset (velocity layers, key splits, stereo pairs) stay as they
 * are, so nothing is re-encoded. Turning presets down only is enough because
 * the app normalizes each rendered song.
 *
 * The attenuation added is relative to the input, so run this once on a
 * fresh build: a second run measures the leveled bank and changes nothing.
 */
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import {
    InterpolationTypes,
    SoundBankLoader,
    SpessaSynthProcessor,
} from "spessasynth_core";
import { unpackOpusSample } from "../src/lib/utils/opusSample.ts";

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const [input = "static/soundfonts/default.sf3", output = input] = args.filter(
    (a) => !a.startsWith("--"),
);

const RATE = 48000;
const BLOCK = 128;
const NOTES = [48, 60, 72];
const VELOCITY = 100;
const HOLD_SECONDS = 1.2;
const RENDER_SECONDS = 1.6;
/** No preset is turned down by more than this. */
const MAX_CUT_DB = 24;
/** How far over the reference level a preset may stay after its bank's shift. */
const OUTLIER_DB = 4;
/** Generator 48, in centibels. */
const INITIAL_ATTENUATION = 48;
/**
 * spessasynth (like FluidSynth and the EMU hardware) applies 0.4 of a zone's
 * initial attenuation, so a cut of x dB needs x / 0.4 dB in the generator.
 * Checked by the second measurement at the end.
 */
const ATTENUATION_SCALE = 0.4;

// ---------------------------------------------------------------------------
// Decoding the bank's Opus samples (see src/lib/utils/opusSample.ts) with
// ffmpeg: the packets go back into an Ogg Opus stream.

const CRC_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
        let r = i << 24;
        for (let j = 0; j < 8; j++)
            r = r & 0x80000000 ? (r << 1) ^ 0x04c11db7 : r << 1;
        t[i] = r >>> 0;
    }
    return t;
})();

function oggPage(packet, granule, seq, flags) {
    const lacing = [];
    let left = packet.length;
    while (left >= 255) {
        lacing.push(255);
        left -= 255;
    }
    lacing.push(left);
    const page = new Uint8Array(27 + lacing.length + packet.length);
    const view = new DataView(page.buffer);
    page.set([0x4f, 0x67, 0x67, 0x53], 0);
    page[5] = flags;
    view.setBigInt64(6, BigInt(granule), true);
    view.setUint32(14, 1, true);
    view.setUint32(18, seq, true);
    page[26] = lacing.length;
    page.set(lacing, 27);
    page.set(packet, 27 + lacing.length);
    let crc = 0;
    for (const b of page)
        crc = ((crc << 8) ^ CRC_TABLE[(crc >>> 24) ^ b]) >>> 0;
    view.setUint32(22, crc, true);
    return page;
}

/** Samples (at 48 kHz) one Opus packet decodes to, from its TOC byte. */
function packetSamples(p) {
    if (p.length === 0) return 0;
    const config = p[0] >> 3;
    const frameMs =
        config < 12
            ? [10, 20, 40, 60][config & 3]
            : config < 16
              ? [10, 20][config & 1]
              : [2.5, 5, 10, 20][config & 3];
    const code = p[0] & 3;
    const frames = code === 0 ? 1 : code === 3 ? (p[1] ?? 0) & 0x3f : 2;
    return (frames * frameMs * RATE) / 1000;
}

function decodeOpus(raw) {
    const { preSkip, frames, packets } = unpackOpusSample(raw);
    const head = new Uint8Array(19);
    const hv = new DataView(head.buffer);
    head.set(new TextEncoder().encode("OpusHead"), 0);
    head[8] = 1;
    head[9] = 1;
    hv.setUint16(10, preSkip, true);
    hv.setUint32(12, RATE, true);
    const tags = new Uint8Array(16);
    tags.set(new TextEncoder().encode("OpusTags"), 0);
    const pages = [oggPage(head, 0, 0, 2), oggPage(tags, 0, 1, 0)];
    let granule = 0;
    packets.forEach((p, i) => {
        granule += packetSamples(p);
        const last = i === packets.length - 1;
        pages.push(
            oggPage(p, last ? preSkip + frames : granule, i + 2, last ? 4 : 0),
        );
    });
    const res = spawnSync(
        "ffmpeg",
        [
            "-v",
            "error",
            "-f",
            "ogg",
            "-i",
            "pipe:0",
            "-f",
            "f32le",
            "-ac",
            "1",
        ].concat(["-ar", String(RATE), "pipe:1"]),
        { input: Buffer.concat(pages), maxBuffer: 1 << 28 },
    );
    if (res.status !== 0) throw new Error(String(res.stderr));
    const pcm = new Float32Array(frames);
    const got = new Float32Array(
        res.stdout.buffer.slice(
            res.stdout.byteOffset,
            res.stdout.byteOffset + (res.stdout.byteLength & ~3),
        ),
    );
    pcm.set(got.subarray(0, frames));
    return pcm;
}

function loadBank(path) {
    const data = readFileSync(path);
    return SoundBankLoader.fromArrayBuffer(
        data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength),
    );
}

// ---------------------------------------------------------------------------
// Loudness.

/** RBJ biquad, applied in place. */
function biquad(x, b0, b1, b2, a1, a2) {
    let x1 = 0,
        x2 = 0,
        y1 = 0,
        y2 = 0;
    for (let i = 0; i < x.length; i++) {
        const y = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
        x2 = x1;
        x1 = x[i];
        y2 = y1;
        y1 = y;
        x[i] = y;
    }
}

/** BS.1770 K-weighting (48 kHz coefficients). */
function kWeight(x) {
    biquad(
        x,
        1.53512485958697,
        -2.69169618940638,
        1.19839281085285,
        -1.69065929318241,
        0.73248077421585,
    );
    biquad(x, 1, -2, 1, -1.99004745483398, 0.99007225036621);
}

/**
 * Loudest 100 ms window of K-weighted power across both channels, in dB. A
 * short window reads a note at its peak, so a note that fades (piano, mallets,
 * plucks) is not taken for quieter than a held one (strings, organ) as a
 * 400 ms window does, while a slow attack still reaches its peak in time.
 */
function shortTermMax(left, right) {
    kWeight(left);
    kWeight(right);
    const win = Math.round(0.1 * RATE);
    const hop = Math.round(0.01 * RATE);
    let best = 0;
    for (let s = 0; s + win <= left.length; s += hop) {
        let sum = 0;
        for (let i = s; i < s + win; i++)
            sum += left[i] * left[i] + right[i] * right[i];
        best = Math.max(best, sum / win);
    }
    return best > 0 ? 10 * Math.log10(best) : -Infinity;
}

async function measure(bank, presets) {
    const synth = new SpessaSynthProcessor(RATE, {
        maxBufferSize: BLOCK,
        eventsEnabled: false,
    });
    synth.setSystemParameter("interpolationType", InterpolationTypes.hermite);
    synth.soundBankManager.addSoundBank(bank, "main");
    await synth.processorInitialized;
    const frames = Math.round(RENDER_SECONDS * RATE);
    const holdFrames = Math.round(HOLD_SECONDS * RATE);
    const result = new Map();
    for (const p of presets) {
        let power = 0;
        let heard = 0;
        for (const note of NOTES) {
            synth.stopAllChannels(true);
            synth.controllerChange(0, 91, 0); // reverb
            synth.controllerChange(0, 93, 0); // chorus
            synth.controllerChange(0, 0, p.bankMSB);
            synth.controllerChange(0, 32, p.bankLSB);
            synth.programChange(0, p.program);
            const chosen = synth.midiChannels[0].preset;
            if (
                !chosen ||
                chosen.name !== p.name ||
                chosen.program !== p.program ||
                chosen.bankMSB !== p.bankMSB
            ) {
                throw new Error(
                    `${p.bankMSB}:${p.program} ${p.name} selected ` +
                        `${chosen?.name ?? "nothing"}`,
                );
            }
            const left = new Float32Array(frames);
            const right = new Float32Array(frames);
            synth.noteOn(0, note, VELOCITY);
            for (let i = 0; i < frames; i += BLOCK) {
                if (i <= holdFrames && i + BLOCK > holdFrames)
                    synth.noteOff(0, note);
                synth.process(left, right, i, Math.min(BLOCK, frames - i));
            }
            const db = shortTermMax(left, right);
            if (Number.isFinite(db)) {
                power += Math.pow(10, db / 10);
                heard++;
            }
        }
        result.set(p, heard ? 10 * Math.log10(power / heard) : -Infinity);
    }
    synth.soundBankManager.deleteSoundBank("main");
    synth.destroySynthProcessor();
    return result;
}

/** Which source bank a preset's sound comes from (build-soundfont.mjs tags imports). */
function sourceOf(p) {
    const name = p.zones[0]?.instrument?.name ?? "";
    if (/^m[0-9a-z]+ /.test(name)) return "microgm";
    if (/^g[0-9a-z]+ /.test(name)) return "GeneralUser";
    return "Phoenix";
}

// ---------------------------------------------------------------------------

/** One bank, with every Opus sample decoded so the synth can play it. */
async function decodedBank(path) {
    const bank = loadBank(path);
    for (const s of bank.samples) {
        if (!s.isCompressed) continue;
        const raw = s.getRawData(true);
        s.setAudioData(decodeOpus(raw), s.sampleRate);
    }
    return bank;
}

const presetKey = (p) =>
    `${p.isDrum ? "drum " : ""}${p.bankMSB}:${p.bankLSB}:${p.program}`;
const melodic = (bank) => bank.presets.filter((p) => !p.isDrum);
const median = (xs) => {
    const s = [...xs].sort((a, b) => a - b);
    return s[Math.floor(s.length / 2)];
};

function report(levels, label) {
    const bySource = new Map();
    for (const [p, db] of levels) {
        if (!Number.isFinite(db)) continue;
        const k = sourceOf(p);
        if (!bySource.has(k)) bySource.set(k, []);
        bySource.get(k).push(db);
    }
    console.log(label);
    for (const [k, xs] of bySource) {
        const s = [...xs].sort((a, b) => a - b);
        console.log(
            `  ${k.padEnd(12)} n=${String(s.length).padStart(3)}  ` +
                `min ${s[0].toFixed(1)}  median ${median(s).toFixed(1)}  ` +
                `max ${s[s.length - 1].toFixed(1)} dB`,
        );
    }
    const all = [...levels.values()].filter(Number.isFinite);
    const spread = (q) => {
        const s = [...all].sort((a, b) => a - b);
        return s[Math.floor(q * (s.length - 1))];
    };
    console.log(
        `  all          10th-90th percentile ${spread(0.1).toFixed(1)} .. ` +
            `${spread(0.9).toFixed(1)} dB`,
    );
}

const measured = await decodedBank(input);
const before = await measure(measured, melodic(measured));
report(before, "before");

// Each source bank is shifted as a whole so its median preset matches the
// quietest bank's median, which keeps the balance between the presets of one
// bank as its author set it. Then any preset still more than OUTLIER_DB over
// that level is brought down to it.
const bySource = new Map();
for (const [p, db] of before) {
    if (!Number.isFinite(db)) continue;
    const k = sourceOf(p);
    if (!bySource.has(k)) bySource.set(k, []);
    bySource.get(k).push(db);
}
const sourceMedian = new Map([...bySource].map(([k, xs]) => [k, median(xs)]));
const reference = Math.min(...sourceMedian.values());
for (const [k, m] of sourceMedian)
    console.log(`${k}: turned down ${(m - reference).toFixed(1)} dB`);
const ceiling = reference + OUTLIER_DB;

const cuts = new Map();
let clamped = 0;
for (const [p, db] of before) {
    if (!Number.isFinite(db)) continue;
    const shifted = db - (sourceMedian.get(sourceOf(p)) - reference);
    const extra = Math.max(0, shifted - ceiling);
    if (extra > 0) clamped++;
    const cut = Math.min(MAX_CUT_DB, db - shifted + extra);
    if (cut >= 0.5) cuts.set(presetKey(p), cut);
}
// Drum kits are not measured (a kit is many sounds), but they move with their
// bank's shift so they keep their place against its melodic presets.
for (const p of measured.presets.filter((x) => x.isDrum)) {
    const shift = (sourceMedian.get(sourceOf(p)) ?? reference) - reference;
    if (shift >= 0.5) cuts.set(presetKey(p), shift);
}
console.log(`${clamped} presets over ${OUTLIER_DB} dB above the reference`);

function applyCuts(bank) {
    let changed = 0;
    for (const p of bank.presets) {
        const cut = cuts.get(presetKey(p));
        if (!cut) continue;
        const cb = Math.round((cut * 10) / ATTENUATION_SCALE);
        // Preset zone generators add to the instrument's; a zone's own value
        // replaces the preset's global one, so every zone gets the sum.
        const global = p.globalZone.getGenerator(INITIAL_ATTENUATION, 0);
        for (const z of p.zones) {
            const own = z.getGenerator(INITIAL_ATTENUATION, global);
            z.setGenerator(INITIAL_ATTENUATION, own + cb, false);
        }
        changed++;
    }
    return changed;
}

applyCuts(measured);
const after = await measure(measured, melodic(measured));
report(after, "after");

if (!dryRun) {
    // A fresh copy, so the samples are written back exactly as they were.
    const bank = loadBank(input);
    const changed = applyCuts(bank);
    // CC BY asks for changes to be indicated; the build lists its own.
    const note =
        " Levels matched between the source banks by scripts/level-soundfont.mjs.";
    const comment = bank.soundBankInfo.comment ?? "";
    if (!comment.includes(note.trim()))
        bank.soundBankInfo.comment = comment + note;
    const out = bank.writeSF2({ software: "Zam level-soundfont.mjs" });
    writeFileSync(output, new Uint8Array(out));
    console.log(`${output}: ${changed} presets turned down`);
}

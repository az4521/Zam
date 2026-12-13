/**
 * Repairs a common MIDI export bug: when notes on one key follow each other
 * with no gap, some sequencers (Online Sequencer, for one) write the new
 * note's note-on before the previous note's note-off at the same tick. A
 * synth plays events in file order and a note-off stops every note on its
 * key, so it starts the new note and stops it at once: a repeated note comes
 * out as a blip (spessasynth stretches it to its 30 ms minimum, the
 * oscillator synth drops it), and a part of repeated notes turns to stutter
 * instead of playing on and re-attacking. Doubled notes (two copies of each
 * note, as stacked parts export) hit it on every note. Programs that import a
 * file as whole notes (DAWs such as LMMS) pair the events up first and never
 * see this.
 *
 * The repair pairs events up the same way. Within each tick, a note-off that
 * comes after a note-on for its key moves ahead of the tick's events when it
 * ends a note started earlier (as many as are still open), or when it would
 * end a note started on this tick while another copy started on this tick
 * plays on to a later note-off. In both cases the key is let go again later,
 * so nothing is left ringing. A lone zero-length note stays as written.
 */

/** A note event as the repair sees it. */
export interface NoteView {
    /** True for a note-on (velocity > 0), false for a note-off. */
    on: boolean;
    /** Channel and key together, e.g. channel * 128 + note. */
    key: number;
}

/**
 * A list the repair can reorder in place: only reads and index writes, so
 * spessasynth_core's track event lists (which hide push and splice) qualify.
 */
export interface ReorderableList<T> {
    readonly length: number;
    [index: number]: T;
}

/**
 * Reorders `events` (sorted by tick) in place and returns how many note-offs
 * were moved. `noteOf` maps an event to its note data, or null for anything
 * else (which keeps its place among the tick's other events).
 */
export function moveSameTickNoteOffs<T>(
    events: ReorderableList<T>,
    tickOf: (event: T) => number,
    noteOf: (event: T) => NoteView | null,
): number {
    const notes: (NoteView | null)[] = [];
    const ticks: number[] = [];
    for (let i = 0; i < events.length; i++) {
        notes.push(noteOf(events[i]));
        ticks.push(tickOf(events[i]));
    }

    // Every key's note events in order, to look past the current tick.
    const byKey = new Map<number, { tick: number; on: boolean }[]>();
    notes.forEach((n, i) => {
        if (!n) return;
        let list = byKey.get(n.key);
        if (!list) byKey.set(n.key, (list = []));
        list.push({ tick: ticks[i], on: n.on });
    });
    // The last tick each key is let go, so a moved note-off never leaves the
    // new note without an end.
    const lastOff = new Map<number, number>();
    notes.forEach((n, i) => {
        if (n && !n.on) lastOff.set(n.key, ticks[i]);
    });
    const cursor = new Map<number, number>();
    /** The key's first note event after `tick`, if any. */
    const nextAfter = (key: number, tick: number) => {
        const list = byKey.get(key)!;
        let c = cursor.get(key) ?? 0;
        while (c < list.length && list[c].tick <= tick) c++;
        cursor.set(key, c);
        return list[c];
    };

    /** Notes per key started before the current tick and not yet ended. */
    const open = new Map<number, number>();
    let moved = 0;
    let start = 0;
    while (start < events.length) {
        const tick = ticks[start];
        let end = start + 1;
        while (end < events.length && ticks[end] === tick) end++;

        const avail = new Map<number, number>();
        const onsHere = new Map<number, number>();
        const zeroHere = new Map<number, number>();
        for (let i = start; i < end; i++) {
            const n = notes[i];
            if (n?.on) onsHere.set(n.key, (onsHere.get(n.key) ?? 0) + 1);
        }

        const early: number[] = [];
        const seenOn = new Set<number>();
        for (let i = start; i < end; i++) {
            const n = notes[i];
            if (!n) continue;
            if (!avail.has(n.key)) avail.set(n.key, open.get(n.key) ?? 0);
            if (n.on) {
                seenOn.add(n.key);
                continue;
            }
            const left = avail.get(n.key)!;
            if (!seenOn.has(n.key)) {
                // Already ahead of the tick's note-ons: ends an older note.
                avail.set(n.key, Math.max(0, left - 1));
                continue;
            }
            const later = nextAfter(n.key, tick);
            if (left > 0) {
                // Ends a note started earlier; the new note needs a later end.
                if ((lastOff.get(n.key) ?? -Infinity) > tick) {
                    avail.set(n.key, left - 1);
                    early.push(i);
                }
                continue;
            }
            // Ends a note started on this tick. Move it only while another
            // copy from this tick plays on to a note-off that comes next.
            const zero = (zeroHere.get(n.key) ?? 0) + 1;
            if (onsHere.get(n.key)! > zero && later && !later.on) {
                zeroHere.set(n.key, zero);
                early.push(i);
            }
        }

        if (early.length > 0) {
            const earlySet = new Set(early);
            const order = [...early];
            for (let i = start; i < end; i++) {
                if (!earlySet.has(i)) order.push(i);
            }
            const groupEvents = order.map((i) => events[i]);
            const groupNotes = order.map((i) => notes[i]);
            for (let k = 0; k < order.length; k++) {
                events[start + k] = groupEvents[k];
                notes[start + k] = groupNotes[k];
            }
            moved += early.length;
        }

        // Written notes, paired first in first out.
        for (let i = start; i < end; i++) {
            const n = notes[i];
            if (!n) continue;
            const count = open.get(n.key) ?? 0;
            open.set(n.key, n.on ? count + 1 : Math.max(0, count - 1));
        }
        start = end;
    }
    return moved;
}

/** The parts of a spessasynth_core MIDI message the repair reads. */
interface RawMidiMessage {
    ticks: number;
    statusByte: number;
    data: ArrayLike<number>;
}

/**
 * The repair, per track, for a song parsed by spessasynth_core's BasicMIDI
 * (the sequencer plays each track's events in array order). Returns how many
 * note-offs were moved.
 */
export function fixMidiTrackNoteOrder(
    tracks: readonly { events: ReorderableList<RawMidiMessage> }[],
): number {
    let moved = 0;
    for (const track of tracks) {
        moved += moveSameTickNoteOffs(
            track.events,
            (e) => e.ticks,
            (e) => {
                const status = e.statusByte;
                if (status >= 0xf0) return null;
                const type = status & 0xf0;
                if (type !== 0x90 && type !== 0x80) return null;
                return {
                    on: type === 0x90 && e.data[1] > 0,
                    key: (status & 0x0f) * 128 + e.data[0],
                };
            },
        );
    }
    return moved;
}

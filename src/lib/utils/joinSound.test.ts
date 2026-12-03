import { describe, expect, it } from "vitest";
import {
    JOIN_SOUND_CHOICE_KEY,
    PendingJoinBlips,
    chosenJoinSound,
    chosenJoinSoundName,
    copiedSoundName,
    rememberHeardSound,
    withJoinSoundChoice,
    type HeardSound,
    type JoinBlipClock,
} from "./joinSound";
import { withSound, withoutSound } from "./soundboard";

const MXC = "mxc://example.org/abc";
const MXC2 = "mxc://example.org/def";

describe("join sound choice", () => {
    const pack = withSound(
        {},
        { name: "tada", mxcUrl: MXC, emoji: "🎉" },
        "My Sounds",
    );

    it("is unset by default", () => {
        expect(chosenJoinSoundName(pack)).toBeNull();
        expect(chosenJoinSound(pack)).toBeNull();
        expect(chosenJoinSound(undefined)).toBeNull();
    });

    it("resolves the chosen sound", () => {
        const content = withJoinSoundChoice(pack, "tada");
        expect(content[JOIN_SOUND_CHOICE_KEY]).toBe("tada");
        expect(chosenJoinSound(content)).toMatchObject({
            name: "tada",
            mxcUrl: MXC,
            emoji: "🎉",
        });
    });

    it("falls back to none when the sound was removed", () => {
        const content = withoutSound(withJoinSoundChoice(pack, "tada"), "tada");
        expect(chosenJoinSoundName(content)).toBe("tada");
        expect(chosenJoinSound(content)).toBeNull();
    });

    it("survives sound edits and clears", () => {
        const content = withSound(
            withJoinSoundChoice(pack, "tada"),
            { name: "boo", mxcUrl: MXC2 },
            "My Sounds",
        );
        expect(chosenJoinSoundName(content)).toBe("tada");
        const cleared = withJoinSoundChoice(content, null);
        expect(JOIN_SOUND_CHOICE_KEY in cleared).toBe(false);
        expect(Object.keys(cleared.sounds ?? {})).toEqual(["tada", "boo"]);
    });
});

describe("heard sounds", () => {
    const heard = (mxcUrl: string, at: number): HeardSound => ({
        mxcUrl,
        name: "x",
        userId: "@a:x",
        at,
    });

    it("keeps the newest first, deduplicated and capped", () => {
        let list: HeardSound[] = [];
        list = rememberHeardSound(list, heard(MXC, 1));
        list = rememberHeardSound(list, heard(MXC2, 2));
        list = rememberHeardSound(list, heard(MXC, 3));
        expect(list.map((s) => s.at)).toEqual([3, 2]);
        expect(rememberHeardSound(list, heard("mxc://e/z", 4), 2)).toHaveLength(
            2,
        );
    });

    it("cleans copied names", () => {
        expect(copiedSoundName("air horn!")).toBe("air_horn");
        expect(copiedSoundName("🎉")).toBe("sound");
    });
});

/** A clock the test moves by hand: timers fire in order as time passes. */
function fakeClock() {
    let now = 0;
    let nextId = 1;
    const timers = new Map<number, { at: number; run: () => void }>();
    const clock: JoinBlipClock = {
        now: () => now,
        setTimer(run, ms) {
            const id = nextId++;
            timers.set(id, { at: now + ms, run });
            return id;
        },
        clearTimer(handle) {
            timers.delete(handle as number);
        },
    };
    return {
        clock,
        advance(ms: number) {
            const target = now + ms;
            for (;;) {
                let next: { id: number; at: number; run: () => void } | null =
                    null;
                for (const [id, t] of timers) {
                    if (t.at <= target && (!next || t.at < next.at))
                        next = { id, at: t.at, run: t.run };
                }
                if (!next) break;
                timers.delete(next.id);
                now = next.at;
                next.run();
            }
            now = target;
        },
    };
}

function blips() {
    const fired: string[] = [];
    const timers = fakeClock();
    const pending = new PendingJoinBlips({
        clock: timers.clock,
        onBlip: (userId) => fired.push(userId),
    });
    return { pending, fired, advance: timers.advance };
}

describe("PendingJoinBlips", () => {
    it("cancels the blip when the joiner's join sound arrives", () => {
        const { pending, fired, advance } = blips();
        pending.joined("@a:x");
        expect(pending.play("@a:x", true, true)).toEqual({
            play: true,
            blip: false,
        });
        advance(10000);
        expect(fired).toEqual([]);
    });

    it("drops the play and blips when join sounds are off", () => {
        const { pending, fired, advance } = blips();
        pending.joined("@a:x");
        expect(pending.play("@a:x", false, true)).toEqual({
            play: false,
            blip: true,
        });
        advance(10000);
        expect(fired).toEqual([]);
    });

    it("drops the play silently when call sounds are off", () => {
        const { pending, fired, advance } = blips();
        pending.joined("@a:x");
        expect(pending.play("@a:x", false, false)).toEqual({
            play: false,
            blip: false,
        });
        advance(10000);
        expect(fired).toEqual([]);
    });

    it("plays a soundboard play from someone not joining as is", () => {
        const { pending, fired, advance } = blips();
        expect(pending.play("@a:x", true, true)).toEqual({
            play: true,
            blip: false,
        });
        advance(10000);
        expect(fired).toEqual([]);
    });

    it("blips 750 ms after the participant connects", () => {
        const { pending, fired, advance } = blips();
        pending.joined("@a:x");
        advance(100);
        pending.connected("@a:x");
        advance(749);
        expect(fired).toEqual([]);
        advance(1);
        expect(fired).toEqual(["@a:x"]);
        advance(10000);
        expect(fired).toEqual(["@a:x"]);
    });

    it("blips at the 4 s timeout when the participant never connects", () => {
        const { pending, fired, advance } = blips();
        pending.joined("@a:x");
        advance(3999);
        expect(fired).toEqual([]);
        advance(1);
        expect(fired).toEqual(["@a:x"]);
    });

    it("keeps the 4 s timeout when the connect comes late", () => {
        const { pending, fired, advance } = blips();
        pending.joined("@a:x");
        advance(3500);
        pending.connected("@a:x");
        advance(499);
        expect(fired).toEqual([]);
        advance(1);
        expect(fired).toEqual(["@a:x"]);
    });

    it("runs the 750 ms wait from a connect that came before the membership", () => {
        const { pending, fired, advance } = blips();
        pending.connected("@a:x");
        advance(100);
        pending.joined("@a:x");
        advance(649);
        expect(fired).toEqual([]);
        advance(1);
        expect(fired).toEqual(["@a:x"]);
    });

    it("drops a waiting blip silently when the joiner leaves", () => {
        const { pending, fired, advance } = blips();
        pending.joined("@a:x");
        pending.left("@a:x");
        expect(pending.isPending("@a:x")).toBe(false);
        advance(10000);
        expect(fired).toEqual([]);
    });

    it("waits once for a user on two devices", () => {
        const { pending, fired, advance } = blips();
        pending.joined("@a:x");
        pending.joined("@a:x");
        advance(4000);
        expect(fired).toEqual(["@a:x"]);
    });

    it("caps custom join sounds at three per window and blips the rest", () => {
        const { pending, fired, advance } = blips();
        for (const u of ["@a:x", "@b:x", "@c:x", "@d:x", "@e:x"])
            pending.joined(u);
        expect(pending.play("@a:x", true, true).play).toBe(true);
        expect(pending.play("@b:x", true, true).play).toBe(true);
        expect(pending.play("@c:x", true, true).play).toBe(true);
        expect(pending.play("@d:x", true, true)).toEqual({
            play: false,
            blip: true,
        });
        advance(2000);
        expect(pending.play("@e:x", true, true).play).toBe(true);
        expect(fired).toEqual([]);
    });

    it("forgets everything when the call ends", () => {
        const { pending, fired, advance } = blips();
        pending.connected("@a:x");
        pending.joined("@a:x");
        pending.joined("@b:x");
        pending.clear();
        advance(10000);
        expect(fired).toEqual([]);
        expect(pending.isPending("@b:x")).toBe(false);
    });
});

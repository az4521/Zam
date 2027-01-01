/**
 * navigator.vibrate for the iOS app. WebKit has no Vibration API, so the
 * native Haptics plugin (ios/App/App/Plugins/HapticsPlugin.swift) stands in.
 * The Taptic Engine plays taps of a fixed length, so a vibration's duration
 * picks how strong its tap is. Safari and the Home Screen app have no
 * counterpart and stay without.
 */
import { registerPlugin } from "@capacitor/core";
import { isIos } from "$lib/utils/mobileNative";

export type ImpactStyle = "light" | "medium" | "heavy";

interface HapticsPlugin {
    impact(options: { style: ImpactStyle }): Promise<void>;
}

/** The strength that stands in for a vibration of `ms`. */
export function impactStyle(ms: number): ImpactStyle {
    if (ms <= 15) return "light";
    return ms < 50 ? "medium" : "heavy";
}

/** When each vibration of a pattern (on, off, on, ...) starts, and its tap. */
export function patternTaps(
    pattern: readonly number[],
): { at: number; style: ImpactStyle }[] {
    const taps: { at: number; style: ImpactStyle }[] = [];
    let at = 0;
    pattern.forEach((ms, i) => {
        if (i % 2 === 0 && ms > 0) taps.push({ at, style: impactStyle(ms) });
        at += ms;
    });
    return taps;
}

/** Call once at startup. Does nothing outside the iOS app. */
export function installIosHaptics(): void {
    if (!isIos() || typeof navigator.vibrate === "function") return;
    const haptics = registerPlugin<HapticsPlugin>("Haptics");
    const tap = (style: ImpactStyle) => {
        haptics.impact({ style }).catch(() => {});
    };
    let timers: ReturnType<typeof setTimeout>[] = [];
    Object.defineProperty(navigator, "vibrate", {
        configurable: true,
        writable: true,
        value: function vibrate(pattern: number | number[]): boolean {
            const list = Array.isArray(pattern) ? pattern : [pattern];
            if (!list.every((ms) => Number.isFinite(ms) && ms >= 0))
                return false;
            // As in the standard, a new call replaces a running pattern, and
            // 0 or [] only stops it.
            timers.forEach(clearTimeout);
            timers = [];
            for (const { at, style } of patternTaps(list)) {
                if (at === 0) tap(style);
                else timers.push(setTimeout(() => tap(style), at));
            }
            return true;
        },
    });
}

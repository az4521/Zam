// Vertical centring of placeholder initials by measured ink, not font metrics.
//
// A line box centres the font's ascent and descent, so capitals sit off-centre
// by an amount that depends on the font (custom and pixel fonts often declare
// wrong vertical metrics, which `text-box` trim inherits). Instead, the app
// measures the UI font once with a canvas and sets `--zam-initials-shift` (in
// em) on the root. `.initials-glyph` (app.css) translates by that amount.

/** Largest shift accepted, in em. Anything beyond is a broken measurement. */
export const INITIALS_SHIFT_MAX_EM = 0.3;

/** The canvas metrics the calculation reads. A subset of TextMetrics. */
export interface InitialsMetricsContext {
    font: string;
    measureText(text: string): {
        fontBoundingBoxAscent?: number;
        fontBoundingBoxDescent?: number;
        actualBoundingBoxAscent?: number;
        actualBoundingBoxDescent?: number;
    };
}

/**
 * Pure arithmetic, given the four metrics in em (already divided by the probe
 * size). The glyph box is 1em tall (line-height 1), so the baseline sits at
 * `(1 - (A + D)) / 2 + A` from the top, and the ink of "H" is centred at
 * `baseline - (a - d) / 2`. The shift moves that ink centre onto 0.5em.
 * Returns 0 for any missing or non-finite metric, and clamps to +/- 0.3em.
 */
export function initialsShiftFromMetrics(m: {
    A: number;
    D: number;
    a: number;
    d: number;
}): number {
    const values = [m.A, m.D, m.a, m.d];
    if (values.some((v) => typeof v !== "number" || !Number.isFinite(v))) {
        return 0;
    }
    const baseline = (1 - (m.A + m.D)) / 2 + m.A;
    const inkCentre = baseline - (m.a - m.d) / 2;
    const shift = 0.5 - inkCentre;
    if (!Number.isFinite(shift)) return 0;
    return Math.min(
        INITIALS_SHIFT_MAX_EM,
        Math.max(-INITIALS_SHIFT_MAX_EM, shift),
    );
}

/**
 * Measure the initials shift for a CSS font-family list with a canvas context.
 * The probe is 100px, so the metrics divided by 100 are in em. Returns the
 * shift in em (0 when the engine does not report the metrics).
 */
export function measureInitialsShift(
    fontFamily: string,
    ctx: InitialsMetricsContext,
): number {
    const probe = 100;
    ctx.font = `${probe}px ${fontFamily}`;
    const m = ctx.measureText("H");
    return initialsShiftFromMetrics({
        A: (m.fontBoundingBoxAscent ?? NaN) / probe,
        D: (m.fontBoundingBoxDescent ?? NaN) / probe,
        a: (m.actualBoundingBoxAscent ?? NaN) / probe,
        d: (m.actualBoundingBoxDescent ?? NaN) / probe,
    });
}

const SHIFT_PROPERTY = "--zam-initials-shift";
const shiftByFamily = new Map<string, number>();
let probeCtx: CanvasRenderingContext2D | null | undefined;

/**
 * Measure the UI font (the family the body, and so every avatar, inherits)
 * and set `--zam-initials-shift` on the root. Cached per family string; the
 * cache is cleared whenever a font finishes loading, because a family measured
 * before its FontFace loaded used the fallback. DOM-guarded: a no-op outside
 * the browser or when no canvas is available.
 */
export function refreshInitialsShift(): void {
    if (typeof document === "undefined" || !document.body) return;
    const family = getComputedStyle(document.body).fontFamily;
    if (!family) return;
    let shift = shiftByFamily.get(family);
    if (shift === undefined) {
        if (probeCtx === undefined) {
            try {
                probeCtx =
                    document.createElement("canvas").getContext("2d") ?? null;
            } catch {
                probeCtx = null;
            }
        }
        if (!probeCtx) return;
        shift = measureInitialsShift(family, probeCtx);
        shiftByFamily.set(family, shift);
    }
    document.documentElement.style.setProperty(SHIFT_PROPERTY, `${shift}em`);
}

/**
 * Keep the shift current: measure now, after fonts settle, whenever a font
 * finishes loading, and whenever the root's inline style changes (the message
 * font sets --zam-font-family there). Returns the teardown.
 */
export function installInitialsShift(): () => void {
    if (typeof document === "undefined") return () => {};
    const onFontsChanged = () => {
        shiftByFamily.clear();
        refreshInitialsShift();
    };
    refreshInitialsShift();
    void document.fonts?.ready.then(() => refreshInitialsShift());
    document.fonts?.addEventListener?.("loadingdone", onFontsChanged);
    let lastFamily = "";
    const observer =
        typeof MutationObserver === "undefined"
            ? null
            : new MutationObserver(() => {
                  const family = getComputedStyle(document.body).fontFamily;
                  if (family === lastFamily) return;
                  lastFamily = family;
                  refreshInitialsShift();
              });
    observer?.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["style"],
    });
    return () => {
        observer?.disconnect();
        document.fonts?.removeEventListener?.("loadingdone", onFontsChanged);
    };
}

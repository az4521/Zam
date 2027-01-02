/**
 * Resolves once `img` can be painted without a gap. `load` fires when the bytes
 * are in, but a large picture is decoded only when it is first drawn, and until
 * then its box is empty. Whoever takes away the picture in front of it waits
 * for this.
 *
 * Never rejects, and never waits longer than `capMs`: a decode that fails or
 * hangs must not keep the stand-in up. Resolves at once where the engine has no
 * `decode()` (old WebViews).
 */
export async function whenDecoded(
    img: HTMLImageElement,
    capMs = 1000,
): Promise<void> {
    if (typeof img.decode !== "function") return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    await Promise.race([
        img.decode().catch(() => {}),
        new Promise<void>((resolve) => (timer = setTimeout(resolve, capMs))),
    ]);
    clearTimeout(timer);
}

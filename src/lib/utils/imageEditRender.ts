// Canvas side of the photo editor: decode an upright picture, draw the edit
// (turns, mirror, crop) at the output size, and encode it.

import { onIosDevice } from "./mobileNative";
import { imageMimeHint, isSvg } from "./attachmentMime";
import { decodeImage } from "./imageThumbnail";
import { isAnimatedJxl, isJxlBytes, maybeDecodeJxl } from "./jxl";
import { isHeifBytes } from "./heif";
import { isAnimatedImage } from "./tileImage";
import { outputSize, turnedSize, type ImageEdit } from "./imageEdit";

/** Header bytes read to decide animation and format. */
const SNIFF_BYTES = 256 * 1024;

/** Canvas area limits: iOS Safari fails well below the desktop limit. */
const AREA_CAP_IOS = 16_777_216;
const AREA_CAP_OTHER = 64_000_000;

type Affine = [number, number, number, number, number, number];

const ascii = (b: Uint8Array, at: number, s: string) =>
    at + s.length <= b.length &&
    [...s].every((c, i) => b[at + i] === c.charCodeAt(0));

/** MIME type of a header whose format the name and type did not settle. */
function sniffMime(head: Uint8Array): string | undefined {
    if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) {
        return "image/jpeg";
    }
    if (head[0] === 0x89 && ascii(head, 1, "PNG")) return "image/png";
    if (ascii(head, 0, "GIF8")) return "image/gif";
    if (ascii(head, 0, "RIFF") && ascii(head, 8, "WEBP")) return "image/webp";
    if (isJxlBytes(head)) return "image/jxl";
    if (isHeifBytes(head)) return "image/heif";
    if (ascii(head, 4, "ftyp") && ascii(head, 8, "avif")) return "image/avif";
    return undefined;
}

/**
 * Whether the editor can open `file` and write it back as a still image:
 * false for video, SVG, non-images, and animated pictures (a canvas copy
 * would keep only the first frame). Cheap: reads only the header, except
 * that JPEG XL is read through its decoder. Never throws.
 */
export async function canEditImage(file: File): Promise<boolean> {
    try {
        const declared = (file.type ?? "").trim().toLowerCase();
        if (
            declared &&
            !declared.startsWith("image/") &&
            declared !== "application/octet-stream"
        ) {
            return false;
        }
        if (isSvg(file.type, file.name)) return false;
        const head = new Uint8Array(
            await file.slice(0, SNIFF_BYTES).arrayBuffer(),
        );
        const mime = imageMimeHint(file.type, file.name) ?? sniffMime(head);
        if (!mime || !mime.startsWith("image/")) return false;
        // JXL first: isAnimatedImage answers true for every JPEG XL.
        if (mime === "image/jxl" || isJxlBytes(head)) {
            return !(await isAnimatedJxl(file));
        }
        return !isAnimatedImage(head);
    } catch {
        return false;
    }
}

/**
 * The whole picture, upright. Falls back to a JPEG XL transcode when the
 * engine cannot draw the file itself. Throws when it cannot be decoded. The
 * caller closes the bitmap.
 */
export async function decodeForEdit(file: File): Promise<ImageBitmap> {
    const direct = await decodeImage(file).catch(() => null);
    if (direct) return direct;
    const png = await maybeDecodeJxl(file);
    if (png) {
        const bitmap = await createImageBitmap(png, {
            imageOrientation: "from-image",
        });
        return bitmap;
    }
    throw new Error("Image cannot be decoded");
}

/** a * x + c * y + e, b * x + d * y + f, as in CanvasRenderingContext2D. */
function mul(m: Affine, n: Affine): Affine {
    // m after n: apply n first.
    const [a1, b1, c1, d1, e1, f1] = m;
    const [a2, b2, c2, d2, e2, f2] = n;
    return [
        a1 * a2 + c1 * b2,
        b1 * a2 + d1 * b2,
        a1 * c2 + c1 * d2,
        b1 * c2 + d1 * d2,
        a1 * e2 + c1 * f2 + e1,
        b1 * e2 + d1 * f2 + f1,
    ];
}

/** Source pixels to turned (visible, uncropped) pixels. */
function rotationMatrix(turns: number, sw: number, sh: number): Affine {
    switch (turns) {
        case 1:
            return [0, 1, -1, 0, sh, 0];
        case 2:
            return [-1, 0, 0, -1, sw, sh];
        case 3:
            return [0, -1, 1, 0, 0, sw];
        default:
            return [1, 0, 0, 1, 0, 0];
    }
}

/**
 * Paint the whole picture as the user sees it (turned and mirrored, no crop),
 * scaled to fill `size` pixels of `ctx` from its origin. Resets the transform.
 */
export function paintVisible(
    ctx: CanvasRenderingContext2D,
    source: CanvasImageSource,
    sw: number,
    sh: number,
    turns: number,
    flip: boolean,
    size: { width: number; height: number },
): void {
    const turned = turnedSize(sw, sh, turns);
    const scale: Affine = [
        size.width / turned.width,
        0,
        0,
        size.height / turned.height,
        0,
        0,
    ];
    const flipM: Affine = flip
        ? [-1, 0, 0, 1, turned.width, 0]
        : [1, 0, 0, 1, 0, 0];
    const [a, b, c, d, e, f] = mul(
        scale,
        mul(flipM, rotationMatrix(turns, sw, sh)),
    );
    ctx.setTransform(a, b, c, d, e, f);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(source, 0, 0);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
}

function makeCanvas(w: number, h: number): HTMLCanvasElement {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    return canvas;
}

function releaseCanvas(canvas: HTMLCanvasElement): void {
    canvas.width = 0;
    canvas.height = 0;
}

/**
 * Draw the edited picture at `size` pixels. The source is shrunk by halves
 * first while the total shrink is more than 2x, so the final step is never
 * a large jump. Intermediate canvases are released.
 */
function drawEdit(
    bitmap: ImageBitmap,
    edit: ImageEdit,
    size: { width: number; height: number },
    white: boolean,
): HTMLCanvasElement {
    const sw = bitmap.width;
    const sh = bitmap.height;
    const turned = turnedSize(sw, sh, edit.turns);
    const tw = turned.width;
    const th = turned.height;
    const c = edit.crop;
    const cx = c.x * tw;
    const cy = c.y * th;
    const cw = Math.max(1e-9, c.width * tw);
    const ch = Math.max(1e-9, c.height * th);

    // Source-to-output scale on each axis.
    const fx = size.width / cw;
    const fy = size.height / ch;
    // Overall shrink, the smaller axis: the one that steps down by halves.
    const shrink = Math.min(fx, fy);

    let src: CanvasImageSource = bitmap;
    let qx = 1;
    let qy = 1;
    const owned: HTMLCanvasElement[] = [];
    let curW = sw;
    let curH = sh;
    let total = shrink;
    while (total < 0.5 && curW > 1 && curH > 1) {
        const nw = Math.max(1, Math.round(curW / 2));
        const nh = Math.max(1, Math.round(curH / 2));
        const step = makeCanvas(nw, nh);
        const sctx = step.getContext("2d");
        if (!sctx) throw new Error("Canvas unavailable");
        sctx.imageSmoothingEnabled = true;
        sctx.imageSmoothingQuality = "high";
        sctx.drawImage(src, 0, 0, nw, nh);
        qx *= nw / curW;
        qy *= nh / curH;
        curW = nw;
        curH = nh;
        total *= 2;
        src = step;
        owned.push(step);
    }

    // Source pixel (of the original) -> intermediate pixel -> output pixel.
    const rot = rotationMatrix(edit.turns, sw, sh);
    const flipM: Affine = edit.flip ? [-1, 0, 0, 1, tw, 0] : [1, 0, 0, 1, 0, 0];
    const toOut: Affine = [fx, 0, 0, fy, -cx * fx, -cy * fy];
    // Intermediate pixels to source pixels: divide by the step scale.
    const fromStep: Affine = [1 / qx, 0, 0, 1 / qy, 0, 0];
    const transform = mul(mul(toOut, mul(flipM, rot)), fromStep);

    const out = makeCanvas(size.width, size.height);
    const ctx = out.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable");
    if (white) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, size.width, size.height);
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.setTransform(...transform);
    ctx.drawImage(src, 0, 0);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    for (const canvas of owned) releaseCanvas(canvas);
    return out;
}

/**
 * Render the edited picture as a file of `opts.type`. The returned blob's
 * type is the truth: a browser that cannot encode WebP returns PNG. Throws if
 * encoding fails.
 */
export async function renderEdit(
    bitmap: ImageBitmap,
    edit: ImageEdit,
    opts: {
        type: "image/jpeg" | "image/png" | "image/webp";
        maxSide?: number;
        quality?: number;
    },
): Promise<Blob> {
    const cap = onIosDevice() ? AREA_CAP_IOS : AREA_CAP_OTHER;
    const size = outputSize(
        bitmap.width,
        bitmap.height,
        edit,
        opts.maxSide,
        cap,
    );
    const canvas = drawEdit(bitmap, edit, size, opts.type === "image/jpeg");
    try {
        const blob = await new Promise<Blob | null>((resolve) =>
            canvas.toBlob(resolve, opts.type, opts.quality ?? 0.92),
        );
        if (!blob) throw new Error("Image encoding failed");
        return blob;
    } finally {
        releaseCanvas(canvas);
    }
}

/** The format an edited file is written in: PNG stays PNG, JPEG and HEIC
 *  become JPEG, everything else becomes WebP. */
export function editedType(
    file: File,
): "image/jpeg" | "image/png" | "image/webp" {
    const mime = (file.type ?? "").trim().toLowerCase();
    if (mime === "image/png") return "image/png";
    if (
        mime === "image/jpeg" ||
        mime === "image/jpg" ||
        mime === "image/heic" ||
        mime === "image/heif"
    ) {
        return "image/jpeg";
    }
    if (!mime) {
        if (/\.png$/i.test(file.name)) return "image/png";
        if (/\.(jpe?g|heic|heif)$/i.test(file.name)) return "image/jpeg";
    }
    return "image/webp";
}

const EXT_FOR_TYPE: Record<string, string[]> = {
    "image/jpeg": ["jpg", "jpeg"],
    "image/png": ["png"],
    "image/webp": ["webp"],
};
const CANONICAL_EXT: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
};
const SPOILER_PREFIX = "SPOILER_";

/**
 * `name` with its extension matched to `blobType`. An extension that already
 * fits is kept (jpg and jpeg both fit JPEG). A SPOILER_ prefix is kept.
 */
export function editedFileName(name: string, blobType: string): string {
    const spoiler = name.startsWith(SPOILER_PREFIX);
    const bare = spoiler ? name.slice(SPOILER_PREFIX.length) : name;
    const ext = CANONICAL_EXT[blobType] ?? "webp";
    const allowed = EXT_FOR_TYPE[blobType] ?? [ext];
    const dot = bare.lastIndexOf(".");
    const hasExt = dot > 0 && dot < bare.length - 1;
    let base: string;
    if (hasExt) {
        const current = bare.slice(dot + 1).toLowerCase();
        if (allowed.includes(current)) return spoiler ? name : bare;
        base = bare.slice(0, dot);
    } else {
        base = bare.endsWith(".") ? bare.slice(0, -1) : bare;
    }
    if (!base) base = "image";
    const out = `${base}.${ext}`;
    return spoiler ? SPOILER_PREFIX + out : out;
}

/**
 * The edited picture as a `File`. The name keeps its prefix and gets the
 * extension of the encoded type.
 */
export async function renderEditedFile(
    file: File,
    bitmap: ImageBitmap,
    edit: ImageEdit,
    name: string = file.name,
    opts?: {
        type?: "image/jpeg" | "image/png" | "image/webp";
        maxSide?: number;
    },
): Promise<File> {
    const blob = await renderEdit(bitmap, edit, {
        type: opts?.type ?? editedType(file),
        maxSide: opts?.maxSide,
    });
    return new File([blob], editedFileName(name, blob.type), {
        type: blob.type,
        lastModified: Date.now(),
    });
}

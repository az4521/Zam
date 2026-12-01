// Lossless JSON encoding of the values and keys IndexedDB stores.
//
// The native vault keeps text only (SQLite TEXT), so every IndexedDB record
// key and value is turned into JSON here. Plain JSON cannot carry undefined,
// NaN, -0, bigint, binary or Map/Set, so those become tagged objects of the
// form {"$zt": "<tag>", ...}. A real plain object that itself has a "$zt" key
// is wrapped as {"$zt": "obj", "v": {...}} so decoding stays unambiguous.

const TAG = "$zt";
const VIEW_TAGS = new Set([
    "Int8Array",
    "Uint8Array",
    "Uint8ClampedArray",
    "Int16Array",
    "Uint16Array",
    "Int32Array",
    "Uint32Array",
    "Float32Array",
    "Float64Array",
    "BigInt64Array",
    "BigUint64Array",
]);

type ViewCtor = new (buffer: ArrayBuffer) => ArrayBufferView;
const VIEW_CTORS: Record<string, ViewCtor> = {
    Int8Array,
    Uint8Array,
    Uint8ClampedArray,
    Int16Array,
    Uint16Array,
    Int32Array,
    Uint32Array,
    Float32Array,
    Float64Array,
    BigInt64Array,
    BigUint64Array,
};

/** Encode a structured-clone value (or IDB key) as a JSON string. */
export function encodeIdbValue(value: unknown): string {
    return JSON.stringify(encodeNode(value));
}

/** Inverse of encodeIdbValue. Throws on text this module did not produce. */
export function decodeIdbValue(text: string): unknown {
    return decodeNode(JSON.parse(text));
}

function encodeNode(v: unknown): unknown {
    switch (typeof v) {
        case "undefined":
            return { [TAG]: "undefined" };
        case "boolean":
        case "string":
            return v;
        case "number":
            return encodeNumber(v);
        case "bigint":
            return { [TAG]: "BigInt", v: v.toString() };
        case "object":
            if (v === null) return null;
            return encodeObject(v);
        default:
            throw new Error(
                `idbValueCodec: unsupported value type ${typeof v}`,
            );
    }
}

function encodeNumber(n: number): unknown {
    // JSON.stringify turns NaN and Infinity into null and -0 into 0, so all
    // four need explicit tags to survive the round trip.
    if (Number.isNaN(n)) return { [TAG]: "NaN" };
    if (n === Infinity) return { [TAG]: "Infinity" };
    if (n === -Infinity) return { [TAG]: "-Infinity" };
    if (n === 0 && 1 / n < 0) return { [TAG]: "-0" };
    return n;
}

function encodeObject(o: object): unknown {
    if (Array.isArray(o)) {
        // Holes read back as undefined through o[i]; the spec allows that.
        const out: unknown[] = new Array(o.length);
        for (let i = 0; i < o.length; i++) out[i] = encodeNode(o[i]);
        return out;
    }
    // Object.prototype.toString works across realms, unlike instanceof.
    const kind = Object.prototype.toString.call(o);
    if (kind === "[object Date]") {
        return {
            [TAG]: "Date",
            t: encodeNumber((o as Date).getTime()),
        };
    }
    if (kind === "[object Map]") {
        const e: unknown[] = [];
        (o as Map<unknown, unknown>).forEach((val, key) => {
            e.push([encodeNode(key), encodeNode(val)]);
        });
        return { [TAG]: "Map", e };
    }
    if (kind === "[object Set]") {
        const e: unknown[] = [];
        (o as Set<unknown>).forEach((item) => {
            e.push(encodeNode(item));
        });
        return { [TAG]: "Set", e };
    }
    if (kind === "[object ArrayBuffer]") {
        return {
            [TAG]: "ArrayBuffer",
            b: bytesToBase64(new Uint8Array(o as ArrayBuffer)),
        };
    }
    if (kind === "[object DataView]") {
        const view = o as DataView;
        // Copy only the viewed window: the backing buffer may be larger.
        return {
            [TAG]: "DataView",
            b: bytesToBase64(
                new Uint8Array(view.buffer, view.byteOffset, view.byteLength),
            ),
        };
    }
    const typedName = kind.slice(8, -1);
    if (VIEW_TAGS.has(typedName)) {
        const view = o as ArrayBufferView;
        return {
            [TAG]: typedName,
            b: bytesToBase64(
                new Uint8Array(view.buffer, view.byteOffset, view.byteLength),
            ),
        };
    }
    if (!isPlainObject(o)) {
        throw new Error(
            `idbValueCodec: unsupported object type ${kind} (class instances, Blob and File cannot be encoded)`,
        );
    }
    const entries: Record<string, unknown> = {};
    for (const key of Object.keys(o)) {
        setOwn(entries, key, encodeNode((o as Record<string, unknown>)[key]));
    }
    if (Object.prototype.hasOwnProperty.call(o, TAG)) {
        return { [TAG]: "obj", v: entries };
    }
    return entries;
}

function isPlainObject(o: object): boolean {
    const proto = Object.getPrototypeOf(o);
    // A null prototype, or the Object.prototype of any realm (its own
    // prototype is null). A class instance's prototype chain is longer.
    return proto === null || Object.getPrototypeOf(proto) === null;
}

function decodeNode(node: unknown): unknown {
    if (node === null || typeof node !== "object") return node;
    if (Array.isArray(node)) return node.map(decodeNode);
    const obj = node as Record<string, unknown>;
    if (!Object.prototype.hasOwnProperty.call(obj, TAG)) {
        return decodePlain(obj);
    }
    switch (obj[TAG]) {
        case "undefined":
            return undefined;
        case "NaN":
            return NaN;
        case "Infinity":
            return Infinity;
        case "-Infinity":
            return -Infinity;
        case "-0":
            return -0;
        case "BigInt":
            return BigInt(obj.v as string);
        case "Date":
            return new Date(decodeNode(obj.t) as number);
        case "Map": {
            const map = new Map<unknown, unknown>();
            for (const pair of obj.e as unknown[][]) {
                map.set(decodeNode(pair[0]), decodeNode(pair[1]));
            }
            return map;
        }
        case "Set": {
            const set = new Set<unknown>();
            for (const item of obj.e as unknown[]) {
                set.add(decodeNode(item));
            }
            return set;
        }
        case "ArrayBuffer":
            return base64ToBytes(obj.b as string).buffer;
        case "DataView":
            return new DataView(base64ToBytes(obj.b as string).buffer);
        case "obj":
            // The escaped entries are a raw key/value map, not a tagged node.
            return decodePlain(obj.v as Record<string, unknown>);
        default: {
            const name = obj[TAG];
            if (typeof name === "string" && VIEW_TAGS.has(name)) {
                const bytes = base64ToBytes(obj.b as string);
                return new VIEW_CTORS[name](bytes.buffer as ArrayBuffer);
            }
            throw new Error(`idbValueCodec: unknown tag ${String(name)}`);
        }
    }
}

function decodePlain(obj: Record<string, unknown>): Record<string, unknown> {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(obj)) {
        setOwn(out, key, decodeNode(obj[key]));
    }
    return out;
}

// A plain assignment of "__proto__" would replace the prototype instead of
// creating a key, so define the property explicitly.
function setOwn(target: object, key: string, value: unknown): void {
    Object.defineProperty(target, key, {
        value,
        enumerable: true,
        writable: true,
        configurable: true,
    });
}

// Chunked so a multi-MB buffer does not overflow the argument limit of
// String.fromCharCode.apply.
const BASE64_CHUNK = 0x8000;

function bytesToBase64(bytes: Uint8Array): string {
    let binary = "";
    for (let i = 0; i < bytes.length; i += BASE64_CHUNK) {
        const chunk = bytes.subarray(i, i + BASE64_CHUNK);
        binary += String.fromCharCode.apply(null, chunk as unknown as number[]);
    }
    return btoa(binary);
}

function base64ToBytes(text: string): Uint8Array {
    const binary = atob(text);
    // A fresh array owns its buffer exactly, so .buffer is safe to hand to
    // the typed-array constructors.
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
}

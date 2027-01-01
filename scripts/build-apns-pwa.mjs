/**
 * Bundle the iOS Companion Push PWA (apns-pwa/) into apns-pwa/dist/:
 *
 *   app.js                       - browser app (install gate, auth, 4S/SAS verification, Web Push)
 *   sw-crypto.js                 - classic script defining self.apnsPwaCrypto for sw.js
 *   matrix_sdk_crypto_wasm_bg.wasm - shared rust-crypto WASM binary
 *   index.html, style.css, sw.js, manifest.json, icons
 */
import { copyFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const pwaDir = join(root, "apns-pwa");
const outDir = join(pwaDir, "dist");
mkdirSync(outDir, { recursive: true });

const wasmSrcPath = join(
    root,
    "node_modules/@matrix-org/matrix-sdk-crypto-wasm/pkg/matrix_sdk_crypto_wasm_bg.wasm",
);
const bindingsPath = join(
    root,
    "node_modules/@matrix-org/matrix-sdk-crypto-wasm/pkg/matrix_sdk_crypto_wasm_bg.js",
);
const wasmCachePath = join(root, "src/lib/utils/pushWasmCache.ts");

// Replace @matrix-org/matrix-sdk-crypto-wasm's default entrypoint with a
// CacheStorage-backed, retryable loader (matches build-push-decrypt.mjs).
const cryptoWasmCachePlugin = {
    name: "zam-crypto-wasm-cache",
    setup(buildApi) {
        buildApi.onResolve(
            { filter: /^@matrix-org\/matrix-sdk-crypto-wasm$/ },
            () => ({
                path: "zam-crypto-wasm-entry",
                namespace: "zam-crypto-wasm",
            }),
        );
        buildApi.onLoad(
            { filter: /^zam-crypto-wasm-entry$/, namespace: "zam-crypto-wasm" },
            () => ({
                resolveDir: root,
                loader: "js",
                contents: `
import * as bindings from ${JSON.stringify(bindingsPath)};
import { fetchCryptoWasm } from ${JSON.stringify(wasmCachePath)};

bindings.__wbg_set_wasm(
    new Proxy(
        {},
        {
            get() {
                throw new Error(
                    "@matrix-org/matrix-sdk-crypto-wasm was used before it was initialized. Call \`initAsync\` first.",
                );
            },
        },
    ),
);

let loaded = false;
let modPromise = null;

async function loadModuleAsync(url) {
    const res = await fetchCryptoWasm(url);
    const imports = { "./matrix_sdk_crypto_wasm_bg.js": bindings };
    let instance;
    if (typeof WebAssembly.instantiateStreaming === "function") {
        const fallback = res.clone();
        try {
            ({ instance } = await WebAssembly.instantiateStreaming(res, imports));
        } catch {
            const bytes = await fallback.arrayBuffer();
            ({ instance } = await WebAssembly.instantiate(bytes, imports));
        }
    } else {
        const bytes = await res.arrayBuffer();
        ({ instance } = await WebAssembly.instantiate(bytes, imports));
    }
    bindings.__wbg_set_wasm(instance.exports);
    instance.exports.__wbindgen_start();
    loaded = true;
}

export async function initAsync(url) {
    if (loaded) return;
    if (!modPromise) {
        modPromise = loadModuleAsync(url).catch((err) => {
            modPromise = null;
            throw err;
        });
    }
    await modPromise;
}

export * from ${JSON.stringify(bindingsPath)};
`,
            }),
        );
    },
};

await Promise.all([
    build({
        entryPoints: [join(pwaDir, "src/app.ts")],
        outfile: join(outDir, "app.js"),
        bundle: true,
        format: "iife",
        platform: "browser",
        target: "es2020",
        minify: true,
        plugins: [cryptoWasmCachePlugin],
        define: { "import.meta.url": "globalThis.location.href" },
        logLevel: "warning",
    }),
    build({
        entryPoints: [join(pwaDir, "src/swCrypto.ts")],
        outfile: join(outDir, "sw-crypto.js"),
        bundle: true,
        format: "iife",
        globalName: "apnsPwaCrypto",
        platform: "browser",
        target: "es2020",
        minify: true,
        plugins: [cryptoWasmCachePlugin],
        define: { "import.meta.url": "self.location.href" },
        footer: {
            js: 'apnsPwaCrypto.wasmPath="./matrix_sdk_crypto_wasm_bg.wasm";',
        },
        logLevel: "warning",
    }),
]);

copyFileSync(wasmSrcPath, join(outDir, "matrix_sdk_crypto_wasm_bg.wasm"));

const staticFiles = [
    "index.html",
    "handoff.js",
    "style.css",
    "sw.js",
    "manifest.json",
    "icon-192.png",
    "icon-512.png",
    "logo.svg",
];
for (const file of staticFiles) {
    copyFileSync(join(pwaDir, file), join(outDir, file));
}

console.log("build-apns-pwa: wrote apns-pwa/dist/");

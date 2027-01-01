/**
 * Bundle the no-app-running push decryptor (src/lib/pushDecryptHeadless.ts)
 * into build/push-decrypt/, after `vite build`:
 *
 *   decrypt.js   - classic script defining self.pushDecryptHeadless, loaded by
 *                  static/sw.js with importScripts()
 *   index.html   - the page MatrixMessagingService.java loads into a hidden
 *                  WebView on Android; it talks to Java through the
 *                  PushDecryptHost JavaScript interface
 *
 * A separate bundle because the service worker cannot import the app's ES
 * modules, and neither surface should load the whole app to decrypt one event.
 *
 * The crypto WASM is NOT copied here: it is ~8 MB and Vite already emits it
 * under _app/immutable/assets/. decrypt.js carries that path as
 * pushDecryptHeadless.wasmPath, so every install ships one copy.
 */
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const outDir = join(root, "build", "push-decrypt");
mkdirSync(outDir, { recursive: true });

// The app's copy, as `vite build` hashed it.
const assetsDir = join(root, "build", "_app", "immutable", "assets");
const wasmFiles = readdirSync(assetsDir).filter((f) =>
    /^matrix_sdk_crypto_wasm_bg\.[\w-]+\.wasm$/.test(f),
);
if (wasmFiles.length !== 1) {
    throw new Error(
        `build-push-decrypt: expected one crypto wasm in ${assetsDir}, found ${wasmFiles.length}`,
    );
}
const wasmPath = `/_app/immutable/assets/${wasmFiles[0]}`;

const bindingsPath = join(
    root,
    "node_modules/@matrix-org/matrix-sdk-crypto-wasm/pkg/matrix_sdk_crypto_wasm_bg.js",
);
const wasmCachePath = join(root, "src/lib/utils/pushWasmCache.ts");

// Replace @matrix-org/matrix-sdk-crypto-wasm's default entrypoint with a
// CacheStorage-backed, retryable loader: its own initAsync uses bare fetch()
// (bypassing CacheStorage in a Service Worker) and caches a rejected promise
// forever.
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

await build({
    entryPoints: [join(root, "src/lib/pushDecryptHeadless.ts")],
    outfile: join(outDir, "decrypt.js"),
    bundle: true,
    format: "iife",
    globalName: "pushDecryptHeadless",
    platform: "browser",
    target: "es2020",
    minify: true,
    plugins: [cryptoWasmCachePlugin],
    // The WASM loader computes a default URL from import.meta.url at load
    // time, which a classic script has no value for. The URL is always passed
    // explicitly, so any valid base will do.
    define: { "import.meta.url": "self.location.href" },
    footer: { js: `pushDecryptHeadless.wasmPath=${JSON.stringify(wasmPath)};` },
    logLevel: "warning",
});

writeFileSync(
    join(outDir, "index.html"),
    `<!doctype html>
<meta charset="utf-8">
<script src="decrypt.js"></script>
<script>
(async () => {
    let result = null;
    try {
        const params = JSON.parse(PushDecryptHost.params());
        // The homeserver requests go through Java, over the account's own Tor
        // circuits when the proxy setting keeps accounts apart.
        const answers = new Map();
        window.zamHostAnswer = (id, answer) => {
            answers.get(id)?.(answer);
            answers.delete(id);
        };
        if (typeof PushDecryptHost.request === "function")
            params.fetchFn = pushDecryptHeadless.createHostFetch({
                request: (request) => new Promise((resolve) => {
                    answers.set(request.id, resolve);
                    PushDecryptHost.request(JSON.stringify(request));
                }),
                cancel: (id) => PushDecryptHost.cancel(id),
            }, params.userId);
        if (params.mode === "refresh") {
            // An expired OAuth access token (HeadlessDecryptor.refreshToken).
            result = await pushDecryptHeadless.refreshHeadless(params);
        } else if (params.mode === "reply") {
            // A notification reply (HeadlessDecryptor.sendReply).
            params.wasmUrl = new URL(pushDecryptHeadless.wasmPath, location.href).href;
            result = await pushDecryptHeadless.replyHeadless(params);
        } else {
            params.wasmUrl = new URL(pushDecryptHeadless.wasmPath, location.href).href;
            result = await pushDecryptHeadless.decryptHeadless(params);
        }
    } catch (e) {
        console.info("[push-decrypt] page: " + e);
    }
    PushDecryptHost.done(result ? JSON.stringify(result) : "");
})();
</script>
`,
);

console.log("build-push-decrypt: wrote build/push-decrypt/");

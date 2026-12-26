/**
 * Adds the scripts of the app's page (src/routes/+page.svelte) to the preload
 * links in build/index.html. SvelteKit lists only the scripts that every route
 * needs, so the browser would find the largest one, which holds the app itself,
 * only after it has loaded and run the listed ones.
 *
 * Runs last in `npm run build`: the service worker's offline list is read from
 * the preload links (sw-precache.mjs) and is meant to stay small.
 */
import { readFileSync, writeFileSync } from "node:fs";

const PAGE_ROUTE = "/";
const GENERATED = ".svelte-kit/generated/client-optimized";

const rootDir = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, rootDir), "utf-8");

const nodeOfRoute = new RegExp(`"${PAGE_ROUTE}": \\[(\\d+)`);
const node = nodeOfRoute.exec(read(`${GENERATED}/app.js`))?.[1];
const manifest = JSON.parse(
    read(".svelte-kit/output/client/.vite/manifest.json"),
);

/** The script of a manifest entry and everything it imports. */
function scriptsOf(key, seen = new Set()) {
    const entry = manifest[key];
    if (!entry) throw new Error(`zam-preload-page: no "${key}" in the build`);
    if (seen.has(entry.file)) return seen;
    seen.add(entry.file);
    for (const imported of entry.imports ?? []) scriptsOf(imported, seen);
    return seen;
}

const htmlUrl = new URL("build/index.html", rootDir);
const html = readFileSync(htmlUrl, "utf-8");
const links = [...scriptsOf(`${GENERATED}/nodes/${node}.js`)]
    .filter((file) => !html.includes(file))
    .map((file) => `\t<link href="/${file}" rel="modulepreload">\n`);
writeFileSync(htmlUrl, html.replace("</head>", `${links.join("")}    </head>`));

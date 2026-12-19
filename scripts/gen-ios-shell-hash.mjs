// Writes ios/App/App/public/shell-hash.json, the fingerprint the iOS app
// reports to its web-bundle updater (see shell-hash-lib.mjs). Run after
// `npx cap sync ios` so it lands inside App.app/public/shell-hash.json with
// no Xcode project resource changes.
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { computeIosShellHash } from "./shell-hash-lib.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const hash = computeIosShellHash(root);
const dir = fileURLToPath(new URL("../ios/App/App/public/", import.meta.url));
mkdirSync(dir, { recursive: true });
writeFileSync(dir + "shell-hash.json", JSON.stringify({ hash }) + "\n");
console.log(`ios shell fingerprint ${hash.slice(0, 12)}`);

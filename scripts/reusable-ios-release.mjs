/**
 * Finds a release whose IPA has the same native iOS code as this commit, so
 * its compiled app can be repacked with a new web build on Linux
 * (scripts/repack-ios-ipa.py) instead of being compiled again on macOS.
 *
 * Prints the tag, or nothing when the native code changed since the newest
 * release that has an IPA. Compares sources at the two commits, so it needs
 * no record of how an IPA was made. Needs git and an authenticated gh.
 */
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const run = (cmd, args) =>
    execFileSync(cmd, args, {
        cwd: root,
        encoding: "utf8",
        maxBuffer: 64 * 1024 * 1024,
    });

/** Everything Xcode compiles or packs, other than the web build, at `ref`. */
function nativeInputs(ref) {
    const files = run("git", ["ls-tree", "-r", ref, "--", "ios/App"])
        .split("\n")
        // Stripped from the IPA, so a change there does not matter.
        .filter((l) => l && !l.includes("\tios/App/NotificationService/"));
    const lock = JSON.parse(run("git", ["show", `${ref}:package-lock.json`]));
    // The Swift packages the project links from node_modules.
    const plugins = Object.entries(lock.packages)
        .filter(
            ([path]) =>
                path.startsWith("node_modules/@capacitor/") &&
                !/\/(cli|core|android)(\/|$)/.test(path),
        )
        .map(([path, p]) => `${path} ${p.version} ${p.integrity}`)
        .sort();
    if (!files.length || !plugins.length)
        throw new Error(`no iOS sources found at ${ref}`);
    return [...files, ...plugins].join("\n");
}

const releases = JSON.parse(
    run("gh", ["api", "repos/{owner}/{repo}/releases?per_page=30"]),
);
const latest = releases.find(
    (r) =>
        !r.draft &&
        !r.prerelease &&
        r.assets.some((a) => a.name.endsWith(".ipa")),
);
if (latest) {
    const tag = latest.tag_name;
    run("git", ["fetch", "-q", "--depth=1", "origin", `refs/tags/${tag}`]);
    if (nativeInputs("FETCH_HEAD") === nativeInputs("HEAD")) console.log(tag);
    else console.error(`native iOS code changed since ${tag}`);
} else {
    console.error("no recent release has an IPA");
}

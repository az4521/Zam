/**
 * Build ungive/mediaremote-adapter's framework and Perl script into
 * native/mediaremote-adapter/, where electron/mediaSession.cjs finds them in
 * development and electron-builder copies them from
 * (package.json build.mac.extraResources).
 *
 * The adapter reads the private MediaRemote framework through /usr/bin/perl,
 * a platform binary that mediaremoted still lets read now playing data. It is
 * the only way to see players that have no scripting dictionary.
 *
 * A no-op on other platforms: macOS is the only one that needs it. Needs git,
 * cmake and the Xcode command line tools. The adapter is BSD-3-Clause; see
 * THIRD_PARTY_NOTICES.md.
 *
 * `--prebuilt` unpacks native/mediaremote-prebuilt/<version>.tar.gz instead, on
 * any platform with tar (scripts/build-mac-on-linux.mjs uses it). To bump
 * VERSION, build on a Mac and commit a new archive:
 *   tar czf ../mediaremote-prebuilt/<version>.tar.gz \
 *     MediaRemoteAdapter.framework mediaremote-adapter.pl
 */
import { execFileSync } from "node:child_process";
import {
    cpSync,
    existsSync,
    mkdirSync,
    readFileSync,
    rmSync,
    writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const VERSION = "v0.7.7";
const REPO = "https://github.com/ungive/mediaremote-adapter.git";

const prebuilt = process.argv.includes("--prebuilt");
if (process.platform !== "darwin" && !prebuilt) {
    console.log("build-mediaremote-adapter: not macOS, nothing to build");
    process.exit(0);
}

const root = fileURLToPath(new URL("../", import.meta.url));
const outDir = join(root, "native", "mediaremote-adapter");
const srcDir = join(outDir, "src");
const buildDir = join(outDir, "build");
const framework = join(outDir, "MediaRemoteAdapter.framework");
const script = join(outDir, "mediaremote-adapter.pl");
const versionFile = join(outDir, "VERSION");
// The binary the Perl script loads. In a framework bundle it is a relative
// symlink into Versions/Current; existsSync follows it, so a dangling link
// counts as missing.
const frameworkBinary = join(framework, "MediaRemoteAdapter");

// Only a build of this exact tag is reused; a stale or broken one is replaced.
const builtVersion = existsSync(versionFile)
    ? readFileSync(versionFile, "utf8").trim()
    : null;
if (
    builtVersion === VERSION &&
    existsSync(frameworkBinary) &&
    existsSync(script)
) {
    console.log("build-mediaremote-adapter: already built");
    process.exit(0);
}

rmSync(framework, { recursive: true, force: true });
rmSync(script, { force: true });
rmSync(srcDir, { recursive: true, force: true });
rmSync(buildDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

if (prebuilt) {
    const archive = join(
        root,
        "native",
        "mediaremote-prebuilt",
        `${VERSION}.tar.gz`,
    );
    execFileSync("tar", ["xzf", archive, "-C", outDir], { stdio: "inherit" });
    if (!existsSync(frameworkBinary) || !existsSync(script))
        throw new Error(`build-mediaremote-adapter: ${archive} is incomplete`);
    writeFileSync(versionFile, `${VERSION}\n`);
    console.log(`build-mediaremote-adapter: unpacked ${archive}`);
    process.exit(0);
}

execFileSync(
    "git",
    ["clone", "--depth", "1", "--branch", VERSION, REPO, srcDir],
    { stdio: "inherit" },
);
execFileSync(
    "cmake",
    ["-S", srcDir, "-B", buildDir, "-DCMAKE_BUILD_TYPE=Release"],
    { stdio: "inherit" },
);
execFileSync(
    "cmake",
    [
        "--build",
        buildDir,
        "--config",
        "Release",
        "--target",
        "MediaRemoteAdapter",
    ],
    { stdio: "inherit" },
);

// Single-config generators put the framework in build/, multi-config ones
// (Xcode) in build/Release/.
const built = [
    join(buildDir, "MediaRemoteAdapter.framework"),
    join(buildDir, "Release", "MediaRemoteAdapter.framework"),
].find((p) => existsSync(p));
if (!built) throw new Error("build-mediaremote-adapter: framework not built");

// Keep the bundle's symlinks (Versions/Current) exactly as they are. Without
// verbatimSymlinks, cpSync rewrites relative targets into absolute paths into
// build/, which is deleted below, so the packed app shipped dangling links
// ("Framework not found at .../MediaRemoteAdapter").
cpSync(built, framework, {
    recursive: true,
    dereference: false,
    verbatimSymlinks: true,
});
cpSync(join(srcDir, "bin", "mediaremote-adapter.pl"), script);

// Leave no build tree behind for electron-builder to pack.
rmSync(srcDir, { recursive: true, force: true });
rmSync(buildDir, { recursive: true, force: true });

// Checked after build/ is gone, so a link that only resolved into it fails here.
if (!existsSync(frameworkBinary)) {
    throw new Error(
        `build-mediaremote-adapter: ${frameworkBinary} does not resolve`,
    );
}
writeFileSync(versionFile, `${VERSION}\n`);
console.log(`build-mediaremote-adapter: built ${framework}`);

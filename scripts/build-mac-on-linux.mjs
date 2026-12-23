/**
 * Build the macOS DMG on Linux, so a release never waits for a macOS runner.
 *
 * electron-builder packs the .app on any Unix (it is Electron's own prebuilt
 * binaries plus our files), but its DMG target needs hdiutil. This packs the
 * app with `--mac dir`, then does what the DMG target would have added:
 * app-update.yml, the DMG and latest-mac.yml.
 *
 * Nothing is signed, the same as the builds made on macOS without a
 * certificate: Electron's binaries keep the ad hoc signatures its linker gave
 * them, which is what arm64 macOS needs to run them.
 *
 * Needs mkfs.hfsplus and fsck.hfsplus (hfsprogs), and `hfsplus` and `dmg` from
 * mozilla/libdmg-hfsplus, on PATH. Run `npm run build` first. npm installs
 * @vencord/venmic on Linux only; `npm uninstall --no-save @vencord/venmic`
 * keeps it and its dependencies out of the Mac app.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
    cpSync,
    mkdirSync,
    mkdtempSync,
    readFileSync,
    rmSync,
    statSync,
    symlinkSync,
    truncateSync,
    writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

if (process.platform !== "linux") {
    console.error("build-mac-on-linux: run this on Linux");
    process.exit(1);
}

const root = fileURLToPath(new URL("../", import.meta.url));
const {
    name: packageName,
    version,
    build,
} = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const name = build.productName;
const outDir = join(root, build.directories.output);
const app = join(outDir, "mac-arm64", `${name}.app`);
const dmg = join(outDir, `${name}-${version}-arm64.dmg`);
const run = (cmd, args, stdio = "inherit") =>
    execFileSync(cmd, args, { cwd: root, stdio });

run(process.execPath, [
    join(root, "scripts", "build-mediaremote-adapter.mjs"),
    "--prebuilt",
]);
run("npx", [
    "electron-builder",
    "--mac",
    "dir",
    "--arm64",
    "--publish",
    "never",
]);

// electron-builder leaves these out without failing, so check for them.
const resources = join(app, "Contents", "Resources");
statSync(
    join(
        resources,
        "mediaremote",
        "MediaRemoteAdapter.framework",
        "MediaRemoteAdapter",
    ),
);
statSync(join(resources, "app.asar"));

// Where electron-updater looks for releases. Not written for a `dir` target.
const { provider, owner, repo } = build.publish[0];
writeFileSync(
    join(resources, "app-update.yml"),
    `owner: ${owner}\nrepo: ${repo}\nprovider: ${provider}\nupdaterCacheDirName: ${packageName}-updater\n`,
);

const work = mkdtempSync(join(tmpdir(), "zam-dmg-"));
try {
    const stage = join(work, "stage");
    const image = join(work, "image.hfs");
    mkdirSync(stage);
    // verbatimSymlinks: framework bundles are held together by relative links.
    cpSync(app, join(stage, `${name}.app`), {
        recursive: true,
        verbatimSymlinks: true,
    });
    symlinkSync("/Applications", join(stage, "Applications"));

    // Room for the files plus the catalog. Free space compresses to nothing.
    const kib = Number(
        execFileSync("du", ["-sk", stage], { encoding: "utf8" }).split("\t")[0],
    );
    writeFileSync(image, "");
    truncateSync(image, Math.ceil((kib * 1.1) / 1024 + 32) * 1024 * 1024);
    run("mkfs.hfsplus", ["-v", `${name} ${version}`, image]);
    run(
        "hfsplus",
        [image, "addall", stage, "--symlinks=clone_link"],
        ["ignore", "ignore", "inherit"],
    );
    run("fsck.hfsplus", ["-n", "-f", image]);
    rmSync(dmg, { force: true });
    run(
        "dmg",
        ["--compression", "zlib", "--level", "9", "build", image, dmg],
        ["ignore", "ignore", "inherit"],
    );
} finally {
    rmSync(work, { recursive: true, force: true });
}

// The update manifest, in the shape electron-builder writes.
const file = `${name}-${version}-arm64.dmg`;
const bytes = readFileSync(dmg);
const sha512 = createHash("sha512").update(bytes).digest("base64");
writeFileSync(
    join(outDir, "latest-mac.yml"),
    `version: ${version}\nfiles:\n  - url: ${file}\n    sha512: ${sha512}\n    size: ${bytes.length}\npath: ${file}\nsha512: ${sha512}\nreleaseDate: '${new Date().toISOString()}'\n`,
);
console.log(
    `build-mac-on-linux: built ${dmg} (${(bytes.length / 1e6).toFixed(1)} MB)`,
);

/**
 * Build the Windows push helper (native/push-wake/zam-push.cpp) into
 * native/push-wake/build/, where electron/windowsPush.cjs finds it in
 * development and electron-builder in a release. Windows with MSVC only; does
 * nothing on other systems.
 *
 * The one DLL that ships beside the exe comes out of a pinned NuGet package of
 * the Windows App SDK.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
    existsSync,
    mkdirSync,
    readFileSync,
    rmSync,
    writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

if (process.platform !== "win32") {
    console.log("build-push-wake: not Windows, nothing to build");
    process.exit(0);
}

const SDK = "microsoft.windowsappsdk.interactiveexperiences";
const SDK_VERSION = "1.8.260708001";
const SDK_SHA256 =
    "496eea92d353b5d3601b67353f06dcadd6d2d9b635575acebe6e42587dbfad76";
const DLL = "Microsoft.Internal.FrameworkUdk.dll";
const DLL_IN_SDK = `runtimes-framework/win-x64/native/${DLL}`;

const root = fileURLToPath(new URL("../", import.meta.url));
const srcDir = join(root, "native", "push-wake");
const outDir = join(srcDir, "build");
const out = join(outDir, "zam-push.exe");
const versionFile = join(outDir, "sdk-version");
mkdirSync(outDir, { recursive: true });

function readVersion() {
    try {
        return readFileSync(versionFile, "utf8");
    } catch {
        return "";
    }
}

function findVcvars() {
    const vswhere = join(
        process.env["ProgramFiles(x86)"] || "C:\\Program Files (x86)",
        "Microsoft Visual Studio",
        "Installer",
        "vswhere.exe",
    );
    if (!existsSync(vswhere)) return null;
    try {
        const found = execFileSync(
            vswhere,
            [
                "-latest",
                "-products",
                "*",
                "-requires",
                "Microsoft.VisualStudio.Component.VC.Tools.x86.x64",
                "-find",
                "VC\\Auxiliary\\Build\\vcvars64.bat",
            ],
            { encoding: "utf8" },
        )
            .trim()
            .split(/\r?\n/)[0];
        return found && existsSync(found) ? found : null;
    } catch {
        return null;
    }
}

const vcvars = findVcvars();
if (!vcvars) {
    console.error(
        "build-push-wake: MSVC not found (install Visual Studio Build Tools with the C++ tools and a Windows SDK)",
    );
    process.exit(1);
}

if (!existsSync(join(outDir, DLL)) || readVersion() !== SDK_VERSION) {
    const res = await fetch(
        `https://api.nuget.org/v3-flatcontainer/${SDK}/${SDK_VERSION}/${SDK}.${SDK_VERSION}.nupkg`,
    );
    if (!res.ok)
        throw new Error(`build-push-wake: NuGet answered ${res.status}`);
    const pkg = Buffer.from(await res.arrayBuffer());
    const sha = createHash("sha256").update(pkg).digest("hex");
    if (sha !== SDK_SHA256)
        throw new Error(`build-push-wake: ${SDK} has SHA-256 ${sha}`);
    const zip = join(outDir, "sdk.zip");
    writeFileSync(zip, pkg);
    // Windows' own tar reads zip files; Git's does not.
    execFileSync(
        join(process.env.SystemRoot || "C:\\Windows", "System32", "tar.exe"),
        ["-xf", zip, "-C", outDir, "--strip-components=3", DLL_IN_SDK],
    );
    rmSync(zip, { force: true });
    writeFileSync(versionFile, SDK_VERSION);
}

// Static CRT (/MT) so the exe has no redistributable to install.
const cl = [
    "cl",
    "/nologo",
    "/O2",
    "/MT",
    "/EHsc",
    "/W3",
    "/std:c++17",
    "/DUNICODE",
    `"${join(srcDir, "zam-push.cpp")}"`,
    `/Fe:"${out}"`,
    `/Fo:"${outDir}\\\\"`,
    "/link",
    "/SUBSYSTEM:WINDOWS",
    ...["ole32", "advapi32", "shell32", "userenv", "runtimeobject"].map(
        (l) => `${l}.lib`,
    ),
].join(" ");
execFileSync(
    "cmd.exe",
    ["/d", "/s", "/c", `"call "${vcvars}" >nul && ${cl}"`],
    { stdio: "inherit", windowsVerbatimArguments: true },
);
rmSync(join(outDir, "zam-push.obj"), { force: true });
console.log(`build-push-wake: built ${out}`);

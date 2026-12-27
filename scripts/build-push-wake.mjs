/**
 * Build the Windows push helper (native/push-wake/zam-push.cpp) into
 * native/push-wake/build/, where electron/windowsPush.cjs finds it in
 * development and electron-builder in a release. Windows with MSVC only; does
 * nothing on other systems.
 *
 * It compiles against one pinned NuGet package of the Windows App SDK, kept in
 * the build folder, whose bootstrap DLL ships beside the exe.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
    copyFileSync,
    existsSync,
    mkdirSync,
    readFileSync,
    readdirSync,
    rmSync,
    writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

if (process.platform !== "win32") {
    console.log("build-push-wake: not Windows, nothing to build");
    process.exit(0);
}

const SDK = "microsoft.windowsappsdk.foundation";
const SDK_VERSION = "1.8.260803002";
const SDK_SHA256 =
    "b9232041afd605b606c6f78f442d92ead0076453f1f2a3260d2b7f8089bcab0e";

const root = fileURLToPath(new URL("../", import.meta.url));
const srcDir = join(root, "native", "push-wake");
const outDir = join(srcDir, "build");
const out = join(outDir, "zam-push.exe");
const sdkDir = join(outDir, `sdk-${SDK_VERSION}`);
const gen = join(outDir, "winrt");
mkdirSync(outDir, { recursive: true });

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
const run = (command) =>
    execFileSync(
        "cmd.exe",
        ["/d", "/v:on", "/s", "/c", `"call "${vcvars}" >nul && ${command}"`],
        { stdio: "inherit", windowsVerbatimArguments: true },
    );

const metadata = join(sdkDir, "metadata");
if (!existsSync(metadata)) {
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
    mkdirSync(sdkDir, { recursive: true });
    // Windows' own tar reads zip files; Git's does not.
    execFileSync(
        join(process.env.SystemRoot || "C:\\Windows", "System32", "tar.exe"),
        ["-xf", zip, "-C", sdkDir],
    );
    rmSync(zip, { force: true });
}

// The generator of the Windows SDK that vcvars picks, so its headers match.
// !var! (cmd /v:on) because vcvars sets it on the same command line.
rmSync(gen, { recursive: true, force: true });
run(
    `cppwinrt -in "${join(metadata, "Microsoft.Windows.PushNotifications.winmd")}" "${join(metadata, "Microsoft.Windows.AppLifecycle.winmd")}" -ref "!WindowsSDKLibVersion:~0,-1!" -ref "${metadata}" -out "${gen}"`,
);
// It writes "Windows::Foundation" inside winrt::Microsoft, where Windows means
// winrt::Microsoft::Windows. Name the outer one in full.
function qualify(dir) {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
        const file = join(dir, e.name);
        if (e.isDirectory()) qualify(file);
        else
            writeFileSync(
                file,
                readFileSync(file, "utf8").replace(
                    /(^|[^:\w])(?:::)?Windows::(Foundation|ApplicationModel|Storage|System)\b/gm,
                    "$1::winrt::Windows::$2",
                ),
            );
    }
}
qualify(gen);

// Static CRT (/MT) so the exe has no redistributable to install.
run(
    [
        "cl",
        "/nologo",
        "/O2",
        "/MT",
        "/EHsc",
        "/W3",
        "/std:c++17",
        "/DUNICODE",
        // See build-media-session.mjs.
        "/D_SILENCE_EXPERIMENTAL_COROUTINE_DEPRECATION_WARNINGS",
        `/I"${gen}"`,
        `/I"${join(sdkDir, "include")}"`,
        `"${join(srcDir, "zam-push.cpp")}"`,
        `/Fe:"${out}"`,
        `/Fo:"${outDir}\\\\"`,
        "/link",
        "/SUBSYSTEM:WINDOWS",
        // Not needed for a push, so not loaded for one.
        "/DELAYLOAD:Microsoft.WindowsAppRuntime.Bootstrap.dll",
        "windowsapp.lib",
        "advapi32.lib",
        "shell32.lib",
        "delayimp.lib",
        `"${join(sdkDir, "lib", "native", "x64", "Microsoft.WindowsAppRuntime.Bootstrap.lib")}"`,
    ].join(" "),
);
copyFileSync(
    join(
        sdkDir,
        "runtimes",
        "win-x64",
        "native",
        "Microsoft.WindowsAppRuntime.Bootstrap.dll",
    ),
    join(outDir, "Microsoft.WindowsAppRuntime.Bootstrap.dll"),
);
rmSync(join(outDir, "zam-push.obj"), { force: true });
console.log(`build-push-wake: built ${out}`);

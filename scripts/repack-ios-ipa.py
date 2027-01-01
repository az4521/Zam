#!/usr/bin/env python3
"""Put a new web build and version into an already compiled IPA.

The iOS app is a native shell around the web build. When the native code has
not changed since a release (scripts/reusable-ios-release.mjs), its IPA only
needs new files, which works on Linux. Run `npx cap sync ios` and
scripts/gen-ios-shell-hash.mjs first: they prepare ios/App/App.

Signs ad hoc with each target's entitlements, as ios.yml does, so the
sideloading tool sees what the app asks for. Needs zip, unzip and rcodesign.
"""
import argparse
import pathlib
import plistlib
import shutil
import subprocess
import tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
IOS = ROOT / "ios" / "App"
EXTENSIONS = ["ShareExtension", "ScreenShareExtension"]

parser = argparse.ArgumentParser()
parser.add_argument("--ipa", required=True, type=pathlib.Path)
parser.add_argument("--version", required=True)
parser.add_argument("--build", required=True)
parser.add_argument("--out", required=True, type=pathlib.Path)
args = parser.parse_args()


def run(*cmd, **kw):
    subprocess.run([str(c) for c in cmd], check=True, **kw)


web = IOS / "App" / "public"
for needed in ("index.html", "shell-hash.json"):
    if not (web / needed).is_file():
        raise SystemExit(f"{web / needed} is missing")

with tempfile.TemporaryDirectory() as tmp:
    run("unzip", "-q", args.ipa.resolve(), "-d", tmp)
    app = pathlib.Path(tmp) / "Payload" / "App.app"

    # Exactly the extensions we sign, or the IPA is not what we think it is.
    found = sorted(p.stem for p in (app / "PlugIns").iterdir())
    if found != sorted(EXTENSIONS):
        raise SystemExit(f"unexpected extensions in the IPA: {found}")

    shutil.rmtree(app / "public")
    shutil.copytree(web, app / "public")
    for name in ("capacitor.config.json", "config.xml"):
        shutil.copyfile(IOS / "App" / name, app / name)

    for bundle in [app] + [app / "PlugIns" / f"{e}.appex" for e in EXTENSIONS]:
        plist = bundle / "Info.plist"
        info = plistlib.loads(plist.read_bytes())
        info["CFBundleShortVersionString"] = args.version
        info["CFBundleVersion"] = args.build
        plist.write_bytes(plistlib.dumps(info, fmt=plistlib.FMT_BINARY))

    entitlements = ["--entitlements-xml-file", IOS / "App" / "App.entitlements"]
    for e in EXTENSIONS:
        entitlements += [
            "--entitlements-xml-file",
            f"PlugIns/{e}.appex:{IOS / e / f'{e}.entitlements'}",
        ]
    run("rcodesign", "sign", *entitlements, app)

    args.out.parent.mkdir(parents=True, exist_ok=True)
    out = args.out.resolve()
    out.unlink(missing_ok=True)
    run("zip", "-qry", out, "Payload", cwd=tmp)
print(f"repacked {args.ipa.name} as {args.out}")

# Updates

Three runtimes collapse into one `UpdatePhase` union (`utils/updateStatus.ts`): the web build checks
GitHub Releases **on demand** against a build-time-injected version (`initUpdateWatch` is a no-op on
web — there is no background poll), desktop streams `electron-updater` events over IPC, and Android
drives the custom APK plugin. `UpdateBanner.svelte` renders only the actionable phases.

"Automatic updates" lets a background check download what it finds. On a metered connection it only does so
with "Update on metered networks" on (default off); otherwise the update stays `available` and the banner or
toast offers the download. Metered comes from the system: `electron/meteredNetwork.cjs` on desktop (always
unmetered on macOS) and `ApkUpdaterPlugin.isMetered` on Android, where a held download resumes once the
phone is on an unmetered network. An APK downloaded earlier is found again after a restart (`downloadedApk`).

The offer shows the download size when it is known (`addOfferedSize` in `stores/updateBanner.svelte.ts`). It is
read from the release's asset list (`utils/updateSize.ts`), so it works with the shells already installed. A failed
or slow lookup only leaves the size out. Linux installers have none: the page can't tell an AppImage from a Flatpak.

**Desktop web bundles (no reinstall).** The desktop shell serves `build/` from a folder, so a release
that only changes the web UI ships it as a signed bundle (`scripts/build-bundle.mjs` → `zam-bundle.json`

- `.zbundle` on the release). `electron/bundleUpdater.cjs` verifies the ECDSA P-256 manifest
  (`bundleKey.cjs`), checks the SHA-512, unpacks into `userData/web-bundles/<version>`, and the server
  root (`webRoot` in `main.cjs`) switches to it. A bundle only applies to a shell with the same
  fingerprint (`scripts/shell-hash-lib.mjs`: `electron/**`, native sources, Electron version, deps and
  build config, written to `electron/shell-hash.json` by `gen-shell-hash.mjs` before packaging); any
  other release takes the `electron-updater` installer path. Status events carry `kind: "bundle" | "shell"`.
  The renderer applies a downloaded update (reload for a bundle, restart for an installer) through
  `applyDownloadedUpdateWhenIdle` in `stores/updateBanner.svelte.ts`, only when "Automatic updates" is on and
  `canApplyUpdateNow` allows it: never in or ringing for a call, and only with the window out of sight
  or the user idle for `AUTO_AWAY_MS`. A restarted window comes back as it was, without the focus if another
  app was in use (`electron/restartWindowState.cjs`). A staged bundle is also taken at launch, before any page exists.
  The page confirms each applied bundle with `updates:bundle-ready`; one that never does is banned at the
  next launch. Debug > "Hide update prompts" hides the banner and toast only; checking and auto-apply
  carry on. Flatpak gets bundles too. A release that needs a new shell installs through the Flatpak
  portal's update monitor (`portalFlatpakUpdate.cjs`, decisions in `flatpakShellUpdate.cjs`): `Update` asks the
  user once, then the restart is a portal `Spawn` with LATEST_VERSION, since relaunching inside the sandbox
  runs the old `/app`. The new process gets `--zam-after-update` and waits for the old one's single-instance
  lock instead of handing over. The portal refuses an update that adds sandbox permissions; that one (and any
  Flatpak without the portal) shows "install it with your software center or `flatpak update`".
  The Pages site's `version.json` tells "repo not published yet" from "already installed, restart needed".

**Android web bundles.** Same bundle and rules, in Java: `WebBundlePlugin` (check, download, apply, ready,
setAuto), `WebBundleStore` (staging, rollback, the same state files as desktop) and `WebBundleFormat` (the
archive and ECDSA P-256 check; the key is `WebBundleKey.java`, kept equal to `bundleKey.cjs` by a test).
The shell fingerprint covers the Java, resources, manifest, Gradle files and the dependencies that become
Capacitor plugins (`gen-android-shell-hash.mjs` writes `assets/shell-hash.json` before the build). The
served folder is Capacitor's own: native writes `serverBasePath` and `setServerBasePath` reloads onto it
(Capacitor ignores it after an APK update). A backgrounded app is frozen after about 30 seconds, so nothing
waits for idleness: the check and download run while the app is open, and native applies a staged bundle at
launch (`WebBundleHost.prepareLaunch`, before the WebView exists) or in `handleOnStop`, the moment the app
leaves the screen. It does not apply in or near a call (`CallService`, `TelecomCalls.hasCall`) or when the
stop is the app opening a file picker, camera or browser (`MainActivity.leftForAnotherScreen`). The JVM
tests (`./gradlew :app:testDebugUnitTest`) read a fixture the desktop tooling signed and packed.

# Desktop, Android and iOS apps

## Electron (`electron/main.cjs`)

Serves the static `build/` over a small local HTTP server with SPA fallback, on a **persisted
port** — localStorage is origin-keyed and the session lives there, so a changing port would log the
user out. Single window plus tray with close-to-tray, a single-instance lock, `electron-updater`
with `autoDownload` off behind `updates:*` IPC, and screen-share via `setDisplayMediaRequestHandler`
round-tripped to an in-app picker. `preload.cjs` exposes exactly `window.desktop = { showWindow,
updates, screenShare }`. Plugins' raw sockets and HTTP requests run in main through `pluginSockets.cjs` and `pluginFetch.cjs` (see [Plugin system](plugins.md)).

**Proxy** (`proxy.cjs`, Settings > General > Network). Chromium can't sign in to a SOCKS5 proxy, so with
a username and password the session points at a loopback SOCKS5 relay (`proxyRelay.cjs`; `ProxyRelay.java`
on Android) that signs in to the real proxy. "Separate Tor circuits per account" makes the relay use
random credentials per (account, target host). `routes/+page.svelte` names the account through
`setProxyAccount` before its first request, and a change cuts the previous account's connections. The
relay can't tell who sent a request, so it counts everything on its shared ports as the active
account's. Any request with **another account's token** must therefore go through `accountFetch(userId)`
(`src/lib/accountFetch.ts`), never plain `fetch`: with isolation on, the native app makes it, on a relay
port of that account's own (`accountRequests.cjs`, `AccountRequest.java`, `ProxyPlugin.swift`). It fails
rather than fall back to the shared connection. The push worker does the same over its port to main
(`sessionFetch` in `sw.js`), and native Android code names the account in `ZamProxy.open(url, account)`.

**Homeserver requests without preflights.** The page is on another origin than the homeserver, and a
browser remembers a CORS preflight per exact URL. Every sync (`pos`), sent message and receipt has a new
URL, so each cost two round trips. On the desktop `nativeApiFetch.ts` sends `/_matrix/client/` requests
(not media) through the `pluginFetch.cjs` bridge, which has no preflights and uses the same session and
proxy. Sync is sent there at the highest priority, so that it does not wait behind other requests. On
Android `PreflightAnswer.java` answers the page's own preflights inside the app; the real answer is
still checked. iOS and the web still pay for them, unless the web app is on the homeserver's own origin.

**GPU experiments** (`gpuDebug.cjs`, bottom of Settings > Debug) are switches a tester can try without a
new release. They are saved as `debugOptions` in `gpu-prefs.json` and apply on the next start: Chromium
switches and features in `main.cjs`, environment variables through `gpu-debug.env`, which the Flatpak
launcher (`flatpak/zam.sh`) reads for our VA-API driver and Vulkan layer. A start that isn't up for 15
seconds leaves `gpu-debug.pending` behind, and the next one ignores the options; `zam --reset-gpu-debug`
does that by hand. To add a switch, add it to `DEFINITIONS`. The free-text fields only accept names that
tune graphics and video. `zam.sh` lists what it exported in `ZAM_LAUNCHER_SET` and drops it when Zam
restarts itself, so set variables there with `put`. "Test video playback" plays the clips in
`static/debug-video/` and reads the picture back (`videoPathTest.ts`).

**10-bit video on NVIDIA** (`flatpak/nvidia-vaapi-driver/ten-bit-nv12.patch`, `NVD_10BIT`) decodes to
8-bit NV12 by default. Chromium's frame pool expects P010 there, so it never reuses such a frame: the
driver has to take back picture indices and memory itself.

A Linux push service can start Zam while it is quit (`--push-wake`), see
[Push on the Linux desktop](notifications.md#push-on-the-linux-desktop).

## Android

`MatrixMessagingService.java` is a `FirebaseMessagingService` that enriches data-only Sygnal pushes
by calling the homeserver with the credentials `src/lib/nativeSession.ts` mirrors into
SharedPreferences. `ApkUpdaterPlugin.java` is a custom Capacitor plugin that downloads an APK and
hands it to the system installer. `WindowColorPlugin.java` colours the window behind the system bars,
which shows on WebViews before 140: Capacitor keeps the page clear of the bars there.
`MainActivity.java` registers the plugin and routes notification
taps into the web layer.

### The picture of the last screen

A cold start takes about two seconds until the chat is there: first the window is empty, then it
shows a placeholder. `LaunchPicture.java` covers both with a picture of the screen the user left.

- **Saving.** `onPause` copies the window into `launch-picture.bin` in the private cache
  (`LaunchPictureStore.java`), unencrypted. Only while the page allows it: `AppShell.svelte` says no
  until the first screen is up, in streamer mode, and while anything is open over the app
  (`utils/launchPicture.ts`). Nothing is
  saved with the keyboard up, when Zam opened another screen, or before Android 8.
- **Deleting.** `onResume` deletes it, so it exists only while Zam is in the background. Sign-out,
  an account switch, an expired session and a new theme delete it too, and stop a save that still
  runs.
- **Showing.** Once, at most three days later, and only if the app version, window size, font size,
  language and night mode are the same. A notification tap, a share or a sign-in link shows none.
  A start after Android ended the process brings a saved state, and shows it too.
- **Taking it down.** The page calls `pageReady` (`src/lib/launchPicture.ts`) when its first screen
  is up and its fades are over. Without that call it goes after five seconds.

`adb logcat -s ZamLaunchPicture` shows when it came and went, in ms since the process started.

## iOS (`ios/`)

A Capacitor 8 project built with Swift Package Manager (no CocoaPods). It has three targets: `App`,
`NotificationService` (a `UNNotificationServiceExtension`) and `ShareExtension`. The IPA is
**sideloaded** (AltStore / SideStore, free Apple ID), so it has no `aps-environment` entitlement and
`ios.yml` strips `NotificationService.appex` from it; the extension only matters for a future store
build. `ios/App/Shared/`
(`AppGroup.swift`, `MatrixSession.swift`) compiles into all three. `ZamViewController.swift` registers
the app's plugins, the iOS counterpart of `MainActivity.java`. The app uses the scene life cycle, which
apps built with the iOS 27 SDK must: Info.plist's scene manifest names `SceneDelegate` (in
`AppDelegate.swift`), which hands opened links to Capacitor's `SceneDelegateProxy`. The view
controller loads with the scene, so `AppDelegate` installs `NotificationActions` at launch, and a
notification tap that arrives before Capacitor's router exists is held until it does. Layout, build and signing are in
[ios/README.md](../../ios/README.md).

On iOS 27.1 and later the app lays itself out edge to edge, if it was built with Xcode 27.1 or later
(`#if compiler(>=6.4)`; `ios.yml` still builds with Xcode 26, which leaves it out). `UIView.reservedRegions(kind: .occlusion)`
gives the exact areas the clock, camera and Live Activities cover, so instead of giving the whole
safe area to every bar, only what would end up under one of them moves. `ZamViewController` sets
`window.__zamEdge` at document start and adds `OcclusionView`, which reports the areas as
`window.__zamOcclusions` (event `zam-occlusions`) and the keyboard's top edge as
`window.__zamKeyboard` (event `zam-keyboard`). It also keeps WebKit from scrolling the page as a
whole. `src/lib/utils/edgeToEdge.ts` sets `data-edge` on `<html>` (the `:root[data-edge]` rules in
`app.css`), pads header bars, the space rail and the composer at the side a block is on (or moves a
bar down when too little would be left beside it), shifts floating cards, and sizes the app above
the keyboard itself, so `fitAboveKeyboard` stands aside. A page sliding in is measured where it will
rest (`restingRect.ts`), so it arrives already clear. Settings pages hold every kind of content, so
`settingsClearance.ts` finds each full-width line of a page instead and lets a line beside a block
give up the part it covers, sliding with a `translate` animation as it scrolls past and never
changing the page's height. On older iOS none of this runs.

- **Storage.** The web layer writes the session, account and notification settings through
  `@capacitor/preferences` (`UserDefaults.standard`, `CapacitorStorage.` prefix).
  `AppDelegate.mirrorSharedPreferences` copies `AppGroup.mirroredKeys` into the App Group defaults,
  which the extensions read. The App Group id is read from `ALTAppGroups` in Info.plist, so a
  re-signed AltStore or SideStore build works, and otherwise from `ZamAppGroup`, which Info.plist
  takes from the `ZAM_APP_GROUP` build setting (`ios/Zam.xcconfig`; a build signed with your own
  team overrides it in a git-ignored `ios/Local.xcconfig`).
- **Push.** A build signed with your own team and `aps-environment` (`ios/App/Signed/`) gets APNs
  pushes: `initPush` registers first (`src/lib/iosApns.ts`), and on success takes `initFcm` with app
  id `VITE_IOS_APNS_APP_ID`. Its `NotificationService` decrypts encrypted messages with the keys
  `src/lib/pushKeys.ts` hands over (`PushKeysPlugin`, `Shared/PushDecrypt.swift`; see
  [ios/README.md](../../ios/README.md)). A sideloaded app gets no APNs pushes (registering fails at once), so
  `initPush` takes `initIosSideloadPush`
  (`push.ts`) and the user picks a provider in Settings -> Notifications
  (`src/lib/utils/iosSideloadPush.ts`, stored under `zam_ios_sideload_push`):
    - **Bark** / **ntfy**: an HTTP pusher (app id `moe.crafty.matrix.ios.bark` / `.ios.ntfy`, pushkey =
      the user's Bark or ntfy URL, `format: event_id_only` unless the user turns on "send unencrypted
      through the gateway"). Sygnal's `zam_relay_pushkin.py` turns the Matrix push into a Bark or ntfy
      request. With `event_id_only` the banner is generic ("New message" / "Incoming call"); with
      content it shows sender, room and text (encrypted rooms still "Encrypted message", and
      `zam_hide_body` drops the text). Bark gets `call=1` + `level=timeSensitive` for calls (a 30 s
      ringtone) and `id` / `delete` per room; ntfy gets `Priority: urgent` for calls and one
      `X-Sequence-ID` per room and account, cleared with `PUT /<topic>/<seq>/clear` when the room is
      read. The tap opens `moe.crafty.matrix://open?room&event&tag[&call=1]`; `tag` names the
      account (the registry's push tag), and `handleZamDeepLink` in `AppShell.svelte` switches to it.
    - **Push PWA** (`apns-pwa/`, `https://zam.crafty.moe/apns_pwa/`): a Home Screen web app that is
      its own Matrix device with a Web Push pusher (`moe.crafty.matrix.webpush`). Its service worker
      decrypts with the key backup and shows real previews; a tap hands off to the app with
      `moe.crafty.matrix://open?...&account=`.
    - **Call links.** `call=1` joins the call only when `tag` is the account's push tag
      or that of its push PWA (`resolveZamDeepLink`), since any app or page can open a link.
      Otherwise the room opens. The PWA makes a tag of its own and registers it in its pusher; the app
      reads it from the account's pushers at startup and in the notification settings
      (`refreshPwaPushTags`). It can't come with the setup link: iOS keeps Safari's storage apart from the
      Home Screen app's.
      The notification permission (asked once a mode is picked) only covers what Zam shows itself: the
      icon badge (`AppBadgePlugin.swift`, since WKWebView has no Badging API).
- **Low Power Mode.** `ZamViewController` sets `data-low-power` on `<html>` while it is on (on each
  page load and on every change), which `reducedMotionActive()` and `app.css` treat as Reduce Motion.
- **Notification actions.** `NotificationActions.swift` registers message, invite and call
  categories. They apply to notifications Zam posts itself (the stripped extension's); Bark, ntfy and
  PWA notifications belong to those apps and carry no Zam actions.
- **Share.** `ShareExtension` stages shared text, URLs and files in the App Group `ShareInbox`.
  `ShareInbox.swift` moves the files into `tmp/SharedIncoming` and calls `window.__matrixShare` when the
  app becomes active.
- **Calls.** CallKit runs in `CallServicePlugin.swift`. There is no PushKit VoIP ringing: incoming
  calls arrive as time-sensitive notifications, and CallKit rings only while the app is in the
  background.
- **Haptics.** WebKit has no Vibration API. `src/lib/iosHaptics.ts` defines `navigator.vibrate` in the iOS
  app and plays it as taps through `HapticsPlugin.swift`, with the duration as the strength. Callers use
  `navigator.vibrate?.(ms)` everywhere. Not in the PWA or Safari.
- **Frame rate.** Info.plist sets `CADisableMinimumFrameDurationOnPhone`, which lets a ProMotion
  iPhone run the app's animations above 60 Hz.
- **Proxy.** `ProxyPlugin` needs iOS 17 (`WKWebsiteDataStore.proxyConfigurations`). Below 17 the
  settings are stored and the proxy reports "Proxy needs iOS 17 or later". WebKit signs in to proxies
  itself, so there is no relay, and circuit isolation is per account, not per host.
  Native requests, also those of the extensions, take the proxy from `Shared/ZamProxy.swift`: every new
  `URLSessionConfiguration` needs `ZamProxy.apply(to:account:)`, or it goes around the proxy.
- **Not on iOS.** Screen share, UnifiedPush, APK and web-bundle updates, the Android-only plugins, and
  native code inside Zam plugins (`PluginNative`).
- **Build and CI.** `npx cap sync ios`, then open `ios/App/App.xcodeproj`. New Swift files must be added
  to their target in Xcode. `.github/workflows/ios.yml` builds an unsigned IPA on macOS, ad-hoc signs
  each target with its entitlements and packages `Zam-<version>.ipa`. `release.yml` calls it only for a
  release whose native iOS code changed since the last release with an IPA
  (`scripts/reusable-ios-release.mjs`). Otherwise `ios-repack` puts the new web build and version into
  that IPA on Linux (`scripts/repack-ios-ipa.py`). Neither is a release gate. The macOS DMG is also
  built on Linux (`scripts/build-mac-on-linux.mjs`). The `altstore` job writes
  `altstore/source.json` and the `pages` job publishes it at `<pages>/altstore/source.json`.
- **APNs needs a signed build.** Sideloaded builds are re-signed under the installer's team, so APNs
  pushes sent by the project's Sygnal cannot reach them, hence Bark / ntfy / the push PWA. A build
  signed with your own team (`ios/App/Signed/`) or a store build uses the APNs code (`apnsPayload`,
  the extension), with its own Sygnal `apns` app.

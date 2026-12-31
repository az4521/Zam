# Zam for iOS

The iOS shell: a Capacitor 8 project that wraps the same static web build as the web, Electron and
Android targets. Native code is limited to what the web layer cannot do itself: the share extension,
CallKit, the icon badge, and the iOS ports of the Capacitor plugins under `App/App/Plugins/`. The
app is sideloaded (AltStore / SideStore), so it gets no APNs pushes: notifications come from Bark,
ntfy or the Zam push PWA (see "Push" below and [SIDELOAD_PUSH.md](SIDELOAD_PUSH.md)). The APNs
notification service extension is kept in the project for a store build but stripped from the IPA. Design context is in [docs/architecture/platforms.md](../docs/architecture/platforms.md).

## Layout

```
ios/App/App.xcodeproj          -- targets: App, NotificationService, ShareExtension
ios/App/App/                   -- the app: AppDelegate (and SceneDelegate), ZamViewController (plugin registration),
                                  NotificationActions, ShareInbox, Plugins/, Info.plist, entitlements
ios/App/NotificationService/   -- UNNotificationServiceExtension for APNs (store builds only;
                                  stripped from the sideloaded IPA)
ios/App/ShareExtension/        -- share sheet: stages items into the App Group
ios/App/Shared/                -- AppGroup.swift, MatrixSession.swift, compiled into all three targets
ios/App/Signed/                -- entitlements for builds signed with your own team (see below)
ios/Zam.xcconfig               -- bundle id, App Group and entitlements every target reads
ios/App/CapApp-SPM/            -- Capacitor-generated SPM package (Package.swift); managed by the CLI
ios/App/App/public/            -- web build copied in by `npx cap sync ios` (gitignored)
```

`debug.xcconfig` sets `CAPACITOR_DEBUG = true` and includes `Zam.xcconfig`. `capacitor-cordova-ios-plugins/` is
generated and empty.

## Build

1. `npm run build` (writes `build/`).
2. `npx cap sync ios` (copies `build/`, regenerates `CapApp-SPM` and the plugin list).
3. Open `ios/App/App.xcodeproj` and run the `App` scheme.

Notes:

- On Windows, `cap sync` writes backslash paths into `ios/App/CapApp-SPM/Package.swift`. The macOS CI
  runs `cap sync` again, so it does not matter for the build, but do not commit the backslash version.
- New Swift files are not picked up automatically. Add each one to its target in Xcode (the App
  target for `App/App/*.swift` and `Plugins/`, both extensions for their own folders, and all three
  for `Shared/`).
- `App.entitlements` omits `aps-environment` for free-account sideloading. A build signed with your own team uses `Signed/App.entitlements`, which has it (see "Apple push").

## Entitlements and App Group

- All three targets share the App Group `group.moe.crafty.matrix`. AltStore and SideStore re-sign the
  app under the installer's team and rewrite the group id. They publish the new id in Info.plist as
  `ALTAppGroups`, and `AppGroup.id` reads it from there, so the same code works in both cases.
- `App.entitlements` only requests `com.apple.security.application-groups` so AltStore / SideStore can sign with a free Apple ID (APNs and communication entitlements are omitted).
- `ios.yml` strips `NotificationService.appex` before packaging the sideloaded `.ipa` so only `App`, `ShareExtension`, and `ScreenShareExtension` consume App ID slots (3 total, within the free Apple ID limit).
- `gen-altstore-source.mjs` reads `Info.plist` usage strings and the entitlement keys from `App.entitlements` and `ShareExtension.entitlements`, so AltStore sees the same permissions the IPA declares.
- The targets take their bundle ids (`$(ZAM_BUNDLE_ID)` plus a suffix for each extension) and
  entitlements files from `ios/Zam.xcconfig`. The App Group is in `ZAM_APP_GROUP` too: the app's
  Info.plist publishes it as `ZamAppGroup`, which `AppGroup.id` uses when there is no
  `ALTAppGroups`.

## Signing with your own team

The defaults above belong to the official app, so a build signed with your own Apple developer team
needs its own ids. Put them in `ios/Local.xcconfig`, which `Zam.xcconfig` includes and git ignores:

```
ZAM_BUNDLE_ID = org.example.zam
ZAM_APP_GROUP = group.org.example.zam
DEVELOPMENT_TEAM = ABCDE12345
CODE_SIGN_ENTITLEMENTS = Signed/$(TARGET_NAME).entitlements
```

The files under `App/Signed/` name the App Group as `$(ZAM_APP_GROUP)`, which Xcode fills in when
it signs. The files next to each target keep the literal id because `ios.yml` and
`scripts/repack-ios-ipa.py` sign the sideloaded IPA with them directly. Leave `Local.xcconfig` out,
and nothing changes.

## Web to native storage

The web layer writes through `@capacitor/preferences`, which stores in `UserDefaults.standard` under
the `CapacitorStorage.` prefix. The extensions cannot read that domain, so `AppDelegate`
mirrors the keys in `AppGroup.mirroredKeys` into the App Group defaults on launch and on every
defaults change. The keys are:

- `matrix_session_record`, `matrix_session_accounts` (written by `src/lib/nativeSession.ts`)
- `matrix_hide_notification_body`, `matrix_ring_enabled`, `matrix_receipt_privacy`

`NotificationActions` writes the declined-invites list to `CapacitorStorage.moe.crafty.matrix.declined_invites`
in standard defaults, where `declinedInvites.ts` reads it.

## Plugins

`ZamViewController.capacitorDidLoad` registers:

| Plugin                | File                                                                   | Purpose                                                     |
| --------------------- | ---------------------------------------------------------------------- | ----------------------------------------------------------- |
| LinkPagePlugin        | `Plugins/LinkPagePlugin.swift`                                         | link previews (contract: `linkPageFetch.ts`)                |
| MediaSaverPlugin      | `Plugins/MediaSaverPlugin.swift`                                       | media saving (contract: `utils/saveFile.ts`)                |
| DebugToolsPlugin      | `Plugins/DebugToolsPlugin.swift`                                       | debug toggles, push log (contract: `debugTools.ts`)         |
| SharedFilePlugin      | `Plugins/SharedFilePlugin.swift`                                       | staged shared files, release and sweep                      |
| FileTransferPlugin    | `Plugins/FileTransferPlugin.swift`                                     | file transfer sink (contract: `matrix/fileTransferSink.ts`) |
| HistoryPrefetchPlugin | `Plugins/HistoryPrefetchPlugin.swift` (+ `HistoryPrefetchStore.swift`) | history prefetch, BGTask                                    |
| PluginSocketsPlugin   | `Plugins/PluginSocketsPlugin.swift`                                    | plugin raw sockets                                          |
| ProxyPlugin           | `Plugins/ProxyPlugin.swift`                                            | proxy, iOS 17+ (including call-signalling bypass)           |
| CallServicePlugin     | `Plugins/CallServicePlugin.swift`                                      | CallKit                                                     |
| AppBadgePlugin        | `Plugins/AppBadgePlugin.swift`                                         | app icon badge                                              |
| FolderPickerPlugin    | `Plugins/FolderPickerPlugin.swift`                                     | folder picker with security-scoped bookmarks                |
| GitRefsPlugin         | `Plugins/GitRefsPlugin.swift`                                          | git ref advertisement fetch (avoids GitHub REST limit)      |
| NativeVaultPlugin     | `Plugins/NativeVaultPlugin.swift` (+ `NativeVaultStore.swift`)         | SQLite vault outside WKWebView storage                      |
| WebBundlePlugin       | `Plugins/WebBundle*.swift`                                             | signed web-bundle OTA updates                               |
| ScreenSharePlugin     | `Plugins/ScreenSharePlugin.swift` (+ `ScreenShareExtension/`)          | ReplayKit Broadcast Upload Extension screen share           |

Plus `@capacitor/app`, `@capacitor/browser`, `@capacitor/preferences` and `@capacitor/push-notifications`
from the npm packages.

Not on iOS: `ApkUpdater`, `UnifiedPush`, and `PushDecrypt` (Android only),
and `PluginNative` (native code inside Zam plugins). The web layer gates these by platform through
`src/lib/utils/mobileNative.ts`: `isMobileNative()` for features with a port on both mobile
platforms, `isIos()` for iOS-only branches. Android-only features keep checking for `"android"`.

## Push

The sideloaded IPA has no `aps-environment` entitlement and the installer's re-signing would break
APNs anyway, so `src/lib/push.ts` never registers for APNs on iOS. `initIosSideloadPush` registers
whichever provider the user picked in Settings -> Notifications:

- **Bark** (recommended for calls): HTTP pusher, app id `moe.crafty.matrix.ios.bark`, pushkey = the
  Bark URL. Sygnal's `zam_relay_pushkin.py` posts to Bark: `call=1` + `level=timeSensitive` ring for
  calls, `id` = room id so a room keeps one notification, and `delete=1` for that id when the room is
  read elsewhere.
- **ntfy**: app id `moe.crafty.matrix.ios.ntfy`, pushkey = the topic URL, optional token. Calls go out
  as `Priority: urgent`. Each room and account has one `X-Sequence-ID`, so a newer message replaces
  the older one, and a read room gets `PUT /<topic>/<seq>/clear` (ntfy server 2.16+; whether the iOS
  ntfy app honours clear is not documented).
- **Push PWA** (`apns-pwa/`): a separate Matrix device in a Home Screen web app that decrypts in its
  service worker and hands taps off to the app through `moe.crafty.matrix://open`.

By default the pusher is `event_id_only`, so Bark and ntfy banners are generic. The opt-in "send
unencrypted through the gateway" toggle drops that, and the relay then shows sender, room and text
(encrypted rooms stay "Encrypted message"; "hide message text" sends `zam_hide_body`).

Taps open `moe.crafty.matrix://open?room=&event=&tag=[&call=1][&account=]`. `parseZamDeepLinkUrl`
reads it and `handleZamDeepLink` (`AppShell.svelte`) maps `tag` (or `account`) to the signed-in
account, switching to it first if another one is active. `call=1` joins the call only when `tag` is that
account's push tag or its push PWA's (read from the account's pushers); otherwise the room opens.

The notification permission is asked once a push mode is picked. It covers what Zam shows itself:
the icon badge (`AppBadgePlugin.swift`; WKWebView has no Badging API).

### Notification actions

`NotificationActions.install()` registers message (Reply, Mark as read), invite (Accept, Decline)
and call (Join, Dismiss) categories. They apply only to notifications Zam posts itself, which in the
sideloaded build means none from push: Bark, ntfy and PWA notifications belong to those apps.
Taps on Zam's own notifications reach `src/lib/utils/iosNotificationAction.ts`.

### Apple push (builds signed with your own team)

A build signed with `App/Signed/App.entitlements` (see "Signing with your own team") has
`aps-environment` and the communication and time-sensitive notification entitlements, keeps
`NotificationService.appex`, and gets APNs pushes. Nothing at build time tells the web layer which
build it is in, so `initPush` registers for APNs first (`src/lib/iosApns.ts`): a token means APNs,
and an error (no `aps-environment`) means the sideloaded relays above. Settings -> Notifications then
asks for the system permission instead of offering Bark, ntfy or the PWA.

The pusher goes to `VITE_PUSH_GATEWAY_URL` with app id `VITE_IOS_APNS_APP_ID` (default
`moe.crafty.matrix.ios`), which must be a Sygnal `apns` app for your bundle id and APNs key
(`apnsPayload` in `push.ts`). Xcode signs a development build with `aps-environment` `development`,
so that app needs `platform: sandbox`; an App Store or TestFlight export switches to production.
The extension fetches the event with the account named by `zam_tag`, applies the suppression rules of
`MatrixMessagingService.java`, logs to `push-log.txt` in the App Group, and mirrors
`MAX_FUTURE_SKEW_MS` / `MAX_GRACE_MS` (checked by `scripts/check-active-session-sync.mjs`).

Encrypted messages are decrypted on the phone. The extension cannot open the page's crypto store, so
`src/lib/pushKeys.ts` hands it the message keys through `PushKeysPlugin` (`App/Plugins/`): the keys
of the conversations in the timelines, each new key as it arrives, and the key to the account's
server-side backup. `Shared/PushDecrypt.swift` keeps them in the App Group, encrypted with a key in
the keychain, and only reads with them (Megolm, plus the `m.megolm_backup.v1.curve25519-aes-sha2`
backup for messages whose key reached another device first). It never creates, sends or uses up a key, so the
page's own encryption state cannot get out of step. Signing out clears them.

## Share

`ShareExtension` stages the items into `AppGroup.shareInbox/<uuid>/` with a `payload.json`. The app's
`ShareInbox` drains that folder when it attaches and when the app becomes active. It moves files into
`tmp/SharedIncoming`, builds the same payload shape as Android, and calls `window.__matrixShare`.
Stale shares (over 24 hours old) are discarded.

## Calls

CallKit runs in `CallServicePlugin.swift`. The web layer asks for the system call UI through the plugin.
`CallServicePlugin` configures `AVAudioSession` (`.playAndRecord`, `.voiceChat`) before CallKit activates the session, while WKWebView drives the WebRTC audio. `resume` and `releaseLockScreen` are intentional no-ops on iOS because CallKit owns hold and lock-screen presentation.
Incoming calls arrive as time-sensitive notifications, not PushKit VoIP pushes. CallKit rings only while
the app is in the background.

## Proxy

`ProxyPlugin` applies its settings through `WKWebsiteDataStore.proxyConfigurations`, which needs iOS 17.
Below 17 the settings are saved and the plugin reports "Proxy needs iOS 17 or later". On iOS 17+, `calls: "direct"`
adds call-server hosts to `ProxyConfiguration.excludedDomains` to bypass the proxy for signalling (WebRTC UDP media
already bypasses the WKWebView HTTP/SOCKS proxy).

`Shared/ZamProxy.swift` holds the settings (in the App Group, so extensions see them) and applies them to
native `URLSession` requests, each on its own account's credentials.

## CI and distribution

`.github/workflows/ios.yml` is reusable (`workflow_call`) and runnable by hand on any branch
(`workflow_dispatch`, default version `0.0.0`). It:

1. Builds the web app and runs `npx cap sync ios`.
2. Runs `xcodebuild` for the `App` scheme, Release, `generic/platform=iOS`, with code signing off.
3. Strips `NotificationService.appex` and ad-hoc signs the frameworks, `ShareExtension.appex`, and the app.
4. Zips `Payload/App.app` into `Zam-<version>.ipa` and uploads it as the `ios` artifact.

`release.yml` calls it only for a release whose native iOS code changed since the last release with an
IPA (`scripts/reusable-ios-release.mjs` compares `ios/App` and the Capacitor plugin versions). Every
other push repacks that release's IPA with the new web build and version on Linux
(`scripts/repack-ios-ipa.py`), so native changes are first compiled at release time: run `ios.yml` by
hand to check them earlier. The IPA is not a release gate: a
failed iOS build leaves the release without an IPA (`altstore` skips and the release download table keeps the bolded **Web app (PWA)** link). The `altstore` job writes `altstore/source.json` with
`scripts/gen-altstore-source.mjs` (icon from `altstore/icon.png`, IPA URL on the GitHub release, notes from
the CHANGELOG section). The `pages` job publishes it at `<pages-url>/altstore/source.json`.

Sideloaded IPAs are re-signed under the installer's team, so the project's APNs pushes cannot reach
them; push goes through Bark, ntfy or the push PWA instead (see "Push").

## Testing

There are no iOS unit tests. The TypeScript side (`iosNotificationAction.ts`, `push.ts`, `mobileNative.ts`)
is covered by Vitest where a pure module exists. Everything native needs a device: push delivery and
extension enrichment, notification actions, share, CallKit, and the proxy on iOS 17 or later.

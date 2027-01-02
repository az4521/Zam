# Notifications and push

## Notifications

A message whose push actions carry the `sound` tweak is "loud".

1. The timeline subscriber in `AppShell` plays the ping and records every notifying event.
2. The room — and every space/folder containing it — shows a red unread indicator.
3. If the actions **also** carry the `highlight` tweak, the message renders highlighted in the
   timeline. That is a distinct predicate on purpose — the default DM rule sets `sound` with no
   `highlight`, so treating them as one painted every message in a DM as a mention.
4. The inbox panel lists them, server-backed via `/notifications` once a probe succeeds; an
   unknown, unsupported or errored probe all render the local store.
5. Receipt events clear entries the user has now read.

Sliding sync sends a room that is not open only its newest message per response. The ones it skipped are
fetched back for their alerts (`recoverSkippedEvents`) when the server's counts say one mattered
(`shouldRecoverSkippedEvents`). Synapse reports zero for every count, so until a server has sent
a count above zero, every gap outside muted rooms is looked into.

A reply's notification also says what it answers ("↩ Bob: ..."), unless message text is hidden:
`utils/replyQuote.ts`, mirrored in `ReplyQuote.java` and `NotificationService.swift`. The line goes
under the message, as a closed notification shows the first one. On Android it is a line above,
because there the last one shows. An encrypted original is decrypted together with the reply
(`quoted` in `pushDecryptHeadless.ts`); iOS then shows only the name.

Page notifications, service-worker notifications and native notifications (Android, iOS) are **three separate
domains**. Anything that clears or routes a notification has to address all three, and a routing
decision must check which account the notification belongs to.

## Push

Three paths — foreground (in-app Notification API), background web/PWA (VAPID web push →
`static/sw.js`), and background native: Android (FCM → `MatrixMessagingService.java`, or encrypted → `UnifiedPushService.java`) or iOS
(sideloaded, so no APNs of its own: Bark, ntfy or the push PWA; a build signed with your own team gets
APNs, see [iOS](platforms.md#ios-ios)). FCM needs
a Sygnal gateway, and so does web push unless the homeserver sends it itself ([Push routes](#push-routes)).
**Both have live fallbacks compiled in**; the iOS Bark and
ntfy pushes go through Sygnal's relay pushkin (`sygnal/zam_relay_pushkin.py`). See
[ANDROID_PUSH_SETUP.md](../../ANDROID_PUSH_SETUP.md), which carries the wire shapes and the effective defaults.

Decrypting an Android push: the running page is asked first (`PushDecryptPlugin` →
`pushDecrypt.ts`), else a hidden WebView opens the crypto store itself
(`HeadlessDecryptor.java` → `pushDecryptHeadless.ts`), but only while no page holds the store's
Web Lock. **The page's JavaScript does not run while the app is in the background**: the WebView
holds a push's request until the activity resumes, even when Android thaws the renderer for the
push. So `backgroundRelease.ts` has the page let go after 10s hidden (unless a call, upload, outbox
send, live location share or voice recording is running): it stops the client and, once every
call already running inside the crypto engine has finished (`waitForCryptoEngineIdle`, which counts
them by wrapping `OlmMachine`'s methods), releases the lock, and the hidden decryptor handles every
push. Coming back restarts crypto in place
(`restartCrypto` clears the SDK's stopped engine and the client handlers bound to it, then
`initCrypto` again, waiting for the lock) and sync through the root page's `restartSync`. If that
fails the app reloads, with drafts carried across in sessionStorage. The hidden WebView is never
attached to a window, so `View.post` on it never runs: use a main-thread `Handler`. Logcat tag
`PushDecrypt` shows each push's path and the page's stage timings.

## Push on the Linux desktop

Opt-in. It starts Zam when it is **quit**. A running Zam syncs its open account and ignores that
account's pushes; a push for another account goes to the page (`desktop-push:message`), where
`inactiveAccountNotifier.ts` fetches the event and shows it. That notifier also polls each other
account's `/notifications` every 30 s, for those without push; both share the list of shown events.
continuwuity has no `/notifications` (404), so there only pushes can show another account's messages.
Main keeps pushes that arrive while no page takes them (a start, an account switch). The user's
UnifiedPush distributor (KUnifiedPush on KDE) delivers over D-Bus.

- `electron/unifiedPush.cjs` speaks the D-Bus protocol: version 2, falling back to 1.
- `electron/desktopPush.cjs` holds the setting and the registrations in `userData`
  (`desktop-push.json`) and pairs each endpoint with a Matrix gateway as Android does. The page only
  registers its account's pusher for the endpoint main reports (`initDesktopPush` in `push.ts`).
- **Every account has a registration of its own**, here and with UnifiedPush on Android (a connector
  instance named by the user id): the endpoint is the pushkey, so a shared one tells a homeserver
  that two accounts are one person's. The gateway is looked up over the account's own circuits. The
  page names the open account and all signed-in ones (`openDesktopPushAccount`); all of them are
  registered, and dropped on sign-out. The open account's client sets its own pusher, and
  `otherAccountPushers.ts` sets those of the others, for WNS and FCM addresses too. The
  registration all accounts shared up to 1.70.6 stays until each has its own endpoint. WNS and FCM
  give one address per installed app, so accounts share it there. The push server itself still sees
  one device connect for all of them.
- The distributor starts Zam through a D-Bus service file, `moe.crafty.matrix.UnifiedPush`, and
  **drops apps D-Bus can't start**. The Flatpak ships the file; elsewhere `desktopPush.cjs` writes it
  to `~/.local/share/dbus-1/services` and rewrites it at every start, since AppImages move.
- `zam --push-wake` has no tray icon and no visible window. `electron/pushWake.cjs` opens a hidden
  blank page, which passes the push to the service worker (`DESKTOP_PUSH`). The worker runs the same
  `handlePush` as for web push, but its notifications go back to main to be shown: in Electron a
  worker's `getNotifications()` never settles.
- The process leaves 5 s after the last push, or 10 minutes after it while a notification is up (a
  Linux notification can only be clicked while the process that showed it runs). A click, or the user
  opening Zam, turns it into the normal app (`startFullApp` in `main.cjs`).

Notifications Zam posts while it runs go through libnotify, which in a Flatpak uses the
notification portal, the same as those of a push-started process. One the system refuses is logged
(`[notify]`), and Settings > Notifications has a test that says so. One that Zam itself holds back
logs its reason (`[notifications] not shown`, `notShown` in `AppShell.svelte`).

Pop-ups (`desktopAlertMode`) and the taskbar flash (`taskbarFlashMode`) are separate settings, for the
whole device. They apply while Zam runs; a push that starts a quit Zam does not look at them.

## Push routes

UnifiedPush (Android, Linux), browsers and Google on Android take pushes by one of these routes. The user picks one under
Settings > Notifications (`PushRouteSettings.svelte`), which also says whether pushes are encrypted
(`pushProtection`) and lists the servers in use and what each can read. The choice is per device. `utils/pushRoute.ts` has the rules, `pushRoutes.svelte.ts` the state.

| Route     | Chain                                              | Who reads the ids, unread count and tag |
| --------- | -------------------------------------------------- | --------------------------------------- |
| `direct`  | homeserver → push server → device                  | nobody (MSC4174)                        |
| `relay`   | homeserver → our Sygnal → push server → device     | Sygnal                                  |
| `gateway` | homeserver → Matrix gateway → push server → device | both; UnifiedPush only                  |

- **Automatic** takes `direct` if the homeserver offers it and it works, else the push server's own
  gateway, else `relay`, else the public gateway. Any other choice is **never swapped** for another
  route: if it is not possible, the device gets no pusher and Settings says so.
- **Google (`initFcmWebPush` in `push.ts`)** takes Web Push for apps too. `embedded-fcm-distributor` makes
  the app its own UnifiedPush distributor: it registers with Play services for the sender's key, as Chrome
  does, which Firebase's own library can't. So the code after that is UnifiedPush's, each account has its own
  address, and no Firebase project is involved. For Google, `gateway` means **plain FCM** through our Sygnal
  (`fcmToken` in `PushAddress`), the fallback of Automatic: an account keeps that pusher until the encrypted one is
  known to work.
  A new address is left alone for 20 seconds (`SETTLE_MS`), with plain FCM meanwhile: some of Google's
  servers answer 410 for it at first, and homeservers and relays then drop the pusher for good. A direct
  pusher the homeserver dropped is set again while its confirmation is awaited (`isConfirmed`). Continuwuity
  sends pushes that carry only ids as not urgent, so Automatic passes over its direct route (`slow`).
- **Google holds a push back while the phone sleeps unless it has `Urgency: high`.** Homeservers set that;
  Sygnal's own `webpush` app never does, and drops pushes after 15 minutes. So before Automatic uses the relay
  with Google, the app sends itself a push through it (`testRelayIfDue`, `WebPushTest.java`) and looks at the
  priority Firebase reports. Our Sygnal needs `sygnal/zam_webpush_pushkin.py` to pass. The result is kept for a
  week, a failure for a day.
- Firebase's service sees the Web Pushes as well (`getRawData()`), still encrypted, and only logs them.
- **Whoever sends has its own key (VAPID)**, and a registration is made for one. So another route means
  another registration: a new token on Linux, a new instance registration on Android, a new subscription
  in a browser. `hasWrongVapid` finds those to replace.
- **Confirming a direct pusher.** The homeserver sends nothing to it until the token of a test push comes
  back (`/pushers/ack`). That is answered where the push arrives: `ackPusher` in
  `MatrixMessagingService.java`, `confirmPusher` in `static/sw.js`, or the page for the desktop app. The
  page watches `activated` in `GET /pushers` for a minute and removes the old pushers only then. If it
  never comes, Automatic uses another route and tries again after a day.
- **Servers know a pusher by its pushkey**, not its app id: deleting a stale one with the same key under
  another app id deletes the new one. `direct` and `relay` have the same pushkey, so they share an app id.
- **A browser has one subscription for all accounts**, so `direct` needs all of them on one homeserver.
- Who decrypts: the connector library on Android, the browser, and `electron/webPushCrypto.cjs` on Linux,
  where each account's keys are in `desktop-push.json`. The page never gets the secret one.
- Encrypted pushes have their fields at the top level, without `devices` or `counts`. continuwuity puts
  `unread: 0` on some that name an event, so that does not count as "read".
- What homeservers can do is asked at every start (`m.webpush` or `org.matrix.msc4174.webpush` in
  `/capabilities`). tuwunel has it on; in continuwuity it is `msc4174` under `[global.experiments]`, off by
  default. To test against a local one, set `ip_range_denylist = []` and give the push server a
  certificate from a CA in `SSL_CERT_FILE`.

## Push on Windows

The same setting and the same `--push-wake` process as on Linux, with another carrier: the Windows
Push Notification Services (WNS). Installed builds only, as a portable one has
no fixed path to start. Unlike on Linux it is **on by default**: `signedIn` in `windowsPush.cjs` sets it
up once an account with notifications on is there.

- Windows only starts packaged apps for a push, so `native/push-wake/zam-push.exe` keeps running
  (about 2 MB) and waits for them, started by Zam and, in installed builds, at login (the `Run` key).
  It hands each push to Zam over a named pipe. With no Zam listening it starts the command line kept in
  `HKCU\Software\moe.crafty.matrix\Push\<pipe>`, but not for a push that only moves an unread count.
- It talks to Windows through `Microsoft.Internal.FrameworkUdk.dll` (0.9 MB, shipped beside it, pinned
  in `scripts/build-push-wake.mjs`), the undocumented layer under the Windows App SDK's own push
  component. The documented way needs the 107 MB Windows App Runtime installed on the PC.
- `electron/windowsPush.cjs` listens on that pipe and asks for a new channel at every start and once a
  day (channels last 30 days).
- The pusher uses app id `moe.crafty.matrix.windows` and our Sygnal, where
  `sygnal/zam_wns_pushkin.py` holds the Entra app's secret. `REMOTE_ID` in `windowsPush.cjs` is that
  app's enterprise application, so another Sygnal needs its own Entra app and its own build.
- WNS gets event and room ids and counts, never content.
- These notifications have a reply field (Electron has none on Linux). `pushWake.cjs` hands the reply to
  the worker (`DESKTOP_REPLY`), which sends it with `pushReplyHeadless.ts`, as Android does, so Zam does
  not open. One that did not go out comes back as "Reply not sent", and a click puts it in the composer.
  Once the process has become the full app, the page sends replies instead (`desktop-push:reply`).
- Closing a toast erases a half-typed reply in it, and Windows does not say when someone types. So a new
  message is added to the room's toast while that is on screen: `zam-push.exe retext` changes the text in
  place, which Electron cannot. An added message does not pop up, so one that comes when the toast is in
  the Action Center gets its own, and the last few there stay (`makeRoom` in `electron/pushWake.cjs`).
- They keep working in the Action Center after the process has left. Windows then starts
  `Zam.exe -Embedding` and hands over the toast's arguments and the typed text, so
  `electron/wakeToast.cjs` writes the toast itself, with the room in those arguments. A click opens the
  room; a reply is sent without a window. That process asks for the single instance lock only once it has
  the reply, so when another Zam runs, the lock request passes the reply on to it.
- Windows finds Zam through the Start menu shortcut and `HKCU\Software\Classes\CLSID`, both written by
  Electron. To test this, start the test app from outside any packaged (MSIX) app: programs started inside
  one get private copies of those, which Windows does not look at.
- To test it against a local homeserver, put https in front: the worker ignores http homeservers.

## Service worker (`static/sw.js`)

`initServiceWorker()` lives in `client.ts` but is called from the route on login/restore. The
worker has four jobs:

1. **Auth store** — holds the access token in an IndexedDB `matrix-sw/auth` store, fed by
   `postMessage` (`SET_AUTH` / `CLEAR_AUTH` / `SET_NOTIF_PRIVACY`). Writes are serialized through a
   promise chain so concurrent handlers can't persist out of order.
2. **Media auth** — Matrix media needs an `Authorization: Bearer` header that `<img src>` can't
   send, so the worker injects it. Deliberately narrow: only pathnames under
   `/_matrix/client/v1/media/`, only element-initiated requests, and only when no `Authorization`
   header is already present, so the token can't leak onto other homeserver APIs.
3. **A no-referrer proxy** for `video.twimg.com` and `video.bsky.app`.
4. **Web push** — receives `event_id_only` payloads, re-fetches the event to build a real
   notification, honours the mirrored "hide message text" privacy flag, and clears a room's
   notification when the unread count reaches zero. iOS Home Screen apps ask the relay for event pushes
   only (`eventsOnly` in `pushRoute.ts`), as iOS shows the placeholder of a push that has nothing to show.
   Chats read and messages deleted elsewhere are then cleared at the next message or when Zam opens:
   the page sends `CLOSE_READ_NOTIFICATIONS` when it comes into view and after a read. The worker also
   sets the app icon badge, from the notifications it shows. It tells open pages (`APP_BADGE_SET`), and
   a page in view then sends its own count again (`PwaIntegration.svelte`).

It also mirrors, **by hand**, `src/lib/utils/activeSession.ts` (the account-data heartbeat that
suppresses notifications on idle devices). `MAX_FUTURE_SKEW_MS` and `MAX_GRACE_MS` are copied into
`static/sw.js`, `MatrixMessagingService.java` and the iOS notification service extension. The copies
must move together: `scripts/check-active-session-sync.mjs` runs in `npm run build` and fails the build
when any of them drifts. `activeSession.test.ts` pins the TypeScript constants.

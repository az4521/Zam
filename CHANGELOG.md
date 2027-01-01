# Changelog

Human-readable release notes. The `## v<version>` section for the released version is pulled into
the GitHub release body automatically (see `.github/workflows/release.yml`); the auto-generated
commit list is appended below it.

## v1.70.13

✨ **New**

- **Show all chats in Home**, a new option in the appearance settings. A # button then opens the rooms that are not in a space. Thanks to victorewik for building it.
- **Hide Home when it is empty**, an option for when Direct Messages are separate from Home and all your rooms are in spaces. It is off by default. Thanks to geoffder.
- **A classic room list without messages**, with just the picture and name of each room. In the classic lists you can also choose large, medium or small pictures. Thanks to geoffder.
- **The settings search finds plugin settings** and opens the plugin's form at the right place.
- **Smoother on iPhones.** The iPhone app can go above 60 frames per second on phones that support it, and shows fewer animations in Low Power Mode. Thanks to dlrudie.
- **More defaults for people who host Zam themselves.** `default_settings` in `config.json` sets the default for 24 more on/off settings, and `hide_empty_home` hides an empty Home. People can still choose for themselves. Thanks to geoffder.
- **More for people who build the apps themselves.** You can set a default homeserver, and sign the iPhone app with your own Apple team without changing the project files. An app signed that way can get notifications directly from Apple, with encrypted messages readable in them. Built with Xcode 27.1, it also uses the space around the clock and camera on iOS 27.1. Thanks to dlrudie.
- **New debug settings**: low-memory photo decoding (on by default on iPhones and iPads), and on desktop, GPU experiments with a video test and a log for tracking down video problems.

🔄 **Changed**

- **Photo editing is now in the attachment settings.** The crop button no longer covers the photos waiting in the message box.
- **Switches and the call window move more smoothly.** Thanks to dlrudie.

🐛 **Fixed**

- **Messages show their newest edit.** Sometimes an older edit stayed on screen, also in reply previews.
- **Fewer crashes on iPhones.** Rooms with many encrypted photos use much less memory, a GIF video that fails no longer restarts without end, and stickers placed on messages no longer have a shadow there.
- **The iPhone app supports the way iOS 27 starts apps.** Thanks to dlrudie.
- **The badge on the app icon is corrected when you come back to Zam**, and notifications of chats you have read are closed. Thanks to geoffder.
- **10-bit video should now play on NVIDIA graphics cards in the Flatpak.** It ended in "Playback failed" before.
- **The exit full screen button no longer covers part of a widget.**
- **Widgets and videos leave full screen together with the window** on desktop, for example when you press F11.
- **AVCS pictures play as often as the file says**, instead of always repeating, and their download button sits in the corner.
- **Keyword notification settings show the whole keyword on phones.**

## v1.70.12

🔒 **Security and privacy**

- **Notifications on Android are now encrypted on their way through Google.** Google then only sees when a push is sent and how big it is. If your homeserver supports it, nobody in between can read your pushes. Otherwise they go through a relay, which can see the room and message ids. Pushes never contain message text. If encrypted pushes don't arrive in time on your phone, Zam goes back to the old kind. You can see and change the route in the notification settings.
- **The push route list is clearer.** Each server now says whether it can read your pushes, Google is called by its name, and a route that is only partly encrypted has its own amber icon instead of a green lock.

✨ **New**

- **Edit photos before you send them.** Crop, rotate or flip a photo while it waits in the message box. You can change or undo it until you send.
- **Make emoji and stickers right from the pickers.** Choose a picture, crop it, name it, and add it to your own pack or to a room's pack you can edit.
- **Hide emoji codes**, a new option in the Messages & Media settings under Writing. Custom emoji in the message box are then shown as just the picture, without the code. It is off by default. Thanks to geoffder for building it.
- **More kinds of pictures are shown**: AVCS, HEICS and AVCI files, and HEIC pictures that were sent as plain files.
- **MKA audio files play in the chat.** Audio that can't be played now says so.
- **Any UnifiedPush server works with the encrypted relay**, also one you host yourself.
- **The push gateway's source code is linked** in the About settings and the self-hosting guide.

🐛 **Fixed**

- **Custom emoji with a dash in their name are sent as emoji**, not as their code. Thanks to geoffder.
- **Turning notifications off while the push route is changing** no longer leaves some of them coming.

## v1.70.11

🔒 **Security and privacy**

- **SVG pictures can't load anything from the internet.** Some links got past the check before, which mattered when an SVG was opened on its own. SVGs you pick, share or add to a pack are now checked too.
- **See whether your pushes are encrypted.** "Route in use" in the notification settings now says so plainly, and marks each server in between with a closed or open lock.

✨ **New**

- **A floating message box**, as an option in the appearance settings. The chat then reaches the bottom of the screen behind the message box. It is off by default. Thanks to geoffder for building it.
- **Open room settings from the room header**: in the "⋯" menu on phones, and in the room info popup. Thanks to geoffder.
- **Right-click a search result** to open the message menu.
- **Download photos and videos from tweets** with a button on them.
- **More options for people who host Zam themselves.** `disable_registration` hides the Register link, `disable_federation` hides options about other servers, and `floating_message_box` turns the floating message box on. `disable_custom_homeserver` now removes the server field from sign-in. Thanks to geoffder for most of these.

🔄 **Changed**

- **Widgets you opened recently open faster again**, because Zam keeps them in memory.

🐛 **Fixed**

- **The message box stays above the on-screen keyboard on iPhones**, also with keyboards from the App Store. Thanks to geoffder.
- **The last messages stay in view when the message box grows**, in threads too. Thanks to geoffder.
- **No more "New message" notifications on iPhones when only the unread count changed.** Thanks to geoffder for finding the fix.
- **Spoilers are visible on the AMOLED theme**, and you can read them while you edit a message.
- **Scrolling back to an SVG with animations inside it no longer freezes the app.**
- **Tall SVGs no longer have an empty gap beside them.**
- **SVGs keep more kinds of embedded pictures**, such as HEIC, BMP and TIFF.
- **Plugins that replace links now work for GIF sites** such as Tenor.

## v1.70.10

🔒 **Security and privacy**

- **Choose the route your pushes take**, in the notification settings, for UnifiedPush and browser notifications. Zam shows the servers in use and what each of them can read. If your homeserver supports it, pushes can come from it directly and encrypted, so nobody in between can read them. Automatic picks that route where it works.
- **UnifiedPush messages can be encrypted on Linux too.** Before, they always went through a Matrix gateway unencrypted. They never contain message text.
- **See who shared the key to an earlier message.** An inviter can share the keys to a room's earlier encrypted messages with you. The shield on such a message now names them, and you can press it to read its text on a touchscreen. The invite panel and the history setting also say that earlier messages may be shared.

✨ **New**

- **Turn short videos into emoji and stickers.** An MP4 or WebM of up to 20 seconds and 8 MB becomes an animated image when you add it to a pack.
- **Recently used emoji sync with other Matrix apps** that support the standard list. Your current list is moved over.
- **Emoji with the same name in two packs can both be used.** The second one gets the pack's name added, like `:cat/my_pack:`.
- **Rotate placed stickers all the way around.**

🔄 **Changed**

- **Emoji and sticker packs follow the Matrix standard**, so they work better with other apps. New names can only have letters, numbers, underscores and hyphens. Old names still work.
- **Corners are rounded the same way everywhere**, and a theme's CSS can change them.
- **The chat button in a call is an icon again**, like the buttons next to it.
- **Calls ask your homeserver for its call servers first**, the way newer Matrix versions do it. The older way still works.

🐛 **Fixed**

- **The chat no longer jumps while you scroll back on iPhones**, and images keep their space while they load there and in other WebKit browsers. Thanks to geoffder for fixing it.
- **You can leave a full screen widget again on desktop**, with the exit button or Escape.
- **Emoji and stickers that are MP4 or WebM videos are shown** instead of a broken image.
- **SVG pictures keep the fonts and the JXL and AVIF pictures inside them.**
- **A slow or failed transfer of message keys no longer stops an invite** or makes joining a room look failed. A failed download is tried again.
- **Joining an encrypted room by its address after an invite gets the shared keys too**, so you can read its earlier messages.
- **The settings recognise invite blocking on servers with Matrix 1.18** and no longer say that only Zam hides the invites.

## v1.70.9

✨ **New**

- **Forward a message to several chats at once**, with your own message added if you like. If a chat can't be reached, only that one stays selected so you can try again.
- **Read a voice channel's text chat without joining the call**, from the chat button in the room list or "Open chat" next to "Join Call".
- **Updates show their download size** in the update prompt and on the About page, so you can decide whether to wait for Wi-Fi. Linux installers don't show one.

🔄 **Changed**

- **Choosing a chat to forward or share to is easier.** Direct messages and rooms have their own columns on desktop, and a filter on phones. Chats with recent activity come first, and rooms you can't post in are left out.
- **The button for the text chat in a call is now labelled "Chat"** and has a dot when there are unread messages. It used to be a plain X.

🐛 **Fixed**

- **Jumping to the newest message from far back no longer freezes Zam**, and neither does sending a message from there.
- **Deleting an emoji or sound pack works again**, and so does evening out the volume of a sound pack. Zam asked for confirmation and then did nothing.

## v1.70.8

✨ **New**

- **Notifications show what a message replies to**, with the name and a short quote. The quote is left out when message text is hidden.

🐛 **Fixed**

- **Android notifications show the message again** instead of "sent a message". Since 1.70.7, Zam could not fetch missing message keys while it was closed. Replying from a notification and renewing an expired sign-in failed for the same reason.
- **All your accounts get UnifiedPush notifications without being opened first**, on Linux and Android. If a push address changes on Windows or with Google's push service, your other accounts now follow it too.
- **Turning off notifications for a device stops the pushes of all its accounts**, not only those of the open one.
- **Stars like ★ and other plain symbols are shown as text** instead of broken images.

## v1.70.7

🔒 **Security and privacy**

- **Your other accounts use their own Tor circuits too.** With separate circuits on, only the open account was kept apart. Checking for messages, sign-in refreshes, media and pushes for the other accounts went out on the open account's circuits.
- **A separate UnifiedPush address for each account**, on Linux and Android. With one shared address, a homeserver could tell that two accounts belong together. Open each of your accounts once to finish the switch.

✨ **New**

- **Joins of people who can't send messages are hidden**, so they no longer fill announcement rooms. You can show them again in the messages settings.
- **Pop-up notifications and the taskbar flash are separate settings.** Turning off the flash no longer turns off notifications. Both start from your old choice.
- **Send a test notification** from the notification settings, to check that your system shows them.
- **Plugins can use the profiles Zam has already saved**, so they can show them at once and don't download them a second time.

🔄 **Changed**

- **Flatpak notifications go straight to the desktop's notification service**, and the log says why a notification was not shown.

🐛 **Fixed**

- **Pushes for your other accounts are shown while Zam is open**, not only after you quit it.
- **Zam no longer takes the focus when it restarts itself**, for example after an update, while you are using another app.
- **Short messages like "Message text copied" appear above the message box** instead of covering it.

## v1.70.6

✨ **New**

- **Username and password for proxies**, on desktop, Android and iOS. This includes SOCKS5 proxies.
- **Separate Tor circuits per account.** Zam can sign in to the proxy with random credentials for each account and server, so Tor uses a different circuit for each. On iOS the circuits are separate per account only.
- **Noise suppression on an NPU (experimental).** FastEnhancer can use the computer's AI chip, which frees up the CPU and GPU. Off by default, and only in the desktop app, on Windows 11 24H2 or macOS 14.4 and later with a supported chip.
- **Plugins can make web requests to sites that block other pages (CORS)** in the desktop app. A plugin has to list the sites it may reach, and the requests go through your proxy without cookies.

🔄 **Changed**

- **Zam leaves the GPU to your game.** While a game runs, FastEnhancer moves to the CPU, and animations and silent looping videos stop while Zam is not focused. This needs game detection, or Steam or Discord presence.

🐛 **Fixed**

- **Restarting without the GPU when a game makes it crash** now works for crashes it used to miss. Zam also remembers those games and restarts as soon as one starts. The option has a clearer name, and the settings tell you when Zam can't see your games.
- **Link previews keep their image** when the preview reloads.
- **Loaded thumbnails are no longer hidden behind their blurred placeholder** while the full image downloads.

## v1.70.5

✨ **New**

- **Plugins can prove your Matrix ID to a server** without full access to your account. A plugin has to declare this as its own `openid` permission.

🐛 **Fixed**

- **Edited messages show their newest text everywhere**, including in unread rooms you had not opened yet. Your own edits also show when the device clock is behind, and deleting the newest edit brings back the one before it.
- **Deleted messages also disappear** from rooms loaded ahead of time, from the view you get by jumping to a message, and from reply previews.
- **A new message no longer erases a reply you are typing in a Windows notification.** It is added to the notification while that is on screen.
- **Home no longer counts rooms that have their own avatar in the rail.** An unread DM showed its count twice.

## v1.70.4

🔒 **Security and privacy**

- **Replies from a notification could be sent without encryption.** If you replied while Zam was still starting, the reply could go out unencrypted in an encrypted room. Zam now waits until the room has loaded, and does not send if it cannot tell whether the room is encrypted. A reply that already went out this way stays readable on the server unless you delete it.

✨ **New**

- **Notifications while Zam is closed on Windows.** On by default in the installed version, and you can turn them off in the notification settings. The portable version does not have them. This is new and has had little testing.
- **Reply from those notifications** without opening Zam, also later from the Action Center. A reply that could not be sent comes back as a notification, and clicking it puts your text back in the message box.
- **Plugins for everyone on a self-hosted Zam.** Put plugin folders or zips into `plugins/` next to `index.html`, and the web app installs them for all users. Each user can still turn one off.

🐛 **Fixed**

- **Direct file transfers work with newer LiveKit and Synapse servers.**
- **The switch knob keeps its place** when the interface scale is changed on phones.
- **All loading placeholders have the same soft edges.**

## v1.70.3

✨ **New**

- **Ignore someone for a set time.** Zam stops ignoring them when the time is up.
- **Custom emoji from all your rooms.** Typed shortcodes now find the packs of every room you are in. Sending one enables its pack everywhere, and you can undo that.
- **Unread DMs are hard to miss.** Every unread DM message counts in red, unread DMs show their avatar under Home, and the menu button on phones has a dot for mentions, unread DMs and invites.
- **Neighbouring hidden messages collapse into one block.** Messages from ignored and blocked people can be shown and hidden again together.
- **Camera and screen share icons in the voice channel list**, for the call you are in.
- **Notifications while Zam is closed on Linux**, through a UnifiedPush distributor such as KUnifiedPush. This is new and has had little testing.
- **Plugins can add sites for tweet cards**, such as embed mirrors and Nitter instances.

🔄 **Changed**

- **Squarer corners and the earlier theme colours.** Shared themes look the same on phones and desktop, and theme codes from the last versions still work.
- **Smoother drawers on phones.** Swiping them does far less work, and you can grab one while it is still moving.
- **A faster GIF picker.** Still pictures show at once, GIFs keep their place while more load, and a search keeps the old results until the new ones arrive.
- **Profiles open at once**, from a copy on the device that is then refreshed.
- **Tidier settings.** Rows are flat with dividers, dropdowns are visible in the AMOLED theme, and the Security & Sessions page lines up.
- **Tweet cards leave out the mentions at the start of a reply.**

🐛 **Fixed**

- **Your other accounts keep notifying you** while Zam is open, and keep their pictures in the account switcher.
- **Edits made before a message was loaded now show.**
- **File transfers offer a direct link when the call server refuses.** Zam asks first, because a direct link shows each side the other's IP address.
- **Favourite GIFs starred from the chat have thumbnails.**
- **Menus stay inside the window.**
- **Cards in your own message bubbles are readable**, and text fields no longer push the button beside them out.
- **Emoji suggestions match the emoji in the chat** and no longer flicker while you type.
- **Mentions are no longer spell checked**, and names that start with @ no longer get a second one.
- **The hand cursor shows on everything clickable again.**
- **No more light frame round images that are still loading.**

## v1.70.2

🔄 **Changed**

- **A Done button in the photo sheet of the phone apps.** It appears once you pick a photo or video, shows how many you picked, and closes the sheet.

## v1.70.1

✨ **New**

- **Ignore someone without blocking them.** Their messages collapse and can be shown one at a time, DMs and invites with them are hidden, and they no longer notify you or count as unread. Blocking still stops their messages on the server.
- **Pick photos and videos from a grid in the phone apps.** The + button opens a sheet with tabs for media, files, the camera and other actions.
- **Record a video from the attachment menu** on Android.
- **Playback speed for voice messages.** Choose 1x, 1.5x or 2x, and Zam remembers it. Every voice message now has a seek bar.
- **Notification buttons at the top of the room and space sheets** on phones.

🔒 **Security and privacy**

- **Lost room keys are only sent again to people the key was meant for.** Someone who joined later can no longer use a key request to read earlier messages. Keys made before this update can only be sent again to your own verified sessions.
- **A call link from another app or website can no longer join a call for you.** It opens the room instead. Call notifications still join.
- **Pages embedded in the iOS app can't reach its native features**, and embedded pages on desktop can't open call windows.
- **Other Android apps can't make Zam share its own private files.**
- **Signing out removes more from the device**, including recent notification texts, scheduled messages, cached rooms and the second copy of the encryption keys.
- **Old notification pictures are deleted when the app starts.**

🔄 **Changed**

- **Tidier settings.** Lists, dropdowns and choices share one style, pages no longer jump while they load, and the settings window on desktop is wider. Switching between settings pages is instant.
- **Settings search scrolls to every result**, and sits in the top bar on phones.
- **The same hover everywhere**, which is now visible in the AMOLED theme too.
- **The message menu fits on phones without scrolling**, with reply, thread, forward and edit in one row.
- **Faster start and smoother chats.** Zam does less work while it starts, and when images and code blocks scroll in.
- **Attaching many photos uses far less memory**, and the app stays responsive while they are prepared.

🐛 **Fixed**

- **Saving large files no longer crashes the Android app**, and a full device gets its own error message.
- **Files with common names save again on Android** after many downloads with the same name, and a failed save no longer replaces the app with the image.
- **The camera opens from the attachment menu on Android.**
- **Deleting or editing the first message of a DM invite** now also changes the copy shown on the invite.
- **An account you signed out of no longer comes back** if you close the page right after.
- **Rooms in a sub-space you haven't joined no longer show in Home**, and profiles list all the rooms you share with someone.
- **GIFs play in galleries in the chat.**
- **The emoji and sticker panel opens without flicker**, and emoji are sharper.
- **Sheets and pages slide in without a flash or a bounce** on phones.
- **The chat stays still below an image that changes size.**
- **The search key on the phone keyboard starts the search.**
- **Custom emoji show in reply quotes.**
- **Android no longer offers to fill in your password** when you open the Account page.
- **People have the same avatar colour in the DM list and the chat.**
- **Polls show properly in the notification list.**
- **More of the settings are translated.**
- **Small visual fixes**, such as unread badges touching the edge of the room list, the sidebar line reaching into the status bar, thin code text on Android and outlines flashing with reduced motion.

## v1.70.0

✨ **New**

- **A reworked phone interface.** Settings, room settings, Explore rooms, threads and new polls open as full pages that slide in, with a back arrow at the top. Menus, dialogs and choice lists open as sheets from the bottom of the screen and stay above the keyboard. Thanks to KraXen72 for building it.
- **Settings are easier to scan.** They are now grouped rows with icons, short hints and switches, on desktop too. Room settings use the same list and show their current values.
- **DM invites are hard to miss.** They count in the Home badge (or the Direct messages badge if you split Home), and the newest three show at the top of the list.
- **See the first message of a DM invite before you accept it.** It is sent end-to-end encrypted, and shows when the person inviting you uses this version or later.
- **Hide unread dots for muted rooms.** A new setting in Settings > Appearance, off by default. Mentions and rooms you mark as unread still show.
- **One panel for emoji, stickers and GIFs on phones.** It stays open as you switch tabs, and keeps what you typed in the search.
- **More colours for custom themes.** Raised rows, raised rows in sheets, secondary buttons and switches that are off can each have their own colour.
- **Show your password while signing in**, with a new button in the password field.

🔄 **Changed**

- **Zam draws behind the system bars on Android and iOS**, and the bar icons follow your theme.
- **Easier to use by touch.** Switches and the buttons in the room header and message box are larger, buttons light up only while pressed, and controls that needed a mouse to appear can be reached on touchscreens.
- **The on-screen keyboard's Enter key says what it does**, such as search, next or send.
- **Pick permissions by role name on phones**, from a list of the room's roles.
- **Notifications are grouped by day**, with a dot on unread ones and the room's name on invites.
- **Threads show who replied**, and forwarding a message shows where each room is.
- **Direct messages and group chats no longer have a # in front of their name.**
- **A softer highlight for the selected room**, and matching menus, buttons, fields and polls across the app.
- **Deleting an emoji or sticker pack asks in Zam's own dialog.**
- **Security status says when recovery is what's not set up.**
- **The apps no longer talk about "your browser".** If the microphone or camera is blocked, they point you to the system settings.

🐛 **Fixed**

- **Copy image copies the full-size picture again on desktop**, and JPEGs stay JPEGs when you paste them into apps that support it.
- **Large phone photos you send load using their own preview**, so they no longer fall back to a separate WebP thumbnail.
- **Opening a thread no longer selects its first message.**
- **No more extra blank lines around lists, headings and code** in messages.
- **Mentions have a straight edge** that doesn't shift the text.
- **Jump and Unpin are always visible on touchscreens** in pinned messages.
- **Room settings show the server's member count.**

## v1.69.15

🔄 **Changed**

- **Tidier plugin settings.** The toggles in Settings > Plugins line up, and plugin names have more room on phones. The auto-update choice now has a visible label and says what the default currently does.

🐛 **Fixed**

- **New messages no longer appear above older ones** when you open a room after missing some of its messages. This could happen on matrix.org and other Synapse servers.
- **Windows updates install when Zam is slow to quit.** The installer now closes Zam and waits for it before replacing its files.

## v1.69.14

✨ **New**

- **Plugins can change a file before it is uploaded.** This makes the new Video compressor plugin possible, which shrinks large videos on your device before they are sent. The first half of the progress bar shows the plugin's work, and the second half the upload.
- **Cancel a share that is taking a while.** Sharing files to Zam from another app now shows a notice while they send. Cancelling puts whatever wasn't sent in the message box.

🐛 **Fixed**

- **Scrolling no longer gets stuck after you open a room from a notification.**
- **Rooms are marked as read when they open with the newest message on screen.** They could stay unread until you scrolled or touched the chat.
- **Dragging a sticker on mobile no longer opens the menu of the message under your finger**, and a long press no longer interrupts the drag.

## v1.69.13

🔄 **Changed**

- **Emoji-only messages are back to their earlier size.** Emoji beside text keep the larger size from 1.69.12.

🐛 **Fixed**

- **Emoji beside text line up with it** instead of sitting slightly low.
- **SVG pictures show in Android notifications**, including stickers and avatars.
- **Captions show in Android notifications.** A picture with a caption, such as a game invite, showed only the picture.
- **Transparent pictures no longer turn black in Android notifications**, and small graphics stay sharp.

## v1.69.12

🔄 **Changed**

- **Bigger emoji.** Emoji beside text and in emoji-only messages are now larger. Lines with emoji stay as tall as plain text.
- **Photos and screenshots you send look sharp sooner while they load.** Text and edges in a JPEG come first, and colour detail follows. The finished picture is the same.
- **Samsung screenshots are cleaned too.** Removing metadata from images you send now works on them. Motion photos are still left as they are.

🐛 **Fixed**

- **Cameras from someone's second device show up** when that device joins the call with Element Call.
- **Element Call no longer gets kicked from a call** by joining the same call server twice, and Zam no longer shows you to yourself as another person.
- **The camera button keeps working when someone joins from another app.** It could show your camera as off while it was still on, and pressing it started a second camera you couldn't stop.
- **The call card appears as soon as a call starts** in the room you have open. Old calls that never ended properly no longer mix with new ones.
- **YouTube videos and maps work on self-hosted Zam.** With the Docker image, YouTube showed error 153 and maps showed "Access blocked".
- **A picture's caption made only of emoji** uses the large emoji size.

## v1.69.11

✨ **New**

- **Collapse the sections of the room list.** Favourites, Rooms, Direct messages and the other headings now fold up when you click them, like a space's categories. The room you have open stays visible, and a dot on the heading shows hidden unread messages (red for mentions).
- **See who is in an ongoing call from the chat.** The call card in the chat now shows the pictures of the people in the call.
- **Open someone's profile from the top of a DM.** Clicking their picture or name opens their profile card. Clicking the topic still opens the room info.
- **Lattice users count as viewers.** People watching a screen share from Lattice show up in its viewer list, and Lattice users can see when you are watching theirs.
- **Home page links for self-hosters.** `config.json` can list links, such as your website or webmail, to show on the home page. See SELF_HOSTING.md.
- **Share sound with your screen on macOS and PulseAudio.** Screen shares can now carry sound on macOS 13 and later, and on Linux systems that use PulseAudio instead of PipeWire.

🔄 **Changed**

- **Encrypted videos, GIFs and audio of any size play while they download.** Small files used to wait for the whole download. Short videos no longer download again when you replay them, and large videos use less bandwidth while paused.
- **Lower memory use.** Zam frees the memory used by message search when you aren't searching, and the desktop app cleans up after itself when its window is open but unused.

🐛 **Fixed**

- **Camera and screen share work together again.** With the GPU H.264 profile fix on, the second video you started showed as a black tile for everyone else.
- **The viewer count on a screen share no longer stays at 0** in calls with Element Call or Element X. Those apps don't say what they are watching, so their users are listed as "may be watching".
- **Linux screen shares no longer miss some apps' sound.** Flatpak apps such as Waterfox could be left out of the share and the app list, and sharing all sound could be silent with a virtual audio output.
- **The iPhone app can update itself without a new IPA.** It never recognised the updates made for it. This works from the version after this one.
- **Numbered lists keep the numbers you typed** when there are blank lines between the items.
- **The update button on a widget** no longer covers its name and version.

## v1.69.10

✨ **New**

- **No automatic update downloads on metered networks.** On mobile data or another metered connection, Zam now offers the update with a Download button instead of fetching it. To download anyway, turn on "Update on metered networks" under Automatic updates in Settings > About. On Android, a held download resumes once you're on an unmetered network, and an update that was already downloaded is offered for install instead of being fetched again. Zam on macOS can't detect metered networks yet.
- **Search and notifications without a room open.** Home, space overviews, pending invites and new direct messages now have search and notifications buttons, and their shortcuts work there too.
- **Search all rooms from anywhere.** Message search offers this room, this space or all rooms, and changing the scope runs the search again.
- **Subspaces on the space overview**, with buttons to join or open them.
- **Settings buttons on the space overview.**
- **Default appearance for self-hosters.** `config.json` can set the default theme and appearance settings for a deployment. Users' own choices always win. See SELF_HOSTING.md.

🔄 **Changed**

- **The Search row in the Home room list is gone.** Use the search button at the top of the main area instead.
- **The room filter has a funnel icon** instead of a magnifying glass, so it no longer looks like message search.
- **Room pictures in the header** when you use the Classic room list. Clicking the picture or icon opens the room info.
- **Replies inside message bubbles** have a frame around the quoted message.

🐛 **Fixed**

- **Slow notification replies on Android are no longer lost.** Replies and other notification actions keep running when the connection is slow, where Android used to stop them after 10 seconds.
- **Tweet videos stall less.** Their quality now adapts to your connection.
- **No more generic web notifications** when you read messages on another device.
- **Cameras from someone's other devices show in calls**, with the device named on the tile. Your own other devices are no longer mistaken for the one you're using.
- **Clicking Home again stays on Home** when spaces are set to open their overview.
- **The room list's header menu stays inside the window.**
- **Call badges in the space bar** no longer sit under the next space's mention badge.
- **Code no longer shows below the "Show more" bar** on collapsed code blocks.
- **Account settings say when your sign-in provider manages** your password, email and phone numbers.

## v1.69.9

✨ **New**

- **Start minimised to tray.** A new switch under Run at startup (Settings > General) keeps Zam in the system tray when it starts at login. Opening Zam yourself still shows the window.

🐛 **Fixed**

- **Updates no longer pop Zam up.** After installing an update, Zam reopens the way you left it: in the tray or minimised, instead of opening its window over whatever you were doing.
- **The icons at the top of the room list are centred** in their buttons.

## v1.69.8

🐛 **Fixed**

- **Images in encrypted rooms load at full quality in the chat.** Photos that show a quick low-quality preview first now go on to load the full image and sharpen on their own, instead of staying blurry until you opened them.

## v1.69.7

🐛 **Fixed**

- **Your display name shows in the bottom-left corner** instead of your username.
- **Game moves no longer vanish after sending.** A move in a game started long ago (8-Ball and the other game widgets) dropped out of the chat right after it went out.
- **Editing an old message works.** Editing a message you reached through search, a reply or a link now updates it, where before it kept its old text.
- **Edits in search results open the message.** An edit shows as the message it changed, with its new text, and opens that message. A message appears once however many of its versions match, and the result count no longer includes the edits.

## v1.69.6

✨ **New**

- **Themes can carry their own CSS.** Custom themes now have a Theme CSS box, synced across your devices with the rest of the theme. Anything that would load an outside resource (`url()` links, `@import`, external fonts and the like) is stripped, so applying a shared theme can't leak your IP address. `data:` URLs still work.
- **Shorter theme codes.** Theme codes are now compressed, so they come out about a third of their old length. Older Zam versions can't read the new codes, but older codes still work.
- **Theme codes are hidden in chat.** A theme code you send shows up as "[Zam theme: Name]" in other clients, while Zam still shows it as a theme you can apply.
- **Theme repositories.** Plugin repositories can now offer themes. Browse them in the new Themes tab in Plugins, then install, apply and update them from there. Installed themes stay pinned to the exact version you reviewed.
- **Mention badges for plugins.** Plugins can add their own counters next to the red mention badge in the room list and space bar.

🔄 **Changed**

- **The global custom CSS box is gone.** Its CSS moves into your current custom theme automatically, or into a copy of your current built-in theme named "My theme", and a notice says where it went.
- **Blue pings are now a plugin.** Install "Blue Pings" from the plugin store to keep blue counters for blue-ping messages. Without it they count as ordinary mentions.
- **The Example Theme plugin is replaced by real themes** in the official repository: Midnight, Forest and Rose.

🐛 **Fixed**

- **Your avatar and name stay current** in the footer, account switcher and pickers after you change your profile, instead of sometimes showing the old one from a room that hadn't caught up.

## v1.69.5

✨ **New**

- **Select several messages at once.** Choose "Select messages" from a message's menu (long-press on mobile), tap more messages, then copy them all as text or delete them together. Messages you can't delete are skipped and counted.
- **Search a whole space.** In-room search now offers "This room" or "This space", which covers every room in the room's space and its subspaces.
- **Search everything from Home.** A new Search entry above Pending Invites searches all your rooms, with no room open.
- **Search button on the space overview**, scoped to that space and its subspaces.
- **New Home screen.** Home with no room open now shows the Zam logo, quick buttons for exploring rooms, starting a DM, joining by address and creating a room, a swipe hint on mobile, and a "Your homeserver" checklist: address, server software and version, LiveKit calling, reliable call leave, sliding sync, authenticated media and sign-in method.
- **Clicking Home again** switches between the Home screen and the last room, like clicking the space you are already in.
- **Show a space's overview instead of opening a room**: a new Appearance setting (off by default) for clicking spaces, Home and Direct messages in the space bar.
- **Blue pings.** Messages marked `moe.crafty.matrix.blue_ping` get their own blue counter instead of the red mention badge, in the room list and space bar. They still ping normally in other clients. Toggle under notification settings, on by default.
- **Swipe-to-edit distance is configurable** in the Double-tap & swipe actions plugin settings, as a share of the screen width. The default edit swipe is now longer, so a reply swipe on your own message no longer turns into an edit.
- **Option to turn off mention highlights** in Appearance.
- **WebM video plays with sound and controls** on browsers without WebM support, including iOS 16.4 and later, with audio played natively on iOS.
- **iOS app:** asks for notification permission and badges the app icon, gains over-the-air web updates and ReplayKit screen sharing, closes remaining gaps with Android, and reads the system proxy settings.
- **ntfy push notifications replace and clear per room**, and the push relay honours "hide message text".

🐛 **Fixed**

- **Audio in galleries plays.** Audio files and voice messages sent inside a gallery now have a player instead of only a download button.
- **The call screen has a close button.** An X at the top right replaces the "Show chat" icon, so you can leave the call screen after a call ends.
- **Media and replies are wrapped in message bubbles**, and mention highlights show correctly.
- **Widgets see deletions** in their cached history and live feeds.
- **QR sign-in finishes** even when the other device stops responding.
- **Full-screen call controls wrap onto two rows** on narrow screens.
- **Notification taps mark the room read**, answered calls get joined, and on the iOS companion web app a tap hands over to Zam before it loads.
- **Deleted messages are taken out of notifications**, and the iOS companion web app dismisses notifications read on another device.
- **The microphone comes back** after iOS takes it while Zam is in the background during a call.

## v1.69.4

🔒 **Security**

- **Widgets no longer get your camera, microphone or screen without asking.** Each widget now has its own "Allow camera, microphone and screen sharing" choice on its load card (pre-ticked for Jitsi) and in its permissions. Existing widgets start with it off. Similar to Element advisory GHSA-89q7-hxw8-r9wg.
- **Desktop app: widgets and embeds lose silent browser permissions.** Third-party frames no longer get notifications, location, MIDI or USB/serial/HID devices without a prompt.
- **Widgets can no longer skip the consent card by claiming you added them.** That claim can be forged by a homeserver. Widgets you add or update in Zam are still approved automatically, and the card now names who actually sent the widget. Similar to GHSA-8fmh-74r3-896m.
- **Editing a widget so it loads a different site asks again.** Changing a widget's data so its address changes no longer keeps the old approval. Similar to GHSA-rfx9-27rr-8754.

✨ **New**

- **Push notifications for sideloaded iOS installs.** Notifications can be delivered through Bark, ntfy or a companion web app, set up from notification settings.
- **Companion web app for iOS push.** An install guide, end-to-end encrypted message previews with verification, and more reliable Web Push delivery.

🐛 **Fixed**

- **New DMs are named after the other person** instead of "Empty room" until they join.
- **Blurred image previews show sooner.** Sender thumbnails no longer wait behind full-size downloads.
- **Account switcher avatars load reliably**, with a retry, fallback and small placeholder for inactive accounts.
- **iOS push relay fixes.** The push gateway relay works with Sygnal's API, proxies and notification tweaks, and the companion web app no longer shows Home Screen unread badges.

## v1.69.3

✨ **New**

- **Full composer when starting a DM.** Creating a new direct message now uses the standard message composer with formatting, emoji/GIF/sticker/sound pickers, file attachments, drag-and-drop, voice notes, and scheduled sends while still waiting until your first message to create the room.
- **Pre-fetched profile card and account switcher.** Your extended profile, banner, avatar, and other signed-in accounts' avatars are pre-fetched and cached once sync is ready so opening the bottom-left profile card and account switcher is instant.
- **Automatic cleanup of old profile change state events.** Changing your avatar, display name, or room/space nickname now redacts the superseded `m.room.member` state event once the replacement event is confirmed in place.

🐛 **Fixed**

- **No premature unread or mention badges before receipts load.** Sliding sync now waits for post-process receipts and account data before releasing cached boot unread state or saving snapshots, preventing channels and spaces from flashing unread and mention indicators while loading.
- **Non-member profile cards show global display name and avatar.** Clicking a user link in a room the user has not joined now falls back to their global profile instead of showing only initials and a raw Matrix ID.
- **Unread dots line up across muted and unmuted rooms.** The muted bell icon now sits to the left of the unread dot and mention badge in the room and DM lists so indicators align vertically, and the room filter input shows a cleaner focus ring.

## v1.69.2

✨ **New**

- **Create nested sub-spaces (channel categories) inside spaces.** Create sub-spaces from the space header menu, space sidebar context menu, or a sub-space category's context menu, and create rooms directly inside a category from its hover `+` button or context menu. New sub-spaces and rooms inside non-private categories inherit restricted join access from outer spaces, and newly created empty categories appear immediately in the room list.

## v1.69.1

✨ **New**

- **Classic room list style.** A new Appearance setting lets you switch between Channels (the existing categorised view) and Classic, which shows rooms in one list ordered by latest activity with each room's picture and newest message.
- **Filter and sort the room list, with muted icons and Old rooms.** A search button in the room list header filters rooms and DMs in the current view, spaces and Home can be sorted (by default order, latest message, unread, mentions, name or creation date), muted rooms show a bell-off icon, and upgraded rooms you are still in move to a collapsible Old rooms group.
- **Split Home DMs and space landing avatars.** An optional Appearance setting puts Direct messages on its own button with its own badge in the space bar while keeping Home for rooms, and the space landing page shows room avatars instead of `#`.
- **Join Jitsi room widgets.** Type `jitsi` widgets now open the Jitsi meeting directly (including OpenID-JWT servers), avoiding Element's wrapper that blocks framing on other origins.
- **Android notifications show which account they are for.** When more than one account is signed in, message, invite and "reply not sent" notifications name the account in their header and badge the conversation picture with that account's avatar.
- **Right-click or long-press sub-space categories.** Open the room menu from a joined sub-space header to change settings, invite people, copy links or leave the space.
- **Profile card preview hook for plugins.** Plugins that decorate profile cards can now target the live preview in Account settings.

🐛 **Fixed**

- **Tapping a push notification switches to that account.** Fixed cold-start, reload and background-release races on Android and multi-account click/tag handling in the PWA so tapping a notification reliably boots or switches to the account that received it and opens the room.
- **Reading a DM thread clears the room's unread count and notification.** Threaded receipts in DMs now clear stale sliding-sync counts and dismiss stuck notifications once the main timeline and other threads are read.
- **No false reader avatars before receipts load.** Cached room paints and sliding sync responses no longer place readers on their own newest message until the room's receipts are in.
- **Sub-spaces split cleanly between joined rooms and Browse Rooms.** Joined sub-spaces now list only rooms you are in under the joined section and unjoined ones under Browse Rooms, without empty "No rooms" categories.
- **MAS QR login approval code shown on the new device.** MSC4108 QR sign-in now displays the `user_code` that MAS asks for on the approval page.
- **Your avatar on the "You" side of Android message notifications.** Replies typed into Android notifications now display your cached account avatar instead of a blank circle.
- **Member list no longer reorders while you look at it.** Activity order stays stable while the member list is open on screen.
- **Video download button hides on touch screens until tapped.** Overlays on videos and link-embed videos stay hidden on touch screens until tapped.
- **Accept `matrix.to` and `matrix:` links in Join and `/join`.** Room alias and room ID links (with `via` servers) now work when pasted into the Join dialog or `/join`.

## v1.69.0

✨ **New**

- **See a room before you join it, and watch the join happen.** The Join dialog now previews the room (name, avatar, topic, member count, whether it's a space) and shows each step while joining, with a heads-up when a large room may take several minutes.
- **Joins keep going in the background.** You can close the Join dialog or use `/join`, and the join carries on in a new Joining section at the top of the room list, where it can be opened, retried or dismissed. Rows started from `/join` or the directory are named from the room summary, and a join your server gave up on says how long it ran.
- **Media preview setting.** Choose whether images, videos, stickers and link preview images load on their own: always, only in private rooms, or never, with a per-room override and a Show media button on anything hidden. You can also hide avatars on room invites. The setting follows your account to other Matrix clients that support it (Matrix v1.20).
- **Self-host Zam on your own domain.** The web build reads an optional `config.json` at startup for the default homeserver, a locked homeserver, your own push gateway and web push key, and other service settings, and a Docker image is published to GHCR with each release. See `SELF_HOSTING.md`.

🐛 **Fixed**

- **Security update for encryption.** Updated matrix-js-sdk and its crypto library, which include fixes for critical encryption vulnerabilities.
- **Scheduled messages work on servers with stable delayed events.** Homeservers that follow Matrix v1.20 are now detected and used for scheduled sends and widget delayed events. Before, Zam didn't recognise these servers and hid scheduled send.
- **No link preview requests when your server has turned them off.**
- **Mention links follow the Matrix spec.** User IDs in mention links are now encoded, so other clients and matrix.to read them correctly.
- **Join progress text is translated** into every supported language.

## v1.68.11

🐛 **Fixed**

- **Matrix.org push notifications are no longer skipped as already read.** Push read checks now follow each account's chosen sync mode, using receipts and the recent room timeline under sliding sync and room unread counts under regular sync, so unread pushes on Synapse are delivered and already-read messages stay suppressed across Android and the web/iOS PWA.
- **Android badge pushes no longer clear unread notifications on matrix.org.** Background notification cleanup now uses the same transport-aware read check instead of relying on Synapse's dummy sliding-sync zeros.

## v1.68.10

✨ **New**

- **Profile card preview.** Account settings now shows a live preview of your profile card as others will see it, including unsaved changes to your name, avatar, banner, colour, pronouns, status, bio, timezone and links.
- **Installed plugins are switched on.** Installing a plugin from Browse now enables it right away.

🐛 **Fixed**

- **Images and emotes load without a service worker.** In Tor Browser, Brave with workers off, or before the worker takes over, avatars, emotes, reactions, stickers and message images are fetched with your token straight away instead of failing first, and failed fetches are retried (also as soon as the connection returns) instead of staying broken.

## v1.68.9

✨ **New**

- **Right-click menu in the lightbox.** Right-clicking an image or video in the fullscreen viewer now opens Zam's own menu (Copy image, Save image/Download, Copy link address, Open in browser, favourite toggle, zoom/fit controls, and Jump to message) instead of closing the viewer; hold Shift or right-click again on desktop for the system menu.

🐛 **Fixed**

- **Closed games no longer stream a black screen.** Windows screen sharing now exits cleanly when the shared game closes or exits instead of continuing on a black frame.
- **Switching shared windows updates the video too.** Changing the shared source now flushes old queued frames and swaps smoothly to the new window's video alongside its audio.
- **Clear screen shares regardless of tile size.** A screen share no longer drops to the blurry half-size layer on cramped or high-DPI layouts while other viewers see it sharp, and toggling Watch resets any previous quality cap.
- **Screen-share audio sync and smoothness.** Screen-share video and audio share a synchronized stream across both CPU and GPU encoding, and startup/keyframe stalls on Windows shares are cleaned up.
- **Manual Windows installer updates work while Zam is in the tray.** The setup installer now asks a running Zam to quit cleanly before replacing files.
- **Hardware video encoding auto-disable is less hair-trigger.** Only repeated encoder crashes within 10 minutes turn off GPU encoding, and driver or Chromium updates clear stale crash flags automatically.
- **More reliable profile presence on matrix.org.** Profile-based presence survives rate limits and transient fetch errors without locking out for the session.
- **Rich presence stays hidden while invisible.** Going invisible immediately clears published rich presence activity and keeps it off until you return online.
- **Smoother forward pagination when scrolling down through history.** Timeline scrolling anchors cleanly without jumping, prefetches ahead, and rejoins live chat smoothly.
- **No error toast after sending an image.** Fixed `"Cannot create property 'scrollTop' on symbol 'Symbol(uninitialized)'"` when the composer unmounts right after sending.

## v1.68.8

✨ **New**

- **Right-click menu on links and images in the desktop app.** Right-clicking a link or image now opens Zam's menu with Open link, Copy link address, Copy image, and Save image at the top; right-click again while it is open for the system menu.

🐛 **Fixed**

- **Lower memory use when streaming encrypted videos and files.** Integrity verification now hashes chunks incrementally instead of keeping the whole encrypted file in memory.
- **Faster startup and smaller initial bundle.** On-demand panels, call views, emoji picker, and optional desktop modules now load only when needed, and the desktop static server caches immutable assets and serves packed Twemoji directly.
- **Faster large file-transfer hashing and fewer cache evictions.** File-transfer hash trees compute synchronously, message shield lookups use LRU eviction, IndexedDB mirror dirty-key tracking is bounded, and an audio preview blob URL leak on unmount is fixed.

## v1.68.7

🐛 **Fixed**

- **Windows updates survive reopening Zam.** Opening Zam again while an update installs no longer breaks the update, and retrying a failed update shows the installer.
- **Animated JPEG XL images play smoothly.** They are shrunk to the size they are shown at, like other animations.
- **Lighter JPEG XL images.** Unencrypted JPEG XL images show a tile-sized copy instead of the full image.
- **Desktop app updated to Electron 45.7.0** (Chromium 156).

## v1.68.6

✨ **New**

- **See games in progress.** The widgets panel lists the room's live games with Watch or Open, and the widgets button shows how many are running (on phones, a dot on the room menu button).
- **Mention counters.** Rooms, DMs, spaces and Home show how many times you were mentioned, including in encrypted rooms.
- **Double-click a voice channel to join it.**
- **Exit button in full screen widgets.** A corner button leaves full screen, so phones are no longer stuck without Escape.
- **JPEG XL decorations.** Plugins can ask Zam to decode images, so profile decorations in JPEG XL show on every device.

🐛 **Fixed**

- **Faster widget games.** Reopening a game widget no longer rereads the room's whole history; only what is new is fetched.
- **Embedded videos download as videos.** Downloading a video from a link preview (such as an Instagram reel) saved a JSON file; it now saves the video, and a failed download shows an error instead.
- **Video download button fades out** when the pointer is not over the video.
- **Custom theme fonts on iPhone and iPad.** Fonts get a second way to load, and the theme editor says why a font could not be used (Lockdown Mode blocks custom fonts).
- **Settings button above video nameplates.** A video nameplate no longer covers the buttons in the bottom-left panel.
- **No yellow border while a window share starts.** The share border no longer flashes while the capture helper starts.

## v1.68.5

✨ **New**

- **Zam's message menu on right-click in the desktop app.** Right-clicking a message opens Zam's own menu; right-click again while it is open to get the system menu. A debug setting switches back to the system menu by default.

🐛 **Fixed**

- **Load a plugin from a folder on Android.** Choosing a folder in the plugin developer options did nothing; it now uses the system folder picker and remembers the folder, so Reload picks up your changes.
- **Borderless screen share of Steam and other non-game windows.** With OBS game capture on, these shares fell back to the bordered capture because the helper was stopped too early. Turning on borderless capture during a share now also applies straight away.
- **Share settings stay on screen.** The screen share quality popover no longer spills off the edge of the window while its options load.
- **Plugins work in "Viewing message context".** Emoji Stealer and other plugins can now find messages you jumped to, such as stealing a sticker from a search result.

## v1.68.4

✨ **New**

- **Proxy on the sign-in screen.** On desktop and Android, Advanced options on the sign-in screen now has the proxy settings (SOCKS5, HTTP or PAC), so you can set one up before signing in for the first time.

🐛 **Fixed**

- **Favorite star stays on the picture.** On GIF-site, X and other image embeds the star and download buttons no longer float off to the side of the media. The star is now always the rightmost button, on uploaded videos and in the lightbox too.

## v1.68.3

✨ **New**

- **Plugin shortcuts in the shortcuts list.** Ctrl+/ now has a Plugins section listing each plugin's keyboard shortcuts and what they do.

🐛 **Fixed**

- **GIFs from Tenor, Giphy and Klipy open full size.** Clicking one opens it in the lightbox as a looping silent GIF, and it shows the GIF badge and a download button. On uploaded GIF videos the badge and download button now appear on hover, like the favorite star.
- **Plugin notices show up.** Messages plugins show (such as Double-tap reply's "failed to react") appear as a toast instead of going nowhere.

## v1.68.2

🔧 **Changed**

- **Reply from Android notifications without opening the app.** The reply sends in the background, even when Zam is closed, and is now a real reply to the message you were notified about (kept in its thread). If it can't be sent, the notification says "Reply not sent" and opens the room with your text as a draft.

## v1.68.1

🐛 **Fixed**

- **Popped-out widgets can ask for permissions again** in the desktop app. Deny, the permission switches and clicking outside the prompt did nothing, so games like Pizza Panic were refused ("did not allow this widget to start rounds").

## v1.68.0

✨ **New**

- **Pop out widgets without restarting them (desktop app).** Moving a widget between the panel, a pop-out window and picture-in-picture keeps it running where it was.
- **Hide all stickers from someone.** The dropped-sticker popover can hide every sticker a person drops, with undo. Privacy & Safety lists the people you hid, with an Unhide button.
- **Copy a link's address.** Right-clicking a link on desktop offers "Copy link address".

🔧 **Changed**

- **Better-balanced instruments.** MIDI songs keep each instrument's own levels, and the instrument banks are matched in loudness instead of one playing louder.
- **Faster history in widgets.** Games load older messages in bigger pages and read deleted messages more cheaply.

🐛 **Fixed**

- **Widgets keep running behind menus and dialogs** in the desktop app instead of freezing.
- **Android notifications that said only "new message"** are retried and filled in once the message can be read.
- **Close the widgets panel from its own header** on desktop.
- **No speaking indicators while deafened.**
- **Download and favorite buttons stay on narrow videos.**
- **Images no longer flash sharp, blurry, then sharp** while their thumbnail is prepared.

## v1.67.70

🐛 **Fixed**

- **Exporting from a popped-out game works.** Widgets in pop-out and picture-in-picture windows can upload files again.
- **Widgets keep their permissions.** They no longer start refusing everything partway through, until you reload them.
- **Live updates in widgets.** Changes a widget saves to the room now reach it right away.
- **Encrypted device messages from widgets arrive** when sent to all of someone's devices.
- **Widgets can read the upload size limit.**
- **One permission prompt at a time per widget.** Another open widget no longer shows or cancels it.

## v1.67.69

✨ **New**

- **Hide widget invites in the media panel.** A puzzle button in the media panel hides the images that widget invites post.

🐛 **Fixed**

- **Games work in pop-out and picture-in-picture windows.** They no longer act as if you had not approved their permissions.
- **Widgets can see older history.** Games no longer lose track of rounds older than the messages currently loaded.

## v1.67.68

✨ **New**

- **Pinch and twist stickers on touchscreens.** While dragging a sticker, put a second finger down to pinch it bigger or smaller and twist it to rotate it.

🔧 **Changed**

- **Sounds moved into the + menu.** The sounds button next to the emoji button is gone; open sounds from the composer's + menu instead.

## v1.67.67

✨ **New**

- **Pin rooms to the sidebar.** Pinned rooms sit between Home and your spaces in the rail, with unread and mention badges. Pin or unpin a room from its context menu or from the pinned icon's own menu. Pins sync across your devices.
- **Widget versions in the widget sidebar.** Widgets installed from a repo now show their version.
- **Plugins can list a message's custom images.** The new `zam.matrix.getEventImages` returns every custom emoji, custom reaction and sticker on a message, so plugins such as the Emoji Stealer no longer have to scrape the page.

🐛 **Fixed**

- **"Cannot encrypt event in unconfigured room" after Android resumes Zam.** Zam now sets up a room's encryption before every encrypted send, so these sends no longer fail.
- **Stickers flickering and refetching endlessly on matrix.org and other OAuth accounts.** Media on those accounts also loads through the service worker again.
- **Black bars around timeline videos.** Videos are now sized to their own shape, so portrait clips no longer sit inside a wide black box. Videos with extreme shapes still get a box big enough to see and click.
- **Room header buttons hidden behind a wide side panel.** On desktop, header buttons that don't fit now move into a "⋯" menu.
- **Bright white flash while a widget loads.** Widgets now show the theme background until they load.
- **Widget permission prompts missing in popped-out, picture-in-picture and full-screen widgets.** The prompts now appear in the widget's own window, so these widgets no longer hang.
- **Stickers opening drawers.** Dragging a sticker sideways no longer opens a drawer or starts swipe-to-reply.
- **Stickers covering banners.** The jump-to-present button and timeline banners now draw above stickers.
- **Faster photo uploads.** Preparing a JPEG for upload is now 2 to 2.5 times faster, saving about a second on large photos.

## v1.67.66

✨ **New**

- **Full screen, pop-out and picture-in-picture for widgets.** On desktop, an open widget can fill the screen, move into its own window, or float in a small always-on-top window. A popped-out widget keeps running while you browse other rooms and spaces, and "Return to panel" takes you back to its room with the widget open.

🐛 **Fixed**

- **Laggy widget games behind a proxy.** When calls are set to skip the proxy, widgets that open their own LiveKit connection (like Bumper Links) now skip it too, instead of sending all their traffic through it.
- **Widgets missing room events while you are elsewhere.** A widget's room now stays fully synced while the widget is open, so bursts of its messages are not dropped when you are viewing another room.

## v1.67.65

✨ **New**

- **Widgets can join their own LiveKit calls.** Widgets can now request a LiveKit token (MSC4533) for their own call slot in the room they live in, so call-based widgets connect without a separate login. Zam's own call slots stay off limits to widgets.

🐛 **Fixed**

- **Constant "HTTP 403" errors in the plugin and widget store.** Installs and update checks no longer go through GitHub's rate-limited API on desktop and Android; they read the repo's git refs directly instead, and an update check across many plugins makes a single request. The web app still uses the API.

## v1.67.64

✨ **New**

- **Normalize soundboard volume in calls.** Soundboard clips played in a call are now loudness-normalized to match voices, with an "Even out soundboard volumes" toggle in Voice & Audio settings (on by default).

🐛 **Fixed**

- **Slow and jumpy scrollback past hidden widget events.** Paginated batches now finish decrypting before hidden custom events are counted or rendered, stopping encrypted widget events from flashing as placeholders or keeping batch sizes stuck at 15. Backfill now ramps up faster across consecutive hidden events (in both live and jumped-to context views) and skips large dead zones using timestamps from the local encrypted-room index when covered.

## v1.67.63

✨ **New**

- **Widget icons in the room widgets panel.** Widgets now display their icon (or an initials badge when none is set) in the room widgets list and open-widget header.

🐛 **Fixed**

- **High memory usage over long sessions.** Upgraded Svelte to 5.60.2 to fix unmounted derived chains retaining closed GIF pickers and room views, prevented unloaded link-preview and lightbox images from pinning detached message rows in Chromium, cleared Electron right-click menu callbacks on action or unmount, stopped delegated wheel listeners from retaining closed emoji pickers, and released video decoders immediately on unmount.

## v1.67.62

✨ **New**

- **Search encrypted rooms using another online device.** Devices with local indexing turned off (or still catching up) can search encrypted rooms over end-to-end encrypted to-device messages via any verified session of your account that holds an index.
- **Toggle background history prefetch on mobile.** Privacy & Safety now lets you disable background room-history prefetching while keeping foreground indexing enabled when the app is open.

🐛 **Fixed**

- **Android and iOS background history prefetch battery drain.** Background prefetch now runs only while charging on Android (and skips Low Power Mode on iOS), respects the metered-connection setting, uses shorter runs every 4 hours, stops firing immediately on app switch, and cancels itself once indexing finishes or hits the storage cap.
- **Faster device-to-device index sync.** Index sync now skips offline and non-Zam sessions instead of timing out on them one by one, and moves straight to the next batch when a peer finishes sending.
- **Multi-word #room links and @mentions in the composer** now highlight the entire name instead of only the first word.

## v1.67.61

✨ **New**

- **Link rooms with #.** Typing # in the composer suggests your joined rooms and sends a link to the picked room, which never pings anyone. Room pills now show the spaces above the room ("Space > Sub-space > #room").
- **Instant reactions.** Your own reactions appear at once, greyed out until the server confirms; click a pending one to undo it, and failed reactions roll back with a message.
- **Sound volume and normalize.** Uploading a sound offers a volume slider and a Normalize button, and pack editors can normalize a whole pack's loudness in one go.
- **Send sounds in chat.** Sounds can be sent from the composer as a playable chip with an add-to-my-sounds button; other clients see a normal audio file.
- **Shift-click emoji** in the picker to add several without closing it.
- **Widget icons from repos.** Widgets installed from a repo now get their icon as the widget avatar.

🐛 **Fixed**

- **SVGs sent as files show inline**, and SVGs that reuse shapes (like game boards) no longer lose their pieces.
- **Placed stickers survive reloads and video previews.**
- **Touch sticker drags** no longer cancel when the picker closes.
- **Widgets can upload any file body type**, not only File objects.

## v1.67.60

✨ **New**

- **Move placed stickers.** Click or tap any sticker you placed and choose Move to reposition, rotate, or resize it onto the same or another message without removing and re-picking it.
- **Sticker scaling up to 1600%.** Raised the drag-and-drop sticker scale limit from 180% to 1600% with proportional Shift+scroll and +/- resizing.
- **Retry button on plugin and widget repo errors.** Added a Retry button wherever repo commit-resolution failures appear (widget add/launch/update toasts, plugin install/update errors, and plugin sync pulls).

🐛 **Fixed**

- **Stickers anchor over media and send cleanly in unencrypted rooms.** Placed stickers now anchor over images, galleries, videos, and link previews (and layer above them), and placement coordinates encode as Canonical-JSON-safe integers so unencrypted rooms no longer reject them with `M_BAD_JSON`.

## v1.67.59

✨ **New**

- **Drag-and-drop stickers onto messages.** Drag a sticker out of the sticker picker (or hold and drag on touch) to stick it on any message, with scroll to rotate and Shift+scroll to resize. Placement anchors to the message content, mirrors overhanging stickers in left/right mode, and stays inside narrow screens. Click or tap a placed sticker to see who stuck it, remove it, or hide stickers on that message.
- **Open widgets from launch messages**, and notify when a hidden custom room event mentions you.

🐛 **Fixed**

- **Favourite GIF videos send back as GIF videos.** Starring a video sent as a GIF now preserves its GIF playback flags when resent from favourites, and the "Play as GIF" toggle is available when editing a favourite video attachment.

## v1.67.58

✨ **New**

- **Jump to spaces with Ctrl+1-9.** Ctrl+1 opens Home and Ctrl+2 to Ctrl+9 open your first eight spaces. Spaces inside a closed folder count too, in folder order, so the numbers don't change when a folder opens; Ctrl+Alt+Up/Down steps through them the same way.
- **Zoom and pan GIF videos in the viewer** with the wheel, pinch, drag, double-click or the zoom keys, just like images. Ending a pan no longer pauses the video.

## v1.67.57

✨ **New**

- **Jump to a message from the media panel.** Each image, video and file in the room media panel has a jump button (always visible on touch, on hover on desktop), and the viewer opened from the panel has one beside download. On a phone the panel closes after jumping.
- **Download card for very large images.** Images over 100 MB or 64 megapixels show a card with their thumbnail, size, dimensions, a download button and "Open anyway" instead of loading in the timeline. Both limits can be changed in debug settings. Sizes of a gigabyte and up now read in GB.

🐛 **Fixed**

- **Images retry more patiently.** An image that fails for a temporary reason retries with an increasing wait (1.5 s up to a minute) before showing the Retry button. A rate-limited image (429) waits as long as the server asks and keeps retrying until it loads. Images waiting to retry also load as soon as the connection comes back, including when a proxy such as Tor finishes connecting.
- **Huge images no longer freeze tiles.** Print-resolution images (such as very large JPEG XL files) show their thumbnail or a "large image" card in the timeline, media panel, galleries and pinned messages instead of decoding the full original; the original loads only in the viewer.
- **The media panel is full width on phones**, and its viewer opens full screen instead of inside the drawer.
- **Smoother swipes in the media panel viewer**, which also plays GIF videos muted and looping like a GIF.
- **The viewer never flashes the previous image** on a slow step or swipe.
- **GIF videos look much better.** They are sent at far higher quality while still smaller than the GIF.
- **GIF videos no longer stall** after a frame that is held for a long time.
- **Transparent GIFs are sent as video** instead of falling back to the original GIF.

## v1.67.56

✨ **New**

- **GIFs are sent as GIF videos.** The "Send GIFs as animated WebP" setting is now "Send GIFs as GIF videos": animated GIFs become a much smaller looping video that keeps its transparency and plays like a GIF, with no controls. Click, Enter or Space pauses and resumes. Safari and iOS can play these WebM GIF videos too, transparency included.
- **Retry button on images that fail to load.** An image or sticker that still fails after the automatic retries shows "Couldn't load image" with a Retry button, and so does an encrypted image that fails to download.

🐛 **Fixed**

- **Links with parentheses or brackets stay whole.** Wikipedia-style links keep their closing paren, and `[url]` and IPv6 addresses are handled correctly.
- **Formatting around links works.** Bold, italics, strikethrough and spoilers around a link now apply instead of ending up in the link. A quote at the end of a link, CJK punctuation and zero-width spaces now end it, and `HTTPS://` links are recognised.
- **Animated SVGs keep their animations**, and downloading an SVG saves the original file.
- **Failed images no longer show a broken-image icon** over their blurred placeholder.
- **The loading rim on link previews** rings the preview image instead of drawing over the card's accent bar.
- **Selecting text in the mobile message sheet** no longer jumps onto the quick-reaction row.

## v1.67.55

✨ **New**

- **AVIF and HEIF/HEIC image support.** AVIF and HEIC/HEIF photos display inline with thumbnail fallbacks when the browser cannot decode them natively.
- **Favourite GIF videos from the Lightbox.** Opening a video sent as a GIF in the Lightbox shows the same favourite star as the message.
- **Unified media loading indicator.** Loading media now shows a growing spinning arc around the preview.

🐛 **Fixed**

- **Switching accounts no longer breaks themes.** Active theme selection and its pre-paint cache are now stored per account, so switching profiles keeps each account's theme intact without flashing another account's colours.
- **GIF videos open in the Lightbox without letterboxing.** Clicking a video sent as a GIF opens it full size in the viewer instead of pausing it inline, and inline previews fit their natural aspect ratio without black bars.
- **YouTube link previews recover from oEmbed failures.** When YouTube's oEmbed endpoint fails, previews fall back instead of caching transient errors.
- **Soundboard confetti bursts stack** instead of cutting off the previous burst.

## v1.67.54

✨ **New**

- **Send videos as GIFs.** Turn on "Play as GIF" when editing a video attachment and it plays muted on a loop with no controls, like a GIF. Click it to pause or resume. GIF videos never play sound, and long ones stream instead of waiting for the whole file. Telegram GIFs from bridges play this way too.
- **"Autoplay GIF videos" setting** in Messages & media. Turn it off to have GIF videos wait for a click.

🐛 **Fixed**

- **Typing while a captioned attachment is still sending no longer leaves the caption in the composer** to be sent a second time.
- **Very long filenames on video previews** are cut off with "..." instead of running off the edges.

## v1.67.53

✨ **New**

- **Custom emoji on soundboard sounds.** A sound's emoji can now be one of your custom emoji, or any short text, under the same rules as reactions. It shows on the soundboard buttons, in "Played in this call" and in the call confetti.

🔧 **Changed**

- **Sound emoji no longer use WizardChat's format.** Emoji you set on sounds in 1.67.52 need setting again, and older Zam versions only show single unicode emoji.

## v1.67.52

✨ **New**

- **Soundboard sounds show who's playing them.** The player's speaking ring lights up and emoji confetti floats up from their avatar or tile, so a sound is easy to tell apart from someone talking. With reduced motion you get a still emoji badge instead.
- **Sound emoji work with WizardChat.** Emoji on soundboard sounds are stored and sent the way WizardChat does it, so each app shows the other's.

🐛 **Fixed**

- **"Played in this call" shows each sound's emoji**, including sounds from someone else's own soundboard.
- **A sound's emoji can be any single emoji**, including long ones like families or people holding hands with skin tones.
- **Short swipes open and close the side panels on mobile** more reliably.

## v1.67.51

✨ **New**

- **Hover and selected-room colours are part of themes.** The theme editor has Hover background and Selected background. Themes that recolour their backgrounds get matching shades automatically instead of the default greys.

🐛 **Fixed**

- **Theme codes that change no colours work.** A theme with only a base or a font now shows as a clickable code in chat and can be imported.
- **Deleting a theme frees its cached font** when no other theme uses it.

## v1.67.50

✨ **New**

- **Themes can have their own font.** Pick a font file in the theme editor and it applies whenever that theme is active. Shared theme codes carry the font too, and importing one copies the font to your own server.
- **Theme codes in chat are clickable.** Click a `zam-theme:` code to apply that theme, with Undo in case you don't like it.
- **Joins show in the timeline.** Leave, kick and ban lines can be turned on too; both are separate settings in Messages & Media.
- **Mention groups show on profile cards**, like roles.
- **Rename soundboard sounds, emoji and stickers.**
- **Pinned messages show their images**, and linked-message previews show the link preview of the message they point to.

🐛 **Fixed**

- **Saved themes no longer disappear.** Themes from different devices are now merged instead of one device's list replacing the other's, deleted themes stay deleted, and each account keeps its own.
- **Importing a theme never overwrites one you already have.** It is saved as "Name 2", "Name 3" and so on, or reuses an identical copy.
- **Uploading emoji, stickers and sounds works in any order.** Choosing a file fills in the name, and nothing uploads until you press Add.
- **Pinging a mention group you're in highlights your own message.**
- **Initials in placeholder icons are centred with custom fonts.**
- **The edit history setting is easier to read.**
- **Profile sheets on mobile can't be dragged above their full height.**
- **The push gateway health check no longer reports the gateway as unreachable** when it is fine.

## v1.67.49

✨ **New**

- **Right-click a message on the web to open its menu.** The same options as the ⋯ button open at the pointer. Right-clicking selected text, links or images, or holding Shift, still gives the browser's menu.
- **Widgets can work across rooms.** Widgets that ask for access to other rooms (MSC2762) can now read and send there once you allow it, and deleting messages from a widget works.

🐛 **Fixed**

- **Desktop sign-in with a self-hosted server on your network or localhost opens the sign-in page.** If a server refuses to let Zam register for sign-in, the error now says why.
- **Reply previews line up with your own message bubbles.**
- **Each settings category opens at the top** instead of at the previous category's scroll position.
- **The Verify and Use another device actions in the unverified banner look like links.**
- **Letters in placeholder avatars are centred.**
- **Profile banners are sharp** instead of blurry.
- **The sign-in screen shows the Zam logo.**
- **Files dropped into an open thread go to the thread**, and the back button on mobile closes an open thread.

## v1.67.48

🐛 **Fixed**

- **OAuth sign-in works in the desktop app on more servers.** Servers such as tuwunel no longer refuse to let the desktop app register for sign-in.

## v1.67.47

✨ **New**

- **Change or stop a screen share from one button.** While you share, the share button opens a menu with "Change what you're sharing" and "Stop sharing", replacing the separate change-source button.

🐛 **Fixed**

- **Screen shares keep their quality across a restart.** When a share changes resolution, it resumes at the bitrate and quality it had settled on instead of climbing back up from the start.
- **Moving the caret in the composer on iOS no longer opens the member list.** Drags that start in a text field are no longer treated as swipes.
- **Mention group pings highlight for group members.** A message that pings a group you belong to now shows as a mention.
- **Long code blocks show in full in the message actions sheet.** The preview no longer cuts them off.
- **Custom emoji look sharper.**

## v1.67.46

✨ **New**

- **Choose whether indexing pauses on mobile data.** A new setting in Privacy & Safety lets background search indexing and index sync between your devices keep running on metered connections instead of waiting for Wi-Fi.

## v1.67.45

✨ **New**

- **Smarter message search.** Search now understands quoted phrases, `-word` to exclude a word, and `before:`, `after:` and `in:` filters, finds words inside links, and can search all rooms at once. Searching a large local index is faster and no longer blocks the app while it runs.
- **Search index sync between your devices is more reliable.** Your devices agree on which one shares the index, deleted messages are removed from the index on every device, and background indexing and syncing pause on metered connections.

🐛 **Fixed**

- **Voice message waveforms fit the player.** Long voice messages no longer draw their waveform past the edge of the player.

## v1.67.44

🐛 **Fixed**

- **Resizing a Flash (SWF) player no longer makes it disappear.** Dragging the resize grip on a Flash embed in a message used to shrink the player to zero width.

## v1.67.43

✨ **New**

- **Pictures in rich presence from local apps.** Apps that talk to Zam's local rich presence socket can now send their icons and cover art inline (PNG, JPEG, GIF or WebP up to 32 KiB), following the updated MSC4544. Zam uploads each picture once and shares it with your status.

🐛 **Fixed**

- **The message hover bar no longer covers the text.** The action bar that appears when you hover a message now sits above the message instead of over its first line.

## v1.67.42

🐛 **Fixed**

- **Room links show as pills.** A pasted matrix.to link to a room (not just to a message) now shows as the room's name, or the person's avatar and name for a DM, when you are in that room.

## v1.67.41

🐛 **Fixed**

- **Mobile push notifications decrypt reliably on Android and iOS PWA.** Cached the crypto engine in the service worker and made failed loads retryable, queued overlapping pushes instead of dropping them, released background store locks on iOS PWA and Android (including OAuth token refresh in the service worker), fetched pending room keys over sliding sync with retry and key backup fallback, and served Android headless decryption from the active OTA web bundle.

## v1.67.40

🔧 **Changed**

- **The Widgets panel always opens to the list.** A room with only one widget no longer jumps straight into it, and an open widget always has a Back button to the list.
- **Remove widgets from the list.** Each widget in the list has its own remove button, with the same confirm step as the open widget's header.

## v1.67.39

🐛 **Fixed**

- **Direct file transfers on homeservers that issue call tokens themselves.** On servers such as tuwunel 2.1 with no separate LiveKit token service, transfers connected but never moved any data. They now work, including between two of your own devices and with people on other servers.

## v1.67.38

✨ **New**

- **QR sign-in on servers without an OAuth provider.** On a signed-in device, open Settings > Account and show a code. On the new device choose Sign in with QR code, then scan the code or paste its text. Type the number the new device shows on the signed-in one and enter your password there. The new device signs in already verified, with your message history readable. Works on homeservers that offer login tokens (such as tuwunel) and have a call server.

## v1.67.37

✨ **New**

- **Bundle widgets work in other Matrix clients.** Element and other clients that support widget file downloads can now open bundle widgets, and so can older versions of Zam: the fallback page reads the widget from the room, decrypts it and runs it in its own sandbox. Widgets added from now on also tell those clients your room, account, theme and language; updating an existing repo widget picks this up too.

## v1.67.36

✨ **New**

- **Bundle widgets.** A widget can now be a single HTML file stored encrypted in the room. Add one by uploading an HTML file, from an HTML file message ("Add as widget"), from a plugin repo's widget list, or from "Add widget" in the composer's + menu. Each runs isolated in its own sandbox, asks for approval again if its content changes, and repo widgets show an Update button when a newer version is out. Settings > Plugins now has Plugins / Themes / Widgets tabs.
- **Hide Zam from screen capture** (desktop, Windows 10 2004+ and macOS). A new setting next to streamer mode keeps Zam's windows out of screenshots, recordings and screen shares.
- **Streamer mode hides more.** It now also blurs other people's profile pictures and DM avatars, and hides DM names and member list names.
- **Toggle streamer mode keybind.** Unbound by default; also works while Zam isn't focused when global keybinds are on.

## v1.67.35

🐛 **Fixed**

- **A room no longer gets stuck refusing every message after a failed send.** Deleting a failed message from its menu now removes it properly, and failed reactions, edits or deletions that have no visible row no longer block later messages.
- **Clearer message when sends are held up.** Instead of "Event blocked by other events not yet sent", Zam explains that an earlier message failed and messages go out in order, with a **Retry all** button. Held messages say they are waiting on the earlier one.

## v1.67.34

🐛 **Fixed**

- **Incoming voice normalization and speaking-mode vocal cut stay responsive in the background.** When either option is enabled, Zam keeps its call timers unthrottled while hidden behind a game so remote voice levels and vocal-cut ducking still adjust smoothly.

## v1.67.33

🐛 **Fixed**

- **Runaway memory use during voice calls alongside games on Windows.** Fixed WebGPU noise-suppression buffer leaks and queue thrashing, stopped rendering the hidden window at full rate behind fullscreen games during normal voice calls, kept the GPU process at normal priority when not sharing video so it cannot starve Windows Explorer, and added an automatic guard that recycles runaway GPU or global-hotkey processes without dropping call audio.
- **Switching GPU noise suppression off mid-call now takes effect immediately**, instead of waiting until you rejoin.
- **Lower steady-state memory and CPU usage across long sessions.** Capped decoded soundboard audio, favourite GIF, and room history caches; fixed leaked call encryption workers on server reconnects; moved the loading rim animation to GPU-composited rotation; reduced work on read receipts and DOM changes; and paused hidden-window timers.

## v1.67.32

✨ **New**

- **Edit history setting.** Settings > Privacy & Safety > Edit history: keep the full history (the default), keep only the latest edit (earlier versions are deleted each time you edit), or also hide the original text. Accounts that had "Hide edit history" on keep that behaviour.
- **Borderless window capture on Windows 10.** A new option next to OBS game capture shares windows without the yellow border, at the cost of more CPU and a little delay.
- **Loading rim.** Images, videos and link previews show a ring around them that fills as they download, instead of covering the picture with a "decrypting" box.
- **YouTube previews** use YouTube's play button and show the title above the video.

🐛 **Fixed**

- **Deleting a message removes all of its edits**, including when a moderator deletes someone else's message.
- **The call controls no longer spill out of a narrow sidebar.** Controls that don't fit move into a More menu.

## v1.67.31

✨ **New**

- **Hide edit history.** A new setting in Privacy & Safety sends each message as a placeholder followed straight away by an edit with the real text, and editing deletes your earlier versions, so nobody can read what a message used to say. Other apps will show these messages as edited.
- **Change what you're sharing** without stopping your screen share.
- **Join sounds play like soundboard sounds.** Your join sound is now sent by you when you join, and replaces the usual join chime for everyone else.
- **Keep voices clear** now also turns down the speech frequencies of soundboard sounds.
- **Read receipts show when** each person read a message.
- **DMs show the other person's status** in the room header, on mobile too.
- **Link previews** show a blurred preview and a loading rim while their image loads.
- **Widgets ask first.** Before a widget loads from a new site, Zam shows which site it connects to, which can see your IP address.

🐛 **Fixed**

- **Picking a mention in the middle of a message** no longer deletes the text right after it.
- **Deleting an edited message** also removes its edits, which could still show in the timeline.
- **Do not disturb** shows the same everywhere and switches off when you pick another status.
- **Rejoining a call after an update restart** works again, including after installing an Android update.
- **Window shares on Windows** no longer show the yellow capture border.
- **Quick-reaction custom emoji** are no longer cropped.

## v1.67.30

🐛 **Fixed**

- **A full phone no longer signs you out.** When storage ran out, Android could delete Zam's saved data, including your encryption keys, and Zam then had to sign you out. The Android and desktop apps now also keep your accounts and encryption data in a separate database on the device that storage cleanup does not touch, and put it back if it goes missing.
- **Zam no longer fills an almost full phone.** Message search indexing and background history downloads now pause when space runs low.

## v1.67.29

🐛 **Fixed**

- **Android no longer signs you out after closing the app.** On matrix.org and other servers with expiring sign-ins, swiping Zam away (or a notification arriving) right after it renewed your sign-in could lose the renewal, and the next start signed you out. Zam now keeps a second copy and uses it.

## v1.67.28

🐛 **Fixed**

- **New rooms show their history right away.** After joining a room from another server, older messages could stay missing until you restarted Zam. They now load on their own.
- **Spell-check suggestions no longer close the keyboard.** On Android, tapping an underlined word and then the keyboard closed it.
- **Settings search highlights just the setting you picked**, not the whole section around it.

## v1.67.27

✨ **New**

- **Mention groups.** Rooms and spaces can set up groups like @mods. Typing the group's handle pings everyone in it, and this works in any Matrix client. Groups made in a space apply to its rooms, and a new permission controls who can edit them.
- **Longer recent emoji list.** The emoji picker remembers your last 50 emoji. Choose how many it shows (10 to 50) in Settings > Messages & Media.
- **Quick reactions.** Your most recent emoji sit in the message hover bar for one-click reactions (desktop, 0 to 5, default 3), and in a "Quick react" submenu when you right-click a message in the desktop app. On mobile, the message menu opens with a row of recent emoji, like Discord.
- **Tidier message hover bar.** Less common actions (pin, forward, copy link, view source, report and others) moved into a small ⋯ menu.

🐛 **Fixed**

- **Message action icons match the rest of the app.**

## v1.67.26

✨ **New**

- **Clearer widget permissions.** A widget asking for access now shows a few plain groups ("Send messages as you", "See this room" and so on) with one switch each, instead of a long list of technical checkboxes. Risky ones are marked, and Details shows the full list. Opening someone else's widget is one click, and a new Permissions button in the widgets panel shows what you allowed and lets you reset it.
- **Widgets in rich presence get an icon.** An open widget shows on your profile with its icon (or a widget icon) and "Using a widget".
- **Custom join sounds.** Pick one of your soundboard sounds to play when you join a call. Other people's custom join sounds can be turned off in settings.
- **Add others' sounds to your soundboard.** Copy a sound someone played, or one from another soundboard, into your own.
- **Voices stay clear over screen-share audio.** An optional vocal cut takes the voice range out of a screen share's audio so people talking stay easy to hear. Toggle it in settings or on the share tile.

🐛 **Fixed**

- **Updating during a call rejoins the call** with the same mute and deafen state.
- **Attachments blocked by a room's policy server no longer hang** on "Sending attachment". They fail with a clear message, the room's later messages still send, and any attachment can be cancelled while it sends.
- **Policy server refusals read the same everywhere**, instead of sometimes showing a generic error.
- **You can add more than one widget.** The Add button is now there while a widget is open, and removing a widget no longer opens another one by itself.
- **GIFs keep playing behind an open image** in the viewer.
- **Long suggestion lists in the composer** (/, @ and :) are capped and scroll.

## v1.67.25

🐛 **Fixed**

- **Mentions show people's names.** A mention that arrived as a raw user ID (typed by hand, or sent through a bridge) or with an old nickname now shows the person's current name, including in forwarded messages.

## v1.67.24

✨ **New**

- **Images show a blurred preview while they load.** After an image has loaded once, the app keeps a tiny copy of it, so after a restart its placeholder shows a soft blur of the picture instead of an empty box while the real image downloads and decrypts.

## v1.67.23

🐛 **Fixed**

- **Encrypted images no longer jump the timeline while they load.** The "Decrypting image..." placeholder now takes the image's full size instead of a small bar, so nothing moves when the picture appears.

## v1.67.22

🐛 **Fixed**

- **Images in the web app no longer stop loading after fast scrolling.** Images scrolled out of view now really stop downloading, and their place in the download queue is freed, instead of possibly holding it until the page is reloaded.

## v1.67.21

⚡ **Improved**

- **Syncing stays fast in rooms full of images.** New messages are fetched ahead of everything else, and images download a few at a time at lower priority, so a busy room can no longer hold up sync on a slow phone connection.
- **Images that scroll far out of view stop downloading**, so the ones you are looking at load first. Link previews that scroll away are cancelled too.
- **Image and video boxes keep their size after a restart**, so the timeline no longer jumps while cached messages load.

🐛 **Fixed**

- **Custom emoji are no longer cropped or squashed.** Wide emoji in messages keep their shape, and emoji that are not square are no longer zoomed in.

## v1.67.20

⚡ **Improved**

- **Zam starts syncing sooner after it opens.** The first sync no longer waits for your notification rules to download, and the check for whether your homeserver supports sliding sync is skipped when it was confirmed in the last week.
- **The full room list arrives in fewer requests.** Large accounts load their rooms 300 at a time instead of 100, and Zam waits for the list to finish before preloading recent messages.

## v1.67.19

🐛 **Fixed**

- **"Who's watching" and video format support now work in calls that span homeservers.** Zam only announces them on your own homeserver's call server, where everyone in the call can hear them, instead of also trying other homeservers' call servers where it may only listen.

## v1.67.18

⚡ **Improved**

- **Custom emoji and stickers load faster and use less memory.** Zam now builds a few combined images for each emoji and sticker pack and keeps them on the device, so the pickers open without loading every emoji one by one. Editing a pack only rebuilds the part that changed, and animated emoji and stickers still play.
- **Small custom emoji no longer download at full size.** Reactions, autocomplete and emoji in messages used to fetch each emoji's original file even when drawn tiny.

🐛 **Fixed**

- **"Who's watching" and screen share quality in calls work again.** The list of who is watching a share never updated, and viewers' supported video formats never reached the sharer.
- **Double-clicking a fullscreen call pop-out now returns it to a window.**

## v1.67.17

⚡ **Improved**

- **The launch placeholders fade smoothly into the app**, and the placeholder room list now matches the width of your real one.

🐛 **Fixed**

- **Rooms no longer look unread at launch and then flip to read** as the app finishes connecting.
- **The room list and DMs no longer rearrange while syncing.** Saved order, favourites and low-priority rooms stay where they were, and a DM's position no longer jumps when messages decrypt.
- **The "join rooms" section in a space no longer fills up and then empties** during launch.

## v1.67.16

⚡ **Improved**

- **The app appears at once on launch.** Zam now shows your rooms and messages from what was saved on the device instead of a "Restoring session" screen, and finishes connecting in the background. While it loads you see soft placeholder spaces, rooms and messages in the shape of the app, not a spinner.
- **Messages sent before a room has loaded wait their turn.** The "you can send once the room has loaded" note is gone: type as normal and plain text is sent as soon as the room is ready. Edits, commands, attachments and threads still need the room to finish loading.

🐛 **Fixed**

- **Placeholder rows in the room and member lists were invisible** while loading. They now show.

## v1.67.15

🐛 **Fixed**

- **Profile pictures no longer flash coloured initials when the app loads.** Zam now keeps a tiny blurred copy of each avatar, shows it at once, and fades to the real picture when it arrives. Avatars you have already seen this session also reappear instantly when the saved room is replaced by the live one. The tiny copies are made as pictures load, so this is smooth from the second launch after updating.

## v1.67.14

🐛 **Fixed**

- **The screen no longer flashes when a room goes from saved to live on launch.** The room fade was replaying at that moment and dimmed the whole screen.
- **Messages no longer jump up when the message box appears.** The saved-messages note is now the same height as the real composer, including its typing-indicator row.
- **Saved messages open with names and avatars, not raw usernames.** The saved room list now keeps each sender's profile, so you no longer see `@user:server` with a placeholder avatar for a moment on every launch. This takes effect from the second launch after updating.
- **Replies show the message they answer straight away on launch** instead of "Original message not loaded".

## v1.67.13

🐛 **Fixed**

- **The sign-in page scrolls again and the language picker no longer covers the card.** On a short screen the bottom of the page was cut off with no way to reach it, and the language picker sat on top of the sign-in card. The picker now sits above the card and the page scrolls.

⚡ **Improved**

- **Loading feels like one step instead of several jumps.** The app fades in instead of cutting in, and the "saved on this device" note at the bottom of a room now takes the same height as the message box that replaces it, so the messages no longer shift when the room finishes loading.
- **Messages arrive first on launch.** The first sync asks for the room you had open and only a sliver of the room list, then fetches the rest right behind it. The sidebar shows your saved room list in the meantime.
- **Placeholder rows while lists load.** The member list and the room list show skeleton rows instead of an empty panel or "No rooms yet".
- **The Startup timing list in Debug settings now shows when the first sync answer arrives**, to tell server time from processing time.

## v1.67.12

✨ **New**

- **Language picker on the sign-in page.** Choose your language from the corner before you log in.
- **iOS Safari users are asked to install Zam before signing in.** Safari erases the storage of sites that are not installed after 7 days without use, so a dismissible banner now explains how to add Zam to the home screen.

🐛 **Fixed**

- **Copy buttons work on Android again.** Where the system clipboard was missing or refused the copy, buttons such as "Copy timing" did nothing; they now fall back to the older copy route.

⚡ **Improved**

- **Rooms load sooner after opening the app.** The room you had open is now requested in the very first sync, instead of the first request being cancelled and sent again once the app appeared.

## v1.67.11

🐛 **Fixed**

- **Android notifications no longer turn into a stream of "You have a new message" after the app is closed.** Accounts that sign in through an OAuth provider (such as matrix.org) have short-lived access tokens, and the push service kept using an expired one, so every message showed the generic text and buzzed, even while you were active on another device. The push service now refreshes the token itself, and messages it still cannot read are grouped into one "N new messages" line that only alerts once.
- **An unattended desktop window no longer marks messages read.** A focused window with nobody at it sent read receipts for every new message, so your phone skipped those notifications. Messages are now marked read only after recent mouse or keyboard input.

⚡ **Improved**

- **The search index for encrypted rooms is about 9 times smaller.** Duplicate entries are removed and the text is compressed; existing indexes are converted automatically.

## v1.67.10

✨ **New**

- **Optional OBS game capture for window shares on Windows.** Turn it on in the share quality options and Zam downloads OBS Studio's own game capture files (checked against pinned hashes) to capture games the way OBS does, without the yellow capture border. If the hook can't deliver frames, the share falls back to normal window capture without ending. Anti-cheat should treat it like OBS, but use it at your own risk.

## v1.67.9

✨ **New**

- **Share a file in calls.** Pick a video and Zam plays it for everyone as your share, sent at roughly the file's own bitrate instead of re-encoding a screen capture at up to 100 Mbps. You get play/pause, seeking, your own listening volume and stop on your share tile.
- **No yellow border around shared windows on Windows 11.** The first window share asks Windows for borderless capture; once you allow it, the border is gone. Windows 10 has no way to turn it off.

🐛 **Fixed**

- **The call picture-in-picture window can go fullscreen.** Use its new fullscreen button or double-click it, and press Escape to leave. Double-clicking no longer just maximizes it.
- **Picture-in-picture controls hide** after a few seconds without mouse or keyboard activity, and come back when you move the mouse.
- **Direct file transfers work with homeservers whose LiveKit token service runs as an application service** (such as tuwunel 2.1's recommended setup).
- **Rich presence falls back to the game's own icon** when its listed icon cannot be fetched.

## v1.67.8

✨ **New**

- **Rich presence can show the widget you have open**, with its name and icon (never the room or widget link). Turn it off per widget, or for all widgets under Settings > Rich presence > Matrix widgets.

🐛 **Fixed**

- **No popup flood after a long time away.** Old unread messages that arrive while the app catches up still land in your inbox, but no longer pop up or ping one by one.
- **Windows notifications replace each other per room** instead of stacking up once an earlier one has moved to Action Center.
- **Media playback shows in rich presence on macOS again.** ([#68](https://github.com/az4521/Zam/issues/68))
- **Call audio comes back after iOS puts the app in the background**, instead of leaving you effectively muted.
- **Edge swipes in the iOS Home Screen app no longer navigate back or forward** while you open the side drawers.

## v1.67.7

✨ **New**

- **Widgets are reachable from a video room before you join the call.** The call view's header now has a widgets button that opens the chat with the widgets panel.
- **Favourites switch to encrypted on their own** when you enter or generate your recovery key, the same way offline messages turn on.

🐛 **Fixed**

- **Emoji from the picker go where your cursor is** instead of at the end of the message, and replace any selected text. The same goes for custom emoji, GIFs and timestamps. ([#67](https://github.com/az4521/Zam/issues/67))

## v1.67.6

✨ **New**

- **Link previews travel with your message.** When you paste a link, Zam prepares its preview while you type and sends it along with the message, so others see the same preview without their homeserver fetching the page. Previews from other clients that do this show up too. To stop attaching them, turn off "Attach link previews to messages I send" in Settings > Messages & Media.
- **Wrap a link in `<` `>` to send it without a preview**, as in `<https://example.com>`.

🐛 **Fixed**

- **No more link previews for links inside code** (inline code and code blocks).
- **NeoBoard updates live for everyone on the board again.** On homeservers without sticky events, NeoBoard couldn't see who else had the board open and threw away their live drawing, so changes only showed up after a delay.

## v1.67.5

✨ **New**

- **Scheduled messages**: choose "Schedule message" in the composer's + menu and pick a time. Your homeserver holds the message and sends it then, even with Zam closed. A bar above the composer lists the room's scheduled messages, with Send now and Cancel. Text only for now. In encrypted rooms the message is encrypted when you schedule it, so people who join the room before it goes out can't read it.
- **Offline messages** (Settings > Security): Zam keeps a stand-in session on your homeserver, so a new sign-in can read messages sent while all your sessions were offline. It turns on when you set up recovery or enter your recovery key, or with the new "Turn on" button. It needs a homeserver that supports it.

🐛 **Fixed**

- **Tapping a notification for a message in a thread opens that thread** and highlights the message, instead of just the room. The same goes for thread mentions in your inbox and thread results in search. Notifications for thread replies now say they're in a thread.
- **Clicking a mention in your inbox jumps to the message** when it's in another room. It used to only open the room.
- **Two accounts in the same room no longer share one Android notification.** Each account gets its own notification, call ring and notification settings for the room, and tapping one opens the account it's for. Before, one account's notification replaced the other's, so a tap could open the wrong account.
- **Tapping a notification for another signed-in account is more reliable**: opening the app from a notification starts that account directly, the room still opens if switching accounts takes a few minutes, and a notification for an account that isn't signed in on the device now says so.
- **Pushes that don't say which account they're for** no longer show under whichever account is open when several accounts are signed in.

## v1.67.4

🐛 **Fixed**

- **New messages no longer arrive minutes late on a patchy connection** (mostly on Android). When the network dropped an answer from the server, Zam waited longer and longer before asking again, up to five minutes. It now asks again straight away, and a download that stalls part-way is restarted instead of holding up sync until the app is reopened.

## v1.67.3

✨ **New**

- **More of the widget API**: widgets can open their own dialogs, send stickers, open Matrix links in Zam, read this room's account data and see Matrix error codes. They also follow your language.
- **Resizable widgets panel** on desktop: drag its left edge, and the width is remembered. On mobile the panel now opens full-screen.

🐛 **Fixed**

- **NeoBoard no longer wipes the board when someone opens it in Zam.** Zam couldn't see the board's saved record, so NeoBoard started a new, empty board each time. Boards wiped before this update can't be brought back.
- **Widgets stop asking for the same permissions over and over.** Permissions you refuse are remembered too, you're only asked about new ones, and closing a prompt no longer counts as refusing.

## v1.67.2

✨ **New**

- **Open a room widget as a call tile**: from the new call controls button or the Widgets panel, a widget joins the call view like a video stream. It sits in the grid, can be spotlighted or made fullscreen, and closes when the call ends.
- **GIF picker media setting** in Privacy & Safety: favourite Tenor, GIPHY and KLIPY GIFs load straight from those sites by default, so they keep working when your homeserver's media is slow or down. Choose "Homeserver" to load only the copy saved when you starred them.

🐛 **Fixed**

- **Tenor, GIPHY and KLIPY links in chat load straight from those sites** when link preview media is set to "All", instead of waiting on your homeserver's copy. The homeserver's preview is still used if the site gives nothing.
- **Widgets such as NeoBoard no longer wait forever**: they now receive the room's events and state.
- **Every visible GIF in the picker plays** instead of waiting behind off-screen ones, a hovered GIF starts at once, and search results show a still frame while loading.

## v1.67.1

✨ **New**

- **Room widgets that use MatrixRTC (such as NeoBoard) now load.** Delayed events, sticky events and call transports are supported; any capability Zam still can't offer is named instead of failing silently.

🐛 **Fixed**

- **The desktop app no longer glitches after coming back from the background**: GIFs in the timeline showed as white boxes and rows overlapped while scrolling.
- **Old Tenor, Giphy and KLIPY favourites play again** in the GIF picker instead of showing a still frame, and favourites saved on another homeserver or by an older version no longer show as broken images.
- **Unlocking with your recovery key is quick again**: it no longer waits for every key in the backup to download. The full restore carries on in the background with its progress shown.
- **No more stray "You have a new message" notifications** after reading a room on another device; notifications for rooms you've read are taken down.
- **Redacted messages are removed from local storage**: the notification inbox, the room list snapshot and the search index.
- **The full search index build shows real progress**: which room it is on, and how far back it has reached.
- **Sliders and checkboxes follow your accent colour.**
- **Security**: messages crafted to freeze the app or exhaust its memory are handled safely, and push, call server, link and account data checks are stricter. On Android, other apps can no longer trigger joins, replies or calls through Zam.

⚡ **Faster and lighter**

- **Voice filters are unloaded** 30 seconds after the last call or mic test, freeing their memory.
- **The GIF picker plays at most 12 GIFs at once** and keeps memory bounded while you scroll through results.
- **Less memory for long videos, file transfers, shared files on Android and typing in the composer.**

## v1.67.0

✨ **New**

- **Room widgets**: widgets added to a room show in a new Widgets panel (room header menu). A widget someone else added asks before it loads, and you approve what each widget may do, optionally remembering your choice. Add one from the panel or with `/addwidget <url> [name]`.
- **Per-event-type permissions**: the Permissions tab in room settings lists a level for everything Zam sends (messages, reactions, polls, calls, live location, each room setting), lets you reset any row to the default, and supports custom event types. The reaction button is hidden when you aren't allowed to react.
- **Room nicknames**: use a different display name in one room, or across a whole space and every room in it, from the General tab of room settings.
- **Audit log for moderators**: a new room settings tab lists membership, moderation and settings changes, with filters.
- **Edit history**: click "(edited)" on a message, or use the message menu, to see every earlier version.
- **Block all invites** in Privacy & Safety. Invite notifications stop on all your devices, and inviting someone who blocks invites tells you so.

## v1.66.22

✨ **New**

- **Turn on encrypted favourite GIFs without your recovery key** on a verified session. Your other sessions unlock the list automatically.
- **No recovery key at hand? Choose "Get it from another device"** when the app asks for it. On a session that isn't verified yet, you can verify it from there and pick up where you left off.

🐛 **Fixed**

- **Favourite GIFs no longer get stuck on an old encryption key** that no longer matches what's on the server.
- **The room header icons now match**: search, threads, pins and notifications use the same outline style as the rest, on desktop and in the mobile menu.

## v1.66.21

✨ **New**

- **Click a room's name or topic to see its full details**: the whole name and topic plus the room's policies (policy server and server ACL). It opens as a bottom sheet on mobile.
- **The room header gives the name its full width**, and the topic uses whatever space is left.
- **Room settings show the room's policy server**, and a message refused by the policy server now says so.

🐛 **Fixed**

- **New messages show up promptly after switching back to the app** or changing between Wi-Fi and mobile data. On Android they could take minutes.
- **Android notifications show the actual message more often**: if a push wakes the phone before the network is ready, the app now waits for it instead of posting "You have a new message", and repeated pushes no longer stack duplicate lines.
- **Building the full search index no longer hangs.** Slow history requests and decryption time out and move on, Cancel stops the build at once, and the progress line shows the room being indexed and when it is waiting for sync.
- **Custom emojis no longer blink** when you reopen the emoji picker or type in the composer.

## v1.66.20

✨ **New**

- **The app icon shows an unread badge on iOS**, and an incoming call keeps ringing and vibrating until you answer or dismiss it.
- **Your screen stays on during video calls.**
- **Large rooms (500+ members) load faster**: the member list shows active members with the room's real member count, and mentions search the user directory.
- **Discord favourite GIFs import out of the box** through a built-in service; you can still use your own.

⚡ **Faster**

- **Unread rooms are prefetched at your read position**, so opening one jumps straight to where you left off.
- **Quicker startup**: settings, pickers, emoji data and other dialogs now load when you first open them.
- **Lower memory use**, especially in big rooms and in the desktop app while it's in the background.

🐛 **Fixed**

- **Discord favourites imported on another device are no longer uploaded twice.**

## v1.66.19

⚡ **Faster**

- **Attachments start uploading as soon as you add them**, so pressing Send only posts the message. You can turn this off in Settings > Debug if your server limits uploads.
- **Rooms you can see in the room list load their recent messages in the background**, so opening one on a slow connection shows text right away.

✨ **New**

- **Encrypted favourite GIFs unlock on verified sessions** without your recovery key, using your message key backup.

🔒 **Privacy**

- **Push notifications no longer send your Matrix user ID or device ID** to the push gateway.

🐛 **Fixed**

- **X posts show every image** (up to 20, not just 4), plus link-card and article cover images, and direct image links embed.

## v1.66.18

✨ **New**

- **Pop a call out into its own window**, so you can keep it in view while you use the rest of Zam.
- **See each device someone joined a call from**, instead of a tiny indicator, when they're in a call on more than one device.
- **A warning when your server blocks your account or your upload quota runs out**, for example on matrix.org.
- **Import favourite GIFs you uploaded to Discord** (desktop app), through a small self-hostable link-refresh service you set up in Settings.

⚡ **Better screen shares**

- **No bitrate ceiling:** shares now default to Automatic and follow your live upload speed instead of an old best-ever reading. A manual cap is still available.
- **Shares no longer get stuck at half resolution** for viewers, including on high-DPI screens.

🐛 **Fixed**

- **Mentions not notifying in encrypted rooms set to "mentions only".**
- **Being kicked from a call** no longer reconnects you automatically.
- **Turning on encrypted favourite GIFs** now asks for your recovery key when it's needed.

## v1.66.17

⚡ **Faster**

- **Zam starts up faster**, most noticeably on phones and slow connections: it no longer waits for three server checks in a row before showing your chats.
- **Less memory over a long session:** rooms you haven't looked at for a while keep only their newest messages in memory, and load the rest again when you scroll up.

🐛 **Fixed**

- **Telegram sticker imports freezing partway through.** A sticker that won't download now fails on its own instead of stopping the import.
- **Imported Telegram stickers are named after their emoji** (for example `Pack_joy_3`) instead of just a number.

🛠️ **Debug**

- **Settings > Debug > Startup timing** shows how long each startup step took, with a copy button for bug reports.

## v1.66.16

✨ **New**

- **Messages show greyed out until they're sent**, so you can tell when one hasn't reached the server yet.
- **A loading bar on the "Restoring session" screen** while Zam starts up.

🐛 **Fixed**

- **Tapping a notification opening the room you were last in** instead of the message, when Zam was still starting up (Android) or the open window was still loading (web app).
- **Accounts on different servers sharing the sticky call membership setting** (Debug). It's now per account, and Zam only uses it when your homeserver supports it.
- **Calls after signing into another account in the same window** possibly using the previous server's TURN details.

## v1.66.15

✨ **New**

- **Timestamps in everyone's local time:** write `<t:1700000000>` (or `<t:1700000000:R>` and the other Discord styles), or pick a date with "Insert timestamp" in the composer's + menu. Each reader sees it in their own time zone; other Matrix apps see it in UTC.
- **Disconnect from voice:** moderators can remove someone from a voice channel without kicking them from the room, from the participant's menu in the call. Only works on people using Zam.
- **Encrypted favourite GIFs (optional):** Settings > Messages & Media > GIFs can encrypt your favourites list so your homeserver can't read it. Off by default; your other devices need your recovery key or a verified session to read the list.

🐛 **Fixed**

- **Green and purple bands, and crashes, with videos in the attachment viewer and the composer's attachment preview.** Zam no longer keeps more videos decoding than your graphics card can handle.
- **Importing favourite GIFs from Discord twice** adding duplicates.

## v1.66.14

🐛 **Fixed**

- **The Telegram sticker import asking for a bot token** even though Zam's built-in sticker service is available. Packs now import with just a link again.
- **Android: "Sync now" for the search index failing** with "MatrixClient has been stopped" after the app had been in the background.
- **Flatpak: the update message** now says why an update has to go through your software center (it needs new permissions, you declined the prompt, or your Flatpak is too old), instead of looking like a broken updater.

## v1.66.13

✨ **New**

- **Recently used emoji:** your 10 most recently used emoji (including custom ones) now show at the top of the emoji picker, with their own tab. The list follows you across devices. You can hide it in Settings > Messages & Media.
- **Import favourite GIFs from Discord:** on desktop, Settings > Messages & Media can import the favourite GIFs from your Discord app, including Snap and Flatpak installs of Discord and Discord Canary. GIFs hosted on Discord itself can't be imported, because their links expire.

🐛 **Fixed**

- **Rooms whose last message has a reaction showing as unread again** after a restart.
- **Android: notifications for messages you already read on another device** popping up when the phone came back on.
- **Android: notifications showing an "N" avatar** when the message couldn't be loaded. They now use the room's name or Zam's icon.
- **Android: notifications staying up** after you read everything on another device, on servers that send a "nothing unread" update.
- **The Telegram sticker import** missing from Settings since stickers moved to the Emotes tab.

## v1.66.12

✨ **New**

- **Rejoin after a restart:** if Zam closes or crashes while you're in a call, it offers to rejoin that call next time it starts (as long as people are still in it).
- **Picture in picture:** the streamer's avatar now sits next to their name. On desktop the pop-out window has the same look as the in-app one, plus mute, deafen and hang up buttons, and you can drag the in-app window out of Zam to pop it out, or drag it back in.
- **Long code blocks** are now cut off at about 20 lines, with a Show more button to see the rest.
- **Images open faster:** the lightbox shows the image you already see straight away and sharpens it as the full one loads. Photos sent from Zam now use the start of the full image as their preview, so opening one continues from what's already downloaded.
- **Tweets with HLS-only video** now play.
- **Link previews** of the web app now show Zam's name, description and icon.
- **Adaptive video quality** is now on by default.

🐛 **Fixed**

- **The media tab using a lot of memory:** it loaded full-size images, all at once. It now loads thumbnails, only for the tiles you can see.
- **Encrypted images being downloaded and decrypted again** every time you opened them.
- **Screen shares stuck on VP8** on some computers whose graphics card can encode H.264.
- **People watching a screen share missing from its watcher list**, especially after someone left and rejoined.
- **The picture-in-picture watcher list hidden under its buttons**, and the call screen's watcher list being cut off.
- **VP8 missing** from the hardware video decoding debug list.

## v1.66.11

🐛 **Fixed**

- **Screen shares jumping back and forth on Linux with an NVIDIA card (Flatpak):** with NVIDIA hardware video decoding on, a decoded frame could be shown before it had finished arriving, so the picture flicked back a few frames over and over. Each frame is now complete before it's shown.

✨ **New**

- **Telegram video stickers:** sticker packs imported from Telegram now bring their video (.webm) stickers along too.

## v1.66.10

🐛 **Fixed**

- **Screen shares jumping back a frame or two, over and over:** on computers whose graphics card encodes H.264 or HEVC, shares were sent in a layered form that made viewers' pictures skip backwards several times a second, at any bitrate. Shares are now sent without it.
- **Push to talk looking like a mute:** letting go of the push-to-talk key muted the mic the same way the mute button does, so everyone else saw a muted mic and heard their mute and unmute sounds. Now it just looks like you stopped talking. The mute button still mutes.
- **A Windows capture-helper share at a high bitrate climbing and crashing over and over:** after the connection gives way once, the share now levels off just below that point instead of repeatedly climbing back into it.

✨ **New**

- **Middle-click autoscroll** now works on Linux and macOS too, not just Windows.

## v1.66.9

🐛 **Fixed**

- **Encrypted screen shares from the Windows capture helper freezing for seconds at a time:** about half of the share's keyframes were thrown away by viewers before they could be decrypted, so every bit of packet loss or quality change froze the picture until one got through. Keyframes now reach viewers intact.
- **Shares stuttering for viewers on slower connections:** shares are sent as two layers again (the Windows capture helper included), and a viewer whose connection can't carry the full picture moves to the smaller one and stays there, instead of being flipped back and forth.

✨ **Changed**

- **Screen shares default to 8 Mbps.** The upload measurement can only lower it. More than 8 Mbps can still be picked by hand, with a warning that slower viewers may stutter; saved picks above 8 Mbps are reset to 8 once.

## v1.66.8

🐛 **Fixed**

- **A share frozen for a viewer on a slower connection:** when a viewer's connection couldn't carry a share's full bitrate, the call server kept sending it anyway and the viewer's picture froze for good. Viewers now tell the sharer how much actually reaches them, and the share drops to a bitrate that fits within a few seconds, then stays there for a while before trying higher again.

## v1.66.7

🐛 **Fixed**

- **Memory growing over a long call:** every screen share, camera toggle and codec switch left its video sender behind for the rest of the call, holding its memory. Encrypted calls switch codec whenever someone joins or leaves, so busy calls grew fastest. Old senders are now cleaned up.
- **A Windows window share turning grey for viewers after a graphics crash** in unencrypted calls (common while a game fills the video memory): the share now keeps going after the call reconnects.

## v1.66.6

🐛 **Fixed**

- **Windows window shares freezing, especially while streaming a game:** the native share's placeholder frames could stop reaching the encoder, so the share froze for viewers while the capture kept running in the background. This was most likely with the GPU busy, as it is in a game.
- **Stutter at the start of a native share and on unsteady connections:** a native share now starts at a modest bitrate and follows the connection every half second instead of every two, and a timing bug that made viewers drop frames and ask for keyframes on a jittery link is gone.

## v1.66.5

🐛 **Fixed**

- **Missing buttons and menus after startup:** permission-gated controls (space settings, pin and delete in the message menu, the call participant menu) stayed hidden when a room's power levels arrived after it was first shown. They now appear as soon as the power levels load.
- **Join call button** for calls whose members joined from newer clients now shows up once those members load, without switching rooms.

## v1.66.4

🐛 **Fixed**

- **Stuttering, freezing screen shares:** a share sent as one layer (every H.264 share, including the native Windows encoder) left the call server nothing lighter for a viewer whose connection couldn't keep up, so it kept pausing and resuming them. Viewers now tell the sharer when that happens, and the share lowers its bitrate until everyone can follow, then climbs back. The call stats panel says when your share is being held down.
- **Stopping a native Windows share** could take the capture helper down, and a helper whose share had already fallen back to the browser kept encoding in the background, using more and more memory.
- **A closed shared window** left a native share frozen on its last frame, and an encoder error froze it for good. The share now ends, or the encoder restarts.
- **Share audio cutting out** while a share is busy: its buffer now grows a little after each dropout instead of starting over.
- **Join call button missing** for a call in the first room you open after starting Zam.
- **Your own speaking indicator** now lights up as you talk, instead of waiting for the server.
- **"You's screen"** now reads "Your screen".
- **Direct file transfer:** a resent part that differs from the first one starts that block over.

## v1.66.3

✨ **New**

- **Telegram sticker import:** Settings > Emotes (stickers) can import a Telegram pack from a `t.me/addstickers/<name>` link. Animated stickers are converted to animated WebP in the app. Zam's own sticker service handles the Telegram side, so you do not need a bot token. If that service is unreachable you can paste your own.
- **Add uploads in two steps:** choosing an emote, sticker or soundboard file now shows a preview first, so you can set the name (and an emoji for sounds) before pressing Add.
- **Soundboard emoji:** sounds can have an emoji, shown big on their button in the soundboard.
- **Polls notification rule:** one row in the notification rules list now controls poll start and end alerts, which used to ping like ordinary messages.
- **Smoother screen shares:** incoming shares are held back by about 170 ms by default to hide jitter and rubber-banding, and the call stats panel has a slider to change it.

🐛 **Fixed**

- **Empty sticker picker:** with no sticker packs it now offers a button to the Emotes settings instead of a dead end.
- **Sticker and emoji pickers:** a blurred preview shows while each full image loads.

## v1.66.2

✨ **New**

- **Presence on servers without it:** on a homeserver that has presence turned off (matrix.org, for example), Settings > Account now has "Share my status through my profile". When it is on, Zam publishes your online, away or busy state in a profile field, and other Zam users see it in member lists and DMs. It is off by default, because anyone who can read your profile can see it. Invisible removes it.
- **Role tags:** rooms can name, colour and give an icon to each power level (MSC3949). The member list groups people by tag, the timeline and profile card show the tag, and room settings has a Role tags editor.
- **Message bubbles for everyone:** the bubble style can now apply to all messages, separately from the right-aligned layout.

🐛 **Fixed**

- **Slow file transfers:** a direct file transfer whose checks took a moment could sit still for about a minute. The receiver now keeps data that arrives during the check, so it carries on at once.

## v1.66.1

🐛 **Fixed**

- **Flatpak restart after an update:** "Restart to apply" could close Zam without starting the new version, mostly on Wayland desktops such as sway and Hyprland. Zam now starts the update on your desktop with your display settings, and if that still doesn't work it stays open and asks you to quit and reopen it. This takes effect from the update after this one.

## v1.66.0

✨ **New**

- **Edit in the main composer:** editing a message now opens it in the main message box under an "Editing message" bar, with mentions, emoji, autocomplete and markdown. Your unsent draft comes back when you save or press Esc. Works in rooms and threads.
- **DMs look like DMs:** a direct message now starts with the other person's avatar and name and "This is the beginning of your direct message history", instead of a room's welcome header.
- **Direct file transfer, version 2:** the protocol now matches the shared draft written with the Vommet project. Every 1 MiB block is checked as it arrives, so a damaged block is resent instead of failing the whole file at the end. LiveKit packets are signed. When the sender has no voice server, the two devices connect over a direct WebRTC channel, which goes only through TURN if you have relay-only on. Your other devices see "Accepted on another of your devices", and an offer that didn't come from the device it names can't be accepted. Older Zam versions can't send files to this one or receive from it, so update both sides.
- **Plugins:** plugins can carry call audio and video over their own network (for example I2P or Tor), and can open raw TCP and UDP sockets to the servers their manifest lists, on desktop and Android.

🐛 **Fixed**

- **Mentions survive edits:** editing a message no longer turns its mentions into plain text.
- **File transfers and other servers:** a file transfer only connects to the voice server the other person's homeserver advertises. Before, anyone in the room could point your device at a server of their choosing.
- **Received file names:** file names are cleaned more strictly before saving, and an offer can stay open for at most a day after it was posted.

## v1.65.9

✨ **New**

- **Screen shares are opt-in:** someone else's screen share no longer opens by itself. Click Watch on its tile to see it.
- **See who's watching:** screen share tiles show how many people are watching, and hovering lists their names.
- **Mute a screen share's sound:** remote share tiles have a mute button for the share's audio. While you share with system audio, you can mute your share's sound without stopping the share.

🐛 **Fixed**

- **Mute and deafen:** muting or deafening now really stops sending your microphone. Before, with Zam's audio processing on, others could still hear you and see your speaking ring light up.

## v1.65.8

✨ **New**

- **YouTube video titles:** YouTube link previews now show the video's title and channel under the thumbnail.

🐛 **Fixed**

- **YouTube Shorts and youtu.be links:** Shorts links now get the YouTube player, in a vertical layout, instead of a plain link card. A timestamp in a youtu.be or YouTube link (`?t=1m30s`) now starts the video there.

- **Rooms unread after a reload:** an encrypted room you had already read could show as unread again every time Zam started, and reading it again didn't clear it. It now stays read.

## v1.65.6

🐛 **Fixed**

- **Tweet GIFs in the viewer:** opening a GIF from an embedded tweet no longer shows "Could not load this video". It now plays in the viewer and loops like it does on Twitter.

## v1.65.5

🐛 **Fixed**

- **Screen share size:** native screen shares (Windows window shares and Android) now tell the call server and other clients their real picture size. They used to report a tiny 64x64 size, which every viewer, including Element Call, was given.

## v1.65.4

🐛 **Fixed**

- **Screen share stutter:** native screen shares (Windows window shares and Android) no longer judder for viewers. Frames were being shown at uneven intervals even when they all arrived; they now play back at the pace they were captured.

## v1.65.3

✨ **New**

- **View reactions:** "View reactions" in a message's menu (right-click, or ⋯ / long-press on mobile) shows who reacted with what. Each reaction has its own tab, every reactor appears with the time they reacted, and your own reaction has a remove button. It is a dialog on desktop and a bottom sheet on mobile.
- **Invisible is properly invisible:** while your status is Invisible, read receipts are sent as private and typing notifications are not sent.

🐛 **Fixed**

- **X/Twitter GIFs:** clicking a GIF in a post embed now opens it in the viewer, like photos do.
- **Servers without presence:** on a server that has presence turned off (such as matrix.org), the status picker is hidden instead of offering choices that do nothing.

## v1.65.2

🐛 **Fixed**

- **Replies now ping the author:** a reply used to leave the author of the message out of the mention list, so they were never notified. The reply bar has a new `@ ON / @ OFF` toggle, like Discord, and Settings → Messages and media has a "Ping on reply" option for the default (on).

## v1.65.1

🐛 **Fixed**

- **Theme variable names:** the theme CSS variables are now `--zam-*` instead of `--discord-*`. If you use custom CSS or a plugin that references the old names, update them (the Example Theme and Emoji Stealer plugins have new versions).

## v1.65.0

✨ **New**

- **Smooth window sharing on Windows:** sharing a window from the Windows app now captures and encodes it outside the browser engine, on every frame the window draws, with your graphics card's encoder. Sharing a game no longer stutters while the game keeps the GPU busy. Your own preview shows exactly what others see. The "Windows capture helper" switch in the screen share quality options turns it off.
- **Screen sharing from Android:** the Android app can now share your screen in calls, including on older Android System WebViews. A notification shows while you share, with a "Stop sharing" button.
- **Separate interface scale and message text size:** the text-size setting is now two: interface scale (75-150%) for the whole app, and message text size (80-200%) for messages and the composer. Your old setting carries over to the interface scale.
- **Build the full search index:** Settings → Debug has "Build full index now", with progress and a cancel button. On Android, the app fetches encrypted history in the background (on Wi-Fi, when the battery isn't low) so indexing has less to download when you open it.

🐛 **Fixed**

- **Search missing older messages on mobile:** history whose keys arrived later from key backup was never indexed, so search only found what you had scrolled through. Existing installs re-index their history once.
- **Screen share bitrate slider:** a bad upload-speed estimate could let the slider go far above what your connection can carry. Unrealistic readings are now ignored, and a bad stored value is corrected.

## v1.64.1

✨ **New**

- **Plugin debug tools:** plugins can add their own section to Settings → Debug, below Zam's debug tools (`zam.ui.addDebugSection`).

🐛 **Fixed**

- **Soundboard and other call data on desktop:** after the graphics process restarted, the desktop app ignored everything other people sent in a call besides audio and video, such as soundboard sounds. It now receives them again.
- **Rich presence left behind on your profile:** what you're playing or listening to is now cleared when you close the app or sign out, and leftovers from a session that quit or crashed are cleared the next time you start.

## v1.64.0

✨ **New**

- **Discord servers bridged with ZDMB look like Discord:** [ZDMB](https://github.com/az4521/ZDMB) (Zam Discord-Matrix Bridge) is a new fork of the Out Of Your Element bridge that tells Zam how a Discord server is laid out. The next three points are what Zam does with it.
- **Discord categories:** in a ZDMB space, channels are grouped under their Discord categories, which you can collapse. A collapsed category keeps the channel you're in visible and shows a dot when a hidden channel has unread messages.
- **Discord channel icons and names:** each bridged channel shows Discord's icon for its type (text, voice, stage, announcement, forum, media, thread, private thread) and its name without the bridge's `[🔊]` / `[⛓️]` prefix, including channels you haven't joined yet.
- **Discord threads:** threads you've joined sit under their channel. The message a thread was started from gets a chip with the thread's name, member count and unread badge that opens it, joining it first if needed. The channel's Threads panel lists its threads, and inside a thread the header shows `# channel ›` to get back.
- **Forwarded messages say where they're from:** forwarding a message now records who sent it, where and when (MSC4553). Forwards show the original under a "Forwarded from" label with a footer that opens the original, and notifications and previews show the original too. Apps without support see a "Forwarded from" line with a link and the original quoted.
- **Animated thumbnails:** GIF, APNG and animated WebP/AVIF uploads get an animated thumbnail instead of a still one, so they keep moving in apps that show the thumbnail inline (any app in an encrypted room). Images marked as animated now load at full size so they don't freeze.
- **Name colours in the member list:** members show their name colour once another part of the app has loaded it. Offline members' colours are dimmed.

🐛 **Fixed**

- **Swiping photos in X/Twitter previews:** stepping to the next photo in the viewer shows its thumbnail at the right size right away, instead of an empty box until the full photo loads.

## v1.63.2

✨ **New**

- **Proxy settings on Android:** Settings → General → Network now works on Android too, with the same panel as desktop. The proxy also covers push notifications and quick replies. Android has no PAC files and no "only through the proxy" mode for calls.
- **Calls in the server list:** servers, Home and folders show a speaker badge when someone is in a call in one of their rooms, and a LIVE badge when someone is screen sharing in your call. Hovering an icon shows a card with the name and who is in each call.
- **Pan zoomed images past their edges:** in the image viewer, a zoomed image can now be dragged a little past its edges, so text at the edge is no longer stuck under the toolbar or caption.
- **Message link pills** now end in a chevron and speech bubble, so a link to a message looks different from a link to a room.

🐛 **Fixed**

- **Edited messages showing up empty:** an edited message could show only "(edited)" with no text, mostly on Android. It now shows the original text until the edit can be decrypted, and edits that failed to decrypt while the app was in the background are retried when you come back.
- **Rooms staying unread on a slow connection:** opening a room marks it read right away instead of waiting for the server, and clearing "Mark as unread" is instant too.
- **Swiping a zoomed image:** the zoomed image now slides fully off the screen, and the next image comes in from off-screen instead of popping in.

## v1.63.1

✨ **New**

- **Message link pills:** a pasted link to a message now shows as a small pill naming where the message is: `#room name` for a room, or the person's avatar and name for a DM. Hovering a pill highlights the matching preview card. Links you gave your own label are left as they are. Thanks to the community author of the Message Link Pill plugin, now built in and on by default (turn it off under Settings → Plugins).
- **Favourite videos:** video messages can be starred like images and GIFs. Starred videos play as muted, looping tiles in the GIF picker's Favourites tab and send as videos.

## v1.63.0

✨ **New**

- **Plugin ringtones:** plugins can now add their own ringtones, either a sound file or one they play themselves (for example through MIDI). Pick one under Settings → Voice & audio → Ringing, which now has a ringtone menu with a short preview. If the plugin is turned off or its ringtone fails to start, the built-in ringtone plays instead, so a call always rings.
- **Smoother swiping in the image viewer:** letting go of a swipe now slides the current image fully off while the next one slides in, and a short swipe springs back, instead of the image swapping before the animation finished. The images on either side are loaded ahead of time (decrypted ahead in encrypted rooms), and the chat thumbnail shows while the full image loads.

🐛 **Fixed**

- **"New messages" bar:** it no longer spreads over the member list or thread panel, and shrinks to fit the chat when a side panel is open. The "Jump to present" button had the same problem.
- **Custom reaction names:** hovering a custom (image) reaction shows its name, like `:blobcat:`, instead of an `mxc://` link. Custom reactions you send now carry their name for other apps too.
- **Green and purple bands in X/Twitter previews:** GIFs in tweet previews only play while they are near the screen, so a chat full of them no longer runs out of video decoders.

## v1.62.0

✨ **New**

- **Spoilered images:** tap an image waiting to be sent and turn on **Mark as spoiler**. Its filename gets a `SPOILER_` prefix, and it shows in the chat as a blank cover marked "Spoiler" until someone clicks it. Spoilers from Discord bridges and other apps that use the same filename prefix are covered too.
- **Richer X/Twitter previews:** tweet links now show the full post text with line breaks and links, quoted posts, what a post replies to, polls, community notes, GIFs and like/repost counts. Links through FxTwitter mirrors (fxtwitter, fixupx, vxtwitter, fixvx) get the same card.

## v1.61.4

✨ **New**

- **Images fit the screen by default:** the image viewer now opens images fitted to your screen. If you had switched **Fit images to the screen** off, it stays off.

🐛 **Fixed**

- **Search index sync between your devices:** a device whose search index had gaps from before index sync existed never got them filled from your other devices, because it thought those stretches were already indexed. Each sync now compares how many messages each device holds per day, and a device holding more sends that day. Sync also runs again when you return to the app after half an hour, not only when it starts. Both devices need this version.

## v1.61.3

✨ **New**

- **Fit to screen in the image viewer:** a new button next to the zoom controls enlarges an image smaller than your screen to fill it. To have every image open that way, turn on **Fit images to the screen** in Settings → Messages and media (off by default).

🐛 **Fixed**

- **Zoom percentage is accurate:** the viewer now shows the image’s real scale, so a large image shrunk to fit your screen shows, say, 49% instead of 100%.
- **Copy image copies the full image (desktop app):** right-click → Copy image on a photo in the chat now copies the original instead of the smaller preview shown in the timeline. Save image as also saves the original for encrypted photos and gallery photos.

## v1.61.2

✨ **New**

- **Swipe between photos on mobile:** in the full-screen viewer, swipe left or right to move to the next or previous photo or video in a gallery or room. When you're zoomed in, a swipe pans the photo; once you've panned to its edge, swipe again to move on.

## v1.61.1

🐛 **Fixed**

- **"Manage sessions" opens the right page again:** on accounts that sign in through an account provider, the link to manage your sessions now lands on the session list with providers that use the current Matrix names for it, instead of the provider's front page.
- **Time zone uses the standard profile field:** your time zone is now saved under the name the Matrix spec defines, so other apps that follow the spec can show it. Time zones set by older versions still show.
- **Better compatibility with newer servers and apps:** call clean-up after a crash, presence under sliding sync, notification previews, call summaries, location messages, live location and Element's space order now also understand the standard Matrix names, not only the older experimental ones.

## v1.61.0

✨ **New**

- **Media galleries:** several photos, videos or files sent together now arrive as one message with one caption (MSC4274). Photos and videos are laid out in rows that fit your window, each keeping its own shape, and open full screen with arrows to step through them. Galleries sent from other apps that support them show the same way.
- **Galleries are found everywhere:** they show in the room's media panel, match `has:image` and the other search filters, and their caption can be edited like any other.

Apps that don't support galleries yet, such as Element, show only the caption. If that's a problem in your rooms, turn on **Settings → Debug → Don't send galleries** to send each file as its own message.

## v1.60.23

🐛 **Fixed**

- **H.264 screen shares no longer freeze on busy content:** sharing something that changes a lot (a video, a game) as H.264 could freeze for several seconds at a time for viewers. H.264 shares are now sent as a single stream, so viewers get a steady picture. VP8, VP9 and HEVC shares are unchanged.

## v1.60.22

🐛 **Fixed**

- **H.264 screen shares now play between different app versions:** a share sent as H.264 could show nothing at all to a viewer whose browser numbers H.264 differently from the sender's (for example the web app in an up-to-date Chrome watching the desktop app). Calls now use a separate connection for receiving, so the viewer always understands what it's sent.

## v1.60.21

🐛 **Fixed**

- **H.264 screen shares froze in encrypted calls:** viewers saw only the first frame of a screen share sent as H.264, then nothing. It now plays normally. Shares sent as VP8, VP9 or HEVC were not affected.
- **Screen shares no longer switch codec when the screen is still:** a share of a screen that wasn't changing was mistaken for a broken encoder after a few seconds and restarted on another codec, over and over.

## v1.60.20

✨ **New**

- **Stop watching a screen share:** someone else's screen share now has a "Stop watching" button. It stops the video and its sound for the rest of the call, and the tile stays with a "Watch stream" button to start again.
- **Mute just a screen share's sound:** right-click someone who is sharing sound and pick "Mute screen share". Their voice stays on.
- **Picture-in-picture without the address (desktop):** the pop-out video is now Zam's own small always-on-top window instead of the system one, which showed the loopback address and port the app runs on. It follows the same stream as the floating video and shows its name; hover it for mute, camera, hang up, back to the call and close.

🐛 **Fixed**

- **Shared tabs and windows were black for viewers:** on computers whose graphics card encodes HEVC, sharing a browser tab or a window showed viewers a black screen. Shares are now trimmed by up to 3 pixels to a size the graphics card accepts, and if its encoder still won't start, Zam tries the next one, ending with software encoding.
- **Soundboard sounds can come quickly again:** the shortest gap between one person's sounds is back down to 250 ms.

## v1.60.19

🐛 **Fixed**

- **Read rooms open at the bottom again:** a room you had fully read could open scrolled far up, with no "New Messages" divider, whenever its newest activity was something not shown as a message (someone joining, a reaction, an edit). It now opens at the newest message.

## v1.60.18

🐛 **Fixed**

- **Less memory after watching YouTube videos:** a YouTube video you played and then paused stayed loaded (over 50 MB each) until you scrolled far away from it. It now goes back to its thumbnail as soon as it's off screen or the window is hidden, and clicking it carries on where you left off.

## v1.60.17

🐛 **Fixed**

- **Message box placeholder is centred for real:** in rooms where you can't send messages, the text still sat a few pixels below the icons beside it. The message box is now vertically centred, so the placeholder and the typing cursor line up with the icons.
- **GIFs no longer stay blank after the window was hidden:** GIF-style videos in the timeline and the GIF picker that went black or white after the app sat in the background now reload when you come back.

## v1.60.16

🐛 **Fixed**

- **The emoji picker scrolls smoothly again:** since 1.60.15 it stuttered every time a new row of emoji scrolled in. Emoji in the picker are now drawn from a few preloaded images instead of one image per emoji.
- **No more "Return to live" banner after catching up:** when you opened a room at your unread messages and then marked it read, the bar at the top switched to "Viewing message context - Return to live". It now keeps the "Jump to present" button.

## v1.60.15

🐛 **Fixed**

- **The emoji picker opens instantly:** it used to take seconds to open, especially with big custom emoji packs, because it built every emoji at once. The emoji and sticker pickers now only draw what's on screen.
- **Custom emoji and stickers load faster and are kept on your device:** the pickers now load small previews instead of full-size images, and keep them so reopening a picker doesn't download them again. They're removed when you sign out.
- **Less memory in the desktop app while it's behind other windows:** the app now frees graphics memory when its window is fully covered, not only when it's minimised.
- **Message box placeholder lines up again:** in rooms where you can't send messages, the placeholder text sat a few pixels below the icons beside it.

## v1.60.14

✨ **New**

- **Mark as unread:** mark a room unread from the room list's menu, or from a specific message so that message and everything after it show as new. On phones it's in the message's long-press menu, in the desktop app it's in the right-click menu, and in a desktop browser Alt+click a message. The room stays unread on all your devices (and shows as unread in other Matrix apps) until you read it, press Escape or click "Mark as read".

🐛 **Fixed**

- **Catching up now works after restarting the app:** the "New Messages" line and the unread bar only appeared for messages that arrived while the app was open. Rooms now open at where you stopped reading, without loading the whole gap first: newer messages load as you scroll down, and "Jump to present" takes you straight to the latest.

## v1.60.13

✨ **New**

- **Catch up on rooms like in Discord:** opening a room with unread messages now starts at the "New Messages" line instead of just above it, and a bar at the top shows how many messages arrived and since when. Click the bar to jump back to where the new messages start, or "Mark as read" to dismiss it.
- **The "New Messages" line stays put:** it no longer disappears as soon as you scroll to the bottom, so you can always find where you left off until you leave the room. Shift+PageUp jumps back to it.

🐛 **Fixed**

- **Less memory in encrypted rooms:** opening a busy encrypted room no longer checks the encryption status of hundreds of messages all at once, which permanently grew the app's memory use by tens of megabytes. Background search indexing also decrypts in smaller batches.

## v1.60.12

🐛 **Fixed**

- **Member list no longer freezes the app in huge rooms:** opening the member list in a room with thousands of members (like Matrix HQ) used to lock up the client. It now opens instantly and scrolls smoothly, however big the room.
- **Lighter presence updates:** online dots now only update and refresh for people you can actually see (direct messages, visible member list rows, an open profile card), instead of everyone the app has ever shown. Presence is no longer fetched for rows you scroll past quickly.
- **Member list follows room switches:** switching rooms with the member list open now loads the new room's full member list and starts it at the top.

## v1.60.11

✨ **New**

- **Accept and Decline on invite notifications:** an invite notification now has Accept and Decline buttons. Accept opens the app, joins and takes you into the room; Decline turns the invite down without opening anything.

🐛 **Fixed**

- **Invite notifications made sense of:** an invite used to arrive as "New message: You have a new message" with Reply and Mark as read buttons that couldn't work. It now names who invited you and to what: the person's name and picture for a direct message, or the room's or space's name and picture with who invited you. Tapping it opens your pending invites.
- **Declined invites stay gone:** an invite you declined from an Android notification no longer lingers in your pending invites.
- **Smoother scrolling back through history:** scrolling up through older messages no longer jumps, stutters or undoes your own scrolling as images, videos and link previews load, and touch scrolling on phones keeps its momentum. A history page loading mid-scroll no longer nudges the view.
- **Page no longer freezes scrolling history in Chrome and the desktop app.**
- **No gap above a room's first message,** and mouse-wheel scrolling is no longer swallowed while older messages load.
- **Jumping to a replied-to message is instant** when it's far away, instead of a long scroll animation that kept restarting.

## v1.60.10

✨ **New**

- **Choose how direct messages are sorted:** the menu on the Home header (with New DM and Join room by address) now has a "Sort DMs by" section: latest message (the default), unread first, online first, or name (A–Z). Favourite and Low priority direct messages keep the order you gave them.

## v1.60.9

✨ **New**

- **Do Not Disturb shows as busy:** on homeservers that support it, turning on Do Not Disturb now shows you as busy (a red dot) instead of away. Other people who are busy now show the red Do Not Disturb dot too, where they used to look offline.
- **Push notification log on Android:** the client log export (Settings > Debug Info) now ends with what the Android app did with each recent push: whether it showed a notification and, if not, why. It contains no message text. If notifications stop arriving, export your logs and send them along.

⚡ **Improved**

- **Direct messages sorted by latest message:** direct messages without a Favourite or Low priority tag are now listed newest first, by their latest message. Reactions, edits and other changes don't move them.
- **Clearer unread direct messages:** the dot in the corner of a direct message's avatar always shows the person's status now. Unread messages show at the end of the row instead, as the mention count or a small dot (red when it notifies you).

## v1.60.8

✨ **New**

- **Message preview in the long-press menu:** on mobile, the box at the top of the long-press menu now shows the message as it looks in the chat, with the sender's avatar, name, time and formatting, instead of plain text.

⚡ **Improved**

- **Direct-connection calls and file transfers use your homeserver's relay:** when your homeserver has a relay (TURN) server, peer-to-peer calls and file transfers now go through it by default, so the people you connect to don't see your IP address. If the relay can't reach someone, Zam connects to them directly instead, and the dialog that asks first tells you so.
- **"Relay peer-to-peer calls" is now "Require a relay server for peer-to-peer calls":** with it on, Zam never connects directly and so never shows your IP address. If your homeserver has a relay server, you're no longer asked before connecting, since your address can't be seen.

## v1.60.7

🐛 **Fixed**

- **Direct-connection calls after a reload:** reloading Zam during a call could leave a direct connection to someone, an Element Call user in particular, stuck for minutes, with neither of you hearing the other. It now reconnects right away. Rejoining a call with someone who uses Element Call no longer adds a 10-second delay either.

## v1.60.6

🐛 **Fixed**

- **Screen share not shown on direct-connection calls:** a screen share started while a peer-to-peer connection was still being set up, after a mute in that time, could stay hidden from the other person until the next mute or unmute.
- **Direct-connection calls follow the call spec more closely:** Zam now tells other apps that it can receive calls over direct connections, and in encrypted rooms it only connects directly to a device that really sent that person's call membership.

## v1.60.5

✨ **New**

- **File transfers without a call server:** if your homeserver has no call server, sending a file directly now connects your device to the receiver's instead of failing. Both people are asked first, and are told their IP address is visible to the other (unless "Relay peer-to-peer calls" is on).

## v1.60.4

🐛 **Fixed**

- **Notification replies sent twice on Android:** reopening the app could send the last reply you made from a notification again. Each reply is now sent once.
- **Calls fell back to direct connections although the server has one:** if your homeserver's call server couldn't be looked up from its `.well-known`, Zam used peer-to-peer connections instead. It now asks the homeserver directly, so calls on matrix.org use its call server.
- **People shown as muted on direct-connection calls:** a mute or unmute arriving just after a connection update could be overwritten by older information, leaving someone shown as muted (or unmuted) until they toggled their mic again.
- **Opening a space:** clicking the space you're already in while on its home page now takes you back to the room you were last in.

## v1.60.3

🐛 **Fixed**

- **Stretched pictures in Android notifications:** avatars are now cropped to a circle instead of being squashed into a square.

## v1.60.2

✨ **New**

- **Do Not Disturb:** a new status in the account menu and Settings → Account. It silences notifications and calls on all your devices and shows you as idle to others.
- **Pictures in Android notifications:** images and stickers show up in the notification itself, encrypted ones too (a GIF shows its first frame).
- **Per-person notification settings on Android:** every person and room gets its own notification channel and share-sheet shortcut, so you can set sound, priority and bubbles for one conversation in the system settings.

🔧 **Improved**

- **Android notifications read like a chat:** a DM is titled with the other person instead of "New message" and no longer repeats their name in the text. Unread messages from a room stay in one notification, each with its author and avatar, instead of replacing each other.
- **Image viewer on phones:** pinch, pan and double-tap work from the backdrop as well as the image, and a drag that ends on the backdrop no longer closes the viewer. Holding an image in a message opens the actions sheet.
- **Smaller Flatpak updates:** Flatpak users now get updates as deltas against the last 12 releases.

🐛 **Fixed**

- **Notification Reply on Android:** replying (and Mark as read) from a notification now works when the app was closed, instead of being dropped while it started.
- **Notifications that wouldn't go away:** an Android notification is now removed when you read the room, here or on another device.

## v1.60.1

✨ **New**

- **Public STUN server, if you want it:** when your homeserver offers no relay or STUN server, direct calls usually can't get through home routers. Zam can now ask Cloudflare's STUN server for your public address instead, but only after you say yes (in the call prompt, or "Use a public STUN server" in Voice & Video). It learns your IP address, never the call.

🔧 **Improved**

- **Failed direct connections are explained:** if a direct connection to someone never comes up, you're told who and why, instead of them just staying silent.

## v1.60.0

✨ **New**

- **Calls without a call server:** when your homeserver has no LiveKit server, calls now connect people directly (MSC4575 full mesh) instead of failing to send your audio and video. Everyone can still share one call: people with a call server keep using it, and connect directly only to whoever can't be reached any other way.
- **Your IP address stays your choice:** a direct connection shows your IP address to the person at the other end, so Zam asks first, both when you join such a call and when someone who can only be reached directly joins yours.
- **Relay peer-to-peer calls:** a new setting in Voice & Video sends direct connections through your homeserver's relay (TURN) server, so the others see the relay instead of your address.

## v1.59.7

🐛 **Fixed**

- **F-Droid repository build:** the repository now builds on release (1.59.6 shipped without it). The Flatpak repository also no longer waits on it, so a failed F-Droid build can no longer hold back a Flatpak update.

## v1.59.6

✨ **New**

- **F-Droid repository:** Zam now has its own F-Droid repo, published with each release. Add it in F-Droid, Droid-ify or Neo Store and updates come through the app, not from Zam itself.

🔧 **Improved**

- **No double updating on Android:** a copy installed from F-Droid, Droid-ify, Neo Store, Obtainium or Google Play no longer downloads its own APK; About tells you to update with that app.
- **Package-managed desktop installs:** a Zam installed by a package manager that marks it leaves updates to the manager and just tells you a new version is out.

## v1.59.5

🐛 **Fixed**

- **Download links in What's New:** the download table that release pages now show is hidden inside the app, where it only got in the way.

## v1.59.4

🔧 **Improved**

- **Steps aside for games that fill your video memory:** a new switch in Settings > Debug > GPU ("Pause the GPU while a game runs", off by default) restarts Zam without hardware acceleration when the GPU keeps crashing while a game is running, then restarts it again with acceleration once the game has closed. It needs game detection turned on in Settings > General, and waits for the end of a call before restarting.
- **Index sync diagnostics:** Settings > Debug has a new "Message index sync" section showing how many of your other sessions can trade search entries, what was asked and received, and a short log, with a "Sync now" button, so you can tell why a device's search isn't filling in.

## v1.59.3

🔧 **Improved**

- **Easier downloads:** the release page now opens with a table of downloads per platform (Linux, Windows, macOS, Android, iOS), so you no longer have to pick the right file out of the update manifests and bundles.
- **Sticky call membership (debug):** a new switch in Settings > Debug makes Zam join calls with the newer sticky membership event instead of a state event. It is off by default, and clients that only read state events will not see you in the call while it is on.

🐛 **Fixed**

- **Double or stale word on mobile send:** tapping send while the keyboard still held a word being typed or autocorrected could send it twice (Android) or send the uncorrected word (iOS). The keyboard's pending word is now committed before sending.

## v1.59.2

✨ **Added**

- **Search stays complete on every device:** your Zam sessions now share their message search index with each other (encrypted, and only between your own verified sessions). A phone that was offline for days asks your other sessions for the messages it missed instead of re-downloading them from the server, and only fetches what none of them have. It follows the existing "index encrypted rooms" setting.
- **Space order from Commet and Element:** the order and folders of your spaces are read from Commet's sidebar ordering (falling back to Element's), and saving mirrors the layout to Commet.
- **Streamer mode hides your ID and server:** your Matrix ID and homeserver are swapped for random made-up ones, blurred, in the profile footer, account page and account switcher, so the blur can't be undone to reveal them.

🐛 **Fixed**

- **Search missed messages after being offline:** the index now notices the stretch it missed while the app was closed and fills it in, instead of marking a room as finished for good.

## v1.59.1

✨ **Added**

- **Turn notifications off:** Settings > Notifications has a new "Notifications for this account" switch that silences every notification for the account on all your devices, and a "Notifications on this device" switch that stops pop-ups, sounds and push on just this device.

🔧 **Improved**

- **Big spaces open instantly:** the room list of a space, and of its nested sub-spaces, is now remembered between launches. It shows straight away and is refreshed quietly in the background (expanded sub-spaces every few minutes) instead of being fetched again, with a spinner, every time you open the space.

🐛 **Fixed**

- **Long replies overflowed the reply bar:** the quoted text no longer runs under the cancel button.

## v1.59.0

✨ **Added**

- **Streamer mode:** a new switch in Settings > Privacy & Safety for when you are on a live stream. It blurs your account ID, email and phone numbers and the recovery key shown when you set up backup, and keeps message text out of notifications. It applies to this device only.
- **GIF sources for plugins:** plugins can add their own tab to the GIF picker (`zam.gifs.registerProvider`) with search, trending and endless scrolling, instead of rewriting the built-in KLIPY requests.

## v1.58.3

🐛 **Fixed**

- **Team Fortress 2 party invites now join:** the game publishes its party join command without an argument its own join handler requires, so the game rejected it with "Invalid rich presence join string". Zam adds the missing argument when you join a TF2 party from an invite, including invites sent earlier. The change is in the desktop app.

## v1.58.2

🐛 **Fixed**

- **Joining a Steam game invite did nothing in a running game:** Join now opens the same link Steam's own Join Game button does, so it can join a party or lobby in a game that is already open (such as Team Fortress 2). New invites carry the sender's Steam ID, and a lobby when they are in one. Invites sent before this still use the old link.

## v1.58.1

🔧 **Improved**

- **Game invites show the game's icon:** the card for a Steam game invite now shows the game's own icon instead of a controller. Invites without an icon, or whose icon cannot load, still show the controller.

## v1.58.0

✨ **New**

- **Steam game invites:** while you are playing a Steam game that can be joined, "Invite to game" in the composer menu sends an invite to the room. Other clients see a `steam://` link; in Zam it shows as a card with a Join button that asks before launching the game with the invite's arguments. Joining needs the desktop app.

## v1.57.6

🔧 **Improved**

- **Steam rich presence shows the game icon:** the picture on your profile is now the game's own icon instead of its wide store banner. If the large icon is unavailable it uses the small one, then the banner.

## v1.57.5

🐛 **Fixed**

- **Steam rich presence showed nothing:** the game you were playing was looked up in the wrong place in Steam, so it never appeared. Games such as 64-bit Team Fortress 2, which game detection by executable name does not recognise, now show with their Steam status.

## v1.57.4

✨ **New**

- **Plugins can add to the call screen:** `zam.call` gains `addControl` (a button in the call control bar), `addPanel` with `openPanel` and `closePanel` (an area between the tiles and the controls), and `addTileDecoration` (content over each participant's tile). The call screen is also a `call` region for `zam.dom`.

## v1.57.3

✨ **New**

- **Steam rich presence:** your in-game status from Steam can now show on your profile (desktop app). A setting turns Steam's local debugging port on or off by adding or removing a flag file in the Steam folder, and offers to restart Steam when the port is closed. It also cleans up any leftover registry entry from earlier versions.
- **Plugins can use the call and the MIDI synth:** new `zam.call` lets a plugin send and receive data packets and data tracks in the voice call you are in (private to copies of the same plugin), and `zam.midi` gives it Zam's MIDI sound bank for playing songs or live notes. Plugins ask for the `call` and `midi` capabilities.

## v1.57.2

🔧 **Improved**

- **Link preview skeleton waits half a second:** the loading placeholder only appears if a preview takes longer than 500ms, so fast previews no longer flash it.
- **Video previews with no size:** a video preview whose site gives no dimensions now sizes its thumbnail from the video's first frame instead of cropping it into 16:9.

## v1.57.1

🔧 **Improved**

- **Compact message action bar on mobile:** the action bar buttons are back to their original size (the 44px touch targets were too big).
- **Long-press preview text size:** the message text shown in the long-press menu now matches the size used in the chat log.

## v1.57.0

✨ **New**

- **Long-press opens the full message menu:** holding a message on touch now opens a sheet with every action by its full name (react, reply, thread, forward, edit, copy, pin, copy link, view source, report, delete). The message text is shown large at the top so you can select part of it.
- **Copy message text:** a new action that copies a message's text.
- **Read receipts per room and space:** your read receipt setting is now a default that any room or space can override from its Notifications settings, so you can hide receipts in big rooms and keep them in small ones. A space's choice covers its rooms. Hidden receipts are still private receipts, so your unread state keeps syncing. Notification Mark as read actions follow it too.
- **Message actions in the desktop right-click menu:** right-clicking a message now offers the same actions.

🔧 **Improved**

- **Bigger touch targets:** the message action bar buttons and the sheet's confirm buttons are now 44px tall on touch.

## v1.56.2

✨ **New**

- **Right-click menu in the desktop app:** right-clicking now always opens a menu, like a regular browser. Plain areas offer Reload and Select all, selected text offers Copy and Select all, images gain Copy image address, and Inspect is at the bottom.
- **Local plugin folders are watched:** plugin folders added to a picked repo folder are found automatically within a few seconds, without re-selecting the directory. They load disabled, like any first load. Pick the folder once more so it is remembered.

## v1.56.1

✨ **New**

- **View source:** every message now has a View source action (the `</>` button on desktop, or the long-press menu on touch). It shows the event's JSON with a copy button. Encrypted messages show the decrypted event and the original encrypted one.
- **Link previews in captions:** links in the caption of an image, video or file now get previews, like links in a normal message.

🐛 **Fixed**

- **GIFs sent as WebP couldn't be starred:** with "Send GIFs as animated WebP" on, sent GIFs had no star button. WebP images can now be favourited from the message and the image viewer.
- **Favourite GIFs sent as "favourite.gif":** a favourite now keeps its original file name and is sent under it, with the extension matched to the file. This covers favourites from encrypted rooms and uploads you star from now on in unencrypted rooms.

## v1.56.0

✨ **New**

- **A fuller plugin API:** plugins can now add room settings tabs, app settings pages, actions and sections on profile cards, actions in the room list menu, badges in the member list, and full-window overlays. They can also draw custom event types and message types themselves. `zam.dom` gives plugins stable hooks into parts of the app, and `zam.navigation` lets them open rooms and jump to messages. `zam.matrix` can now send events, read events, rooms, room state, account data, profiles and presence. It refuses the types Zam manages itself.
- **Favourite GIFs are sent without uploading them again:** a favourite that was originally an image upload now points at the media already on the server, so it sends instantly and shows as starred in the chat. An encrypted favourite sent into an unencrypted room is still uploaded again, so its key never ends up in a plaintext message.

🐛 **Fixed**

- **"Unable to decrypt" flashing on startup:** in encrypted rooms, messages loaded from the cache briefly showed as undecryptable until decryption caught up. They now show a neutral placeholder while they decrypt, and the room you open first is decrypted before it appears.
- **Plugin panels and events:** panels registered by plugins can now be opened (with `ui.openPanel`). The typing, member-join, message-sent, room-enter and notification events now fire, and message and reaction events now fire in encrypted rooms too.
- **Favourite GIF tiles and names:** images starred from a message or the viewer now keep their size, so their tile in the picker doesn't jump when it loads. A favourite PNG or WebP is no longer sent named `favourite.gif`.

## v1.55.4

✨ **New**

- **Read receipts glide:** when a read avatar moves from one message to the next, it now slides across instead of jumping, when motion is allowed.

🐛 **Fixed**

- **Mic restarts during lossy voice calls:** in unencrypted calls, audio redundancy no longer switches back off once the connection recovers. Turning it off restarted your mic stream, which briefly cut your voice for everyone else; it now stays on for the rest of the call after it first comes on. Encrypted calls still turn it off when the link is clean, since that costs nothing.
- **Rejoining a call after a reload:** reloading the page used to leave this device in the call room until the membership expired, so the reloaded page thought it was already in the call. Reloading or closing the window now leaves properly.
- **Favourite GIFs:** picking one now sends it as an actual image instead of a dead link. Favourites saved on another homeserver, from an old account or imported data, are fetched correctly too.
- **Duplicate notifications on the iOS Home Screen app:** each message could show two notifications. It now shows one.
- **Encryption setup offered on an account that already has it:** for a few seconds after switching accounts, Zam offered to set up encryption because the first sync had not finished. It now waits.
- **MIDI playhead stopping short:** the playhead now reaches the end of the file when playback finishes.
- **Zoomed SVG images:** zooming an SVG now redraws it sharp instead of enlarging a blurry bitmap, you can zoom out below the fitted size, and clicking empty space closes the viewer.
- **Video stopping when made fullscreen:** a video no longer pauses or unloads the moment it goes fullscreen.

## v1.55.3

✨ **New**

- **Four more languages:** Zam can now be shown in Russian (Русский), Ukrainian (Українська), Chinese (简体中文) and Brazilian Portuguese (Português (Brasil)). Pick one under Appearance > Language in settings; dates use that language's month and weekday names too. Browsers set to Traditional Chinese get Simplified Chinese, and Portugal Portuguese gets the Brazilian translation. The translations are machine-drafted and need review by native speakers.
- **Full updates in the Flatpak:** desktop updates that change the app itself now install in the Flatpak too, through the Flatpak portal, and Zam restarts into the new version. Before, the Flatpak could only take web updates and pointed you to the release page for the rest. If the portal refuses an update (for example, it needs new permissions), Zam tells you to update from your software center or with `flatpak update`.

🐛 **Fixed**

- **Untranslated text in German, French, Spanish and Japanese:** the soundboard, QR code sign-in, identity change warnings, rich presence, custom CSS and several call and debug settings were still in English. They are now translated.

## v1.55.2

✨ **New**

- **Rich presence for plugins:** plugins can now show what you're doing on your profile ("Playing ...", "Listening to ...") and read other people's rich presence, through the new `zam.presence` API (needs the `"presence"` capability). Each plugin is listed under Settings > Rich presence, where you can switch it off. This works in the web and Android apps too, not only on desktop.

🐛 **Fixed**

- **Read avatars jumping back after a reload:** someone's read avatar now stays on their own latest message after you reload, instead of moving back to an older one.

## v1.55.1

✨ **New**

- **Load a whole folder of local plugins:** picking a folder that has no `manifest.json` of its own now loads every subfolder that does, each as its own local plugin. Reload re-reads just that plugin, and one plugin failing to load no longer stops the others.

🐛 **Fixed**

- **Voice calls on lossy connections:** audio redundancy is now sent only while someone in the call is losing packets, instead of always. On a clean connection that saves bandwidth; once anyone reports loss, everyone's mic sends redundancy until the link has been quiet for about 30 seconds. In unencrypted calls this switches RED on and off, which briefly restarts your mic stream when it changes.
- **Unintelligible voices over ~5% packet loss in encrypted calls:** encrypted calls could not use RED at all and fell apart on bad connections. Zam now carries copies of the previous audio frames inside each packet while loss is reported, and rebuilds lost frames on the other end. In testing with 10% of frames dropped, concealed (guessed) audio fell from about 10% to under 1%, for roughly 20 kbps extra while it is active. Other clients in the call are unaffected, and a bad listening connection now also triggers it for the people they are listening to. This works in Chromium-based browsers and the desktop app.
- **Icons:** the encryption setup badge no longer uses a lock emoji, and close, warning, expand/collapse and status controls across the app use matching icons instead of text symbols. "Copied" and "selected" labels show a check icon beside the text.

## v1.55.0

✨ **New**

- **MIDI plays instantly:** MIDI files now stream through the built-in synthesizer as they play, instead of being converted to audio first, so playback starts at once with its own seek bar and volume. Playing another MIDI pauses the first and remembers where it was. Phones use lighter synth settings, so MIDI should play more smoothly on mobile.
- **Lightbox zoom:** zoom images with the mouse wheel, the `+` / `-` keys (`0` resets), a double-click, or the new zoom buttons, up to 16×.
- **Resizable Flash player:** Flash embeds open larger and have a resize grip in the corner (drag it, or use the arrow keys; double-click resets). Zam remembers the size you chose.

🐛 **Fixed**

- **MIDI files with an uppercase extension:** files like `SONG.MID` now embed and play, including ones already sent.
- **Flash volume:** the volume you set in a Flash player is remembered for the next one.
- **SVG images:** SVGs that only declare a viewBox or a tiny size no longer show up tiny in the timeline and viewer, and SVGs that use HTML entities such as `&nbsp;` now display instead of failing. Images that fail to load in the viewer are retried.

## v1.54.17

🐛 **Fixed**

- **Green, sheared video on NVIDIA in the Flatpak:** on Linux with an NVIDIA GPU, 1080p video (and anything whose width isn't a multiple of 256) could play as a green band with diagonal smearing. Hardware-decoded frames are now laid out the way NVIDIA's Vulkan driver reads them. If a different NVIDIA driver misbehaves, `NVD_LINEAR_PITCH=256` restores the old layout.
- **GIF picker crashes and green corruption:** the picker started every GIF result at once, which could use up the GPU's video decoders. Only the GIFs near the visible part of the picker play now.

## v1.54.16

🐛 **Fixed**

- **iOS app after an update:** reopening Zam after a new version no longer gets stuck on "500 Internal Error". It now waits for the network, clears the old cached copy and reloads into the new version.
- **Duplicate and own-message notifications on iOS:** notifications for messages you sent, and a second copy of the same notification, are now suppressed. Old leftover push registrations from this device are cleaned up.
- **Windows updates:** "Restart to apply" now installs silently and reopens Zam. A version that failed to install is no longer re-applied automatically, and Zam keeps an update log.
- **Windows portable build:** it no longer tries to install an update it cannot apply and points to the release page instead.
- **Crashes when switching windows on Windows:** Zam now recovers a crashed window by reloading it and records what went wrong in a log file.

## v1.54.15

🐛 **Fixed**

- **"Listening to" in the Flatpak:** the Flatpak could not see media players on the system, so what you were playing never showed in your presence. It now has permission to read media players over MPRIS.

## v1.54.14

🐛 **Fixed**

- **Games run through Proton or Wine are detected:** on Linux (including the Flatpak), Steam games that run as Windows programs were never recognised by game scanning, so no activity showed. Zam now matches them and ignores Wine's own system programs.
- **Games in folders with spaces are detected in the Flatpak:** native games under paths like `steamapps/common/Hollow Knight` are matched.
- **Scanning recovers after a failed host check:** a slow first permission check no longer turns scanning off until Zam restarts.
- **Steam icons for scanned games on Windows:** the game's own Steam icon is used, and a Discord icon that fails to load falls back to the program's icon.

## v1.54.13

🐛 **Fixed**

- **Rooms and DMs coming back as unread:** encrypted rooms (including DMs) could show as unread again after you read them, because the server's unread count overwrote Zam's own count whenever the room appeared in a sync update. Zam now keeps its own count for encrypted rooms.
- **Failed read receipts are retried:** if sending a read receipt failed, Zam still treated the room as read until the next reload, when it came back unread. It now retries the next time you read the room, and clears the room's notification dot once the receipt goes through.

## v1.54.12

🐛 **Fixed**

- **Game icons for Steam games on Linux (Flatpak):** a Steam game such as Satisfactory, run through Proton, showed the default application icon in your rich presence. Zam can't see Steam's files from inside Flatpak, so it now reads the game's own Steam icon from the host, finding the game from its install folder or from the app id Steam records as running.

## v1.54.11

✨ **New**

- **Mute and unmute sounds for others in a call:** you now hear the mute or unmute sound when someone else in the call mutes or unmutes their microphone.
- **Soundboard rate limit setting:** a new "Soundboard interval" slider in Debug settings sets the shortest gap between one person's soundboard sounds. The default is now 1.5 seconds, up from 0.4.

🐛 **Fixed**

- **Voice messages on mobile:** tapping Record Voice Message closed the recorder immediately, before it asked for the microphone, so nothing was ever recorded. The recorder now stays open. It also starts more reliably on devices that reject the preferred audio format, and if it still fails the error now names the cause.
- **Soundboard sounds that arrive late are dropped:** a sound that has not started within 3 seconds of arriving, for example while it downloads on a slow connection, no longer plays over a conversation that has moved on.
- **Call audio:** microphone audio is now sent with the voice preset and redundancy instead of the music preset, which holds up better on lossy connections. Normalizing incoming voices boosts quiet speakers by at most +12 dB (down from +18 dB), raises them more slowly, and ignores quiet noise more strictly, so it no longer jumps too loud too quickly.

## v1.54.10

🐛 **Fixed**

- **Voice message recording on Android:** if the microphone could not start recording, the mic indicator stayed on with nothing recorded and no message. Zam now shows an error and releases the mic, keeps recording even when the level meter cannot start, and no longer gets stuck before the preview when the waveform cannot be generated.

## v1.54.9

🐛 **Fixed**

- **Volume is remembered between videos and audio:** the volume (and mute) you set on a video or audio player is now saved on your device and used by the next one, in messages, the fullscreen viewer and link-preview videos, instead of every player starting at full volume. GIF-style videos and voice messages are unchanged.
- **DM previews show your message right away:** the line under a DM's name in the room list now updates the moment you send a message, instead of waiting for the server to accept it, so it no longer lags behind the chat.

## v1.54.8

✨ **New**

- **Cover art for what you're listening to (desktop):** the track you share with "Report media playback" now shows its album cover on your profile where the player provides one (Windows media controls, Spotify and Linux players). When there's no cover it shows the player's own icon instead, and when there's no icon at all the empty grey square is gone and the text takes the full width.

## v1.54.7

✨ **New**

- **Share what you're listening to (desktop):** a new "Report media playback" toggle in Rich Presence settings shows the track you're playing (title, artist, album and a progress bar) on your profile as "Listening to". It reads the system media controls on Windows and Linux (any player that reports to them, such as Spotify, browsers, VLC), and Spotify and Music on macOS. It's off by default and needs sharing to be on. Each player appears in the app list below with its own switch, so you can show Spotify but hide your browser, for example. Covers aren't shown yet. On macOS the first run asks for permission under Privacy & Security > Automation.

🐛 **Fixed**

- **Restart Discord automatically now works:** the setting added in 1.54.6 wasn't actually reaching the part of Zam that restarts Discord, so turning it on did nothing.

## v1.54.6

✨ **New**

- **Restart Discord automatically (desktop):** a new toggle in Rich Presence settings, under the Discord apps option. When Zam starts and Discord is already running ahead of it (so apps report to Discord and Zam never sees them), Zam closes and reopens Discord once so apps report to Zam. This ends any call or stream you're in, so it's off by default. Not shown in a Flatpak until host access is granted.

## v1.54.5

🐛 **Fixed**

- **Flatpak: game detection and Restart Discord work out of the box:** the Flatpak now asks for permission to run commands on the host, which it needs to list running games and to close and reopen Discord. You no longer have to run a `flatpak override` command first; update the Flatpak to get it.

## v1.54.4

✨ **New**

- **Additional room creators (room v12):** when you create a room or upgrade one to v12 or later, you can pick extra creators in a collapsed "Additional creators" section. Creators have unlimited power in a v12 room.
- **Creators stand out:** v12 room creators now show as "Creator" instead of "100" on profile cards and in room settings, get their own group above the admins in the member list, and can act on admins (nobody can act on a creator).

🐛 **Fixed**

- **Profile pictures load again on slow or mobile connections:** avatars and link-preview images are now fetched from the server already sized for where they are drawn (animated ones stay animated where the server supports it), instead of downloading the full-size original and shrinking it on your device. Images that fail to load are retried automatically a few times, and again when your connection comes back.
- **No false "beginning of the chat":** a room whose history hasn't loaded yet shows a "Loading older messages" line instead of the start-of-chat banner, which now appears only once the room's start has really been reached.
- **Long room names no longer grow the message box:** the "Message #room" hint stays on one line and is cut off with an ellipsis.
- **Room v12 links and detection:** links to v12 rooms (whose ids have no server name) now list several servers that can help others join, creators are recognised before a room's full state has loaded, and room versions after 12 are treated as having creators too.
- **Real game icons on Linux (desktop):** a game that Discord has no icon for no longer shows the stock executable icon. Zam now looks for the icon in the game's launcher (PNG or SVG), in Steam's library cache, and inside the game's Windows `.exe` (PNG or old bitmap icons), and shows no picture rather than a generic one when none is found.

## v1.54.3

✨ **New**

- **Rich presence apps are on by default (desktop):** apps and games that report to Zam are now allowed on your profile when first seen, so you no longer have to switch each one on. Turn off the ones you don't want in Settings > Account > Rich presence.
- **See how a game was found:** each app in the list says whether it came from Discord Rich Presence, the running-game scan, or both.

🐛 **Fixed**

- **Discord Rich Presence wins over game detection (desktop):** when a game reports its own activity, the entry guessed from the running process is dropped instead of being shown next to it, even if the two use different Discord app ids.
- **Stray green dot:** removed the decorative dot at the end of the rich presence row above the account button, which did nothing.

## v1.54.2

✨ **New**

- **Plugins can annotate messages and read attachments:** plugins can show their own text under a message (`zam.messages.annotate` / `refresh`, for example a transcript under a voice message), read a message's decrypted attachment with `zam.matrix.getMedia`, and see the message's `msgtype` in a message action's `when` and `onSelect`.

🐛 **Fixed**

- **Discord Rich Presence reaches Discord (desktop):** an app's activity is now passed on to the real Discord only after Discord has answered the handshake, so it no longer gets dropped. Apps that connect over WebSocket, such as browser-based ones, are passed on too.
- **App names in activity cards (desktop):** apps that don't name their activity show the name registered with Discord again, instead of "Discord app", and a lookup that failed is retried.
- **Restart Discord keeps its tray icon (Windows):** Discord's tray icon no longer goes missing after the restart; Zam clears the stale icon the old Discord leaves behind before it reopens it.
- **Notification ping no longer ducks other apps (Windows):** the ping plays on its own audio context and closes it afterwards, so it no longer leaves an audio stream open that dipped the volume of other apps, such as a video, after a ping.

## v1.54.1

✨ **New**

- **Discord keeps working next to Zam (desktop):** apps that report Discord Rich Presence now also reach a running Discord, so turning on Zam's Discord support no longer takes presence away from Discord itself. This works when Zam starts before Discord.
- **Restart Discord:** if Discord started first and apps report to it instead of Zam, Settings > Account > Rich presence offers a Restart Discord button (after a confirmation) that lets Zam take its place and then reopens Discord. Works on Windows, macOS and Linux, and from the Flatpak once `org.freedesktop.Flatpak` is allowed.
- **Pretend Discord is running:** some apps refuse to send Rich Presence unless a process named Discord exists. A new option starts an idle one, only while Discord itself isn't running.
- **Richer activity cards:** the party size ("3 of 4") now shows after the state, streaming, watching and competing activities say so, and apps that don't name their activity show the name registered with Discord instead of "Discord app".

## v1.54.0

✨ **New**

- **Timestamps in messages:** write `<t:UNIX>` (a Unix time in seconds) and everyone sees it as a date and time in their own time zone. Add a style such as `<t:UNIX:R>` for relative ("2 hours ago"), `:t` / `:T` for time, `:d` / `:D` for date, or `:f` / `:F` for date and time.
- **Space home page:** clicking the space you are already in opens its home page with the space's name, topic and your rooms, so you can get back to it after picking a room.
- **Warning before logging out your last device:** if it is your only signed-in session, Log Out now explains that its encryption keys will be lost and says whether your history is backed up, before it signs you out.
- **Rich presence tab:** Settings > Account has a Rich presence tab (desktop only), and General moves to the top of the App group. Games with no icon in Discord's list now show the icon of their running program.
- **Website and downloads (web):** the login page and About link to the Zam website, the app downloads and GitHub. They are hidden in the desktop and Android apps.

## v1.53.2

✨ **New**

- **Custom CSS:** Settings > Appearance has a Custom CSS box whose rules apply live, after your theme. If a rule ever locks you out of the app, open it with `?nocustomcss` to load it without your custom CSS.
- **Themes as plugins:** plugins can add their own stylesheet with `zam.ui.addStyles`, which is removed when the plugin unloads, so a theme can now ship as a plugin. An example theme plugin is available.

🐛 **Fixed**

- **Grey window after minimizing (desktop):** a window restored after being hidden or minimized for a while could come back as a blank grey page. The memory trim that caused it now only runs plain garbage collection.

## v1.53.1

✨ **New**

- **See what you're sharing:** a card above your account row shows each game or app whose rich presence is being published to your profile, like Discord's.

## v1.53.0

✨ **New**

- **Your own profile card:** it is the same card others see, with an Edit profile button and your sessions list. Clicking your avatar in the footer opens it.
- **Registered games:** Settings > Rich presence now has a single list of detected games and apps, with an allow toggle, when each was last played, and games you add by hand by picking a running program. Games that match Discord's list are allowed by default, and allowing a blocked app publishes it right away.

🔧 **Changed**

- **Smaller download:** Discord's list of detectable games is no longer bundled. It is downloaded the first time game detection or Discord RPC is used, stored compressed in your user data folder, and refreshed weekly.

## v1.52.6

✨ **New**

- **Rich presence (desktop):** show what you're doing, like the game you're playing or the music you're listening to, on your profile, and see it on other people's profile cards. It uses [MSC4544](https://github.com/matrix-org/matrix-spec-proposals/pull/4544), so Matrix apps can publish to it directly, and Zam also understands Discord Rich Presence, so apps and games that only talk to Discord work too. Zam can also detect running games on its own. Everything is off until you turn it on in Settings > General > Rich presence, and each app is blocked until you allow it. Game icons and cover art are fetched only from Discord and Spotify, shrunk, and uploaded once.
- **Game detection in Flatpak:** a Flatpak can't see your other programs, so "Detect games" there needs a permission that you grant yourself. Turning it on shows the command to run.

🐛 **Fixed**

- **Less memory in the tray (desktop):** once the window has been hidden or minimized for a minute (and no call is running), Zam frees memory the app no longer needs, about 10 MB on top of what Chromium already releases.

## v1.52.5

🐛 **Fixed**

- **Less memory from YouTube and tweet videos:** YouTube links and videos in tweets show a thumbnail until you press play, instead of loading a player for every one you scroll past. A played one that is paused and scrolled well away lets go of its memory and picks up where it left off when played again. "Pause videos when scrolled off screen" now pauses YouTube videos too.

## v1.52.4

🐛 **Fixed**

- **Hover times clear of messages:** the time shown when hovering a message sent in a run no longer runs right up against the message.
- **AM/PM in German:** 12-hour times say AM/PM instead of "vorm."/"nachm.".

## v1.52.3

✨ **New**

- **Memory over time (desktop):** Settings > Debug > GPU can record the memory report every few seconds while you use the app, then show how each part grew or shrank, copy that as text, or save every sample as a CSV.

🐛 **Fixed**

- **Steadier scrolling past links and media:** link previews hold their space while they load, cards whose site gives no image size are all one size, and messages scrolled away and back keep their size instead of growing again as their previews and images reload.

## v1.52.2

🐛 **Fixed**

- **Skia Graphite toggle on Linux (desktop):** the Settings > Debug > GPU switch did nothing on Linux; it now turns Graphite on there. The line under it now says whether Graphite is really in use, not just whether it was asked for.

## v1.52.1

⚡ **Improved**

- **Less memory in the background:** once the desktop app has been minimised or hidden to the tray for a couple of minutes, with no call and no video playing, it lets go of the graphics memory that playing videos left behind (often over 100 MB). It comes back by itself the next time it's needed.

## v1.52.0

✨ **New**

- **Latest message under each DM:** direct messages in the room list show the newest message, so you can see what was said without opening them.
- **Request keys:** locked messages have a button to ask your other sessions for the key again.

⚡ **Improved**

- **Lighter long sessions:** scrolling far back in a room no longer keeps every message on screen in memory, rooms you have left for a while let go of older history (it loads again when you scroll up), and cached images are released once nothing shows them.
- **Fewer background wake-ups:** timers that checked for work every few seconds now sleep until there is some.
- **Smaller desktop app:** the desktop app no longer ships a second copy of its libraries (over 200 MB less), and emoji take far less disk space.
- **Flash player updated:** Flash content now plays with Ruffle 0.7.1.

🐛 **Fixed**

- **Messages locked during verification:** messages sent while a session was being verified now unlock once it is verified, and failed messages show the usual locked placeholder instead of raw text.
- **One ping for a burst:** catching up on many messages at once plays one notification sound instead of one very loud one.
- **Safer Flash:** Flash content plays in a locked-down frame that cannot reach your account or the network.
- **DM names:** a DM created before the other person joined no longer stays "Empty room" until a reload.
- **Smaller Android app:** the Android app no longer carries the desktop emoji pack.

## v1.51.1

✨ **New**

- **Swipe the emoji picker away:** on phones, the emoji, sticker and GIF picker slides up and down, and you can swipe it down to close it.
- **Quick delete:** hold Shift while clicking delete on a message to delete it straight away, without the confirmation. Your own delete button now sits at the end of the message's buttons, in the same place as a moderator's.

⚡ **Improved**

- **Lighter animated images:** large animated GIFs and images are shrunk to the size they're shown at, so they use far less memory.

🐛 **Fixed**

- **Sheet animations:** profile cards now slide up like the other sheets, and sheets slide away instead of vanishing when you tap outside them.
- **Swipe from anywhere:** you can swipe a sheet down from anywhere on the screen, not just on the sheet itself.

## v1.51.0

✨ **New**

- **Swipe sheets away:** on phones, menus and other sheets that slide up from the bottom can be dragged down to close them, like in other apps.
- **Profile cards on phones:** tapping someone's name or avatar slides their profile up from the bottom, and you can swipe it away.
- **Full room description on phones:** tap the description under the room name to read all of it.
- **Camera, photos or files:** on mobile web, the + menu now has separate Camera, Photos & videos and Files options, so you no longer have to pick from your phone's menu every time.
- **Rooms in a space are open to the space:** a room you create inside a space can be joined by anyone in that space, without inviting each person.
- **Leaving as the last member:** if you're the only person in a room or space, Zam warns you before you leave that no one will be able to join it afterwards.

⚡ **Improved**

- **Swipe to reply:** the reply icon fades in and grows as you swipe, and the message springs back when you let go.
- **Sidebar:** joined and unjoined rooms now look the same size, "Browse rooms" lines up with the other headings, the sidebar says "Rooms" everywhere, and AMOLED mode has a thin line between the server list and the room list.

🐛 **Fixed**

- **Rooms you left in a space:** rooms you've left now show up under "Browse rooms" so you can join them again.
- **New rooms in Browse rooms:** a room in a space that becomes open to the space shows up within a minute, instead of up to five.
- **Changing someone's power level:** the member list now shows the new level as soon as it's saved.

## v1.50.0

✨ **New**

- **Repaint (desktop):** if parts of the window show up as black or white boxes, or in the wrong place, choose **Repaint** from the tray menu or in Settings > GPU to draw the window again from scratch. This can happen after running out of video memory, for example with a game open on NVIDIA under Linux. Calls keep going.

⚡ **Improved**

- **Encrypted images when switching rooms:** images you've already seen in an encrypted room show straight away when you come back to it, instead of downloading and decrypting each one again. The full-size image is fetched again only when you open it.
- **Less work while hidden (desktop):** Zam does less in the background while its window is hidden in the tray, and calls still ring promptly.

🐛 **Fixed**

- **Mic sound in calls:** your mic no longer goes through your system's voice isolation on top of Zam's own noise suppression, so calls now sound the same as the mic test in settings.

## v1.49.0

✨ **New**

- **Sound packs in every call:** a room's sound pack can now be offered in your calls everywhere, not only in that room. Turn it on with **Use in every call** on the pack in the room's settings, under Emotes > Soundboard.

⚡ **Improved**

- **Soundboard follows the updated proposal:** sound packs now use the same name rules as emoji (letters, numbers, dashes and underscores). If you type a name with spaces, it's saved with underscores, and what you typed is kept as the sound's description. Your existing sounds and packs keep working as they are, names included, and older versions of Zam still hear the sounds you play.

🐛 **Fixed**

- **Adding sounds to room packs:** uploading a sound to a room or space pack could fail on many servers. It now works.
- **Space sound packs:** packs from a room's spaces now show up in its calls without opening the space first.
- **Sound packs shown as emoji:** image packs meant for something else, such as another app's sound packs, no longer show up as broken emoji or stickers. Changing a pack's emoji or sticker settings in Zam no longer removes what other apps use it for.

## v1.48.1

🐛 **Fixed**

- **Direct file transfers between servers:** transfers no longer depend on the sender's server letting people from other servers send data through its voice server. Each side now only sends through its own server's voice server, the same way calls work, so transfers keep working on servers that follow the new Matrix rules for this.

## v1.48.0

✨ **New**

- **GPU acceleration for noise suppression:** FastEnhancer can now run on your graphics card, which takes most of its work off the CPU (about 7% of a CPU core instead of 16% in testing). It's on by default and adds about 11 ms of delay. Turn it off with the new **GPU acceleration** switch under the noise suppression setting in Settings > Voice & Video. If your GPU can't keep up, or can't run it, Zam switches back to the CPU by itself.
- **FastEnhancer Tiny:** a lighter noise suppression option between FastEnhancer and RNNoise. It uses about a third of FastEnhancer's CPU and still keeps your voice at a steady level. It runs on the CPU by default, where it's already as cheap as the GPU.

⚡ **Improved**

- **No CPU spent while muted or silent:** noise suppression now pauses after a quarter of a second of silence, including whenever you're muted, and starts again the moment you make a sound.

🐛 **Fixed**

- **No noise suppression on older browsers:** where FastEnhancer can't run, Zam now falls back to RNNoise as intended.

## v1.47.1

✨ **New**

- **Adaptive video quality:** a new option under Settings > Voice & Video, off by default. When it's on, each video in a call is received at the size it's shown, and video that's off screen (or while Zam is minimised) is paused. This saves download bandwidth and decoding work. It applies the next time you join a call.

🐛 **Fixed**

- **Doubled line breaks when pasting:** text pasted from Windows apps no longer shows every line break twice, in the message box or when editing.
- **GIF favourites order:** favourites in the GIF picker now stay in the order you saved them, left to right, instead of jumping between columns as they load.

## v1.47.0

✨ **New**

- **Memory report:** Settings > Debug has a Memory report button. It shows what is using Zam's memory, including video memory, by process and by what holds it. Copy it into a bug report if Zam is using more memory than it should.

⚡ **Improved**

- **Much less video memory:** in a busy room, Zam now uses well under half the video memory it did (about 190 MB instead of 460 MB in testing).
    - Profile pictures and room icons are now shrunk to the size they're shown at. A large profile picture used to take up to 30 MB every place it appeared. Animated ones still animate.
    - Link preview images and images in encrypted rooms are shrunk the same way. Opening one still shows it at full size.
    - Link previews of videos no longer keep the video loaded just to show its first frame.
    - A video you've played and paused is unloaded once you scroll well past it. Press play again and it picks up where it stopped.

## v1.46.4

🐛 **Fixed**

- **Memory use from GIFs:** GIFs embedded from Tenor, Giphy and Klipy now unload once you scroll well past them, and load again when you scroll back. Before, every GIF you had scrolled past stayed loaded until you left the room.

⚡ **Improved**

- **Video in calls:** your camera and screen share no longer upload video quality levels that nobody in the call is watching, which saves upload bandwidth and processing.

## v1.46.3

🐛 **Fixed**

- **Calls when graphics crash:** running out of video memory (a game using it, say) no longer drops the call every time Zam's graphics restart, and Zam no longer ends up stuck without the GPU until a restart. The call keeps going. If you're sharing your camera or screen, it reconnects once after graphics have stayed up for a while, to get hardware encoding back.
- **Favouriting embedded videos:** videos embedded from a link (Instagram and the like) can now be favourited, like images.

## v1.46.2

🐛 **Fixed**

- **Sending while viewing older messages:** after jumping to an old message, sending a message or attachment no longer loads everything up to the present and scrolls you down. The view stays where you were reading.

## v1.46.1

🐛 **Fixed**

- **Android notifications while Zam is open:** new messages no longer pop up a notification while you have Zam open on screen. Messages for another signed-in account still notify.

## v1.46.0

✨ **New**

- **Message link previews:** a link to a specific message (matrix.to or matrix: link) now shows a card with the sender, room, time and text of that message. Click it to jump to the message. Links to rooms you can't read stay plain links.

🐛 **Fixed**

- **iOS after an update:** reopening Zam from the background after a new version came out no longer shows "500 Internal Error". It now reloads into the new version by itself.
- **Replying from an older message:** sending while viewing a message you jumped to no longer scrolls you all the way to the bottom.

## v1.45.0

✨ **New**

- **Japanese:** Zam can now be shown in Japanese (日本語). Pick it in Settings > Appearance > Display language. Thanks to tsubotan1985 for the translation.
- **Rooms when you start offline:** if Zam starts with no connection, your rooms open and show their most recent messages saved on this device, instead of an empty pane. Encrypted rooms are decrypted from the keys on this device. Sending comes back on its own once the room has loaded.
- **Bot commands:** a slash command Zam doesn't know, such as a bot's `/model` or `/status`, can now be sent. The first Enter warns you it's unknown, in case of a typo; press Enter again (or tap send again on mobile) to send it as a message.

🐛 **Fixed**

- **Japanese, Chinese and Korean input:** typing with an IME in the message box or when editing a message no longer drops the text being converted.
- **Android keyboards:** tapping send while the keyboard is still underlining the word you're typing now sends that word too. Mention, emoji and command suggestions also keep up as you type instead of waiting for the end of each word.
- **Connection indicator:** the Offline / Reconnecting pill now appears at the top of the chat, under the room header, instead of on top of your name in the bottom corner (or the + button on mobile).

🔧 **Changed**

- **Language list:** languages in the picker are in alphabetical order.

## v1.44.0

✨ **New**

- **Login section in Settings > Account:** sign in another device from one you are already signed in on, without typing a username and password. Scan the new device's QR code, type the short code it shows, or (on servers that support it) show a QR code for the new device to scan.
- **Sign in with a typed code:** no camera needed. The new device shows a code under its QR code; type it in Settings > Account > Login > Enter a code from the new device. If several new sessions signed in at once you pick the right one.
- **Scan from the new device:** on servers that support the full QR protocol, the new device can scan a code shown by a signed-in one.
- **Android:** sign-in and account approval pages open in an in-app browser instead of the external one, and you return to Zam when sign-in completes.

🐛 **Fixed**

- **QR sign-in:** verifying the new device is retried for up to 90 seconds while it finishes starting up, instead of failing straight away, and a verification that still cannot start no longer shows as a failed sign-in.
- **QR sign-in:** the new device shows Logging in while the session starts, and a failure to start is reported instead of leaving a login form that looks stuck.

## v1.43.5

🐛 **Fixed**

- **New spaces:** creating a space now switches you into it instead of leaving you in the space you were in.

## v1.43.4

✨ **New**

- **QR sign-in button:** the button to sign in a new device by scanning its QR code is now at the top of Settings > Account, labelled Scan QR code to sign in a new device.
- **Clearer room reordering:** the reorder toggle in the room list now uses an up/down arrows icon, and the actions menu uses the burger icon.

🐛 **Fixed**

- **QR sign-in:** a new device that signed in successfully is no longer reported as a failed sign-in when verification could not be started; you are told to verify it from Settings > Sessions instead.
- **Permissions:** the reorder toggle is hidden in spaces where you cannot reorder rooms, and the emote and soundboard settings no longer show an add form you cannot use. The Add image form now matches the soundboard layout.

## v1.43.3

✨ **New**

- **Easier new spaces:** creating a space now also makes a general text room and a Voice room in it, and anyone you invite to the space can join both without a separate invite for each. Untick Add a text room and a voice room in the Create a space dialog to start with an empty space.

## v1.43.2

🐛 **Fixed**

- **Soundboard:** sounds played in an encrypted call are heard by everyone again. Since 1.43.0-era changes, other people's clients were dropping them, so only the sender heard the clip.
- **Read receipts:** a reader whose read receipt lands on an event the timeline hides (a state change, an edit, a reaction) now shows under the message just above it instead of disappearing.

## v1.43.1

✨ **New**

- **QR sign-in on more servers:** Sign in with QR code now also works on servers that do not support the full QR protocol, such as matrix.org. The new device shows a code, you scan it from Settings > Sessions > Link new device on a Zam you are signed in to, approve on your account's sign-in page, and then verify the two devices against each other. Servers that support the full protocol still sign in and verify in one step.

## v1.43.0

✨ **New**

- **Sign in with QR code:** on servers that support it (such as matrix.org), the login screen has a Sign in with QR code button. Scan the code from Settings > Sessions > Link new device on a Zam you are already signed in to, type the number it shows, and approve. The new session signs in and gets your encryption keys, so it is verified straight away.

## v1.42.12

✨ **New**

- **Message order hints toggle:** Settings > Debug has a new Message order hints switch. Turning it off stops Zam sending and obeying the order hints from 1.42.11, so messages show in the server's order exactly as in Element.

## v1.42.11

🐛 **Fixed**

- **Message order:** Zam no longer re-sorts messages by timestamp, which could put an answer above its question when the other person's server clock was off. Messages now show in the order the server gives them, as in Element.
- **Late messages:** your messages now carry a hint of what was at the bottom of your chat log when you sent them, and Zam puts a message that arrived late back below it. Other clients ignore the hint.

## v1.42.10

🔒 **Security**

- **Fake soundboard sounds in encrypted calls:** in an encrypted call, a soundboard message that arrived unencrypted is now ignored. Such a message could be injected by the call server with any participant's name on it.

## v1.42.9

🐛 **Fixed**

- **Notifications inbox in encrypted rooms:** messages from encrypted rooms all showed "Unable to decrypt" in the notifications inbox, even when you had the keys. They now show their real text, including the latest version of edited messages.

## v1.42.8

✨ **New**

- **GIFs show up on more servers:** many homeservers can't preview KLIPY, GIPHY or Tenor links, so those GIFs appeared as plain links. Zam now loads them straight from the site when your server can't.

🔧 **Changed**

- **Link preview media now defaults to All:** YouTube players, X/Twitter cards and these GIFs now load without a click, which means those sites see your IP address and when you read the message. Images on ordinary link previews still come through your homeserver. If you already picked a setting, it stays; to go back, choose Homeserver only in Settings > Privacy & Safety, where the description now spells out what each option does.

🐛 **Fixed**

- **Messages in order on sliding sync:** opening a small room on some servers, including matrix.org, could put older messages below the newest one. Messages that arrive a little late from other servers now also settle into place right away instead of after a reload. A message that turns up much later stays at the bottom, so you still see it.

## v1.42.7

🐛 **Fixed**

- **One tab per session:** opening the same account in a second tab could leave encryption keys out of step with the server and lose keys needed to read new messages. A second tab now waits and tells you the session is open elsewhere, then takes over when the first one closes. Different accounts can still run side by side in separate tabs.
- **Safer encryption startup:** Zam now checks this device's encryption keys before it starts syncing. If that can't be confirmed, it stops and asks you to check your connection instead of uploading keys that could cause decryption problems. Once a device has passed this check, it starts offline as usual.
- **Smoother call audio on Linux:** the desktop app and Flatpak now ask the system for realtime priority during calls, so your microphone keeps up when the computer is busy.

## v1.42.6

✨ **New**

- **Thread names are private in encrypted rooms:** a thread's name is now encrypted like the messages around it, so your homeserver can't read it. Renaming a thread still doesn't notify anyone using Zam. Update to this version to see names set from now on; older versions won't show them, and names set before this update keep working.
- **Choose who can name threads:** a new Name any thread setting on a room's Permissions tab sets the power level needed, 50 by default. People can always name threads they started.

## v1.42.5

✨ **New**

- **Run at startup:** the desktop app can now start when you log in to your computer. Turn it on in Settings > General > Desktop. It works on Windows (including the portable version), Linux, the Flatpak and macOS. In the Flatpak, your desktop may ask you to allow it the first time.

## v1.42.4

✨ **New**

- **Switch attachments to direct send:** the Edit attachment dialog has a Send directly toggle, so a file already in the composer can be sent directly, or a direct file turned back into a normal upload. It isn't available in threads.
- **Video previews in the composer:** queued videos show a thumbnail instead of a file icon, and the Edit attachment dialog has a larger preview that plays them.

## v1.42.3

🐛 **Fixed**

- **YouTube videos that said "This video is unavailable" now play in the desktop app:** music videos from big labels, for example, play the same as they do on Android. You no longer need the Fix YouTube Embeds plugin, and it has been removed from the plugin list.

## v1.42.2

🐛 **Fixed**

- **Direct files now get a final check before sending, like other attachments:** "Send a file directly" puts the file in the composer's attachment tray with a Direct badge, where you can rename or remove it, and the offer only goes out when you press send. "Send directly" on the over-limit message works the same way. Text you type goes out as a normal message just before the offer.

## v1.42.1

✨ **New**

- **Join a call without a microphone:** if your mic is unavailable because permission was refused, none is plugged in or it's in use elsewhere, you now join muted with a message saying why, instead of the join failing. You can listen and share your screen, and unmuting asks for the mic again.
- **Disabled camera option:** pick "Disabled" in the camera list to stop a running camera and hide the camera buttons and preview. Keybinds and system controls can't turn it back on.

🐛 **Fixed**

- **Mute status:** people with no open mic now show as muted to everyone, including people who have no mic at all.

## v1.42.0

✨ **New**

- **Send very large files directly:** choose "Send a file directly" from the composer's + menu, or "Send directly" when a file is over your server's upload limit. The file goes straight to the person who accepts it and is never stored on the server. It travels through your server's call service, end-to-end encrypted, and neither side sees the other's IP address. Both people need to be using Zam, and the sender needs to keep Zam open until the transfer finishes.
- **Works across devices:** the file is saved straight to disk as it arrives, so it doesn't have to fit in memory, on desktop, Android and in the browser. The Android app keeps going in the background with a notification while a transfer runs. In Safari the file needs room in the browser's storage first, and takes up twice its size for a while.
- **Every file is checked:** a file is only finished once its hash matches, and anything altered on the way is discarded. Withdrawing the offer, or deleting it, stops any transfer in progress.

🔒 **Security**

- **Soundboard sounds in encrypted calls are now encrypted:** the call server could previously read which sound was played.

## v1.41.0

✨ **New**

- **Picture-in-picture for calls:** when you leave the call view, a stream keeps playing in a small floating video, so you can read the chat and still watch. Drag it to any edge of the window, click it to go back to the call, or close it with the X. It shows someone's screen share first, then whoever is talking, and you can pick a stream by spotlighting it.
- **Pop a stream out of the app:** where your browser supports it, a new button on the floating video and on call tiles opens a window that floats over your other apps, and it stays open while you move around Zam. This isn't available in Firefox or the Android app, which still get the floating video.

🐛 **Fixed**

- **Less hiss on quiet voices:** voice normalization no longer boosts a quiet speaker enough to bring up their background noise during pauses.

## v1.40.4

✨ **New**

- **Soundboard clips play while they download:** a sound you haven't heard before starts playing right away instead of after the whole file arrives. This works for MP3, WebM, Ogg (Opus and Vorbis), FLAC, WAV and MP4/M4A audio.
- **Sounds are saved on your device:** once a soundboard clip has downloaded, it is kept (up to 64 MB) and every later play comes from your device, with no request to the server.
- **M4A sounds are prepared for streaming when uploaded:** like videos sent in chat, their index is moved to the front so listeners can start playing them straight away. Sounds uploaded before this still wait for the full download the first time.

## v1.40.3

✨ **New**

- **Soundboard button in the sidebar and the call banner:** the soundboard is now one click away from the call panel in the sidebar and from the call banner above a room's timeline, as well as from the call view, next to the other call buttons.

🐛 **Fixed**

- **Clicking the soundboard button again closes it:** it used to close and immediately reopen.

## v1.40.2

🐛 **Fixed**

- **Soundboard clips and boosted voices no longer slow down with OBS open:** call audio that goes through the audio mixer (soundboard clips, voices boosted above 100%, and normalized voices) played through a hidden element that the browser stretches to absorb timing drift. With OBS or other heavy audio software running, that made the sound play slow and then speed up to catch up. It now plays directly to your speakers where the browser allows it.

## v1.40.1

✨ **New**

- **Temporal layers for H.264 and HEVC video:** when your GPU encoder can produce them, camera and screen-share video in H.264 or HEVC is now sent with three temporal layers (L1T3), as VP9 and AV1 already were. Software encoders are left as they were.

## v1.40.0

✨ **New**

- **Soundboard for calls:** a new button in the call controls opens a soundboard. Click a sound and everyone in the call hears it, along with you. Sounds work like custom emoji but with audio: add your own under Settings > Emotes, or add them to a room or space in its settings, where everyone in it can use them in calls. "Add to mine" copies a room's sound into your own pack. Sounds can be up to 15 seconds and 1 MB.
- **Soundboard volume for each person:** every participant's menu in a call has a Soundboard Volume slider (0 to 500%), separate from their voice volume. Muting someone or deafening yourself silences their sounds too, and there's a slider for how loud your own sounds are to you.

## v1.39.1

🐛 **Fixed**

- **Other accounts' pictures in the account switcher load reliably:** the pictures of your inactive accounts were requested as the account you were using, so those on a different homeserver came back unauthorised and showed initials instead. Each one is now fetched with its own account's sign-in, from its own homeserver only. The same goes for the account list on the sign-in screen.
- **SVG images can no longer phone home when opened in a tab:** an SVG avatar or image could reference an outside image or stylesheet, which would reveal your IP to its sender if you opened it in its own tab. Zam now strips those references and keeps only the SVG's own drawing.

## v1.39.0

✨ **New**

- **Web UI updates without a reinstall (desktop and Android):** Zam now downloads signed updates to its interface in the background and applies them when it starts, when you're idle, or when the app goes to the background, never during a call. Updates that change the app itself still come as an installer or APK. Settings > Automatic updates controls downloading and applying.
- **Video codec info in Debug on web and Android:** Settings > Debug now lists which video codecs decode and encode on the GPU in the browser and the Android app too, not only on desktop.
- **GPU H.264 profile fix (debug switch):** Settings > Debug has a switch for the fix below, so you can compare with it off.

🐛 **Fixed**

- **H.264 calls and screen shares now use the GPU encoder on Windows:** LiveKit answers with a H.264 profile Chromium encodes in software, which cost CPU and could drop frames. Zam now asks for the profile the GPU encoder takes, and turns on Chromium's Constrained Baseline GPU encoding on Windows.
- **Away and invisible presence stick:** with sliding sync, every sync poll was resetting your chosen presence to online. Zam now sends the state you picked, and your own presence dot shows it.

## v1.38.0

✨ **New**

- **A steadier noise filter, now the default:** the built-in noise removal for your microphone is now FastEnhancer, a small model that ships with Zam (nothing to download). DeepFilterNet3 and DPDFNet sometimes dipped your voice by 8 to 13 dB for a moment inside a word, which came across as your volume jumping around, most noticeably with automatic gain control on. FastEnhancer keeps your voice at an even level. Where your device can't run it, Zam uses RNNoise, which is also in the list. If you had picked DeepFilterNet3 or a plugin filter yourself, that choice stays; pick FastEnhancer under Settings > Voice & Audio > Noise suppression.
- **Push to talk switch in voice settings:** turn push to talk on or off in Settings > Voice & Audio, with a link to the keybinds when no key is set yet.
- **Randomize file names (off by default):** Settings > Messages & media can upload files under a random name instead of their real one. The file extension is kept.
- **Right-click a screen share to set its volume.**
- **H.264 encode test (desktop):** Settings > Debug > GPU can time H.264 encoding at a few sizes, to show whether it runs on the GPU.
- **Ignore reported codec support (debug):** Settings > Debug can send the picked video codec even when others report they can't decode it, for testing codecs like HEVC.

🐛 **Fixed**

- **Call stats no longer show a stray "Other track" after a codec switch.**

## v1.37.5

⚡ **Improved**

- **Location and metadata stripped from uploads:** photos and videos you send (and avatars, banners and emote images) no longer carry GPS location, camera details, XMP/IPTC data or comments. Works for JPEG, PNG, WebP, GIF, TIFF/DNG, HEIC/AVIF and MP4/MOV/M4A files, without re-encoding, and photos stay upright. On by default; turn it off in Settings > Messages & media (not recommended, as files you send could reveal where they were taken).

## v1.37.4

🐛 **Fixed**

- **Video downloads no longer fail on big files:** saving a video could end in "Failed to download video" when the browser couldn't re-read the video it had just fetched. The download now goes ahead without that step.

✨ **New**

- **HEVC encoding in the GPU debug list (desktop):** Settings > Debug > GPU now probes HEVC and HEVC 10-bit encoding alongside H.264, VP8, VP9 and AV1.

## v1.37.3

🐛 **Fixed**

- **Calls keep GPU video encoding after a graphics crash (desktop):** when Chromium's GPU process crashed during a call, your camera and screen share switched to software encoding for the rest of the session, while Settings > Debug still said hardware. The call now reconnects on its own to get the GPU back and tells you so. If graphics crash again straight away it offers a reload, and once Chromium has turned the GPU off it offers to restart Zam.
- **NVIDIA hardware decoding stays on through unrelated crashes (Flatpak):** the automatic switch back from the Vulkan video path now only counts GPU crashes that happen while video is playing.

## v1.37.2

✨ **New**

- **Automatic video codec:** Settings > Voice & Audio has an Automatic option for the video codec, now the default. It picks the best codec your GPU encodes that everyone in the call can play, and stays on H.264 when someone's support is unknown.
- **Changelog since your last version:** after an update, What's New lists every release since the one you last saw, not just the newest.

🐛 **Fixed**

- **Skia Graphite can no longer lock you out (desktop):** if a launch with it on doesn't come up cleanly, or the GPU process crashes, it is switched off automatically and Settings > Debug says so. `--no-skia-graphite` (or `ZAM_NO_SKIA_GRAPHITE=1`) forces it off.
- **Noise removal limit wording:** the hint now reads "The most the noise filter may take off".

## v1.37.1

✨ **New**

- **Skia Graphite toggle (desktop):** Settings > Debug > GPU can switch Chromium to its newer Graphite renderer, for testing rendering problems. Off by default; applies after a restart.

## v1.37.0

✨ **New**

- **Separate volume for shared audio:** when someone shares a screen or application with sound, their menu in a call now has a second slider, so you can set their share apart from their voice.
- **Push to talk sounds:** a short click plays when you press and release push to talk during a call.
- **Upload speed override:** the screen share quality panel has an Upload speed field. If the automatic measurement reads lower than your real connection, enter your own figure to raise the bitrate limit. The measurement also counts what is actually being sent now.
- **Video I can't watch:** Settings > Voice & Audio lets you list video codecs your device can't show, so others send you H.264 instead.

🐛 **Fixed**

- **Black or missing video in calls:** devices announce only the video codecs they can really decode, and a stream that arrives but never decodes is now handled by asking for H.264. HEVC is no longer offered on the Flatpak's NVIDIA video decoding, where it showed black. AV1 is no longer sent in encrypted calls, which can't carry it.
- **Screen share ending when switching codec:** if the switch failed to restart the share, it is now retried and restored with the previous codec.
- **Signed out after an update (desktop):** the app waits for its saved local port to free up instead of switching to a new one, which signed you out.
- **Clearer bitrate limit:** the screen share bitrate is now labelled as the maximum.
- **Call media in DevTools:** call audio and video players get descriptive names in the Media panel.

## v1.36.5

🐛 **Fixed**

- **Settings > Debug showed H.264 encoding as Software on NVIDIA (Linux):** the check asked for a variable bitrate that GPU encoding does not use. It now matches what calls send, so the list shows Hardware when the GPU encodes.

## v1.36.4

✨ **New**

- **Power level on profiles:** a member's profile card now shows their exact power level in the room (for example 50 or 100, or a custom value), not just whether they are a moderator or admin.
- **Send GIFs as animated WebP:** a new option in Settings > Messages & Media (off by default) converts GIFs to smaller animated WebP files when you send them.

## v1.36.3

🐛 **Fixed**

- **Video download button on mobile:** the download button on videos in chat did nothing on phones. Videos now have their own download button that saves the original file.

## v1.36.2

🐛 **Fixed**

- **Flash (SWF) files in encrypted rooms:** SWF files sent in encrypted rooms now play inline like they do in unencrypted rooms, instead of showing only as a file card.

## v1.36.1

✨ **New**

- **Plugins for embedded pages (desktop):** plugins can now adjust the pages embedded in Zam, such as YouTube players, with the new "frames" permission. The first to use it is Fix YouTube Embeds in the plugin list, which makes YouTube videos that say "This video is unavailable" in Zam (music videos from big labels, for example) play.

## v1.36.0

✨ **New**

- **Find the call view:** the call panel at the bottom of the sidebar now has an "Open call" button (with how many videos are on), and the call bar above a room's messages has an "Open" button. The room header's button for it is now an expand icon labelled "Open call view".
- **Know when someone shares their screen:** if someone starts sharing while you're not looking at the call, a message tells you, with a Watch button that opens their share.
- **Simpler screen sharing:** the share button goes straight to choosing what to share. On desktop the quality settings are in that same window, so sharing is one step instead of two. While you share, the sidebar shows "Sharing your screen" with Quality and Stop buttons.
- **Video troubleshooting:** the connection stats window (the signal icon in the call panel) has a Video section that says, for each camera and screen share, whether it's working and if not, where it breaks: your capture stopped, the call server paused it because your connection is too slow, nothing is arriving, it can't be decrypted (often someone on an older Zam), or this device can't decode it. On desktop, a Proxy section shows whether the call goes through your proxy or direct.

🐛 **Fixed**

- **"Connect directly to call servers" still used the proxy (desktop):** joining the call and the connection to the call server still went through the proxy, so a slow or blocking proxy broke calls in that mode too. The whole call now skips the proxy, and everything else keeps using it.
- **Sharing your screen showed you your own screen:** starting a share no longer puts your own screen in the spotlight. Other people's shares still are.

## v1.35.0

✨ **New**

- **Guided encryption setup:** after you sign in, Zam walks you through encryption in one dialog instead of a small notice pointing at Settings. On a new account it sets up recovery in one step (no need to type your password again) and shows your recovery key with Copy and Download buttons. On a new device for an existing account, it lets you confirm it's you with another device or your recovery key. The "Verify" / "Set up" notice above your profile opens the same dialog.
- **Clearer sign-up on matrix.org:** creating an account on matrix.org now says up front that it happens on matrix.org's own account page and brings you straight back signed in, with a "Create account on matrix.org" button.
- **Sign-up checks as you go:** the form now checks whether your username is free and shows your full address (@name:server), asks you to confirm your password, and says up front when a server needs a registration token or isn't taking new accounts (with a link to create one on matrix.org instead). Sliding sync moved under "Advanced options".

🐛 **Fixed**

- **Signing up on servers that ask for extra steps:** servers that ask you to accept terms, confirm an email address, solve a captcha or pass any other sign-up step now walk you through it, instead of failing with "MatrixError: [401] Unknown message". A wrong registration token is asked for again.
- **Readable sign-up errors:** a taken username, a weak password, closed sign-ups and similar problems are now explained in plain words.
- **Encryption setup could replace your identity:** setting up encryption on a new device of an account that already uses encryption now verifies the device first, so devices you verified before stay trusted.

## v1.34.0

⚠️ **Update everyone at once**

- Calls in encrypted rooms are now end-to-end encrypted. Someone still on an older Zam in the same call can't hear or see you until they update, though you can still hear and see them. Element Call users in encrypted rooms can now hear you, and you them.

✨ **New**

- **End-to-end encrypted calls:** calls in encrypted rooms are now encrypted end to end, the same way Element Call does it, so only the people in the call can hear and see it. A lock next to the room name in the call view, and next to the call status, shows whether the call is encrypted. If someone's app sends audio and video without encryption, it says who.
- **Pick your video codec in the call:** the screen-share quality menu now has a video codec choice for your camera and screen share: AV1, HEVC, VP9, H.264 or VP8, from those your device can send. It only lists codecs everyone in the call can play, and marks the ones your graphics card encodes. Switching takes effect straight away. Settings > Voice & Video lists all five.
- **Viewers who can't play your codec still see you:** in unencrypted calls, anyone whose app can't play the codec you picked automatically gets an H.264 copy instead. In encrypted calls Zam sends H.264 until they leave.

## v1.33.0

✨ **New**

- **Pick your screen-share bitrate:** the screen-share quality menu has a bitrate slider of its own, separate from resolution and frame rate. It goes from 300 kbps up to just under your measured upload speed, instead of a fixed bitrate for each resolution. Zam measures your upload while you're sending video, so until your first share on a device the slider goes up to 10 Mbps.
- **Choose your video codec:** Settings > Voice & Video > Camera has a video codec setting for your camera and screen shares. H.264 is the new default, since most graphics cards can encode it; VP8 is the other choice. Both play everywhere, including iPhones and iPads.
- **Hardware video encoding on Linux (desktop):** the desktop app on Linux now encodes your camera and screen share on the graphics card, for codecs the driver supports. Settings > Debug can turn this off and shows which codecs your system encodes in hardware.
- **NVIDIA video encoding on Linux, experimental (Flatpak):** NVIDIA cards can now encode H.264 calls and screen shares on the GPU in the Flatpak. Turn it on in Settings > Debug and restart.

## v1.32.4

🐛 **Fixed**

- **SVG images showed up blank:** after 1.32.2, most SVG images showed as empty once any formatted message had been on screen, and downloading one gave back a broken file. They display properly again, and animated SVGs keep their animation.

## v1.32.3

🔒 **Security**

- **Unencrypted SVG images can't run code:** opening an unencrypted SVG image in a new tab could, in some cases, run code inside it with access to your Zam session. Every SVG now has that code removed first, the same as SVGs in encrypted rooms.

## v1.32.2

🐛 **Fixed**

- **SVG images in encrypted rooms:** SVG images sent in end-to-end encrypted rooms showed as "Image unavailable". They now display, with anything in them that could run code removed first.

## v1.32.1

🐛 **Fixed**

- **Seeking back in long audio and video:** in a FLAC, a long MP3 or a big video that was streaming, jumping back to a part that had already played could leave it stuck loading forever. The browser throws away what has played once it holds too much, and now Zam hands it that part again.
- **WebM videos with sound play in Chrome:** streamed WebM files with both video and audio (most of what ffmpeg makes) failed to play at all in Chrome-based browsers and the desktop app.

## v1.32.0

✨ **New**

- **Share one app's audio:** the screen-share picker has an Audio menu. Share the sound of the window you're sharing, everything except Zam, any single app that's playing, or nothing. Before, Windows shared all system sound, including the call itself, and Linux shared none. Works on Windows 10 (version 2004) and later, and on Linux with PipeWire.
- **Built-in proxy setting (desktop):** Settings > General > Network sets a proxy for Zam: a SOCKS or HTTP proxy, a PAC file, none, or your system settings (launch flags still work). Calls can follow the proxy as before, connect straight to the call servers so audio never goes through the proxy, or go only through the proxy so call servers never see your IP address.
- **More call stats:** the call stats panel now lists every audio and video stream, yours and everyone else's: codec, bitrate, audio frame size, resolution and frame rate, and whether video is encoded in hardware or software and what's holding its quality back. Screen shares included. It also says when the call server has switched you to TCP, which is different from your network blocking UDP.
- **FLAC plays right away:** FLAC files now start playing while they download, like MP3s, instead of waiting for the whole file.
- **Voices start at the right volume:** volume normalization remembers each person's level, and your own, between calls, so calls no longer spend their first few seconds evening out.
- **Calls hold up under load (desktop):** while you're in a call, Zam asks the system to give its call audio and video work priority over other programs. On Linux this needs extra permissions, and without them nothing changes.

🐛 **Fixed**

- **Rejoining no longer distorts someone's voice:** each time someone left and rejoined a call, their voice got louder and more distorted, because every earlier copy of their audio started playing again alongside the new one.
- **Your own mute shows next to your name:** in the call list under a room, muting yourself now shows the muted icon by your name, like it does for everyone else.
- **24-bit FLAC in videos:** 24-bit FLAC audio tracks in MKV files now play.

## v1.31.0

✨ **New**

- **New DMs wait for your first message:** clicking "Message" on someone you haven't talked to used to create the conversation and invite them straight away, even if you were only looking. Now you get a draft, and nothing is created and no invite is sent until you send your first message. If they message you while the draft is open, you're moved into that conversation instead.
- **Call connection stats:** a signal icon next to the call status in the sidebar opens a live view of your call connection: your ping, upload and download, packet loss, and whether your audio is going over UDP, TCP or a relay. TCP is flagged, since it's a common cause of audio lagging or drifting out of sync. It also shows how good the server thinks each other person's connection is, so you can tell whether a problem is on your end or theirs. "Copy as JSON" grabs a snapshot to share.

## v1.30.5

✨ **New**

- **Slash commands can be replies:** /shrug, /tableflip, /unflip, /lenny, /spoiler and /plain used to drop the message you were replying to. Now they're sent as a reply to it, in threads too. /me still sends on its own.

## v1.30.4

🐛 **Fixed**

- **The shrug keeps its arm:** sending ¯\\\_(ツ)\_/¯ used to drop the backslash, so it showed up as ¯\_(ツ)\_/¯. It now arrives exactly as you typed it.

## v1.30.3

🐛 **Fixed**

- **Your status goes idle when you step away:** leaving Zam open on a computer used to keep you shown as online forever. After 5 minutes without any input you now show as away, and you're back online as soon as you return. In the desktop app, using other apps still counts as being at the computer, and locking the screen shows you as away right away. If you set yourself to away or invisible, that's left as it is.

## v1.30.2

✨ **New**

- **Several attachments send faster:** when you send more than one file at once, they now upload side by side instead of one after another. They still arrive in the chat in the order you added them, and the progress shown covers the whole batch.

🐛 **Fixed**

- **One failed file no longer holds back the rest:** if one attachment in a batch failed to send, the files after it were held back too. Now everything else still goes through, and only the file that failed stays in the composer for you to retry.

## v1.30.1

🐛 **Fixed**

- **Desktop finds updates while it's open:** the desktop app only checked for a new version when it started, so if you left it running you didn't hear about updates until you restarted it. It now also checks every few hours and when your computer wakes from sleep.

## v1.30.0

✨ **New**

- **Photos appear sooner:** JPEG photos you send are now rearranged so the people who receive them see the whole picture straight away, blurry at first and sharpening as it downloads, instead of filling in from the top. Nothing is re-encoded and the picture is exactly the same; files usually come out a little smaller too. You can turn this off in Settings > Messages & Media > Send photos that appear sooner.

🐛 **Fixed**

- **Big images in encrypted rooms load visibly:** large photos used to show a sliver at the top and then nothing until the whole file had arrived. They now paint in as they download, in the chat and when you open them.
- **GIFs play while they load:** in encrypted rooms, an animated GIF sat on its first frame until it had fully downloaded. It now starts playing as soon as its first frame is in.
- **Rooms open at the newest message:** going back into a room could leave it scrolled far up, at an old message, especially in rooms with images. It now opens at the bottom and stays there while images load.
- **Works on Android 12's built-in WebView:** Zam now runs on the WebView that ships with Android 12 (Chrome 95 and 96). Encryption needs WebView 97 or newer, so update Android System WebView from the Play Store if you can.

## v1.29.2

🐛 **Fixed**

- **New sessions on older Android phones can be verified:** on phones with an older Android System WebView, the app crashed in the background on every sync, so a new session never sent its encryption keys to the server. Your other sessions couldn't verify it, and nobody could send it encrypted messages. If one of your sessions is affected, sign it out and back in after updating.
- **Works on older iPhones:** Zam now runs on iOS 15 and 16 Safari (iPhone 8 and similar). Before, it got stuck before the login screen, or (like the Android bug above) new sessions never sent their encryption keys.

## v1.29.1

🐛 **Fixed**

- **Verifying sessions works after a bumpy recovery setup:** if the password step failed the first time you set up recovery, trying again said "Recovery is set up" but never sent your cross-signing keys to the server, so none of your sessions could verify each other. Setting up recovery now makes sure the keys reach the server. If your account is already affected, the session where you set up recovery shows "Your cross-signing keys never reached the server" in Settings > Security & Encryption, with a button to upload them.

## v1.29.0

✨ **New**

- **Emoji and emotes when editing:** editing a message now works like the composer: `:shortcode` suggestions, custom emotes shown as images, Ctrl+Z/Ctrl+Y undo and Shift+Enter for a new line. The suggestion list floats over the chat, so opening it doesn't push messages around.
- **Image previews while loading:** images you send now include a small preview, so the people who receive them see a blurry version straight away instead of an empty box while the full image loads. In encrypted rooms you can open an image before it has finished decrypting.

🐛 **Fixed**

- **Clearer message when a session can't be verified:** asking your other sessions to verify a new one failed with "no existing cross-signing key" if your account had never set up cross-signing. It now explains what's wrong and points you to Set up recovery in Settings > Security & Encryption. It also checks the server for your latest keys before asking.

## v1.28.5

🐛 **Fixed**

- **No jump after sending an image or link:** right after you sent an image, or a message with a link preview, the chat jumped up and back down. It now stays still.

## v1.28.4

🐛 **Fixed**

- **Chat no longer jumps when messages arrive:** on matrix.org and other Synapse servers, a new message in the open chat could make it jump up or go blank for a few seconds while it reloaded, and closed any image you had open. It now stays put.
- **Mentions stay highlighted:** in encrypted rooms, a message that mentioned you lost its highlight after you left the room and came back, or after the chat reloaded.
- **Send messages back to back:** after sending a message, the send button showed a spinner until the server confirmed it, which could take several seconds. You can now send the next message straight away.

## v1.28.3

✨ **New**

- **GIFs send as KLIPY links:** picking a GIF now sends its klipy.com page link (like klipy.com/gifs/nukes-true) instead of a long file address. GIFs you star from search are saved the same way, and older favourites switch over when they show up in your search results.

🐛 **Fixed**

- **GIF search plays straight away:** GIFs in the picker's search results only started moving once they had fully downloaded. They now play while they load, and so do GIFs you star from search.

## v1.28.2

✨ **New**

- **Reply with attachments:** images, videos, files and voice messages can now be sent as replies. Pick Reply, then attach or record as usual. Text typed alongside attachments becomes the caption on the first one, which carries the reply. This works in threads too.

🐛 **Fixed**

- **Voice messages stay in their thread:** a voice message recorded in a thread was posted to the main room. It now lands in the thread.

## v1.28.1

🐛 **Fixed**

- **Running out of storage is no longer silent:** when your device is full, Zam couldn't save messages or encryption keys and carried on without saying so, sometimes with encryption quietly switched off. A banner now tells you the device is out of storage and stays until there is space again. Zam also warns you early when space is running low.
- **Encryption problems say why:** when encryption can't start on a device, the banner now says it is off on this device and why (for example, no storage left). Once space is back, Try again starts it again.

## v1.28.0

✨ **New**

- **Export client logs:** Settings > Debug Info now has Copy logs and Save logs, on every platform including the Android app. The export holds everything the app has logged since it started, with tokens, passwords and keys removed, plus a header with your app version, device and encryption status. Send it along when reporting a bug.
- **WebView debugging on Android:** a switch under Settings > Debug Info lets a computer connected over USB inspect the app at chrome://inspect. It stays on across restarts until you turn it off.

🐛 **Fixed**

- **Encryption setup failures are reported clearly:** when end-to-end encryption fails to start, the reason is now logged as an error on every attempt and shown in the exported logs.

## v1.27.4

🐛 **Fixed**

- **Read receipts no longer cover message text:** when a message's last line reached the edge of the screen, the read-receipt avatars in the corner sat on top of it. The text now wraps clear of them.
- **Edited messages always say (edited):** in encrypted rooms, an edit showed the new text but often without the (edited) label. It now appears as soon as the edit decrypts.

## v1.27.3

🐛 **Fixed**

- **Download the original MIDI or tracker file:** MIDI and tracker modules (.mid, .xm, .mod, .s3m, .it, ...) play as audio rendered on your device, so the player's download only saved that rendered WAV, and a MIDI sent as audio couldn't be downloaded as the original file at all. The player now has a download button that saves the file as it was sent. The player's own download still saves the rendered WAV.

## v1.27.2

🐛 **Fixed**

- **MIDI attachments play the right instruments:** the included sound bank had no real equivalent for 44 General MIDI instruments and used the nearest MT-32 sound instead, so Kalimba played a square wave, Distortion Guitar sounded clean, Breath Noise was a pan flute and Gunshot a snare. Those now have their own sounds.

✨ **New**

- **GS sounds in the included bank:** all 98 GS variation sounds that Windows' MIDI synth has, including Ukulele, Mandolin, 12-string guitar, Sine Wave and the sound effects (Rain, Thunder, Dog, Siren, Explosion, ...). MIDI files made for Windows or Roland Sound Canvas modules now sound as intended. The bank grows from 0.9 to 1.8 MB, and is only downloaded the first time you play a MIDI.
- **MIDI sounds the same everywhere:** MIDI attachments now play with the included sound bank by default, rather than your device's own. You can still pick System or a custom bank under Settings > Messages & Media > MIDI.

## v1.27.1

🐛 **Fixed**

- **No more signing out because someone else's session re-keyed:** when one of someone's sessions comes back with new encryption keys under the same session ID, Zam now drops its old copy and takes on the new keys automatically, the same as for a session that just signed in. Before, your messages stayed unreadable to that session until you signed out and back in. The replaced session starts unverified, unless its owner has cross-signed its new keys.

## v1.27.0

🐛 **Fixed**

- **One person can't read anything you send, even after resetting the room key:** this happens when their session lost its encryption data (cleared browser data, a reinstall) but stayed signed in, and came back with new keys under the same session ID. Sessions that already knew it keep the old keys, so nothing they send it can be read. Zam now notices when its own encryption data is gone and signs that session out instead, with a message asking you to sign in again.

✨ **New**

- **"Keys changed" in someone's Sessions list:** a session whose keys changed on the server is marked, with a note that it needs to sign out and back in. If you already have one stuck like this, signing out and back in on either side fixes it.

## v1.26.0

🐛 **Fixed**

- **Messages you can't decrypt, from one of someone's sessions:** a session missing a message's key now asks the sending session for it, and Zam sends it back. This works for keys that never arrived, which used to leave every later message from that sender session unreadable until it switched keys. The sending session only re-sends to someone joined to the room, in rooms where members can see past messages, and only keys it created itself. Both sides need this version.
- **Encryption failing to start no longer loses keys:** if encryption couldn't start, a session used to keep syncing and the server deleted the keys other people sent it, so their messages stayed unreadable even after a reload. Encryption now retries a few times before giving up. If it still can't start, sliding sync leaves those keys on the server, and classic sync pauses until a reload instead.

✨ **New**

- **Reset a room's key:** `/discardsession`, or Room settings > Security > Reset room key, makes your next message in that room use a new key, shared with every session in the room again. Use it when people can't read what you send.

## v1.25.0

✨ **New**

- **See someone's sessions:** a user's profile card now has a Sessions list showing each of their sessions that yours knows about, marked Verified, Unverified or Not signed by owner. Your encrypted messages only reach the sessions on this list. If someone can't read your messages, check whether their session is listed; the refresh button asks the server for their current sessions.

## v1.24.3

🐛 **Fixed**

- **Verifying a new session from an older one:** the older session now fetches just your own sessions before starting, instead of everyone you share an encrypted room with. That could take long enough to fail with "This session doesn't know about that one yet". If it still can't find the session, the error now says why: the session never published its encryption keys, or its keys were rejected. Either way, signing that session out and back in fixes it.

## v1.24.2

🐛 **Fixed**

- **Verification crash:** verifying could crash when the same emoji appeared twice in the comparison.
- **"Not a known device":** verifying a session you just signed in on from an older session no longer fails with this error. The older session now fetches your latest session list first.

## v1.24.1

🐛 **Fixed**

- **New sessions now show as unverified:** a session you just signed in on said "Encryption setup incomplete" instead of "This session isn't verified yet", which hid the new "Verify with another device" button. It now shows as unverified and offers both ways to verify.

## v1.24.0

✨ **New**

- **Verify a new session from the new session:** a session that isn't verified yet can now ask your other sessions to verify it, with "Verify with another device" (in Settings > Security, on this session in Settings > Sessions, and in the sidebar prompt). Accept the request on any of your verified sessions and compare the emoji. Entering your recovery key still works too.

## v1.23.5

🐛 **Fixed**

- **NVIDIA video on Wayland (Linux Flatpak):** hardware video decoding is now off by default on Wayland with an NVIDIA GPU, so video decodes in software instead of misbehaving. To try hardware decoding there (experimental), pick "Vulkan" in Settings > Debug > NVIDIA video decoding; on Wayland it uses OpenGL, not Vulkan.

## v1.23.4

🐛 **Fixed**

- **No video on Wayland (Linux Flatpak):** video no longer shows nothing, or a stale copy of the screen, on Wayland with an NVIDIA GPU. The hardware video path added in 1.23.2 doesn't work there, so Wayland goes back to the standard one.

## v1.23.3

🎨 **Improved**

- **@room looks like a ping:** @room in a message is now highlighted blue, like a mention of a person.

## v1.23.2

🐛 **Fixed**

- **NVIDIA hardware video decode (Linux Flatpak):** Zam now picks up its saved GPU detection and the NVIDIA video choice in Settings > Debug, so hardware H.264, HEVC and VP9 turn on by themselves, including on laptops with an Intel and an NVIDIA GPU. Before, it ignored them and decoded in software unless launched with manual flags.

## v1.23.1

🐛 **Fixed**

- **@room pings:** messages containing @room now actually notify everyone in the room; before, the mention was never sent.
- **Double sound on Windows:** loud notifications no longer play the Windows notification sound on top of Zam's own sound. The notifications themselves are unchanged.

## v1.23.0

🎙️ **Improved**

- **Normalize your own mic:** Settings > Voice & Audio > Auto gain control has a new "Normalize" option, the same volume evening-out incoming voices get, applied to your microphone after noise removal. It is now the default; "AGC2" (the previous choice) is still there.
- **Noise removal tuning in Settings > Debug:** a new "Voice processing" section has a slider for how much DeepFilterNet3 or DPDFNet may take off the signal (default 25 dB), and a toggle for the pause gate.

🐛 **Fixed**

- **Choppy voice with noise removal on:** the pause gate that cut the gaps between words is now off by default, since it could clip soft word starts. You can turn it back on in Settings > Debug.

## v1.22.1

🐛 **Fixed**

- **Stuck on "Restoring session" after changing keybinds (Linux X11):** the input hook for "Work when Zam isn't focused" now runs in a separate process, so if it fails the app stays up and Settings > Keybinds shows an error instead of the app crashing on every launch.

## v1.22.0

✨ **New**

- **Keyboard shortcuts:** Zam now has Discord's keyboard shortcuts, on Discord's default keys. Every one can be changed in the new Settings > Keybinds tab. Shortcuts cover moving between channels, unread channels, mentions and spaces, going back and forward, marking things read, the emoji/GIF/sticker pickers, search, pins, the inbox and member list, muting and deafening, answering, declining and starting calls, and more. Press Ctrl+/ to see them all.
- **Quick switcher:** Ctrl+K opens a quick switcher to jump to any room or DM by typing part of its name.
- **Push to talk and push to mute:** bind a key, a single modifier key or a mouse side button in Settings > Keybinds. Once push to talk has a key, calls start with your mic closed and it only sends while you hold the key.
- **Voice shortcuts in other apps:** in the desktop app, turn on "Work when Zam isn't focused" in Settings > Keybinds. Push to talk, push to mute, toggle mute and toggle deafen then work while you're in another app or a game, like Discord's. Zam only listens for the keys you bound.
    - **Windows and Linux X11:** works out of the box.
    - **macOS:** asks for the Accessibility permission first, with a button to open the right page in System Settings.
    - **Wayland:** the shortcuts go through your desktop's global shortcuts (KDE Plasma, GNOME 48 and newer, and others with the GlobalShortcuts portal). Your desktop may ask you to confirm them or pick other keys. Settings shows the keys it assigned.
- **Double-click + to upload:** double-clicking the + button next to the message box opens the file picker straight away.

🎙️ **Improved**

- **Smoother mic levels:** Zam's microphone leveller is replaced with WebRTC's AGC2, the automatic gain control Chrome uses. Voices no longer pump: the volume dip after a loud word is a fraction of what it was.
- **NVIDIA hardware video decoding on Wayland (Flatpak):** videos on NVIDIA graphics cards are now decoded by the card in Wayland sessions too, not only X11. NVIDIA systems that Zam didn't recognise before are now detected. Settings > Debug has an Automatic / Vulkan / Off choice for this. If it crashes twice in automatic mode, Zam goes back to the old path on the next launch.

🔧 **Changed**

- **The debug panel moved to Ctrl+Alt+Shift+D.** Ctrl+Shift+D now deafens, as in Discord.

🐛 **Fixed**

- **Room list title in other languages:** the room list header showed "Home" in English whatever language Zam was set to.

## v1.21.0

✨ **New**

- **Spanish:** Zam is now available in Spanish (Español). Pick it under Appearance > Language in settings; dates use Spanish month and weekday names too. The translation is machine-drafted and needs review by native speakers.

## v1.20.6

🐛 **Fixed**

- **Hardware video decoding on NVIDIA under X11 (Flatpak):** with an NVIDIA graphics card in an X11 session, hardware-decoded videos showed up black and HEVC videos didn't play at all. They now play, decoded by your graphics card. If your graphics card draws Zam wrongly with this on, start it with `ZAM_NVIDIA_VULKAN_VIDEO=0` to go back, or turn hardware acceleration off in Settings > Debug.
- **The bundled NVIDIA video driver is always used:** on some NVIDIA systems the Flatpak still picked up a separately installed copy of the driver instead of the one it ships.

## v1.20.5

🐛 **Fixed**

- **NVIDIA video decoding works out of the box in the Flatpak:** the Flatpak now includes NVIDIA's video decoding driver itself, so you no longer have to install `org.freedesktop.Platform.VAAPI.nvidia` by hand to get hardware-accelerated video on an NVIDIA graphics card.

🔧 **Diagnostics**

- **Hardware video on NVIDIA under X11:** the bundled driver has an experimental mode for the X11 problem where hardware-decoded video doesn't display. It's off unless you start Zam with `NVD_LINEAR=1`.

## v1.20.4

🔧 **Diagnostics**

- **Hardware video on NVIDIA under X11 (Flatpak):** the Flatpak now includes a diagnostic tool for the step where hardware-decoded video fails to display on NVIDIA graphics cards in an X11 session. It does nothing unless you start Zam with `ZAM_VK_DEBUG=1`; if you're affected and want to help, see the issue tracker for the exact command.

## v1.20.3

✨ **New**

- **GPU info and a hardware acceleration switch:** Settings > Debug in the desktop app now shows which video formats your graphics card decodes, what Chromium has hardware acceleration on for, and a full report you can copy into a bug report. If your graphics driver draws videos black or the window wrongly, you can turn hardware acceleration off there; it applies after a restart, and a button restarts Zam for you.

🐛 **Fixed**

- **Black videos with NVIDIA on X11 in the Flatpak:** 1.20.2 sent video to NVIDIA graphics cards for decoding, which only displays properly in a Wayland session. On X11, videos that used to play came out black. Zam now only does this on Wayland.

## v1.20.2

🐛 **Fixed**

- **HEVC videos and hardware video decoding on NVIDIA in the Flatpak:** the Linux Flatpak never used an NVIDIA graphics card to decode video, so HEVC videos didn't play at all and other videos used more processor than they should. It now uses the card, once you install NVIDIA's video decoding driver for Flatpak: `flatpak install flathub org.freedesktop.Platform.VAAPI.nvidia//25.08`.
- **Chromium features from the command line are no longer ignored:** `--enable-features=...` passed when launching the desktop app was being dropped.

## v1.20.1

✨ **New**

- **Tracker music plays in the chat:** MOD, XM, S3M, IT and other tracker module files now get a player above their download card, like MIDI files, so you can listen without downloading them.
- **DPDFNet on your GPU:** version 1.1.0 of the DPDFNet plugin (update it in Settings > Plugins) runs the noise filter on your graphics card where it can, using a fraction of the processor it needed before. It checks its results against the original model before first use, and falls back to the processor if your GPU is missing, too slow or misbehaves.

🐛 **Fixed**

- **MKV videos play while they load:** Matroska videos with H.264, HEVC or AAC audio, such as OBS recordings, no longer have to download completely before they start playing.
- **DPDFNet no longer hogs the processor in the desktop and Android apps:** the plugin's native runtime kept more than a whole processor core busy during calls for a fraction of that work. Update the plugin to 1.1.0 to get the fix.

## v1.20.0

✨ **New**

- **Noise filter plugins:** plugins can now add their own noise suppression for your microphone. It shows up under Voice & Audio > Noise suppression next to DeepFilterNet3, and runs with the rest of Zam's voice processing. If a plugin's filter can't run on your device, or stops keeping up during a call, DeepFilterNet3 takes over without interrupting you.
- **DPDFNet:** a new plugin in the official plugin repo (Settings > Plugins) adds DPDFNet, an AI noise filter that removes more noise than DeepFilterNet3 while keeping your voice clearer and at its natural volume, even on a quiet microphone. It needs more processing power, so Zam tests it on your device first and keeps using DeepFilterNet3 on devices that are too slow. It downloads about 25 MB the first time, plus its native runtime in the desktop and Android apps.
- **Plugins can bring native code:** in the desktop and Android apps, a plugin can ship its own native program, for example to run an AI model faster. Zam asks you first in a system dialog, checks every file against what the plugin published, and asks again whenever the plugin updates. Only allow it for plugins you trust: on Android it runs inside Zam with access to your account.

## v1.19.11

🐛 **Fixed**

- **No more volume spikes or boosted background noise in calls:** Zam's mic leveller and the volume evening-out for other people mistook leftover background noise in pauses for a quiet voice and kept turning it up. You could hear people's noise floor whenever they were quiet, and the next word came in so loud it distorted. Now only actual speech changes the volume.
- **Clicks and typing are filtered again:** noise suppression now also quietens the gaps between words, so mouse clicks, keyboard sounds and room noise in pauses are cut much further while your voice comes through as before.
- **Changing audio settings during a call:** turning auto gain control or echo cancellation on or off mid-call no longer fails with "Couldn't apply audio processing change". If a change does fail, the message now says why.

## v1.19.10

🐛 **Fixed**

- **No more pumping or "helium" voice with noise suppression:** in 1.19.9, the boost Zam gives a quiet microphone mistook room noise for a quiet voice, so it kept jumping up in pauses and back down when you spoke. Your voice swung between too loud and too quiet, sounded thin and high while the noise suppression caught up with each jump, and got muffled. The boost now only listens to your actual speech, and a normal microphone isn't boosted at all.
- **Less muffled noise suppression:** DeepFilterNet3 no longer suppresses without limit, which was eating into voices along with the noise. Speech comes through clearer and steadier, with background noise still well reduced.
- **Changing audio settings during a call works again:** switching auto gain control or noise suppression mid-call showed an error and could briefly cut your microphone. It now switches smoothly without interrupting what you're sending.

## v1.19.9

🐛 **Fixed**

- **Noise suppression no longer mangles quiet microphones:** DeepFilterNet3 noise suppression damaged speech that reached it too quietly, and with Zam's mic leveller (the default) a quiet mic always did, so voices came out watery or broken up, or dropped out altogether on very quiet mics. Zam now raises a quiet mic before noise suppression and takes the same amount off again afterwards, so your voice is cleaned up properly without changing how loud you sound. The mic test in Settings uses the same processing, so you can hear the difference there.

## v1.19.8

🐛 **Fixed**

- **Emote packs from Sable and other newer clients now show up:** packs made in clients that use the newer standard names (`m.room.image_pack`) were invisible in Zam: missing from the emoji and sticker pickers and from both lists in Settings → Emotes. Zam now reads both the new and the old names, shows packs the same way Sable does, and packs you enabled for all rooms in Sable are picked up too.

✨ **New**

- **New emote packs use the standard name:** packs you create in Zam are now saved under the newer standard name, like Sable does. Existing packs keep the name they already have, and nothing gets duplicated.
- **Editing respects each pack's permissions:** room settings only offers to edit a pack when your power level allows every change it needs, and an edit is never left half-saved.

## v1.19.7

✨ **New**

- **Videos you send start playing sooner:** MP4 and MOV videos have their index moved to the front of the file before they're uploaded, so people can start watching while it downloads instead of waiting for the whole file (this only helps if the video's index was at the end, which is how most phones and screen recorders save them). Nothing is re-encoded and the picture is identical. If a file looks unusual it's sent exactly as it was. You can turn this off in Settings → Messages and media → "Send videos that stream faster".

## v1.19.6

✨ **New**

- **WebM videos play while they download:** WebM videos (what browsers and many bridges produce) now start as soon as the first seconds arrive instead of waiting for the whole file, including encrypted ones.
- **The video viewer streams too:** opening a video from the room media panel no longer downloads the entire file before it starts, and shows progress while it loads.
- **Audio plays while it downloads:** MP3, M4A and WebM audio attachments start playing right away instead of waiting for the full file, with a progress bar until they do.
- **Big encrypted images show up as they download:** an encrypted image of 256 KB or more paints a preview that sharpens as it arrives (progressive JPEG, interlaced GIF and similar) instead of a spinner. It's replaced by the real image once it has been checked. JPEG XL gets the same treatment automatically in browsers that can decode it.

🐛 **Fixed**

- **Failed streams fall back instead of failing:** if the browser can't play a video or audio file while it downloads (some audio+video WebMs, for example), Zam now retries it as a full verified download rather than showing a playback error.

## v1.19.5

✨ **New**

- **Download progress on media:** encrypted images, videos and voice/audio messages (and videos in the viewer) now show how much has downloaded, with a progress bar, instead of a bare spinner. Handy on slow homeservers.
- **Encrypted videos play while they download:** encrypted videos of 4 MB or more start playing as soon as the first seconds arrive instead of waiting for the whole file. The file is still checked for tampering once it finishes; if that check fails, playback stops and Zam falls back to a full verified download.

🐛 **Fixed**

- **Encrypted images downloaded twice:** an encrypted image was fetched once for its preview and again for the full-size viewer. It's now downloaded once, halving the wait.
- **Favourite GIFs hold their space while loading:** the favourites tab now reserves each GIF's shape before it loads, like the main GIF picker, instead of collapsing and jumping around.

## v1.19.4

✨ **New**

- **Shift+click to download on desktop:** holding Shift while clicking a download button (image or video viewer, file attachments, room media panel) saves the file straight to your Downloads folder with no save dialog, like on Android. A plain click still asks where to save.

## v1.19.3

🐛 **Fixed**

- **Updates download once:** on Android, leaving Settings → About and coming back while an update was downloading started a second download alongside the first, so the progress bar jumped back and forth between them. Reopening About now shows the download that's already running, and an update that already finished downloading isn't fetched again.
- **Steady update progress on desktop:** opening About during a download no longer resets it to "Download available" while it's still downloading.

## v1.19.2

🐛 **Fixed**

- **Noise suppression and auto gain control work in calls:** with DeepFilterNet3 or Zam's auto gain control turned on (the defaults), joining a call showed "Audio context needs to be set on LocalAudioTrack" and your microphone wasn't processed. Your mic is now cleaned up from the moment the call starts.

## v1.19.1

✨ **New**

- **See where an emote comes from:** the emoji suggestions that pop up while you type `:` now show the room or space each custom emote belongs to, or "Your emotes" for your own, instead of just "custom".

🐛 **Fixed**

- **No emote preview for formatted words:** typing `*name*` or `_name_` in the composer showed the custom emote called `name` even though it isn't an emote shortcode. Only a full `:name:` shows one now. Sent messages were never affected.

## v1.19.0

✨ **New**

- **AI noise suppression:** Zam now removes background noise from your microphone with DeepFilterNet3, an AI model that runs on your device. Keyboards, fans, traffic and room noise are taken out while your voice is kept. It replaces the browser's built-in suppressor, which only handled steady hum. You can switch back to the browser's version or turn it off under Voice & Audio, and Test mic there lets you hear the result before a call. If you had noise suppression off, it stays off. Browsers that can't run it (Safari before 16.4) use the browser's suppressor instead.
- **The model stays on your device:** the Android and desktop apps ship with it. On the web it's downloaded once in the background after Zam starts (about 11 MB compressed) and kept across updates. Calls wait for it to load before your mic goes live, so you're never heard unfiltered at the start of a call.

## v1.18.0

✨ **New**

- **Turn people up to 500%:** the volume slider in a call participant's menu now goes up to 500% instead of stopping at 100%, so a quiet microphone is no longer stuck being quiet. Very loud voices are rounded off smoothly instead of distorting.
- **Even out voice volumes:** a new setting under Voice & Audio automatically turns quiet people up and loud people down, so you don't have to set everyone's volume by hand. It adjusts each person separately, so switching microphones mid-call is fine, and it never boosts background noise during pauses.
- **Zam's own auto gain control:** your own microphone is now levelled by Zam instead of the browser. Unlike the browser's (and Discord's) version, it never changes your system microphone volume and doesn't raise your room noise between sentences. You can switch back to the browser's version or turn it off under Voice & Audio. If you had auto gain control off, it stays off.

🐛 **Fixed**

- **Deafen stays on:** when the browser had blocked call audio and you clicked to allow it, or on Safari when you came back to the tab, other people's audio could start playing even though you were deafened.

## v1.17.1

🐛 **Fixed**

- **No more reloading two or three times on startup:** with sliding sync off, Zam could finish loading, blank the screen and start over, sometimes twice. It checked for missing rooms before the server had answered, so any room you'd joined since your last session looked lost and triggered a reload. It now waits for the server, and a room that really is missing is repaired in place instead of reloading.
- **Opening a room no longer wipes the local cache:** the first room you opened in a session could make Zam delete its saved copy of your rooms, so the next launch had to load everything from scratch.
- **Muted rooms show new messages again with sliding sync:** in muted or mentions-only rooms, new messages from others never made the room show as unread when sliding sync was on.
- **Rooms whose latest event is a reaction or edit:** with sliding sync, such rooms could load with no messages at all, and "Mark as read" did nothing for them.
- **Calls in group rooms show who's in them with sliding sync:** the room list showed nobody in a group room's call, because the people in it weren't loaded yet. Direct messages were already fine.
- **Pings in quick bursts notify with sliding sync:** when several messages arrived in a room at once, or while Zam was catching up after sleep or a dropped connection, only the newest one reached notifications, so a ping before it made no sound or popup. Zam now fetches skipped messages when your mention count went up and notifies for them as usual.

## v1.17.0

✨ **New**

- **Coloured text blocks:** code blocks marked `ansi` (Discord's coloured text) now show their colours, backgrounds, bold, italic, underline and strikethrough instead of raw escape codes. Blocks pasted without the hidden escape character work too.

🐛 **Fixed**

- **Code blocks wrap:** long lines in code blocks now wrap instead of scrolling sideways, including long runs without spaces like links and hashes.

## v1.16.1

🐛 **Fixed**

- **Scrolling up in rooms full of joins:** loading older messages fetched a fixed 15 events at a time and stopped as soon as the screen was full, so in rooms where most events are joins or leaves you could get one message per load and wait at the top every time. Zam now keeps about 30 messages loaded above where you're reading, and asks for more events at once in rooms where few of them are visible.
- **Less stutter in big rooms:** loading history that contains only joins or other hidden events no longer redraws the whole message list, messages decrypting one by one now refresh the screen at most once per frame, and the member list sorts much faster.

## v1.16.0

✨ **New**

- **Search and media in encrypted rooms:** the server can't read encrypted messages, so search used to find nothing in encrypted rooms. Zam now keeps a compressed index of your encrypted rooms on this device, filled as messages arrive and by slowly fetching older history in the background. Search finds partial words and ignores accents, and rooms that turned on encryption later still find their older messages. The media list shows indexed attachments instantly. You can turn this off under Privacy & Safety, which deletes the index; it's also deleted when you sign out.

🐛 **Fixed**

- **Media list loads a screenful at a time:** opening a room's media list showed only one or two items per click, and sometimes none. It now fills the list and loads more as you scroll.
- **Faster first upload:** the server's upload size limit is now checked while you're still writing, instead of after you press send.

## v1.15.12

🐛 **Fixed**

- **Room permissions with sliding sync:** with sliding sync on, rooms could show the wrong permissions (for example, everyone treated as able to post or moderate) because the room's power levels were never loaded. They now load for every room, so permissions match classic sync.
- **Read-only rooms lock the message box:** in rooms where you're not allowed to post, like announcement channels, the message box is now disabled and says you don't have permission, instead of letting you type a message that would fail.
- **Uploads no longer stall before starting:** on slow connections (like Tor), an attachment could sit for a long time before any data was sent while the app waited on the server's upload size limit. That check now gives up after a few seconds, and the sending indicator shows upload progress.
- **Thread names keep their spacing:** extra spaces inside a thread name are no longer squashed into one.

## v1.15.11

🐛 **Fixed**

- **New threads show up right away:** the first reply in a thread you just started could vanish from the thread panel, and the thread's reply count and its entry in the Threads list didn't appear until you reloaded or someone else replied. Your first reply now shows immediately.

## v1.15.10

🐛 **Fixed**

- **Joined rooms no longer show up under Browse:** after 1.15.9, a room you'd just joined could appear both in your list and in the space's Browse rooms list. Browse now only shows rooms you're not in.

## v1.15.9

🐛 **Fixed**

- **Joined rooms and spaces show up right away:** on servers using sliding sync, a room or space you joined vanished from Browse but didn't appear in your list until a minute later or an app restart. It now appears immediately. The same applies to accepted invites and newly created rooms.

## v1.15.8

🐛 **Fixed**

- **Room and space settings load again:** 1.15.7's Permissions tab could get stuck on "Loading…" forever. Settings now fetch what they need directly, wherever you open them from, and show an error with a Retry button if that fails.
- **Saving access settings no longer changes things you didn't touch:** on servers using sliding sync, history visibility and guest access could show defaults before loading, and saving the tab could write those defaults back. The Access tab now waits for the real values.
- **Space menus only show admin options to admins:** "Space settings" and "Add room" showed for everyone in a space.

## v1.15.7

🐛 **Fixed**

- **Space and room permissions show their real values:** on servers using sliding sync, a space's (or an unopened room's) Permissions tab showed every level as 0. It now loads the real levels first.
- **Saving permissions can no longer wipe everyone's levels:** saving from that screen while the levels hadn't loaded could reset every user's power level, admins included. Changes are now always applied on top of the room's current permissions.

## v1.15.6

🐛 **Fixed**

- **Replies to stickers say what they're replying to:** a reply to a sticker, poll or untitled photo/video/file now shows "Sticker", "Poll", "Image" and so on in its quote, instead of "Original message unavailable".

## v1.15.5

🐛 **Fixed**

- **Thread unread dot clears once you've read it:** on servers using sliding sync, the threads button kept showing unread messages after you'd read them, until you reloaded. Opening the thread (or reading it on another device) now clears it.

## v1.15.4

🐛 **Fixed**

- **New threads show up right away:** after you start a thread, the "replies" chip under its first message now appears immediately instead of only after a refresh.

## v1.15.3

🐛 **Fixed**

- **Stickers as replies:** sending a sticker while you're replying to a message now sends it as a reply to that message, in threads too.

## v1.15.2

🐛 **Fixed**

- **Safer handover of encryption keys in the background (Android):** when Zam hands its keys over to the notification decryptor, it now waits until it has completely finished with them first, instead of a fixed half second. This closes a rare case where the two could both be writing at once.

## v1.15.1

🐛 **Fixed**

- **Encrypted notifications while the app is in the background (Android), properly this time:** 1.15.0's fix didn't work, because Zam's page can't run at all while the app is in the background. Now, about 10 seconds after you leave Zam, it hands its encryption keys over to the part that decrypts notifications, so they show the message. Coming back picks up where you left off, without reloading the app.

## v1.15.0

✨ **New**

- **Thread names:** the person who started a thread, or a moderator, can name it from the pencil button in the thread's header. The name shows in the thread header, the thread list and the "replies" chip under the first message. Other Matrix apps don't show thread names.
- **My threads:** the thread list has an All threads / My threads switch. My threads shows the threads you started or replied in.
- **Reply inside a thread:** Reply now works on messages in a thread, and tapping a quoted message scrolls to it.
- **Export and import room keys:** Settings → Security & Encryption can save your encryption keys to a passphrase-protected file and load one back. It's the same format Element uses, so key files move between the two.
- **Request to join from Explore rooms:** rooms that need an invite request now have a Request to join button instead of a greyed-out "Knock only".
- **Source code link:** Settings → About links to Zam on GitHub.

🐛 **Fixed**

- **Encrypted notifications while the app is in the background (Android):** after Zam had been in the background for more than about half a minute, notifications for encrypted messages only said who sent something. Zam now pauses syncing shortly after leaving the screen so it can answer notifications straight away. On a phone where that still isn't fast enough, Zam steps aside in the background instead, and reloads when you come back to it (your drafts are kept).
- **Thread scrolling:** "Load older replies" no longer jumps you back to the bottom, and new activity elsewhere no longer scrolls a thread you're reading.
- **Missing thread replies:** replies that couldn't be decrypted, and polls started in a thread, were left out of the thread. They now show, with the usual "unable to decrypt" placeholder where needed.
- **The first message of a thread:** the thread panel showed it as three lines of plain text. It now shows in full, with images, formatting and reactions.

## v1.14.2

✨ **New**

- **Notifications for all your accounts in the browser:** with web push on, notifications for the accounts you aren't using now show the sender and message, decrypted, like the active account's, and tapping one switches to that account. Open each account once after updating to turn this on for it.
- **Notifications for all your accounts on desktop:** while the app is open, your other accounts now notify too, within about 30 seconds. Tapping one switches to that account. This also covers browsers without web push.

## v1.14.1

✨ **New**

- **See when an account's notifications are switched off:** another app (such as Element's "Enable notifications for this account") can turn off every notification for an account, and Zam never showed it, so that account just went quiet. Settings → Notifications now warns when this is on, with a button to turn notifications back on, and Debug Info shows it too.

## v1.14.0

✨ **New**

- **Notifications for all your accounts (Android):** with several accounts signed in, notifications for the ones you aren't using now show the sender and message, decrypted, like the active account's. Tapping one switches to that account and opens the room, and Mark as read works from any account. Open each account once after updating to turn this on for it.

🐛 **Fixed**

- **Encrypted notifications on desktop:** with "Show all events" on, notifications for encrypted messages only said "🔒 Encrypted message". They now show the message.
- **Editing the same message twice:** a second `s/old/new/` on a message added a "* " to the start of it, and pressing ↑ to edit your last message did nothing after you had edited it once. Both now edit the message itself.

## v1.13.10

🐛 **Fixed**

- **Encrypted notifications when the app was closed (Android):** with the app swiped away, notifications for encrypted messages still only said who sent something. They now show the message whether or not the app is running.

✨ **New**

- **Gboard stickers and images (Android):** stickers, Emoji Kitchen combos and GIFs from the keyboard can now be sent from the message box. They're added as attachments, like a pasted image.
- **Edit your last message with `s/old/new/`:** sending `s/teh/the/` fixes your last message instead of sending a new one. Add `g` to replace every match or `i` to ignore case, e.g. `s/teh/the/gi`. Works in threads too.
- **Link preview rewriter:** a new built-in plugin that fetches link previews from a different address, e.g. a mirror of a site your homeserver can't reach. The link itself isn't changed. Add rules in its plugin settings.

## v1.13.9

🐛 **Fixed**

- **Invites you couldn't ignore with sliding sync:** clicking Ignore on an invite left it in the inbox forever. It now goes away, and stays gone after a reload.
- **DM invites named "Empty room" with sliding sync:** an invite to a DM showed as "Empty room (was ...)". It's now named after the person who invited you.
- **Left rooms coming back with sliding sync:** a room you left could reappear in the sidebar about 30 seconds later. It now stays gone.
- **Presence with sliding sync:** you showed as offline to others shortly after opening the app, and nobody else's online status showed up. Both now work like they do with sliding sync off.

## v1.13.8

🐛 **Fixed**

- **Encrypted messages unreadable with sliding sync:** with sliding sync on, most messages in encrypted rooms showed "Unable to decrypt" even though the keys were there, and reloading didn't help. They now decrypt like they do with sliding sync off.
- **Pinned messages in encrypted rooms:** pinned messages that weren't already loaded in the timeline showed as encrypted. They're now decrypted.
- **"Show all events" stuck on encrypted:** with the debug option on, messages that decrypted after loading kept showing as `m.room.encrypted` until you left the room.

✨ **New**

- **Why a message couldn't be decrypted:** with "Show all events" on, messages that fail to decrypt now show the reason, to help track down missing keys.

## v1.13.6

🐛 **Fixed**

- **"Set up recovery" could replace your existing recovery:** on accounts that already had a recovery key but weren't fully set up, the button could delete your key backup and show a new key that didn't actually work. It now only appears on accounts with no recovery at all.
- **Restoring history could leave a session unverified:** entering your recovery key restored message history before verifying the session, so a slow or failed restore left it unverified. The session is now verified first.
- **Messages from devices that aren't cross-signed couldn't be read:** "Exclude non-cross-signed devices" is now off by default, and turning it off unlocks messages it had already blocked without a reload.
- **Notifications could damage encryption keys:** decrypting a notification in the background while the app was opening could, rarely, leave both using the key store at once. They now never overlap, and a stuck background decrypt no longer holds the notification back.

## v1.13.5

🐛 **Fixed**

- **Encrypted messages in notifications:** notifications for encrypted messages only said who sent something. They now show the message, on Android and in the browser, even when the app isn't running.

## v1.13.4

✨ **New**

- **Encryption setup on matrix.org:** setting up or resetting recovery on servers that sign you in through an account page, like matrix.org, now works. Instead of asking for a password, Zam sends you to your account page to approve the change, then carries on.
- **Why a message can't be decrypted:** messages you can't read now say why, for example that the sender's device isn't verified, that their identity changed, or that the message was sent before this device signed in, instead of always saying the keys might be missing.

🐛 **Fixed**

- **"Content is not encrypted!" when setting up recovery:** accounts whose encryption had been reset before could never finish setting up recovery. They now can.
- **Names and avatars stuck on placeholders:** with sliding sync on, people who joined a room or changed their name or avatar could keep showing a raw user ID and default avatar. They now update.
- **Verification stalling on "Verifying…":** verifying someone while viewing a different room could lose a step and hang until it timed out. The verification's room now stays fully synced until it finishes.

## v1.13.3

🐛 **Fixed**

- **Images failing to load on Android:** opening the app could make every image load two or three times over, and some stayed broken. Images now load once, with your login, from the start.
- **Freezes on JPEG XL images:** showing a JPEG XL image where it has to be converted could freeze the app for a moment. The conversion now happens in the background.

## v1.13.2

🐛 **Fixed**

- **Messages disappearing after a notification tap:** opening the app from a notification could show the newest messages for a moment, then lose them. They now stay.
- **Stuck on "Reconnecting" on slow connections:** on a slow or weak connection, the app could keep reconnecting forever without catching up. It now gives slow responses more time to arrive, so it gets through and syncs.

## v1.13.1

✨ **New**

- **Notifications without Google (Android):** Zam can now deliver notifications through UnifiedPush, using a distributor app such as ntfy, instead of Firebase. This works on phones without Google Play services. Choose it under Settings → Notifications → Push service. Automatic uses Firebase when it's available, and otherwise the UnifiedPush distributor you have installed.
- **JPEG XL images:** JPEG XL images now display everywhere. The desktop app shows them natively, and elsewhere they're converted on the fly.

🐛 **Fixed**

- **Missing history in busy rooms:** in very active rooms, older messages could disappear after a sync gap, and scrolling up could stop early as if you'd reached the start of the room. History now stays intact and keeps loading.

## v1.13.0

✨ **New**

- **Calls between homeservers:** calls between people on different homeservers (say matrix.org and your own server) now work both ways. Before, whoever joined on the other server's call server could listen but not talk ("failed to publish track, insufficient permissions"). Each person now sends from their own homeserver's call server and listens on everyone else's. Everyone in the call needs this version or newer to hear each other.

🐛 **Fixed**

- **Incoming calls not ringing:** a call to you could stay invisible, with no ring, until you switched rooms and back, even in the room you had open. It now rings straight away.

## v1.12.11

🐛 **Fixed**

- **New messages missing after opening a notification (Android):** tapping a notification could show the room without the message you were notified about, or anything after it. Zam now waits for sync to catch up before jumping to the message.
- **Voice calls failing to start:** starting a call could fail with "fetchClientWellKnown is not a function". Settings also wrongly reported that your server had no call server.
- **Calls showing as "Call ended" right away:** a call you started could show as already ended in the chat and leave you looking like you weren't in it. Calls now show as ongoing until everyone leaves.

🔧 **Changed**

- **Ringing:** calls now ring using the newer call notification format, so calls from Element X and other current clients ring in Zam, including on Android with the app closed. Rings from older Zam versions still ring too, and a ring that arrives after the caller gave up no longer rings.

## v1.12.10

🔧 **Changed**

- **Electron 44:** the desktop app now runs on Electron 44. macOS 12 (Monterey) is no longer supported.
- **Flatpak permissions:** the Flatpak no longer needs read access to your whole home folder. Drag-and-drop now hands files over through the desktop portal instead.

## v1.12.9

🐛 **Fixed**

- **Stuck on "Reconnecting" (sliding sync):** an error while processing an update could stop syncing for good until the app was restarted. Zam now restarts syncing on its own.
- **Messages vanishing after opening a notification:** opening a room from a notification could show the newest messages and then drop them when sync caught up.

🔧 **Debug**

- **Sync log:** Settings → Debug Info now keeps a short sync log you can copy, to help track down connection problems.

## v1.12.8

🐛 **Fixed**

- **Drag-and-drop attachments in the Flatpak:** files dragged in from outside your Downloads folder now upload instead of silently failing.
- **Settings that didn't apply:** the taskbar flash option no longer shows in the browser or on Android, the MIDI "System" sound bank is only offered in the desktop app, and on Android the notification permission row now actually asks for permission instead of saying notifications aren't supported.
- **Classic blurple:** buttons, your own message bubbles and the light theme's accent use classic blurple again instead of Discord's newer, more purple shade.

## v1.12.7

🐛 **Fixed**

- **New messages not showing up:** after a brief network drop, or when coming back to the app (for example from a notification), new messages could take up to two minutes to appear. Zam now reconnects right away.
- **Messages out of order with sliding sync:** when several messages arrived in a room you weren't viewing, the ones in between could end up above older history instead of at the bottom.
- **™ ® ©:** `:tm:`, `:registered:` and `:copyright:` (and picking them from the emoji picker) now insert the plain symbols instead of the emoji versions, and the emoji versions sent from other apps show as plain symbols.

## v1.12.6

🐛 **Fixed**

- **Custom emoji when editing:** custom emoji typed into the edit box now show up as emoji instead of `:text:`, and emoji already in the message are kept.
- **Plugin sync:** pulling your plugin setup now also installs and turns on plugins from repos that you had on your other device, instead of only syncing their settings.
- **`:tm:` and other emoji names:** emoji names work like Discord. Typing `:tm:` turns into ™️ as soon as you type the closing colon, and autocomplete finds emoji by their short name.
- **DM pictures:** direct messages without their own picture now show the other person's avatar.
- **Window size and position:** the desktop app now remembers its size, position and whether it was maximised. On Wayland, the position is still chosen by your desktop.

## v1.12.5

✨ **New**

- **Flatpak:** Zam is now available as a Flatpak from its own repository. Install it from https://az4521.github.io/Zam/ (or with `flatpak install --user https://az4521.github.io/Zam/zam.flatpakref`), and it updates through `flatpak update`. A `.flatpak` file is also attached to each release.

## v1.12.4

🐛 **Fixed**

- **Editing image text on desktop:** the text on a sent image, video, or file could only be edited from the phone menu. The Edit button now shows up on desktop too, and swipe or double-tap to edit works on these messages.

✨ **Changed**

- **Edit in the mobile message bar:** on your own messages, Edit now sits in the quick-actions bar in place of Thread. Thread is still in the ⋯ menu.

## v1.12.3

🐛 **Fixed**

- **Can't edit the text on a sent image:** when you sent an image, video, or file with a message attached, the message text couldn't be edited afterwards. You can now edit it like any other message (and clearing it removes the text while keeping the attachment).

## v1.12.2

🐛 **Fixed**

- **Videos not playing in Tor Browser:** videos in the timeline failed to load in Tor Browser (and briefly after a hard reload) because they depended on a background helper that isn't available there. They now load directly and start playing while they download.

## v1.12.1

🐛 **Fixed**

- **Rooms disappearing when switching spaces:** switching to a space briefly hid its unjoined rooms and the contents of its sub-space categories until they loaded again. The last known list now shows straight away (also right after startup) and refreshes in the background.

## v1.12.0

✨ **New**

- **Calls work like phone calls on Android:** calls keep going with the app in the background or the screen off, and show an ongoing-call notification with Hang up. Calls are registered with Android's calling system, so a Bluetooth headset, your car or a watch can answer, decline and hang up, and the headset's mute button works.
- **Cellular calls put Matrix calls on hold:** answering a phone call mutes the Matrix call both ways instead of fighting over the microphone. Tap Resume in the call view when you're done.
- **Speaker button:** in a call on Android, switch between speaker and earpiece (or your headset). The screen turns off when you hold the phone to your ear, and turning on your camera moves the call to the speaker.
- **Ringing like a phone:** an incoming DM call rings until you answer or decline, wakes the screen and shows over the lock screen. On Android 14 and later, Settings → Voice & Audio offers to allow lock-screen calls if Android hasn't. Pressing a volume key silences the ring without dismissing the call.

🐛 **Fixed**

- **Only DMs ring:** calls in rooms and spaces no longer ring, on Android or with web push. They show a normal notification instead, matching the app.
- **Ringing setting on notifications:** with "Ring for incoming DM calls" turned off, a DM call now shows a quiet notification instead of ringing.
- **Calls answering themselves:** a DM call arriving on a locked phone could join the call without you pressing Accept. It now just rings.
- **Reply and Mark as read on Android 12+:** these notification buttons did nothing. Reply now opens the app and sends your message, and Mark as read works without opening the app, respecting private read receipts.
- **Repeated notification actions:** reopening the app from Recents could re-send a quick reply or re-join a call. Each action now runs only once.

## v1.11.0

✨ **New**

- **Sub-spaces as categories:** inside a space, its sub-spaces now appear as collapsible categories in the room list, nested like a tree, instead of separate spaces you had to switch into. Rooms you haven't joined show up in place with a Join button, and a collapsed category shows an unread dot. Joined sub-spaces no longer take up their own icon on the space bar.
- **Resizable room list:** on desktop, drag the edge of the room list to make it wider or narrower (or use the arrow keys on it; double-click resets). Long room names show in full on hover.
- **Instant room list on startup:** the room list from your last session is shown right away while the app syncs, with both regular and sliding sync, then quietly replaced with the live list. It is deleted when you sign out.
- **MIDI sound bank:** Settings → Messages & media → MIDI lets you choose which sound bank MIDI attachments play with: your system's (desktop), the included one, or your own SF2/SF3/DLS file.

🐛 **Fixed**

- **Reordering spaces:** dragging a space on the space bar sometimes dropped it one slot above where you let go, or sent it to the top, especially near the bottom of the list. It now lands where you drop it.

## v1.10.2

🐛 **Fixed**

- **Messages that looked failed but had sent:** if the app closed right after you sent a message, it could come back marked as failed even though it had been delivered, and when the real message loaded the whole room's chat log could stop showing with a duplicate key error. Delivered messages are now recognised and cleaned up, and a room can no longer be broken by a repeated message.
- **Opening a room from a notification:** tapping a notification could open the room frozen on the notified message, with newer messages never loading. The room now opens in its normal live view when it can, and otherwise keeps loading newer messages until it catches up.
- **Loading older messages:** scrolling to the top of a room sometimes did nothing, with no spinner, even though older messages existed. Failed loads now retry, and reaching the top always asks again.
- **Messages disappearing after switching rooms:** after the app reconnected or resumed while you were in another room, coming back could show only the newest messages with no way to scroll back. Older history loads again as you scroll up.

## v1.10.1

🐛 **Fixed**

- **Space and room emoji with sliding sync:** custom emoji and sticker packs from spaces and other rooms were missing from the picker while sliding sync was on, because only the open room's packs were loaded. Packs now load for every room.

## v1.10.0

✨ **New**

- **Native OAuth 2.0 / OIDC sign-in:** on homeservers that publish an OAuth API (Matrix Authentication Service, e.g. matrix.org), the sign-in form leads with "Continue" and signs you in on the server's own page, using the authorization-code flow with PKCE. Access tokens are short-lived and refresh in the background; the session survives restarts and account switching, and signing out revokes the tokens at the provider. Servers without it keep the password and single sign-on options, and so does a server that refuses to register Zam.
- **Account page link:** on an OAuth account, Settings → Account and Security & Sessions point to your provider's account page for the password, other sessions and deactivation, instead of the in-app forms that can't work there.
- **Single sign-on:** the sign-in form reads the server's login options and offers "Continue with {provider}" or "Continue with SSO" (OIDC, OAuth, SAML, CAS). Password fields are hidden on servers that don't accept passwords. It works on the web, in the desktop app and on Android.
- **Languages:** the whole interface is now translatable. English, French, German and Assyrian Neo-Aramaic (Suret) are included, with a language picker in Appearance settings. Right-to-left languages mirror the layout inside each panel. The translations are machine-drafted and need review by native speakers.
- **Sliding sync:** faster startup and room list on servers that support it, now on by default on the login form. Servers without it fall back to regular sync with a notice. Debug settings show the sync mode and progress.
- **MIDI attachments:** `.mid` files now play. On desktop they use your operating system's sound bank, otherwise a bundled General MIDI bank (Phoenix MT-32 by W.D. Tharinda Perera, credited under Settings → About → Credits), with a simple synth as a last resort.
- **Emote packs:** enable packs for all your rooms and manage them in Settings → Emotes. You can edit a pack's avatar and attribution, delete packs, and copy images into your own pack.
- **Typing indicators:** Settings → Privacy & Safety has a new option to stop sending your typing status.

🔒 **Security**

- Devices that aren't cross-signed are now excluded when encrypting, and you are alerted when someone's cross-signing identity changes, with actions to accept or withdraw. A toggle in Session settings turns the exclusion off for testing.
- Single sign-on: sign-in buttons stay disabled until the typed server address has been checked, and a forged or stale callback link can no longer cancel a real sign-in.

🎨 **Polish**

- Appearance: the layout toggles have their own heading.
- Image uploads now record their dimensions and size.

## v1.9.2

🎨 **Polish**

- Profiles and status: emoji in statuses, bios, pronouns and presence messages now show as the same emoji images as in chat, on the profile card and in the account menu.

## v1.9.1

✨ **New**

- Profile: the timezone picker is now two steps. Choose a region (Europe), then a city (London).

🐛 **Fixes**

- Account menu: setting a status now has a Back button, like the presence and account lists.
- Profile card: a status that this app also writes to your presence message no longer shows twice.

## v1.9.0

✨ **New**

- **Extended profile:** Settings → Account has a new "More about you" section with pronouns, status, bio, timezone, banner, links and username colour. It needs a server that supports extended profiles, and honours the server's rules about which fields you may set.
- **Username colour:** pick one colour for dark themes and one for light. Names in the chat use it, and it falls back to the normal colour when it would be hard to read. Settings → Appearance → Show name colours turns this off.
- **Other people's profiles:** the profile card now shows their banner, pronouns, status, bio, local time and links. A banned user's extra fields are hidden.
- **Call status:** your profile shows "In a call" while you are in a voice call, and other people's cards show how long they have been in one. Settings → Account → Show when I am in a call turns it off. A leftover from a crash is cleaned up on the next start.
- **Account menu redesign:** the menu above your name at the bottom left is now a profile card with your banner, avatar, status and presence. It has Edit Profile, a presence menu and Switch Accounts. Click the bubble beside your avatar to set a status, with an emoji picker.
- **Status in other clients:** your status is also written where Sable and Commet look for it (Commet's status field and your presence message), so it shows up there too.
- Debug: Settings → Debug shows your raw extended profile and presence message as the server returns them.

🐛 **Fixes**

- Presence: a status message you cleared no longer sticks around in the app until you reload.
- Presence: changing your presence (Online, Away, Invisible) no longer wipes your status message on servers that clear it.

## v1.8.5

🐛 **Fixes**

- Chat: ©, ® and ™ now show as normal text instead of black emoji images that were unreadable on the dark background.

## v1.8.4

🐛 **Fixes**

- Windows: the taskbar button shows the Zam icon even when an old or broken Start menu shortcut for the app exists. The app now tells Windows which icon to use instead of relying on that shortcut.

## v1.8.3

✨ **New**

- Desktop: a red dot appears at the top right of the tray icon while you have unread pings, like the browser tab icon.

🐛 **Fixes**

- Desktop: pings now show a system pop-up. Notifications are posted by the desktop app itself, and clicking one brings the window back and opens the room.
- Desktop: the taskbar icon no longer shows as blank in installed builds. The icon files are now unpacked so Windows can read them.

## v1.8.2

✨ **New**

- **Desktop alerts setting:** Settings → Notifications → Desktop alerts chooses which notifications show a pop-up and flash the taskbar: loud only, silent and loud (the default), or none. Silent notifications no longer make the system chime.
- Desktop: the taskbar button flashes (the dock icon bounces on macOS) when a notification or incoming call arrives while the window is in the background.

🎨 **Icons**

- Android: the notification icon is much bigger, filling the status bar slot instead of sitting in a padded box.
- Desktop: the app now has a proper taskbar icon on Windows, with hand-sized icons from 16 to 256 px so small sizes stay crisp everywhere.
- Desktop: the tray icon is the white logo with a black outline, so it shows on light and dark taskbars alike.

## v1.8.1

🔒 **Privacy & security**

- **Attachments you send into an encrypted room are now encrypted:** images, files, videos and voice messages. Encrypted videos, yours and other people's, play in the timeline and the media browser.
- **Plugins with auto-update off stay frozen:** an installed repo plugin is pinned to the exact commit you installed or updated it at, and a cleared cache refetches that same commit. A plugin can't install under the id of a built-in or another repo's plugin.
- Hardened message rendering: an emoji inside a link address can no longer break out of the link.
- Sharing into the web app accepts only same-origin share requests, and caps them at 20 files, 100 MB per file and 200 MB in total. The share sheet says when it dropped files.
- Desktop: the built-in file server handles malformed addresses safely, and links to local or private network addresses no longer open in your browser.

📲 **Sharing & notifications**

- **Share-sheet Send sends only what the sheet shows.** Your unsent draft, staged files and armed reply in that room stay where they were. If the send fails, the share is staged in the composer instead of lost.
- Notification Mark as read respects private read receipts, even with the app closed.
- A quick reply from a notification goes into the thread when the message was in a thread. A reply that fails to send comes back as a draft with an error, and a reply typed with the app closed is kept as a draft for next launch.
- A call ring notification no longer replaces or dismisses a message notification from the same room.

💬 **Messages**

- A failed delete shows an error and the message comes back, instead of vanishing until reload.
- Swiping sideways inside a wide code block scrolls it instead of starting a reply.
- Swiping your own image or file replies instead of trying to edit it.
- Links in your own message bubbles are readable, and the read-receipt button is easier to hit.
- Switching rooms is faster: a message builds its action bar only when you hover, focus or select it.
- Touch scrolling through messages is smoother, because message rows no longer hold up the scroll to check for a swipe.
- Plugins that rewrite your outgoing messages now also apply to thread replies and file captions.

🪟 **Menus & dialogs**

- Escape and the Android back button close only the top overlay: the read-receipt list, What's New, the screen-share quality menu, the who-reacted sheet, plugin popovers and the composer "+" menu now all behave the same way.
- The image and video viewer shows your place in a gallery, such as "2 of 5", and screen readers announce it as you step through.

📞 **Calls**

- Leaving a call while it is still connecting no longer shows an error.
- A call that fails to connect shows one error, not an extra "disconnected" message.
- Changing noise suppression or other mic settings keeps your chosen microphone.
- A failed mic or camera switch goes back to the previous device and tells you.
- Screen-share quality changes apply to the running share, and the lower-quality stream gets its own bitrate. The system-audio toggle says it applies to the next share.
- Kick and Ban from a call tile ask you to confirm first.
- Screen readers announce the status badges on call tiles.
- Joining a call without a usable microphone tells you why: access is blocked, no microphone is connected, or another app is using it.
- Leaving a call is faster, and a camera or screen-share failure that lands after you leave no longer shows an error.
- Voice & Video settings no longer create a new audio context on every call update while you are in a call.

⚙️ **Settings**

- The sidebar and room list no longer clip at large text sizes.
- Deleting a theme preset and removing a plugin ask you to confirm first.
- If a custom font can't be saved on this device, the app tells you.
- The tray settings no longer show on the web, and settings search announces how many results it found.
- In settings search, Escape clears what you typed before it closes settings, and Enter opens the first result.

🧰 **Maintenance**

- Dependency updates within their current versions. Known security advisories went from 22 to 4 low-severity ones.
- Release builds now run type checks, tests and a formatting check first.

## v1.7.4

✨ **New**

- The image viewer shows the file's name in the top-left corner, and hovering an image in chat shows it as a tooltip.

🐛 **Fixes**

- The settings sidebar (app and room settings) scrolls when its tabs don't fit.
- Custom emoji reactions, picker grids, member lists and other homeserver images now load in browsers without service workers, such as Tor Browser.

## v1.7.3

🐛 **Fixes**

- Downloading from the image viewer keeps the original filename instead of saving as "image".
- Downloads with no file extension get the right one added, so they open correctly.

## v1.7.2

🐛 **Fixes**

- Desktop: right-click "Save image as…" now saves the actual image (full size, with its filename) instead of a JSON error file.

## v1.7.1

✨ **New**

- **Rename attachments before sending:** tap a queued file in the composer to edit its filename, like Discord.
- **Right-click menu on desktop:** open or copy links, copy or save images, cut/copy/paste in the composer, and spelling suggestions.

🐛 **Fixes**

- Downloading images and files now works on Android; they save straight to your Downloads folder.
- Ctrl+Z / Ctrl+Y (and Ctrl+Shift+Z) undo and redo in the message box.
- Ctrl+E (emoji), Ctrl+G (GIFs) and Ctrl+S (stickers) open their pickers again, including from a thread's composer.
- The Home button is back to classic blurple.

## v1.7.0

✨ **Animations & UI**

- Subtle fades when you switch rooms and settings tabs, and desktop popovers scale-fade in. Everything respects reduce motion.

📞 **Calls & voice**

- **Device submenus in the call menu:** expandable Input/Output rows let you switch mic and speaker without leaving the menu.
- **Deafen shown on your own tile:** your roster row now carries the deafen icon.
- **Snappier mic meter:** the input level bar uses a fast-attack/slow-release envelope (no more symmetric smear), so it tracks your voice honestly.
- Picking "Default" mid-call now switches to the current system default mic.
- Screen share biases the encoder toward detail and maintaining resolution.
- Leaving a call briefly keeps a solo "Join" affordance (recently-left window) so you can hop back in.
- The screen-share quality popover closes when you stop sharing from the OS.

📲 **Share into Zam**

- Reworked receive flow: a full-screen preview with per-file rows, a caption field, a recent-rooms list, and one-step send. Nothing sends automatically.

⚙️ **Settings & appearance**

- Your **custom font now applies app-wide**, not just to messages.
- Settings tidy-up: link-preview media policy moved to Privacy & Safety, keep-sidebar and hold-to-open moved to Appearance/Messages, and search was reindexed for the new spots.

✨ **Polish & fixes**

- Reverted the in-app top-bar accent tint from 1.6.0.
- Display names drop the disambiguation/Matrix-ID suffix in default mode; per-member ID lines follow the "show Matrix IDs" toggle.
- Rightward row-swipe reliably opens the channel drawer instead of starting a reply.
- Arrow-key roving focus in the room notification options.

## v1.6.0

🖥️ **Screen sharing**

- **Quality picker in the share flow** — choose resolution (720p–4K), FPS (15/30/60) and system audio right where you start a share, and change quality mid-share from your own tile. Your last pick is remembered; the old Settings section is gone.
- **Quality actually applies now** — the chosen resolution/FPS drives the published stream. Previously the stream was always down-encoded to a conservative default no matter what you picked.

⚙️ **Settings overhaul**

- **Grouped settings** — Discord-style sections: **Account** (Account · Security & Sessions · Privacy & Safety), **App** (Appearance · Messages & Media · Notifications · Voice & Video · Emotes), **Advanced** (General · Plugins · Server · About · Debug).
- **Settings search** — type to find any setting; it jumps to and highlights the match.
- **Custom font** — upload your own font (.woff2/.ttf/.otf, one slot, stays on this device) and use it for messages.
- **App-wide text size** — the text-size slider now scales the whole app, not just messages, with a Reset button.
- **Per-room notifications moved home** — set a room's (or a space's, applied to all its rooms) notification level in its own Room Settings. The per-room list in global Settings and the Room Order section are gone (reorder lives in the room list).

📞 **Calls**

- **Call member menu** — switch your mic/speaker mid-call from your own menu, hide someone's video just for you, or mention them in chat. The kick button now says what it does ("Kick … from room").
- **Tile status & animations** — tiles show mute/deafen, local-mute and multi-device badges, and animate in/out on join/leave (respects reduce motion).
- **No more Join flash** — leaving a call alone no longer flashes a bogus "Join Call" button.
- **Device selection honored** — voice/video now uses the exact mic and camera you picked in Settings.
- **"Join calls" permission row** — control who can join calls from room Permissions.

📲 **Share into Zam**

- Zam now appears in the Android share sheet and as a PWA share target. Share text, links or images from any app, pick a room, and review before sending — nothing sends automatically.

✨ **Polish & fixes**

- **What's New** — a one-time popup after updates, plus release notes in Settings → About.
- The image lightbox pages through a burst of image uploads with arrows (and still pages inline images).
- Subtle open animations for dialogs, sheets and the lightbox — all respect reduce motion.
- The top navbar is tinted with your theme's accent color.
- Media device dropdowns are sorted alphabetically.
- Fixes: context menu reopens on a second right-click, participant-menu Profile works (+ volume %), read receipts no longer overlap right-aligned bubbles, reselecting the Plugins tab returns to the plugin list.

## v1.5.1

**Mobile & touch**

- **Swipe to reply / edit** — swipe a message left to reply; swipe your own message further to edit. The button morphs from a reply arrow to a pencil as you go.

**Fixes & platform**

- **Samsung One UI keyboard** — word suggestions work again in the composer.
- **Desktop: minimise-to-tray toggle** — a setting to choose whether the X closes to the tray (default) or quits Zam.

## v1.5.0

🧩 **Plugins (new!)**

- Zam now has a full plugin system. Install plugins from GitHub repos or use the built-ins — all from **Settings → Plugins**. Each plugin has its own settings, and you can optionally sync your enabled plugins + settings across your devices.
- Built-ins: fun slash commands (`/shrug`, `/tableflip`, `/me` …), double-tap-to-reply, a text replacer, and the GIF & sticker pickers.
- Plugins can add slash commands, composer buttons, message actions, custom link embeds, side panels, and keyboard shortcuts — through a documented `zam` API.

🎨 **Appearance**

- **Message text size & font** — set your size and pick a bundled font (Inter, or the high-legibility Atkinson Hyperlegible). Per-device.
- **Right-aligned own messages** — opt into an iMessage/WhatsApp-style layout where your messages sit in a coloured bubble on the right. Off by default; the bubble colour follows your theme.
- A dedicated **Theme** settings tab.

📱 **Mobile & touch**

- **Hold-to-open** the message menu — switch between tap and long-press.
- A **⋯ overflow menu** for the less-used message actions.

🔔 **Notifications**

- Tapping a notification now **jumps to the exact message**, not just the room.
- **Quick-reply and mark-as-read** straight from a notification (web + Android).
- Launching from a notification opens the right room/message even on a **cold start**.
- Unanswered **call rings auto-dismiss** instead of lingering.

🖼️ **Media**

- **Page through a message's images** in the lightbox (arrows / arrow keys).
- **Instagram thumbnails are clickable** now — tap to open the reel.

🧰 **Other**

- **Room / Space ID** field with a copy button in Settings → General.
- A **"+" on the space rail** to create a space; fixed the empty room-header menu.

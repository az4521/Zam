# Self-hosting Zam

Zam's web client is a folder of static files. Serve it from your own domain (for
example `chat.example.org`, next to your homeserver) and point it at your own
homeserver and push gateway with a `config.json`, without rebuilding. The
desktop, Android and iOS apps are not affected by any of this: they ship their
own copy of the client and keep the official settings. (If you build an app
yourself, `VITE_DEFAULT_HOMESERVER` at build time sets its sign-in default.)

There are two ways to run it:

- [Docker](#docker): an nginx image with the right headers, configured by a
  mounted file or environment variables.
- [Static files](#static-files): copy a build into any web server.

Either way, settings go in [`config.json`](#configjson-reference). Every key is
optional; a missing file or key keeps the built-in default (the official
deployment ships no `config.json`).

## Docker

Images are published to GitHub Container Registry for every release, for
`linux/amd64` and `linux/arm64`:

```bash
docker run -d --name zam -p 8080:8080 \
  -e ZAM_DEFAULT_HOMESERVER=https://matrix.example.org \
  ghcr.io/az4521/zam:latest
```

Pin a version (`ghcr.io/az4521/zam:1.68.11`) if you want to update on your own
schedule. The container listens on port 8080 as an unprivileged user; put it
behind your reverse proxy with HTTPS (service workers, web push and calls need a
secure origin).

### Configuring the container

Pick one:

1. **Environment variables.** On start the container writes `config.json` from
   these (unset ones are left out):

    | Variable                        | `config.json` key                                                                         |
    | ------------------------------- | ----------------------------------------------------------------------------------------- |
    | `ZAM_DEFAULT_HOMESERVER`        | `default_homeserver`                                                                      |
    | `ZAM_DISABLE_CUSTOM_HOMESERVER` | `disable_custom_homeserver` (`true`/`false`)                                              |
    | `ZAM_DISABLE_REGISTRATION`      | `disable_registration` (`true`/`false`)                                                   |
    | `ZAM_DISABLE_FEDERATION`        | `disable_federation` (`true`/`false`)                                                     |
    | `ZAM_PUSH_GATEWAY_URL`          | `push_gateway_url`                                                                        |
    | `ZAM_WEBPUSH_VAPID_PUBLIC_KEY`  | `webpush_vapid_public_key` (set it empty to turn off)                                     |
    | `ZAM_WEBPUSH_APP_ID`            | `webpush_app_id`                                                                          |
    | `ZAM_UPDATE_CHECK`              | `update_check` (`true`/`false`)                                                           |
    | `ZAM_KLIPY_API_KEY`             | `klipy_api_key`                                                                           |
    | `ZAM_TENOR_API_KEY`             | `tenor_api_key` (empty turns Tenor off)                                                   |
    | `ZAM_TELEGRAM_PROXY_URL`        | `telegram_proxy_url`                                                                      |
    | `ZAM_DISCORD_REFRESH_URL`       | `discord_refresh_url`                                                                     |
    | `ZAM_SERVICE_KEY`               | `service_key`                                                                             |
    | `ZAM_APPEARANCE`                | `appearance` (a JSON object, see [Appearance](#appearance))                               |
    | `ZAM_DEFAULT_SETTINGS`          | `default_settings` (a JSON object, see [Other default settings](#other-default-settings)) |
    | `ZAM_HOME_LINKS`                | `home_links` (a JSON array, see [Home page links](#home-page-links))                      |
    | `ZAM_CONFIG_JSON`               | the whole file as one JSON string (overrides the rest)                                    |

2. **A mounted file.** Mount it read-only and the variables are ignored:

    ```bash
    docker run -d -p 8080:8080 \
      -v "$PWD/config.json:/usr/share/nginx/html/config.json:ro" \
      ghcr.io/az4521/zam:latest
    ```

Docker Compose:

```yaml
services:
    zam:
        image: ghcr.io/az4521/zam:latest
        restart: unless-stopped
        ports:
            - "127.0.0.1:8080:8080"
        environment:
            ZAM_DEFAULT_HOMESERVER: https://matrix.example.org
            ZAM_PUSH_GATEWAY_URL: https://push.example.org/_matrix/push/v1/notify
            ZAM_WEBPUSH_VAPID_PUBLIC_KEY: BPx...your-public-key
            ZAM_WEBPUSH_APP_ID: org.example.zam.webpush
            ZAM_UPDATE_CHECK: "false"
```

### Building the image yourself

From a checkout of this repository:

```bash
docker build -t zam .                      # builds the app from source, then the image
docker build --target prebuilt -t zam .    # packages an existing build/ (npm run build)
```

### Updating

Pull the new tag and recreate the container. Open tabs pick the new build up on
their next reload (the image serves `sw.js`, `index.html`, `version.json` and
`config.json` with `Cache-Control: no-cache`, and the content-hashed files under
`/_app/immutable/` as immutable).

## Static files

Build it (Node 22), with the official deployment's helper services off (see
[Other services](#other-services)):

```bash
npm ci
VITE_TG_PROXY_URL=off VITE_DISCORD_REFRESH_URL=off npm run build   # output in build/
```

or copy it out of the release image:

```bash
docker create --name zam-files ghcr.io/az4521/zam:latest
docker cp zam-files:/usr/share/nginx/html ./zam-web
docker rm zam-files
```

Copy `build/` to your web root and put a `config.json` next to `index.html`.
Your server needs to:

- fall back to `index.html` for unknown paths (`try_files $uri $uri/ /index.html;`
  in nginx);
- serve `.wasm` as `application/wasm`;
- not cache `sw.js`, `index.html`, `_app/version.json` and `config.json` (send
  `Cache-Control: no-cache`), or browsers keep running an old build.

[`docker/nginx.conf`](docker/nginx.conf) is a complete nginx server block you
can copy.

Keep `config.json` out of `static/` if you build from source: it belongs to the
deployment, not the build.

### Content Security Policy

The build carries its CSP in a `<meta>` tag in `index.html` (see
`svelte.config.js`). `connect-src`, `img-src`, `media-src` and `frame-src` are
already open to any host, so your homeserver, push gateway, LiveKit server and
media hosts are allowed without changes. If your server adds its own
`Content-Security-Policy` header, both policies apply, so make sure yours is no
stricter than the meta tag (or leave the header off).

## `config.json` reference

```json
{
    "default_homeserver": "https://matrix.example.org",
    "disable_custom_homeserver": false,
    "disable_registration": false,
    "disable_federation": false,
    "push_gateway_url": "https://push.example.org/_matrix/push/v1/notify",
    "webpush_vapid_public_key": "BPx...your-public-key",
    "webpush_app_id": "org.example.zam.webpush",
    "update_check": false,
    "klipy_api_key": "your-klipy-key",
    "telegram_proxy_url": "https://chat.example.org/tg",
    "discord_refresh_url": "off",
    "service_key": "your-shared-key"
}
```

| Key                         | Type             | Default                                                                   | What it does                                                                                                                                                                                               |
| --------------------------- | ---------------- | ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `default_homeserver`        | URL              | `https://matrix.org`                                                      | Homeserver pre-filled on the sign-in screen. A server name with `.well-known` delegation works.                                                                                                            |
| `disable_custom_homeserver` | boolean          | `false`                                                                   | Removes the homeserver field from sign-in, which then always uses `default_homeserver`. A convenience for your users, not a security control: anyone can still use any Matrix client.                      |
| `disable_registration`      | boolean          | `false`                                                                   | Removes the "Register" link from sign-in, for a server where you create the accounts. It only hides the link: turn registration off on the homeserver itself.                                              |
| `disable_federation`        | boolean          | `false`                                                                   | For a server that doesn't federate: hides the server field in Explore rooms and the server rules in room settings and room info. It only hides them: turn federation off on the homeserver itself.         |
| `push_gateway_url`          | URL              | `https://sygnal.crafty.moe/_matrix/push/v1/notify`                        | Notify endpoint of the Sygnal gateway that browser (web push) pushers are registered against. See [Push](#push-notifications).                                                                             |
| `webpush_vapid_public_key`  | string           | the official deployment's key                                             | VAPID public key matching your Sygnal `webpush` app. `""` or `null` turns web push off. Changing it makes browsers resubscribe on their next start.                                                        |
| `webpush_app_id`            | string           | `moe.crafty.matrix.webpush`                                               | `app_id` of the Sygnal `webpush` app.                                                                                                                                                                      |
| `update_check`              | boolean          | `true`                                                                    | Whether the web client compares itself with the latest GitHub release and offers a reload. Set `false` if you update on your own schedule, or users are told about releases your server does not have yet. |
| `klipy_api_key`             | string           | KLIPY's public `web` key                                                  | Your own [KLIPY](https://partner.klipy.com) key for the GIF picker (memes and clips need one).                                                                                                             |
| `tenor_api_key`             | string or `null` | tenor.com's own web key                                                   | Key for Tenor in the GIF picker. `null` takes the KLIPY / Tenor switch away. Google closed this API to other apps in 2026, so it can stop working at any time.                                             |
| `telegram_proxy_url`        | URL or `"off"`   | off in the Docker image and in builds with `VITE_TG_PROXY_URL=off`        | Your own Telegram sticker proxy for the sticker pack importer ([docs/telegram-proxy.md](docs/telegram-proxy.md)). Off, users paste their own bot token.                                                    |
| `discord_refresh_url`       | URL or `"off"`   | off in the Docker image and in builds with `VITE_DISCORD_REFRESH_URL=off` | Your own Discord link refresh service (`services/discord-refresh-proxy`) for the desktop app's Discord favourites import. Off, users can enter their own in Settings.                                      |
| `service_key`               | string           | none                                                                      | Shared key sent to the two services above. The official deployment's key is never sent to a service set here.                                                                                              |
| `appearance`                | object           | none                                                                      | Default theme and appearance settings, see [Appearance](#appearance).                                                                                                                                      |
| `default_settings`          | object           | none                                                                      | Defaults for other settings, see [Other default settings](#other-default-settings).                                                                                                                        |
| `home_links`                | array            | none                                                                      | Links shown on the home page, see [Home page links](#home-page-links).                                                                                                                                     |

Invalid values are ignored (that key keeps its default) rather than breaking the
client.

### Appearance

`appearance` sets what users see until they choose something else in Settings >
Appearance. Their own choice always wins, on every device their settings sync
to, and changing a default later only affects users who never touched that
setting.

```json
{
    "appearance": {
        "theme": "light",
        "bubble_all_messages": true,
        "right_align_own_messages": true,
        "room_list_style": "classic"
    }
}
```

| Key                        | Values                                                     | Without it             |
| -------------------------- | ---------------------------------------------------------- | ---------------------- |
| `theme`                    | `"dark"`, `"light"`, `"amoled"` or a `zam-theme:` code     | `"dark"`               |
| `language`                 | a language code such as `"de"`                             | the browser's language |
| `right_align_own_messages` | `true`/`false`                                             | `false`                |
| `bubble_all_messages`      | `true`/`false`                                             | `false`                |
| `floating_message_box`     | `true`/`false`                                             | `false`                |
| `highlight_mentions`       | `true`/`false`                                             | `true`                 |
| `show_name_colors`         | `true`/`false`                                             | `true`                 |
| `keep_room_list_open`      | `true`/`false`                                             | `false`                |
| `room_list_style`          | `"channels"`, `"classic"` or `"classic-names"`             | `"channels"`           |
| `room_picture_size`        | `"large"`, `"medium"` or `"small"`, for the classic styles | `"large"`              |
| `split_home_dms`           | `true`/`false`                                             | `false`                |
| `hide_empty_home`          | `true`/`false`                                             | `false`                |
| `home_shows_all_rooms`     | `true`/`false`                                             | `false`                |
| `open_overview_on_click`   | `true`/`false`                                             | `false`                |
| `interface_scale`          | percent, 75 to 150                                         | `100`                  |
| `message_text_scale`       | percent, 80 to 200                                         | `100`                  |
| `message_font`             | `"system"`, `"inter"` or `"atkinson"`                      | `"system"`             |
| `time_format`              | `"12h"` or `"24h"`                                         | `"12h"`                |
| `date_format`              | `"default"`, `"iso"`, `"dmy"`, `"mdy"` or `"custom"`       | `"default"`            |
| `custom_date_pattern`      | a pattern such as `"d MMM yyyy"`, for `"custom"`           | `"yyyy-MM-dd"`         |
| `always_absolute_dates`    | `true`/`false`                                             | `false`                |
| `reduce_motion`            | `true`/`false`                                             | `false`                |

To use your own theme, make it in Settings > Appearance, press Copy next to the
theme code and paste the code as `theme`. It is listed first in the theme list,
read-only, as "Default" plus its name. A theme font is loaded from the
homeserver it was uploaded to, through the user's own.

### Other default settings

`default_settings` does the same for other on/off settings:

```json
{
    "default_settings": {
        "hide_emoji_codes": true,
        "show_join_events": false
    }
}
```

| Key                         | Setting                                        | Without it |
| --------------------------- | ---------------------------------------------- | ---------- |
| `show_matrix_ids`           | Show Matrix IDs                                | `false`    |
| `show_read_receipt_avatars` | Read receipt avatars                           | `true`     |
| `show_join_events`          | Show join events                               | `true`     |
| `hide_read_only_joins`      | Hide joins from people who can't send messages | `true`     |
| `show_leave_events`         | Show leave events                              | `false`    |
| `hold_to_open_message_menu` | Hold to open message menu                      | `false`    |
| `ping_on_reply`             | Ping on reply                                  | `true`     |
| `check_spelling`            | Check spelling                                 | `true`     |
| `hide_emoji_codes`          | Hide emoji codes                               | `false`    |
| `hide_recent_emoji`         | Hide recently used emoji section               | `false`    |
| `link_previews`             | Link previews                                  | `true`     |
| `send_link_previews`        | Attach link previews to messages I send        | `true`     |
| `autoplay_gif_videos`       | Autoplay GIF videos                            | `true`     |
| `pause_videos_off_screen`   | Pause videos off-screen                        | `true`     |
| `fit_images_to_screen`      | Fit images to the screen                       | `true`     |
| `send_gifs_as_videos`       | Send GIFs as GIF videos                        | `false`    |
| `randomize_file_names`      | Randomize file names                           | `false`    |
| `hide_muted_unread`         | Hide unread dots for muted rooms               | `false`    |
| `private_read_receipts`     | Private read receipts                          | `false`    |
| `send_typing_indicators`    | Send typing indicators                         | `true`     |
| `hide_notification_text`    | Hide message text in notifications             | `false`    |
| `call_sounds`               | Play call sounds                               | `true`     |
| `others_join_sounds`        | Play others' join sounds                       | `true`     |
| `ring_for_dm_calls`         | Ring for incoming DM calls                     | `true`     |

Settings that are on to protect people, such as encrypting new direct messages and
removing the location from photos, have no key here.

### Home page links

`home_links` adds a Links section to the home page (shown when no room is open),
for your website, webmail or anything else you host:

```json
{
    "home_links": [
        { "name": "Website", "url": "https://example.org", "icon": "🌐" },
        { "name": "Mail", "url": "https://mail.example.org", "icon": "✉️" }
    ]
}
```

`url` must be a full `http://` or `https://` address. `icon` is an emoji and can
be left out. Up to 24 links are shown, in the order given, and they open in a
new tab.

### When changes apply

The client fetches `config.json` at start. The first visit waits for it; after
that the last copy applies immediately and a fresh one is fetched in the
background, so an edit takes effect on the second reload. Offline starts use the
last copy.

## Plugins

Plugins in the `plugins` folder next to `index.html` are installed and turned on
for everyone who uses your copy of Zam in a browser. Drop them in as folders or
as `.zip` files, in any mix:

```
plugins/
    com.zam.dice/          a folder with a manifest.json in it
        manifest.json
        main.js
    another-plugin.zip     the same thing, zipped
```

You can take ready-made ones from the `plugins/` folder of a plugin repository
such as [zam-plugins](https://github.com/az4521/zam-plugins/tree/main/plugins).

**Docker:** mount a folder. That is all; there is nothing to restart when you
change what is in it.

```bash
docker run -d -p 8080:8080 \
  -v "$PWD/plugins:/usr/share/nginx/html/plugins:ro" \
  ghcr.io/az4521/zam:latest
```

The files must be readable by the container's unprivileged user
(`chmod -R a+rX plugins` if in doubt).

**Static files:** make a `plugins` folder in your web root, and keep it when you
copy a new build over. Zam finds the plugins through the server's directory
listing, so turn that on for this one folder:

- nginx: copy the `location /plugins/` block from
  [`docker/nginx.conf`](docker/nginx.conf).
- Caddy: `file_server /plugins/* browse`.
- Apache: `Options +Indexes` for the folder.

If you can't, list the names yourself in `plugins/index.json`:

```json
["com.zam.dice", "another-plugin.zip"]
```

How it behaves:

- Zam checks the folder each time it is opened, after sign-in. New plugins are
  installed, changed files are updated and removed plugins disappear.
- Users see these plugins in Settings > Plugins as "Installed by this server".
  They can turn one off, and it stays off, but they can't remove it.
- If a user already installed the same plugin themselves, their copy is used.
- A plugin that can't be read is skipped, and the reason is written to the
  browser console. A version that worked before stays in use.
- Plugins run with full access to the app and the user's account, so only add
  ones you trust. The folder and its listing are public, like the rest of the
  site.
- The desktop and mobile apps don't read this folder. Parts of a plugin that need
  the desktop app (native code, raw sockets) don't work in a browser.

## Push notifications

Browser and installed-PWA notifications use the Web Push API through a
[Sygnal](https://github.com/element-hq/sygnal) push gateway. Ours is
[Zygnal](https://github.com/az4521/Zygnal), Sygnal plus what Zam adds to it. By default a
self-hosted client registers its pushers with the official gateway
(`sygnal.crafty.moe`), which works, but routes your users' push through a third
party (it sees event and room ids, not message content). If your homeserver can send
Web Push itself (MSC4174, in tuwunel and as an experiment in continuwuity),
clients with all their accounts on it use that instead and the gateway sees
nothing. To run your own gateway:

1. Generate a VAPID key pair:

    ```bash
    npx web-push generate-vapid-keys
    node scripts/gen-vapid.mjs <private-key>   # writes vapid_private_key.pem
    ```

2. Add a `webpush` app to your Sygnal `sygnal.yaml`. The app id must match
   `webpush_app_id`:

    ```yaml
    apps:
        org.example.zam.webpush:
            type: webpush
            vapid_private_key: /etc/sygnal/vapid_private_key.pem
            vapid_contact_email: admin@example.org
    ```

    Stock Sygnal is enough for browsers. With the `type` from
    [Zygnal's `zam/` folder](https://github.com/az4521/Zygnal/tree/main/zam#web-push-pushkin),
    messages also wake sleeping Android phones, and any UnifiedPush server can be
    allowed safely.

3. Expose Sygnal over HTTPS and set `push_gateway_url` to
   `https://<sygnal host>/_matrix/push/v1/notify`, `webpush_vapid_public_key` to
   the public key and `webpush_app_id` to the app id.

Your homeserver must be able to reach the gateway URL (it sends the pushes, not
the browser). Users get a pusher the next time they open the client with
notifications allowed. Settings > Debug Info shows the web push state and the
gateway the homeserver actually uses.

The Android app's FCM push needs the app's own Firebase project, so it always
uses the official gateway; it is not affected by `config.json`.
[ANDROID_PUSH_SETUP.md](ANDROID_PUSH_SETUP.md) covers building it with your own.

## Other services

None of these are needed to chat:

- **Calls** use the LiveKit SFU your homeserver advertises in its
  `.well-known` (`org.matrix.msc4143.rtc_foci`). Nothing to set in Zam.
- **GIF search** calls KLIPY and Tenor directly from the browser
  (`klipy_api_key`, `tenor_api_key`).
- **Telegram sticker import and Discord favourites import** can use helper
  services. The official deployment's ones need its private key, so a
  self-hosted client must not use them: the Docker image is built with both
  off. If you build yourself, build with `VITE_TG_PROXY_URL=off
VITE_DISCORD_REFRESH_URL=off`, or set `telegram_proxy_url` and
  `discord_refresh_url` to `"off"` (or to your own services) in `config.json`.
  With them off, users paste their own Telegram bot token or Discord refresh
  service in Settings.
- **Update checks and What's New** read this repository's GitHub releases
  (`update_check`).

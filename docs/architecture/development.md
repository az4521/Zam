# Development

## Security

- **Untrusted HTML must be sanitized.** Other users' `formatted_body` and reaction keys are
  rendered with `{@html}`; route everything through `sanitizeMatrixHtml()` (DOMPurify with a Matrix
  allowlist) and never `{@html}` a raw reaction key. The plain-text path is safe only because it
  escapes before converting — keep that invariant.
- An SVG from anyone else (or from the user's disk) must never cause a network request. Wrap it with
  `safeMediaBlob()` / `previewBlobOf()` before `createObjectURL`; `utils/svgSanitize.ts` writes back only
  `#id` links and embedded data. Extend it by allowing a form it can prove safe, never by blocking one.
- **Large SVGs** (an animation embedded as base64) block the main thread both when cleaned and when the
  browser parses them, which it does again for every new URL. A remounted row must reuse the URL
  (`svgBlobsCache` in `mediaAuth.svelte.ts`, `decryptedBlobs`), and `utils/parsedSvgCache.ts` keeps the
  last few parsed.
- **A production-only CSP** (`svelte.config.js`) is the backstop. The load-bearing directive is
  `script-src` without `unsafe-inline`. It is applied at build time only, so a dev-server test
  proves nothing about it.
- Never interpolate remote event content into a style string.

## Testing

Vitest under jsdom, with the Svelte plugin loaded so `.svelte.ts` rune stores compile — which means
**stores are unit-testable**, not just plain utils. Tests are colocated as `<name>.test.ts` next to
the module.

The house rule is visible in the ratio: `src/lib/utils/` is overwhelmingly pure modules each with
its own test file, and there are **no component tests at all**. **Extract the logic out of
components and `client.ts` into a pure util, TDD it there, and verify the SDK/UI wiring live.** A
consequence worth naming: component _wiring_ is unproven by the suite, so a mutation to a `.svelte`
file can leave every test green.

## Build and deploy

- `npm run dev` — Vite dev server. `npm run dev:https` serves over HTTPS on 5443, which is what
  service-worker and web-push work needs.
- `npm run build` — static output in `build/`. Deploy anywhere; SPA fallback is **`index.html`**
  (e.g. nginx `try_files $uri $uri/ /index.html;`). This is also the only place the CSP is applied.
- Runtime deployment settings: the web build fetches `/config.json` in the client `init` hook
  (`src/hooks.client.ts`, `src/lib/runtimeConfig.ts`; cached copy first, refreshed in the
  background), before any route module is imported. Getters in `config.ts`, `webPush.ts`,
  `klipy.ts` and `update.ts` prefer it over the build-time defaults. Its `appearance` object
  (`appearanceDefaults.ts`), and `default_settings` (`settingDefaults.ts`) for other on/off settings,
  supply `settings.svelte.ts` with fallbacks for settings nobody has
  stored; `customizationSnapshot()` leaves those out so they never sync as the user's choice. `home_links` (`homeLinks.ts`) are shown by `HomeLandingPanel`. Electron/Capacitor never read it. `Dockerfile` + `docker/` package the build with
  nginx; the release workflow's `docker` job pushes it to GHCR. See [SELF_HOSTING.md](../../SELF_HOSTING.md).
- `npm run check` — svelte-check. `npm run test` — Vitest, run-once. `npm run format` — Prettier.
- `npm run lint` — `prettier --check .` (no ESLint). It must pass. `.prettierignore` excludes the
  local, untracked dirs.
- CI (`.github/workflows/release.yml`): a `verify` job runs `check`, `test` and `lint`; the Android
  and desktop build jobs need it to pass.
- Android: `npx cap sync android`, then build in Android Studio (`webDir` → `build/`).
- iOS: `npx cap sync ios`, then open `ios/App/App.xcodeproj` in Xcode (see [iOS](platforms.md#ios-ios)).
- Desktop: `npm run electron:build` (electron-builder).

## Conventions

1. **Add SDK capabilities as thin wrappers in `client.ts`.** Components import SDK _types_ only.
   Crypto goes in `crypto.ts`.
2. **Subscribe via the `on*` helpers** and always call the returned unsubscribe in teardown.
3. **When an SDK object mutates in place, bump a tick** and read it inside the relevant `$derived`.
4. **Re-check ownership after every await** in long-lived async work — the captured client
   reference for SDK work, a destroyed flag or a generation counter for component-scoped work
   (media capture especially).
5. **New popups/panels go through the slot system** and render from the slot — no ad-hoc `showX`
   booleans. Pass a `close` that resets your local data, and release with the `*IfOwner` helpers.
6. **New global keyboard shortcuts go in `onWindowKeydown`** in `AppShell.svelte`, not in
   components.
7. **Overlays that could be clipped use `<Portal>`**; desktop popovers use the local `positionMenu`
   action (currently duplicated in the three context-menu components); touch context menus render
   as bottom sheets.
8. **Never call an SDK send/receipt function unguarded inside a tracked `$effect`.** They
   synchronously synthesize local echo and fire app-level listeners, so listener reads become the
   effect's dependencies while listener writes retrigger it — `effect_update_depth_exceeded`, which
   freezes the whole component. Wrap in `untrack()` _and_ make the call idempotent.
9. **Failures must surface.** Optimistic UI updates roll back on rejection, and the error goes to
   the toast store. Never let a rejected write leave the UI claiming success.
10. **Extract pure logic to `utils/` with a test**; keep components about rendering.
11. **Text that names the browser needs a second version.** Add a `<key>.app` string and look it up
    with `tForPlatform`; the Android, iOS and desktop apps show that one.
12. **Svelte 5 only** — `$state`/`$derived`/`$effect`, no `svelte/store`. `{@const}` must be an
    immediate child of a block, not of a plain element.
13. **The timeline is a plain chronological flex column** — DOM order is visual order. Do not
    reintroduce `flex-col-reverse`; it breaks cross-message text selection.
14. **Plugins extend, never gate.** New optional or compose-side behaviour can be a plugin, but
    never gate the _rendering_ of any inbound event or msgtype behind one — Zam displays everything
    with zero plugins installed. Plugins call the `zam` host API only; only `hostApi.ts` and
    `pluginBoot.ts` reach `client.ts`, and any plugin HTML the host renders goes through
    `sanitizeMatrixHtml`. See [Plugin system](plugins.md).

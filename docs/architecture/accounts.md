# Accounts and sign-in

## Sign-in (`matrix/oauth.ts`, `matrix/sso.ts`, `LoginView.svelte`)

Three ways in, chosen by what the typed homeserver offers (`getLoginOptions` in `client.ts`):

- **Native OAuth 2.0 / OIDC** (MSC3861, the spec's OAuth API), when `/_matrix/client/v1/auth_metadata`
  validates. `oauth.ts` discovers the provider, registers Zam once per (homeserver, redirect URI)
  and caches the client id, then runs authorization-code + PKCE through the SDK's `OAuth2` class.
  `loginWithOAuthCode` exchanges the code, asks `/whoami` who it is, and builds the client with
  `oauthClientId` + `refreshToken` + `onTokenRefresh`, so **the SDK refreshes on M_UNKNOWN_TOKEN
  and revokes both tokens on `logout`** — the app does not implement either. A refresh the provider
  rejects surfaces as the ordinary `SessionLoggedOut` → `handleSessionExpired` path.
- **Legacy SSO** (`sso.ts`): `m.login.sso` redirect, then `m.login.token`. The fallback for servers
  without the OAuth API, and for one whose provider refuses client registration.
- **Password** (`m.login.password`).

Both browser flows share the callback channels in `loginRedirect.ts` (web: same origin; Electron:
local server `/sso-callback` over IPC; Android and iOS: the `moe.crafty.matrix:` deep link) and the same
guard: a random `state` nonce must match the pending attempt (kept in localStorage) before anything
is redeemed; a mismatch leaves the attempt pending, a read URL is never processed twice, and attempts
expire after 30 minutes. OAuth adds the response's `iss` check. There is no OIDC `nonce` because
the Matrix scopes do not request an ID token.

Refresh tokens **rotate**, so every refresh must be persisted or the next restart is signed out:
`createAuthenticatedClient` routes the SDK's `onTokenRefresh` to a single listener
(`setTokenRefreshListener`, registered in `routes/+page.svelte`) that writes the pair onto the
account (`stores/auth.svelte.ts` → `updateAccountTokens`), the service worker and the native mirror.
`getLatestTokens` covers a refresh that lands before a new login has been saved. The account record
carries `oauth: { clientId, issuer }`, `refreshToken` and `accessTokenExpiresAt`; the native session
record (`nativeSessionRecord.ts`) mirrors the client id, issuer and expiry but deliberately **not**
the refresh token, since only the web layer refreshes.

**Accounts that are not active** have no SDK client to refresh them, and their access tokens
expire within minutes. While a page is open it refreshes them itself
(`inactiveAccountTokens.ts`, started by `AppShell`): shortly before expiry, and on demand for the
notification poller and the switcher's pictures. The registry's mirroring then hands the new token
to the service worker and the native push service. With no page open (or one released in the
background) the hidden push page does it (`refreshHeadless`). A refresh token works once, so exactly
one party may refresh an account at a time: the app-page lock keeps the hidden page and open pages
apart, a per-account lock keeps tabs apart, and an account some tab runs is left to that tab's SDK.
A page claims a session first and then waits for that lock before it reads its tokens. `persist()`
merges newer stored tokens in, so a tab never writes an old pair over another tab's. Any new code
that uses another account's token must get it through `withUsableToken` or
`refreshInactiveAccount`, and anything that leaves the page should call `settleTokenRefreshes`.

Under OAuth the homeserver no longer owns passwords, devices or deactivation:
`isOAuthSession()` swaps those Settings forms for links to the provider's account management URL
(`getAccountManagementUrl`, https only).

## Multi-account

`stores/accounts.svelte.ts` holds the registry; `utils/scopedStorage.ts` namespaces per-account
keys; each account gets its own rust-crypto database. Switching accounts leaves any active call and
then navigates to `/` with `location.replace`, tearing down the whole module graph — so no
cross-account store state can survive. One account syncs at a time.

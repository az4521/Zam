# Voice and video calls

Real MSC4143 MatrixRTC, not legacy 1:1 WebRTC and not an Element Call widget. Membership is
published as room state through the SDK's `matrixRTC` room session; media rides a
**LiveKit SFU** discovered from an existing member's advertised service URL or the homeserver's
`.well-known` (`org.matrix.msc4143.rtc_foci`), with a JWT obtained from an **lk-jwt-service** via
an OpenID exchange. With no focus configured, we publish on the full mesh instead (see Transports).

UI: `CallView`, `VoiceCallPanel`, `VideoTile`, `ActiveCallBanner`, `IncomingCallCard`,
`CallParticipantMenu`, `ScreenSharePicker`. State: `stores/voiceCall.svelte.ts` and
`stores/incomingCalls.svelte.ts`. Device handling lives in `lib/audio/`, track attachment in
`actions/videoTrack.ts`.

**Call pop-out.** `stores/callPopout.svelte.ts` opens the whole call view (`CallPopoutView`, which
renders `CallView` with a `popout` prop) in its own window. The window comes from the desktop app's
`zam-call-popout` popup (`electron/main.cjs`), Document Picture-in-Picture where available, or a
plain popup, in that order. The call keeps running in the main client: the pop-out mounts the same
components into its own document, so it is the same JS realm, mirrors the main call and drives its
controls. The pop-out copies the app's styles and root attributes, forwards its key events to the
main window, and closes when the call ends (`watchCallPopout`) or the window is closed.

**Who is watching a share.** Shares are opt-in, and each client says which ones it watches. Zam sends
it over the call (`zam.watching` in the `moe.crafty.attributes` data message, `shareWatchers.ts`,
`peerAttributes.ts`). Lattice, an Element Call fork, sends it as an Olm-encrypted to-device message
(`io.intercom.watching`, `latticeWatching.ts`); we send that to call devices that have not announced
themselves over the call, and read it only when it arrived encrypted. Someone who does both counts by
what they said over the call. Element Call and Element X report nothing and receive
every share, so a connected device that has said nothing for 10 s counts as watching all of them
(`SilentDevices`); the tooltip marks those names as "may be watching".

**Transports.** Each member publishes on one transport, the first of its membership's `transports`:
the LiveKit SFU (`livekitTransport.ts`), the full mesh (MSC4575, `call/fullMesh/`, behind the
`CallTransport` interface in `call/transport.ts`), or a plugin transport (`call/pluginTransport.ts`,
see [Plugin system](plugins.md)). A member is received over the transport its membership picks, so a member on a
plugin transport is heard only by clients that have that plugin. Publishing on a plugin transport
replaces our SFU publish but not listening: we still receive from everyone else's SFU. The mesh and
plugin transports ask first (`meshConsent.svelte.ts`): the mesh before opening direct connections, a
plugin transport before the first receive over it in a call.

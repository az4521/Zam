# Voice and video calls

Real MSC4143 MatrixRTC, not legacy 1:1 WebRTC and not an Element Call widget. Membership is
published as room state through the SDK's `matrixRTC` room session; media rides a
**LiveKit SFU** discovered from an existing member's advertised service URL or the homeserver: its
`/_matrix/client/v1/rtc/transports` list first, then the older `.well-known` key
(`org.matrix.msc4143.rtc_foci`) (`configuredRtcFoci`), with a JWT obtained from an **lk-jwt-service** via
an OpenID exchange. With no focus configured, we publish on the full mesh instead (see Transports).

UI: `CallView`, `VoiceCallPanel`, `VideoTile`, `ActiveCallBanner`, `IncomingCallCard`,
`CallParticipantMenu`, `ScreenSharePicker`. State: `stores/voiceCall.svelte.ts` and
`stores/incomingCalls.svelte.ts`. Device handling lives in `lib/audio/`, track attachment in
`actions/videoTrack.ts`.

**A voice channel's text chat.** Opening a voice channel shows its call view without joining. The chat is one
press away and never joins either: "Chat" in the header, "Open chat" beside "Join Call", and the chat button on the
channel's row in the room list (`showChatView`).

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

**How fast video starts.** LiveKit tells WebRTC the rate a camera or share starts sending at, before
anything knows the link. On a slow uplink that start pushes the voice out of the router's queue, so
`installStartHint` (`livekitCall.ts`) lowers it (`callStartHint.ts`): to a low fixed rate on a phone, and
on any device to 80% of an uplink measured in the last ten minutes on the same network
(`uplinkMemory.ts`). It changes only the start, never a bitrate cap, and it never goes above LiveKit's rate.
WebRTC reads the rate from the answer, where LiveKit's server loses it for H.264, so `patchAnswerStartHint`
puts a low one back.

**Repeated audio.** While anyone in the call loses packets, the voice carries copies of its last one or two
frames (`sampleAudioRedundancy`, `audioRedundancy.ts`). Encrypted calls put them in each packet's padding
(`audio/redundancy/`); the others republish the mic with RED once and keep it on, because a republish cuts the
audio. On a full uplink the copies only add delay, so `CongestionCap` holds them down while the round trip is
150 ms or more above its lowest of the last two minutes, and gives them back one at a time once it is calm. On a
full uplink that also loses packets, about 3% lost speech is the accepted price for over a second less delay.

### Noise suppression engines

FastEnhancer runs in one of three places, tried in this order (`micChain.ts`), each falling back to
the next when it can't start, fails its self-test against the CPU engine, or can't keep up:

1. WebNN (`fastenhancerNnEngine.ts`), for an NPU. Off by default and desktop only: Chromium keeps
   WebNN behind a flag, which `main.cjs` sets at launch when the option is on. It is offered only
   with an NPU that WebNN can reach (`electron/webnn.cjs`: Windows 11 24H2, macOS 14.4 on Apple silicon).
   Elsewhere WebNN runs on the CPU and costs more than our own CPU engine. A page can't tell which
   device a WebNN context really uses.
2. WebGPU (`fastenhancerGpuEngine.ts`), by default for the Base model, but not while a game runs.
3. The CPU, in the audio worklet. A phone runs the Tiny model there instead of Base, unless the user
   picked Base on the CPU by turning its GPU off (`cpuFastEnhancerModel`).

**When the device is too slow.** An audio worklet that takes longer than the audio it makes reports
nothing: the context's clock falls behind real time, and the same share of the voice is lost.
`audioClockWatch.ts` compares the two clocks once a second. After six slow seconds `onMicBehind`
(`livekitCall.ts`) moves the microphone to a lighter filter (`stepDownNoiseMode`): Base to Tiny, then to the
browser's own filter. DeepFilterNet3 and plugin filters stay. This lasts for the life of the page, never
changes the setting, and ends when the user changes a voice setting. The call statistics show the filter
that runs and its speed.

### Noise suppression on other people

The participant menu can filter one person's voice on this device (`ParticipantAudio.denoise`, saved per
user). The voice is routed through `callAudioGraph.ts`, which puts a `voiceDenoiser.ts` node
(FastEnhancer Tiny on the CPU, else RNNoise) before normalization. Two models in a row smear a voice, so
each client announces `zam.denoised` in the `moe.crafty.attributes` data message while a noise model
is really running on its own mic, and a voice announced that way is not filtered again. Other apps, older
versions of Zam and people on the mesh or a plugin transport announce nothing and are filtered when asked.

Each filtered voice is one more model, in the playback context, so that context's clock is watched too.
When it or the microphone's falls behind, all these filters go first (`stopIncomingDenoise`), until the
user turns one on again. The saved switches stay as they are.

### While a game runs

`stores/runningGames.ts` says whether a game is running, from the rich presence events (so only on the
desktop app, with game detection, Steam or Discord presence on). It moves FastEnhancer off the GPU, and
`gameQuiet.ts` stops CSS animations, silent looping videos and animated images while Zam isn't focused.
`electron/gameGpuPause.cjs` is separate: it restarts Zam without the GPU when a game keeps crashing it, and at once for a game that did before.

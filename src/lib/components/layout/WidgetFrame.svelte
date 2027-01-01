<script lang="ts">
    import { renderPlainTextWithTwemoji } from "$lib/utils/twemojiText";
    import { roomLabelFor } from "$lib/matrix/widgetHost";
    import { t, getLocale, type MessageKey } from "$lib/i18n";
    import { untrack } from "svelte";
    import { showToast } from "$lib/stores/toasts.svelte";
    import type { Room } from "matrix-js-sdk";
    import { auth } from "$lib/stores/auth.svelte";
    import { settingsState } from "$lib/stores/settings.svelte";
    import { getMemberName } from "$lib/matrix/client";
    import { mountWidget, type MountedWidget } from "$lib/matrix/widgetHost";
    import { attachBundleFrame } from "$lib/matrix/widgetBundleFrame";
    import {
        widgetOrigin,
        isUnsafeWidgetUrl,
        describeCapability,
        widgetFrameIdentity,
        type RoomWidget,
    } from "$lib/utils/widgets";

    // Bundle frames have an opaque origin: no allow-same-origin, so the widget
    // cannot reach the app's storage or DOM. Normal widgets keep their set.
    const WIDGET_SANDBOX =
        "allow-forms allow-popups allow-popups-to-escape-sandbox allow-same-origin allow-scripts allow-presentation allow-downloads allow-modals";
    const BUNDLE_SANDBOX =
        "allow-forms allow-popups allow-scripts allow-presentation allow-downloads allow-modals";
    import {
        widgetPrompts,
        effectiveApproval,
        recordWidgetApproval,
        resolveCapabilityRequest,
        resolveOpenIdRequest,
        dismissWidgetPrompt,
        widgetPromptOwner,
        confirmedWidgetOrigins,
        confirmWidgetOrigin,
    } from "$lib/stores/widgetPrompts.svelte";
    import {
        needsWidgetOriginConsent,
        widgetUrlSendsUserId,
    } from "$lib/utils/widgetOriginConsent";
    import WidgetOriginConsent from "$lib/components/layout/WidgetOriginConsent.svelte";
    import {
        closeWidgetModalFor,
        openWidgetModal,
        widgetModal,
    } from "$lib/stores/widgetModal.svelte";
    import {
        bundleFrameUrl,
        createJitsiWidgetJwt,
        navigateWidgetLink,
        templatedWidgetUrl,
    } from "$lib/stores/widgetBridge";
    import { jitsiNeedsJwt } from "$lib/utils/jitsiWidget";
    import { widgetAllowAttribute } from "$lib/utils/widgetAllow";
    import { interfaceState } from "$lib/stores/interface.svelte";
    import {
        registerWidgetLauncher,
        takePendingWidgetLaunch,
    } from "$lib/stores/widgetLaunch.svelte";
    import WidgetCapabilityDialog from "$lib/components/layout/WidgetCapabilityDialog.svelte";
    import WidgetModalDialog from "$lib/components/layout/WidgetModalDialog.svelte";
    import { provideWidgetPortal } from "$lib/components/layout/widgetPortalContext";
    import { pickPortalTarget } from "$lib/utils/widgetPortalTarget";
    import { LayoutGrid, Minimize } from "lucide-svelte";

    // One widget, sandboxed in an iframe. Owns the load consent card, the
    // capability/OpenID prompts it raises, and the postMessage bridge (via
    // mountWidget). Mounted by WidgetsPanel while a widget is active. It also
    // renders any modal widget this widget opened: that modal lives exactly as
    // long as this frame, and tearing the frame down closes it.
    interface Props {
        room: Room;
        widget: RoomWidget;
        /** Set while the frame is shown full screen: leaves it. The button is
         *  drawn here, not by the page around the frame, because the desktop
         *  app lays the frame's view over that page. */
        exitFullscreen?: (() => void) | null;
    }

    let { room, widget, exitFullscreen = null }: Props = $props();

    const roomId = $derived(room.roomId);
    // The permission prompts this frame's widget raises belong to it alone.
    const promptOwner = $derived(widgetPromptOwner(roomId, widget.id));
    // Camera, microphone and screen sharing are granted per widget. The
    // iframe's allow list follows this, and it is only read on navigation, so
    // the frame key below includes it.
    const mediaAllowed = $derived(
        effectiveApproval(auth.userId, roomId, widget)?.media === true,
    );
    // Sync re-delivers the widget state as a new object with the same content.
    // A derived string only notifies when its value changes, so nothing keyed
    // on `identity` is rebuilt for such a re-delivery.
    const identity = $derived(widgetFrameIdentity(widget));
    // What the mount effect and the iframe key on: the widget id and its bundle
    // file. A change here means a different page or bridge.
    const bridgeKey = $derived(
        `${widget.id}\n${widget.bundle?.file.url ?? ""}`,
    );
    // The theme is read once: a theme change must not change the URL and
    // reload the widget. It reaches the widget through setTheme instead. A
    // bundle's URL is the local runner, built without the state's url at all.
    // A Jitsi server that needs a login gets a JWT built from the user's
    // OpenID token. It is fetched below, only after the load and OpenID
    // approvals, and keyed by `identity` so an edited widget asks for a new one.
    const needsJitsiJwt = $derived(!widget.bundle && jitsiNeedsJwt(widget));
    let jitsiJwt = $state<{ identity: string; jwt: string } | null>(null);
    let jitsiJwtFailed = $state(false);
    const url = $derived.by(() => {
        void identity;
        void roomId;
        const jwt = jitsiJwt?.identity === identity ? jitsiJwt.jwt : null;
        return untrack(() =>
            widget.bundle
                ? bundleFrameUrl(roomId, widget)
                : templatedWidgetUrl(roomId, widget, jwt),
        );
    });
    // Replaces the iframe element whenever the page it shows changes, and when
    // the prompt reset generation bumps (any open frame reloads, see
    // widgetPrompts). A new element always loads, and the mount effect re-runs
    // for it, since iframeEl is one of its dependencies.
    const frameKey = $derived(
        JSON.stringify([
            widgetPrompts.resetGeneration,
            roomId,
            url,
            bridgeKey,
            mediaAllowed,
        ]),
    );
    // Judge the URL the frame actually loads: a `$key` from the widget's data
    // can rewrite the host, so the raw template alone proves nothing.
    const host = $derived(widgetOrigin(url || widget.url) ?? widget.url);
    // A bundle's page is the local runner, never a remote origin, so the
    // URL checks do not apply to it.
    const unsafe = $derived(
        !widget.bundle &&
            (isUnsafeWidgetUrl(widget.url, location.origin) ||
                (!!url && isUnsafeWidgetUrl(url, location.origin))),
    );
    // Every widget needs a stored or session load approval. creatorUserId is
    // read from the state event content, which a homeserver can forge, so it
    // never counts as proof the user added the widget. Widgets the user adds
    // here get their approval from the add itself (see widgetState).
    const loadAllowed = $derived(
        effectiveApproval(auth.userId, roomId, widget)?.load === true,
    );
    // The consent card's checkbox: unticked, except for Jitsi, which needs it.
    // null until the user touches it.
    let mediaPick = $state<boolean | null>(null);
    const mediaChecked = $derived(mediaPick ?? widget.type === "jitsi");
    // The event sender, not content.creatorUserId: any state writer can set that.
    const creatorName = $derived(getMemberName(room, widget.senderId));

    // Before the first load from a remote origin the user confirms it, per
    // account. Loading connects the browser to that host, so this comes before
    // the iframe exists and before any capability prompt. The app's own origin
    // never gets here (it is unsafe above), so no widget is exempt.
    const urlOrigin = $derived(url ? widgetOrigin(url) : null);
    const originPending = $derived(
        !unsafe &&
            !widget.bundle &&
            !!url &&
            needsWidgetOriginConsent(
                url,
                location.origin,
                confirmedWidgetOrigins(auth.userId),
            ),
    );
    const sendsUserId = $derived(
        !widget.bundle && !!url && widgetUrlSendsUserId(url, auth.userId),
    );
    let originDeclined = $state(false);

    // Set when a bundle could not be downloaded or decrypted. The frame is
    // replaced by an inline error instead.
    let bundleFailed = $state(false);

    // Set only after mountWidget has run, so the widget's first request is
    // answered. Setting src before the bridge exists would lose it.
    let iframeEl = $state<HTMLIFrameElement | null>(null);
    let frameSrc = $state<string | null>(null);
    // The src whose page has fired `load`. Until then the frame shows the
    // theme background instead of a white box; after it, white, for widgets
    // that leave their page background unset.
    let loadedSrc = $state<string | null>(null);
    const frameLoaded = $derived(frameSrc !== null && loadedSrc === frameSrc);
    let mounted = $state.raw<MountedWidget | null>(null);

    const jitsiJwtReady = $derived(
        !needsJitsiJwt || jitsiJwt?.identity === identity,
    );
    const canMount = $derived(
        !unsafe && !!url && loadAllowed && !originPending && jitsiJwtReady,
    );

    // Fetch the Jitsi login token once the page may load: the OpenID question
    // comes after the load consent, so nothing is asked or sent before it.
    $effect(() => {
        if (!needsJitsiJwt || unsafe || !loadAllowed || originPending) return;
        const id = identity;
        if (untrack(() => jitsiJwt?.identity === id || jitsiJwtFailed)) return;
        const w = untrack(() => widget);
        const rid = roomId;
        const uid = auth.userId;
        let cancelled = false;
        void (async () => {
            try {
                if (!(await resolveOpenIdRequest(uid, rid, w))) {
                    throw new Error("openid declined");
                }
                const jwt = await createJitsiWidgetJwt(rid, w);
                if (!cancelled) jitsiJwt = { identity: id, jwt };
            } catch (err) {
                if (cancelled) return;
                console.warn("[zam] jitsi login token failed", err);
                jitsiJwtFailed = true;
            }
        })();
        return () => {
            cancelled = true;
        };
    });

    // Tracked: iframeEl, canMount, url, roomId, bridgeKey. The widget prop is
    // read untracked, so a re-delivered object with the same content does not
    // dispose and remount the bridge on a page that is still live.
    $effect(() => {
        const el = iframeEl;
        if (!el || !canMount || !url) return;
        void bridgeKey;
        const w = untrack(() => widget);
        const rid = roomId;
        // Launch data a widget launch message left for this widget. A bundle
        // gets it in its runner url; any other widget gets the launch action
        // once it is ready.
        const launch = untrack(() => takePendingWidgetLaunch(rid, w.id));
        const u =
            launch && w.bundle
                ? (untrack(() => bundleFrameUrl(rid, w, launch)) ?? url)
                : url;
        // The bundle bridge is attached first: the runner announces itself as
        // soon as its page loads, and that must be heard. It also has to
        // listen before the widget API does (see attachBundleFrame).
        const detachBundle = untrack(() =>
            w.bundle
                ? attachBundleFrame({
                      iframe: el,
                      widget: w,
                      roomId: rid,
                      userId: auth.userId,
                      onError: () => {
                          bundleFailed = true;
                          showToast(t("widgets.bundle.loadFailed"), {
                              tone: "danger",
                          });
                      },
                  })
                : null,
        );
        const m: MountedWidget = untrack(() =>
            mountWidget({
                iframe: el,
                widget: w,
                roomId: rid,
                url: u,
                requestCapabilities: (requested) =>
                    resolveCapabilityRequest(auth.userId, rid, w, requested),
                requestOpenId: () => resolveOpenIdRequest(auth.userId, rid, w),
                onUnsupportedCapabilities: (caps) =>
                    showToast(
                        t("widgets.unsupportedCapabilities", {
                            widget: w.name,
                            features: caps
                                .map((c) => {
                                    const d = describeCapability(
                                        c,
                                        roomLabelFor,
                                    );
                                    return t(d.key as MessageKey, d.params);
                                })
                                .join(", "),
                        }),
                        { tone: "danger" },
                    ),
                onNavigate: navigateWidgetLink,
                // The modal is opened from this very handle, so it is named
                // by `m`; the call happens only after mount, when `m` is set.
                onOpenModal: (data) =>
                    openWidgetModal({
                        roomId: rid,
                        opener: w,
                        openerHandle: m,
                        data,
                    }),
            }),
        );
        if (launch && !w.bundle) m.launch(launch);
        const unregisterLauncher = registerWidgetLauncher(rid, w.id, (data) =>
            m.launch(data),
        );
        mounted = m;
        frameSrc = u;
        // Set here, after the bridges exist, rather than through the template.
        // Assigning src always navigates, so the page loads even if the same
        // URL were ever mounted on the same element again.
        el.src = u;
        return () => {
            unregisterLauncher();
            // Close the modal first, while the handle is still live, so the
            // opener hears about it.
            closeWidgetModalFor(m);
            m.dispose();
            detachBundle?.();
            mounted = null;
            frameSrc = null;
        };
    });

    // Follow the app theme without reloading the widget.
    $effect(() => {
        const theme = settingsState.theme === "light" ? "light" : "dark";
        const m = mounted;
        if (m) untrack(() => m.setTheme(theme));
    });

    // The language is sent once the widget is up, and again whenever this
    // handle is replaced. The locale itself is fixed for the page's life
    // (changing it reloads the app, see i18n/index.ts), so there is no
    // reactive source to track beyond the mount.
    $effect(() => {
        const m = mounted;
        if (m) untrack(() => m.setLanguage(getLocale()));
    });

    // A prompt belongs to the widget that raised it. If this frame's widget goes
    // away while the user is being asked, deny that prompt so the widget's
    // pending request settles. Other frames' prompts are not touched.
    $effect(() => {
        const owner = promptOwner;
        return () => dismissWidgetPrompt(owner);
    });

    function allowLoad(remember: boolean) {
        recordWidgetApproval(
            auth.userId,
            roomId,
            widget,
            { load: true, media: mediaChecked },
            remember,
        );
    }

    // Where this frame's dialogs portal to: its fullscreen wrapper, or its own
    // document body (the side panel, or a pop-out / PiP window). Re-picked on
    // any fullscreen change in the frame's document.
    let frameEl = $state<HTMLDivElement | undefined>();
    let portalTarget = $state<HTMLElement | undefined>(undefined);
    $effect(() => {
        const el = frameEl;
        if (!el) return;
        const doc = el.ownerDocument;
        const sync = () => {
            portalTarget = pickPortalTarget(el);
        };
        sync();
        doc.addEventListener("fullscreenchange", sync);
        return () => doc.removeEventListener("fullscreenchange", sync);
    });
    provideWidgetPortal(() => portalTarget);

    // Only the frame whose widget raised the prompt shows it. The modal slot is
    // global, so every other frame sees the same slot and must ignore it.
    const showPrompt = $derived(
        widgetPrompts.current !== null &&
            widgetPrompts.current.owner === promptOwner &&
            interfaceState.modal === "widget-capabilities",
    );

    // The modal this frame opened, while its slot is still ours.
    const ownModal = $derived(
        widgetModal.current !== null &&
            widgetModal.current.openerHandle === mounted &&
            interfaceState.modal === "widget-modal"
            ? widgetModal.current
            : null,
    );
</script>

<div bind:this={frameEl} class="relative h-full w-full min-h-0 flex flex-col">
    {#if exitFullscreen}
        <!-- A row of its own, not a button floating over the widget: that
             covered whatever the widget keeps in its corner. -->
        <div
            class="shrink-0 flex items-center gap-2 bg-zam-backgroundTertiary pt-[env(safe-area-inset-top,0px)] ps-[calc(env(safe-area-inset-left,0px)+0.75rem)] pe-[calc(env(safe-area-inset-right,0px)+0.25rem)]"
        >
            <span class="min-w-0 flex-1 truncate text-sm text-zam-textMuted"
                >{widget.name}</span
            >
            <button
                type="button"
                onclick={exitFullscreen}
                title={t("widgets.exitFullscreen")}
                aria-label={t("widgets.exitFullscreen")}
                class="shrink-0 p-2 rounded text-zam-textSecondary transition-colors hover:text-zam-textPrimary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-zam-accent"
            >
                <Minimize size={18} />
            </button>
        </div>
    {/if}
    {#if unsafe}
        <p class="p-4 text-sm text-zam-danger" role="alert">
            {t("widgets.unsafeUrl")}
        </p>
    {:else if !url}
        <p class="p-4 text-sm text-zam-textMuted">
            {t("widgets.unavailable")}
        </p>
    {:else if bundleFailed}
        <p class="p-4 text-sm text-zam-danger" role="alert">
            {t("widgets.bundle.loadFailed")}
        </p>
    {:else if jitsiJwtFailed}
        <p class="p-4 text-sm text-zam-danger" role="alert">
            {t("widgets.jitsi.loginFailed")}
        </p>
    {:else if originPending}
        {#if originDeclined}
            <div class="flex-1 grid place-items-center p-6">
                <div class="flex flex-col items-center gap-3 text-center">
                    <p class="text-sm text-zam-textMuted">
                        {t("widgets.origin.declined")}
                    </p>
                    <button
                        type="button"
                        onclick={() => (originDeclined = false)}
                        class="rounded px-4 py-2 text-sm font-medium text-zam-accent hover:underline"
                    >
                        {t("widgets.origin.review")}
                    </button>
                </div>
            </div>
        {:else}
            <WidgetOriginConsent
                widgetName={widget.name}
                origin={host}
                {sendsUserId}
                onLoad={() => {
                    if (urlOrigin) confirmWidgetOrigin(auth.userId, urlOrigin);
                }}
                onCancel={() => (originDeclined = true)}
            />
        {/if}
    {:else if !loadAllowed}
        <div class="flex-1 grid place-items-center p-6">
            <div class="max-w-sm flex flex-col gap-3 text-center">
                <div
                    class="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-zam-backgroundTertiary text-zam-textSecondary"
                >
                    <LayoutGrid size={24} aria-hidden="true" />
                </div>
                <h3 class="text-lg font-bold text-zam-textPrimary break-words">
                    {t("widgets.consent.title", { widget: widget.name })}
                </h3>
                <p class="text-sm text-zam-textMuted">
                    {@html renderPlainTextWithTwemoji(
                        t("widgets.consent.addedBy", { user: creatorName }),
                    )}
                </p>
                {#if widget.bundle}
                    <p class="text-sm text-zam-textSecondary">
                        {t("widgets.bundle.storedInRoom")}
                    </p>
                {:else}
                    <p class="font-mono text-xs text-zam-textMuted break-all">
                        {host}
                    </p>
                    <p class="text-sm text-zam-textSecondary">
                        {t("widgets.consent.shares", { host })}
                    </p>
                {/if}
                <label
                    class="flex items-start gap-2 text-start text-sm text-zam-textSecondary"
                >
                    <input
                        type="checkbox"
                        class="mt-0.5"
                        checked={mediaChecked}
                        onchange={(e) => (mediaPick = e.currentTarget.checked)}
                    />
                    <span>{t("widgets.consent.media")}</span>
                </label>
                <button
                    type="button"
                    onclick={() => allowLoad(true)}
                    class="button button-primary w-full"
                >
                    {t("widgets.consent.open")}
                </button>
                <button
                    type="button"
                    onclick={() => allowLoad(false)}
                    class="rounded px-4 py-2 text-sm font-medium text-zam-accent hover:underline"
                >
                    {t("widgets.consent.once")}
                </button>
            </div>
        </div>
    {:else}
        {#key frameKey}
            <iframe
                bind:this={iframeEl}
                onload={() => (loadedSrc = frameSrc)}
                title={widget.name}
                sandbox={widget.bundle ? BUNDLE_SANDBOX : WIDGET_SANDBOX}
                allow={widgetAllowAttribute(mediaAllowed)}
                referrerpolicy="no-referrer"
                class="flex-1 w-full min-h-0 border-0 {frameLoaded
                    ? 'bg-white'
                    : 'bg-zam-background'}"
            ></iframe>
        {/key}
    {/if}
</div>

{#if showPrompt && widgetPrompts.current}
    {#key widgetPrompts.current.id}
        <WidgetCapabilityDialog prompt={widgetPrompts.current} />
    {/key}
{/if}

{#if ownModal}
    {#key ownModal.token}
        <WidgetModalDialog modal={ownModal} />
    {/key}
{/if}

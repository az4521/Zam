<script lang="ts">
    // Which servers a push passes and what each can read, with the choice of
    // route where there is one (pushRoutes.svelte.ts).
    import { getClient } from "$lib/matrix/client";
    import { switchPushRoute } from "$lib/push";
    import { pushRouteState } from "$lib/pushRoutes.svelte";
    import { showErrorToast } from "$lib/stores/toasts.svelte";
    import { Lock, LockOpen, ShieldHalf } from "lucide-svelte";
    import { t } from "$lib/i18n";
    import {
        fixedHops,
        PUBLIC_PUSH_GATEWAY,
        pushProtection,
        routeHops,
        type FixedPushRoute,
        type PushHop,
        type PushRoutePref,
    } from "$lib/utils/pushRoute";
    import { webPushGatewayUrl } from "$lib/webPushConfig";
    import ChoiceList from "./ChoiceList.svelte";

    let {
        fixed = null,
        browser = false,
        google = false,
        appRelayUrl = null,
    }: {
        /** The one route of a push service that has no choice. */
        fixed?: FixedPushRoute | null;
        browser?: boolean;
        /** Android with Play services: its third route is plain FCM. */
        google?: boolean;
        /** iOS: the Bark or ntfy server. */
        appRelayUrl?: string | null;
    } = $props();

    let switching = $state(false);

    const relayUrl = webPushGatewayUrl();
    const hostOf = (url: string) => new URL(url).host;

    const directProblem = $derived(
        pushRouteState.problem === "mixed"
            ? t("pushRoute.directMixed")
            : pushRouteState.directOffered === false
              ? t("pushRoute.directUnsupported")
              : null,
    );

    const choices = $derived.by(() => {
        const list: {
            value: PushRoutePref;
            label: string;
            hint: string;
            disabled?: boolean;
        }[] = [
            {
                value: "auto",
                label: t("pushRoute.auto"),
                hint: browser
                    ? t("pushRoute.autoHintBrowser")
                    : google
                      ? t("pushRoute.autoHintFcm")
                      : t("pushRoute.autoHint"),
            },
            {
                value: "direct",
                label: t("pushRoute.direct"),
                hint: [t("pushRoute.directHint"), directProblem]
                    .filter(Boolean)
                    .join(" "),
                disabled: !!directProblem && pushRouteState.pref !== "direct",
            },
            {
                value: "relay",
                label: t("pushRoute.relay"),
                hint: t("pushRoute.relayHint", { host: hostOf(relayUrl) }),
            },
        ];
        if (google)
            list.push({
                value: "gateway",
                label: t("pushRoute.fcm"),
                hint: t("pushRoute.fcmHint", { host: hostOf(relayUrl) }),
            });
        else if (!browser)
            list.push({
                value: "gateway",
                label: t("pushRoute.gateway"),
                hint: t("pushRoute.gatewayHint", {
                    host: hostOf(PUBLIC_PUSH_GATEWAY),
                }),
            });
        return list;
    });

    const hops = $derived.by((): PushHop[] => {
        const homeserver = getClient()?.baseUrl;
        if (fixed)
            return fixedHops(fixed, { homeserver, relayUrl, appRelayUrl });
        const { route, address } = pushRouteState;
        if (google && route === "gateway")
            return fixedHops("fcm", { homeserver, relayUrl });
        return route
            ? routeHops(route, { homeserver, relayUrl, ...address })
            : [];
    });

    const protection = $derived(pushProtection(hops));

    const note = $derived.by(() => {
        if (fixed) return "";
        const { confirming, problem, route } = pushRouteState;
        if (confirming) return t("pushRoute.confirming");
        if (problem === "unconfirmed")
            return route === "direct"
                ? t("pushRoute.unconfirmed")
                : t("pushRoute.unconfirmedAuto");
        if (problem === "slow") return t("pushRoute.slow");
        if (problem === "slowDirect") return t("pushRoute.slowDirect");
        if (problem === "lost") return t("pushRoute.lost");
        if (problem === "noAddress") return t("pushRoute.noAddress");
        if (problem === "plain") return t("pushRoute.plain");
        if (route || !problem) return "";
        return problem === "shell"
            ? t("pushRoute.shell")
            : t("pushRoute.unsupported");
    });

    function hopName(hop: PushHop): string {
        switch (hop.role) {
            case "server":
                return t("pushRoute.hopServer");
            case "relay":
                return t("pushRoute.hopRelay");
            case "gateway":
                return t("pushRoute.hopGateway");
            case "push":
                return t("pushRoute.hopPush");
            case "device":
                return t("pushRoute.hopDevice");
            default:
                return hop.role;
        }
    }

    function hopSees(hop: PushHop): string {
        if (hop.role === "server") return t("pushRoute.seesServer");
        if (hop.role === "device") return t("pushRoute.seesDevice");
        return hop.sees === "sealed"
            ? t("pushRoute.seesSealed")
            : t("pushRoute.seesIds");
    }

    async function pick(pref: PushRoutePref) {
        if (pref === pushRouteState.pref) return;
        switching = true;
        try {
            await switchPushRoute(getClient(), pref);
        } catch {
            showErrorToast(t("pushRoute.switchFailed"));
        } finally {
            switching = false;
        }
    }
</script>

{#snippet lock(closed: boolean, size: number)}
    {#if closed}
        <Lock
            {size}
            class="mt-0.5 flex-shrink-0 text-zam-textPositive"
            aria-hidden="true"
        />
    {:else}
        <LockOpen
            {size}
            class="mt-0.5 flex-shrink-0 text-zam-warning"
            aria-hidden="true"
        />
    {/if}
{/snippet}

<section data-setting-anchor="notif-push-route">
    <p class="section-heading mb-2">{t("pushRoute.title")}</p>
    <p class="text-xs text-zam-textMuted mb-2">{t("pushRoute.intro")}</p>
    {#if !fixed}
        <ChoiceList
            label={t("pushRoute.title")}
            value={pushRouteState.pref}
            {choices}
            onChange={pick}
            disabled={switching}
        />
    {/if}
    {#if note}
        <p class="text-xs text-zam-textMuted mt-2" aria-live="polite">
            {note}
        </p>
    {/if}
    {#if hops.length}
        <p class="text-sm text-zam-textPrimary mt-3 mb-1">
            {t("pushRoute.inUse")}
        </p>
        <p class="flex items-start gap-1.5 text-sm mb-2">
            {#if protection === "partial"}
                <!-- Not the closed lock: one server can read the pushes. -->
                <ShieldHalf
                    size={16}
                    class="mt-0.5 flex-shrink-0 text-zam-warning"
                    aria-hidden="true"
                />
            {:else}
                {@render lock(protection === "full", 16)}
            {/if}
            <span class="text-zam-textPrimary">
                {#if protection === "full"}
                    {t("pushRoute.encryptedFull")}
                {:else if protection === "partial"}
                    {t("pushRoute.encryptedPartial")}
                {:else}
                    {t("pushRoute.encryptedNone")}
                {/if}
            </span>
        </p>
        <ol class="space-y-1.5">
            {#each hops as hop, i (i)}
                <li class="flex gap-2 text-xs">
                    <span class="text-zam-textMuted" aria-hidden="true"
                        >{i + 1}.</span
                    >
                    <span class="min-w-0">
                        <span class="text-zam-textPrimary">{hopName(hop)}</span>
                        {#if hop.host}
                            <span class="font-mono break-all text-zam-textMuted"
                                >{hop.host}</span
                            >
                        {/if}
                        {#if hop.sees !== "full"}
                            <span
                                class="flex items-start gap-1 text-zam-textPrimary"
                            >
                                {@render lock(hop.sees === "sealed", 12)}
                                {hop.sees === "sealed"
                                    ? t("pushRoute.hopEncrypted")
                                    : t("pushRoute.hopNotEncrypted")}
                            </span>
                        {/if}
                        <span class="block text-zam-textMuted"
                            >{hopSees(hop)}</span
                        >
                    </span>
                </li>
            {/each}
        </ol>
    {/if}
</section>

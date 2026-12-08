<script lang="ts">
    import { untrack } from "svelte";
    import { rimArcDegrees, rimSweepDegrees } from "$lib/utils/mediaRim";

    interface Props {
        /** Share of the download that has arrived, 0 to 1. Null while the total
         *  is unknown: a short arc then travels round the border. */
        progress?: number | null;
    }
    let { progress = null }: Props = $props();

    const SEAL_MS = 200;

    const sweep = $derived(rimSweepDegrees(progress));
    const arc = $derived(rimArcDegrees(progress));
    const determinate = $derived(sweep !== null);
    // Full ring: the download is in, the decrypt is still running. It pulses.
    const pulsing = $derived(sweep !== null && sweep >= 360);

    // Once the 360deg ring finishes sealing into a solid pulse, stop the
    // hidden spin transform so long decrypts do not keep a compositor spin alive.
    let settled = $state(
        untrack(() => (rimSweepDegrees(progress) ?? 0) >= 360),
    );
    $effect(() => {
        if (!pulsing) {
            settled = false;
            return;
        }
        if (settled) return;
        const timer = setTimeout(() => {
            settled = true;
        }, SEAL_MS);
        return () => clearTimeout(timer);
    });
</script>

<!-- A 3px ring drawn over the parent box's border, following its radius. The
     parent must be `position: relative` with a border-radius (it inherits).
     Pointer-events are off, so the media underneath stays clickable. -->
<div
    class="loading-rim"
    class:determinate
    class:pulsing
    class:settled
    style:--rim-arc="{arc}deg"
    style:--rim-sweep={sweep !== null ? `${sweep}deg` : undefined}
    aria-hidden="true"
></div>

<style>
    @property --rim-arc {
        syntax: "<angle>";
        inherits: true;
        initial-value: 80deg;
    }
    @property --rim-tail-alpha {
        syntax: "<number>";
        inherits: true;
        initial-value: 0;
    }
    @property --rim-tip {
        syntax: "<angle>";
        inherits: true;
        initial-value: 8deg;
    }
    .loading-rim {
        --rim-arc: 80deg;
        --rim-tail-alpha: 0;
        --rim-tip: 8deg;
        position: absolute;
        inset: 0;
        z-index: 2;
        padding: 3px;
        border-radius: inherit;
        pointer-events: none;
        overflow: hidden;
        container-type: size;
        /* Static faint track on the ring itself; the growing gradient arc
           rotates on ::before via compositor-only transform. */
        background: rgb(var(--zam-accent-rgb) / 0.18);
        transition:
            --rim-arc 180ms ease-out,
            --rim-tail-alpha 180ms ease-out,
            --rim-tip 180ms ease-out;
        -webkit-mask:
            linear-gradient(#000 0 0) content-box,
            linear-gradient(#000 0 0);
        -webkit-mask-composite: xor;
        mask:
            linear-gradient(#000 0 0) content-box exclude,
            linear-gradient(#000 0 0);
        mask-composite: exclude;
    }
    .loading-rim::before {
        content: "";
        position: absolute;
        top: 50%;
        left: 50%;
        /* Fallback for engines without container query units; the cqw/cqh rule
           below sizes a square big enough to cover all four corners of any
           aspect ratio while rotating. */
        width: 200%;
        height: 200%;
        width: calc(max(100cqw, 100cqh) * 1.42);
        height: calc(max(100cqw, 100cqh) * 1.42);
        transform: translate(-50%, -50%);
        background: conic-gradient(
            from 0deg,
            rgb(var(--zam-accent-rgb) / var(--rim-tail-alpha, 0)) 0deg,
            rgb(var(--zam-accent-rgb)) 48deg,
            rgb(var(--zam-accent-rgb))
                calc(var(--rim-arc) - var(--rim-tip, 8deg)),
            rgb(var(--zam-accent-rgb) / var(--rim-tail-alpha, 0)) var(--rim-arc)
        );
        will-change: transform;
        animation: loading-rim-spin 1.4s linear infinite;
    }
    .loading-rim.pulsing {
        --rim-tail-alpha: 1;
        --rim-tip: 0deg;
        animation: loading-rim-pulse 1s ease-in-out infinite alternate;
    }
    .loading-rim.pulsing.settled::before {
        animation: none;
        will-change: auto;
    }
    @keyframes loading-rim-spin {
        from {
            transform: translate(-50%, -50%) rotate(0deg);
        }
        to {
            transform: translate(-50%, -50%) rotate(360deg);
        }
    }
    @keyframes loading-rim-pulse {
        from {
            opacity: 1;
        }
        to {
            opacity: 0.35;
        }
    }
    /* Reduced motion (OS or in-app toggle): no spinning arc, no transitions,
       no pulse. Determinate progress shows a static clockwise fill;
       indeterminate shows a faint full ring. */
    @media (prefers-reduced-motion: reduce) {
        .loading-rim {
            transition: none;
        }
        .loading-rim::before {
            display: none;
            animation: none;
        }
        .loading-rim.pulsing {
            animation: none;
        }
        .loading-rim:not(.determinate) {
            background: rgb(var(--zam-accent-rgb) / 0.35);
        }
        .loading-rim.determinate {
            background:
                conic-gradient(
                    rgb(var(--zam-accent-rgb)) var(--rim-sweep, 0deg),
                    transparent var(--rim-sweep, 0deg)
                ),
                linear-gradient(
                    rgb(var(--zam-accent-rgb) / 0.18),
                    rgb(var(--zam-accent-rgb) / 0.18)
                );
        }
    }
    :global(:root[data-reduce-motion="true"]) .loading-rim {
        transition: none;
    }
    :global(:root[data-reduce-motion="true"]) .loading-rim::before {
        display: none;
        animation: none;
    }
    :global(:root[data-reduce-motion="true"]) .loading-rim.pulsing {
        animation: none;
    }
    :global(:root[data-reduce-motion="true"]) .loading-rim:not(.determinate) {
        background: rgb(var(--zam-accent-rgb) / 0.35);
    }
    :global(:root[data-reduce-motion="true"]) .loading-rim.determinate {
        background:
            conic-gradient(
                rgb(var(--zam-accent-rgb)) var(--rim-sweep, 0deg),
                transparent var(--rim-sweep, 0deg)
            ),
            linear-gradient(
                rgb(var(--zam-accent-rgb) / 0.18),
                rgb(var(--zam-accent-rgb) / 0.18)
            );
    }
</style>

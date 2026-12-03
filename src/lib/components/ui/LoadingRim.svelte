<script lang="ts">
    import { rimSweepDegrees } from "$lib/utils/mediaRim";

    interface Props {
        /** Share of the download that has arrived, 0 to 1. Null while the total
         *  is unknown: a short arc then travels round the border. */
        progress?: number | null;
    }
    let { progress = null }: Props = $props();

    const sweep = $derived(rimSweepDegrees(progress));
    const determinate = $derived(sweep !== null);
    // Full ring: the download is in, the decrypt is still running. It pulses.
    const pulsing = $derived(sweep !== null && sweep >= 360);
</script>

<!-- A 3px ring drawn over the parent box's border, following its radius. The
     parent must be `position: relative` with a border-radius (it inherits).
     Pointer-events are off, so the media underneath stays clickable. -->
<div
    class="loading-rim"
    class:determinate
    class:pulsing
    style={sweep !== null ? `--rim-sweep: ${sweep}deg` : undefined}
    aria-hidden="true"
></div>

<style>
    @property --loading-rim-angle {
        syntax: "<angle>";
        inherits: false;
        initial-value: 0deg;
    }
    .loading-rim {
        position: absolute;
        inset: 0;
        z-index: 2;
        padding: 3px;
        border-radius: inherit;
        pointer-events: none;
        /* Indeterminate: a short arc travelling round the ring, over a faint
           track. The angle animates through a registered property. */
        background:
            conic-gradient(
                from var(--loading-rim-angle),
                transparent 0deg,
                rgb(var(--zam-accent-rgb)) 80deg,
                transparent 150deg
            ),
            linear-gradient(
                rgb(var(--zam-accent-rgb) / 0.18),
                rgb(var(--zam-accent-rgb) / 0.18)
            );
        -webkit-mask:
            linear-gradient(#000 0 0) content-box,
            linear-gradient(#000 0 0);
        -webkit-mask-composite: xor;
        mask:
            linear-gradient(#000 0 0) content-box exclude,
            linear-gradient(#000 0 0);
        mask-composite: exclude;
        animation: loading-rim-travel 1.4s linear infinite;
        animation-play-state: running;
    }
    /* Determinate: the arc runs clockwise from the top centre to the share
       that has arrived; the faint track shows the rest. */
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
        animation: none;
    }
    .loading-rim.determinate.pulsing {
        animation: loading-rim-pulse 1s ease-in-out infinite alternate;
    }
    @keyframes loading-rim-travel {
        from {
            --loading-rim-angle: 0deg;
        }
        to {
            --loading-rim-angle: 360deg;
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
    /* Reduced motion (OS or in-app toggle): no travelling arc, no pulse. The
       ring stays, so determinate progress is still shown; indeterminate shows
       a faint full ring. */
    @media (prefers-reduced-motion: reduce) {
        .loading-rim,
        .loading-rim.determinate.pulsing {
            animation: none;
        }
        .loading-rim:not(.determinate) {
            background: rgb(var(--zam-accent-rgb) / 0.35);
        }
    }
    :global(:root[data-reduce-motion="true"]) .loading-rim,
    :global(:root[data-reduce-motion="true"]) .loading-rim.determinate.pulsing {
        animation: none;
    }
    :global(:root[data-reduce-motion="true"]) .loading-rim:not(.determinate) {
        background: rgb(var(--zam-accent-rgb) / 0.35);
    }
</style>

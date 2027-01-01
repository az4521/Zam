<script lang="ts">
    import { interfaceState } from "$lib/stores/interface.svelte";

    interface Props {
        checked: boolean;
        onChange: (checked: boolean) => void;
        label: string;
        title?: string;
        disabled?: boolean;
    }

    let { checked, onChange, label, title, disabled = false }: Props = $props();

    // The knob rests at the start and slides with a transform, which the
    // compositor runs at the display's full rate (an inset would lay the
    // page out on every frame). It travels 1.25rem in both sizes, toward the
    // end edge: mirrored in right-to-left text.
    // Every size is in rem: the interface scale changes the root font size, and
    // a px knob would stay small inside a track that grows.
    const size = $derived(
        interfaceState.isMobile
            ? {
                  track: "w-11 h-6",
                  knob: "top-[0.1875rem] w-[1.125rem] h-[1.125rem]",
                  start: "start-[0.1875rem]",
              }
            : {
                  track: "w-10 h-5",
                  knob: "top-0.5 w-4 h-4",
                  start: "start-0.5",
              },
    );
</script>

<button
    type="button"
    role="switch"
    aria-label={label}
    aria-checked={checked}
    {disabled}
    onclick={() => onChange(!checked)}
    class="relative flex-shrink-0 rounded-full transition-colors {size.track} {checked
        ? 'bg-zam-accent'
        : 'bg-zam-backgroundTertiary ring-1 ring-inset ring-zam-divider'} disabled:opacity-50"
    {title}
>
    <span
        class="absolute rounded-full shadow transition-[transform,background-color] {size.knob} {size.start} {checked
            ? 'translate-x-5 mirror:-translate-x-5 bg-white'
            : 'bg-zam-textPrimary'}"
    ></span>
</button>

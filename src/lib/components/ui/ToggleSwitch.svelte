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

    // The knob is placed with a logical inset (not translate-x) so it slides
    // toward the end edge in either direction without an RTL override.
    // Every size is in rem: the interface scale changes the root font size, and
    // a px knob would stay small inside a track that grows.
    const size = $derived(
        interfaceState.isMobile
            ? {
                  track: "w-11 h-6",
                  knob: "top-[0.1875rem] w-[1.125rem] h-[1.125rem]",
                  off: "start-[0.1875rem]",
                  on: "start-[1.4375rem]",
              }
            : {
                  track: "w-10 h-5",
                  knob: "top-0.5 w-4 h-4",
                  off: "start-0.5",
                  on: "start-[1.375rem]",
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
        class="absolute rounded-full shadow transition-[inset-inline-start,background-color] {size.knob} {checked
            ? `${size.on} bg-white`
            : `${size.off} bg-zam-textPrimary`}"
    ></span>
</button>

<script lang="ts">
    import {
        mentionBadgeClass,
        type MentionBadgeColor,
    } from "$lib/utils/mentionBadges";
    import { formatMentionBadge } from "$lib/utils/mentionCounts";
    import type { HTMLAttributes } from "svelte/elements";

    interface Props extends HTMLAttributes<HTMLSpanElement> {
        count: number;
        /** `row`: at the end of a list row. `rail`: on a space's icon. `small`:
         *  on a smaller icon or button. */
        size?: "row" | "rail" | "small";
        /** The colour of a plugin's badge; red for mentions when omitted. */
        color?: MentionBadgeColor;
        class?: string;
    }

    let {
        count,
        size = "row",
        color,
        class: className = "",
        ...rest
    }: Props = $props();

    const SIZES = {
        row: "h-4 min-w-[1.2rem] px-1.5 text-xs",
        rail: "h-[18px] min-w-[18px] px-1 text-[10px]",
        small: "h-4 min-w-4 px-[3px] text-[10px]",
    };
</script>

<!-- The number of pings. `initials-glyph` centres the digits by their ink, as the
     metrics of many fonts would put them too high or too low. -->
<span
    {...rest}
    class="inline-flex flex-shrink-0 items-center justify-center rounded-full font-bold {SIZES[
        size
    ]} {color === undefined
        ? 'bg-zam-danger text-white'
        : mentionBadgeClass(color)} {className}"
    ><span class="initials-glyph">{formatMentionBadge(count)}</span></span
>

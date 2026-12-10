<script lang="ts">
    import type { Snippet } from "svelte";

    interface Props {
        children: Snippet;
        /** Element to portal into. Defaults to the main document's body. */
        target?: Element;
    }
    let { children, target = undefined }: Props = $props();

    // Moves the node into `to`. A node that already holds focus loses it when
    // it is moved, so focus goes back to the same element afterwards.
    function attach(node: HTMLElement, to: Element) {
        const doc = node.ownerDocument;
        const focused = node.contains(doc.activeElement)
            ? (doc.activeElement as HTMLElement)
            : null;
        to.appendChild(node);
        focused?.focus();
    }

    function portal(node: HTMLElement, to: Element | undefined) {
        attach(node, to ?? document.body);
        return {
            update(next: Element | undefined) {
                const dest = next ?? document.body;
                if (node.parentElement !== dest) attach(node, dest);
            },
            destroy() {
                node.remove();
            },
        };
    }
</script>

<div use:portal={target}>
    {@render children()}
</div>

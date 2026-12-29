<script lang="ts">
    import { parseMarkdown } from "$lib/utils/markdown";
    import { sanitizeMatrixHtml } from "$lib/utils/sanitizeHtml";

    let { body }: { body: string } = $props();

    // First-party notes, but routed through the SAME parseMarkdown →
    // sanitizeMatrixHtml pipeline as user messages so the {@html} invariant
    // holds. Never {@html} the raw string.
    const html = $derived(
        body ? sanitizeMatrixHtml(parseMarkdown(body).formattedBody) : "",
    );
</script>

<div
    class="whats-new-prose select-text text-sm leading-relaxed text-zam-textPrimary"
>
    {@html html}
</div>

<style>
    .whats-new-prose {
        overflow-wrap: anywhere;
    }
    .whats-new-prose :global(h1),
    .whats-new-prose :global(h2),
    .whats-new-prose :global(h3) {
        font-weight: 600;
        margin: 0.75em 0 0.35em;
    }
    .whats-new-prose :global(ul),
    .whats-new-prose :global(ol) {
        margin: 0.35em 0;
        padding-inline-start: 1.25em;
        list-style: revert;
    }
    .whats-new-prose :global(a) {
        color: var(--zam-accent-text, #8fa1e2);
        text-decoration: underline;
    }
    .whats-new-prose :global(code) {
        background: rgba(0, 0, 0, 0.25);
        padding: 0.1em 0.3em;
        border-radius: var(--zam-radius-inline);
    }
    .whats-new-prose :global(pre) {
        background: rgba(0, 0, 0, 0.25);
        padding: 0.6em;
        border-radius: var(--zam-radius-lg);
        overflow-x: auto;
    }
</style>

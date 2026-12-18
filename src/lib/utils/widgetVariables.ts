/**
 * The `$name` template variables of a widget url. Shared by buildWidgetUrl
 * (the url the frame loads) and widgetApprovalUrl (the url an approval is keyed
 * by), so the two cannot drift apart. Dependency-free on purpose: widgets.ts
 * and widgetBundle.ts both import this, and importing one from the other would
 * be a cycle.
 */

/**
 * Names the client fills in from the session, never from a widget's data. A
 * data key that spells one of these is ignored.
 */
export const WIDGET_BUILTIN_VARIABLES: readonly string[] = [
    "$matrix_user_id",
    "$matrix_room_id",
    "$matrix_display_name",
    "$matrix_avatar_url",
    "$matrix_widget_id",
    "$org.matrix.msc2873.client_id",
    "$org.matrix.msc2873.client_theme",
    "$org.matrix.msc2873.client_language",
    "$org.matrix.msc3819.matrix_device_id",
    "$org.matrix.msc4039.matrix_base_url",
];

/**
 * The `$name` variables a widget's data supplies. Only string, number and
 * boolean values count, and a name that collides with a built-in is skipped.
 * Values are returned as given; callers encode them.
 */
export function widgetDataVariables(
    data: Record<string, unknown>,
    builtins: Iterable<string>,
): Map<string, string> {
    const taken = new Set(builtins);
    const out = new Map<string, string>();
    for (const [key, value] of Object.entries(data)) {
        if (
            typeof value !== "string" &&
            typeof value !== "number" &&
            typeof value !== "boolean"
        ) {
            continue;
        }
        const name = `$${key}`;
        if (taken.has(name) || out.has(name)) continue;
        out.set(name, String(value));
    }
    return out;
}

function escapeRegExp(s: string): string {
    return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Replaces every name in `vars` that occurs in `url` with its value, in one
 * pass. The longest names are tried first, so a short name never matches
 * inside a longer one, and replaced text is never scanned again.
 */
export function substituteWidgetVariables(
    url: string,
    vars: ReadonlyMap<string, string>,
): string {
    if (vars.size === 0) return url;
    const names = [...vars.keys()]
        .sort((a, b) => b.length - a.length)
        .map(escapeRegExp);
    return url.replace(
        new RegExp(names.join("|"), "g"),
        (m) => vars.get(m) ?? m,
    );
}

/**
 * The url with only the widget's data variables filled in. Built-in variables
 * stay literal, so the result changes exactly when the data changes the url
 * the frame loads from the widget's own template. Used as the approval key.
 */
export function widgetUrlWithDataVariables(
    url: string,
    data: Record<string, unknown>,
): string {
    // Built-ins map to themselves: they are consumed in the same pass, so a
    // data name cannot match inside one of them.
    const vars = new Map<string, string>(
        WIDGET_BUILTIN_VARIABLES.map((name) => [name, name]),
    );
    for (const [name, value] of widgetDataVariables(
        data,
        WIDGET_BUILTIN_VARIABLES,
    )) {
        vars.set(name, encodeURIComponent(value));
    }
    return substituteWidgetVariables(url, vars);
}

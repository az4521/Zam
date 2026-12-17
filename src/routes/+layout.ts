import { browser } from "$app/environment";
import { loadRuntimeConfig } from "$lib/runtimeConfig";

// Disable SSR - this is a client-side Matrix app
export const ssr = false;
export const prerender = true;

// Deployment settings (config.json) must be in place before the login screen
// or session restore reads them. Not at prerender time: there is no server.
export async function load() {
    if (browser) await loadRuntimeConfig();
    return {};
}

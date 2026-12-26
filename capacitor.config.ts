import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
    appId: "moe.crafty.matrix",
    appName: "Zam",
    webDir: "build",
    android: {
        buildOptions: {
            keystorePath: undefined,
        },
    },
    ios: {
        // The page covers the whole screen (viewport-fit=cover in app.html) and
        // keeps its content clear of the notch and home bar itself.
        contentInset: "never",
    },
    plugins: {
        // Avoids a jump on Android while Capacitor reads the viewport tag.
        SystemBars: {
            initialViewportFitValueHint: "cover",
            // Light icons for the default dark theme, until the page has loaded.
            style: "DARK",
        },
        PushNotifications: {
            presentationOptions: ["badge", "sound", "alert"],
        },
    },
};

export default config;

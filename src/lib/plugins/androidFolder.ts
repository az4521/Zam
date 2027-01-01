/**
 * Folder picking in the Android app, backed by FolderPickerPlugin.java (the
 * Storage Access Framework tree picker). The WebView has neither
 * `showDirectoryPicker` nor `<input webkitdirectory>`, so loading a plugin from
 * a folder goes through here there. The grant is persisted natively, so a
 * folder's tree URI can be re-read later for "Reload".
 */
import { registerPlugin } from "@capacitor/core";
import { base64ToBytes } from "$lib/utils/decryptAttachment";
import { isMobileNative } from "$lib/utils/mobileNative";

interface PickedFolder {
    cancelled?: boolean;
    uri?: string;
    files?: { path: string; data: string }[];
}

interface FolderPickerPlugin {
    pick(): Promise<PickedFolder>;
    read(options: { uri: string }): Promise<PickedFolder>;
}

const FolderPicker = registerPlugin<FolderPickerPlugin>("FolderPicker");

export function canPickAndroidFolder(): boolean {
    try {
        return isMobileNative();
    } catch {
        return false;
    }
}

function toFiles(res: PickedFolder): Map<string, Blob> {
    const out = new Map<string, Blob>();
    for (const f of res.files ?? [])
        out.set(f.path, new Blob([base64ToBytes(f.data)]));
    return out;
}

/** Ask for a folder; null when the user cancels. */
export async function pickAndroidFolder(): Promise<{
    uri: string;
    files: Map<string, Blob>;
} | null> {
    const res = await FolderPicker.pick();
    if (res.cancelled || !res.uri) return null;
    return { uri: res.uri, files: toFiles(res) };
}

/** Re-read a folder picked earlier. Throws when it's gone or no longer granted. */
export async function readAndroidFolder(
    uri: string,
): Promise<Map<string, Blob>> {
    return toFiles(await FolderPicker.read({ uri }));
}

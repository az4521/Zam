/**
 * The phone's photos and videos in the Android and iOS apps, backed by
 * GalleryPlugin.java and GalleryPlugin.swift. Browsers have no such list:
 * `galleryAvailable()` is false there, and also in an older app that runs a
 * newer web bundle.
 */
import { Capacitor, registerPlugin } from "@capacitor/core";
import { isIos, isMobileNative } from "$lib/utils/mobileNative";
import { releaseNativeStagedFile } from "$lib/utils/nativeSharedFile";

export interface GalleryItem {
    /** content:// address on Android, ph:// on iOS; unique per photo. */
    uri: string;
    video: boolean;
    /** The name, type and size come with the file on iOS (size is 0 here). */
    name?: string;
    mimeType?: string;
    size: number;
    durationMs?: number;
}

/** `reading`: picked, but its file is still being read. */
export type GalleryPickState = "reading" | "picked";

/** `limited`: the user shares only some photos (iOS, and Android 14 on). */
export type GalleryAccess = "granted" | "limited" | "denied";

interface GalleryPlugin {
    access(): Promise<{ access: GalleryAccess }>;
    requestAccess(): Promise<{ access: GalleryAccess }>;
    openSettings(): Promise<void>;
    list(options: {
        offset: number;
        limit: number;
    }): Promise<{ items: GalleryItem[] }>;
    thumbnail(options: {
        uri: string;
        size: number;
    }): Promise<{ data: string }>;
    /** iOS only: writes the file where the page can read it. */
    open(options: { uri: string }): Promise<{
        path: string;
        name: string;
        mimeType: string;
        size: number;
    }>;
}

const Gallery = registerPlugin<GalleryPlugin>("Gallery");

export function galleryAvailable(): boolean {
    try {
        return isMobileNative() && Capacitor.isPluginAvailable("Gallery");
    } catch {
        return false;
    }
}

export async function galleryAccess(): Promise<GalleryAccess> {
    return (await Gallery.access()).access;
}

export async function requestGalleryAccess(): Promise<GalleryAccess> {
    return (await Gallery.requestAccess()).access;
}

export function openGallerySettings(): Promise<void> {
    return Gallery.openSettings();
}

export async function listGallery(
    offset: number,
    limit: number,
): Promise<GalleryItem[]> {
    return (await Gallery.list({ offset, limit })).items;
}

/** A small JPEG of the item, as a data: URL. */
export async function galleryThumbnail(uri: string): Promise<string> {
    const { data } = await Gallery.thumbnail({ uri, size: 320 });
    return `data:image/jpeg;base64,${data}`;
}

// The iOS file server reads a whole response into memory, so it is asked for
// long videos in pieces.
const IOS_CHUNK = 8 * 1024 * 1024;

async function fetchPart(url: string, headers?: HeadersInit): Promise<Blob> {
    const res = await fetch(url, { headers });
    if (!res.ok) throw new Error(`gallery read failed: ${res.status}`);
    return res.blob();
}

async function readInParts(url: string, size: number): Promise<Blob> {
    const parts: Blob[] = [];
    for (let at = 0; at < size; at += IOS_CHUNK) {
        const last = Math.min(at + IOS_CHUNK, size) - 1;
        const part = await fetchPart(url, { Range: `bytes=${at}-${last}` });
        if (part.size !== last - at + 1)
            throw new Error("gallery read was cut short");
        parts.push(part);
    }
    return new Blob(parts);
}

/** Read the original. Throws when it is gone or could not be read whole. */
export async function readGalleryFile(item: GalleryItem): Promise<File> {
    if (isIos()) {
        const staged = await Gallery.open({ uri: item.uri });
        try {
            const blob = await readInParts(
                Capacitor.convertFileSrc(staged.path),
                staged.size,
            );
            if (blob.size === 0) throw new Error("gallery file is empty");
            return new File([blob], staged.name, { type: staged.mimeType });
        } finally {
            await releaseNativeStagedFile(staged.path);
        }
    }
    const blob = await fetchPart(Capacitor.convertFileSrc(item.uri));
    // The local server ends the response early when reading fails.
    if (blob.size === 0 || blob.size < item.size)
        throw new Error("gallery read was cut short");
    return new File([blob], item.name || (item.video ? "video" : "photo"), {
        type: item.mimeType || blob.type,
    });
}

/** Add a page to the list. A photo taken meanwhile shifts the pages, so the next
 *  one can repeat items that are already there. */
export function appendGalleryPage(
    items: GalleryItem[],
    page: GalleryItem[],
): GalleryItem[] {
    const known = new Set(items.map((item) => item.uri));
    return [...items, ...page.filter((item) => !known.has(item.uri))];
}

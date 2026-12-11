/**
 * Widget `upload_file` (MSC4039) bodies are typed `XMLHttpRequestBodyInit`:
 * a Blob or File, an ArrayBuffer or typed array, FormData, URLSearchParams or
 * a string. Our upload path takes a File, so every allowed body is turned into
 * one here, with the content type an XHR send of the same body would use.
 */

const DEFAULT_NAME = "upload";

/**
 * Realm-independent type check. A popped-out widget window builds its body in
 * its own JS realm, so `instanceof` against this realm's constructors is false
 * even for a genuine File/Blob/ArrayBuffer/etc. The toString tag is the same in
 * every realm.
 */
function tagOf(body: unknown): string {
    return Object.prototype.toString.call(body);
}

export async function widgetUploadBodyToFile(body: unknown): Promise<File> {
    const tag = tagOf(body);
    if (tag === "[object File]") {
        // Only a File from this realm is returned as is. A foreign-realm File
        // is re-wrapped so the result is always a local File.
        if (body instanceof File) return body;
        const file = body as File;
        return new File([file], file.name, { type: file.type });
    }
    if (tag === "[object Blob]")
        return new File([body as Blob], DEFAULT_NAME, {
            type: (body as Blob).type,
        });
    if (tag === "[object ArrayBuffer]" || ArrayBuffer.isView(body))
        return new File([body as BlobPart], DEFAULT_NAME, {
            type: "application/octet-stream",
        });
    if (typeof body === "string")
        return new File([body], DEFAULT_NAME, {
            type: "text/plain;charset=UTF-8",
        });
    if (tag === "[object URLSearchParams]")
        return new File([(body as URLSearchParams).toString()], DEFAULT_NAME, {
            type: "application/x-www-form-urlencoded;charset=UTF-8",
        });
    if (tag === "[object FormData]") {
        // Response encodes it as multipart/form-data with its boundary, which
        // is what XHR would have sent.
        const blob = await new Response(body as FormData).blob();
        return new File([blob], DEFAULT_NAME, { type: blob.type });
    }
    throw new Error("widget upload body is not a supported type");
}

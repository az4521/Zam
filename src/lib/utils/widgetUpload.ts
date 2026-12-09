/**
 * Widget `upload_file` (MSC4039) bodies are typed `XMLHttpRequestBodyInit`:
 * a Blob or File, an ArrayBuffer or typed array, FormData, URLSearchParams or
 * a string. Our upload path takes a File, so every allowed body is turned into
 * one here, with the content type an XHR send of the same body would use.
 */

const DEFAULT_NAME = "upload";

export async function widgetUploadBodyToFile(body: unknown): Promise<File> {
    if (body instanceof File) return body;
    if (body instanceof Blob)
        return new File([body], DEFAULT_NAME, { type: body.type });
    if (body instanceof ArrayBuffer || ArrayBuffer.isView(body))
        return new File([body as BlobPart], DEFAULT_NAME, {
            type: "application/octet-stream",
        });
    if (typeof body === "string")
        return new File([body], DEFAULT_NAME, {
            type: "text/plain;charset=UTF-8",
        });
    if (body instanceof URLSearchParams)
        return new File([body.toString()], DEFAULT_NAME, {
            type: "application/x-www-form-urlencoded;charset=UTF-8",
        });
    if (body instanceof FormData) {
        // Response encodes it as multipart/form-data with its boundary, which
        // is what XHR would have sent.
        const blob = await new Response(body).blob();
        return new File([blob], DEFAULT_NAME, { type: blob.type });
    }
    throw new Error("widget upload body is not a supported type");
}

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ConnectionError, HttpApiEvent, createClient } from "matrix-js-sdk";
import { t } from "$lib/i18n";
import { matrixErrorMessage } from "$lib/utils/knock";
import { mediaUploadsInFlight, uploadToMediaRepo } from "./mediaUpload";

/** Every request made, oldest first; the test answers each by hand. */
let requests: FakeXhr[] = [];

class FakeXhr {
    upload: {
        onprogress?: (ev: { loaded: number; total: number }) => void;
    } = {};
    onload?: () => void;
    onerror?: () => void;
    onabort?: () => void;
    status = 0;
    responseText = "";
    responseURL = "";
    url = new URL("about:blank");
    headers: Record<string, string> = {};

    constructor() {
        requests.push(this);
    }
    open(_method: string, url: string) {
        this.url = new URL(url);
    }
    setRequestHeader(name: string, value: string) {
        this.headers[name] = value;
    }
    send() {}
    abort() {
        this.onabort?.();
    }
    getResponseHeader() {
        return "application/json";
    }
    getAllResponseHeaders() {
        return "content-type: application/json\r\n";
    }
    respond(status: number, body: unknown) {
        this.status = status;
        this.responseText =
            typeof body === "string" ? body : JSON.stringify(body);
        this.onload?.();
    }
}

const OK = { content_uri: "mxc://hs.example/a" };

function makeClient(opts: Partial<Parameters<typeof createClient>[0]> = {}) {
    return createClient({
        baseUrl: "https://hs.example",
        accessToken: "old-token",
        ...opts,
    });
}

/** A signed-in OAuth session whose provider answers a refresh with `answer`. */
function makeOAuthClient(answer: () => Promise<Response>) {
    const issuer = "https://auth.example/";
    const metadata = {
        issuer,
        authorization_endpoint: `${issuer}authorize`,
        token_endpoint: `${issuer}token`,
        revocation_endpoint: `${issuer}revoke`,
        registration_endpoint: `${issuer}registration`,
        response_modes_supported: ["query", "fragment"],
        response_types_supported: ["code"],
        grant_types_supported: ["authorization_code", "refresh_token"],
        code_challenge_methods_supported: ["S256"],
    };
    const fetchFn = vi.fn(async (input: RequestInfo | URL) =>
        String(input) === metadata.token_endpoint
            ? answer()
            : Response.json(metadata),
    );
    vi.stubGlobal("fetch", fetchFn);
    const client = makeClient({
        userId: "@a:hs.example",
        deviceId: "DEV",
        refreshToken: "refresh-1",
        oauthClientId: "client-1",
        onTokenRefresh: () => {},
        fetchFn,
    });
    return { client, fetchFn };
}

/** The request number `n` (from 1), once the client has made it. */
async function request(n: number): Promise<FakeXhr> {
    await vi.waitFor(() => expect(requests).toHaveLength(n));
    return requests[n - 1];
}

const file = () => new File(["hello"], "my file.txt", { type: "text/plain" });

beforeEach(() => {
    requests = [];
    vi.stubGlobal("XMLHttpRequest", FakeXhr);
});
afterEach(() => {
    vi.unstubAllGlobals();
});

describe("uploadToMediaRepo", () => {
    it("makes the request the SDK makes", async () => {
        const client = makeClient();
        const sdk = client.uploadContent(file());
        const sdkRequest = await request(1);
        const ours = uploadToMediaRepo(client, file());
        const ourRequest = await request(2);
        expect(ourRequest.url.href).toBe(sdkRequest.url.href);
        expect(ourRequest.headers).toEqual(sdkRequest.headers);
        expect(ourRequest.headers).toEqual({
            Authorization: "Bearer old-token",
            "Content-Type": "text/plain",
        });
        ourRequest.respond(200, OK);
        await expect(ours).resolves.toEqual(OK);
        sdk.catch(() => {});
        client.cancelUpload(sdk);
    });

    it("puts the token in the URL when the client does not use the header", async () => {
        const client = makeClient({ useAuthorizationHeader: false });
        const upload = uploadToMediaRepo(client, file());
        const sent = await request(1);
        expect(sent.url.searchParams.get("access_token")).toBe("old-token");
        expect(sent.headers).not.toHaveProperty("Authorization");
        sent.respond(200, OK);
        await upload;
    });

    it("keeps the file name from the server when asked to", async () => {
        const upload = uploadToMediaRepo(makeClient(), file(), {
            name: "secret.txt",
            type: "application/octet-stream",
            includeFilename: false,
        });
        const sent = await request(1);
        expect(sent.url.search).toBe("");
        expect(sent.headers["Content-Type"]).toBe("application/octet-stream");
        sent.respond(200, OK);
        await upload;
    });

    it("sends a file without a type as octet-stream", async () => {
        const upload = uploadToMediaRepo(makeClient(), new Blob(["x"]));
        const sent = await request(1);
        expect(sent.headers["Content-Type"]).toBe("application/octet-stream");
        expect(sent.url.search).toBe("");
        sent.respond(200, OK);
        await upload;
    });

    it("refreshes an expired token and uploads again", async () => {
        const { client } = makeOAuthClient(async () =>
            Response.json({
                token_type: "Bearer",
                access_token: "new-token",
                refresh_token: "refresh-2",
                expires_in: 300,
            }),
        );
        const upload = uploadToMediaRepo(client, file());
        (await request(1)).respond(401, {
            errcode: "M_UNKNOWN_TOKEN",
            error: "expired",
            soft_logout: true,
        });
        const second = await request(2);
        expect(second.headers.Authorization).toBe("Bearer new-token");
        second.respond(200, OK);
        await expect(upload).resolves.toEqual(OK);
        expect(requests).toHaveLength(2);
    });

    it("rejects with the server's error and its data", async () => {
        const client = makeClient();
        const loggedOut = vi.fn();
        client.on(HttpApiEvent.SessionLoggedOut, loggedOut);
        const upload = uploadToMediaRepo(client, file());
        (await request(1)).respond(413, {
            errcode: "M_TOO_LARGE",
            error: "too large",
        });
        await expect(upload).rejects.toMatchObject({
            errcode: "M_TOO_LARGE",
            httpStatus: 413,
        });
        expect(loggedOut).not.toHaveBeenCalled();
    });

    it.each([
        ["a network error", (xhr: FakeXhr) => xhr.onerror?.()],
        ["an empty answer", (xhr: FakeXhr) => xhr.respond(200, "")],
        [
            "an answer that is no JSON",
            (xhr: FakeXhr) => xhr.respond(200, "<p>"),
        ],
        ["a broken error body", (xhr: FakeXhr) => xhr.respond(502, "<p>")],
    ])("says the upload was interrupted after %s", async (_name, fail) => {
        const upload = uploadToMediaRepo(makeClient(), file());
        fail(await request(1));
        const error = await upload.catch((e) => e);
        expect(error).toBeInstanceOf(ConnectionError);
        expect(matrixErrorMessage(error, "fallback")).toBe(
            t("media.uploadInterrupted"),
        );
    });

    it("counts the uploads in flight", async () => {
        const client = makeClient();
        expect(mediaUploadsInFlight()).toBe(0);

        const done = uploadToMediaRepo(client, file());
        expect(mediaUploadsInFlight()).toBe(1);
        (await request(1)).respond(200, OK);
        await done;
        expect(mediaUploadsInFlight()).toBe(0);

        const failed = uploadToMediaRepo(client, file());
        expect(mediaUploadsInFlight()).toBe(1);
        (await request(2)).onerror?.();
        await expect(failed).rejects.toThrow();
        expect(mediaUploadsInFlight()).toBe(0);

        const abortController = new AbortController();
        const aborted = uploadToMediaRepo(client, file(), { abortController });
        await request(3);
        expect(mediaUploadsInFlight()).toBe(1);
        abortController.abort();
        await expect(aborted).rejects.toMatchObject({ name: "AbortError" });
        expect(mediaUploadsInFlight()).toBe(0);
    });

    it("stops at once when aborted during a token refresh", async () => {
        const { client, fetchFn } = makeOAuthClient(
            () => new Promise(() => {}),
        );
        const abortController = new AbortController();
        const upload = uploadToMediaRepo(client, file(), { abortController });
        (await request(1)).respond(401, {
            errcode: "M_UNKNOWN_TOKEN",
            error: "expired",
        });
        // The metadata, then the refresh that never ends.
        await vi.waitFor(() => expect(fetchFn).toHaveBeenCalledTimes(2));
        abortController.abort();
        await expect(upload).rejects.toMatchObject({ name: "AbortError" });
        expect(mediaUploadsInFlight()).toBe(0);
        expect(requests).toHaveLength(1);
    });
});

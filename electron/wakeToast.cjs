// The Windows toast of a notification shown while Zam is quit. It can be used
// from the Action Center days later, when the process that showed it is gone:
// Windows then starts Zam with `-Embedding` and hands over the toast's
// arguments and what was typed. So everything needed is in those arguments;
// Electron's own toast puts nothing in them for a click.

/** What Windows passes to a program it starts for a toast. */
const TOAST_START_FLAG = "-Embedding";

const FIELDS = ["roomId", "eventId", "userId", "unsentReply"];

function pick(data) {
    const picked = {};
    for (const field of FIELDS)
        if (typeof data?.[field] === "string") picked[field] = data[field];
    return picked;
}

function escapeXml(text) {
    return (
        String(text)
            .toWellFormed()
            // Not allowed in XML 1.0, even escaped: the toast would not show.
            // eslint-disable-next-line no-control-regex
            .replace(
                /[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g,
                "",
            )
            .replace(
                /[&<>"\n\r\t]/g,
                (c) =>
                    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[
                        c
                    ] ?? `&#${c.charCodeAt(0)};`,
            )
    );
}

/** `type` and `tag` are what Electron itself looks for, to raise the event on
 *  the Notification with that id while it is still there. */
function toastArguments(type, id, data) {
    const encoded = Buffer.from(JSON.stringify(pick(data))).toString(
        "base64url",
    );
    return `type=${type}&tag=${id}&data=${encoded}`;
}

/** Same look as Electron's own toast. `growing` adds a line for later messages,
 *  which reads "{more}" until setToastText (windowsPush.cjs) fills it. */
function wakeToastXml({
    id,
    title,
    body,
    silent,
    canReply,
    growing,
    icon,
    data,
}) {
    const args = (type) => escapeXml(toastArguments(type, id, data));
    const image = icon
        ? `<image placement="appLogoOverride" hint-crop="none" src="${escapeXml(icon)}"/>`
        : "";
    const actions = canReply
        ? `<actions><input id="reply" type="text" placeHolderContent="Reply…"/>` +
          `<action activationType="foreground" arguments="${args("reply")}" content="Reply" hint-inputId="reply"/></actions>`
        : "";
    return (
        `<toast launch="${args("click")}"><visual><binding template="ToastGeneric">` +
        `<text>${escapeXml(title)}</text><text>${escapeXml(body)}</text>${growing ? "<text>{more}</text>" : ""}${image}` +
        `</binding></visual>${actions}${silent ? `<audio silent="true"/>` : ""}</toast>`
    );
}

/**
 * What Notification.handleActivation reports.
 * @returns {{ id: string, data: object, text: string | null }} `text` is null
 *   for a click; `data` is empty for a toast that is not one of ours
 */
function parseActivation(details) {
    const params = new URLSearchParams(String(details?.arguments ?? ""));
    let data = {};
    try {
        data = pick(
            JSON.parse(Buffer.from(params.get("data") ?? "", "base64url")),
        );
    } catch {
        // Not from us.
    }
    return {
        id: params.get("tag") ?? "",
        data,
        text:
            details?.type === "reply" && data.roomId
                ? String(details.reply ?? "")
                : null,
    };
}

module.exports = { TOAST_START_FLAG, wakeToastXml, parseActivation };

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { wakeToastXml, parseActivation } = require("./wakeToast.cjs");

const data = { roomId: "!a&b:x", eventId: "$e", userId: "@me:x", other: 1 };
const toast = (more) =>
    wakeToastXml({ id: "id-1", title: "T", body: "B", data, ...more });
/** The arguments as Windows hands them back: with the XML escapes undone. */
const argumentsIn = (xml, attribute) =>
    xml.match(new RegExp(`${attribute}="([^"]*)"`))[1].replaceAll("&amp;", "&");

test("a click and a reply name the room without the process", () => {
    const xml = toast({ canReply: true });
    const ids = { roomId: "!a&b:x", eventId: "$e", userId: "@me:x" };
    assert.deepEqual(
        parseActivation({
            type: "click",
            arguments: argumentsIn(xml, "launch"),
        }),
        { id: "id-1", data: ids, text: null },
    );
    assert.deepEqual(
        parseActivation({
            type: "reply",
            reply: "hé",
            arguments: argumentsIn(xml, " arguments"),
        }),
        { id: "id-1", data: ids, text: "hé" },
    );
});

test("a reply that did not go out travels with its notification", () => {
    const xml = toast({ data: { ...data, unsentReply: 'a "<b>" 😀\nc' } });
    const { data: back } = parseActivation({
        type: "click",
        arguments: argumentsIn(xml, "launch"),
    });
    assert.equal(back.unsentReply, 'a "<b>" 😀\nc');
});

test("message text cannot break or add to the toast", () => {
    const xml = toast({ title: '</text><action a="', body: "a\u0000b\ud800" });
    assert.ok(xml.includes("&lt;/text&gt;&lt;action a=&quot;"));
    assert.ok(xml.includes("<text>ab\ufffd</text>"));
    assert.ok(!xml.includes("<actions>"));
});

test("only a growing toast has the line for later messages", () => {
    assert.ok(toast({ growing: true }).includes("<text>{more}</text>"));
    assert.ok(!toast({}).includes("{more}"));
});

test("a toast from elsewhere is a plain click", () => {
    for (const details of [
        undefined,
        { type: "click", arguments: "" },
        { type: "reply", reply: "x", arguments: "type=reply&tag=q" },
        { type: "click", arguments: "type=click&data=bm8" },
    ]) {
        const { data: none, text } = parseActivation(details);
        assert.deepEqual(none, {});
        assert.equal(text, null);
    }
});

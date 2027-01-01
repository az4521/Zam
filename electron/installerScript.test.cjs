// Run with: node --test electron/installerScript.test.cjs

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

// Only commands: the comments in the script name the very things it must avoid.
const kills = fs
    .readFileSync(path.join(__dirname, "installer.nsh"), "utf8")
    .split(/\r?\n/)
    .filter((line) => !line.trim().startsWith(";") && /taskkill/i.test(line));

test("the script still has the kills these tests are about", () => {
    assert.ok(kills.length > 0);
});

test("never kills a process tree: the installer is a child of Zam", () => {
    assert.deepEqual(
        kills.filter((line) => /\s\/T\b/i.test(line)),
        [],
    );
});

test("goes through cmd wherever %USERNAME% must be expanded", () => {
    assert.deepEqual(
        kills.filter(
            (line) =>
                line.includes("%USERNAME%") && !line.includes('"$CmdPath" /C'),
        ),
        [],
    );
});

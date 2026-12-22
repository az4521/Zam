import { describe, expect, it } from "vitest";
import { assignCameras, buildVideoTiles } from "./videoTiles";

const cam = (userId: string, device: string, isLocal = false) => ({
    userId,
    identity: `${userId}:${device}`,
    source: "camera" as const,
    isLocal,
    track: null,
});
const people = [
    { userId: "@a:hs", deviceId: "PHONE" },
    { userId: "@b:hs", deviceId: "PC" },
];

describe("assignCameras", () => {
    it("shows the camera of a user's second device on their tile", () => {
        const tiles = buildVideoTiles([cam("@a:hs", "LAPTOP")]);
        const { byUser, extra } = assignCameras(people, tiles);
        expect(byUser.get("@a:hs")?.identity).toBe("@a:hs:LAPTOP");
        expect(byUser.has("@b:hs")).toBe(false);
        expect(extra).toEqual([]);
    });

    it("gives a second camera of the same user its own tile", () => {
        const tiles = buildVideoTiles([
            cam("@a:hs", "LAPTOP", true),
            cam("@a:hs", "PHONE"),
        ]);
        const { byUser, extra } = assignCameras(people, tiles);
        expect(byUser.get("@a:hs")?.identity).toBe("@a:hs:PHONE");
        expect(extra.map((t) => t.identity)).toEqual(["@a:hs:LAPTOP"]);
    });
});

import { describe, it, expect } from "vitest";
import { homeLastRoomKey, HOME_KEY, HOME_DMS_KEY } from "./homeLastRoom";

describe("homeLastRoomKey", () => {
    it("uses the space id for a space, whatever the section", () => {
        expect(homeLastRoomKey("!space:server", true, "dms")).toBe(
            "!space:server",
        );
        expect(homeLastRoomKey("!space:server", false, "rooms")).toBe(
            "!space:server",
        );
    });

    it("keeps the single Home key when the split is off", () => {
        expect(homeLastRoomKey(null, false, "rooms")).toBe(HOME_KEY);
        expect(homeLastRoomKey(null, false, "dms")).toBe(HOME_KEY);
    });

    it("gives each Home section its own key when split", () => {
        expect(homeLastRoomKey(null, true, "rooms")).toBe(HOME_KEY);
        expect(homeLastRoomKey(null, true, "dms")).toBe(HOME_DMS_KEY);
        expect(HOME_DMS_KEY).not.toBe(HOME_KEY);
    });
});

describe("the # section", () => {
    it("remembers its own room, split or not", () => {
        expect(homeLastRoomKey(null, false, "outside")).not.toBe(
            homeLastRoomKey(null, false, "rooms"),
        );
        expect(homeLastRoomKey(null, true, "outside")).toBe(
            homeLastRoomKey(null, false, "outside"),
        );
    });
});

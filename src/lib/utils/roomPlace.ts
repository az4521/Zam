import { t } from "$lib/i18n";

export interface RoomPlace {
    isDirect: boolean;
    memberCount: number;
    /** Names of the spaces above the room, outermost first. */
    spacePath: string[];
}

/** One line that tells rooms with the same name apart. */
export function roomPlaceLabel(place: RoomPlace): string {
    if (place.isDirect && place.memberCount <= 2)
        return t("forwardMessageDialog.directMessage");
    if (place.isDirect || place.spacePath.length === 0)
        return t("common.memberCount", { count: place.memberCount });
    return place.spacePath.join(" › ");
}

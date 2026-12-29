import { t } from "$lib/i18n";
import type { QuoteLabels } from "./replyQuote";

/** quotedText's words for media, in the app's language. */
export function quoteLabels(): QuoteLabels {
    return {
        sticker: t("messageItem.replyPreviewSticker"),
        image: t("messageItem.replyPreviewImage"),
        video: t("messageItem.replyPreviewVideo"),
        audio: t("messageItem.replyPreviewAudio"),
        file: t("messageItem.replyPreviewFile"),
    };
}

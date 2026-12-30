interface Options {
    /** The chat's scroller, which reaches behind the box. Has `chat-behind-box`. */
    chat: () => HTMLElement | undefined;
    /** Whether the box is over the chat now; otherwise it is below it. */
    floats: () => boolean;
    /** Something else is moving the view, such as a jump to a message. */
    isPaused?: () => boolean;
}

/**
 * Svelte action for the message box of a chat, which is below the chat or floats
 * over its end. Floating, it leaves that much space after the newest message, so
 * that can be scrolled clear of the box.
 *
 * When the box or the chat gets shorter or taller (a longer draft, the on-screen
 * keyboard), what is right above the box stays there. The browser keeps the top
 * edge in place instead, so the newest lines in view end up behind the box.
 */
export function floatOverChat(
    box: HTMLElement,
    { chat: getChat, floats, isPaused }: Options,
) {
    const chat = getChat();
    if (!chat || typeof ResizeObserver === "undefined") return;

    let chatHeight = 0;
    let chatWidth = 0;
    let visibleHeight = 0;
    let scrollTop = 0;

    function onResize() {
        if (!chat) return;
        const covered = floats() ? box.offsetHeight : 0;
        const visible = chat.clientHeight - covered;
        const shorterBy = visibleHeight - visible;
        // Text wraps differently at another width, and a hidden chat has no
        // height: neither says what was right above the box.
        const isComparable =
            chatHeight > 0 &&
            chat.clientHeight > 0 &&
            chatWidth === chat.clientWidth;
        if (chat.clientHeight > 0) {
            // Not its padding: that resizes its content box, which others
            // observe, and the browser reports a loop.
            chat.style.setProperty("--covered-end", `${covered}px`);
        }
        if (shorterBy !== 0 && isComparable && !isPaused?.()) {
            const gap = chat.scrollHeight - chat.scrollTop - chat.clientHeight;
            // Getting taller near the end, the browser has already moved the
            // position up to fit, so go by where it was before.
            const from = shorterBy < 0 && gap < 1 ? scrollTop : chat.scrollTop;
            const to = Math.max(0, from + shorterBy);
            if (Math.abs(chat.scrollTop - to) >= 1) chat.scrollTop = to;
        }
        chatHeight = chat.clientHeight;
        chatWidth = chat.clientWidth;
        visibleHeight = visible;
        scrollTop = chat.scrollTop;
    }

    function onScroll() {
        // With a new height this is the browser's own move, ahead of onResize.
        if (chat && chat.clientHeight === chatHeight)
            scrollTop = chat.scrollTop;
    }
    onResize();
    chat.addEventListener("scroll", onScroll, { passive: true });
    // Runs after layout and before paint, so the wrong position never shows.
    const observer = new ResizeObserver(onResize);
    observer.observe(chat);
    observer.observe(box);

    return {
        destroy() {
            chat.removeEventListener("scroll", onScroll);
            observer.disconnect();
        },
    };
}

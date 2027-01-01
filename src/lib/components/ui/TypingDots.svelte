<!-- Three dots that rise in turn, next to "X is typing". Decorative: the text
     beside it carries the meaning. The reduced-motion rules in app.css stop
     the animation, which leaves three still dots. -->
<span class="typing-dots" aria-hidden="true"><i></i><i></i><i></i></span>

<style>
    .typing-dots {
        display: inline-flex;
        flex: none;
        align-items: center;
        gap: 3px;
    }
    i {
        width: 4px;
        height: 4px;
        border-radius: 9999px;
        background: currentColor;
        animation: typing-dot 1.2s infinite ease-in-out;
    }
    i:nth-child(2) {
        animation-delay: 0.15s;
    }
    i:nth-child(3) {
        animation-delay: 0.3s;
    }
    @keyframes typing-dot {
        0%,
        60%,
        100% {
            opacity: 0.4;
            transform: translateY(0);
        }
        30% {
            opacity: 1;
            transform: translateY(-3px);
        }
    }
</style>

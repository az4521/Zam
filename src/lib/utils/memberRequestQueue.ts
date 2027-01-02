/**
 * Collects "this member is missing" requests made while the UI renders and
 * hands them over in batches, so a screen of unknown senders costs one pass
 * instead of one call per name and avatar read.
 */
export class MemberRequestQueue<R extends object> {
    private waiting = new Map<R, Set<string>>();
    private timer: ReturnType<typeof setTimeout> | null = null;

    constructor(
        private readonly load: (room: R, userIds: string[]) => void,
        private readonly delayMs = 50,
        private readonly batchSize = 100,
    ) {}

    request(room: R, userId: string): void {
        let ids = this.waiting.get(room);
        if (!ids) this.waiting.set(room, (ids = new Set()));
        ids.add(userId);
        this.timer ??= setTimeout(() => this.flush(), this.delayMs);
    }

    /** Forget everything not handed over yet (the session ended). */
    clear(): void {
        if (this.timer !== null) clearTimeout(this.timer);
        this.timer = null;
        this.waiting.clear();
    }

    private flush(): void {
        const batch = this.waiting;
        this.waiting = new Map();
        this.timer = null;
        for (const [room, set] of batch) {
            const ids = [...set];
            for (let i = 0; i < ids.length; i += this.batchSize)
                this.load(room, ids.slice(i, i + this.batchSize));
        }
    }
}

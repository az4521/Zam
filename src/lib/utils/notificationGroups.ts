export interface DayGroup<T> {
    label: string;
    items: T[];
}

/** Splits a list that is sorted by time into runs that share a day label. */
export function groupByDay<T extends { ts: number }>(
    items: readonly T[],
    dayLabel: (ts: number) => string,
): DayGroup<T>[] {
    const groups: DayGroup<T>[] = [];
    for (const item of items) {
        const label = dayLabel(item.ts);
        const current = groups.at(-1);
        if (current?.label === label) current.items.push(item);
        else groups.push({ label, items: [item] });
    }
    return groups;
}

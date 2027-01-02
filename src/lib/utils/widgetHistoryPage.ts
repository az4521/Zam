/**
 * How many events a widget history read asks the server for in one page. The
 * server may send fewer: continuwuity never sends more than 100.
 */

/** The check for events newer than the cached ones: there are few. */
const TOP_CHECK_SIZE = 100;
const FIRST_PAGE_SIZE = 500;
const MAX_PAGE_SIZE = 1000;

export interface HistoryPageRequest {
    /** The walk looks for events the cache already holds. */
    cached: boolean;
    /** Every event the server sends is a match. */
    exact: boolean;
    /** Matches still wanted; Infinity for all of them. */
    wanted: number;
    /** Pages fetched before this one. */
    pages: number;
}

export function historyPageSize(req: HistoryPageRequest): number {
    if (req.cached && req.pages === 0) return TOP_CHECK_SIZE;
    if (req.exact)
        return Math.min(Math.max(req.wanted, TOP_CHECK_SIZE), MAX_PAGE_SIZE);
    return req.pages === 0 ? FIRST_PAGE_SIZE : MAX_PAGE_SIZE;
}

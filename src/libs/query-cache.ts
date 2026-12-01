/**
 * A tiny shared cache for GET requests that several components need
 * (communities, popular posts, ...). Same key = one network request, no matter
 * how many components ask, and the result is reused until it goes stale.
 *
 * Deliberately dependency-free. If you later want devtools, pagination helpers or
 * optimistic updates, swap this for TanStack Query: `useQuery` below has the same shape.
 */

export type QueryState<T> = {
    data: T | undefined;
    error: string | null;
    loading: boolean;
    /** ms timestamp of the last successful load; 0 = never loaded or invalidated */
    updatedAt: number;
};

const EMPTY: QueryState<never> = { data: undefined, error: null, loading: false, updatedAt: 0 };

const states = new Map<string, QueryState<unknown>>();
const inflight = new Map<string, Promise<void>>();
const listeners = new Map<string, Set<() => void>>();

function emit(key: string) {
    listeners.get(key)?.forEach((listener) => listener());
}

function put<T>(key: string, next: QueryState<T>) {
    states.set(key, next);
    emit(key);
}

export function getQueryState<T>(key: string): QueryState<T> {
    return (states.get(key) as QueryState<T> | undefined) ?? EMPTY;
}

export function getEmptyQueryState<T>(): QueryState<T> {
    return EMPTY;
}

export function subscribeQuery(key: string, listener: () => void): () => void {
    let set = listeners.get(key);
    if (!set) listeners.set(key, (set = new Set()));
    set.add(listener);
    return () => {
        set.delete(listener);
    };
}

export function isQueryInflight(key: string): boolean {
    return inflight.has(key);
}

export function fetchQuery<T>(key: string, fetcher: () => Promise<T>): Promise<void> {
    const existing = inflight.get(key);
    if (existing) return existing;

    put(key, { ...getQueryState<T>(key), loading: true, error: null });

    const promise = fetcher()
        .then((data) => put(key, { data, error: null, loading: false, updatedAt: Date.now() }))
        .catch((err: unknown) => {
            console.error(err);
            put(key, { ...getQueryState<T>(key), loading: false, error: "Couldn't load this. Try again." });
        })
        .finally(() => {
            inflight.delete(key);
        });

    inflight.set(key, promise);
    return promise;
}

/** Marks every key that starts with `prefix` as stale; mounted components refetch. */
export function invalidateQuery(prefix: string) {
    for (const [key, state] of states) {
        if (key.startsWith(prefix)) put(key, { ...state, updatedAt: 0, error: null });
    }
}

/** Forget everything. Call on sign-out so the next user never sees the last user's data. */
export function clearQueryCache() {
    states.clear();
    inflight.clear();
    for (const key of listeners.keys()) emit(key);
}

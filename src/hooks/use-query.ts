"use client";

import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import {
    fetchQuery,
    getEmptyQueryState,
    getQueryState,
    isQueryInflight,
    subscribeQuery,
    type QueryState,
} from "@/libs/query-cache";

interface UseQueryOptions {
    /** How long a result counts as fresh. Default 60 s. */
    staleMs?: number;
    enabled?: boolean;
}

export function useQuery<T>(key: string, fetcher: () => Promise<T>, options: UseQueryOptions = {}) {
    const { staleMs = 60_000, enabled = true } = options;

    const fetcherRef = useRef(fetcher);
    useEffect(() => {
        fetcherRef.current = fetcher;
    });

    const subscribe = useCallback((listener: () => void) => subscribeQuery(key, listener), [key]);
    const state: QueryState<T> = useSyncExternalStore(
        subscribe,
        () => getQueryState<T>(key),
        () => getEmptyQueryState<T>()
    );

    useEffect(() => {
        if (!enabled || isQueryInflight(key)) return;
        if (state.error) return; // a failed load is retried only through refetch(), never in a loop
        if (state.updatedAt !== 0 && Date.now() - state.updatedAt < staleMs) return;
        void fetchQuery(key, () => fetcherRef.current());
    }, [key, enabled, staleMs, state.updatedAt, state.error]);

    const refetch = useCallback(() => fetchQuery(key, () => fetcherRef.current()), [key]);

    const loading = state.loading || (enabled && state.data === undefined && state.error === null);
    return { data: state.data, error: state.error, loading, refetch };
}

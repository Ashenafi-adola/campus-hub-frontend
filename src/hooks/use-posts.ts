import { useCallback, useEffect, useRef, useState } from "react";
import { getPopularPosts, getPostsPage } from "@/libs/api";
import { Post } from "@/libs/types";
import { FEED_PAGE_SIZE, filtersToQuery, type PostFilters } from "@/libs/post-filters";
import { useQuery } from "@/hooks/use-query";

const PAGE_SIZE = FEED_PAGE_SIZE;
const LOAD_ERROR = "Couldn't load posts. Check your connection and try again.";

/** Offset pagination can shift while the user scrolls, so drop repeats. */
function mergeUnique(prev: Post[], next: Post[]) {
    const seen = new Set(prev.map((p) => p.id));
    return [...prev, ...next.filter((p) => !seen.has(p.id))];
}

/**
 * Fetches posts page by page.
 * `filters` must be referentially stable (usePostFilters memoizes it);
 * when it changes, the list resets and page 1 is fetched again.
 */
export interface InitialPosts {
    posts: Post[];
    hasMore: boolean;
}

export function usePosts(filters: PostFilters, pageSize = PAGE_SIZE, initial?: InitialPosts) {
    const [posts, setPosts] = useState<Post[]>(initial?.posts ?? []);
    const [loading, setLoading] = useState(!initial); // first page / filter change
    const [loadingMore, setLoadingMore] = useState(false); // later pages
    const [error, setError] = useState<string | null>(null);
    const [hasMore, setHasMore] = useState(initial?.hasMore ?? true);

    // Page 1 can arrive already rendered from the server. It is only valid for the
    // filters it was fetched with, so remember them and skip the first client fetch.
    const filtersKey = JSON.stringify(filters);
    const initialKey = useRef<string | null>(initial ? filtersKey : null);

    const nextPage = useRef(initial ? 2 : 1);
    const inFlight = useRef(false);
    const controllerRef = useRef<AbortController | null>(null);

    const fetchPage = useCallback(
        async (reset: boolean) => {
            controllerRef.current?.abort();
            const controller = new AbortController();
            controllerRef.current = controller;
            inFlight.current = true;

            const page = reset ? 1 : nextPage.current;
            if (reset) setLoading(true);
            else setLoadingMore(true);
            setError(null);

            try {
                const data = await getPostsPage(
                    { ...filtersToQuery(filters), page, pageSize },
                    controller.signal
                );
                if (controller.signal.aborted) return;

                setPosts((prev) => (reset ? data.results : mergeUnique(prev, data.results)));
                nextPage.current = page + 1;
                setHasMore(data.next !== null);
            } catch {
                if (controller.signal.aborted) return;
                setError(LOAD_ERROR);
            } finally {
                if (!controller.signal.aborted) {
                    inFlight.current = false;
                    setLoading(false);
                    setLoadingMore(false);
                }
            }
        },
        [filters, pageSize]
    );

    // (Re)start from page 1 whenever the filters change.
    useEffect(() => {
        if (initialKey.current === filtersKey) return; // server-rendered page 1 still matches
        initialKey.current = null;
        nextPage.current = 1;
        setHasMore(true);
        void fetchPage(true);
        return () => controllerRef.current?.abort();
    }, [fetchPage, filtersKey]);

    const loadMore = useCallback(() => {
        if (inFlight.current || !hasMore) return;
        void fetchPage(false);
    }, [fetchPage, hasMore]);

    /** Retries whatever failed: the first page, or the next page. */
    const retry = useCallback(() => {
        void fetchPage(posts.length === 0);
    }, [fetchPage, posts.length]);

    return { posts, loading, loadingMore, error, hasMore, loadMore, retry };
}

export function usePopularPosts() {
    const { data, loading, error } = useQuery("posts:popular", () => getPopularPosts().then((d) => d.results));
    return { posts: data ?? [], loading, error };
}

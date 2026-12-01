import { readSession } from "@/libs/auth/session";
import { apiBaseUrl } from "./api-url";
import { buildQueryString } from "./api-core";
import type { Paginated, Post, PostQuery } from "./types";

/**
 * Server-side API client for Server Components. It reads the session cookie
 * directly, so no token is ever sent to (or through) the browser.
 * proxy.ts refreshes an expiring access token before the page renders.
 */
const API_URL = apiBaseUrl();

/** First page of the feed, or null when it can't be loaded (the client then retries). */
export async function getPostsPageServer(
    params: Omit<PostQuery, "myPosts"> = {}
): Promise<Paginated<Post> | null> {
    const { access } = await readSession();
    if (!access) return null;

    const query = buildQueryString({
        page: params.page,
        page_size: params.pageSize,
        search: params.search,
        ordering: params.ordering,
        post_type: params.postType,
        community: params.community,
        answered: params.answered,
        created_after: params.createdAfter,
    });

    try {
        const res = await fetch(`${API_URL}/posts/${query}`, {
            headers: { Authorization: `Bearer ${access}`, Accept: "application/json" },
            cache: "no-store",
            signal: AbortSignal.timeout(10_000),
        });
        if (!res.ok) return null;
        const data = (await res.json()) as Post[] | Paginated<Post>;
        if (Array.isArray(data)) return { count: data.length, next: null, previous: null, results: data };
        return data;
    } catch {
        return null;
    }
}

import { Suspense } from "react";
import { PostFeedSkeleton } from "@/components/main/laoding-skeletons";
import { HomeFeed } from "@/components/main/posts/home-feed";
import { getPostsPageServer } from "@/libs/api.server";
import { FEED_PAGE_SIZE, filtersToQuery, parseFilters } from "@/libs/post-filters";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/**
 * Server Component: page 1 of the feed is fetched here, next to the API, and sent
 * down with the HTML. The browser no longer waits for JS -> token -> API before
 * it can show posts. Filters live in the URL, so the server reads the same ones.
 */
export default async function CampusHubFeed({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  // Search lives in the site header now, so a stray ?q= must not filter the feed invisibly.
  const filters = { ...parseFilters({ get: (key: string) => first(params[key]) ?? null }), search: "" };

  // The Communities tab shows no posts, so skip the request.
  const page =
    first(params.tab) === "communities"
      ? null
      : await getPostsPageServer({ ...filtersToQuery(filters), page: 1, pageSize: FEED_PAGE_SIZE });
  const initial = page ? { posts: page.results, hasMore: page.next !== null } : undefined;

  return (
    <main className="min-w-0 flex-1 space-y-4 px-0 pt-2 pb-20">
      {/* useSearchParams (inside usePostFilters) requires a Suspense boundary */}
      <Suspense fallback={<PostFeedSkeleton />}>
        <HomeFeed initial={initial} />
      </Suspense>
    </main>
  );
}

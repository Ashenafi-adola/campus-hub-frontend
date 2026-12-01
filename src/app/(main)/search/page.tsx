"use client";

import { SearchX } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo } from "react";
import CommunityCard from "@/components/main/community/community-card";
import { CommunityGridSkeleton, PostFeedSkeleton } from "@/components/main/laoding-skeletons";
import { PostList } from "@/components/main/posts/post-list";
import { EmptyState } from "@/components/shared/ui";
import { useCommunities } from "@/hooks/use-communities";
import { usePosts } from "@/hooks/use-posts";
import { DEFAULT_FILTERS } from "@/libs/post-filters";
import { matchCommunities } from "@/libs/search";

type Tab = "all" | "communities" | "posts";

const TABS: { id: Tab; label: string }[] = [
  { id: "all", label: "All" },
  { id: "communities", label: "Communities" },
  { id: "posts", label: "Posts" },
];

const COMMUNITY_PREVIEW = 6;

const CARD =
  "rounded-2xl border border-neutral-200 bg-white p-4 sm:p-5 dark:border-neutral-800 dark:bg-neutral-900";

function parseTab(value: string | null): Tab {
  return value === "communities" || value === "posts" ? value : "all";
}

function tabHref(q: string, tab: Tab) {
  const params = new URLSearchParams({ q });
  if (tab !== "all") params.set("tab", tab);
  return `/search?${params}`;
}

function CommunityResults({ q, limit }: { q: string; limit?: number }) {
  const { communities, loading, error, refetch } = useCommunities();
  const matches = useMemo(() => matchCommunities(communities, q), [communities, q]);
  const shown = limit ? matches.slice(0, limit) : matches;

  if (loading && communities.length === 0) return <CommunityGridSkeleton count={3} />;
  if (error && communities.length === 0) {
    return (
      <p role="alert" className={`${CARD} text-center text-sm text-red-600 dark:text-red-400`}>
        {error}{" "}
        <button type="button" onClick={() => refetch()} className="font-semibold underline">
          Try again
        </button>
      </p>
    );
  }
  if (matches.length === 0) {
    return (
      <p className={`${CARD} text-center text-sm text-neutral-500 dark:text-neutral-400`}>
        No communities match &ldquo;{q}&rdquo;.
      </p>
    );
  }

  return (
    <>
      <div className="grid max-w-full grid-cols-1 gap-4 overflow-hidden px-0.5 sm:grid-cols-2 xl:grid-cols-3">
        {shown.map((community) => (
          <CommunityCard key={community.id} community={community} />
        ))}
      </div>
      {limit && matches.length > limit && (
        <div className="mt-3 text-center">
          <Link
            href={tabHref(q, "communities")}
            replace
            className="text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
          >
            See all {matches.length} communities
          </Link>
        </div>
      )}
    </>
  );
}

function PostResults({ q }: { q: string }) {
  // Posts are searched on the server, across every community.
  const filters = useMemo(() => ({ ...DEFAULT_FILTERS, search: q }), [q]);
  const { posts, loading, loadingMore, error, hasMore, loadMore, retry } = usePosts(filters);

  return (
    <PostList
      posts={posts}
      loading={loading}
      loadingMore={loadingMore}
      error={error}
      hasMore={hasMore}
      onLoadMore={loadMore}
      onRetry={retry}
      emptyState={
        <EmptyState
          icon={SearchX}
          title="No posts found"
          text={`Nothing matched “${q}”. Check the spelling or try fewer words.`}
        />
      }
    />
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="px-1 text-sm font-bold text-neutral-900 dark:text-neutral-100">{children}</h2>;
}

function SearchResults() {
  const params = useSearchParams();
  const q = (params.get("q") ?? "").trim();
  const tab = parseTab(params.get("tab"));

  if (!q) {
    return (
      <EmptyState
        icon={SearchX}
        title="Search CampusHub"
        text="Type in the search bar above to find posts and communities."
      />
    );
  }

  return (
    <>
      <div className={`${CARD} sticky top-3 z-10`}>
        <h1 className="text-lg font-bold text-neutral-900 sm:text-xl dark:text-neutral-100">
          Results for &ldquo;{q}&rdquo;
        </h1>
        <div role="tablist" aria-label="Result type" className="mt-3 flex gap-2">
          {TABS.map((t) => (
            <Link
              key={t.id}
              href={tabHref(q, t.id)}
              replace
              role="tab"
              aria-selected={tab === t.id}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
                tab === t.id
                  ? "bg-indigo-600 text-white"
                  : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700"
              }`}
            >
              {t.label}
            </Link>
          ))}
        </div>
      </div>

      {(tab === "all" || tab === "communities") && (
        <section className="space-y-3" aria-label="Communities">
          {tab === "all" && <SectionTitle>Communities</SectionTitle>}
          <CommunityResults q={q} limit={tab === "all" ? COMMUNITY_PREVIEW : undefined} />
        </section>
      )}

      {(tab === "all" || tab === "posts") && (
        <section className="space-y-3" aria-label="Posts">
          {tab === "all" && <SectionTitle>Posts</SectionTitle>}
          <PostResults q={q} />
        </section>
      )}
    </>
  );
}

export default function SearchPage() {
  return (
    <main className="min-w-0 flex-1 space-y-4 px-0 pt-2 pb-20 md:pb-5">
      <Suspense fallback={<PostFeedSkeleton />}>
        <SearchResults />
      </Suspense>
    </main>
  );
}

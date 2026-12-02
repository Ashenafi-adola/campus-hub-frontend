"use client"
import { PopularPostsSkeleton, PostFeedSkeleton, TrendingCommunitiesSkeleton } from "@/components/main/laoding-skeletons";
import { EmptyNote, SidebarCard, TrendingItem } from "@/components/main/layout/right-side-bar";
import { PostFilterOptions, PostRange, usePostFilters } from "@/components/main/posts/filter";
import { PostList } from "@/components/main/posts/post-list";
import QuestionCard from "@/components/main/posts/post-card";
import { SORTS, TYPE_META } from "@/components/popular/constants";
import { Hero } from "@/components/popular/hero";
import { SideCard } from "@/components/shared/side-card";
import { Chip, EmptyState } from "@/components/shared/ui";
import { usePosts } from "@/hooks/use-posts";
import { useCommunities } from "@/hooks/use-communities";
import { Community, Post, PostType } from "@/libs/types";
import { ChevronDown, ChevronUp, Flame } from "lucide-react";
import Link from "next/link";
import { Suspense, useMemo, useState } from "react";

const RANGES: { id: PostRange; label: string }[] = [
  { id: "day", label: "Today" },
  { id: "week", label: "This week" },
  { id: "month", label: "This month" },
  { id: "all", label: "All time" },
];

const POST_TYPES: PostType[] = ["question", "discussion", "image", "poll"];

// Module-level so the reference stays stable between renders.
const FILTER_OPTIONS: PostFilterOptions = { defaults: { sort: "hot", range: "week" } };

/** Tags have no filter on the API, so a tag opens a search for it. */
const tagHref = (tag: string) => `/search?${new URLSearchParams({ q: tag, tab: "posts" })}`;

/** Hero + podium for the first three posts, then the rest of the loaded pages. */
function renderPopular(list: Post[]) {
  const [first, second, third, ...rest] = list;
  const podium = [second, third].filter(Boolean) as Post[];
  return (
    <>
      <Hero post={first} />
      {podium.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2">
          {podium.map((p) => (
            <QuestionCard key={p.id} post={p} />
          ))}
        </div>
      )}
      {rest.map((p) => (
        <QuestionCard key={p.id} post={p} />
      ))}
    </>
  );
}

function PopularContent() {
  const { communities: communityOptions } = useCommunities();
  const [open, setOpen] = useState(false);
  const { filters, setFilters } = usePostFilters(FILTER_OPTIONS);
  const { posts, loading, loadingMore, error, hasMore, loadMore, retry } = usePosts(filters);

  // Dropdown options come from the shared communities cache, not from the (filtered)
  // posts, otherwise picking a community would shrink the list to just that community.

  const rangeLabel = RANGES.find((r) => r.id === filters.range)?.label.toLowerCase();
  const activeSort = SORTS.find((s) => s.id === filters.sort);
  const hasFilters = filters.type !== "all" || filters.community !== "";

  // Sidebar stats are computed from the posts loaded so far.
  const topTags = useMemo(() => {
    const map = new Map<string, number>();
    posts.forEach((p) => p.tags?.forEach((t) => map.set(t, (map.get(t) ?? 0) + p.upvote)));
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);
  }, [posts]);

  const contributors = useMemo(() => {
    const map = new Map<string, { school: string; points: number }>();
    posts.forEach((p) => {
      const cur = map.get(p.author.username) ?? { school: p.community.name, points: 0 };
      cur.points += p.upvote;
      map.set(p.author.username, cur);
    });
    return Array.from(map.entries())
      .map(([name, v]) => ({ name, ...v }))
      .sort((a, b) => b.points - a.points)
      .slice(0, 4);
  }, [posts]);

  // Keyed by community id: each post carries its own community object,
  // so keying by the object itself never grouped anything.
  const trendingCommunities = useMemo(() => {
    const map = new Map<number, { community: Community; points: number }>();
    posts.forEach((p) => {
      const cur = map.get(p.community.id) ?? { community: p.community, points: 0 };
      cur.points += p.upvote;
      map.set(p.community.id, cur);
    });
    return Array.from(map.values())
      .sort((a, b) => b.points - a.points)
      .slice(0, 3);
  }, [posts]);

  return (
    <div className="min-w-0 flex-1 space-y-4 pb-20 md:pb-5">
      <div className="mx-auto flex w-full gap-2 px-0 py-1">
        {/* Main */}
        <main className="min-w-0 flex-1 space-y-4">
          {/* Header + controls */}
          <div className="rounded-2xl border border-neutral-200 bg-white p-4 sm:p-5 dark:border-neutral-800 dark:bg-neutral-900">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950">
                  <Flame className="h-5 w-5 text-indigo-600" />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-neutral-900 dark:text-neutral-100">Popular</h1>
                  <p className="text-sm text-neutral-500 dark:text-neutral-400">
                    What the whole campus is talking about
                  </p>
                </div>
              </div>

              {/* Hot / Top / Rising */}
              <div className="flex rounded-xl bg-neutral-100 p-1 dark:bg-neutral-800">
                {SORTS.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    onClick={() => setFilters({ sort: id })}
                    aria-pressed={filters.sort === id}
                    className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-semibold transition-colors ${filters.sort === id
                        ? "bg-white text-indigo-600 shadow-sm dark:bg-neutral-700"
                        : "text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200"
                      }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <p className="mt-2 text-xs text-neutral-400 dark:text-neutral-500">{activeSort && activeSort.hint}</p>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-4 dark:border-neutral-800">
              <div className="flex flex-wrap gap-2">
                {RANGES.map((r) => (
                  <Chip
                    key={r.id}
                    active={filters.range === r.id}
                    onClick={() => setFilters({ range: r.id })}
                  >
                    {r.label}
                  </Chip>
                ))}
              </div>

              <div className="relative">
                <button
                  onClick={() => setOpen(!open)}
                  aria-expanded={open}
                  className="flex items-center gap-2 rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-sm font-medium text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
                >
                  {filters.community ? (
                    <span className="truncate">{communityOptions.find((c) => c.slug === filters.community)?.name}</span>
                  ) : (
                    "All communities"
                  )}
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400 dark:text-neutral-500" />
                </button>
                {open && (
                  <>
                    <div
                      className="fixed inset-0 z-10"
                      onClick={() => setOpen(false)}
                    />
                    <div className="absolute sm:right-0 top-full z-20 mt-1 w-44 h-120 overflow-y-scroll scrollbar-none rounded-xl border border-neutral-200 bg-white py-1 shadow-lg dark:border-neutral-700 dark:bg-neutral-900">
                      {
                        communityOptions.map((c) => (
                          <button
                            key={c.id}
                            onClick={() => {
                              setFilters({ community: c.slug });
                              setOpen(false);
                            }}
                            className="flex w-full items-center justify-between px-3.5 py-2 text-left text-sm font-medium text-neutral-700 hover:bg-neutral-50 dark:text-neutral-200 dark:hover:bg-neutral-800"
                          >
                            {c.name}
                          </button>
                        ))}
                    </div>
                  </>)
                }
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                onClick={() => setFilters({ type: "all" })}
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${filters.type === "all"
                  ? "bg-neutral-900 text-white"
                  : "text-neutral-500 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800"
                  }`}
              >
                All types
              </button>
              {POST_TYPES.map((t) => (
                <button
                  key={t}
                  onClick={() => setFilters({ type: t })}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${filters.type === t
                    ? "bg-neutral-900 text-white"
                    : "text-neutral-500 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800"
                    }`}
                >
                  {TYPE_META[t].label}
                </button>
              ))}
              {hasFilters && (
                <button
                  onClick={() => setFilters({ type: "all", community: "" })}
                  className="ml-auto text-xs font-semibold text-indigo-600 hover:underline"
                >
                  Clear filters
                </button>
              )}
            </div>
          </div>

          {/* Trending tags (shown here when the sidebar is hidden) */}
          {topTags.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] xl:hidden [&::-webkit-scrollbar]:hidden">
              <span className="shrink-0 text-xs font-semibold uppercase tracking-wide text-neutral-400 dark:text-neutral-500">
                Trending
              </span>
              {topTags.map(([tag]) => (
                <Link
                  key={tag}
                  href={tagHref(tag)}
                  className="shrink-0 rounded-full bg-white px-3 py-1.5 text-sm font-medium text-neutral-700 ring-1 ring-neutral-200 hover:ring-indigo-400 dark:bg-neutral-900 dark:text-neutral-200 dark:ring-neutral-700"
                >
                  <span className="text-indigo-500">#</span>
                  {tag}
                </Link>
              ))}
            </div>
          )}

          {/* Results */}
          <PostList
            posts={posts}
            loading={loading}
            loadingMore={loadingMore}
            error={error}
            hasMore={hasMore}
            onLoadMore={loadMore}
            onRetry={retry}
            renderPosts={renderPopular}
            emptyState={
              <EmptyState
                icon={Flame}
                title="Nothing popular here yet"
                text={
                  hasFilters || filters.range !== "all"
                    ? "Try a wider time range or clear the filters."
                    : "Posts show up here once people start voting."
                }
              />
            }
          />
        </main>

        {/* Right sidebar */}
        <aside className="w-0 xl:w-72 transition-all duration-300 shrink-0 self-start xl:sticky xl:top-16 xl:block">
          <div className="hidden xl:block space-y-4">
            <SideCard title="Trending tags" subtitle={`Most upvoted ${rangeLabel}`}>
              {topTags.length === 0 ? (
                <p className="text-sm text-neutral-400 dark:text-neutral-500">No tags yet.</p>
              ) : (
                <ol className="space-y-2.5">
                  {topTags.slice(0, 6).map(([tag, points], i) => (
                    <li key={tag} className="flex items-center gap-3">
                      <span className="w-4 text-sm font-bold text-neutral-300 dark:text-neutral-600">
                        {i + 1}
                      </span>
                      <Link
                        href={tagHref(tag)}
                        className="min-w-0 flex-1 truncate text-sm font-semibold text-neutral-800 hover:text-indigo-600 dark:text-neutral-200"
                      >
                        <span className="text-indigo-500">#</span>
                        {tag}
                      </Link>
                      <span className="text-xs text-neutral-400 dark:text-neutral-500">{points}</span>
                    </li>
                  ))}
                </ol>
              )}
            </SideCard>

            <SideCard title="Top contributors" subtitle={`Most upvotes ${rangeLabel}`}>
              {contributors.length === 0 ? (
                loading ? (
                  <PopularPostsSkeleton />
                ) : (
                  <p className="text-sm text-neutral-400 dark:text-neutral-500">No activity yet.</p>
                )
              ) : (
                <div className="space-y-3">
                  {contributors.map((c, i) => (
                    <div key={c.name} className="flex items-center gap-3">
                      <span className="w-4 text-sm font-bold text-neutral-300 dark:text-neutral-600">
                        {i + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/u/activity/${c.name}`}
                          className="block truncate text-sm font-semibold text-neutral-900 hover:text-indigo-600 dark:text-neutral-100"
                        >
                          {c.name}
                        </Link>
                        <div className="truncate text-xs text-neutral-400 dark:text-neutral-500">
                          {c.school}
                        </div>
                      </div>
                      <span className="flex items-center gap-0.5 text-sm font-bold text-indigo-600">
                        <ChevronUp className="h-4 w-4" />
                        {c.points}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </SideCard>

            <SidebarCard title="Trending Communities">
              {trendingCommunities.length === 0 ? (
                loading ? (
                  <TrendingCommunitiesSkeleton count={4} />
                ) : (
                  <EmptyNote>No communities are trending yet.</EmptyNote>
                )
              ) : (
                trendingCommunities.map((c) => <TrendingItem key={c.community.id} community={c.community} />)
              )}
            </SidebarCard>
          </div>
        </aside>
      </div>

    </div>
  );
}

export default function PopularPage() {
  // useSearchParams (inside usePostFilters) requires a Suspense boundary
  return (
    <Suspense fallback={<PostFeedSkeleton />}>
      <PopularContent />
    </Suspense>
  );
}
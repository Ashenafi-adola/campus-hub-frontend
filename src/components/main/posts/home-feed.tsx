"use client";

import { BarChart3, Compass, HelpCircle, ImageIcon, MessageSquare, Users } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef } from "react";
import CommunityCard from "@/components/main/community/community-card";
import { CommunityGridSkeleton } from "@/components/main/laoding-skeletons";
import { PostFiltersBar, usePostFilters } from "@/components/main/posts/filter";
import { PostList } from "@/components/main/posts/post-list";
import { Avatar, EmptyState } from "@/components/shared/ui";
import { useAuth } from "@/context/auth-context";
import { useCommunities, useMyCommunities } from "@/hooks/use-communities";
import { usePosts, type InitialPosts } from "@/hooks/use-posts";
import type { Community } from "@/libs/types";

/** Module-level so the reference is stable. The home feed ignores ?q= (see the header search). */
const HOME_FILTER_OPTIONS = { fixed: { search: "" } };

type HomeTab = "for-you" | "communities" | "others";

const TABS: { id: HomeTab; label: string }[] = [
  { id: "for-you", label: "For you" },
  { id: "communities", label: "Communities" },
  { id: "others", label: "Others" },
];

/** Keep loading pages until this many posts of the chosen tab are on screen. */
const MIN_VISIBLE = 6;
/** ...but never chase more than this many extra pages automatically. */
const MAX_AUTO_PAGES = 5;

function useHomeTab() {
  const params = useSearchParams();
  const pathname = usePathname();
  const raw = params.get("tab");
  const tab: HomeTab = raw === "communities" || raw === "others" ? raw : "for-you";

  const setTab = useCallback(
    (next: HomeTab) => {
      const search = new URLSearchParams(window.location.search);
      if (next === "for-you") search.delete("tab");
      else search.set("tab", next);
      const qs = search.toString();
      window.history.replaceState(null, "", qs ? `${pathname}?${qs}` : pathname);
    },
    [pathname]
  );

  return { tab, setTab };
}

const QUICK_POSTS = [
  { type: "question", label: "Question", icon: HelpCircle, color: "text-indigo-600" },
  { type: "discussion", label: "Discussion", icon: MessageSquare, color: "text-emerald-600" },
  { type: "image", label: "Image", icon: ImageIcon, color: "text-amber-600" },
  { type: "poll", label: "Poll", icon: BarChart3, color: "text-violet-600" },
] as const;

/** "What's on your mind?" shortcut to the post form, with the type already chosen. */
function Composer() {
  const { user } = useAuth();
  const name = user.profile?.first_name || user.username;
  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
      <div className="flex items-center gap-3">
        <Link href={`/u/activity/${user.username}`} aria-label="Your profile">
          <Avatar profile={user.profile} />
        </Link>
        <Link
          href="/posts/new"
          className="flex-1 rounded-full bg-neutral-100 px-4 py-2.5 text-sm text-neutral-500 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-400 dark:hover:bg-neutral-700"
        >
          What&apos;s on your mind, {name}?
        </Link>
      </div>
      <div className="mt-3 flex flex-wrap gap-1 border-t border-neutral-100 pt-3 dark:border-neutral-800">
        {QUICK_POSTS.map(({ type, label, icon: Icon, color }) => (
          <Link
            key={type}
            href={`/posts/new?type=${type}`}
            className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
          >
            <Icon className={`h-4 w-4 ${color}`} />
            {label}
          </Link>
        ))}
      </div>
    </div>
  );
}

function TabBar({ tab, onChange }: { tab: HomeTab; onChange: (tab: HomeTab) => void }) {
  return (
    <div
      role="tablist"
      aria-label="Home feed"
      className="flex gap-2 rounded-2xl border border-neutral-200 bg-white p-2 dark:border-neutral-800 dark:bg-neutral-900"
    >
      {TABS.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          aria-selected={tab === t.id}
          onClick={() => onChange(t.id)}
          className={`flex-1 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
            tab === t.id
              ? "bg-indigo-600 text-white"
              : "text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
          }`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

function CommunitiesTab({ joinedIds }: { joinedIds: Set<number> }) {
  const { communities, loading, error, refetch } = useCommunities();
  const isJoined = (c: Community) => joinedIds.has(c.id) || Boolean(c.is_member);

  const mine = useMemo(() => communities.filter(isJoined), [communities, joinedIds]); // eslint-disable-line react-hooks/exhaustive-deps
  const discover = useMemo(() => communities.filter((c) => !isJoined(c)), [communities, joinedIds]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading && communities.length === 0) return <CommunityGridSkeleton count={6} />;
  if (error && communities.length === 0) {
    return (
      <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-5 text-center text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
        {error}{" "}
        <button type="button" onClick={() => refetch()} className="font-semibold underline">
          Try again
        </button>
      </p>
    );
  }
  if (communities.length === 0) {
    return (
      <EmptyState
        icon={Users}
        title="No communities yet"
        text="Be the first to start one."
        action={
          <Link href="/communities/create" className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
            Create a community
          </Link>
        }
      />
    );
  }

  const grid = (list: Community[]) => (
    <div className="grid max-w-full grid-cols-1 gap-4 overflow-hidden px-0.5 sm:grid-cols-2 xl:grid-cols-3">
      {list.map((community) => (
        <CommunityCard key={community.id} community={community} />
      ))}
    </div>
  );

  return (
    <div className="space-y-6">
      {mine.length > 0 && (
        <section className="space-y-3" aria-label="Your communities">
          <h2 className="px-1 text-sm font-bold text-neutral-900 dark:text-neutral-100">Your communities</h2>
          {grid(mine)}
        </section>
      )}
      {discover.length > 0 && (
        <section className="space-y-3" aria-label="Discover communities">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-sm font-bold text-neutral-900 dark:text-neutral-100">Discover</h2>
            <Link href="/communities" className="text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
              Browse by category
            </Link>
          </div>
          {grid(discover)}
        </section>
      )}
    </div>
  );
}

/**
 * The main feed. `initial` is page 1, fetched on the server for the current URL filters.
 *  - For you:     posts from communities you joined (everything, until you join one)
 *  - Communities: your communities and ones to discover
 *  - Others:      posts from communities you haven't joined
 * Searching is done with the site-wide search bar (see /search), not here.
 */
export function HomeFeed({ initial }: { initial?: InitialPosts }) {
  const { tab, setTab } = useHomeTab();
  const { filters, setFilters, resetFilters } = usePostFilters(HOME_FILTER_OPTIONS);
  const { posts, loading, loadingMore, error, hasMore, loadMore, retry } = usePosts(
    filters,
    undefined,
    initial
  );

  // Shared with the sidebar, so this costs no extra request.
  const { communities: mine, loading: mineLoading } = useMyCommunities();
  const joinedIds = useMemo(() => new Set((mine ?? []).map((c) => c.id)), [mine]);
  const joinedReady = !mineLoading || mine !== undefined;
  // Nobody joined anywhere yet: "For you" would be empty, so show everything instead.
  const showAllInForYou = joinedReady && joinedIds.size === 0;

  const visiblePosts = useMemo(() => {
    if (tab === "communities") return [];
    if (tab === "for-you") {
      return showAllInForYou ? posts : posts.filter((p) => joinedIds.has(p.community.id));
    }
    return posts.filter((p) => !joinedIds.has(p.community.id));
  }, [tab, posts, joinedIds, showAllInForYou]);

  // The API has no "my communities" filter, so a page can hold few posts of the chosen tab.
  // Quietly fetch a few more pages so the tab doesn't look empty while more exist.
  const filtersKey = JSON.stringify(filters);
  const autoPages = useRef(0);
  useEffect(() => {
    autoPages.current = 0;
  }, [tab, filtersKey]);
  useEffect(() => {
    if (tab === "communities" || !joinedReady) return;
    if (visiblePosts.length >= MIN_VISIBLE || !hasMore) return;
    if (loading || loadingMore || error || autoPages.current >= MAX_AUTO_PAGES) return;
    autoPages.current += 1;
    loadMore();
  }, [tab, joinedReady, visiblePosts.length, hasMore, loading, loadingMore, error, loadMore]);

  const waiting = tab !== "communities" && !joinedReady; // don't flash the wrong posts

  const emptyState =
    tab === "others" ? (
      <EmptyState
        icon={Compass}
        title="Nothing from other communities"
        text="You've joined everything with posts, or no other community has posted yet."
      />
    ) : (
      <EmptyState
        icon={Compass}
        title="No posts in your communities yet"
        text="Join more communities or start a conversation."
        action={
          <Link href="/communities" className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
            Explore communities
          </Link>
        }
      />
    );

  return (
    <>
      <Composer />
      <TabBar tab={tab} onChange={setTab} />

      {tab === "communities" ? (
        <CommunitiesTab joinedIds={joinedIds} />
      ) : (
        <>
          <PostFiltersBar filters={filters} onChange={setFilters} onReset={resetFilters} showSearch={false} />
          {tab === "for-you" && showAllInForYou && (
            <p className="rounded-2xl border border-indigo-100 bg-indigo-50 px-4 py-3 text-sm text-indigo-700 dark:border-indigo-500/20 dark:bg-indigo-500/10 dark:text-indigo-300">
              You haven&apos;t joined a community yet, so this shows posts from everyone.{" "}
              <Link href="/communities" className="font-semibold underline">
                Find communities to join
              </Link>
            </p>
          )}
          <PostList
            posts={waiting ? [] : visiblePosts}
            loading={loading || waiting}
            loadingMore={loadingMore}
            error={error}
            hasMore={hasMore}
            onLoadMore={loadMore}
            onRetry={retry}
            emptyState={emptyState}
            mode="infinite" // switch to "button" for a "See more" button
          />
        </>
      )}
    </>
  );
}

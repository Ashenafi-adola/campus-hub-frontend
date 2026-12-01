"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  Award,
  Bookmark,
  CircleQuestionMark,
  Clock,
  FileText,
  Lock,
  PenSquare,
  ShieldCheck,
  Zap,
} from "lucide-react";

import QuestionCard from "@/components/main/posts/post-card";
import { Avatar, EmptyState } from "@/components/shared/ui";
import { SideCard } from "@/components/shared/side-card";
import { useAuth } from "@/context/auth-context";
import { useMyCommunities } from "@/hooks/use-communities";
import type { AuthUser } from "@/libs/auth/types";
import { getPosts, getSavedPosts, getUserPosts, getUserProfile } from "@/libs/api";
import { getTimeSince, plural } from "@/libs/format";
import type { Post, SavedPost } from "@/libs/types";

type Profile = NonNullable<AuthUser["profile"]>;
type TabId = "posts" | "saved" | "activity";

/** `ownerOnly` tabs hold private content and are hidden from visitors. */
const TABS: { id: TabId; label: string; ownerOnly?: boolean }[] = [
  { id: "posts", label: "Posts" },
  { id: "saved", label: "Saved", ownerOnly: true },
  { id: "activity", label: "Activity", ownerOnly: true },
];

const CARD = "rounded-2xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900";

/* ----------------------------------------------------------------- */
/*  Everything on this page is computed from the user's real posts   */
/* ----------------------------------------------------------------- */

interface Metrics {
  posts: number;
  upvotes: number;
  comments: number;
  communities: number;
}

const BADGES = [
  {
    id: "first",
    title: "First Post",
    description: "Shared a first post",
    icon: Award,
    bg: "bg-indigo-50 dark:bg-indigo-950",
    color: "text-indigo-600",
    value: (m: Metrics) => m.posts,
    goal: 1,
  },
  {
    id: "regular",
    title: "Regular",
    description: "Published 10 posts",
    icon: ShieldCheck,
    bg: "bg-emerald-50 dark:bg-emerald-950",
    color: "text-emerald-600",
    value: (m: Metrics) => m.posts,
    goal: 10,
  },
  {
    id: "upvotes",
    title: "100 Upvotes",
    description: "Earned 100 upvotes on posts",
    icon: Zap,
    bg: "bg-orange-50 dark:bg-orange-950",
    color: "text-orange-500",
    value: (m: Metrics) => m.upvotes,
    goal: 100,
  },
];

function ProfileSkeleton() {
  return (
    <div className={`${CARD} animate-pulse p-6`} aria-busy="true" aria-label="Loading profile">
      <div className="flex items-center gap-5">
        <div className="h-20 w-20 rounded-full bg-neutral-200 dark:bg-neutral-800" />
        <div className="flex-1 space-y-3">
          <div className="h-6 w-1/3 rounded bg-neutral-200 dark:bg-neutral-800" />
          <div className="h-4 w-1/2 rounded bg-neutral-100 dark:bg-neutral-800" />
        </div>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="mx-auto h-10 w-16 rounded bg-neutral-100 dark:bg-neutral-800" />
        ))}
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------- */
/*  Page                                                             */
/* ----------------------------------------------------------------- */

export default function ProfilePage() {
  const { user } = useAuth();
  const viewerProfile = user.profile;
  const { username } = useParams();
  // Your own page: /u/activity/me, or your own username or profile id.
  const isOwner =
    username === "me" ||
    username === user.username ||
    (viewerProfile?.id != null && String(viewerProfile.id) === String(username));
  const targetId = isOwner ? undefined : String(username);

  const [tab, setTab] = useState<TabId>("posts");
  const [posts, setPosts] = useState<Post[]>([]);
  const [saveds, setSaveds] = useState<SavedPost[]>([]);
  const [otherProfile, setOtherProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0); // bump to retry

  const { communities: myCommunities } = useMyCommunities();

  const profile: Profile | null = isOwner ? (viewerProfile ?? null) : otherProfile;

  useEffect(() => {
    let cancelled = false;

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    setError(null);
    setPosts([]);
    setSaveds([]);
    setOtherProfile(null);

    (async () => {
      try {
        if (targetId === undefined) {
          const [postsRes, savedRes] = await Promise.all([getPosts(undefined, true), getSavedPosts()]);
          if (cancelled) return;
          setPosts(postsRes.results);
          setSaveds(savedRes);
        } else {
          const [profileRes, postsRes] = await Promise.all([getUserProfile(targetId), getUserPosts(targetId)]);
          if (cancelled) return;
          setOtherProfile(profileRes);
          setPosts(postsRes.results);
        }
      } catch (err) {
        if (cancelled) return;
        console.error(err);
        setError("We couldn't load this profile.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [targetId, attempt]);

  /* ---- derived ---- */
  const visibleTabs = TABS.filter((t) => isOwner || !t.ownerOnly);
  const activeTab = visibleTabs.some((t) => t.id === tab) ? tab : "posts";

  const fullName = [profile?.first_name, profile?.last_name].filter(Boolean).join(" ") || (isOwner ? user.username : String(username));
  const firstName = profile?.first_name || "This user";

  const sortedPosts = useMemo(
    () => [...posts].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()),
    [posts]
  );

  const metrics: Metrics = useMemo(
    () => ({
      posts: posts.length,
      upvotes: posts.reduce((sum, p) => sum + (p.upvote ?? 0), 0),
      comments: posts.reduce((sum, p) => sum + p.comment_count, 0),
      communities: new Set(posts.map((p) => p.community.id)).size,
    }),
    [posts]
  );

  const stats = [
    { label: "Posts", value: metrics.posts },
    { label: "Upvotes received", value: metrics.upvotes },
    { label: "Replies received", value: metrics.comments },
    { label: "Communities", value: metrics.communities },
  ];

  // A simple timeline of the user's own posts and saves (the API has no activity feed yet).
  const timeline = useMemo(() => {
    const items = [
      ...posts.map((p) => ({
        key: `post-${p.id}`,
        icon: PenSquare,
        text: "You posted",
        title: p.title,
        href: `/posts/detail/${p.id}`,
        where: p.community.name,
        at: p.created_at,
      })),
      ...saveds.map((s) => ({
        key: `save-${s.id}`,
        icon: Bookmark,
        text: "You saved",
        title: s.post.title,
        href: `/posts/detail/${s.post.id}`,
        where: s.post.community.name,
        at: s.created_at,
      })),
    ];
    return items.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime()).slice(0, 30);
  }, [posts, saveds]);

  const noProfile = !loading && !profile && !error;

  return (
    <div className="w-full dark:bg-neutral-950">
      <div className="mx-auto flex gap-2 px-0 py-6">
        {/* Main */}
        <main className="min-w-0 flex-1 space-y-4">
          {error && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300"
            >
              {error}
              <button
                type="button"
                onClick={() => setAttempt((n) => n + 1)}
                className="font-semibold underline"
              >
                Try again
              </button>
            </div>
          )}

          {noProfile ? (
            <EmptyState
              title="Profile not found"
              icon={CircleQuestionMark}
              text="This profile doesn't exist or is no longer available."
            />
          ) : loading && !profile ? (
            <ProfileSkeleton />
          ) : !profile ? null : (
            <>
              {/* Profile card */}
              <div className={`${CARD} p-6`}>
                <div className="flex items-center gap-5">
                  <Avatar profile={profile} size="h-20 w-20" textSize="text-2xl" />
                  <div className="min-w-0 flex-1">
                    <h1 className="truncate text-2xl font-bold text-neutral-900 dark:text-neutral-100">
                      {fullName}
                    </h1>
                    {profile.university && (
                      <p className="mt-0.5 text-[15px] text-neutral-600 dark:text-neutral-300">
                        {profile.university}
                      </p>
                    )}
                  </div>

                  {isOwner && (
                    <Link
                      href="/u/settings"
                      className="shrink-0 self-start rounded-xl border border-neutral-200 bg-white px-4 py-2 text-sm font-semibold text-neutral-700 transition-colors hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
                    >
                      Edit profile
                    </Link>
                  )}
                </div>

                {profile.bio && (
                  <p className="mt-4 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
                    {profile.bio}
                  </p>
                )}

                <div className="mt-5 grid grid-cols-2 gap-4 border-t border-neutral-100 pt-5 sm:grid-cols-4 dark:border-neutral-800">
                  {stats.map((s) => (
                    <div key={s.label} className="text-center">
                      <div className="text-xl font-bold text-neutral-900 dark:text-neutral-100">
                        {loading ? "–" : s.value.toLocaleString()}
                      </div>
                      <div className="mt-0.5 text-xs text-neutral-400 dark:text-neutral-500">{s.label}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Tabs */}
              <div className="flex items-center gap-6 border-b border-neutral-200 px-2 dark:border-neutral-800" role="tablist">
                {visibleTabs.map((t) => {
                  const active = activeTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setTab(t.id)}
                      className={`-mb-px flex items-center gap-1.5 border-b-2 pb-2.5 text-sm font-semibold transition-colors ${
                        active
                          ? "border-indigo-600 text-indigo-600"
                          : "border-transparent text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-100"
                      }`}
                    >
                      {t.ownerOnly && <Lock className="h-3 w-3 opacity-60" aria-label="Only visible to you" />}
                      {t.label}
                    </button>
                  );
                })}
              </div>

              {/* Posts */}
              {activeTab === "posts" &&
                (sortedPosts.length > 0 ? (
                  sortedPosts.map((p) => <QuestionCard key={p.id} post={p} />)
                ) : (
                  !loading && (
                    <EmptyState
                      title={isOwner ? "No posts yet" : `${firstName} hasn't posted anything yet`}
                      icon={FileText}
                      text={isOwner ? "Questions and discussions you start will show up here." : "Their posts will show up here."}
                      action={
                        isOwner ? (
                          <Link
                            href="/posts/new"
                            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                          >
                            Create a post
                          </Link>
                        ) : undefined
                      }
                    />
                  )
                ))}

              {/* Saved (owner only) */}
              {isOwner && activeTab === "saved" &&
                (saveds.length > 0 ? (
                  <>
                    <div className="flex items-center justify-between px-1 text-sm text-neutral-500 dark:text-neutral-400">
                      <span>{plural(saveds.length, "saved post", "saved posts")}</span>
                      <Link href="/bookmarks" className="font-semibold text-indigo-600 hover:underline">
                        Organize in Saved
                      </Link>
                    </div>
                    {saveds.map((s) => (
                      <QuestionCard
                        key={s.id}
                        post={s.post}
                        onSaveChange={(saved) => {
                          if (!saved) setSaveds((prev) => prev.filter((x) => x.id !== s.id));
                        }}
                      />
                    ))}
                  </>
                ) : (
                  !loading && (
                    <EmptyState
                      title="No saved posts"
                      icon={Bookmark}
                      text="Tap the bookmark on any post to keep it here."
                    />
                  )
                ))}

              {/* Activity (owner only) */}
              {isOwner && activeTab === "activity" &&
                (timeline.length > 0 ? (
                  <ol className={`${CARD} divide-y divide-neutral-100 dark:divide-neutral-800`}>
                    {timeline.map(({ key, icon: Icon, text, title, href, where, at }) => (
                      <li key={key}>
                        <Link
                          href={href}
                          className="flex items-start gap-3 px-5 py-3.5 hover:bg-neutral-50 dark:hover:bg-neutral-800/50"
                        >
                          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-50 dark:bg-indigo-950">
                            <Icon className="h-4 w-4 text-indigo-600" />
                          </span>
                          <span className="min-w-0 flex-1 text-sm">
                            <span className="text-neutral-500 dark:text-neutral-400">{text} </span>
                            <span className="font-semibold text-neutral-900 dark:text-neutral-100">{title}</span>
                            <span className="block text-xs text-neutral-400 dark:text-neutral-500">
                              in {where} · {getTimeSince(at)}
                            </span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ol>
                ) : (
                  !loading && (
                    <EmptyState
                      title="No recent activity"
                      icon={Clock}
                      text="Posts you write and save will show up here."
                    />
                  )
                ))}
            </>
          )}
        </main>

        {/* Right sidebar */}
        <aside className="w-0 shrink-0 self-start transition-all duration-300 xl:sticky xl:top-16 xl:block xl:w-72">
          <div className="hidden space-y-4 xl:block">
            <SideCard title="Badges & Achievements">
              {BADGES.map(({ id, title, description, icon: Icon, bg, color, value, goal }) => {
                const have = value(metrics);
                const earned = have >= goal;
                return (
                  <div key={id} className={`flex items-center gap-3 ${earned ? "" : "opacity-50"}`}>
                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${bg}`}>
                      <Icon className={`h-5 w-5 ${color}`} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">{title}</div>
                      <div className="text-xs text-neutral-400 dark:text-neutral-500">
                        {earned ? description : `${description} (${Math.min(have, goal)}/${goal})`}
                      </div>
                    </div>
                  </div>
                );
              })}
            </SideCard>

            {/* Other people's communities need an API endpoint; only yours are shown. */}
            {isOwner && (
              <SideCard title="My Communities">
                {myCommunities === undefined ? (
                  <p className="text-sm text-neutral-400 dark:text-neutral-500">Loading...</p>
                ) : myCommunities.length === 0 ? (
                  <p className="text-sm text-neutral-400 dark:text-neutral-500">
                    You haven&apos;t joined any yet.{" "}
                    <Link href="/communities" className="font-semibold text-indigo-600 hover:underline">
                      Find communities
                    </Link>
                  </p>
                ) : (
                  <>
                    {myCommunities.slice(0, 5).map((c) => (
                      <Link key={c.id} href={`/communities/${c.slug}`} className="flex items-center gap-3">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-indigo-500 text-xs font-bold text-white">
                          {c.name.charAt(0).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                            {c.name}
                          </div>
                          <div className="text-xs text-neutral-400 dark:text-neutral-500">
                            {plural(c.member_count, "member", "members")}
                          </div>
                        </div>
                      </Link>
                    ))}
                    {myCommunities.length > 5 && (
                      <Link href="/communities" className="text-sm font-semibold text-indigo-600 hover:underline">
                        See all {myCommunities.length}
                      </Link>
                    )}
                  </>
                )}
              </SideCard>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

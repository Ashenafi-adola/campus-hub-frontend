"use client";
import RightSideBar from "@/components/main/layout/right-side-bar";
import { useCommunities } from "@/hooks/use-communities";
import { usePopularPosts } from "@/hooks/use-posts";
import { usePathname } from "next/navigation";
import React, { useMemo } from "react";

/** Fetches its own data, so routes that don't show the sidebar pay nothing. */
function RightColumn() {
  const { posts } = usePopularPosts();
  const { communities } = useCommunities();
  const trending = useMemo(
    // copy before sorting: sort() mutates the array it is called on
    () => [...communities].sort((a, b) => b.member_count - a.member_count).slice(0, 4),
    [communities]
  );
  return <RightSideBar posts={posts} trending={trending} />;
}

export default function SharedLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <>
      {children}
      {(pathname === "/" || pathname === "/communities") && <RightColumn />}
    </>
  );
}

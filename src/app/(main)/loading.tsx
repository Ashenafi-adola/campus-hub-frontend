import { PostFeedSkeleton } from "@/components/main/laoding-skeletons";

export default function Loading() {
  return (
    <main className="min-w-0 flex-1 space-y-4 px-0 pt-2 pb-20" aria-busy="true">
      <PostFeedSkeleton />
    </main>
  );
}

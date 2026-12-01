import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getComments, postComment } from "@/libs/api";
import type { Comment } from "@/libs/types";

export type CommentSort = "best" | "newest" | "oldest";

export const COMMENT_SORT_OPTIONS: { id: CommentSort; label: string }[] = [
    { id: "best", label: "Best" },
    { id: "newest", label: "Newest" },
    { id: "oldest", label: "Oldest" },
];

/** Immutable: returns a new tree with `reply` added under `parentId`. */
export function addReply(comments: Comment[], parentId: number, reply: Comment): Comment[] {
    return comments.map((c) =>
        c.id === parentId
            ? { ...c, replies: [reply, ...c.replies] }
            : { ...c, replies: addReply(c.replies, parentId, reply) }
    );
}

/** Returns a sorted copy. `pinnedId` (e.g. the accepted answer) always comes first. */
export function sortComments(comments: Comment[], sort: CommentSort, pinnedId?: number | null): Comment[] {
    const time = (c: Comment) => new Date(c.created_at).getTime();
    const copy = [...comments];
    if (sort === "best") copy.sort((a, b) => b.score - a.score);
    if (sort === "newest") copy.sort((a, b) => time(b) - time(a));
    if (sort === "oldest") copy.sort((a, b) => time(a) - time(b));
    if (pinnedId != null) {
        const idx = copy.findIndex((c) => c.id === pinnedId);
        if (idx > 0) copy.unshift(copy.splice(idx, 1)[0]);
    }
    return copy;
}

/**
 * Loads, sorts and edits the comments of one post. Shared by the feed card's
 * inline thread and the post detail page, so the logic lives in one place.
 * `enabled = false` delays the request (a collapsed card loads nothing).
 */
export function useComments(postId: number, enabled = true) {
    const [comments, setComments] = useState<Comment[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [sort, setSort] = useState<CommentSort>("best");

    const loadedFor = useRef<number | null>(null);
    // Bumped on every local edit so a slow initial response can't overwrite it.
    const edits = useRef(0);

    useEffect(() => {
        if (!enabled || loadedFor.current === postId) return;
        loadedFor.current = postId;
        const startedAt = edits.current;
        setLoading(true);
        setError(null);

        // No abort on cleanup on purpose: React StrictMode runs this effect twice in
        // development, and the ref above already stops the second run from refetching.
        const stillCurrent = () => loadedFor.current === postId;

        getComments(postId)
            .then((res) => {
                if (stillCurrent() && edits.current === startedAt) setComments(res);
            })
            .catch((err) => {
                if (!stillCurrent()) return;
                loadedFor.current = null; // allow a retry
                console.error(err);
                setError("Couldn't load comments.");
            })
            .finally(() => {
                if (stillCurrent() || loadedFor.current === null) setLoading(false);
            });
    }, [enabled, postId]);

    const add = useCallback(
        async (text: string) => {
            const comment = await postComment({ post: postId, content: text });
            edits.current += 1;
            setComments((prev) => [comment, ...prev]);
        },
        [postId]
    );

    const reply = useCallback(
        async (parentId: number, text: string) => {
            const comment = await postComment({ post: postId, content: text, parent: parentId });
            edits.current += 1;
            setComments((prev) => addReply(prev, parentId, comment));
        },
        [postId]
    );

    const acceptedId = useMemo(() => comments.find((c) => c.isAccepted)?.id ?? null, [comments]);
    const sorted = useMemo(() => sortComments(comments, sort, acceptedId), [comments, sort, acceptedId]);

    return { comments, sorted, acceptedId, sort, setSort, loading, error, add, reply };
}

import { useCallback, useEffect, useRef, useState } from "react";

export interface Collection {
    id: string;
    name: string;
    color: string;
}

interface Store {
    collections: Collection[];
    /** post id -> collection id */
    assignments: Record<string, string>;
}

const COLORS = ["bg-indigo-500", "bg-emerald-500", "bg-amber-500", "bg-rose-500", "bg-sky-500", "bg-violet-500"];
const EMPTY: Store = { collections: [], assignments: {} };

const storageKey = (username: string) => `campushub:collections:${username}`;

function read(username: string): Store {
    try {
        const raw = window.localStorage.getItem(storageKey(username));
        if (!raw) return EMPTY;
        const parsed = JSON.parse(raw) as Partial<Store>;
        return {
            collections: Array.isArray(parsed.collections) ? parsed.collections : [],
            assignments: parsed.assignments && typeof parsed.assignments === "object" ? parsed.assignments : {},
        };
    } catch {
        return EMPTY; // storage blocked or corrupted: start empty
    }
}

/**
 * Saved-post collections. The API has no collections yet, so they live in this browser
 * (localStorage, one set per user). They survive reloads but are not shared between devices.
 */
export function useCollections(username: string) {
    const [store, setStore] = useState<Store>(EMPTY);
    const loadedFor = useRef<string | null>(null);

    // Load once per user after mount (localStorage doesn't exist while rendering on the server).
    useEffect(() => {
        loadedFor.current = username;
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setStore(read(username));
    }, [username]);

    const update = useCallback(
        (change: (prev: Store) => Store) => {
            setStore((prev) => {
                const next = change(prev);
                if (loadedFor.current === username) {
                    try {
                        window.localStorage.setItem(storageKey(username), JSON.stringify(next));
                    } catch {
                        /* quota or private mode: keep working in memory */
                    }
                }
                return next;
            });
        },
        [username]
    );

    const create = useCallback(
        (name: string): string => {
            const id = `c-${Date.now().toString(36)}`;
            update((prev) => ({
                ...prev,
                collections: [...prev.collections, { id, name, color: COLORS[prev.collections.length % COLORS.length] }],
            }));
            return id;
        },
        [update]
    );

    const remove = useCallback(
        (id: string) =>
            update((prev) => ({
                collections: prev.collections.filter((c) => c.id !== id),
                assignments: Object.fromEntries(Object.entries(prev.assignments).filter(([, cid]) => cid !== id)),
            })),
        [update]
    );

    /** Put posts into a collection, or take them out with `null`. */
    const assign = useCallback(
        (postIds: number[], collectionId: string | null) =>
            update((prev) => {
                const assignments = { ...prev.assignments };
                for (const id of postIds) {
                    if (collectionId === null) delete assignments[String(id)];
                    else assignments[String(id)] = collectionId;
                }
                return { ...prev, assignments };
            }),
        [update]
    );

    /** Forget assignments of posts that are no longer saved. */
    const prune = useCallback(
        (savedPostIds: number[]) =>
            update((prev) => {
                const keep = new Set(savedPostIds.map(String));
                const entries = Object.entries(prev.assignments);
                const kept = entries.filter(([postId]) => keep.has(postId));
                return kept.length === entries.length ? prev : { ...prev, assignments: Object.fromEntries(kept) };
            }),
        [update]
    );

    return { collections: store.collections, assignments: store.assignments, create, remove, assign, prune };
}

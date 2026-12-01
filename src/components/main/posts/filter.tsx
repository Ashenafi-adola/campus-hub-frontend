"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { Chip } from "@/components/shared/ui";
import {
    DEFAULT_FILTERS,
    FILTER_PARAM_KEYS,
    countActiveFilters,
    filtersToSearchParams,
    parseFilters,
    type PostFilters,
    type PostSort,
} from "@/libs/post-filters";

export {
    DEFAULT_FILTERS,
    parseFilters,
    filtersToSearchParams,
    filtersToQuery,
    countActiveFilters,
} from "@/libs/post-filters";
export type { PostSort, PostRange, AnsweredFilter, PostFilters } from "@/libs/post-filters";

/* -------------------------------------------------------------------------- */
/*  Hook: filters live in the URL (shareable, survives refresh / back button) */
/* -------------------------------------------------------------------------- */

export interface PostFilterOptions {
    /** Starting values for this page (e.g. sort: "new"). Not written to the URL. */
    defaults?: Partial<PostFilters>;
    /** Values locked for this page (e.g. type: "question"). The URL can't change them. */
    fixed?: Partial<PostFilters>;
}

/**
 * `options` must be a stable reference (define it at module level).
 * Needs a <Suspense> boundary above it (Next.js requirement for useSearchParams).
 */
export function usePostFilters(options?: PostFilterOptions) {
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const defaults = useMemo<PostFilters>(
        () => ({ ...DEFAULT_FILTERS, ...options?.defaults, ...options?.fixed }),
        [options]
    );

    const filters = useMemo<PostFilters>(
        () => ({ ...parseFilters(searchParams, defaults), ...options?.fixed }),
        [searchParams, defaults, options]
    );

    // history.replaceState updates the URL instantly and Next.js syncs useSearchParams
    // with it (Next 14.1+). router.replace would do a server round trip for every
    // click, so the active chip only changed after the navigation finished.
    // Only the filter params are rewritten; others (like ?tab=) survive.
    const replaceUrl = useCallback(
        (filterParams: URLSearchParams) => {
            const next = new URLSearchParams(window.location.search);
            FILTER_PARAM_KEYS.forEach((key) => next.delete(key));
            filterParams.forEach((value, key) => next.set(key, value));
            const qs = next.toString();
            window.history.replaceState(null, "", qs ? `${pathname}?${qs}` : pathname);
        },
        [pathname]
    );

    const setFilters = useCallback(
        (patch: Partial<PostFilters>) => {
            const next = { ...filters, ...patch, ...options?.fixed };
            replaceUrl(filtersToSearchParams(next, defaults));
        },
        [filters, defaults, options, replaceUrl]
    );

    const resetFilters = useCallback(() => replaceUrl(new URLSearchParams()), [replaceUrl]);

    return { filters, setFilters, resetFilters };
}

/* -------------------------------------------------------------------------- */
/*  UI (used by the main feed; Popular / Questions have their own controls)   */
/* -------------------------------------------------------------------------- */

const TYPE_OPTIONS: { value: PostFilters["type"]; label: string }[] = [
    { value: "all", label: "All" },
    { value: "question", label: "Questions" },
    { value: "discussion", label: "Discussions" },
    { value: "image", label: "Images" },
    { value: "poll", label: "Polls" },
];

/* Shared with the post form and profile page so all three read as one app. */
const CARD =
    "rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900";
const FIELD =
    "rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-sm text-neutral-800 placeholder:text-neutral-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100 dark:placeholder:text-neutral-500";

interface PostFiltersBarProps {
    filters: PostFilters;
    onChange: (patch: Partial<PostFilters>) => void;
    onReset: () => void;
    /** Hide the built-in search box when the page relies on the site-wide search bar. */
    showSearch?: boolean;
}

export function PostFiltersBar({ filters, onChange, onReset, showSearch = true }: PostFiltersBarProps) {
    const [text, setText] = useState(filters.search);

    // Debounce typing so we don't hit the backend on every keystroke.
    useEffect(() => {
        const value = text.trim();
        if (value === filters.search) return;
        const t = setTimeout(() => onChange({ search: value }), 400);
        return () => clearTimeout(t);
    }, [text, filters.search, onChange]);

    const active = countActiveFilters(filters);

    return (
        <div className={`${CARD} space-y-3 sticky z-50 top-0`}>
            <div className="flex gap-2">
                {showSearch && (
                    <div className="relative min-w-0 flex-1">
                        <Search
                            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400 dark:text-neutral-500"
                            aria-hidden="true"
                        />
                        <input
                            type="search"
                            value={text}
                            onChange={(e) => setText(e.target.value)}
                            placeholder="Search posts..."
                            aria-label="Search posts"
                            className={`${FIELD} w-full pl-10`}
                        />
                    </div>
                )}
                <select
                    value={filters.sort}
                    onChange={(e) => onChange({ sort: e.target.value as PostSort })}
                    className={`${FIELD} shrink-0 font-medium`}
                    aria-label="Sort posts"
                >
                    <option value="top">Top</option>
                    <option value="new">Newest</option>
                </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
                {TYPE_OPTIONS.map((o) => (
                    <Chip
                        key={o.value}
                        active={filters.type === o.value}
                        onClick={() => onChange({ type: o.value })}
                    >
                        {o.label}
                    </Chip>
                ))}

                <label className="ml-1 flex cursor-pointer items-center gap-1.5 text-xs font-medium text-neutral-600 dark:text-neutral-300">
                    <input
                        type="checkbox"
                        checked={filters.answered === "unanswered"}
                        onChange={(e) => onChange({ answered: e.target.checked ? "unanswered" : "all" })}
                        className="h-4 w-4 rounded border-neutral-300 accent-indigo-600 dark:border-neutral-600"
                    />
                    Unanswered
                </label>

                {active > 0 && (
                    <button
                        type="button"
                        onClick={() => {
                            setText("");
                            onReset();
                        }}
                        className="ml-auto text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                    >
                        Clear filters ({active})
                    </button>
                )}
            </div>
        </div>
    );
}
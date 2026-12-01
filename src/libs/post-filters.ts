import type { PostQuery, PostType } from "./types";

export const FEED_PAGE_SIZE = 10;

/** URL params owned by the filters. Any other param (like ?tab=) is left alone. */
export const FILTER_PARAM_KEYS = ["q", "sort", "type", "community", "answered", "range"] as const;

/**
 * Feed filters: types, defaults and the URL <-> filters <-> API query mapping.
 * Pure functions with no React, so Server Components can use them too
 * (functions exported from a "use client" file can't be called on the server).
 */

/* -------------------------------------------------------------------------- */
/*  Filter model                                                              */
/* -------------------------------------------------------------------------- */

export type PostSort = "hot" | "top" | "rising" | "new" | "votes" | "answers";
export type PostRange = "day" | "week" | "month" | "all";
export type AnsweredFilter = "all" | "answered" | "unanswered";

export interface PostFilters {
    search: string;
    sort: PostSort;
    type: PostType | "all";
    community: string; // community slug, "" = any
    answered: AnsweredFilter;
    range: PostRange;
}

export const DEFAULT_FILTERS: PostFilters = {
    search: "",
    sort: "top",
    type: "all",
    community: "",
    answered: "all",
    range: "all",
};

const POST_TYPES: PostType[] = ["question", "discussion", "image", "poll"];
const SORT_VALUES: readonly PostSort[] = ["hot", "top", "rising", "new", "votes", "answers"];
const TYPE_VALUES: readonly (PostType | "all")[] = ["all", ...POST_TYPES];
const ANSWERED_VALUES: readonly AnsweredFilter[] = ["all", "answered", "unanswered"];
const RANGE_VALUES: readonly PostRange[] = ["day", "week", "month", "all"];

/**
 * Backend `ordering` value for each sort. Tune these to your API.
 * (The old Popular page never actually applied hot/rising, so these two are my guess.)
 */
const SORT_TO_ORDERING: Record<PostSort, string> = {
    top: "-score",
    hot: "-comment_count,-score",
    rising: "-created_at",
    new: "-created_at",
    votes: "-upvote",
    answers: "-comment_count",
};

const RANGE_HOURS: Record<PostRange, number> = { day: 24, week: 168, month: 720, all: Infinity };
const HOUR_MS = 3_600_000;

/** Rounded to the hour so page 1 and page 2 of the same feed use the same cutoff. */
function rangeToCreatedAfter(range: PostRange): string | undefined {
    const hours = RANGE_HOURS[range];
    if (!Number.isFinite(hours)) return undefined;
    const nowHour = Math.floor(Date.now() / HOUR_MS) * HOUR_MS;
    return new Date(nowHour - hours * HOUR_MS).toISOString();
}

/* -------------------------------------------------------------------------- */
/*  URL <-> filters                                                           */
/* -------------------------------------------------------------------------- */

function pick<T extends string>(value: string | null, allowed: readonly T[], fallback: T): T {
    return allowed.includes(value as T) ? (value as T) : fallback;
}

/** ?q=...&sort=new&type=question&community=slug&answered=unanswered&range=week */
export function parseFilters(
    params: Pick<URLSearchParams, "get">,
    defaults: PostFilters = DEFAULT_FILTERS
): PostFilters {
    return {
        search: (params.get("q") ?? defaults.search).trim(),
        sort: pick(params.get("sort"), SORT_VALUES, defaults.sort),
        type: pick(params.get("type"), TYPE_VALUES, defaults.type),
        community: params.get("community") ?? defaults.community,
        answered: pick(params.get("answered"), ANSWERED_VALUES, defaults.answered),
        range: pick(params.get("range"), RANGE_VALUES, defaults.range),
    };
}

/** Writes only values that differ from the defaults so URLs stay clean. */
export function filtersToSearchParams(
    f: PostFilters,
    defaults: PostFilters = DEFAULT_FILTERS
): URLSearchParams {
    const p = new URLSearchParams();
    const set = (key: string, value: string, def: string) => {
        if (value && value !== def) p.set(key, value);
    };
    set("q", f.search, defaults.search);
    set("sort", f.sort, defaults.sort);
    set("type", f.type, defaults.type);
    set("community", f.community, defaults.community);
    set("answered", f.answered, defaults.answered);
    set("range", f.range, defaults.range);
    return p;
}

/** Maps filters to backend query params (page / pageSize are added by the hook). */
export function filtersToQuery(f: PostFilters): Omit<PostQuery, "page" | "pageSize"> {
    return {
        search: f.search || undefined,
        ordering: SORT_TO_ORDERING[f.sort],
        postType: f.type === "all" ? undefined : f.type,
        community: f.community || undefined,
        answered: f.answered === "all" ? undefined : f.answered === "answered",
        createdAfter: rangeToCreatedAfter(f.range),
    };
}

export function countActiveFilters(f: PostFilters, defaults: PostFilters = DEFAULT_FILTERS): number {
    return (Object.keys(defaults) as (keyof PostFilters)[]).filter((k) => f[k] !== defaults[k]).length;
}


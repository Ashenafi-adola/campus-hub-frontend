"use client";

import { Search, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";

const WRAPPER = "relative mx-auto w-full max-w-md";
const INPUT =
    "w-full rounded-full bg-neutral-100 py-2.5 pl-10 pr-9 text-sm text-neutral-700 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 dark:bg-neutral-800 dark:text-neutral-100 dark:placeholder:text-neutral-500";
const ICON =
    "pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400 dark:text-neutral-500";

function SearchBox() {
    const router = useRouter();
    const pathname = usePathname();
    const params = useSearchParams();
    const inputRef = useRef<HTMLInputElement>(null);

    const onSearchPage = pathname === "/search";
    const urlQuery = onSearchPage ? (params.get("q") ?? "").trim() : "";
    const tab = params.get("tab");

    const [text, setText] = useState(urlQuery);

    // The box follows the URL (back/forward, leaving /search) but ignores the URL changes
    // it made itself, otherwise fast typing would get overwritten by an older value.
    const lastPushed = useRef(urlQuery);
    useEffect(() => {
        if (urlQuery === lastPushed.current) return;
        lastPushed.current = urlQuery;
        setText(urlQuery);
    }, [urlQuery]);

    const go = (query: string, mode: "push" | "replace") => {
        lastPushed.current = query;
        const search = new URLSearchParams();
        if (query) search.set("q", query);
        if (query && tab) search.set("tab", tab); // keep the Communities / Posts tab while typing
        const qs = search.toString();
        const url = qs ? `/search?${qs}` : "/search";
        if (mode === "push") router.push(url);
        else router.replace(url);
    };

    // While already on the results page, update the results as you type.
    useEffect(() => {
        if (!onSearchPage) return;
        const query = text.trim();
        if (query === urlQuery) return;
        const t = setTimeout(() => go(query, "replace"), 350);
        return () => clearTimeout(t);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [text, onSearchPage, urlQuery]);

    // Press "/" anywhere to jump to the search box.
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
            const el = e.target as HTMLElement | null;
            if (el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName))) return;
            e.preventDefault();
            inputRef.current?.focus();
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, []);

    return (
        <form
            role="search"
            className={WRAPPER}
            onSubmit={(e) => {
                e.preventDefault();
                const query = text.trim();
                if (query) go(query, "push");
            }}
        >
            <Search className={ICON} aria-hidden="true" />
            <input
                ref={inputRef}
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                    if (e.key !== "Escape") return;
                    if (text) setText("");
                    else inputRef.current?.blur();
                }}
                placeholder="Search questions, posts and communities..."
                aria-label="Search CampusHub"
                enterKeyHint="search"
                autoComplete="off"
                maxLength={100}
                className={INPUT}
            />
            {text && (
                <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => {
                        setText("");
                        inputRef.current?.focus();
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200"
                >
                    <X className="h-4 w-4" />
                </button>
            )}
        </form>
    );
}

/** The one search bar of the site. Results live on /search (posts and communities). */
export default function GlobalSearch() {
    return (
        // useSearchParams needs a Suspense boundary
        <Suspense
            fallback={
                <div className={WRAPPER}>
                    <Search className={ICON} aria-hidden="true" />
                    <input disabled placeholder="Search questions, posts and communities..." className={INPUT} />
                </div>
            }
        >
            <SearchBox />
        </Suspense>
    );
}

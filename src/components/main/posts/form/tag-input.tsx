"use client";

import { useId, useState } from "react";
import { X } from "lucide-react";
import { MAX_TAGS } from "./shared";
import { Field } from "./fields";

/* -------------------------------------------------------------------------- */
/*  Tag input                                                                 */
/* -------------------------------------------------------------------------- */

export function TagInput({
  tags,
  onChange,
}: {
  tags: string[];
  onChange: (tags: string[]) => void;
}) {
  const [draft, setDraft] = useState("");
  const inputId = useId();

  const commit = () => {
    const tag = draft.trim().replace(/^#/, "").replace(/\s+/g, "");
    if (!tag || tags.length >= MAX_TAGS) {
      setDraft("");
      return;
    }
    const isDuplicate = tags.some((t) => t.toLowerCase() === tag.toLowerCase());
    if (!isDuplicate) onChange([...tags, tag]);
    setDraft("");
  };

  return (
    <Field label="Tags" htmlFor={inputId} optional counter={`${tags.length}/${MAX_TAGS}`}>
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-neutral-200 px-3 py-2 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20 dark:border-neutral-700">
        {tags.map((t) => (
          <span
            key={t}
            className="flex items-center gap-1 rounded-md bg-neutral-100 py-1 pl-2.5 pr-1.5 text-xs font-medium text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200"
          >
            {t}
            <button
              type="button"
              aria-label={`Remove ${t}`}
              onClick={() => onChange(tags.filter((x) => x !== t))}
              className="rounded p-0.5 text-neutral-400 hover:text-neutral-700 dark:text-neutral-500 dark:hover:text-neutral-200"
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
        {tags.length < MAX_TAGS && (
          <input
            id={inputId}
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === ",") {
                e.preventDefault();
                commit();
              } else if (e.key === "Backspace" && !draft && tags.length) {
                onChange(tags.slice(0, -1));
              }
            }}
            onBlur={commit}
            placeholder={tags.length ? "Add another..." : "Type a tag and press Enter"}
            className="min-w-40 flex-1 bg-transparent py-1 text-sm text-neutral-800 placeholder:text-neutral-400 focus:outline-none dark:text-neutral-100 dark:placeholder:text-neutral-500"
          />
        )}
      </div>
    </Field>
  );
}

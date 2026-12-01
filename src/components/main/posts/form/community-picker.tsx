"use client";

import { useEffect, useId, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { LABEL, type Community } from "./shared";

/* -------------------------------------------------------------------------- */
/*  Community picker                                                          */
/* -------------------------------------------------------------------------- */

export function CommunityPicker({
  communities,
  selected,
  onSelect,
}: {
  communities: Community[];
  selected: Community | null;
  onSelect: (slug: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const labelId = useId();
  const listId = useId();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <div>
      <span id={labelId} className={`${LABEL} mb-1.5 block`}>
        Community
      </span>
      <div className="relative">
        <button
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listId}
          aria-labelledby={labelId}
          onClick={() => setOpen((v) => !v)}
          className="flex w-full items-center justify-between rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-sm hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700"
        >
          {selected ? (
            <span className="flex items-center gap-2 font-medium text-neutral-800 dark:text-neutral-200">
              <span className={`h-3 w-3 rounded ${selected.color}`} />
              {selected.name}
            </span>
          ) : (
            <span className="text-neutral-400 dark:text-neutral-500">
              Choose a community
            </span>
          )}
          <ChevronDown
            className={`h-4 w-4 text-neutral-400 transition-transform dark:text-neutral-500 ${
              open ? "rotate-180" : ""
            }`}
          />
        </button>

        {open && (
          <>
            <div
              className="fixed inset-0 z-10"
              aria-hidden="true"
              onClick={() => setOpen(false)}
            />
            <div
              id={listId}
              role="listbox"
              className="scrollbar-thumb-brand-100 absolute left-0 right-0 top-full z-20 mt-1 max-h-60 overflow-y-auto rounded-xl border border-neutral-200 bg-white py-1 shadow-lg dark:border-neutral-700 dark:bg-neutral-900"
            >
              {communities.length === 0 && (
                <div className="px-3.5 py-2.5 text-sm text-neutral-400 dark:text-neutral-500">
                  No communities available
                </div>
              )}
              {communities.map((c) => {
                const isSelected = c.slug === selected?.slug;
                return (
                  <button
                    key={c.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onSelect(c.slug);
                      setOpen(false);
                    }}
                    className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-sm font-medium text-neutral-700 hover:bg-neutral-50 dark:text-neutral-200 dark:hover:bg-neutral-800"
                  >
                    <span className="flex items-center gap-2">
                      <span className={`h-3 w-3 rounded ${c.color}`} />
                      {c.name}
                      {c.is_member && (
                        <span className="text-xs font-normal text-neutral-400 dark:text-neutral-500">
                          joined
                        </span>
                      )}
                    </span>
                    {isSelected && (
                      <Check
                        className="h-4 w-4 text-indigo-600 dark:text-indigo-400"
                        strokeWidth={3}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

"use client";

import { useId } from "react";
import { Check } from "lucide-react";
import type { PostType } from "@/libs/types";
import { CARD, LABEL, POST_TYPES, TYPE_META } from "./shared";

/* -------------------------------------------------------------------------- */
/*  Post type selector                                                        */
/* -------------------------------------------------------------------------- */

export function PostTypeSelector({
  value,
  onChange,
  disabled = false,
}: {
  value: PostType;
  onChange: (type: PostType) => void;
  /** The type can't change once a post exists. */
  disabled?: boolean;
}) {
  const labelId = useId();

  return (
    <div className={CARD}>
      <span className={`${LABEL} mb-3 block`} id={labelId}>
        Post type
      </span>
      <div
        role="group"
        aria-labelledby={labelId}
        className="grid grid-cols-2 gap-3 sm:grid-cols-4"
      >
        {POST_TYPES.map((t) => {
          const { label, description, chip, icon: Icon } = TYPE_META[t];
          const active = value === t;
          return (
            <button
              key={t}
              type="button"
              onClick={() => onChange(t)}
              aria-pressed={active}
              disabled={disabled}
              className={`relative flex flex-col items-start gap-2 rounded-xl border p-3.5 text-left transition-colors disabled:cursor-not-allowed ${
                active
                  ? "border-indigo-600 bg-indigo-50/60 dark:bg-indigo-950/40"
                  : "border-neutral-200 hover:bg-neutral-50 disabled:opacity-50 disabled:hover:bg-transparent dark:border-neutral-700 dark:hover:bg-neutral-800"
              }`}
            >
              {active && (
                <span className="absolute right-2.5 top-2.5 flex h-4 w-4 items-center justify-center rounded-full bg-indigo-600">
                  <Check className="h-3 w-3 text-white" strokeWidth={3.5} />
                </span>
              )}
              <span
                className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                  active ? "bg-indigo-600 text-white" : chip
                }`}
              >
                <Icon className="h-4 w-4" />
              </span>
              <span>
                <span className="block text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                  {label}
                </span>
                <span className="block text-xs leading-snug text-neutral-500 dark:text-neutral-400">
                  {description}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

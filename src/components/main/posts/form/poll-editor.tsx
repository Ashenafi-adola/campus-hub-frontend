"use client";

import { Plus, X } from "lucide-react";
import { Chip } from "@/components/shared/ui";
import { INPUT, LABEL, MAX_POLL_OPTIONS, MAX_POLL_OPTION_LENGTH, MIN_POLL_OPTIONS, POLL_DURATIONS } from "./shared";

/* -------------------------------------------------------------------------- */
/*  Poll editor                                                               */
/* -------------------------------------------------------------------------- */

export function PollEditor({
  options,
  duration,
  onOptionsChange,
  onDurationChange,
}: {
  options: string[];
  duration: number;
  onOptionsChange: (options: string[]) => void;
  onDurationChange: (days: number) => void;
}) {
  return (
    <div>
      <span className={`${LABEL} mb-1.5 block`}>Poll options</span>
      <div className="space-y-2">
        {options.map((opt, i) => (
          // Options have no stable id and are only edited/removed by position.
          <div key={i} className="flex items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-xs font-bold text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400">
              {i + 1}
            </span>
            <input
              type="text"
              value={opt}
              maxLength={MAX_POLL_OPTION_LENGTH}
              aria-label={`Option ${i + 1}`}
              onChange={(e) =>
                onOptionsChange(options.map((o, idx) => (idx === i ? e.target.value : o)))
              }
              placeholder={`Option ${i + 1}`}
              className={INPUT}
            />
            {options.length > MIN_POLL_OPTIONS && (
              <button
                type="button"
                aria-label={`Remove option ${i + 1}`}
                onClick={() => onOptionsChange(options.filter((_, idx) => idx !== i))}
                className="shrink-0 rounded-lg p-2 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-600 dark:text-neutral-500 dark:hover:bg-neutral-800 dark:hover:text-neutral-200"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        ))}
      </div>

      {options.length < MAX_POLL_OPTIONS && (
        <button
          type="button"
          onClick={() => onOptionsChange([...options, ""])}
          className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
        >
          <Plus className="h-3.5 w-3.5" />
          Add option
        </button>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <span className={LABEL}>Poll length</span>
        <div className="flex gap-2">
          {POLL_DURATIONS.map((d) => (
            <Chip
              key={d.id}
              active={duration === d.id}
              onClick={() => onDurationChange(d.id)}
            >
              {d.label}
            </Chip>
          ))}
        </div>
      </div>
    </div>
  );
}

"use client";

import { ChevronDown, ThumbsDown, ThumbsUp } from "lucide-react";
import { muted, type Faq } from "./help-content";

/* ================================================================= */
/*  FAQ item                                                         */
/* ================================================================= */

export function FaqItem({
  faq,
  open,
  onToggle,
  vote,
  onVote,
  onContact,
}: {
  faq: Faq;
  open: boolean;
  onToggle: () => void;
  vote?: "yes" | "no";
  onVote: (v: "yes" | "no") => void;
  onContact: () => void;
}) {
  const panelId = `faq-panel-${faq.id}`;
  return (
    <div
      className={`rounded-xl border transition-colors ${
        open
          ? "border-indigo-200 bg-indigo-50/40 dark:border-indigo-500/30 dark:bg-indigo-500/5"
          : "border-neutral-200 bg-white hover:border-neutral-300 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-neutral-700"
      }`}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={panelId}
        className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left sm:px-5"
      >
        <span className="text-[15px] font-semibold text-neutral-900 dark:text-neutral-100">
          {faq.q}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-neutral-400 transition-transform duration-200 ${
            open ? "rotate-180 text-indigo-600 dark:text-indigo-400" : ""
          }`}
        />
      </button>

      <div
        id={panelId}
        className={`grid transition-[grid-template-rows] duration-200 ease-out ${
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        }`}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="space-y-3 px-4 pb-4 sm:px-5">
            {faq.a.map((p, i) => (
              <p key={i} className={`text-sm leading-relaxed ${muted}`}>
                {p}
              </p>
            ))}
            {faq.steps && (
              <ol className="space-y-2">
                {faq.steps.map((s, i) => (
                  <li key={i} className="flex gap-3 text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-[11px] font-bold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                      {i + 1}
                    </span>
                    {s}
                  </li>
                ))}
              </ol>
            )}

            <div className="flex flex-wrap items-center gap-3 border-t border-neutral-200/70 pt-3 dark:border-neutral-800">
              {vote ? (
                <p role="status" className={`text-xs ${muted}`}>
                  {vote === "yes" ? (
                    "Thanks for the feedback."
                  ) : (
                    <>
                      Sorry that didn&apos;t help.{" "}
                      <button
                        type="button"
                        onClick={onContact}
                        className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                      >
                        Contact support
                      </button>
                    </>
                  )}
                </p>
              ) : (
                <>
                  <span className={`text-xs ${muted}`}>Was this helpful?</span>
                  <div className="flex gap-1.5">
                    {(
                      [
                        { v: "yes", icon: ThumbsUp, label: "Yes" },
                        { v: "no", icon: ThumbsDown, label: "No" },
                      ] as const
                    ).map(({ v, icon: Icon, label }) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => onVote(v)}
                        className="flex items-center gap-1.5 rounded-full border border-neutral-200 px-3 py-1 text-xs font-semibold text-neutral-600 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

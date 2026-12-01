"use client";

import { type ReactNode } from "react";
import { HINT, LABEL } from "./shared";

/* -------------------------------------------------------------------------- */
/*  Small building blocks                                                     */
/* -------------------------------------------------------------------------- */

export function Field({
  label,
  htmlFor,
  optional,
  counter,
  children,
}: {
  label: string;
  htmlFor?: string;
  optional?: boolean;
  counter?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <label htmlFor={htmlFor} className={LABEL}>
          {label}
          {optional && (
            <span className="ml-1 font-normal text-neutral-400 dark:text-neutral-500">
              (optional)
            </span>
          )}
        </label>
        {counter && <span className={HINT}>{counter}</span>}
      </div>
      {children}
    </div>
  );
}

export function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
        checked ? "bg-indigo-600" : "bg-neutral-200 dark:bg-neutral-700"
      }`}
    >
      <span
        className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
          checked ? "translate-x-5" : ""
        }`}
      />
    </button>
  );
}

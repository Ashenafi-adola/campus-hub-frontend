"use client";

import { useEffect } from "react";

export default function MainError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-w-0 flex-1 items-center justify-center p-6">
      <div className="max-w-md rounded-2xl border border-neutral-200 bg-white p-8 text-center dark:border-neutral-800 dark:bg-neutral-900">
        <h1 className="text-lg font-bold text-neutral-900 dark:text-neutral-100">Something went wrong</h1>
        <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">
          This page hit an unexpected problem. Your data is safe. Try again, and if it keeps
          happening, reload the page.
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Try again
        </button>
      </div>
    </main>
  );
}

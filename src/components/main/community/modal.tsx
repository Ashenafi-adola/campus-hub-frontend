"use client";

// components/CreatingCommunityModal.tsx
// Blocking modal shown while a community is being created.
// - Loading state: spinner + message, can't be dismissed (Escape and backdrop clicks are ignored).
// - Error state: message with "Close" and "Try again" buttons.
// Uses the native <dialog> element, so focus trapping and the backdrop come from the browser.

import { useEffect, useRef } from "react";

interface CreatingCommunityModalProps {
  open: boolean;
  communityName?: string;
  /** When set, the modal switches from the loading view to the error view. */
  error?: string | null;
  onClose: () => void;
  onRetry: () => void;
}

export default function CreatingCommunityModal({
  open,
  communityName,
  error,
  onClose,
  onRetry,
}: CreatingCommunityModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const failed = Boolean(error);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="creating-community-title"
      onCancel={(e) => {
        // Escape: only allowed once we're showing an error.
        e.preventDefault();
        if (failed) onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current && failed) onClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-neutral-200 bg-white p-0 text-neutral-900 shadow-2xl backdrop:bg-black/50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
    >
      {failed ? (
        <div role="alert" className="p-6 text-center">
          <div
            className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600 dark:bg-red-950 dark:text-red-300"
            aria-hidden
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 8v5" />
              <path d="M12 16.5v.01" />
              <circle cx="12" cy="12" r="9.5" />
            </svg>
          </div>
          <h2 id="creating-community-title" className="mt-4 text-base font-semibold">
            Couldn&apos;t create community
          </h2>
          <p className="mt-1.5 text-sm text-neutral-500 dark:text-neutral-400">{error}</p>
          <div className="mt-6 flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm font-semibold text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
            >
              Close
            </button>
            <button
              type="button"
              onClick={onRetry}
              autoFocus
              className="flex-1 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Try again
            </button>
          </div>
        </div>
      ) : (
        <div role="status" aria-live="polite" className="p-8 text-center">
          <svg
            className="mx-auto h-10 w-10 animate-spin text-indigo-600 dark:text-indigo-400"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden
          >
            <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity="0.2" strokeWidth="3" />
            <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          </svg>
          <h2 id="creating-community-title" className="mt-5 text-base font-semibold">
            Creating your community
          </h2>
          <p className="mt-1.5 text-sm text-neutral-500 dark:text-neutral-400">
            {communityName ? (
              <>
                Setting up <span className="font-medium text-neutral-700 dark:text-neutral-200">c/{communityName}</span>. This can take a few seconds if you added images.
              </>
            ) : (
              "This can take a few seconds if you added images."
            )}
          </p>
        </div>
      )}
    </dialog>
  );
}
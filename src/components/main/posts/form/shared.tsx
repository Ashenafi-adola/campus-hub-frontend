"use client";

import { type ComponentType } from "react";
import { BarChart3, HelpCircle, ImageIcon, MessageSquare } from "lucide-react";
import { useCommunities } from "@/hooks/use-communities";
import type { PostType } from "@/libs/types";

/* -------------------------------------------------------------------------- */
/*  Constants                                                                 */
/* -------------------------------------------------------------------------- */

export const MAX_TITLE = 150;
export const MIN_TITLE = 10;
export const MAX_TAGS = 5;
export const MAX_IMAGES = 4;
export const MAX_POLL_OPTIONS = 6;
export const MIN_POLL_OPTIONS = 2;
export const MAX_POLL_OPTION_LENGTH = 60;

export const POLL_DURATIONS = [
  { id: 1, label: "1 day" },
  { id: 3, label: "3 days" },
  { id: 7, label: "7 days" },
] as const;

export const POST_TYPES: PostType[] = ["question", "discussion", "image", "poll"];

export const TYPE_META: Record<
  PostType,
  {
    label: string;
    description: string;
    chip: string;
    icon: ComponentType<{ className?: string }>;
  }
> = {
  question: {
    label: "Question",
    description: "Get answers from your peers",
    chip: "bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300",
    icon: HelpCircle,
  },
  discussion: {
    label: "Discussion",
    description: "Start an open conversation",
    chip: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-300",
    icon: MessageSquare,
  },
  image: {
    label: "Image",
    description: "Share photos with the community",
    chip: "bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-300",
    icon: ImageIcon,
  },
  poll: {
    label: "Poll",
    description: "Let the community vote",
    chip: "bg-violet-50 text-violet-600 dark:bg-violet-950 dark:text-violet-300",
    icon: BarChart3,
  },
};

export const COPY: Record<
  PostType,
  {
    titlePlaceholder: string;
    bodyLabel: string;
    bodyPlaceholder: string;
    bodyRows: number;
  }
> = {
  question: {
    titlePlaceholder: "What do you want to know?",
    bodyLabel: "Details",
    bodyPlaceholder:
      "Include what you've tried, error messages, or any context that helps...",
    bodyRows: 7,
  },
  discussion: {
    titlePlaceholder: "Give your post a clear title",
    bodyLabel: "Body",
    bodyPlaceholder: "What do you want to talk about?",
    bodyRows: 7,
  },
  image: {
    titlePlaceholder: "Give your post a clear title",
    bodyLabel: "Caption (optional)",
    bodyPlaceholder: "Add some context for your photos...",
    bodyRows: 3,
  },
  poll: {
    titlePlaceholder: "What's your poll question?",
    bodyLabel: "Description (optional)",
    bodyPlaceholder: "Add any context for your poll...",
    bodyRows: 3,
  },
};

/* Shared class names */
export const CARD =
  "rounded-2xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900";
export const LABEL = "text-sm font-semibold text-neutral-800 dark:text-neutral-200";
export const HINT = "text-xs text-neutral-400 dark:text-neutral-500";
export const INPUT =
  "w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-sm text-neutral-800 placeholder:text-neutral-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100 dark:placeholder:text-neutral-500";

export type Community = ReturnType<typeof useCommunities>["communities"][number];

/**
 * An image in the form: either one already saved on the post (shown straight
 * from its URL) or a file the user just picked (shown via an object URL).
 */
export type ImageItem =
  | { kind: "existing"; id: string; url: string }
  | { kind: "new"; id: string; file: File };

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                   */
/* -------------------------------------------------------------------------- */

let imageIdCounter = 0;
export const nextImageId = () => `image-${imageIdCounter++}`;

/** Downloads an existing image so it can be re-submitted with an edited post. */
export async function urlToFile(url: string, index: number): Promise<File> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Failed to load image: ${url}`);

  const blob = await response.blob();
  const name =
    new URL(url, window.location.href).pathname.split("/").pop() ||
    `image-${index + 1}`;
  return new File([blob], name, { type: blob.type });
}

/** Pads a loaded option list so the poll editor always shows the minimum rows. */
export function withMinimumOptions(options: string[]): string[] {
  const padded = [...options];
  while (padded.length < MIN_POLL_OPTIONS) padded.push("");
  return padded;
}

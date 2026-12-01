"use client";

import React from "react";
import { Bell, Flag, MessageSquare, Rocket, ShieldCheck, Users } from "lucide-react";

/* ================================================================= */
/*  Types & content                                                  */
/* ================================================================= */

export type CategoryId =
  | "start"
  | "posting"
  | "communities"
  | "account"
  | "notifications"
  | "safety";

export interface Faq {
  id: string;
  category: CategoryId;
  q: string;
  a: string[];
  steps?: string[];
  keywords?: string[];
}

export interface Ticket {
  id: string;
  subject: string;
  status: "open" | "resolved";
  updated: string;
}

export interface TicketInput {
  topic: string;
  subject: string;
  message: string;
  file: File | null;
}

export const CATEGORIES: {
  id: CategoryId;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  tint: string;
}[] = [
  {
    id: "start",
    label: "Getting started",
    description: "Set up your profile and find your people",
    icon: Rocket,
    tint: "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300",
  },
  {
    id: "posting",
    label: "Posting & answering",
    description: "Ask, answer, edit and get accepted",
    icon: MessageSquare,
    tint: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300",
  },
  {
    id: "communities",
    label: "Communities",
    description: "Join, create and moderate",
    icon: Users,
    tint: "bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-300",
  },
  {
    id: "account",
    label: "Account & security",
    description: "Password, email and your data",
    icon: ShieldCheck,
    tint: "bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-300",
  },
  {
    id: "notifications",
    label: "Notifications & messages",
    description: "Alerts, quiet hours and DMs",
    icon: Bell,
    tint: "bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-300",
  },
  {
    id: "safety",
    label: "Safety & reporting",
    description: "Report problems and stay safe",
    icon: Flag,
    tint: "bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300",
  },
];

export const FAQS: Faq[] = [
  {
    id: "f1",
    category: "start",
    q: "How do I create an account?",
    a: [
      "CampusHub is for students, so you sign up with your university email. We send a 6-digit code to that address to confirm it&apos;s really yours.",
    ],
    steps: [
      "Choose Sign up and enter your name, university email and a password.",
      "Open the email from CampusHub and copy the 6-digit code.",
      "Paste the code to verify your account, then pick a few communities to join.",
    ],
    keywords: ["sign up", "register", "verify", "code", "email"],
  },
  {
    id: "f2",
    category: "start",
    q: "How do I join a community?",
    a: ["You can join any public community, or request access to restricted and private ones."],
    steps: [
      "Open Communities from the sidebar and find one that fits your courses or interests.",
      "Select Join. Communities you&apos;ve joined appear under My Communities in the sidebar.",
    ],
    keywords: ["follow", "subscribe"],
  },
  {
    id: "f3",
    category: "start",
    q: "What&apos;s the difference between a question, discussion, image post and poll?",
    a: [
      "A question is for getting answers, and answers can be accepted. A discussion is an open conversation with no single right answer.",
      "An image post shares up to 4 photos with a caption, and a poll lets the community vote on options for 1, 3 or 7 days.",
    ],
    keywords: ["post types", "create post"],
  },
  {
    id: "f4",
    category: "posting",
    q: "How do I ask a good question?",
    a: [
      "Specific questions get faster, better answers. Say what you&apos;re trying to do, what you&apos;ve tried, and include any error messages or code.",
      "Add a few tags so the right people see it, and search first in case it has already been answered.",
    ],
    keywords: ["tips", "tags", "ask"],
  },
  {
    id: "f5",
    category: "posting",
    q: "How do I mark an answer as accepted?",
    a: [
      "Only the person who asked the question can accept an answer, and only one answer can be accepted at a time.",
    ],
    steps: [
      "Open your question and scroll to the answers.",
      "Select Mark as accepted under the answer that solved it.",
      "To change your mind, select Accepted again to remove it.",
    ],
    keywords: ["solved", "best answer"],
  },
  {
    id: "f6",
    category: "posting",
    q: "Can I edit or delete my post?",
    a: [
      "You can edit your own post from the ••• menu on the post at any time.",
      "If a post already has answers, deleting it may need a moderator so other people&apos;s work isn&apos;t lost. Contact support and we&apos;ll sort it out.",
    ],
    keywords: ["remove", "change"],
  },
  {
    id: "f7",
    category: "posting",
    q: "Why was my post removed?",
    a: [
      "Moderators remove posts that break a community&apos;s rules or the CampusHub guidelines, such as sharing answers to active coursework, spam, or harassment.",
      "You get a notification that names the rule. If you think it was a mistake, send us a request with the post title and we&apos;ll review it.",
    ],
    keywords: ["moderation", "deleted", "rules"],
  },
  {
    id: "f8",
    category: "communities",
    q: "How do I create a community?",
    a: ["Any verified student can start a community."],
    steps: [
      "Select New Community in the sidebar.",
      "Choose a name, description, category, icon and banner.",
      "Pick who can see and post (Public, Restricted or Private), add your rules, then create it.",
    ],
    keywords: ["new community", "start"],
  },
  {
    id: "f9",
    category: "communities",
    q: "What do Public, Restricted and Private mean?",
    a: [
      "Public: anyone can read, post and comment. Restricted: anyone can read, but only approved members can post. Private: only approved members can see or post.",
    ],
    keywords: ["visibility", "privacy"],
  },
  {
    id: "f10",
    category: "communities",
    q: "How do I make someone a moderator?",
    a: [
      "Community owners can promote members from the community&apos;s Members tab. Moderators can remove posts, pin posts and manage reports for that community.",
    ],
    keywords: ["admin", "owner", "roles"],
  },
  {
    id: "f11",
    category: "account",
    q: "How do I change my password?",
    a: ["You can change your password any time while signed in."],
    steps: [
      "Open Settings from your profile menu, then choose Account.",
      "Under Change password, enter your current password and a new one.",
      "Select Update password. Forgot it? Use Forgot password on the sign-in page.",
    ],
    keywords: ["reset", "login", "forgot"],
  },
  {
    id: "f12",
    category: "account",
    q: "Can I change my university or email?",
    a: [
      "Your verified university email can&apos;t be changed in the app, because it proves you&apos;re a student there.",
      "If you moved universities or lost access to your email, send us a request and we&apos;ll help you move your account.",
    ],
    keywords: ["transfer", "school", "edu"],
  },
  {
    id: "f13",
    category: "account",
    q: "How do I delete my account?",
    a: ["Deleting your account permanently removes your profile, posts, answers and saved items. It can&apos;t be undone."],
    steps: [
      "Open Settings and choose Account.",
      "Scroll to the Danger zone and select Delete.",
      "Type DELETE to confirm.",
    ],
    keywords: ["close account", "remove data"],
  },
  {
    id: "f14",
    category: "notifications",
    q: "How do I turn off notifications?",
    a: [
      "In Settings, open Notifications. You can switch off individual alerts by In-app, Email or Push, pause everything, or set quiet hours so you&apos;re not disturbed at night.",
    ],
    keywords: ["mute", "alerts", "email", "push"],
  },
  {
    id: "f15",
    category: "notifications",
    q: "Someone keeps sending me unwanted messages. What can I do?",
    a: [
      "Open the conversation, choose Block from the ••• menu, and the person can no longer message you. You can also report them there.",
      "To limit who can message you in future, go to Settings, then Privacy, and change Who can message me.",
    ],
    keywords: ["dm", "harassment", "block", "spam"],
  },
  {
    id: "f16",
    category: "safety",
    q: "How do I report a post or user?",
    a: ["Reports are private, and the person you report is never told who reported them."],
    steps: [
      "Open the ••• menu on the post, comment or profile.",
      "Select Report and choose the reason that fits best.",
      "Add details if you like, then submit.",
    ],
    keywords: ["abuse", "inappropriate", "flag"],
  },
  {
    id: "f17",
    category: "safety",
    q: "What happens after I send a report?",
    a: [
      "Community moderators review reports first, and serious violations are escalated to the CampusHub team. We may remove content, warn the person, or suspend the account.",
      "If you feel unsafe, contact campus security or local emergency services first, then tell us.",
    ],
    keywords: ["review", "ban", "suspend"],
  },
  {
    id: "f18",
    category: "safety",
    q: "Who can see my profile and activity?",
    a: [
      "You choose. In Settings, open Privacy to make your profile public, visible only to your university, or private, and to hide your activity, reputation or online status.",
    ],
    keywords: ["data", "visibility", "private"],
  },
];

export const POPULAR_SEARCHES = [
  "Reset password",
  "Accepted answer",
  "Report a post",
  "Delete account",
];

export const TOPICS = [
  "Account or login",
  "Posts or answers",
  "Communities",
  "Report a bug",
  "Safety concern",
  "Something else",
];

export const INITIAL_TICKETS: Ticket[] = [
  { id: "CH-2038", subject: "Can&apos;t verify my university email", status: "open", updated: "2 hours ago" },
  { id: "CH-1990", subject: "Community name change request", status: "resolved", updated: "3 days ago" },
];

/* ================================================================= */
/*  Shared styles                                                    */
/* ================================================================= */

export const card =
  "rounded-2xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900";
export const muted = "text-neutral-500 dark:text-neutral-400";
export const inputCls =
  "w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-sm text-neutral-800 placeholder:text-neutral-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100 dark:placeholder:text-neutral-500";
export const labelCls =
  "mb-1.5 block text-sm font-semibold text-neutral-800 dark:text-neutral-200";

export const MAX_MESSAGE = 1000;
export const MAX_FILE_BYTES = 5 * 1024 * 1024;

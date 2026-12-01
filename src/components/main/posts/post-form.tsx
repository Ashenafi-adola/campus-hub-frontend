"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useCommunities } from "@/hooks/use-communities";
import type { PostType, NewPost, Post } from "@/libs/types";
import { createPost, getPost, updatePost } from "@/libs/api";
import { CARD, COPY, INPUT, LABEL, MAX_IMAGES, MAX_TITLE, MIN_POLL_OPTIONS, MIN_TITLE, nextImageId, urlToFile, withMinimumOptions, type ImageItem } from "./form/shared";
import { Field, Switch } from "./form/fields";
import { PostTypeSelector } from "./form/post-type-selector";
import { CommunityPicker } from "./form/community-picker";
import { ImageUploader } from "./form/image-uploader";
import { PollEditor } from "./form/poll-editor";
import { TagInput } from "./form/tag-input";
import PostStatusModal, { type PostingState } from "./post-status-modal";
import { useRouter } from "next/navigation";

/* -------------------------------------------------------------------------- */
/*  Post form                                                                 */
/* -------------------------------------------------------------------------- */

interface PostFormProps {
  type: PostType;
  setType: (type: PostType) => void;
  /** "new" to create a post, otherwise the id of the post being edited. */
  action?: string;
  /** Pre-selects (and hides the picker for) a community. */
  slug?: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

function PostForm({
  type,
  setType,
  action = "new",
  slug,
  onSuccess,
  onCancel,
}: PostFormProps) {
  const parsedId = Number(action);
  const postId = action === "new" || Number.isNaN(parsedId) ? null : parsedId;
  const router = useRouter();
  const isEditing = postId !== null;

  const [communitySlug, setCommunitySlug] = useState<string | undefined>(slug);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [images, setImages] = useState<ImageItem[]>([]);
  const [pollOptions, setPollOptions] = useState<string[]>(["", ""]);
  const [pollDuration, setPollDuration] = useState<number>(3);
  const [notify, setNotify] = useState(true);
  const [loading, setLoading] = useState(isEditing);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState<PostingState | null>(null);
  const [post, setPost] = useState<Post | null>(null);

  const titleId = useId();
  const bodyId = useId();
  const { communities } = useCommunities();

  // Keep the latest setType without making the load effect depend on its identity.
  const setTypeRef = useRef(setType);
  useEffect(() => {
    setTypeRef.current = setType;
  }, [setType]);

  /* ---- load existing post (edit mode) ---- */
  useEffect(() => {
    if (postId === null) return;

    let cancelled = false;
    (async () => {
      try {
        const data = await getPost(postId);
        if (cancelled) return;

        setCommunitySlug(data.community.slug);
        setTitle(data.title);
        setTypeRef.current(data.post_type);
        setBody(data.content);
        setTags(data.tags ?? []);
        if (data.post_type === "poll" && data.polls) {
          setPollOptions(withMinimumOptions(data.polls.map((p) => p.text)));
        }
        if (data.post_type === "image" && data.images) {
          // Show saved images straight from their URLs. They're only
          // downloaded again at submit time (see `submit`).
          setImages(
            data.images.slice(0, MAX_IMAGES).map((url) => ({
              kind: "existing" as const,
              id: nextImageId(),
              url,
            })),
          );
        }
      } catch (err) {
        if (cancelled) return;
        console.error(err);
        setError("We couldn't load this post. Refresh the page to try again.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [postId]);

  /* ---- derived state ---- */
  const community = communities.find((c) => c.slug === communitySlug) ?? null;
  const filledOptions = pollOptions.map((o) => o.trim()).filter(Boolean);

  const missing: string[] = [];
  if (!community) missing.push("Choose a community");
  if (title.trim().length < MIN_TITLE) {
    missing.push(`Write a title (${MIN_TITLE}+ characters)`);
  }
  if (type === "image" && images.length === 0) missing.push("Add at least one image");
  if (type === "poll" && filledOptions.length < MIN_POLL_OPTIONS) {
    missing.push("Add at least two poll options");
  }
  const canPost = missing.length === 0 && !submitting && !loading;

  let statusText: string;
  if (error) statusText = error;
  else if (loading) statusText = "Loading post...";
  else if (missing.length === 0) statusText = "Ready to post";
  else statusText = missing[0];

  let submitLabel: string;
  if (isEditing) submitLabel = submitting ? "Updating..." : "Update";
  else submitLabel = submitting ? "Posting..." : "Post";

  /* ---- handlers ---- */
  const addImages = (incoming: File[]) =>
    setImages((prev) => {
      const room = MAX_IMAGES - prev.length;
      const accepted = incoming
        .filter((f) => f.type.startsWith("image/"))
        .slice(0, room)
        .map((file) => ({ kind: "new" as const, id: nextImageId(), file }));
      return accepted.length ? [...prev, ...accepted] : prev;
    });

  const removeImage = (id: string) =>
    setImages((prev) => prev.filter((item) => item.id !== id));

  const submit = async () => {
    if (!canPost || !community) return;

    setSubmitting(true);
    setError(null);

    // The API takes files, so saved images are downloaded again here, only
    // for the ones the user kept.
    let imageFiles: File[] | undefined;
    if (type === "image") {
      try {
        imageFiles = await Promise.all(
          images.map((item, i) =>
            item.kind === "new" ? item.file : urlToFile(item.url, i),
          ),
        );
      } catch (err) {
        console.error(err);
        setError("We couldn't read one of the saved images. Remove it and add it again.");
        setSubmitting(false);
        return;
      }
    }

    const payload: NewPost = {
      post_type: type,
      community_id: community.id,
      title: title.trim(),
      content: body.trim(),
      tags,
      poll_length: type === "poll" ? pollDuration : undefined,
      images: imageFiles,
      polls: type === "poll" ? filledOptions : undefined,
    };

    try {
      // TODO: `notify` is collected but not part of NewPost yet.
      if (isEditing) { 
        setState({ phase: "posting", mode: "updated" })
        const res = await updatePost(payload, postId); 
        setPost(res)
        setState({ phase: "success", mode: "updated" })
      }
      else { 
        setState({ phase: "posting", mode: "created" }) 
        const res = await createPost(payload); 
        setPost(res)
        setState({ phase: "success", mode: "created" }) 
      };
      onSuccess?.();
    } catch {
      if ( isEditing ) {
        setState({ phase: "error", mode: "created", message: "We couldn't update your post. Please try again." }) 
      }
      else {
        setState({ phase: "error", mode: "created", message: "We couldn't publish your post. Please try again." }) 
      }
      setError(
        isEditing
          ? "We couldn't update your post. Please try again."
          : "We couldn't publish your post. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const copy = COPY[type];

  return (
    <>
    {state && <PostStatusModal
        state={state} 
        onDismiss={()=>setSubmitting(false)}
        postTitle={post?.title}
        hasImages={post?.post_type === "image"}
        viewHref={post ? `/posts/detail/${post.id}`: undefined}
        onRetry={async ()=> await submit()}
        onCreateAnother={() => router.push("/posts/new")}
        onContinueEditing={() => post && router.push(`/posts/${post.id}`)}
        onGoHome={() => router.push("/")}
      />}
      <div className="space-y-4">
        <PostTypeSelector value={type} onChange={setType} disabled={isEditing} />

        <div className={`${CARD} space-y-5`}>
          {!slug && (
            <CommunityPicker
              communities={communities}
              selected={community}
              onSelect={setCommunitySlug}
            />
          )}

          <Field label="Title" htmlFor={titleId} counter={`${title.length}/${MAX_TITLE}`}>
            <input
              id={titleId}
              type="text"
              value={title}
              maxLength={MAX_TITLE}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={copy.titlePlaceholder}
              className={INPUT}
            />
          </Field>

          {type === "image" && (
            <ImageUploader items={images} onAdd={addImages} onRemove={removeImage} />
          )}

          {type === "poll" && (
            <PollEditor
              options={pollOptions}
              duration={pollDuration}
              onOptionsChange={setPollOptions}
              onDurationChange={setPollDuration}
            />
          )}

          <Field label={copy.bodyLabel} htmlFor={bodyId}>
            <textarea
              id={bodyId}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={copy.bodyPlaceholder}
              rows={copy.bodyRows}
              className={`${INPUT} resize-y`}
            />
          </Field>

          <TagInput tags={tags} onChange={setTags} />

          {type === "question" && (
            <div className="flex items-center justify-between gap-4 rounded-xl bg-neutral-50 px-4 py-3 dark:bg-neutral-800">
              <div>
                <div className={LABEL}>Notify me about answers</div>
                <div className="text-xs text-neutral-500 dark:text-neutral-400">
                  Get a notification when someone answers this question
                </div>
              </div>
              <Switch checked={notify} onChange={setNotify} label="Notify me about answers" />
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
          <p
            role={error ? "alert" : "status"}
            className={`text-xs ${
              error ? "text-red-600 dark:text-red-400" : "text-neutral-400 dark:text-neutral-500"
            }`}
          >
            {statusText}
          </p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="rounded-xl px-4 py-2.5 text-sm font-semibold text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled
              title="Drafts aren't available yet"
              className="rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm font-semibold text-neutral-700 hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
            >
              Save draft
            </button>
            <button
              type="button"
              onClick={submit}
              disabled={!canPost}
              className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-400 dark:disabled:bg-neutral-700 dark:disabled:text-neutral-500"
            >
              {submitLabel}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

export default PostForm;

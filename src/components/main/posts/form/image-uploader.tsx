"use client";

import { useEffect, useId, useState } from "react";
import Image from "next/image";
import { ImageIcon, X } from "lucide-react";
import { HINT, MAX_IMAGES, type ImageItem } from "./shared";
import { Field } from "./fields";

/* -------------------------------------------------------------------------- */
/*  Image uploader                                                            */
/* -------------------------------------------------------------------------- */

/**
 * Creates object URLs for the newly picked files (keyed by item id) and
 * revokes them when the list changes or the component unmounts.
 */
export function useObjectUrls(items: ImageItem[]): Record<string, string> {
  const [urls, setUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    const next: Record<string, string> = {};
    for (const item of items) {
      if (item.kind === "new") next[item.id] = URL.createObjectURL(item.file);
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setUrls(next);
    return () => Object.values(next).forEach((url) => URL.revokeObjectURL(url));
  }, [items]);

  return urls;
}

export function ImageUploader({
  items,
  onAdd,
  onRemove,
}: {
  items: ImageItem[];
  onAdd: (files: File[]) => void;
  onRemove: (id: string) => void;
}) {
  const [dragging, setDragging] = useState(false);
  const inputId = useId();
  const objectUrls = useObjectUrls(items);
  const total = items.length;

  const tile =
    "group relative aspect-square overflow-hidden rounded-xl border border-neutral-200 dark:border-neutral-700";

  return (
    <Field label="Images" htmlFor={inputId} counter={`${total}/${MAX_IMAGES}`}>
      {total > 0 && (
        <div className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {items.map((item, i) => {
            // Existing images render straight from their URL; new files wait
            // for their object URL (one render after being picked).
            const src = item.kind === "existing" ? item.url : objectUrls[item.id];
            if (!src) return null;
            const alt = item.kind === "new" ? item.file.name : `Image ${i + 1}`;

            return (
              <div key={item.id} className={tile}>
                <Image
                  src={src}
                  alt={alt}
                  width={100}
                  height={100}
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => onRemove(item.id)}
                  aria-label={`Remove ${alt}`}
                  className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-neutral-900/70 text-white hover:bg-neutral-900"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {total < MAX_IMAGES && (
        <label
          htmlFor={inputId}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            onAdd(Array.from(e.dataTransfer.files));
          }}
          className={`flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed py-8 text-center transition-colors ${
            dragging
              ? "border-indigo-500 bg-indigo-50/60 dark:bg-indigo-950/40"
              : "border-neutral-300 bg-neutral-50/70 hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-800/70 dark:hover:bg-neutral-800"
          }`}
        >
          <input
            id={inputId}
            type="file"
            accept="image/*"
            multiple
            className="sr-only"
            onChange={(e) => {
              onAdd(Array.from(e.target.files ?? []));
              e.target.value = "";
            }}
          />
          <ImageIcon className="h-6 w-6 text-neutral-400 dark:text-neutral-500" />
          <span className="text-sm font-semibold text-neutral-700 dark:text-neutral-200">
            Drag and drop, or click to upload
          </span>
          <span className={HINT}>Up to {MAX_IMAGES} images</span>
        </label>
      )}
    </Field>
  );
}

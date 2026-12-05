"use client";

import { useRef, useState } from "react";

import { createClient } from "@/lib/supabase/client";

/**
 * Upload an avatar or a banner.
 *
 * Goes straight from the browser to storage rather than through us. The
 * bucket policy is `(storage.foldername(name))[1] = auth.uid()`, so a file
 * has to live in a folder named after the uploader and Postgres enforces
 * that: there is nothing for a server route to add except a round trip
 * and a memory spike on a 5MB photo.
 *
 * Note the folder is the **user's** id, not the profile's. Someone
 * uploading a picture for a label they run still writes under their own
 * folder, because that is what the policy checks.
 *
 * The key goes into a hidden input and is saved with the rest of the form,
 * so picking a file and then abandoning the page changes nothing. The
 * orphan object stays in the bucket; the policies allow insert and update
 * but not delete, so tidying those up is a backend job.
 */

/** What each bucket accepts. Rejecting here saves an upload that fails. */
const MAX_BYTES = { avatars: 5 * 1024 * 1024, banners: 10 * 1024 * 1024 };
const TYPES = ["image/jpeg", "image/png", "image/webp"];

export function ImageField({
  name,
  bucket,
  caption,
  hint,
  initialKey,
  initialUrl,
  aspect,
  rounded,
}: {
  /** The form field carrying the stored key, e.g. avatar_key. */
  name: string;
  bucket: "avatars" | "banners";
  caption: string;
  hint: string;
  initialKey: string | null;
  initialUrl: string | null;
  aspect: string;
  rounded: string;
}) {
  const [key, setKey] = useState(initialKey ?? "");
  const [preview, setPreview] = useState(initialUrl);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  async function onPick(file: File) {
    setError(null);

    if (!TYPES.includes(file.type)) {
      setError("JPEG, PNG or WebP.");
      return;
    }
    const limit = MAX_BYTES[bucket];
    if (file.size > limit) {
      setError(`That is over ${limit / 1024 / 1024}MB. Try a smaller one.`);
      return;
    }

    setBusy(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setError("Your session has expired. Sign in again.");
        return;
      }

      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      // Matches the app's shape, and the timestamp keeps a replacement
      // from being cached as the old picture.
      const path = `${user.id}/${bucket}-${Date.now()}.${ext}`;

      const { error: upload } = await supabase.storage
        .from(bucket)
        .upload(path, file, { cacheControl: "3600", upsert: false });

      if (upload) {
        setError(upload.message);
        return;
      }

      setKey(path);
      // Local preview: the stored object is private and signing it would
      // be another round trip to show something already on this machine.
      setPreview(URL.createObjectURL(file));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <p className="text-muted text-xs tracking-wide uppercase">{caption}</p>

      <div className="mt-2 flex items-start gap-4">
        <div
          className={`bg-surface-2 w-28 shrink-0 overflow-hidden ${rounded}`}
          style={{ aspectRatio: aspect }}
        >
          {preview ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={preview}
              alt=""
              className="h-full w-full object-cover"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="text-faint flex h-full w-full items-center justify-center text-[0.6rem]">
              None
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <input
            ref={input}
            type="file"
            accept={TYPES.join(",")}
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onPick(file);
              // Reset, or picking the same file twice does nothing.
              e.target.value = "";
            }}
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => input.current?.click()}
            className="border-line hover:border-fg/30 rounded-full border px-4 py-2 text-xs transition-colors disabled:opacity-50"
          >
            {busy ? "Uploading" : preview ? "Replace" : "Upload"}
          </button>

          <p className="text-faint mt-2 text-xs leading-relaxed">{hint}</p>
          {error && <p className="text-accent mt-2 text-xs">{error}</p>}
        </div>
      </div>

      <input type="hidden" name={name} value={key} />
    </div>
  );
}

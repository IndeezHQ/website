"use client";

import { useActionState, useState } from "react";

import { publishOriginal, type PublishResult } from "../original-actions";

import { toSlug } from "@/lib/slug";
import type { OriginalDraft } from "@/lib/zine";

/**
 * The originals editor, for both writing and editing.
 *
 * On a new piece the slug preview updates as the title is typed, because the
 * address is permanent once published and the writer should see it before
 * committing rather than discover it afterwards. On an edit the slug is
 * fixed and shown as such: it is already in the app.
 */

const field =
  "border-line bg-surface focus:border-fg/40 text-fg mt-1.5 w-full rounded-xl border px-4 py-3 text-base outline-none";
const label = "text-muted block text-xs tracking-wide uppercase";

function newId() {
  return typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : "00000000-0000-4000-8000-000000000000";
}

export function OriginalForm({ draft }: { draft?: OriginalDraft }) {
  // Stable for the life of the form, so the previewed address is the real one.
  const [id] = useState(() => draft?.id ?? newId());
  const [title, setTitle] = useState(draft?.title ?? "");
  const [state, action, pending] = useActionState<
    PublishResult | null,
    FormData
  >(publishOriginal, null);

  const slug = draft?.slug ?? (title.trim() ? toSlug(title, id) : null);
  const editing = Boolean(draft);

  if (state?.ok) {
    return (
      <div className="border-line-soft bg-surface/40 mt-8 rounded-2xl border p-6">
        <p className="font-medium">{editing ? "Saved" : "Published"}</p>
        <p className="text-muted mt-2 text-sm">
          It is live, and the app can link to it.
        </p>
        <a
          href={state.url}
          target="_blank"
          rel="noreferrer"
          className="text-accent mt-3 inline-block text-sm break-all underline underline-offset-4"
        >
          {state.url}
        </a>
      </div>
    );
  }

  return (
    <form action={action} className="mt-8 flex max-w-2xl flex-col gap-4">
      <input type="hidden" name="id" value={editing ? id : ""} />
      {slug && <input type="hidden" name="slug" value={slug} />}

      <label className={label}>
        Title
        <input
          name="title"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className={`${field} normal-case`}
        />
      </label>

      {slug && (
        <p className="text-faint -mt-2 text-xs break-all">
          {editing ? "Published at" : "Will publish at"} indeez.world/zine/
          {slug}
          {editing && ". This cannot change, the app has it."}
        </p>
      )}

      <label className={label}>
        Standfirst
        <textarea
          name="description"
          rows={2}
          defaultValue={draft?.description ?? ""}
          className={`${field} normal-case`}
          placeholder="One or two sentences. This is what shows on the card."
        />
      </label>

      <label className={label}>
        Byline
        <input
          name="byline"
          defaultValue={draft?.publisher ?? ""}
          className={`${field} normal-case`}
          placeholder="Leave empty to use your own name"
        />
      </label>

      <label className={label}>
        Image address
        <input
          name="image_url"
          type="url"
          defaultValue={draft?.image_url ?? ""}
          className={`${field} normal-case`}
          placeholder="https://"
        />
      </label>

      <label className={label}>
        Article
        <textarea
          name="body"
          rows={16}
          required
          defaultValue={draft?.body ?? ""}
          className={`${field} font-mono text-sm normal-case`}
          placeholder="Markdown. Headings, links and lists all work."
        />
      </label>

      <label className={label}>
        Status
        <select
          name="status"
          defaultValue={draft?.status ?? "approved"}
          className={`${field} normal-case`}
        >
          <option value="approved">Approved, shows in the app</option>
          <option value="featured">Featured</option>
          <option value="hidden">Hidden, save without showing it</option>
        </select>
      </label>

      <button
        type="submit"
        disabled={pending}
        className="bg-accent mt-2 self-start rounded-full px-6 py-3 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
      >
        {pending ? "Saving" : editing ? "Save changes" : "Publish"}
      </button>

      {state && !state.ok && (
        <p role="alert" className="text-accent text-sm">
          {state.error}
        </p>
      )}
    </form>
  );
}

import Link from "next/link";
import { notFound } from "next/navigation";

import { OriginalForm } from "../original-form";

import { getOriginalForEdit } from "@/lib/zine-queue";

/** Edit a published original. The address is already fixed. */
export const metadata = { title: "Edit original" };

export default async function EditOriginalPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const draft = await getOriginalForEdit(id);
  if (!draft) notFound();

  return (
    <section>
      <Link
        href="/staff/newsroom"
        className="text-faint hover:text-fg text-xs transition-colors"
      >
        Back to the newsroom
      </Link>

      <h2 className="mt-4 text-xl font-semibold tracking-tight">
        Edit an original
      </h2>
      <p className="text-muted mt-2 max-w-2xl text-sm leading-relaxed">
        The web address stays as it is: the app already has it. Leaving the
        byline alone keeps whoever wrote it.
      </p>

      <OriginalForm draft={draft} />
    </section>
  );
}

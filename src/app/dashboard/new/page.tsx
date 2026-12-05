import Link from "next/link";

import { CreatePageForm } from "./create-page-form";

/**
 * Create a page: an artist, a label, a venue or a record store.
 *
 * Pictures and the look are left to the editor afterwards. Creating
 * something should be short, and `create_page` takes neither.
 */
export const metadata = { title: "Create a page" };

export default function NewPagePage() {
  return (
    <section>
      <Link
        href="/dashboard"
        className="text-faint hover:text-fg text-xs transition-colors"
      >
        Back to your dashboard
      </Link>

      <h2 className="mt-4 text-xl font-semibold tracking-tight">
        Create a page
      </h2>
      <p className="text-muted mt-2 max-w-xl text-sm leading-relaxed">
        A page is separate from you: it has its own handle, its own look, and
        its own team. You will be its owner.
      </p>

      <CreatePageForm />
    </section>
  );
}

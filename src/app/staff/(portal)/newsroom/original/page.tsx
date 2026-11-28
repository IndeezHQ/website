import Link from "next/link";

import { OriginalForm } from "./original-form";

/**
 * Write an Indeez original.
 *
 * Produces the same article shape as a fed one (spec §4); the only
 * difference is that `link` points at our own `/zine/<slug>` page rather
 * than a publisher's.
 */
export const metadata = { title: "New original" };

export default function NewOriginalPage() {
  return (
    <section>
      <Link
        href="/staff/newsroom"
        className="text-faint hover:text-fg text-xs transition-colors"
      >
        Back to the feed queue
      </Link>

      <h2 className="mt-4 text-xl font-semibold tracking-tight">
        Write an original
      </h2>
      <p className="text-muted mt-2 max-w-2xl text-sm leading-relaxed">
        Publishing creates the article and its public page at once. The web
        address is built from the title and cannot change afterwards, because
        the app stores it.
      </p>

      <OriginalForm />
    </section>
  );
}

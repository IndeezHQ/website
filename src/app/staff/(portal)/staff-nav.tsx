"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * The two sections of the portal, and they are two different jobs.
 *
 * The Newsroom is editorial: the feed, the sources, writing an
 * original. Stats is the numbers, usage and release health together.
 * They used to be three tabs with the numbers split across two of
 * them, which made the portal read as one thing with a reporting tab
 * bolted on rather than as the two jobs it actually holds.
 *
 * Newsroom first because it is the one that does work: curating is
 * daily and the numbers are a weekly glance. /staff redirects here, so
 * the first tab is also where the door opens.
 */
const sections = [
  { href: "/staff/newsroom", label: "Newsroom" },
  { href: "/staff/stats", label: "Stats" },
] as const;

export function StaffNav() {
  const pathname = usePathname();

  return (
    <nav className="mt-6 flex flex-wrap gap-2">
      {sections.map(({ href, label }) => {
        // Every section has its own path now, so a prefix match is
        // enough: the index used to be /staff and needed an exact
        // match or it looked active on every page in the portal.
        const active = pathname.startsWith(href);

        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`rounded-full border px-4 py-2 text-sm transition-colors ${
              active
                ? "border-accent bg-accent/15 text-fg"
                : "border-line text-muted hover:border-fg/30 hover:text-fg"
            }`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

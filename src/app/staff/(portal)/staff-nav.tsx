"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** The three sections of the portal. Newsroom is the one that does work. */
const sections = [
  { href: "/staff", label: "App stats" },
  { href: "/staff/performance", label: "Performance" },
  { href: "/staff/newsroom", label: "Newsroom" },
] as const;

export function StaffNav() {
  const pathname = usePathname();

  return (
    <nav className="mt-6 flex flex-wrap gap-2">
      {sections.map(({ href, label }) => {
        // Exact match for the index, prefix for the rest, or "App stats"
        // would look active on every page.
        const active =
          href === "/staff" ? pathname === href : pathname.startsWith(href);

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

import Link from "next/link";

import { StatIcon, type StatIconName } from "../staff/(portal)/stat-icons";

/**
 * One door on the hub.
 *
 * Renders as a dead card rather than a link when there is nothing behind
 * it yet, so the shape of the place is visible before every room is built
 * and nobody clicks something that goes nowhere.
 */
export function HubTile({
  icon,
  label,
  description,
  href,
  soon,
}: {
  icon: StatIconName;
  label: string;
  description: string;
  href?: string;
  soon?: boolean;
}) {
  const body = (
    <>
      <StatIcon
        name={icon}
        className={`h-5 w-5 shrink-0 ${soon ? "text-faint" : "text-accent"}`}
      />
      <div className="min-w-0">
        <p className="font-medium">
          {label}
          {soon && (
            <span className="text-faint ml-2 text-xs font-normal">
              Coming soon
            </span>
          )}
        </p>
        <p className="text-muted mt-1 text-sm leading-relaxed">{description}</p>
      </div>
    </>
  );

  const className =
    "border-line bg-surface/70 flex items-start gap-3 rounded-2xl border p-5";

  if (!href) return <div className={`${className} opacity-60`}>{body}</div>;

  return (
    <Link
      href={href}
      className={`${className} hover:border-fg/30 transition-colors`}
    >
      {body}
    </Link>
  );
}

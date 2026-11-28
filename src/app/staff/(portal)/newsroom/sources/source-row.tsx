"use client";

import { useState, useTransition } from "react";

import { setSourceAutoApprove, setSourceEnabled } from "./actions";

import { SOURCE_STATUS_LABEL, isManualOnly, type ZineSource } from "@/lib/zine";

/**
 * One publication.
 *
 * Two switches, and they are not the same thing. `enabled` stops the fetch
 * entirely. `auto approve` keeps fetching but sends everything to the
 * pending queue instead of straight to the app, which is what you want when
 * a publication is still worth reading but has started posting filler.
 */

const STATUS_STYLE: Record<string, string> = {
  ok: "border-accent/50 text-accent",
  blocked: "border-volt/50 text-volt",
  error: "border-volt/50 text-volt",
};

export function SourceRow({ source }: { source: ZineSource }) {
  const [enabled, setEnabled] = useState(source.enabled);
  const [auto, setAuto] = useState(source.auto_approve);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const manual = isManualOnly(source);

  function toggle(
    which: "enabled" | "auto",
    next: boolean,
    call: () => Promise<{ ok: boolean; error?: string }>
  ) {
    setError(null);
    const set = which === "enabled" ? setEnabled : setAuto;
    set(next);

    startTransition(async () => {
      const result = await call();
      if (!result.ok) {
        set(!next);
        setError(result.error ?? "Could not save that");
      }
    });
  }

  return (
    <li className="border-line-soft bg-surface/40 rounded-2xl border p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-medium">{source.name}</p>
          <p className="text-faint mt-1 text-xs">
            {[
              source.country,
              manual ? "Manual only" : null,
              source.last_fetched_at
                ? `Last fetched ${formatWhen(source.last_fetched_at)}`
                : "Never fetched",
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          {source.feed_url && (
            <a
              href={source.feed_url}
              target="_blank"
              rel="noreferrer"
              className="text-faint hover:text-fg mt-1 block truncate text-xs underline underline-offset-4 transition-colors"
            >
              {source.feed_url}
            </a>
          )}
        </div>

        {source.last_status && (
          <span
            className={`shrink-0 rounded-full border px-2 py-0.5 text-[0.65rem] tracking-wide uppercase ${
              STATUS_STYLE[source.last_status] ?? "border-line text-faint"
            }`}
          >
            {SOURCE_STATUS_LABEL[source.last_status] ?? source.last_status}
          </span>
        )}
      </div>

      {source.last_error && (
        <p className="text-faint mt-2 line-clamp-2 text-xs">
          {source.last_error}
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <Switch
          on={enabled}
          disabled={pending || manual}
          onLabel="Fetching"
          offLabel="Paused"
          onClick={() =>
            toggle("enabled", !enabled, () =>
              setSourceEnabled(source.id, !enabled)
            )
          }
        />
        <Switch
          on={auto}
          disabled={pending}
          onLabel="Publishes straight away"
          offLabel="Goes to pending"
          onClick={() =>
            toggle("auto", !auto, () => setSourceAutoApprove(source.id, !auto))
          }
        />
      </div>

      {error && <p className="text-accent mt-2 text-xs">{error}</p>}
    </li>
  );
}

function Switch({
  on,
  disabled,
  onLabel,
  offLabel,
  onClick,
}: {
  on: boolean;
  disabled: boolean;
  onLabel: string;
  offLabel: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      disabled={disabled}
      onClick={onClick}
      className={`rounded-full border px-3 py-1.5 text-xs transition-colors disabled:opacity-40 ${
        on
          ? "border-accent/50 text-accent"
          : "border-line text-faint hover:border-fg/30"
      }`}
    >
      {on ? onLabel : offLabel}
    </button>
  );
}

function formatWhen(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "at an unknown time";

  const hours = Math.floor((Date.now() - d.getTime()) / 3_600_000);
  if (hours < 1) return "within the hour";
  if (hours < 24) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;

  const days = Math.floor(hours / 24);
  return `${days} ${days === 1 ? "day" : "days"} ago`;
}

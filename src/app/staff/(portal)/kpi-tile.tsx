/**
 * A dashboard tile.
 *
 * Every tile on the dashboard is a placeholder in this pass, so the
 * placeholder state is the designed state rather than a gap: it says what
 * the number will be and what it is waiting on, which is more useful to the
 * team right now than a zero that looks like a measurement.
 */
export function KpiTile({
  label,
  value,
  waitingOn,
  href,
}: {
  label: string;
  /** Omit while there is no real number. Never pass a zero as a stand in. */
  value?: string;
  /** What has to land before this shows a number. */
  waitingOn?: string;
  href?: string;
}) {
  const body = (
    <>
      <p className="text-faint text-xs tracking-wide uppercase">{label}</p>
      {value ? (
        <p className="mt-3 text-3xl font-semibold tracking-tight">{value}</p>
      ) : (
        <p className="text-muted mt-3 text-2xl font-semibold tracking-tight">
          &mdash;
        </p>
      )}
      {waitingOn && <p className="text-faint mt-2 text-xs">{waitingOn}</p>}
    </>
  );

  const className =
    "border-line-soft bg-surface/40 block rounded-2xl border p-5";

  return href ? (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className={`${className} hover:border-fg/30 transition-colors`}
    >
      {body}
    </a>
  ) : (
    <div className={className}>{body}</div>
  );
}

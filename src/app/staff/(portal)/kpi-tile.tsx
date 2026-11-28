import { StatIcon, type StatIconName } from "./stat-icons";

/**
 * A dashboard tile.
 *
 * Every tile here is a placeholder, so the placeholder state is the designed
 * state: it says what the number will be and what it is waiting on, which is
 * more use to the team right now than a zero that looks like a measurement.
 *
 * The first pass put all of that in the two faintest greys on a starfield,
 * and a tile of dim text on a dark texture reads as empty whatever it says.
 * The label is now white and the icon carries the colour, so a row of tiles
 * can be scanned rather than squinted at.
 */
export function KpiTile({
  icon,
  label,
  value,
  waitingOn,
  href,
}: {
  icon: StatIconName;
  label: string;
  /** Omit while there is no real number. Never pass a zero as a stand in. */
  value?: string;
  /** What has to land before this shows a number. */
  waitingOn?: string;
  href?: string;
}) {
  const body = (
    <>
      <div className="flex items-center gap-2.5">
        <StatIcon
          name={icon}
          className={`h-5 w-5 shrink-0 ${value ? "text-accent" : "text-volt"}`}
        />
        <p className="text-fg text-sm font-medium">{label}</p>
      </div>

      {value ? (
        <p className="mt-4 text-3xl font-semibold tracking-tight">{value}</p>
      ) : (
        /* Reads as "nothing yet" rather than as a number, and is still
           legible, which the old faint dash was not. */
        <p className="text-muted mt-4 text-2xl font-semibold tracking-tight">
          Not yet
        </p>
      )}

      {waitingOn && <p className="text-muted mt-2 text-xs">{waitingOn}</p>}
    </>
  );

  const className =
    "border-line bg-surface/70 block rounded-2xl border p-5 backdrop-blur-sm";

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

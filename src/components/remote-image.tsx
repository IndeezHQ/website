"use client";

import { useState } from "react";

/**
 * An image from a publisher, which is to say an image we do not control.
 *
 * Two things go wrong with these, and they look identical in the newsroom:
 *
 * 1. **Hotlink protection.** Several of the feeds serve a "this image was
 *    hotlinked" graphic when the Referer is not their own site. It arrives
 *    as a perfectly valid 200, so nothing can catch it after the fact.
 *    `referrerPolicy="no-referrer"` stops the header being sent at all and
 *    the real photograph comes back. Measured against Backseat Mafia: 12KB
 *    of PNG scolding with a Referer, 158KB of actual JPEG without one.
 *
 * 2. **The image is simply gone**, or was never there. That is what the
 *    fallback is for.
 *
 * The fallback is the Indeez mark rather than a grey box, because a row of
 * grey boxes reads as a broken page and a row of marks reads as a feed with
 * some art missing, which is the truth.
 */
export function RemoteImage({
  src,
  alt,
  className = "",
  style,
}: {
  src: string | null;
  alt: string;
  className?: string;
  /** For the player's skins, which dim the art to worn-print levels. */
  style?: React.CSSProperties;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`bg-surface-2 flex items-center justify-center ${className}`}
        style={style}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/favicon.png"
          alt=""
          className="h-1/2 w-1/2 object-contain opacity-40"
        />
      </div>
    );
  }

  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={src}
      alt={alt}
      /* The whole point. See above. */
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
      style={style}
    />
  );
}

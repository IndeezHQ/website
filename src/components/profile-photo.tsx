import { RemoteImage } from "@/components/remote-image";
import { frameFor, framePath } from "@/lib/frames";
import { SHAPE_STYLE, type Theme } from "@/lib/theme";

/**
 * A profile photo, with the frame over it if there is one.
 *
 * Two layers. Underneath, the picture, clipped to the profile's shape and
 * sized to the frame's aperture. On top, the frame art, which covers the
 * photo's edge. The aperture carries a little bleed, so the photo is
 * deliberately slightly larger than the visible hole rather than fitted
 * to it: that is what stops a hairline of background showing through.
 *
 * Sizing is the caller's, and it takes two values because a framed photo
 * is drawn bigger. The frame is mostly art: at the portrait apertures,
 * about 55% of the box is picture, so matching the bare size would make
 * the photo shrink the moment somebody chose a frame.
 *
 * A frame cut for a different shape than the photo is clipped to, or one
 * this build has no art for, draws nothing and the bare shape is used.
 * The app does the same, and a profile made on a newer build should look
 * plain here rather than broken.
 */
export function ProfilePhoto({
  src,
  theme,
  bare,
  framed,
}: {
  src: string | null;
  theme: Theme;
  /** Width classes for the unframed photo. */
  bare: string;
  /** Width classes for the frame's square box. */
  framed: string;
}) {
  const { photo } = theme;
  const shape = SHAPE_STYLE[photo.shape];
  const frame = frameFor(photo.frame, photo.shape);

  if (!frame) {
    return (
      <div
        className={`overflow-hidden ${bare} ${shape.className}`}
        style={{ aspectRatio: shape.aspect, backgroundColor: "#1A1A24" }}
      >
        <RemoteImage src={src} alt="" className="h-full w-full object-cover" />
      </div>
    );
  }

  const { centerX, centerY, width, height } = frame.aperture;

  return (
    /* Square, because the frame's canvas is. The aperture is a fraction
       of that canvas, so everything below is a percentage and the whole
       thing scales with the box. */
    <div className={`relative aspect-square ${framed}`}>
      <div
        className={`absolute overflow-hidden ${shape.className}`}
        style={{
          left: `${centerX * 100}%`,
          top: `${centerY * 100}%`,
          width: `${width * 100}%`,
          height: `${height * 100}%`,
          transform: "translate(-50%, -50%)",
          backgroundColor: "#1A1A24",
        }}
      >
        <RemoteImage src={src} alt="" className="h-full w-full object-cover" />
      </div>

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={framePath(frame.key)}
        alt=""
        aria-hidden
        className="pointer-events-none absolute inset-0 h-full w-full select-none"
      />
    </div>
  );
}

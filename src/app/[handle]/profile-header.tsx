import { RemoteImage } from "@/components/remote-image";
import { PROFILE_TYPE_LABEL } from "@/lib/identity";
import type { ProfileCard } from "@/lib/profile-card";
import { SHAPE_STYLE } from "@/lib/theme";

/**
 * The profile header, in the app's two variants.
 *
 * Which one is not a style choice: a profile with a banner, or any page,
 * gets the banner header; a fan with no banner gets the photo hero. The
 * app picks the same way, and a fan who has never uploaded a banner is
 * the common case, so the hero is not an edge case.
 *
 * The app's values are phone points. Taken literally on a desktop they
 * are enormous: a full-bleed 2:1 banner is 720px of picture before you
 * reach a name set at 44px. So the proportions are the app's and the
 * scale is not. The banner sits in the reading column, square cornered,
 * and the name takes the app's "title" step rather than its "hero" one.
 *
 * Deliberately not copied: the torn-paper edge where the banner meets the
 * background, and the type-specific default banners. Those are the app's
 * decorative chrome rather than anything of the user's, and a clean
 * full-bleed banner is the right call here.
 *
 * Also absent: the back and menu buttons. A browser has a back button,
 * and there is no menu to open.
 */

/**
 * Which header this profile gets.
 *
 * Exported because the body below has to agree with it: the photo hero is
 * a centred column and everything under it has to be centred too, or the
 * name sits in the middle and the followers line starts at the left.
 */
export function usesPhotoHero(profile: ProfileCard): boolean {
  return !profile.bannerUrl && profile.type === "fan";
}

export function ProfileHeader({ profile }: { profile: ProfileCard }) {
  return usesPhotoHero(profile) ? (
    <PhotoHero profile={profile} />
  ) : (
    <BannerHeader profile={profile} />
  );
}

/** A: full-bleed banner, identity row beneath it, left aligned. */
function BannerHeader({ profile }: { profile: ProfileCard }) {
  const { colors, font, photo } = profile.theme;
  const shape = SHAPE_STYLE[photo.shape];
  const kicker = PROFILE_TYPE_LABEL[profile.type] ?? profile.type;

  return (
    <header>
      {/*
        Full bleed and a fixed band, not the image's natural height: an
        upload is free-crop at any aspect, so the box is constant and the
        picture is cover-cropped into it.

        The max height is the one place this departs from the app. Full
        bleed at 2:1 is ~170px on a phone and 720px on a desktop, which
        would be a wall rather than a banner, so it is capped. That makes
        a very wide window slightly letterboxed against the app's ratio,
        which is the right trade.
      */}
      <div
        className="aspect-[2/1] max-h-[340px] w-full overflow-hidden"
        style={{ backgroundColor: "#1A1A24" }}
      >
        <RemoteImage
          src={profile.bannerUrl}
          alt=""
          className="h-full w-full object-cover object-center"
        />
      </div>

      {/* Below the banner, not over it. The app does not overlap them. */}
      <div className="mt-4 flex items-center gap-4">
        <div
          className={`w-16 shrink-0 overflow-hidden sm:w-[72px] ${shape.className}`}
          style={{ aspectRatio: shape.aspect, backgroundColor: "#1A1A24" }}
        >
          <RemoteImage
            src={profile.avatarUrl}
            alt=""
            className="h-full w-full object-cover"
          />
        </div>

        <div className="min-w-0 flex-1">
          <p
            className="text-[13px] font-extrabold tracking-[1.5px] uppercase"
            style={{ color: colors.accent }}
          >
            {kicker}
          </p>

          <h1
            className="mt-0.5 text-2xl leading-[1.1] font-black tracking-tight sm:text-[30px]"
            style={{
              color: colors.text,
              fontFamily: font ? `"${font}", var(--font-sans)` : undefined,
            }}
          >
            {profile.displayName}
          </h1>

          {/* A fixed grey here, unlike the hero, which matches the app. */}
          <p className="mt-0.5 text-sm" style={{ color: "#B8B8C7" }}>
            @{profile.handle}
          </p>

          {profile.type === "fan" && profile.location && (
            <p className="mt-[3px] text-[13px]" style={{ color: "#B8B8C7" }}>
              {profile.location}
            </p>
          )}
        </div>
      </div>
    </header>
  );
}

/** B: no banner. A large shaped photo leads a centred column. */
function PhotoHero({ profile }: { profile: ProfileCard }) {
  const { colors, font, photo } = profile.theme;
  const shape = SHAPE_STYLE[photo.shape];

  return (
    <header className="flex flex-col items-center pt-4 pb-2.5">
      {/* 44% of the column, never past 212px. */}
      <div
        className={`w-[min(44%,168px)] overflow-hidden ${shape.className}`}
        style={{ aspectRatio: shape.aspect, backgroundColor: "#1A1A24" }}
      >
        <RemoteImage
          src={profile.avatarUrl}
          alt=""
          className="h-full w-full object-cover"
        />
      </div>

      <h1
        className="mt-4 text-center text-2xl leading-[1.1] font-black tracking-tight sm:text-[30px]"
        style={{
          color: colors.text,
          fontFamily: font ? `"${font}", var(--font-sans)` : undefined,
        }}
      >
        {profile.displayName}
      </h1>

      <p
        className="mt-0.5 text-center text-sm"
        style={{
          color: colors.text,
          opacity: 0.7,
          fontFamily: font ? `"${font}", var(--font-sans)` : undefined,
        }}
      >
        @{profile.handle}
      </p>

      {profile.location && (
        <p
          className="mt-1.5 text-center text-[13px]"
          style={{ color: colors.text, opacity: 0.6 }}
        >
          {profile.location}
        </p>
      )}
    </header>
  );
}

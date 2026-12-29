import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { EditLink } from "./edit-link";
import { ProfileHeader, usesPhotoHero } from "./profile-header";
import { ThemeBackground } from "./theme-background";

import { PROFILE_TYPE_LABEL } from "@/lib/identity";
import { getProfileCard } from "@/lib/profile-card";
import { appScheme, site } from "@/lib/site";
import { fontFace, fontFamily } from "@/lib/font";
import { getProfileFont } from "@/lib/profile-fonts";
import { accentWash, readableTextOn } from "@/lib/theme";

/**
 * A profile, at indeez.world/@handle.
 *
 * A dynamic segment at the top level, which sounds alarming until you note
 * that Next matches static routes first, so /about and /zine are untouched,
 * and that this one refuses anything without a leading @. A visitor who
 * mistypes a real page gets a 404 rather than a profile lookup.
 *
 * Outside the marketing group on purpose, so it carries no Indeez header.
 * The same reasoning as the song and playlist share pages: somebody
 * arrived from a link to look at one thing. It matters more here, because
 * the page is painted in the profile's own colours and our chrome sitting
 * on top of somebody's background looks like a rendering fault rather
 * than a design.
 *
 * The @ is part of the address on purpose. It is what people already write
 * when they mean somebody, and it keeps the whole top level namespace from
 * being handles.
 */

/**
 * Five minutes. A literal, not the imported constant: Next evaluates
 * segment config statically at build time and fails the build on anything
 * it cannot work out. A test asserts this stays equal to
 * PROFILE_REVALIDATE, which is what the data layer uses.
 */
export const revalidate = 300;

type Props = { params: Promise<{ handle: string }> };

/** Only /@something is a profile. Everything else here is a 404. */
function parse(segment: string): string | null {
  const decoded = decodeURIComponent(segment);
  return decoded.startsWith("@") && decoded.length > 1
    ? decoded.slice(1)
    : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const handle = parse((await params).handle);
  const profile = handle ? await getProfileCard(handle) : null;

  if (!profile) return { title: "Not found", robots: { index: false } };

  const kind = PROFILE_TYPE_LABEL[profile.type] ?? profile.type;
  const title = `${profile.displayName} (@${profile.handle})`;

  return {
    title,
    description:
      profile.bio ?? `${kind} on ${site.name}. ${profile.displayName}.`,
    alternates: { canonical: `${site.url}/@${profile.handle}` },
    openGraph: {
      type: "profile",
      title,
      description: profile.bio ?? `${kind} on ${site.name}.`,
      url: `${site.url}/@${profile.handle}`,
      siteName: site.name,
    },
    twitter: { card: "summary_large_image", title },
  };
}

export default async function ProfilePage({ params }: Props) {
  const handle = parse((await params).handle);
  const profile = handle ? await getProfileCard(handle) : null;

  if (!profile) notFound();

  const { colors, font } = profile.theme;
  /*
   * One face, for the one profile on this page. Declared inline rather
   * than in the stylesheet because the backend's list is read at
   * request time and grows without this site shipping.
   */
  const face = await getProfileFont(font);
  // The hero is a centred column, so what follows it has to be centred
  // too. The banner header is left aligned and so is its body.
  const centred = usesPhotoHero(profile);

  /*
   * The profile's own colours, set on the wrapper rather than on the
   * document, so the footer links and the rest of the site keep theirs.
   * A customized profile should look like its owner, not repaint Indeez.
   */
  return (
    <>
      {face && <style>{fontFace(face)}</style>}

      <ThemeBackground theme={profile.theme} />

      <main
        className="mx-auto w-full max-w-2xl flex-1 px-5 pt-8 pb-16"
        style={{
          color: colors.text,
          /* The key is the family name, which is the app's rule. A key
             with no file behind it is still named here on purpose: the
             browser cannot find it and falls through to the system
             stack, which is what the app does too. */
          fontFamily: fontFamily(font),
        }}
      >
        <EditLink profileId={profile.profileId} />

        <ProfileHeader profile={profile} />

        <p
          className={`mt-4 flex flex-wrap items-center gap-x-3 text-[13px] ${
            centred ? "justify-center" : ""
          }`}
        >
          {profile.verified && (
            <span
              className="rounded-full px-2 py-0.5 tracking-wide uppercase"
              style={{
                backgroundColor: colors.accent,
                color: readableTextOn(colors.accent),
              }}
            >
              Verified
            </span>
          )}
          {profile.followerCount > 0 && (
            <span style={{ color: colors.accent }}>
              {profile.followerCount.toLocaleString("en-GB")}{" "}
              {profile.followerCount === 1 ? "follower" : "followers"}
            </span>
          )}
          {profile.type !== "fan" && profile.location && (
            <span style={{ color: colors.accent }}>{profile.location}</span>
          )}
        </p>

        {profile.bio && (
          <p
            className={`mt-6 leading-relaxed text-pretty opacity-90 ${
              centred ? "text-center" : ""
            }`}
          >
            {profile.bio}
          </p>
        )}

        {profile.genres.length > 0 && (
          <ul
            className={`mt-5 flex flex-wrap gap-2 ${
              centred ? "justify-center" : ""
            }`}
          >
            {profile.genres.map((genre) => (
              <li
                key={genre}
                className="rounded-full px-3 py-1 text-xs"
                style={{ backgroundColor: accentWash(colors.accent) }}
              >
                {genre}
              </li>
            ))}
          </ul>
        )}

        {profile.website && (
          <p className={`mt-5 ${centred ? "text-center" : ""}`}>
            <a
              href={profile.website}
              target="_blank"
              rel="noreferrer nofollow"
              className="text-sm break-all underline underline-offset-4"
              style={{ color: colors.accent }}
            >
              {profile.website.replace(/^https?:\/\//, "")}
            </a>
          </p>
        )}

        <div className="mt-10">
          {/* The custom scheme, not an https link: Universal Links claim
              /song, /playlist and /join but not profiles yet. */}
          <a
            href={`${appScheme}://profile/${profile.profileId}`}
            className="block w-full rounded-full border-2 px-6 py-3.5 text-center text-base font-medium transition-opacity hover:opacity-90"
            style={{
              borderColor: colors.accent,
              backgroundColor: colors.accent,
              color: readableTextOn(colors.accent),
            }}
          >
            Open in {site.name}
          </a>
        </div>

        <footer
          className={`mt-14 flex flex-wrap gap-x-5 gap-y-2 border-t pt-6 text-xs opacity-70 ${
            centred ? "justify-center" : ""
          }`}
          style={{ borderColor: accentWash(colors.accent) }}
        >
          <Link href="/" className="hover:opacity-100">
            {site.domain}
          </Link>
          <Link href="/zine" className="hover:opacity-100">
            The Zine
          </Link>
          <Link href="/privacy" className="hover:opacity-100">
            Privacy
          </Link>
        </footer>
      </main>
    </>
  );
}

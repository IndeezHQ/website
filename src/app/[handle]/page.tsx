import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ThemeBackground } from "./theme-background";

import { RemoteImage } from "@/components/remote-image";
import { PROFILE_TYPE_LABEL } from "@/lib/identity";
import { getProfileCard } from "@/lib/profile-card";
import { appScheme, site } from "@/lib/site";
import { accentWash, readableTextOn, SHAPE_STYLE } from "@/lib/theme";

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

  const kind = PROFILE_TYPE_LABEL[profile.type] ?? profile.type;
  const { colors, font, photo } = profile.theme;
  const shape = SHAPE_STYLE[photo.shape];

  /*
   * The profile's own colours, set on the wrapper rather than on the
   * document, so the footer links and the rest of the site keep theirs.
   * A customized profile should look like its owner, not repaint Indeez.
   */
  return (
    <>
      <ThemeBackground theme={profile.theme} />

      <main
        className="mx-auto w-full max-w-3xl flex-1 px-5 py-12 sm:py-16"
        style={{
          color: colors.text,
          // The key is the family name, which is the app's rule. Unknown
          // and unlicensed keys resolved to null upstream, so this is
          // either a face we actually serve or nothing at all.
          fontFamily: font ? `"${font}", var(--font-sans)` : undefined,
        }}
      >
        <RemoteImage
          src={profile.bannerUrl}
          alt=""
          /*
           * 2:1, which is what the uploader produces: the stored banner
           * measures 958x479 exactly. Rendering it at 3:1 cropped a third
           * of the height away and took the top of the picture with it.
           * object-cover still guards against an older banner at some
           * other ratio.
           */
          className="aspect-[2/1] w-full rounded-2xl object-cover"
        />

        <div className="-mt-12 px-2 sm:-mt-14">
          <RemoteImage
            src={profile.avatarUrl}
            alt=""
            className={`bg-surface-2 w-24 object-cover sm:w-28 ${shape.className}`}
          />
        </div>

        <header className="mt-5">
          <h1 className="flex flex-wrap items-center gap-2 text-3xl tracking-tight sm:text-4xl">
            {profile.displayName}
            {profile.verified && (
              <span
                title="Verified"
                className="rounded-full px-2 py-0.5 text-xs tracking-wide uppercase"
                style={{
                  backgroundColor: colors.accent,
                  color: readableTextOn(colors.accent),
                }}
              >
                Verified
              </span>
            )}
          </h1>

          <p
            className="mt-2 flex flex-wrap items-center gap-x-3 text-sm"
            style={{ color: colors.accent }}
          >
            <span>@{profile.handle}</span>
            <span>{kind}</span>
            {profile.location && <span>{profile.location}</span>}
            {profile.followerCount > 0 && (
              <span>
                {profile.followerCount.toLocaleString("en-GB")}{" "}
                {profile.followerCount === 1 ? "follower" : "followers"}
              </span>
            )}
          </p>
        </header>

        {profile.bio && (
          <p className="mt-6 leading-relaxed text-pretty opacity-90">
            {profile.bio}
          </p>
        )}

        {profile.genres.length > 0 && (
          <ul className="mt-5 flex flex-wrap gap-2">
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
          <p className="mt-5">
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
          className="mt-14 flex flex-wrap gap-x-5 gap-y-2 border-t pt-6 text-xs opacity-70"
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

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { RemoteImage } from "@/components/remote-image";
import { PROFILE_TYPE_LABEL } from "@/lib/identity";
import { getProfileCard, PROFILE_REVALIDATE } from "@/lib/profile-card";
import { appScheme, site } from "@/lib/site";

/**
 * A profile, at indeez.world/@handle.
 *
 * A dynamic segment at the top level, which sounds alarming until you note
 * that Next matches static routes first, so /about and /zine are untouched,
 * and that this one refuses anything without a leading @. A visitor who
 * mistypes a real page gets a 404 rather than a profile lookup.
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

  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-12 sm:py-16">
      <RemoteImage
        src={profile.bannerUrl}
        alt=""
        className="aspect-[3/1] w-full rounded-2xl object-cover"
      />

      <div className="-mt-12 flex items-end gap-4 px-2 sm:-mt-14">
        <RemoteImage
          src={profile.avatarUrl}
          alt=""
          className="border-bg bg-surface-2 h-24 w-24 shrink-0 rounded-2xl border-4 object-cover sm:h-28 sm:w-28"
        />
      </div>

      <header className="mt-5">
        <h1 className="font-display flex flex-wrap items-center gap-2 text-3xl tracking-tight sm:text-4xl">
          {profile.displayName}
          {profile.verified && (
            <span
              title="Verified"
              className="border-volt text-volt rounded-full border px-2 py-0.5 text-xs tracking-wide uppercase"
            >
              Verified
            </span>
          )}
        </h1>

        <p className="text-faint mt-2 flex flex-wrap items-center gap-x-3 text-sm">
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
        <p className="text-muted mt-6 leading-relaxed text-pretty">
          {profile.bio}
        </p>
      )}

      {profile.genres.length > 0 && (
        <ul className="mt-5 flex flex-wrap gap-2">
          {profile.genres.map((genre) => (
            <li
              key={genre}
              className="border-line text-muted rounded-full border px-3 py-1 text-xs"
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
            className="text-accent text-sm break-all underline underline-offset-4"
          >
            {profile.website.replace(/^https?:\/\//, "")}
          </a>
        </p>
      )}

      <div className="mt-10">
        {/* The custom scheme, not an https link, because Universal Links
            claim /song, /playlist and /join but not profiles yet. */}
        <a
          href={`${appScheme}://profile/${profile.profileId}`}
          className="border-accent bg-accent/15 hover:bg-accent/25 block w-full rounded-full border-2 px-6 py-3.5 text-center text-base font-medium text-white transition-colors"
        >
          Open in {site.name}
        </a>
      </div>

      <footer className="border-line-soft text-faint mt-14 flex flex-wrap gap-x-5 gap-y-2 border-t pt-6 text-xs">
        <Link href="/" className="hover:text-fg transition-colors">
          {site.domain}
        </Link>
        <Link href="/zine" className="hover:text-fg transition-colors">
          The Zine
        </Link>
        <Link href="/privacy" className="hover:text-fg transition-colors">
          Privacy
        </Link>
      </footer>
    </main>
  );
}

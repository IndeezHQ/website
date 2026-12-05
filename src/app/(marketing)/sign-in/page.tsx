import type { Metadata } from "next";
import Link from "next/link";

import { SignInForm } from "@/components/sign-in-form";
import { site } from "@/lib/site";

/**
 * Sign in, for everyone.
 *
 * Accounts are made in the app, not here: web sign up would mean email
 * verification, password resets and the rest, and there is no reason to
 * build that before anybody has asked. This lets you use the account you
 * already have.
 */
export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: true },
};

/**
 * Where to send someone after they sign in.
 *
 * Only a path on this site, never an absolute URL: `?next=https://evil`
 * would otherwise make this page somebody else's redirector. A leading
 * double slash is an absolute URL to a browser, so it is refused too.
 */
function safeNext(raw: string | undefined): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/dashboard";
  return raw;
}

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const next = safeNext((await searchParams).next);

  return (
    <main className="flex min-h-full flex-1 flex-col items-center justify-center px-5 py-20">
      <div className="w-full max-w-sm">
        <h1 className="font-display text-3xl tracking-tight">Sign in</h1>
        <p className="text-muted mt-3 text-sm leading-relaxed">
          Use the account you use in the {site.name} app.
        </p>

        <SignInForm next={next} />

        <p className="text-faint mt-8 text-sm leading-relaxed">
          No account yet? They are made in the app.{" "}
          <Link
            href="/sign-up"
            className="hover:text-fg underline underline-offset-4 transition-colors"
          >
            How to get it
          </Link>
        </p>
      </div>
    </main>
  );
}

import type { Metadata } from "next";
import Link from "next/link";

import { SignUpForm } from "./sign-up-form";

import { StoreBadges } from "@/components/store-badges";
import { site } from "@/lib/site";

/**
 * Create an account.
 *
 * Deliberately a doorway rather than a destination. Making an account is
 * the one part of joining that is genuinely nicer on a keyboard, so the
 * web does that and then points at the app, which is where everything
 * else lives.
 */
export const metadata: Metadata = {
  title: "Create account",
  robots: { index: false, follow: true },
};

export default function SignUpPage() {
  return (
    <main className="mx-auto w-full max-w-md px-5 py-16 sm:py-20">
      <h1 className="font-display text-3xl tracking-tight">
        Create your account
      </h1>
      <p className="text-muted mt-3 text-sm leading-relaxed">
        Takes a minute. You will need the app for the rest of it.
      </p>

      <SignUpForm />

      <p className="text-faint mt-8 text-sm">
        Already have an account?{" "}
        <Link
          href="/sign-in"
          className="hover:text-fg underline underline-offset-4 transition-colors"
        >
          Sign in
        </Link>
      </p>

      <section
        id="get-the-app"
        className="border-line-soft mt-12 border-t pt-8"
      >
        <h2 className="text-base font-medium">Then get the app</h2>
        <p className="text-muted mt-2 text-sm leading-relaxed">
          Your profile, the music and everyone else are in {site.name} on your
          phone.
        </p>
        <div className="mt-5">
          <StoreBadges align="start" />
        </div>
      </section>
    </main>
  );
}

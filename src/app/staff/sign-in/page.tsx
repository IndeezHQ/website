import type { Metadata } from "next";

import { SignInForm } from "./sign-in-form";

/**
 * Sign in to the staff portal.
 *
 * Deliberately separate from the public `/sign-in`, which is still a coming
 * soon page. Web accounts for the public are Phase 1 of the roadmap and are
 * a much larger piece of work; this is a door for the handful of people who
 * already have accounts and the staff flag, and nothing more.
 *
 * It says nothing about what is behind it. Someone who finds this page and
 * is not staff learns only that it exists.
 */
export const metadata: Metadata = {
  title: "Staff sign in",
  robots: { index: false, follow: false },
};

export default function StaffSignInPage() {
  return (
    <main className="flex min-h-full flex-1 flex-col items-center justify-center px-5 py-16">
      <div className="w-full max-w-sm">
        <h1 className="font-display text-3xl tracking-tight">Staff sign in</h1>
        <p className="text-muted mt-3 text-sm leading-relaxed">
          For the Indeez team. Use the account you use in the app.
        </p>

        <SignInForm />
      </div>
    </main>
  );
}

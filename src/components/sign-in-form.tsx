"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { createClient } from "@/lib/supabase/client";

/**
 * One sign in form for everybody.
 *
 * There used to be a separate staff door. There is no reason for two: staff
 * are users who happen to carry a flag, and `/staff` checks that flag on top
 * of being signed in. One door is also one place to get the security right.
 *
 * It never reports what the account can reach. If it said "you are not
 * staff", the form would become a way to find out who is. A successful sign
 * in always goes to the same place and the gate there decides.
 */
export function SignInForm({ next }: { next: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);

    const form = new FormData(event.currentTarget);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: String(form.get("email") ?? ""),
      password: String(form.get("password") ?? ""),
    });

    if (error) {
      // Supabase is already deliberately vague here. Keep it that way.
      setError(error.message);
      setBusy(false);
      return;
    }

    router.replace(next);
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-3">
      <label className="text-muted text-xs tracking-wide uppercase">
        Email
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          className="border-line bg-surface focus:border-fg/40 text-fg mt-1.5 w-full rounded-xl border px-4 py-3 text-base normal-case outline-none"
        />
      </label>

      <label className="text-muted text-xs tracking-wide uppercase">
        Password
        <input
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className="border-line bg-surface focus:border-fg/40 text-fg mt-1.5 w-full rounded-xl border px-4 py-3 text-base normal-case outline-none"
        />
      </label>

      <button
        type="submit"
        disabled={busy}
        className="bg-accent mt-2 rounded-full px-6 py-3.5 text-base font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
      >
        {busy ? "Signing in" : "Sign in"}
      </button>

      {error && (
        <p role="alert" className="text-accent mt-1 text-sm">
          {error}
        </p>
      )}
    </form>
  );
}

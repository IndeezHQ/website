"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { createClient } from "@/lib/supabase/client";

/**
 * Signs in against Supabase in the browser, so the SDK writes the session
 * cookies that the server then reads. The server does the rest: this form
 * never learns whether the account is staff.
 *
 * That matters. If the form reported "you are not staff", the sign in page
 * would become a way to enumerate who is. Instead a successful sign in
 * always goes to /staff, and the gate there decides what happens next.
 */
export function SignInForm() {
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
      // Supabase already returns a deliberately vague message here. Keep it.
      setError(error.message);
      setBusy(false);
      return;
    }

    router.replace("/staff");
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

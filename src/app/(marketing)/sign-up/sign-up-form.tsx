"use client";

import Link from "next/link";
import { useState } from "react";

import { createClient } from "@/lib/supabase/client";
import { site } from "@/lib/site";

/**
 * Making an account on the web.
 *
 * It creates the account and stops there. A trigger on auth.users writes
 * the `users` row from this metadata, but nothing here creates a profile:
 * that is the app's onboarding, and half-building it on the web would
 * leave people in a state the app then has to reason about. So the web
 * does the part that works on a keyboard, typing an email and choosing a
 * name, and hands over.
 *
 * Email confirmation is off on this project, so the account is usable
 * immediately and there is no "check your inbox" step to get wrong.
 */

const field =
  "border-line bg-surface focus:border-fg/40 text-fg mt-1.5 w-full rounded-xl border px-4 py-3 text-base normal-case outline-none";
const label = "text-muted block text-xs tracking-wide uppercase";

type State = "form" | "done";

export function SignUpForm() {
  const [state, setState] = useState<State>("form");
  const [username, setUsername] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (state === "done") {
    return (
      <div className="border-line-soft bg-surface/40 mt-8 rounded-2xl border p-6">
        <p className="font-medium">You are in</p>
        <p className="text-muted mt-2 text-sm leading-relaxed">
          Your account is made. The rest of {site.name} lives in the app: that
          is where you set up your profile, follow people and listen.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/dashboard"
            className="bg-accent rounded-full px-5 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
          >
            Go to your dashboard
          </Link>
          <Link
            href="/sign-up#get-the-app"
            className="border-line hover:border-fg/30 rounded-full border px-5 py-2.5 text-sm transition-colors"
          >
            Get the app
          </Link>
        </div>
      </div>
    );
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);

    const form = new FormData(event.currentTarget);
    const handle = String(form.get("username") ?? "")
      .trim()
      .replace(/^@/, "")
      .toLowerCase();

    if (!/^[a-z0-9_.]{2,30}$/.test(handle)) {
      setError("Usernames use letters, numbers, dots and underscores.");
      setBusy(false);
      return;
    }

    const supabase = createClient();

    /*
     * Checked before signing up, because the trigger that writes the
     * users row does not validate it: a taken username would fail at the
     * insert, after the auth account already existed, leaving somebody
     * signed in with no row. The check spans usernames and handles, which
     * share the /@handle namespace.
     */
    const { data: free, error: checkError } = await supabase.rpc(
      "check_username_available",
      { p_username: handle }
    );

    if (checkError) {
      setError("Could not check that username. Try again.");
      setBusy(false);
      return;
    }
    if (free === false) {
      setError("That username is taken.");
      setBusy(false);
      return;
    }

    const { error: signUpError } = await supabase.auth.signUp({
      email: String(form.get("email") ?? ""),
      password: String(form.get("password") ?? ""),
      options: {
        data: {
          username: handle,
          display_name: String(form.get("display_name") ?? "").trim(),
          account_type: "fan",
        },
      },
    });

    if (signUpError) {
      setError(signUpError.message);
      setBusy(false);
      return;
    }

    setState("done");
  }

  return (
    <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-3">
      <label className={label}>
        Your name
        <input
          name="display_name"
          required
          autoComplete="name"
          className={field}
        />
      </label>

      <label className={label}>
        Username
        <input
          name="username"
          required
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          autoComplete="username"
          className={field}
        />
      </label>
      <p className="text-faint -mt-2 text-xs">
        People will find you at {site.domain}/@
        {username.trim().replace(/^@/, "").toLowerCase() || "yourname"}
      </p>

      <label className={label}>
        Email
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          className={field}
        />
      </label>

      <label className={label}>
        Password
        <input
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          className={field}
        />
      </label>

      <button
        type="submit"
        disabled={busy}
        className="bg-accent mt-2 rounded-full px-6 py-3.5 text-base font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
      >
        {busy ? "Creating your account" : "Create account"}
      </button>

      {error && (
        <p role="alert" className="text-accent mt-1 text-sm">
          {error}
        </p>
      )}
    </form>
  );
}

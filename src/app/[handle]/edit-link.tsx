"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { createClient } from "@/lib/supabase/client";

/**
 * A way back to the editor, for the person who owns this page.
 *
 * Resolved in the browser rather than on the server, deliberately. The
 * profile page is public and cached for everyone alike; asking who is
 * looking would make it per-visitor and throw that away for a link that
 * matters to one person.
 *
 * So the cached HTML contains nothing, and this fills in after hydration
 * for whoever can act on it. A stranger never sees it and never knows it
 * was considered.
 */
export function EditLink({ profileId }: { profileId: string }) {
  const [canEdit, setCanEdit] = useState(false);

  useEffect(() => {
    let live = true;

    (async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user || !live) return;

      // Signed in is not enough: you might be looking at someone else.
      const { data } = await supabase.rpc("get_my_identities");
      const mine = (data ?? []).some(
        (row: { profile_id?: string }) => row.profile_id === profileId
      );
      if (live) setCanEdit(mine);
    })();

    return () => {
      live = false;
    };
  }, [profileId]);

  if (!canEdit) return null;

  return (
    <div className="mb-6 flex flex-wrap gap-2">
      <Link
        href={`/dashboard/${profileId}`}
        className="rounded-full border px-4 py-2 text-xs transition-opacity hover:opacity-80"
        style={{ borderColor: "currentColor" }}
      >
        Edit this profile
      </Link>
      <Link
        href="/dashboard"
        className="rounded-full border px-4 py-2 text-xs opacity-70 transition-opacity hover:opacity-100"
        style={{ borderColor: "currentColor" }}
      >
        Your dashboard
      </Link>
    </div>
  );
}

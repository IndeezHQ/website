import Link from "next/link";
import { notFound } from "next/navigation";

import { ProfileForm } from "./profile-form";

import { getIdentity } from "@/lib/identities";
import { canEdit, PROFILE_TYPE_LABEL } from "@/lib/identity";

/**
 * Edit one profile.
 *
 * The identity is looked up in `get_my_identities`, so a profile you cannot
 * act as is simply not found. The RPC is the authorisation; this page never
 * decides it.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ profileId: string }>;
}) {
  const { profileId } = await params;
  const identity = await getIdentity(profileId);
  return { title: identity ? `Edit ${identity.displayName}` : "Not found" };
}

export default async function EditProfilePage({
  params,
}: {
  params: Promise<{ profileId: string }>;
}) {
  const { profileId } = await params;
  const identity = await getIdentity(profileId);

  if (!identity || !canEdit(identity)) notFound();

  return (
    <section>
      <Link
        href="/dashboard"
        className="text-faint hover:text-fg text-xs transition-colors"
      >
        Back to your profiles
      </Link>

      <h2 className="mt-4 text-xl font-semibold tracking-tight">
        {identity.displayName || "Untitled profile"}
      </h2>
      <p className="text-faint mt-1 text-xs">
        {[PROFILE_TYPE_LABEL[identity.type] ?? identity.type, identity.myRole]
          .filter(Boolean)
          .join(" · ")}
      </p>

      <ProfileForm identity={identity} />
    </section>
  );
}

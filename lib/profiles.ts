import { createServerClient } from "@/lib/supabase-server";

// Ported from mobile KaarYA-main/lib/auth.ts ensureUserProfile.
// Lazy-create: first authed action creates profiles row with Clerk name, rest filled later.
export interface Profile {
  clerk_id: string;
  name: string | null;
  email: string | null;
  avatar_url: string | null;
  college: string | null;
  bio: string | null;
  skills: string[];
  rating_avg: number;
  rating_count: number;
  gigs_done: number;
  total_earnings: number;
  wallet_balance: number;
  onboarding_complete: boolean;
  type: string;
}

export function isProfileComplete(p: Profile | null): boolean {
  if (!p) return false;
  return !!(p.college?.trim() && p.skills?.some((s) => s.trim().length > 0));
}

export async function getOrCreateProfile(
  clerkId: string,
  clerkName?: string | null,
  clerkEmail?: string | null,
  avatarUrl?: string | null
): Promise<Profile> {
  const supabase = createServerClient();

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("clerk_id", clerkId)
    .single();

  if (data && !error) {
    // Sync name/email/avatar if changed (mobile Step 3)
    const displayName =
      clerkName || clerkEmail?.split("@")[0] || data.name || "User";
    const updates: Record<string, unknown> = {};
    if (displayName && data.name !== displayName) updates.name = displayName;
    if (clerkEmail && data.email !== clerkEmail) updates.email = clerkEmail;
    if (avatarUrl && data.avatar_url !== avatarUrl) updates.avatar_url = avatarUrl;
    if (Object.keys(updates).length > 0) {
      await supabase.from("profiles").update(updates).eq("clerk_id", clerkId);
      return { ...data, ...updates } as Profile;
    }
    return data as Profile;
  }

  // Create (mobile Step 2) — ignoreDuplicates so a race/select-miss can
  // never zero an existing profile's wallet/college/skills; re-select instead.
  const displayName = clerkName || clerkEmail?.split("@")[0] || "User";
  const row = {
    clerk_id: clerkId,
    name: displayName,
    email: clerkEmail ?? "",
    avatar_url: avatarUrl ?? "",
    college: "",
    bio: "",
    skills: [],
    rating_avg: 5.0,
    rating_count: 0,
    gigs_done: 0,
    total_earnings: 0,
    wallet_balance: 0,
    is_verified: false,
    onboarding_complete: false,
    type: "student",
  };
  const { data: created, error: upsertError } = await supabase
    .from("profiles")
    .upsert(row, { onConflict: "clerk_id", ignoreDuplicates: true })
    .select()
    .single();
  if (upsertError) {
    // Existing row was kept (duplicate) or a race happened: fetch again.
    const { data: retry } = await supabase
      .from("profiles")
      .select("*")
      .eq("clerk_id", clerkId)
      .single();
    if (retry) return retry as Profile;
    throw new Error(`Failed to create profile: ${upsertError.message}`);
  }
  return created as Profile;
}

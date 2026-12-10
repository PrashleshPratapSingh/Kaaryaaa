import { NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase-server";
import { getOrCreateProfile, isProfileComplete, type Profile } from "@/lib/profiles";
import { profileUpdateSchema } from "@/lib/validators";

// GET /api/profiles/me — lazy-create (name only), return profile. Page fills rest later.
export async function GET() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Login required" }, { status: 401 });
  const cu = await currentUser().catch(() => null);
  const name = cu ? `${cu.firstName ?? ""} ${cu.lastName ?? ""}`.trim() : null;
  try {
    const profile = await getOrCreateProfile(
      userId,
      name || (cu?.username as string) || null,
      cu?.emailAddresses?.[0]?.emailAddress ?? null,
      cu?.imageUrl ?? null
    );
    return NextResponse.json({ profile });
  } catch (e) {
    console.error("GET /api/profiles/me failed", e);
    return NextResponse.json({ error: "Could not load profile" }, { status: 500 });
  }
}

// PATCH /api/profiles/me — fill college/skills/bio later
export async function PATCH(req: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Login required" }, { status: 401 });
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const supabase = createServerClient();
  // ensure exists first (name-only row)
  let current: Profile;
  try {
    current = await getOrCreateProfile(userId);
  } catch (e) {
    console.error("PATCH /api/profiles/me: profile load failed", e);
    return NextResponse.json({ error: "Could not load profile" }, { status: 500 });
  }
  const patch: Record<string, unknown> = { ...parsed.data };
  // onboarding_complete tracks the real gate (college + at least 1 real skill).
  patch.onboarding_complete = isProfileComplete({ ...current, ...patch } as Profile);
  const { data, error } = await supabase
    .from("profiles")
    .update(patch)
    .eq("clerk_id", userId)
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ profile: data });
}

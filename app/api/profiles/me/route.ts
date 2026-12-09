import { NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase-server";
import { getOrCreateProfile } from "@/lib/profiles";
import { profileUpdateSchema } from "@/lib/validators";

// GET /api/profiles/me — lazy-create (name only), return profile. Page fills rest later.
export async function GET() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Login required" }, { status: 401 });
  const cu = await currentUser().catch(() => null);
  const name = cu ? `${cu.firstName ?? ""} ${cu.lastName ?? ""}`.trim() : null;
  const profile = await getOrCreateProfile(
    userId,
    name || (cu?.username as string) || null,
    cu?.emailAddresses?.[0]?.emailAddress ?? null,
    cu?.imageUrl ?? null
  );
  return NextResponse.json({ profile });
}

// PATCH /api/profiles/me — fill college/skills/bio later
export async function PATCH(req: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Login required" }, { status: 401 });
  const body = await req.json();
  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const supabase = createServerClient();
  // ensure exists first (name-only row)
  await getOrCreateProfile(userId);
  const patch: Record<string, unknown> = { ...parsed.data };
  // onboarding_complete when college set (mobile fallback logic)
  if (typeof patch.college === "string" && (patch.college as string).trim()) {
    patch.onboarding_complete = true;
  }
  const { data, error } = await supabase
    .from("profiles")
    .update(patch)
    .eq("clerk_id", userId)
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ profile: data });
}

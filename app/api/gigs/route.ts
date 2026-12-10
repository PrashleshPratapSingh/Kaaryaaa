import { NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase-server";
import { gigSchema } from "@/lib/validators";
import { getOrCreateProfile, isProfileComplete } from "@/lib/profiles";
import { normalizeCategory, validateGigInput } from "@/lib/gigs";

// GET /api/gigs?category=&search=&page=&limit= — guest-open, paginated
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category");
  const search = searchParams.get("search");
  const page = Math.max(1, parseInt(searchParams.get("page") ?? "1", 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(searchParams.get("limit") ?? "12", 10) || 12));
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  const supabase = createServerClient();
  let q = supabase
    .from("gigs")
    .select("*", { count: "exact" })
    .eq("status", "open")
    .order("created_at", { ascending: false })
    .range(from, to);
  if (category && category !== "all") q = q.eq("category", category);
  if (search) {
    // Strip PostgREST filter syntax so user input cannot inject conditions.
    const safe = search.replace(/[%_*,().\\]/g, "").slice(0, 100);
    if (safe) q = q.or(`title.ilike.%${safe}%,description.ilike.%${safe}%`);
  }

  const { data, error, count } = await q;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ gigs: data, page, limit, total: count });
}

// POST /api/gigs — profile-gated (college + skills required). Lazy-creates name-only row first.
export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Login required" }, { status: 401 });

  const cu = await currentUser().catch(() => null);
  const clerkName = cu ? `${cu.firstName ?? ""} ${cu.lastName ?? ""}`.trim() : null;
  let profile;
  try {
    profile = await getOrCreateProfile(
      userId,
      clerkName || (cu?.username as string) || null,
      cu?.emailAddresses?.[0]?.emailAddress ?? null,
      cu?.imageUrl ?? null
    );
  } catch (e) {
    console.error("POST /api/gigs: profile load failed", e);
    return NextResponse.json({ error: "Could not load profile" }, { status: 500 });
  }
  if (!isProfileComplete(profile)) {
    return NextResponse.json(
      { error: "Complete profile first: college + at least 1 skill (PATCH /api/profiles/me)", profile },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = gigSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  try {
    validateGigInput({ title: parsed.data.title, budget: parsed.data.budget, skills: parsed.data.skills });
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Invalid" }, { status: 400 });
  }

  const supabase = createServerClient();
  const { data, error } = await supabase
    .from("gigs")
    .insert({
      poster_id: userId,
      title: parsed.data.title.trim(),
      category: normalizeCategory(parsed.data.category),
      budget: parsed.data.budget,
      deadline: parsed.data.deadline,
      description: parsed.data.description.trim().slice(0, 5000),
      skills: parsed.data.skills,
      photos: parsed.data.photos,
      reference_links: parsed.data.reference_links,
      status: "open",
    })
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ gig: data }, { status: 201 });
}

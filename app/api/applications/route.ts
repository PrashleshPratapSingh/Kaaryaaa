import { NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase-server";
import { applicationSchema } from "@/lib/validators";
import { getOrCreateProfile, isProfileComplete } from "@/lib/profiles";

// GET /api/applications?gig_id= (poster view) or ?mine=1 (doer view)
export async function GET(req: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Login required" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const gigId = searchParams.get("gig_id");
  const mine = searchParams.get("mine");
  const supabase = createServerClient();

  if (gigId) {
    // Only poster can list applicants (mobile fetchApplicationsForGig)
    const { data: gig } = await supabase.from("gigs").select("poster_id").eq("id", gigId).single();
    if (!gig) return NextResponse.json({ error: "Gig not found" }, { status: 404 });
    if (gig.poster_id !== userId) return NextResponse.json({ error: "Only poster can view applicants" }, { status: 403 });
    const { data, error } = await supabase
      .from("applications")
      .select("*")
      .eq("gig_id", gigId)
      .order("created_at", { ascending: true });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ applications: data });
  }

  if (mine === "1") {
    const { data, error } = await supabase
      .from("applications")
      .select("*, gig:gigs(id,title,budget,status,poster_id)")
      .eq("doer_id", userId)
      .order("created_at", { ascending: false });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ applications: data });
  }

  return NextResponse.json({ error: "Pass ?gig_id= or ?mine=1" }, { status: 400 });
}

// POST /api/applications — doer applies. Profile-gated; insert + count are
// atomic via apply_to_gig RPC (also re-checks gig openness under lock).
export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Login required" }, { status: 401 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = applicationSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const cu = await currentUser().catch(() => null);
  let profile;
  try {
    profile = await getOrCreateProfile(
      userId,
      cu ? `${cu.firstName ?? ""} ${cu.lastName ?? ""}`.trim() : null,
      cu?.emailAddresses?.[0]?.emailAddress ?? null,
      cu?.imageUrl ?? null
    );
  } catch (e) {
    console.error("POST /api/applications: profile load failed", e);
    return NextResponse.json({ error: "Could not load profile" }, { status: 500 });
  }
  if (!isProfileComplete(profile)) {
    return NextResponse.json(
      { error: "Complete profile first: college + at least 1 skill (PATCH /api/profiles/me)", profile },
      { status: 403 }
    );
  }

  const supabase = createServerClient();
  const { data: gig } = await supabase
    .from("gigs")
    .select("id,poster_id,status")
    .eq("id", parsed.data.gig_id)
    .single();
  if (!gig) return NextResponse.json({ error: "Gig not found" }, { status: 404 });
  if (gig.poster_id === userId) return NextResponse.json({ error: "Cannot apply to own gig" }, { status: 403 });
  if (gig.status !== "open") return NextResponse.json({ error: `Gig is ${gig.status}, not accepting applications` }, { status: 409 });

  const { data, error } = await supabase.rpc("apply_to_gig", {
    p_gig_id: parsed.data.gig_id,
    p_doer_id: userId,
    p_message: parsed.data.message,
    p_bid: parsed.data.bid,
    p_days: parsed.data.days,
  });
  if (error) {
    if (error.code === "23505") return NextResponse.json({ error: "Already applied" }, { status: 409 });
    if (error.message?.includes("GIG_NOT_OPEN")) {
      return NextResponse.json({ error: "Gig not open" }, { status: 409 });
    }
    if (error.message?.includes("GIG_NOT_FOUND")) {
      return NextResponse.json({ error: "Gig not found" }, { status: 404 });
    }
    console.error("POST /api/applications: apply_to_gig failed", error);
    return NextResponse.json({ error: "Could not submit application" }, { status: 500 });
  }

  const application = Array.isArray(data) ? data[0] : data;
  return NextResponse.json({ application }, { status: 201 });
}

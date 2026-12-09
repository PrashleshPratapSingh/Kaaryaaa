import { NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase-server";
import { applicationSchema } from "@/lib/validators";
import { getOrCreateProfile } from "@/lib/profiles";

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

// POST /api/applications — doer applies. Single-pick: one per gig, no self-apply, open only.
export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Login required" }, { status: 401 });

  const body = await req.json();
  const parsed = applicationSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const cu = await currentUser().catch(() => null);
  await getOrCreateProfile(
    userId,
    cu ? `${cu.firstName ?? ""} ${cu.lastName ?? ""}`.trim() : null,
    cu?.emailAddresses?.[0]?.emailAddress ?? null,
    cu?.imageUrl ?? null
  );

  const supabase = createServerClient();
  const { data: gig } = await supabase
    .from("gigs")
    .select("id,poster_id,status")
    .eq("id", parsed.data.gig_id)
    .single();
  if (!gig) return NextResponse.json({ error: "Gig not found" }, { status: 404 });
  if (gig.poster_id === userId) return NextResponse.json({ error: "Cannot apply to own gig" }, { status: 403 });
  if (gig.status !== "open") return NextResponse.json({ error: `Gig is ${gig.status}, not accepting applications` }, { status: 400 });

  const { count } = await supabase
    .from("applications")
    .select("id", { count: "exact", head: true })
    .eq("gig_id", parsed.data.gig_id)
    .eq("doer_id", userId);
  if ((count ?? 0) > 0) return NextResponse.json({ error: "Already applied" }, { status: 409 });

  const { data, error } = await supabase
    .from("applications")
    .insert({
      gig_id: parsed.data.gig_id,
      doer_id: userId,
      message: parsed.data.message,
      bid: parsed.data.bid,
      days: parsed.data.days,
      status: "applied",
    })
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // best-effort count (mobile fire-and-forget RPC)
  await supabase.rpc("increment_applications_count", { gig_id: parsed.data.gig_id }).then(
    () => {},
    () => {}
  );

  return NextResponse.json({ application: data }, { status: 201 });
}

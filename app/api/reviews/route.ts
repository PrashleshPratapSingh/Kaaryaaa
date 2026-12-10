import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase-server";
import { reviewSchema } from "@/lib/validators";

// POST /api/reviews — post-release only, one per (gig, from). Mobile had no reviews; web addition.
// Insert + rating recompute are atomic via submit_review RPC.
export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Login required" }, { status: 401 });
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const supabase = createServerClient();
  const { data: gig } = await supabase
    .from("gigs")
    .select("id,poster_id,executor_id,status")
    .eq("id", parsed.data.gig_id)
    .single();
  if (!gig) return NextResponse.json({ error: "Gig not found" }, { status: 404 });
  if (gig.status !== "completed")
    return NextResponse.json({ error: "Can review only after release (completed)" }, { status: 400 });
  if (userId !== gig.poster_id && userId !== gig.executor_id)
    return NextResponse.json({ error: "Only poster/doer can review" }, { status: 403 });

  const toId = userId === gig.poster_id ? gig.executor_id : gig.poster_id;
  if (!toId) return NextResponse.json({ error: "No counterparty" }, { status: 400 });

  const { data, error } = await supabase.rpc("submit_review", {
    p_gig_id: parsed.data.gig_id,
    p_from_id: userId,
    p_to_id: toId,
    p_stars: parsed.data.stars,
    p_comment: parsed.data.comment ?? null,
  });
  if (error) {
    if (error.code === "23505") return NextResponse.json({ error: "Already reviewed" }, { status: 409 });
    console.error("POST /api/reviews: submit_review failed", error);
    return NextResponse.json({ error: "Could not submit review" }, { status: 500 });
  }

  const review = Array.isArray(data) ? data[0] : data;
  return NextResponse.json({ review }, { status: 201 });
}

import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase-server";
import { reviewSchema } from "@/lib/validators";

// POST /api/reviews — post-release only, one per (gig, from). Mobile had no reviews; web addition.
export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Login required" }, { status: 401 });
  const body = await req.json();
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

  const { data, error } = await supabase
    .from("reviews")
    .insert({
      gig_id: parsed.data.gig_id,
      from_id: userId,
      to_id: toId,
      stars: parsed.data.stars,
      comment: parsed.data.comment ?? null,
    })
    .select()
    .single();
  if (error) {
    if (error.code === "23505") return NextResponse.json({ error: "Already reviewed" }, { status: 409 });
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // best-effort rating rollup
  const { data: all } = await supabase.from("reviews").select("stars").eq("to_id", toId);
  if (all && all.length > 0) {
    const avg = all.reduce((s, r) => s + (r.stars ?? 0), 0) / all.length;
    await supabase
      .from("profiles")
      .update({ rating_avg: avg, rating_count: all.length, rating: avg })
      .eq("clerk_id", toId);
  }

  return NextResponse.json({ review: data }, { status: 201 });
}

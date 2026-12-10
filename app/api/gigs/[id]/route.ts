import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase-server";
import { gigUpdateSchema } from "@/lib/validators";
import { canMoveGig, type GigStatus } from "@/lib/gigs";

// GET /api/gigs/[id] — public detail
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = createServerClient();
  const { data, error } = await supabase.from("gigs").select("*").eq("id", id).single();
  if (error || !data) return NextResponse.json({ error: "Gig not found" }, { status: 404 });
  return NextResponse.json({ gig: data });
}

// PATCH /api/gigs/[id] { action } — role-checked transitions (mobile ALLOWED_TRANSITIONS)
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Login required" }, { status: 401 });
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = gigUpdateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const supabase = createServerClient();
  const { data: gig } = await supabase.from("gigs").select("*").eq("id", id).single();
  if (!gig) return NextResponse.json({ error: "Gig not found" }, { status: 404 });

  const isPoster = gig.poster_id === userId;
  const isDoer = gig.executor_id === userId;
  const { action } = parsed.data;

  async function setStatus(to: GigStatus, extra: Record<string, unknown> = {}) {
    if (!canMoveGig(gig.status, to)) {
      return NextResponse.json(
        { error: `Cannot move from '${gig.status}' to '${to}'` },
        { status: 400 }
      );
    }
    const { data: updated, error } = await supabase
      .from("gigs")
      .update({ status: to, ...extra })
      .eq("id", id)
      .select()
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ gig: updated });
  }

  switch (action) {
    case "cancel":
      if (!isPoster) return NextResponse.json({ error: "Only poster can cancel" }, { status: 403 });
      // Funded gigs must go through the refund endpoint, never a bare cancel.
      if (["escrow_funded", "in_progress", "delivered", "revision_requested", "completed"].includes(gig.status)) {
        return NextResponse.json(
          { error: "Gig already funded — use the refund endpoint" },
          { status: 409 }
        );
      }
      return setStatus("cancelled");
    case "start":
      // executor accepts assignment: assigned|escrow_funded -> in_progress
      if (!isDoer) return NextResponse.json({ error: "Only assigned doer can start" }, { status: 403 });
      return setStatus("in_progress");
    case "deliver":
      if (!isDoer) return NextResponse.json({ error: "Only doer can deliver" }, { status: 403 });
      return setStatus("delivered", {
        deliverable_url: parsed.data.deliverable_url,
        delivery_note: parsed.data.note ?? gig.delivery_note,
        delivered_at: new Date().toISOString(),
      });
    case "request-revision":
      if (!isPoster) return NextResponse.json({ error: "Only poster can request revision" }, { status: 403 });
      if (!parsed.data.note) return NextResponse.json({ error: "Revision note required" }, { status: 400 });
      return setStatus("revision_requested", { revision_note: parsed.data.note });
    default:
      return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  }
}

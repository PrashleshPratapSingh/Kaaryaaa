import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase-server";
import { canTransition } from "@/lib/escrow";

// POST /api/orders/[id]/release — poster approves work. funded -> released.
// Ported from mobile releaseEscrow: client check, status in delivered/escrow_funded/in_progress,
// gig -> completed, RPC add_user_earnings(payout), portfolio entry (best-effort).
// Web adds 12% fee: doer gets payout, platform keeps fee.
export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Login required" }, { status: 401 });

  const supabase = createServerClient();
  const { data: order } = await supabase.from("orders").select("*").eq("id", params.id).single();
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  if (order.poster_id !== userId) return NextResponse.json({ error: "Only poster can release" }, { status: 403 });
  if (!canTransition(order.status, "released")) {
    return NextResponse.json({ error: `Cannot release from ${order.status}` }, { status: 400 });
  }

  const { data: gig } = await supabase
    .from("gigs")
    .select("status,executor_id")
    .eq("id", order.gig_id)
    .single();
  if (!gig) return NextResponse.json({ error: "Gig not found" }, { status: 404 });
  if (!["delivered", "escrow_funded", "in_progress"].includes(gig.status)) {
    return NextResponse.json(
      { error: `Gig is '${gig.status}', must be delivered/escrow_funded/in_progress to approve` },
      { status: 400 }
    );
  }
  if (!gig.executor_id) return NextResponse.json({ error: "No doer assigned" }, { status: 400 });

  const { data, error } = await supabase
    .from("orders")
    .update({ status: "released", released_at: new Date().toISOString() })
    .eq("id", params.id)
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const { error: gigErr } = await supabase
    .from("gigs")
    .update({ status: "completed" })
    .eq("id", order.gig_id);
  if (gigErr) return NextResponse.json({ error: gigErr.message }, { status: 500 });

  // Credit doer wallet with payout (fee already cut). Rollback gig to delivered on failure.
  const { error: earnErr } = await supabase.rpc("add_user_earnings", {
    user_id: order.doer_id,
    amount: order.payout,
  });
  if (earnErr) {
    await supabase.from("gigs").update({ status: "delivered" }).eq("id", order.gig_id);
    return NextResponse.json({ error: `Failed to credit doer: ${earnErr.message}` }, { status: 500 });
  }

  // Portfolio entry best-effort (mobile parity)
  await supabase.from("portfolio_entries").insert({ user_id: order.doer_id, gig_id: order.gig_id });

  return NextResponse.json({ order: data });
}

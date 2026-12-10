import { createServerClient } from "@/lib/supabase-server";

// Shared escrow release (poster approve route + auto-release cron).
// Atomic-ish claim: funded -> released via conditional update, then gig
// delivered -> completed, portfolio row, RPC credit. Any failure after the
// claim rolls order + gig back so the release can be retried safely.
export async function releaseOrder(
  orderId: string,
  actorUserId: string | null
): Promise<{ status: number; error?: string; order?: unknown }> {
  const supabase = createServerClient();

  const { data: order, error: orderErr } = await supabase
    .from("orders")
    .select("*")
    .eq("id", orderId)
    .maybeSingle();
  if (orderErr) {
    console.error("releaseOrder: fetch order failed", orderErr);
    return { status: 500, error: "Release failed" };
  }
  if (!order) return { status: 404, error: "Order not found" };
  if (actorUserId && order.poster_id !== actorUserId) {
    return { status: 403, error: "Only poster can release" };
  }
  if (order.status !== "funded") {
    return { status: 409, error: `Cannot release from ${order.status}` };
  }

  const { data: gig } = await supabase
    .from("gigs")
    .select("status,executor_id")
    .eq("id", order.gig_id)
    .maybeSingle();
  if (!gig) return { status: 404, error: "Gig not found" };
  if (gig.status !== "delivered") {
    return { status: 409, error: `Gig is '${gig.status}', must be delivered to approve` };
  }
  if (gig.executor_id !== order.doer_id) {
    return { status: 409, error: "Executor mismatch" };
  }

  // Claim the transition so concurrent releases cannot double-credit.
  const { data: claimed, error: claimErr } = await supabase
    .from("orders")
    .update({ status: "released", released_at: new Date().toISOString() })
    .eq("id", orderId)
    .eq("status", "funded")
    .select()
    .single();
  if (claimErr || !claimed) {
    if (claimErr && claimErr.code !== "PGRST116") console.error("releaseOrder: claim failed", claimErr);
    return { status: 409, error: "Order already releasing or released" };
  }

  async function rollback() {
    await supabase
      .from("orders")
      .update({ status: "funded", released_at: null })
      .eq("id", orderId)
      .eq("status", "released");
    await supabase
      .from("gigs")
      .update({ status: "delivered" })
      .eq("id", order.gig_id)
      .eq("status", "completed");
  }

  const { error: gigErr } = await supabase
    .from("gigs")
    .update({ status: "completed" })
    .eq("id", order.gig_id)
    .eq("status", "delivered");
  if (gigErr) {
    console.error("releaseOrder: gig complete failed", gigErr);
    await rollback();
    return { status: 500, error: "Release failed" };
  }

  const { error: portfolioErr } = await supabase
    .from("portfolio_entries")
    .insert({ user_id: order.doer_id, gig_id: order.gig_id });
  if (portfolioErr && portfolioErr.code !== "23505") {
    console.error("releaseOrder: portfolio insert failed", portfolioErr);
    await rollback();
    return { status: 500, error: "Release failed" };
  }

  const { error: earnErr } = await supabase.rpc("add_user_earnings", {
    user_id: order.doer_id,
    amount: order.payout,
  });
  if (earnErr) {
    console.error("releaseOrder: credit failed", earnErr);
    await supabase
      .from("portfolio_entries")
      .delete()
      .eq("user_id", order.doer_id)
      .eq("gig_id", order.gig_id);
    await rollback();
    return { status: 500, error: "Failed to credit doer" };
  }

  return { status: 200, order: claimed };
}

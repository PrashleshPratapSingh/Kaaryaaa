import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase-server";
import { canTransition } from "@/lib/escrow";

// POST /api/orders/[id]/refund — funded -> refunded (cancel before delivery).
// v1: marks refunded + reopens gig. Actual Razorpay refund is manual via dashboard or v1.5 cron.
export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Login required" }, { status: 401 });

  const supabase = createServerClient();
  const { data: order } = await supabase.from("orders").select("*").eq("id", params.id).single();
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  if (order.poster_id !== userId) return NextResponse.json({ error: "Only poster can refund" }, { status: 403 });
  if (!canTransition(order.status, "refunded")) {
    return NextResponse.json({ error: `Cannot refund from ${order.status}` }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("orders")
    .update({ status: "refunded" })
    .eq("id", params.id)
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  await supabase.from("gigs").update({ status: "open" }).eq("id", order.gig_id);
  await supabase.from("applications").update({ status: "applied" }).eq("gig_id", order.gig_id);

  return NextResponse.json({ order: data });
}

import { NextResponse } from "next/server";
import crypto from "crypto";
import { createServerClient } from "@/lib/supabase-server";
import { canTransition } from "@/lib/escrow";

// POST /api/orders/webhook — Razorpay payment verification. Marks order funded.
export async function POST(req: Request) {
  const body = await req.json();
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body;
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }

  const expected = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET!)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest("hex");
  if (expected !== razorpay_signature) {
    return NextResponse.json({ error: "Bad signature" }, { status: 400 });
  }

  const supabase = createServerClient();
  const { data: order } = await supabase
    .from("orders")
    .select("*")
    .eq("razorpay_order_id", razorpay_order_id)
    .single();
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  if (!canTransition(order.status, "funded")) {
    return NextResponse.json({ order }); // idempotent
  }

  const { data, error } = await supabase
    .from("orders")
    .update({ status: "funded", razorpay_payment_id, paid_at: new Date().toISOString() })
    .eq("id", order.id)
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Mobile verifyPayment: gig -> escrow_funded + payment tracking
  await supabase
    .from("gigs")
    .update({
      status: "escrow_funded",
      payment_id: razorpay_payment_id,
      escrow_funded_at: new Date().toISOString(),
    })
    .eq("id", order.gig_id);

  return NextResponse.json({ order: data });
}

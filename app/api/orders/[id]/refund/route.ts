import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import Razorpay from "razorpay";
import { createServerClient } from "@/lib/supabase-server";
import { refundSchema } from "@/lib/validators";
import { toPaise } from "@/lib/escrow";

// POST /api/orders/[id]/refund {action?: "reopen"|"cancel"} — poster cancels.
// created (unpaid): mark failed, gig stays open, applications untouched.
// funded: real Razorpay refund first (claim-then-call with rollback),
// pre-delivery only. reopen -> gig open + winner back to applied;
// cancel -> gig cancelled + winner rejected.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Login required" }, { status: 401 });

  let rawBody = "";
  try {
    rawBody = await req.text();
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }
  let parsedBody: unknown = {};
  if (rawBody.trim()) {
    try {
      parsedBody = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    }
  }
  const parsed = refundSchema.safeParse(parsedBody);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const { action } = parsed.data;

  const supabase = createServerClient();
  const { data: order, error: orderErr } = await supabase
    .from("orders")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (orderErr) {
    console.error("refund: order fetch failed", orderErr);
    return NextResponse.json({ error: "Could not load order" }, { status: 500 });
  }
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  if (order.poster_id !== userId) return NextResponse.json({ error: "Only poster can refund" }, { status: 403 });

  // Unpaid order: nothing to refund with Razorpay, just retire it.
  if (order.status === "created") {
    const { data: claimed, error: claimErr } = await supabase
      .from("orders")
      .update({ status: "failed" })
      .eq("id", order.id)
      .eq("status", "created")
      .select()
      .single();
    if (claimErr || !claimed) {
      if (claimErr && claimErr.code !== "PGRST116") console.error("refund: cancel created failed", claimErr);
      return NextResponse.json({ error: "Order already changed" }, { status: 409 });
    }
    return NextResponse.json({ order: claimed });
  }

  if (order.status !== "funded") {
    return NextResponse.json({ error: `Cannot refund from ${order.status}` }, { status: 409 });
  }

  const { data: gig } = await supabase
    .from("gigs")
    .select("status")
    .eq("id", order.gig_id)
    .maybeSingle();
  if (!gig) return NextResponse.json({ error: "Gig not found" }, { status: 404 });
  if (["delivered", "revision_requested", "completed", "cancelled"].includes(gig.status)) {
    return NextResponse.json({ error: `Gig is '${gig.status}', refund closed after delivery` }, { status: 409 });
  }
  if (!order.razorpay_payment_id) {
    console.error("refund: funded order missing razorpay_payment_id", order.id);
    return NextResponse.json({ error: "Refund unavailable" }, { status: 500 });
  }

  const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    console.error("refund: Razorpay env not configured");
    return NextResponse.json({ error: "Payments not configured" }, { status: 500 });
  }

  // Claim funded -> refunded first so concurrent calls cannot double-refund.
  const { data: claimed, error: claimErr } = await supabase
    .from("orders")
    .update({ status: "refunded" })
    .eq("id", order.id)
    .eq("status", "funded")
    .select()
    .single();
  if (claimErr || !claimed) {
    if (claimErr && claimErr.code !== "PGRST116") console.error("refund: claim failed", claimErr);
    return NextResponse.json({ error: "Order already refunding or refunded" }, { status: 409 });
  }

  const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });
  let refundId: string | undefined;
  try {
    const refund = await razorpay.payments.refund(order.razorpay_payment_id, {
      amount: toPaise(order.amount),
    });
    refundId = refund.id;
  } catch (e) {
    console.error("refund: Razorpay refund failed", e);
    await supabase
      .from("orders")
      .update({ status: "funded" })
      .eq("id", order.id)
      .eq("status", "refunded");
    return NextResponse.json({ error: "Refund provider failed" }, { status: 502 });
  }

  if (refundId) {
    const { error: refundIdErr } = await supabase
      .from("orders")
      .update({ razorpay_refund_id: refundId })
      .eq("id", order.id);
    if (refundIdErr) console.error("refund: store razorpay_refund_id failed", refundIdErr);
  }

  const gigUpdate =
    action === "cancel"
      ? {
          status: "cancelled",
          executor_id: null,
          payment_id: null,
          escrow_funded_at: null,
          delivered_at: null,
        }
      : {
          status: "open",
          executor_id: null,
          deliverable_url: null,
          delivery_note: null,
          revision_note: null,
          payment_id: null,
          escrow_funded_at: null,
          delivered_at: null,
        };
  const { error: gigErr } = await supabase.from("gigs").update(gigUpdate).eq("id", order.gig_id);
  if (gigErr) {
    console.error("refund: gig update failed after refund", gigErr);
    return NextResponse.json({ error: "Refund issued but gig update failed" }, { status: 500 });
  }

  const { error: appErr } = await supabase
    .from("applications")
    .update({ status: action === "cancel" ? "rejected" : "applied" })
    .eq("id", order.application_id)
    .eq("status", "accepted");
  if (appErr) console.error("refund: application reset failed", appErr);

  const { data: finalOrder } = await supabase
    .from("orders")
    .select("*")
    .eq("id", order.id)
    .maybeSingle();
  return NextResponse.json({ order: finalOrder ?? claimed });
}

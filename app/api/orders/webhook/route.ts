import { NextResponse } from "next/server";
import crypto from "crypto";
import { createServerClient } from "@/lib/supabase-server";
import { toPaise } from "@/lib/escrow";

// POST /api/orders/webhook — Razorpay webhook (docs/07 §5, §6.3 step 4).
// Verifies x-razorpay-signature = HMAC-SHA256(RAZORPAY_WEBHOOK_SECRET, rawBody),
// then finalises acceptance ONLY on payment.captured / order.paid:
// order funded, gig in_progress + executor set, winner accepted, others rejected.
// Idempotent: duplicate deliveries re-run the same conditional updates safely.
export async function POST(req: Request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) {
    console.error("webhook: RAZORPAY_WEBHOOK_SECRET not configured");
    return NextResponse.json({ error: "Webhook not configured" }, { status: 500 });
  }

  const rawBody = await req.text();
  const signature = req.headers.get("x-razorpay-signature");
  if (!signature) return NextResponse.json({ error: "Bad signature" }, { status: 400 });

  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return NextResponse.json({ error: "Bad signature" }, { status: 400 });
  }

  let body;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const event: string = body.event ?? "";
  const paymentEntity = body.payload?.payment?.entity;
  const orderEntity = body.payload?.order?.entity;
  const rpOrderId: string | undefined = paymentEntity?.order_id ?? orderEntity?.id;
  const paymentId: string | undefined = paymentEntity?.id;

  if (!["payment.captured", "order.paid", "payment.failed"].includes(event)) {
    return NextResponse.json({ received: true, ignored: event || "unknown" });
  }
  if (!rpOrderId) return NextResponse.json({ error: "Missing order id" }, { status: 400 });

  const supabase = createServerClient();
  const { data: order, error: fetchErr } = await supabase
    .from("orders")
    .select("*")
    .eq("razorpay_order_id", rpOrderId)
    .maybeSingle();
  if (fetchErr) {
    console.error("webhook: order fetch failed", fetchErr);
    return NextResponse.json({ error: "Could not load order" }, { status: 500 });
  }
  if (!order) {
    // Stray/misconfigured events: acknowledge so Razorpay stops retrying.
    console.error("webhook: unknown razorpay_order_id", rpOrderId);
    return NextResponse.json({ received: true, ignored: "unknown order" });
  }

  if (event === "payment.failed") {
    if (order.status === "created") {
      await supabase
        .from("orders")
        .update({ status: "failed" })
        .eq("id", order.id)
        .eq("status", "created");
    }
    return NextResponse.json({ received: true });
  }

  // payment.captured / order.paid: verify money truth against the DB row.
  const amountPaise: number | undefined = paymentEntity?.amount ?? orderEntity?.amount;
  if (amountPaise !== undefined && amountPaise !== toPaise(order.amount)) {
    console.error("webhook: amount mismatch", { orderId: order.id, amountPaise, expected: toPaise(order.amount) });
    return NextResponse.json({ error: "Amount mismatch" }, { status: 400 });
  }
  const currency: string | undefined = paymentEntity?.currency ?? orderEntity?.currency;
  if (currency && currency !== "INR") {
    console.error("webhook: currency mismatch", { orderId: order.id, currency });
    return NextResponse.json({ error: "Currency mismatch" }, { status: 400 });
  }
  const entityStatus: string | undefined = paymentEntity?.status ?? orderEntity?.status;
  if (paymentEntity && entityStatus && entityStatus !== "captured") {
    return NextResponse.json({ received: true, ignored: `payment ${entityStatus}` });
  }

  // Conditional claim: created/failed -> funded. Duplicates fall through to
  // idempotent finalisation below.
  let current = order;
  if (order.status === "created" || order.status === "failed") {
    const { data: claimed, error: claimErr } = await supabase
      .from("orders")
      .update({
        status: "funded",
        razorpay_payment_id: paymentId ?? order.razorpay_payment_id,
        paid_at: new Date().toISOString(),
      })
      .eq("id", order.id)
      .in("status", ["created", "failed"])
      .select()
      .single();
    if (claimErr) {
      if (claimErr.code !== "PGRST116") {
        console.error("webhook: claim funded failed", claimErr);
        return NextResponse.json({ error: "Could not fund order" }, { status: 500 });
      }
      const { data: reread } = await supabase.from("orders").select("*").eq("id", order.id).maybeSingle();
      if (reread) current = reread;
    } else if (claimed) {
      current = claimed;
    }
  }

  if (current.status !== "funded" && current.status !== "released" && current.status !== "refunded") {
    return NextResponse.json({ received: true, ignored: `order ${current.status}` });
  }

  // Finalise acceptance (idempotent conditional updates). Gig only moves
  // open -> in_progress, so replays after release/completion cannot regress it.
  const { error: gigErr } = await supabase
    .from("gigs")
    .update({
      status: "in_progress",
      executor_id: order.doer_id,
      payment_id: paymentId ?? order.razorpay_payment_id,
      escrow_funded_at: new Date().toISOString(),
    })
    .eq("id", order.gig_id)
    .eq("status", "open");
  if (gigErr) {
    console.error("webhook: gig finalise failed", gigErr);
    return NextResponse.json({ error: "Finalisation failed" }, { status: 500 });
  }

  const { error: acceptErr } = await supabase
    .from("applications")
    .update({ status: "accepted" })
    .eq("id", order.application_id);
  if (acceptErr) {
    console.error("webhook: accept application failed", acceptErr);
    return NextResponse.json({ error: "Finalisation failed" }, { status: 500 });
  }

  const { error: rejectErr } = await supabase
    .from("applications")
    .update({ status: "rejected" })
    .eq("gig_id", order.gig_id)
    .neq("id", order.application_id)
    .eq("status", "applied");
  if (rejectErr) {
    console.error("webhook: reject others failed", rejectErr);
    return NextResponse.json({ error: "Finalisation failed" }, { status: 500 });
  }

  return NextResponse.json({ order: current });
}

import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import Razorpay from "razorpay";
import { createServerClient } from "@/lib/supabase-server";
import { createOrderSchema } from "@/lib/validators";
import { platformFee, doerPayout, toPaise } from "@/lib/escrow";

// POST /api/orders — poster accepts an application and starts escrow.
// Creates the DB row (status=created) + Razorpay order only. Acceptance is
// finalised by the webhook once payment is captured (docs/07 §4.4.5) —
// gig stays open and applications stay applied until then.
export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Login required" }, { status: 401 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const { gig_id, application_id } = parsed.data;

  const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    console.error("POST /api/orders: Razorpay env not configured");
    return NextResponse.json({ error: "Payments not configured" }, { status: 500 });
  }

  const supabase = createServerClient();

  const { data: gig, error: gigErr } = await supabase
    .from("gigs")
    .select("*")
    .eq("id", gig_id)
    .maybeSingle();
  if (gigErr) {
    console.error("POST /api/orders: gig fetch failed", gigErr);
    return NextResponse.json({ error: "Could not load gig" }, { status: 500 });
  }
  if (!gig) return NextResponse.json({ error: "Gig not found" }, { status: 404 });
  if (gig.poster_id !== userId) return NextResponse.json({ error: "Only poster can fund" }, { status: 403 });
  if (gig.status !== "open") return NextResponse.json({ error: "Gig not open" }, { status: 409 });

  const { data: app, error: appErr } = await supabase
    .from("applications")
    .select("*")
    .eq("id", application_id)
    .eq("gig_id", gig_id)
    .maybeSingle();
  if (appErr) {
    console.error("POST /api/orders: application fetch failed", appErr);
    return NextResponse.json({ error: "Could not load application" }, { status: 500 });
  }
  if (!app) return NextResponse.json({ error: "Application not found" }, { status: 404 });
  if (app.status !== "applied")
    return NextResponse.json({ error: `Application is ${app.status}` }, { status: 409 });

  const amount = app.bid; // escrow the accepted bid, not the posted budget
  const fee = platformFee(amount);
  const payout = doerPayout(amount);

  // Prevent double-funding same gig (DB partial unique index is the backstop).
  const { data: existing } = await supabase
    .from("orders")
    .select("id,status")
    .eq("gig_id", gig_id)
    .in("status", ["created", "funded"])
    .maybeSingle();
  if (existing) return NextResponse.json({ error: "Already funded", order: existing }, { status: 409 });

  // DB row first, so a Razorpay-side orphan always has a ledger row.
  const { data: order, error: insertErr } = await supabase
    .from("orders")
    .insert({
      gig_id,
      application_id,
      poster_id: userId,
      doer_id: app.doer_id,
      amount,
      fee,
      payout,
      status: "created",
    })
    .select()
    .single();
  if (insertErr) {
    if (insertErr.code === "23505") {
      return NextResponse.json({ error: "Already funded" }, { status: 409 });
    }
    console.error("POST /api/orders: insert failed", insertErr);
    return NextResponse.json({ error: "Could not create order" }, { status: 500 });
  }

  const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });
  let rpOrder;
  try {
    rpOrder = await razorpay.orders.create({
      amount: toPaise(amount),
      currency: "INR",
      receipt: `gig_${gig_id.slice(0, 8)}_${Date.now()}`,
      notes: { order_id: order.id, gig_id, application_id, poster_id: userId, doer_id: app.doer_id },
    });
  } catch (e) {
    console.error("POST /api/orders: Razorpay create failed", e);
    await supabase.from("orders").update({ status: "failed" }).eq("id", order.id).eq("status", "created");
    return NextResponse.json({ error: "Payment provider unavailable" }, { status: 502 });
  }

  const { data: updated, error: updateErr } = await supabase
    .from("orders")
    .update({ razorpay_order_id: rpOrder.id })
    .eq("id", order.id)
    .select()
    .single();
  if (updateErr || !updated) {
    console.error("POST /api/orders: store razorpay_order_id failed", updateErr);
    return NextResponse.json({ error: "Could not create order" }, { status: 500 });
  }

  return NextResponse.json({ order: updated, razorpayOrderId: rpOrder.id, keyId });
}

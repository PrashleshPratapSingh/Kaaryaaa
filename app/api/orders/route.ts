import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import Razorpay from "razorpay";
import { createServerClient } from "@/lib/supabase-server";
import { createOrderSchema } from "@/lib/validators";
import { platformFee, doerPayout, toPaise } from "@/lib/escrow";

// POST /api/orders — poster funds 100% on accept. Creates Razorpay order + DB row (status=created).
export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Login required" }, { status: 401 });

  const body = await req.json();
  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const { gig_id, application_id } = parsed.data;
  const supabase = createServerClient();

  // Load gig + application, verify ownership
  const { data: gig } = await supabase.from("gigs").select("*").eq("id", gig_id).single();
  if (!gig) return NextResponse.json({ error: "Gig not found" }, { status: 404 });
  if (gig.poster_id !== userId) return NextResponse.json({ error: "Only poster can fund" }, { status: 403 });
  if (gig.status !== "open") return NextResponse.json({ error: "Gig not open" }, { status: 400 });

  const { data: app } = await supabase
    .from("applications")
    .select("*")
    .eq("id", application_id)
    .eq("gig_id", gig_id)
    .single();
  if (!app) return NextResponse.json({ error: "Application not found" }, { status: 404 });
  if (app.status !== "applied")
    return NextResponse.json({ error: `Application is ${app.status}` }, { status: 400 });

  const amount = app.bid; // escrow the accepted bid, not the posted budget
  const fee = platformFee(amount);
  const payout = doerPayout(amount);

  // Prevent double-funding same gig
  const { data: existing } = await supabase
    .from("orders")
    .select("id,status")
    .eq("gig_id", gig_id)
    .in("status", ["created", "funded"])
    .maybeSingle();
  if (existing) return NextResponse.json({ error: "Already funded", order: existing }, { status: 409 });

  const razorpay = new Razorpay({
    key_id: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID!,
    key_secret: process.env.RAZORPAY_KEY_SECRET!,
  });
  const rpOrder = await razorpay.orders.create({
    amount: toPaise(amount),
    currency: "INR",
    receipt: `gig_${gig_id.slice(0, 8)}_${Date.now()}`,
    notes: { gig_id, application_id, poster_id: userId, doer_id: app.doer_id },
  });

  const { data: order, error } = await supabase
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
      razorpay_order_id: rpOrder.id,
    })
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Flip gig + applications atomically-ish: accepted one wins, rest rejected
  // Mobile acceptApplication: set executor + status assigned (fund comes next via webhook -> escrow_funded)
  await supabase
    .from("gigs")
    .update({ status: "assigned", executor_id: app.doer_id })
    .eq("id", gig_id);
  await supabase.from("applications").update({ status: "accepted" }).eq("id", application_id);
  await supabase
    .from("applications")
    .update({ status: "rejected" })
    .eq("gig_id", gig_id)
    .neq("id", application_id);

  return NextResponse.json({ order, razorpayOrder: rpOrder, keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID });
}

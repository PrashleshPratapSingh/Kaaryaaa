import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase-server";
import { withdrawalSchema } from "@/lib/validators";

// GET /api/withdrawals — caller's own withdrawal requests (newest first).
export async function GET() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Login required" }, { status: 401 });

  const supabase = createServerClient();
  const { data, error } = await supabase
    .from("withdrawals")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) {
    console.error("GET /api/withdrawals failed", error);
    return NextResponse.json({ error: "Could not load withdrawals" }, { status: 500 });
  }
  return NextResponse.json({ withdrawals: data });
}

// POST /api/withdrawals — request UPI cashout of wallet balance.
// Row inserted first, then wallet debited via deduct_user_balance (boolean RPC);
// if the debit says insufficient (incl. races) the row is deleted again -> 400.
export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Login required" }, { status: 401 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = withdrawalSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const { amount, upi_id } = parsed.data;

  const supabase = createServerClient();

  const { data: inserted, error: insertErr } = await supabase
    .from("withdrawals")
    .insert({ user_id: userId, amount, upi_id, status: "pending" })
    .select()
    .single();
  if (insertErr || !inserted) {
    console.error("POST /api/withdrawals: insert failed", insertErr);
    return NextResponse.json({ error: "Could not request withdrawal" }, { status: 500 });
  }

  const { data: debited, error: rpcErr } = await supabase.rpc("deduct_user_balance", {
    user_id: userId,
    amount,
  });
  if (rpcErr) {
    console.error("POST /api/withdrawals: debit failed", rpcErr);
    await supabase.from("withdrawals").delete().eq("id", inserted.id);
    return NextResponse.json({ error: "Could not process withdrawal" }, { status: 500 });
  }
  if (debited !== true) {
    await supabase.from("withdrawals").delete().eq("id", inserted.id);
    return NextResponse.json({ error: "Insufficient wallet balance" }, { status: 400 });
  }

  return NextResponse.json({ withdrawal: inserted }, { status: 201 });
}

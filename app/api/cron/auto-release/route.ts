import { NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase-server";
import { releaseOrder } from "@/lib/release";
import { AUTO_RELEASE_DAYS } from "@/lib/escrow";

export const dynamic = "force-dynamic";

// GET /api/cron/auto-release — Vercel Cron daily sweep.
// Releases escrow for gigs delivered more than AUTO_RELEASE_DAYS ago with
// no poster action. Guarded by CRON_SECRET (Authorization: Bearer …).
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    console.error("cron auto-release: CRON_SECRET not configured");
    return NextResponse.json({ error: "Cron not configured" }, { status: 500 });
  }
  if (req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const cutoff = new Date(Date.now() - AUTO_RELEASE_DAYS * 24 * 60 * 60 * 1000).toISOString();
  const supabase = createServerClient();

  const { data: gigs, error: gigErr } = await supabase
    .from("gigs")
    .select("id")
    .eq("status", "delivered")
    .lt("delivered_at", cutoff);
  if (gigErr) {
    console.error("cron auto-release: gig query failed", gigErr);
    return NextResponse.json({ error: "Query failed" }, { status: 500 });
  }
  if (!gigs?.length) return NextResponse.json({ released: 0, failed: 0 });

  const { data: orders, error: orderErr } = await supabase
    .from("orders")
    .select("id")
    .in("gig_id", gigs.map((g) => g.id))
    .eq("status", "funded");
  if (orderErr) {
    console.error("cron auto-release: order query failed", orderErr);
    return NextResponse.json({ error: "Query failed" }, { status: 500 });
  }

  let released = 0;
  let failed = 0;
  for (const o of orders ?? []) {
    const result = await releaseOrder(o.id, null);
    if (result.status === 200) released += 1;
    else {
      failed += 1;
      console.error("cron auto-release: release failed", o.id, result.error);
    }
  }

  return NextResponse.json({ released, failed, considered: orders?.length ?? 0 });
}

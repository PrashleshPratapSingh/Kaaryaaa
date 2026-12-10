import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { releaseOrder } from "@/lib/release";

// POST /api/orders/[id]/release — poster approves delivered work.
// Shared atomic release lives in lib/release.ts (also used by auto-release cron).
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Login required" }, { status: 401 });

  const result = await releaseOrder(id, userId);
  if (result.status !== 200) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ order: result.order });
}

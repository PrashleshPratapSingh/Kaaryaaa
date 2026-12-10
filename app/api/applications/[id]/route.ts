import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase-server";
import { applicationActionSchema } from "@/lib/validators";

// PATCH /api/applications/[id] {action:"reject"} — poster passes on an applicant.
// Poster-of-gig only, application must still be applied, gig still open.
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Login required" }, { status: 401 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = applicationActionSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const supabase = createServerClient();
  const { data: app } = await supabase
    .from("applications")
    .select("id,gig_id,status")
    .eq("id", id)
    .maybeSingle();
  if (!app) return NextResponse.json({ error: "Application not found" }, { status: 404 });

  const { data: gig } = await supabase
    .from("gigs")
    .select("poster_id,status")
    .eq("id", app.gig_id)
    .maybeSingle();
  if (!gig) return NextResponse.json({ error: "Gig not found" }, { status: 404 });
  if (gig.poster_id !== userId) {
    return NextResponse.json({ error: "Only poster can reject applicants" }, { status: 403 });
  }
  if (app.status !== "applied") {
    return NextResponse.json({ error: `Application is ${app.status}` }, { status: 409 });
  }
  if (gig.status !== "open") {
    return NextResponse.json({ error: "Gig no longer open" }, { status: 409 });
  }

  const { data: updated, error } = await supabase
    .from("applications")
    .update({ status: "rejected" })
    .eq("id", id)
    .eq("status", "applied")
    .select()
    .single();
  if (error) {
    if (error.code === "PGRST116") {
      return NextResponse.json({ error: "Application already changed" }, { status: 409 });
    }
    console.error("PATCH /api/applications/[id] failed", error);
    return NextResponse.json({ error: "Could not reject application" }, { status: 500 });
  }

  return NextResponse.json({ application: updated });
}

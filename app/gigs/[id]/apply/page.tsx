import { auth } from "@clerk/nextjs/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/Header";
import { ApplyForm } from "@/components/apply/ApplyForm";
import { createServerClient } from "@/lib/supabase-server";

// Canonical apply page (docs/07 §6.2): guest-draft friendly, auth at send.
export default async function ApplyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const clerkEnabled = !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  const hasDb = !!(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY)
  );

  if (!hasDb) {
    return (
      <>
        <Header />
        <main className="font-inter mx-auto max-w-2xl px-4 pt-8 pb-12">
          <div className="brutal-card p-8 text-center">
            <p className="font-bold">
              Applications open once Supabase keys are configured in{" "}
              <code>.env.local</code>.
            </p>
          </div>
        </main>
      </>
    );
  }

  const supabase = createServerClient();
  const { data: gig } = await supabase
    .from("gigs")
    .select("id,title,budget,status,poster_id")
    .eq("id", id)
    .maybeSingle();
  if (!gig) notFound();

  let userId: string | null = null;
  if (clerkEnabled) {
    try {
      const a = await auth();
      userId = a.userId;
    } catch {
      userId = null;
    }
  }

  return (
    <>
      <Header />
      <main className="font-inter mx-auto max-w-2xl px-4 pt-8 pb-12">
        <Link href={`/gigs/${gig.id}`} className="text-sm font-bold hover:underline">
          ← Back to gig
        </Link>
        <h1 className="mt-3 text-4xl font-black">Apply</h1>
        <p className="mt-1 font-medium">
          {gig.title} · posted budget ₹{gig.budget}
        </p>
        <ApplyForm
          gigId={gig.id}
          gigOpen={gig.status === "open"}
          defaultBid={gig.budget}
          authed={!!userId}
          clerkEnabled={clerkEnabled}
          isOwner={!!userId && userId === gig.poster_id}
        />
      </main>
    </>
  );
}

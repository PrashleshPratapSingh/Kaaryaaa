import { auth } from "@clerk/nextjs/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Header } from "@/components/Header";
import { DeliverForm } from "@/components/dashboard/DeliverForm";
import { ReviewForm } from "@/components/dashboard/ReviewForm";
import { WalletForm } from "@/components/dashboard/WalletForm";
import { createServerClient } from "@/lib/supabase-server";

export default async function DashboardAppliedPage() {
  const clerkEnabled = !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  if (!clerkEnabled) {
    return (
      <>
        <Header />
        <main className="font-inter mx-auto max-w-3xl px-4 pt-8 pb-12">
          <div className="brutal-card p-8 text-center">
            <p className="font-bold">
              Dashboard opens once Clerk keys are configured in{" "}
              <code>.env.local</code>.
            </p>
          </div>
        </main>
      </>
    );
  }

  const { userId } = await auth();
  if (!userId) redirect("/sign-in?next=/dashboard/applied");

  const supabase = createServerClient();
  const [{ data: applications }, { data: profile }, { data: withdrawals }] =
    await Promise.all([
      supabase
        .from("applications")
        .select(
          "*, gig:gigs(id,title,budget,status,poster_id,executor_id,deliverable_url,delivery_note,revision_note,deadline,category)"
        )
        .eq("doer_id", userId)
        .order("created_at", { ascending: false }),
      supabase
        .from("profiles")
        .select("wallet_balance,total_earnings,gigs_done,rating_avg,rating_count")
        .eq("clerk_id", userId)
        .maybeSingle(),
      supabase
        .from("withdrawals")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(10),
    ]);

  const apps = applications ?? [];
  const balance = profile?.wallet_balance ?? 0;

  // Poster contact emails revealed only once escrow is funded (gig past open).
  const posterIds = Array.from(
    new Set(apps.map((a: any) => a.gig?.poster_id).filter(Boolean))
  ) as string[];
  let posterEmailById: Record<string, string> = {};
  if (posterIds.length) {
    const { data: posters } = await supabase
      .from("profiles")
      .select("clerk_id,email")
      .in("clerk_id", posterIds);
    posterEmailById = Object.fromEntries(
      (posters ?? [])
        .filter((p: any) => p.email)
        .map((p: any) => [p.clerk_id, p.email])
    );
  }

  return (
    <>
      <Header />
      <main className="font-inter mx-auto max-w-5xl px-4 pt-8 pb-12">
        <h1 className="text-4xl font-black">My applications</h1>

        <div className="brutal-card mt-6 p-6">
          <div className="grid gap-4 sm:grid-cols-4">
            <div>
              <p className="text-sm font-bold uppercase">Wallet</p>
              <p className="text-2xl font-black">₹{balance}</p>
            </div>
            <div>
              <p className="text-sm font-bold uppercase">Total earned</p>
              <p className="text-2xl font-black">₹{profile?.total_earnings ?? 0}</p>
            </div>
            <div>
              <p className="text-sm font-bold uppercase">Gigs done</p>
              <p className="text-2xl font-black">{profile?.gigs_done ?? 0}</p>
            </div>
            <div>
              <p className="text-sm font-bold uppercase">Rating</p>
              <p className="text-2xl font-black">
                ★ {profile?.rating_avg != null ? Number(profile.rating_avg).toFixed(1) : "5.0"} (
                {profile?.rating_count ?? 0})
              </p>
            </div>
          </div>
          <WalletForm balance={balance} />
          {(withdrawals ?? []).length > 0 && (
            <div className="mt-4 border-t-2 border-black pt-4">
              <p className="font-black uppercase text-sm mb-2">Withdrawal requests</p>
              <ul className="flex flex-col gap-1 font-medium">
                {(withdrawals ?? []).map((w: any) => (
                  <li key={w.id} className="flex flex-wrap gap-x-3">
                    <span className="font-bold">₹{w.amount}</span>
                    <span>{w.upi_id}</span>
                    <span className="uppercase">{w.status}</span>
                    <span className="text-sm">
                      {new Date(w.created_at).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {apps.length === 0 ? (
          <div className="brutal-card mt-6 p-8 text-center">
            <p className="font-bold mb-4">No applications yet. Find work worth bidding on.</p>
            <Link
              href="/gigs"
              className="brutal-btn inline-block rounded-xl bg-black px-6 py-3 font-bold text-white"
            >
              Browse gigs
            </Link>
          </div>
        ) : (
          <div className="mt-6 flex flex-col gap-6">
            {apps.map((app: any) => {
              const gig = app.gig;
              if (!gig) return null;
              const isExecutor = gig.executor_id === userId;
              const posterEmail = posterEmailById[gig.poster_id];
              const contactRevealed = ["in_progress", "delivered", "revision_requested", "completed"].includes(
                gig.status
              );
              return (
                <section key={app.id} className="brutal-card p-6">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <Link href={`/gigs/${gig.id}`} className="text-2xl font-black hover:underline">
                      {gig.title}
                    </Link>
                    <p className="font-bold">
                      Bid ₹{app.bid} · {app.days}d ·{" "}
                      <span className="uppercase">{app.status}</span>
                    </p>
                  </div>
                  <p className="mt-1 font-medium">{app.message}</p>
                  <p className="mt-1 text-sm font-bold uppercase">
                    Gig status: {gig.status}
                  </p>
                  {contactRevealed && posterEmail && (
                    <p className="mt-1 font-bold">
                      Poster contact:{" "}
                      <a className="underline" href={`mailto:${posterEmail}`}>
                        {posterEmail}
                      </a>
                    </p>
                  )}

                  {isExecutor && gig.status === "in_progress" && (
                    <DeliverForm gigId={gig.id} />
                  )}
                  {isExecutor && gig.status === "revision_requested" && (
                    <>
                      {gig.revision_note && (
                        <p className="mt-3 font-bold">Revision requested: {gig.revision_note}</p>
                      )}
                      <DeliverForm gigId={gig.id} resubmit />
                    </>
                  )}
                  {gig.status === "delivered" && isExecutor && (
                    <p className="mt-3 font-bold">
                      Delivered{gig.deliverable_url ? ` — ${gig.deliverable_url}` : ""}. Waiting
                      for poster approval (auto-releases after 7 days).
                    </p>
                  )}
                  {gig.status === "completed" && (
                    <ReviewForm gigId={gig.id} label="Rate the poster" />
                  )}
                </section>
              );
            })}
          </div>
        )}
      </main>
    </>
  );
}

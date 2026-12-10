import { auth } from "@clerk/nextjs/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Header } from "@/components/Header";
import { EscrowActions } from "@/components/EscrowActions";
import { CancelGigButton } from "@/components/dashboard/CancelGigButton";
import { RejectButton } from "@/components/dashboard/RejectButton";
import { ReviewForm } from "@/components/dashboard/ReviewForm";
import { RevisionForm } from "@/components/dashboard/RevisionForm";
import { createServerClient } from "@/lib/supabase-server";

function formatDate(value?: string | null): string {
  if (!value) return "—";
  const d = new Date(`${value}T00:00:00`);
  return Number.isNaN(d.getTime())
    ? value
    : d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export default async function DashboardPostedPage() {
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
  if (!userId) redirect("/sign-in?next=/dashboard/posted");

  const supabase = createServerClient();
  const { data: gigs } = await supabase
    .from("gigs")
    .select("*")
    .eq("poster_id", userId)
    .order("created_at", { ascending: false });

  const gigList = gigs ?? [];
  const gigIds = gigList.map((g: any) => g.id);

  let applications: any[] = [];
  let orders: any[] = [];
  if (gigIds.length) {
    const [appsRes, ordersRes] = await Promise.all([
      supabase.from("applications").select("*").in("gig_id", gigIds).order("created_at", { ascending: true }),
      supabase.from("orders").select("*").in("gig_id", gigIds),
    ]);
    applications = appsRes.data ?? [];
    orders = ordersRes.data ?? [];
  }

  const doerIds = Array.from(new Set(applications.map((a: any) => a.doer_id)));
  let doersById: Record<string, any> = {};
  if (doerIds.length) {
    const { data: profiles } = await supabase
      .from("profiles")
      .select("clerk_id,name,college,skills,email,rating_avg,rating_count,gigs_done,avatar_url")
      .in("clerk_id", doerIds);
    doersById = Object.fromEntries((profiles ?? []).map((p: any) => [p.clerk_id, p]));
  }

  const orderByApplication = Object.fromEntries(
    orders.map((o: any) => [o.application_id, o])
  );

  return (
    <>
      <Header />
      <main className="font-inter mx-auto max-w-5xl px-4 pt-8 pb-12">
        <h1 className="text-4xl font-black">Posted gigs</h1>
        <p className="mt-1 font-medium">
          Review applicants, fund escrow on accept, release on delivery.
        </p>

        {gigList.length === 0 ? (
          <div className="brutal-card mt-6 p-8 text-center">
            <p className="font-bold mb-4">You haven&apos;t posted a gig yet.</p>
            <Link
              href="/post-gig"
              className="brutal-btn inline-block rounded-xl bg-black px-6 py-3 font-bold text-white"
            >
              Post a gig
            </Link>
          </div>
        ) : (
          <div className="mt-6 flex flex-col gap-6">
            {gigList.map((gig: any) => {
              const gigApps = applications.filter((a: any) => a.gig_id === gig.id);
              return (
                <section key={gig.id} className="brutal-card p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <Link href={`/gigs/${gig.id}`} className="text-2xl font-black hover:underline">
                        {gig.title}
                      </Link>
                      <p className="font-bold">
                        ₹{gig.budget} · Deadline {formatDate(gig.deadline)} ·{" "}
                        <span className="uppercase">{gig.status}</span>
                      </p>
                    </div>
                    {(gig.status === "open" || gig.status === "assigned") && (
                      <CancelGigButton gigId={gig.id} />
                    )}
                  </div>

                  {gig.deliverable_url && (
                    <p className="mt-3 font-medium">
                      Delivered:{" "}
                      <a href={gig.deliverable_url} target="_blank" rel="noopener noreferrer" className="font-bold underline">
                        View work ↗
                      </a>
                      {gig.delivery_note ? ` — ${gig.delivery_note}` : ""}
                    </p>
                  )}
                  {gig.status === "revision_requested" && gig.revision_note && (
                    <p className="mt-3 font-bold">Revision requested: {gig.revision_note}</p>
                  )}
                  {gig.status === "delivered" && <RevisionForm gigId={gig.id} />}

                  {gigApps.length === 0 ? (
                    <p className="mt-4 font-medium">No applications yet.</p>
                  ) : (
                    <div className="mt-4 flex flex-col gap-4">
                      {gigApps.map((app: any) => {
                        const doer = doersById[app.doer_id];
                        const order = orderByApplication[app.id];
                        const rating =
                          doer?.rating_avg != null ? Number(doer.rating_avg).toFixed(1) : null;
                        return (
                          <div key={app.id} className="border-2 border-black bg-white p-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="font-black">
                                {doer?.name || "Student"}
                                {doer?.college ? ` · ${doer.college}` : ""}
                                {rating
                                  ? ` · ★ ${rating} (${doer?.rating_count ?? 0}, ${doer?.gigs_done ?? 0} gigs done)`
                                  : ""}
                              </p>
                              <p className="font-bold">
                                Bid ₹{app.bid} · {app.days}d ·{" "}
                                <span className="uppercase">{app.status}</span>
                              </p>
                            </div>
                            <p className="mt-1 font-medium">{app.message}</p>
                            {Array.isArray(doer?.skills) && doer.skills.length > 0 && (
                              <p className="mt-1 text-sm font-bold">
                                Skills: {doer.skills.join(", ")}
                              </p>
                            )}
                            {order &&
                              ["funded", "released"].includes(order.status) &&
                              doer?.email && (
                                <p className="mt-1 font-bold">
                                  Contact:{" "}
                                  <a className="underline" href={`mailto:${doer.email}`}>
                                    {doer.email}
                                  </a>
                                </p>
                              )}
                            <div className="mt-3 flex flex-wrap items-center gap-3">
                              <EscrowActions
                                gigId={gig.id}
                                applicationId={app.status === "applied" ? app.id : undefined}
                                orderId={order?.id}
                                orderStatus={order?.status}
                                gigStatus={gig.status}
                              />
                              {app.status === "applied" && (
                                <RejectButton applicationId={app.id} />
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {gig.status === "completed" && (
                    <ReviewForm gigId={gig.id} label="Rate the doer" />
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

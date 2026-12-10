import { auth } from "@clerk/nextjs/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Header } from "@/components/Header";
import { ProfileForm } from "@/components/profile/ProfileForm";
import { createServerClient } from "@/lib/supabase-server";

function formatDate(value?: string | null): string {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? value
    : d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export default async function ProfilePage() {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    return (
      <>
        <Header />
        <main className="font-inter mx-auto max-w-2xl px-4 pt-8 pb-12">
          <div className="brutal-card p-8 text-center">
            <p className="font-bold">
              Profile opens once Clerk keys are configured in{" "}
              <code>.env.local</code>.
            </p>
          </div>
        </main>
      </>
    );
  }

  const { userId } = await auth();
  if (!userId) redirect("/sign-in?next=/profile");

  const supabase = createServerClient();
  const { data: entries } = await supabase
    .from("portfolio_entries")
    .select("id,gig_id,created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(30);
  const entryList = entries ?? [];
  const gigIds = Array.from(new Set(entryList.map((e: any) => e.gig_id).filter(Boolean)));
  let gigsById: Record<string, any> = {};
  if (gigIds.length) {
    const { data: gigRows } = await supabase
      .from("gigs")
      .select("id,title,category,budget,deliverable_url")
      .in("id", gigIds);
    gigsById = Object.fromEntries((gigRows ?? []).map((g: any) => [g.id, g]));
  }

  return (
    <>
      <Header />
      <main className="font-inter mx-auto max-w-2xl px-4 pt-8 pb-12">
        <h1 className="text-4xl font-black">My profile</h1>
        <p className="mt-1 mb-6 font-medium">
          Everything students see about you — name, college, skills, your
          about-me, portfolio links and photo. Sign out anytime from the
          avatar menu in the nav.
        </p>
        <ProfileForm />

        <h2 className="mt-10 text-2xl font-black">Completed work</h2>
        {entryList.length === 0 ? (
          <div className="brutal-card mt-3 p-6">
            <p className="font-medium">
              Nothing here yet — completed gigs you deliver appear here as
              portfolio proof.
            </p>
          </div>
        ) : (
          <div className="mt-3 flex flex-col gap-3">
            {entryList.map((e: any) => {
              const gig = gigsById[e.gig_id];
              return (
                <div key={e.id} className="brutal-card flex flex-wrap items-start justify-between gap-2 p-5">
                  <div>
                    {gig ? (
                      <Link href={`/gigs/${gig.id}`} className="text-lg font-black hover:underline">
                        {gig.title}
                      </Link>
                    ) : (
                      <p className="text-lg font-black">Completed gig</p>
                    )}
                    <p className="font-bold">
                      {gig?.category ?? ""} · Completed {formatDate(e.created_at)}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    {gig?.budget != null && <p className="font-black">₹{gig.budget}</p>}
                    {gig?.deliverable_url && (
                      <a
                        href={gig.deliverable_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm font-bold underline"
                      >
                        View deliverable ↗
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </>
  );
}

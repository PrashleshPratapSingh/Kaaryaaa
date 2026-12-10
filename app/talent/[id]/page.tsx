import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/Header";
import { createServerClient } from "@/lib/supabase-server";

function formatDate(value?: string | null): string {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? value
    : d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function formatMonth(value?: string | null): string {
  if (!value) return "";
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleDateString("en-IN", { month: "short", year: "numeric" });
}

export default async function TalentProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const hasDb = !!(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY)
  );

  if (!hasDb) {
    return (
      <>
        <Header />
        <main className="font-inter mx-auto max-w-3xl px-4 pt-8 pb-12">
          <div className="brutal-card p-8 text-center">
            <p className="font-bold">
              Profiles open once Supabase keys are configured in{" "}
              <code>.env.local</code>.
            </p>
          </div>
        </main>
      </>
    );
  }

  const supabase = createServerClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select(
      "clerk_id,name,college,skills,bio,rating_avg,rating_count,gigs_done,portfolio_links,avatar_url,created_at"
    )
    .eq("clerk_id", id)
    .maybeSingle();
  if (!profile) notFound();

  const [{ data: reviews }, { data: entries }] = await Promise.all([
    supabase
      .from("reviews")
      .select("id,gig_id,from_id,stars,comment,created_at")
      .eq("to_id", id)
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("portfolio_entries")
      .select("id,gig_id,created_at")
      .eq("user_id", id)
      .order("created_at", { ascending: false })
      .limit(30),
  ]);

  const reviewList = reviews ?? [];
  const entryList = entries ?? [];

  const reviewerIds = Array.from(new Set(reviewList.map((r: any) => r.from_id)));
  const reviewGigIds = Array.from(new Set(reviewList.map((r: any) => r.gig_id)));
  const entryGigIds = Array.from(new Set(entryList.map((e: any) => e.gig_id).filter(Boolean)));
  const allGigIds = Array.from(new Set([...reviewGigIds, ...entryGigIds]));

  let reviewersById: Record<string, any> = {};
  let gigsById: Record<string, any> = {};
  if (reviewerIds.length) {
    const { data: reviewers } = await supabase
      .from("profiles")
      .select("clerk_id,name")
      .in("clerk_id", reviewerIds);
    reviewersById = Object.fromEntries((reviewers ?? []).map((p: any) => [p.clerk_id, p]));
  }
  if (allGigIds.length) {
    const { data: gigRows } = await supabase
      .from("gigs")
      .select("id,title,category,budget,deliverable_url")
      .in("id", allGigIds);
    gigsById = Object.fromEntries((gigRows ?? []).map((g: any) => [g.id, g]));
  }

  const rating =
    profile.rating_avg != null ? Number(profile.rating_avg).toFixed(1) : null;
  const memberSince = formatMonth(profile.created_at);

  return (
    <>
      <Header />
      <main className="font-inter mx-auto max-w-3xl px-4 pt-8 pb-12">
        <Link href="/talent" className="text-sm font-bold hover:underline">
          ← All talent
        </Link>

        <div className="brutal-card mt-4 flex flex-col gap-4 p-6">
          <div className="flex items-center gap-4">
            {profile.avatar_url ? (
              // plain img: uploaded Storage URL or Clerk avatar
              <img
                src={profile.avatar_url}
                alt=""
                className="h-20 w-20 rounded-full border-2 border-black object-cover"
              />
            ) : (
              <div className="grid h-20 w-20 shrink-0 place-items-center rounded-full border-2 border-black bg-kaarya-yellow text-3xl font-black">
                {(profile.name || "S").slice(0, 1).toUpperCase()}
              </div>
            )}
            <div>
              <h1 className="text-3xl font-black leading-tight">
                {profile.name || "Student"}
              </h1>
              <p className="font-bold">
                {profile.college || "College not set"}
                {memberSince ? ` · Joined ${memberSince}` : ""}
              </p>
              <p className="font-bold">
                ★ {rating ?? "5.0"} ({profile.rating_count ?? 0} reviews) ·{" "}
                {profile.gigs_done ?? 0} gigs done
              </p>
            </div>
          </div>
          {profile.bio && <p className="font-medium">{profile.bio}</p>}
          {Array.isArray(profile.skills) && profile.skills.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {profile.skills.map((s: string) => (
                <span
                  key={s}
                  className="rounded-full border border-black bg-white px-2 py-0.5 text-[11px] font-bold"
                >
                  {s}
                </span>
              ))}
            </div>
          )}
          {Array.isArray(profile.portfolio_links) && profile.portfolio_links.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {profile.portfolio_links.map((url: string) => (
                <a
                  key={url}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-bold underline"
                >
                  Portfolio ↗
                </a>
              ))}
            </div>
          )}
        </div>

        <h2 className="mt-8 text-2xl font-black">Completed work</h2>
        {entryList.length === 0 ? (
          <div className="brutal-card mt-3 p-6">
            <p className="font-medium">No completed gigs yet.</p>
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

        <h2 className="mt-8 text-2xl font-black">Reviews</h2>
        {reviewList.length === 0 ? (
          <div className="brutal-card mt-3 p-6">
            <p className="font-medium">No reviews yet.</p>
          </div>
        ) : (
          <div className="mt-3 flex flex-col gap-3">
            {reviewList.map((r: any) => (
              <div key={r.id} className="brutal-card p-5">
                <p className="font-black">
                  {"★".repeat(r.stars ?? 0) || "★"}
                  <span className="ml-2 text-sm">
                    {reviewersById[r.from_id]?.name || "Student"} ·{" "}
                    {gigsById[r.gig_id] ? (
                      <Link href={`/gigs/${r.gig_id}`} className="underline">
                        {gigsById[r.gig_id].title}
                      </Link>
                    ) : (
                      "a gig"
                    )}{" "}
                    · {formatDate(r.created_at)}
                  </span>
                </p>
                {r.comment && <p className="mt-1 font-medium">{r.comment}</p>}
              </div>
            ))}
          </div>
        )}
      </main>
    </>
  );
}

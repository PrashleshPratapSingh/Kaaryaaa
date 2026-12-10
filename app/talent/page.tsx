import Link from "next/link";
import { Header } from "@/components/Header";
import { createServerClient } from "@/lib/supabase-server";

export default async function TalentPage({
  searchParams,
}: {
  searchParams: Promise<{ skill?: string }>;
}) {
  const sp = await searchParams;
  const skill = (sp.skill ?? "").trim();
  const hasDb = !!(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY)
  );

  let profiles: any[] = [];
  if (hasDb) {
    try {
      const supabase = createServerClient();
      let q = supabase
        .from("profiles")
        .select("clerk_id,name,college,skills,bio,rating_avg,rating_count,gigs_done,portfolio_links,avatar_url")
        .order("gigs_done", { ascending: false })
        .limit(60);
      if (skill) q = q.contains("skills", [skill]);
      const { data, error } = await q;
      if (error) throw error;
      profiles = data ?? [];
    } catch (e) {
      console.error("GET /talent page query failed", e);
      profiles = [];
    }
  }

  return (
    <>
      <Header />
      <main className="font-inter mx-auto max-w-6xl px-4 pt-8 pb-12">
        <h1 className="text-4xl font-black">Talent</h1>
        <p className="mt-1 font-medium">
          Verified students — filter by skill, check ratings and past gigs.
        </p>

        <form method="get" action="/talent" className="mt-6 flex flex-col gap-3 sm:flex-row">
          <input
            name="skill"
            defaultValue={skill}
            placeholder="Filter by skill… e.g. Design"
            aria-label="Filter by skill"
            className="brutal-input flex-1 px-4 py-3 font-medium outline-none"
          />
          <button
            type="submit"
            className="brutal-btn rounded-xl bg-black px-6 py-3 font-bold text-white"
          >
            Search
          </button>
        </form>

        {!hasDb ? (
          <div className="brutal-card mt-6 p-8 text-center">
            <p className="font-bold">
              Talent directory opens once Supabase keys are configured in{" "}
              <code>.env.local</code>.
            </p>
          </div>
        ) : profiles.length === 0 ? (
          <div className="brutal-card mt-6 p-8 text-center">
            <p className="font-bold">No student profiles yet{skill ? ` for “${skill}”` : ""}.</p>
          </div>
        ) : (
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {profiles.map((p) => (
              <div key={p.clerk_id} className="brutal-card flex flex-col gap-2 p-5">
                <div className="flex items-center gap-3">
                  {p.avatar_url ? (
                    // plain img: external Clerk avatar URL
                    <img
                      src={p.avatar_url}
                      alt=""
                      className="h-11 w-11 rounded-full border-2 border-black object-cover"
                    />
                  ) : (
                    <div className="grid h-11 w-11 place-items-center rounded-full border-2 border-black bg-kaarya-yellow text-lg font-black">
                      {(p.name || "S").slice(0, 1).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <Link href={`/talent/${p.clerk_id}`} className="text-lg font-black leading-tight hover:underline">{p.name || "Student"}</Link>
                    <p className="text-sm font-bold">{p.college || "College not set"}</p>
                  </div>
                </div>
                {p.bio && <p className="line-clamp-2 font-medium">{p.bio}</p>}
                <div className="flex flex-wrap gap-1">
                  {(p.skills ?? []).map((s: string) => (
                    <span
                      key={s}
                      className="rounded-full border border-black bg-white px-2 py-0.5 text-[11px] font-bold"
                    >
                      {s}
                    </span>
                  ))}
                </div>
                <p className="mt-auto text-sm font-bold">
                  ★ {p.rating_avg != null ? Number(p.rating_avg).toFixed(1) : "5.0"} (
                  {p.rating_count ?? 0} reviews) · {p.gigs_done ?? 0} gigs done
                </p>
                {Array.isArray(p.portfolio_links) && p.portfolio_links.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {p.portfolio_links.slice(0, 2).map((url: string) => (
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
            ))}
          </div>
        )}
      </main>
    </>
  );
}

import Link from "next/link";
import { Header } from "@/components/Header";
import { createServerClient } from "@/lib/supabase-server";

const categories = ["All", "Design", "Development", "Content", "Video", "Marketing", "Other"];
const LIMIT = 12;

function formatDate(value?: string | null): string {
  if (!value) return "—";
  const d = new Date(`${value}T00:00:00`);
  return Number.isNaN(d.getTime())
    ? value
    : d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export default async function GigsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; search?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const category = sp.category ?? "All";
  const search = sp.search ?? "";
  const page = Math.max(1, parseInt(sp.page ?? "1", 10) || 1);

  const hasDb = !!(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY)
  );

  let gigs: any[] = [];
  let total = 0;
  if (hasDb) {
    try {
      const supabase = createServerClient();
      let q = supabase
        .from("gigs")
        .select("*", { count: "exact" })
        .eq("status", "open")
        .order("created_at", { ascending: false })
        .range((page - 1) * LIMIT, page * LIMIT - 1);
      if (category && category !== "All") q = q.eq("category", category);
      if (search) {
        const safe = search.replace(/[%_*,().\\]/g, "").slice(0, 100);
        if (safe) q = q.or(`title.ilike.%${safe}%,description.ilike.%${safe}%`);
      }
      const { data, count, error } = await q;
      if (error) throw error;
      gigs = data ?? [];
      total = count ?? 0;
    } catch (e) {
      console.error("GET /gigs page query failed", e);
      gigs = [];
      total = 0;
    }
  }

  const pages = Math.max(1, Math.ceil(total / LIMIT));
  const hrefFor = (p: number) => {
    const sp = new URLSearchParams();
    if (category !== "All") sp.set("category", category);
    if (search) sp.set("search", search);
    if (p > 1) sp.set("page", String(p));
    const qs = sp.toString();
    return qs ? `/gigs?${qs}` : "/gigs";
  };

  return (
    <>
      <Header />
      <main className="font-inter mx-auto max-w-6xl px-4 pt-8 pb-12">
        <h1 className="text-4xl font-black">Open gigs</h1>
        <p className="mt-1 font-medium">
          Student-posted work, escrow-protected. Apply with a bid — poster
          funds on accept.
        </p>

        <form method="get" action="/gigs" className="mt-6 flex flex-col gap-3 sm:flex-row">
          <input
            name="search"
            defaultValue={search}
            placeholder="Search title or description…"
            aria-label="Search gigs"
            className="brutal-input flex-1 px-4 py-3 font-medium outline-none"
          />
          <select
            name="category"
            defaultValue={category}
            aria-label="Category"
            className="brutal-input px-4 py-3 font-bold outline-none"
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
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
              Gig board opens once Supabase keys are configured in{" "}
              <code>.env.local</code>.
            </p>
          </div>
        ) : gigs.length === 0 ? (
          <div className="brutal-card mt-6 p-8 text-center">
            <p className="font-bold mb-4">No open gigs match. Be the first to post one.</p>
            <Link
              href="/post-gig"
              className="brutal-btn inline-block rounded-xl bg-black px-6 py-3 font-bold text-white"
            >
              Post a gig
            </Link>
          </div>
        ) : (
          <>
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              {gigs.map((g) => (
                <div key={g.id} className="brutal-card flex flex-col gap-2 p-5">
                  {Array.isArray(g.photos) && g.photos[0] && (
                    // plain img: public Storage URL
                    <img
                      src={g.photos[0]}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="-mx-5 -mt-5 mb-2 h-40 w-[calc(100%+2.5rem)] border-b-2 border-black object-cover"
                    />
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full border-2 border-black bg-kaarya-yellow px-3 py-1 text-xs font-bold uppercase">
                      {g.category}
                    </span>
                    <span className="text-sm font-bold">₹{g.budget}</span>
                  </div>
                  <Link
                    href={`/gigs/${g.id}`}
                    className="text-xl font-black hover:underline"
                  >
                    {g.title}
                  </Link>
                  <p className="line-clamp-3 font-medium">{g.description}</p>
                  {Array.isArray(g.skills) && g.skills.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {g.skills.slice(0, 3).map((s: string) => (
                        <span
                          key={s}
                          className="rounded-full border border-black bg-white px-2 py-0.5 text-[11px] font-bold"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  )}
                  <p className="mt-auto text-sm font-bold">
                    Deadline {formatDate(g.deadline)} · {g.applications_count ?? 0}{" "}
                    applicants
                  </p>
                </div>
              ))}
            </div>

            {pages > 1 && (
              <div className="mt-8 flex items-center justify-center gap-4 font-bold">
                {page > 1 ? (
                  <Link href={hrefFor(page - 1)} className="brutal-btn rounded-xl bg-white px-4 py-2">
                    ← Prev
                  </Link>
                ) : (
                  <span className="px-4 py-2 opacity-40">← Prev</span>
                )}
                <span>
                  Page {page} of {pages}
                </span>
                {page < pages ? (
                  <Link href={hrefFor(page + 1)} className="brutal-btn rounded-xl bg-white px-4 py-2">
                    Next →
                  </Link>
                ) : (
                  <span className="px-4 py-2 opacity-40">Next →</span>
                )}
              </div>
            )}
          </>
        )}
      </main>
    </>
  );
}

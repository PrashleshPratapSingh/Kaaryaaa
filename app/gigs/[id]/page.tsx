import { auth } from "@clerk/nextjs/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/Header";
import { createServerClient } from "@/lib/supabase-server";

function formatDate(value?: string | null): string {
  if (!value) return "—";
  const d = new Date(`${value}T00:00:00`);
  return Number.isNaN(d.getTime())
    ? value
    : d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export default async function GigDetailPage({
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
              Gig details open once Supabase keys are configured in{" "}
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
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (!gig) notFound();

  const { data: poster } = await supabase
    .from("profiles")
    .select("name,college,rating_avg,rating_count,gigs_done")
    .eq("clerk_id", gig.poster_id)
    .maybeSingle();

  const clerkEnabled = !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  let isOwner = false;
  if (clerkEnabled) {
    try {
      const { userId } = await auth();
      isOwner = !!userId && userId === gig.poster_id;
    } catch {
      isOwner = false;
    }
  }

  const rating =
    poster?.rating_avg != null ? Number(poster.rating_avg).toFixed(1) : null;

  return (
    <>
      <Header />
      <main className="font-inter mx-auto max-w-3xl px-4 pt-8 pb-12">
        <Link href="/gigs" className="text-sm font-bold hover:underline">
          ← All gigs
        </Link>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="rounded-full border-2 border-black bg-kaarya-yellow px-3 py-1 text-xs font-bold uppercase">
            {gig.category}
          </span>
          <span className="rounded-full border-2 border-black bg-white px-3 py-1 text-xs font-bold uppercase">
            {gig.status}
          </span>
        </div>
        <h1 className="mt-3 text-4xl font-black">{gig.title}</h1>

        <div className="brutal-card mt-6 grid gap-4 p-6 sm:grid-cols-3">
          <div>
            <p className="text-sm font-bold uppercase">Budget</p>
            <p className="text-2xl font-black">₹{gig.budget}</p>
          </div>
          <div>
            <p className="text-sm font-bold uppercase">Deadline</p>
            <p className="text-2xl font-black">{formatDate(gig.deadline)}</p>
          </div>
          <div>
            <p className="text-sm font-bold uppercase">Applicants</p>
            <p className="text-2xl font-black">{gig.applications_count ?? 0}</p>
          </div>
        </div>

        {Array.isArray(gig.photos) && gig.photos.length > 0 && (
          <div className="mt-4 flex flex-col gap-3">
            {/* plain img: public Storage URLs */}
            <img
              src={gig.photos[0]}
              alt={gig.title}
              referrerPolicy="no-referrer"
              className="h-80 w-full border-2 border-black object-cover"
            />
            {gig.photos.length > 1 && (
              <div className="grid grid-cols-3 gap-3">
                {gig.photos.slice(1).map((url: string) => (
                  <img
                    key={url}
                    src={url}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="h-32 w-full border-2 border-black object-cover"
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {Array.isArray(gig.reference_links) && gig.reference_links.length > 0 && (
          <div className="brutal-card mt-4 p-6">
            <h2 className="text-xl font-black mb-2">Reference links</h2>
            <ul className="flex flex-col gap-1 font-medium">
              {gig.reference_links.map((url: string) => (
                <li key={url}>
                  <a href={url} target="_blank" rel="noopener noreferrer" className="font-bold underline break-all">
                    {url}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="brutal-card mt-4 p-6">
          <h2 className="text-xl font-black mb-2">About this gig</h2>
          <p className="whitespace-pre-wrap font-medium">{gig.description}</p>
          {Array.isArray(gig.skills) && gig.skills.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-1">
              {gig.skills.map((s: string) => (
                <span
                  key={s}
                  className="rounded-full border border-black bg-white px-2 py-0.5 text-[11px] font-bold"
                >
                  {s}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="brutal-card mt-4 p-6">
          <h2 className="text-xl font-black mb-1">Posted by</h2>
          <p className="font-medium">
            <Link href={`/talent/${gig.poster_id}`} className="font-bold underline">
              {poster?.name || "A student"}
            </Link>
            {poster?.college ? ` · ${poster.college}` : ""}
            {rating
              ? ` · ★ ${rating} (${poster?.rating_count ?? 0} reviews, ${poster?.gigs_done ?? 0} gigs done)`
              : ""}
          </p>
        </div>

        {isOwner ? (
          <p className="mt-6 font-bold">This is your gig.</p>
        ) : gig.status === "open" ? (
          <Link
            href={`/gigs/${gig.id}/apply`}
            className="brutal-btn mt-6 inline-block rounded-xl bg-black px-6 py-3 font-bold text-white"
          >
            Apply now
          </Link>
        ) : (
          <p className="mt-6 font-bold">Applications closed — gig is {gig.status}.</p>
        )}
      </main>
    </>
  );
}

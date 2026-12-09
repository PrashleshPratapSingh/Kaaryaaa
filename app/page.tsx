import Link from "next/link";
import { Header } from "@/components/Header";

const categories = [
  { name: "Design", desc: "Logos, posters, decks, UI", price: "from ₹500" },
  { name: "Video", desc: "Reels, edits, fest aftermovies", price: "from ₹800" },
  { name: "Code", desc: "Landing pages, bots, fixes", price: "from ₹1,000" },
  { name: "Content", desc: "Blogs, captions, scripts", price: "from ₹500" },
];

export default function Home() {
  return (
    <main>
      <Header />
      <section className="mx-auto max-w-6xl px-4 pt-10">
        <div className="brutal-card p-8 md:p-12">
          <p className="inline-block rounded-full border-2 border-black bg-black px-4 py-1 text-xs font-bold uppercase tracking-widest text-white">
            For organisations only · v1
          </p>
          <h1 className="mt-4 text-5xl font-black leading-none md:text-7xl">
            Post a gig.
            <br />
            Students get it done.
          </h1>
          <p className="mt-4 max-w-2xl text-lg font-medium">
            KaarYA is the student-only gig marketplace. Clubs, fests,
            startups and SMEs post micro-gigs — verified students deliver.
            Escrow, reviews and portfolio proof built in.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/org/post-gig"
              className="brutal-btn rounded-xl bg-black px-6 py-3 font-bold text-white"
            >
              Post a gig
            </Link>
            <Link
              href="/browse"
              className="brutal-btn rounded-xl bg-white px-6 py-3 font-bold"
            >
              Browse talent
            </Link>
            <Link
              href="/org"
              className="brutal-btn rounded-xl bg-[#F5F3E8] px-6 py-3 font-bold"
            >
              Org dashboard
            </Link>
          </div>
          <div className="mt-6 flex flex-wrap gap-2 text-sm font-bold">
            <span className="rounded-full border-2 border-black bg-[#FFE500] px-3 py-1">
              Escrow by Razorpay
            </span>
            <span className="rounded-full border-2 border-black bg-white px-3 py-1">
              Verified students
            </span>
            <span className="rounded-full border-2 border-black bg-white px-3 py-1">
              ₹500–₹5,000 avg gig
            </span>
          </div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-4">
          {categories.map((c) => (
            <div key={c.name} className="brutal-card p-5">
              <h3 className="text-2xl font-black">{c.name}</h3>
              <p className="mt-1 font-medium">{c.desc}</p>
              <p className="mt-3 inline-block rounded-full border-2 border-black bg-[#FFE500] px-3 py-1 text-sm font-bold">
                {c.price}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <div className="brutal-card p-6">
            <h4 className="text-xl font-black">1. Post in 2 min</h4>
            <p className="mt-2 font-medium">
              Title, budget, deadline, files. Same 6-step flow as the mobile
              app, simplified for web.
            </p>
          </div>
          <div className="brutal-card p-6">
            <h4 className="text-xl font-black">2. Get proposals in 48h</h4>
            <p className="mt-2 font-medium">
              Only ID/college-verified students can apply. Compare bids,
              portfolios, ratings.
            </p>
          </div>
          <div className="brutal-card p-6">
            <h4 className="text-xl font-black">3. Pay on approval</h4>
            <p className="mt-2 font-medium">
              Money held in escrow, released when you approve. Auto-release
              after 7 days.
            </p>
          </div>
        </div>

        <footer className="py-10 text-center text-sm font-bold">
          Built with 💛 for Indian student orgs · KaarYA web v1
        </footer>
      </section>
    </main>
  );
}

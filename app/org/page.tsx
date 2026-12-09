import { Header } from "@/components/Header";
import Link from "next/link";

const demoGigs = [
  {
    id: "1",
    title: "Fest poster pack — 5 creatives",
    budget: "₹1,500",
    deadline: "3 days",
    applicants: 7,
    status: "Open",
  },
  {
    id: "2",
    title: "Landing page for D2C launch",
    budget: "₹4,000",
    deadline: "7 days",
    applicants: 12,
    status: "In review",
  },
];

export default function OrgDashboard() {
  return (
    <main>
      <Header />
      <section className="mx-auto max-w-6xl px-4 pt-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-4xl font-black">Org dashboard</h1>
            <p className="mt-1 font-medium">
              Post gigs, review students, release payments. No app needed.
            </p>
          </div>
          <Link
            href="/org/post-gig"
            className="brutal-btn rounded-xl bg-black px-5 py-3 font-bold text-white"
          >
            + New gig
          </Link>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <div className="brutal-card p-5">
            <p className="text-sm font-bold uppercase">Active gigs</p>
            <p className="text-4xl font-black">2</p>
          </div>
          <div className="brutal-card p-5">
            <p className="text-sm font-bold uppercase">In escrow</p>
            <p className="text-4xl font-black">₹5,500</p>
          </div>
          <div className="brutal-card p-5">
            <p className="text-sm font-bold uppercase">Completed</p>
            <p className="text-4xl font-black">0</p>
          </div>
        </div>

        <div className="mt-6 space-y-4">
          {demoGigs.map((g) => (
            <div key={g.id} className="brutal-card flex flex-wrap items-center justify-between gap-3 p-5">
              <div>
                <h3 className="text-xl font-black">{g.title}</h3>
                <p className="mt-1 font-medium">
                  {g.budget} · {g.deadline} · {g.applicants} applicants ·{" "}
                  {g.status}
                </p>
              </div>
              <div className="flex gap-2">
                <button className="brutal-btn rounded-xl bg-white px-4 py-2 font-bold">
                  View applicants
                </button>
                <button className="brutal-btn rounded-xl bg-[#FFE500] px-4 py-2 font-bold">
                  Manage
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="brutal-card mt-6 bg-[#F5F3E8] p-5">
          <p className="font-bold">
            Next: connect Clerk + Supabase. Replace demoGigs with
            `gigs where org_id = current org`. Add Razorpay escrow actions
            here.
          </p>
        </div>
      </section>
    </main>
  );
}

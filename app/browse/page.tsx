import { Header } from "@/components/Header";

const students = [
  { name: "Aarav · NID", skill: "Poster + branding", rating: "4.9 (12 gigs)", price: "from ₹800" },
  { name: "Diya · IIT-B", skill: "Next.js + landing pages", rating: "5.0 (8 gigs)", price: "from ₹2,000" },
  { name: "Kabir · DU", skill: "Reels + edits", rating: "4.8 (21 gigs)", price: "from ₹600" },
];

export default function Browse() {
  return (
    <main>
      <Header />
      <section className="mx-auto max-w-6xl px-4 pt-8">
        <h1 className="text-4xl font-black">Browse verified students</h1>
        <p className="mt-1 font-medium">
          Web v1 shows curated talent. Full search/filter + Supabase query comes next.
        </p>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {students.map((s) => (
            <div key={s.name} className="brutal-card p-5">
              <h3 className="text-xl font-black">{s.name}</h3>
              <p className="mt-1 font-medium">{s.skill}</p>
              <p className="mt-1 text-sm font-bold">{s.rating}</p>
              <p className="mt-3 inline-block rounded-full border-2 border-black bg-[#FFE500] px-3 py-1 text-sm font-bold">
                {s.price}
              </p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}

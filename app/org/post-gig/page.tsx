"use client";

import { useState } from "react";
import { Header } from "@/components/Header";
import { Button } from "@/components/Button";

const categories = ["Design", "Development", "Content", "Video", "Marketing"];

export default function PostGigPage() {
  const [category, setCategory] = useState("Design");
  const [title, setTitle] = useState("");
  const [budget, setBudget] = useState("1500");
  const [deadline, setDeadline] = useState("");

  return (
    <main>
      <Header />
      <section className="mx-auto max-w-3xl px-4 pt-8 pb-12">
        <p className="inline-block rounded-full border-2 border-black bg-black px-3 py-1 text-xs font-bold uppercase text-white">
          Step 1 of 1 · Web MVP
        </p>
        <h1 className="mt-3 text-4xl font-black">Post a gig</h1>
        <p className="mt-1 font-medium">
          Mobile app has 6 steps. Web v1 collapses to one fast form for orgs.
        </p>

        <div className="brutal-card mt-6 space-y-5 p-6">
          <div>
            <label className="font-black">Category</label>
            <div className="mt-2 flex flex-wrap gap-2">
              {categories.map((c) => (
                <button
                  key={c}
                  onClick={() => setCategory(c)}
                  className={`rounded-full border-2 border-black px-4 py-2 font-bold ${
                    category === c ? "bg-black text-white" : "bg-white"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="font-black">Title</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Fest poster pack — 5 creatives"
              className="brutal-input mt-2 w-full px-4 py-3 font-medium outline-none"
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="font-black">Budget (₹)</label>
              <input
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                inputMode="numeric"
                className="brutal-input mt-2 w-full px-4 py-3 font-medium outline-none"
              />
              <p className="mt-1 text-sm font-medium">
                Suggested: ₹500–₹5,000. 12% platform fee on release.
              </p>
            </div>
            <div>
              <label className="font-black">Deadline</label>
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="brutal-input mt-2 w-full px-4 py-3 font-medium outline-none"
              />
            </div>
          </div>

          <div>
            <label className="font-black">Description</label>
            <textarea
              rows={5}
              placeholder="Deliverables, size, style refs, drive links…"
              className="brutal-input mt-2 w-full px-4 py-3 font-medium outline-none"
            />
          </div>

          <Button
            onClick={() => alert(`Gig draft: ${title || "Untitled"} · ${category} · ₹${budget}`)}
          >
            Publish gig
          </Button>
          <p className="text-sm font-medium">
            Backend TODO: POST to Supabase `gigs` with `org_id`. Then create
            Razorpay order on accept, not on post.
          </p>
        </div>
      </section>
    </main>
  );
}

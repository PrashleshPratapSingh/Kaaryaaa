"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

function errText(data: unknown, fallback: string): string {
  const e = (data as { error?: unknown })?.error;
  if (typeof e === "string" && e) return e;
  if (e && typeof e === "object") {
    const flat = e as {
      formErrors?: string[];
      fieldErrors?: Record<string, string[] | undefined>;
    };
    const msgs = [
      ...(flat.formErrors ?? []),
      ...Object.values(flat.fieldErrors ?? {}).flatMap((v) => v ?? []),
    ];
    if (msgs.length) return msgs.join("; ");
  }
  return fallback;
}

export function ReviewForm({ gigId, label }: { gigId: string; label: string }) {
  const router = useRouter();
  const [stars, setStars] = useState("5");
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMsg("");
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gig_id: gigId,
          stars: Number(stars),
          comment: comment.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(errText(data, "Review failed"));
      setDone(true);
      router.refresh();
    } catch (err: unknown) {
      setMsg(err instanceof Error ? err.message : "Failed");
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return <p className="mt-2 font-bold">Review posted.</p>;
  }

  return (
    <form onSubmit={submit} className="mt-3 flex flex-col gap-2">
      <label className="font-black" htmlFor={`stars-${gigId}`}>
        {label}
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <select
          id={`stars-${gigId}`}
          value={stars}
          onChange={(e) => setStars(e.target.value)}
          className="brutal-input px-3 py-2 font-bold outline-none"
          aria-label="Stars"
        >
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={n}>
              {n} ★
            </option>
          ))}
        </select>
        <input
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Comment (optional)"
          aria-label="Review comment"
          className="brutal-input flex-1 px-4 py-2 font-medium outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="brutal-btn rounded-xl bg-black px-4 py-2 font-bold text-white disabled:opacity-50"
        >
          {loading ? "…" : "Post review"}
        </button>
      </div>
      {msg && <p className="font-bold text-red-600">{msg}</p>}
    </form>
  );
}

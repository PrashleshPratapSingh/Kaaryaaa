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

export function RevisionForm({ gigId }: { gigId: string }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!note.trim()) {
      setMsg("Tell the doer what needs to change");
      return;
    }
    setLoading(true);
    setMsg("");
    try {
      const res = await fetch(`/api/gigs/${gigId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "request-revision", note: note.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(errText(data, "Revision request failed"));
      setDone(true);
      router.refresh();
    } catch (err: unknown) {
      setMsg(err instanceof Error ? err.message : "Failed");
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return <p className="mt-3 font-bold">Revision requested — the doer can resubmit from their dashboard.</p>;
  }

  return (
    <form onSubmit={submit} className="mt-3 flex flex-col gap-2">
      <label htmlFor={`revision-${gigId}`} className="font-black">
        Request a revision
      </label>
      <textarea
        id={`revision-${gigId}`}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        rows={3}
        placeholder="What needs to change before you approve?"
        className="brutal-input w-full px-4 py-2 font-medium outline-none"
      />
      {msg && <p className="font-bold text-red-600">{msg}</p>}
      <button
        type="submit"
        disabled={loading}
        className="brutal-btn self-start rounded-xl bg-white px-4 py-2 font-bold disabled:opacity-50"
      >
        {loading ? "Sending…" : "Request changes"}
      </button>
    </form>
  );
}

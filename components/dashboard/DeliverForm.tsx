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

export function DeliverForm({
  gigId,
  resubmit = false,
}: {
  gigId: string;
  resubmit?: boolean;
}) {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim()) {
      setMsg("Deliverable URL required");
      return;
    }
    setLoading(true);
    setMsg("");
    try {
      const res = await fetch(`/api/gigs/${gigId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "deliver",
          deliverable_url: url.trim(),
          note: note.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(errText(data, "Delivery failed"));
      setDone(true);
      router.refresh();
    } catch (err: unknown) {
      setMsg(err instanceof Error ? err.message : "Failed");
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return <p className="font-bold">Delivered — waiting for poster approval.</p>;
  }

  return (
    <form onSubmit={submit} className="mt-3 flex flex-col gap-2">
      <input
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        placeholder="Deliverable URL (Drive / Behance / GitHub…)"
        aria-label="Deliverable URL"
        className="brutal-input w-full px-4 py-2 font-medium outline-none"
      />
      <input
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Delivery note (optional)"
        aria-label="Delivery note"
        className="brutal-input w-full px-4 py-2 font-medium outline-none"
      />
      {msg && <p className="font-bold text-red-600">{msg}</p>}
      <button
        type="submit"
        disabled={loading}
        className="brutal-btn self-start rounded-xl bg-black px-4 py-2 font-bold text-white disabled:opacity-50"
      >
        {loading ? "Sending…" : resubmit ? "Resubmit work" : "Submit work"}
      </button>
    </form>
  );
}

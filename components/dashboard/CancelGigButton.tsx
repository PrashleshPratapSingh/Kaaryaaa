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

export function CancelGigButton({ gigId }: { gigId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");

  async function cancel() {
    if (!window.confirm("Cancel this gig? This cannot be undone.")) return;
    setLoading(true);
    setMsg("");
    try {
      const res = await fetch(`/api/gigs/${gigId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(errText(data, "Cancel failed"));
      router.refresh();
    } catch (e: unknown) {
      setMsg(e instanceof Error ? e.message : "Failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <span className="inline-flex flex-col gap-1">
      <button
        type="button"
        onClick={cancel}
        disabled={loading}
        className="brutal-btn rounded-xl bg-white px-4 py-2 font-bold disabled:opacity-50"
      >
        {loading ? "…" : "Cancel gig"}
      </button>
      {msg && <span className="text-sm font-bold text-red-600">{msg}</span>}
    </span>
  );
}

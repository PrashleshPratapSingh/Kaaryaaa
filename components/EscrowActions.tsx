"use client";

import { useState } from "react";

// Brutalist escrow buttons for dashboard. Poster funds on accept, releases on approve.
export function EscrowActions({
  gigId,
  applicationId,
  orderId,
  orderStatus,
}: {
  gigId: string;
  applicationId?: string;
  orderId?: string;
  orderStatus?: string;
}) {
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");

  async function fund() {
    setLoading(true);
    setMsg("");
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gig_id: gigId, application_id: applicationId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Fund failed");
      setMsg(`Funded ₹${data.order.amount} (fee ₹${data.order.fee}). Order ${data.order.id.slice(0, 8)}.`);
    } catch (e: unknown) {
      setMsg(e instanceof Error ? e.message : "Failed");
    } finally {
      setLoading(false);
    }
  }

  async function release() {
    if (!orderId) return;
    setLoading(true);
    setMsg("");
    try {
      const res = await fetch(`/api/orders/${orderId}/release`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Release failed");
      setMsg(`Released. Doer gets ₹${data.order.payout}.`);
    } catch (e: unknown) {
      setMsg(e instanceof Error ? e.message : "Failed");
    } finally {
      setLoading(false);
    }
  }

  async function refund() {
    if (!orderId) return;
    setLoading(true);
    setMsg("");
    try {
      const res = await fetch(`/api/orders/${orderId}/refund`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Refund failed");
      setMsg("Refunded. Gig reopened.");
    } catch (e: unknown) {
      setMsg(e instanceof Error ? e.message : "Failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {!orderId && applicationId && (
        <button
          disabled={loading}
          onClick={fund}
          className="brutal-btn rounded-xl bg-black px-4 py-2 font-bold text-white disabled:opacity-50"
        >
          {loading ? "…" : "Accept + Fund escrow"}
        </button>
      )}
      {orderStatus === "funded" && (
        <>
          <button
            disabled={loading}
            onClick={release}
            className="brutal-btn rounded-xl bg-[#FFE500] px-4 py-2 font-bold disabled:opacity-50"
          >
            Approve + Release
          </button>
          <button
            disabled={loading}
            onClick={refund}
            className="brutal-btn rounded-xl bg-white px-4 py-2 font-bold disabled:opacity-50"
          >
            Refund
          </button>
        </>
      )}
      {msg && <p className="w-full text-sm font-bold">{msg}</p>}
      {orderStatus && <p className="text-xs font-bold uppercase">Escrow: {orderStatus}</p>}
    </div>
  );
}

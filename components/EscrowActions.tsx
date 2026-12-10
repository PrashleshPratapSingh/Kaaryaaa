"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

// Brutalist escrow buttons for dashboard. Poster funds on accept (Razorpay
// Checkout), releases on approve after delivery. Server webhook is the
// source of truth for funded state; checkout callbacks here are advisory.

type RazorpayInstance = {
  open: () => void;
  on: (event: string, cb: (resp: unknown) => void) => void;
};
type RazorpayCtor = new (options: Record<string, unknown>) => RazorpayInstance;

let razorpayPromise: Promise<boolean> | null = null;

function loadRazorpay(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  const w = window as unknown as { Razorpay?: RazorpayCtor };
  if (w.Razorpay) return Promise.resolve(true);
  if (!razorpayPromise) {
    razorpayPromise = new Promise((resolve) => {
      const script = document.createElement("script");
      script.id = "razorpay-checkout";
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  }
  return razorpayPromise;
}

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

export function EscrowActions({
  gigId,
  applicationId,
  orderId,
  orderStatus,
  gigStatus,
  onSuccess,
}: {
  gigId: string;
  applicationId?: string;
  orderId?: string;
  orderStatus?: string;
  gigStatus?: string;
  onSuccess?: () => void;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");

  async function fund() {
    if (!applicationId) {
      setMsg("Missing application");
      return;
    }
    setLoading(true);
    setMsg("");
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gig_id: gigId, application_id: applicationId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(errText(data, "Fund failed"));

      const { order, razorpayOrderId, keyId } = data;
      if (!razorpayOrderId || !keyId) throw new Error("Checkout unavailable");
      const loaded = await loadRazorpay();
      const RazorpayCtor = (window as unknown as { Razorpay?: RazorpayCtor }).Razorpay;
      if (!loaded || !RazorpayCtor) throw new Error("Checkout failed to load");

      const rzr = new RazorpayCtor({
        key: keyId,
        amount: order.amount * 100,
        currency: "INR",
        name: "KaarYA",
        description: "Escrow for gig",
        order_id: razorpayOrderId,
        handler: () => {
          setMsg("Payment received — confirming escrow…");
          onSuccess?.();
          router.refresh();
        },
        modal: {
          ondismiss: () => setMsg("Checkout closed — escrow not funded yet."),
        },
      });
      rzr.on("payment.failed", () => setMsg("Payment failed. Try again."));
      rzr.open();
      setMsg(`Checkout opened for ₹${order.amount} (fee ₹${order.fee} on release).`);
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
      if (!res.ok) throw new Error(errText(data, "Release failed"));
      setMsg(`Released. Doer gets ₹${data.order?.payout ?? ""}.`);
      onSuccess?.();
      router.refresh();
    } catch (e: unknown) {
      setMsg(e instanceof Error ? e.message : "Failed");
    } finally {
      setLoading(false);
    }
  }

  async function refund(action: "reopen" | "cancel") {
    if (!orderId) return;
    setLoading(true);
    setMsg("");
    try {
      const res = await fetch(`/api/orders/${orderId}/refund`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(errText(data, "Refund failed"));
      setMsg(action === "cancel" ? "Escrow cancelled." : "Refunded. Gig reopened.");
      onSuccess?.();
      router.refresh();
    } catch (e: unknown) {
      setMsg(e instanceof Error ? e.message : "Failed");
    } finally {
      setLoading(false);
    }
  }

  const canRelease = orderStatus === "funded" && gigStatus === "delivered";
  const canRefund =
    orderStatus === "funded" &&
    !!gigStatus &&
    ["open", "in_progress", "escrow_funded"].includes(gigStatus);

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
      {orderStatus === "created" && (
        <button
          disabled={loading}
          onClick={() => refund("cancel")}
          className="brutal-btn rounded-xl bg-white px-4 py-2 font-bold disabled:opacity-50"
        >
          Cancel unpaid escrow
        </button>
      )}
      {(canRelease || canRefund) && (
        <>
          {canRelease && (
            <button
              disabled={loading}
              onClick={release}
              className="brutal-btn rounded-xl bg-[#FFE500] px-4 py-2 font-bold disabled:opacity-50"
            >
              Approve + Release
            </button>
          )}
          {canRefund && (
            <button
              disabled={loading}
              onClick={() => refund("reopen")}
              className="brutal-btn rounded-xl bg-white px-4 py-2 font-bold disabled:opacity-50"
            >
              Refund + reopen
            </button>
          )}
        </>
      )}
      {msg && <p className="w-full text-sm font-bold">{msg}</p>}
      {orderStatus && <p className="text-xs font-bold uppercase">Escrow: {orderStatus}</p>}
    </div>
  );
}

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

export function WalletForm({ balance }: { balance: number }) {
  const router = useRouter();
  const [amount, setAmount] = useState("");
  const [upi, setUpi] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMsg("");
    try {
      const res = await fetch("/api/withdrawals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: Number(amount), upi_id: upi.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(errText(data, "Withdrawal failed"));
      setDone(true);
      router.refresh();
    } catch (err: unknown) {
      setMsg(err instanceof Error ? err.message : "Failed");
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <p className="font-bold">
        Withdrawal requested — ops pays to your UPI within 1–2 working days.
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="mt-4 flex flex-col gap-2 border-t-2 border-black pt-4">
      <p className="font-black uppercase text-sm">Withdraw to UPI</p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          inputMode="numeric"
          placeholder="Amount (₹, min 100)"
          aria-label="Withdrawal amount"
          className="brutal-input flex-1 px-4 py-2 font-medium outline-none"
        />
        <input
          value={upi}
          onChange={(e) => setUpi(e.target.value)}
          placeholder="yourname@okhdfcbank"
          aria-label="UPI id"
          className="brutal-input flex-1 px-4 py-2 font-medium outline-none"
        />
        <button
          type="submit"
          disabled={loading || balance < 100}
          className="brutal-btn rounded-xl bg-black px-4 py-2 font-bold text-white disabled:opacity-50"
        >
          {loading ? "…" : "Request withdrawal"}
        </button>
      </div>
      {balance < 100 && (
        <p className="text-sm font-medium">Minimum withdrawal is ₹100.</p>
      )}
      {msg && <p className="font-bold text-red-600">{msg}</p>}
    </form>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Draft = { message: string; bid: string; days: string };

function draftKey(gigId: string) {
  return `kaarya:draft:apply:${gigId}`;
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

export function ApplyForm({
  gigId,
  gigOpen,
  defaultBid,
  authed,
  clerkEnabled,
  isOwner,
}: {
  gigId: string;
  gigOpen: boolean;
  defaultBid: number;
  authed: boolean;
  clerkEnabled: boolean;
  isOwner: boolean;
}) {
  const applyPath = `/gigs/${gigId}/apply`;
  const empty: Draft = { message: "", bid: String(defaultBid), days: "3" };
  const [draft, setDraft] = useState<Draft>(empty);
  const [loaded, setLoaded] = useState(false);
  const [restored, setRestored] = useState(false);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");
  const [sent, setSent] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(draftKey(gigId));
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<Draft>;
        setDraft({ ...empty, ...parsed });
        setRestored(true);
      }
    } catch {
      // start empty
    }
    setLoaded(true);
    // empty is derived from defaultBid (stable prop); load once per gig
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gigId]);

  useEffect(() => {
    if (!loaded || sent) return;
    try {
      window.localStorage.setItem(draftKey(gigId), JSON.stringify(draft));
    } catch {
      // ignore
    }
  }, [draft, loaded, sent, gigId]);

  function saveDraftNow() {
    try {
      window.localStorage.setItem(draftKey(gigId), JSON.stringify(draft));
    } catch {
      // ignore
    }
  }

  async function submit() {
    if (clerkEnabled && !authed) {
      saveDraftNow();
      window.location.assign(`/sign-up?next=${encodeURIComponent(applyPath)}`);
      return;
    }
    setLoading(true);
    setMsg("");
    try {
      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gig_id: gigId,
          message: draft.message,
          bid: Number(draft.bid),
          days: Number(draft.days),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 201) {
        try {
          window.localStorage.removeItem(draftKey(gigId));
        } catch {
          // ignore
        }
        setSent(true);
        return;
      }
      if (res.status === 403 && errText(data, "").startsWith("Complete profile")) {
        saveDraftNow();
        window.location.assign(`/onboarding?next=${encodeURIComponent(applyPath)}`);
        return;
      }
      if (res.status === 401 && clerkEnabled) {
        saveDraftNow();
        window.location.assign(`/sign-up?next=${encodeURIComponent(applyPath)}`);
        return;
      }
      throw new Error(errText(data, "Could not send application"));
    } catch (e: unknown) {
      setMsg(e instanceof Error ? e.message : "Failed");
    } finally {
      setLoading(false);
    }
  }

  if (isOwner) {
    return (
      <div className="brutal-card mt-6 p-6 text-center">
        <p className="font-bold">This is your gig — you can&apos;t apply to it.</p>
      </div>
    );
  }
  if (!gigOpen) {
    return (
      <div className="brutal-card mt-6 p-6 text-center">
        <p className="font-bold">Applications are closed for this gig.</p>
      </div>
    );
  }
  if (sent) {
    return (
      <div className="brutal-card mt-6 p-6 text-center">
        <h2 className="text-2xl font-black mb-2">Application sent</h2>
        <p className="font-medium mb-6">
          The poster will review bids and fund escrow on accept.
        </p>
        <Link
          href="/gigs"
          className="brutal-btn inline-block rounded-xl bg-black px-6 py-3 font-bold text-white"
        >
          Browse more gigs
        </Link>
      </div>
    );
  }

  return (
    <div className="brutal-card mt-6 space-y-5 p-6">
      {restored && <p className="text-sm font-bold">Draft restored from this browser.</p>}
      <div>
        <label htmlFor="apply-message" className="font-black">
          Proposal
        </label>
        <textarea
          id="apply-message"
          rows={5}
          value={draft.message}
          onChange={(e) => setDraft((d) => ({ ...d, message: e.target.value }))}
          placeholder="Why you, your approach, relevant past work…"
          className="brutal-input mt-2 w-full px-4 py-3 font-medium outline-none"
        />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="apply-bid" className="font-black">
            Your bid (₹)
          </label>
          <input
            id="apply-bid"
            value={draft.bid}
            onChange={(e) => setDraft((d) => ({ ...d, bid: e.target.value }))}
            inputMode="numeric"
            className="brutal-input mt-2 w-full px-4 py-3 font-medium outline-none"
          />
          <p className="mt-1 text-sm font-medium">Poster funds this amount in escrow on accept.</p>
        </div>
        <div>
          <label htmlFor="apply-days" className="font-black">
            Days to deliver
          </label>
          <input
            id="apply-days"
            value={draft.days}
            onChange={(e) => setDraft((d) => ({ ...d, days: e.target.value }))}
            inputMode="numeric"
            className="brutal-input mt-2 w-full px-4 py-3 font-medium outline-none"
          />
        </div>
      </div>
      {msg && <p className="font-bold text-red-600">{msg}</p>}
      <button
        type="button"
        onClick={submit}
        disabled={loading}
        className="brutal-btn rounded-xl bg-black px-6 py-3 font-bold text-white disabled:opacity-50"
      >
        {loading
          ? "Sending…"
          : clerkEnabled && !authed
            ? "Save draft + create account"
            : "Send application"}
      </button>
      <p className="text-sm font-medium">
        Draft saves in this browser. Account creation happens at send.
      </p>
    </div>
  );
}

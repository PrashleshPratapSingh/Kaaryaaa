"use client";

import { useUser } from "@clerk/nextjs";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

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

export function OnboardingForm({ nextPath = "/" }: { nextPath?: string }) {
  const { isLoaded, user } = useUser();
  const router = useRouter();
  const [college, setCollege] = useState("");
  const [skills, setSkills] = useState("");
  const [bio, setBio] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/profiles/me");
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled) return;
        const p = data.profile;
        if (p) {
          setCollege(p.college ?? "");
          setSkills((p.skills ?? []).join(", "));
          setBio(p.bio ?? "");
        }
      } catch {
        // prefill is best-effort; empty form is fine
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const skillsArr = skills
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10);
    if (!college.trim()) {
      setMsg("College is required");
      return;
    }
    if (!skillsArr.length) {
      setMsg("Add at least one skill");
      return;
    }
    setLoading(true);
    setMsg("");
    try {
      const res = await fetch("/api/profiles/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ college: college.trim(), skills: skillsArr, bio: bio.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(errText(data, "Could not save profile"));
      router.push(nextPath);
      router.refresh();
    } catch (err: unknown) {
      setMsg(err instanceof Error ? err.message : "Failed");
    } finally {
      setLoading(false);
    }
  }

  if (!isLoaded) {
    return <p className="font-bold">Loading…</p>;
  }
  if (!user) {
    return (
      <div className="brutal-card p-8 text-center">
        <p className="font-bold mb-4">Please sign in to continue.</p>
        <Link
          href="/sign-in?next=/onboarding"
          className="brutal-btn inline-block rounded-xl bg-black px-6 py-3 font-bold text-white"
        >
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="brutal-card p-6 md:p-8 flex flex-col gap-4">
      <div>
        <label htmlFor="college" className="font-black uppercase text-sm">
          College
        </label>
        <input
          id="college"
          value={college}
          onChange={(e) => setCollege(e.target.value)}
          placeholder="e.g. IIT Bombay"
          className="brutal-input w-full px-4 py-3 mt-1 font-medium"
          required
        />
      </div>
      <div>
        <label htmlFor="skills" className="font-black uppercase text-sm">
          Skills (comma separated)
        </label>
        <input
          id="skills"
          value={skills}
          onChange={(e) => setSkills(e.target.value)}
          placeholder="Design, Video editing, React"
          className="brutal-input w-full px-4 py-3 mt-1 font-medium"
          required
        />
      </div>
      <div>
        <label htmlFor="bio" className="font-black uppercase text-sm">
          Bio (optional)
        </label>
        <textarea
          id="bio"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          placeholder="One or two lines about your work"
          className="brutal-input w-full px-4 py-3 mt-1 font-medium"
          rows={3}
        />
      </div>
      {msg && <p className="font-bold text-red-600">{msg}</p>}
      <button
        type="submit"
        disabled={loading}
        className="brutal-btn rounded-xl bg-black px-6 py-3 font-bold text-white disabled:opacity-50"
      >
        {loading ? "Saving…" : "Save profile"}
      </button>
    </form>
  );
}

"use client";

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

export function ProfileForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [college, setCollege] = useState("");
  const [skills, setSkills] = useState("");
  const [bio, setBio] = useState("");
  const [portfolio, setPortfolio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState("");
  const [ok, setOk] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/profiles/me");
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled) return;
        const p = data.profile;
        if (!p) return;
        setName(p.name ?? "");
        setCollege(p.college ?? "");
        setSkills((p.skills ?? []).join(", "));
        setBio(p.bio ?? "");
        setPortfolio((p.portfolio_links ?? []).join("\n"));
        setAvatarUrl(p.avatar_url ?? "");
      } catch {
        // prefill is best-effort
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function onAvatarFile(file: File | null) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setMsg("Please choose an image file");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setMsg("Image must be 5MB or smaller");
      return;
    }
    setUploading(true);
    setMsg("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/uploads/avatar", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(errText(data, "Photo upload failed"));
      setAvatarUrl(data.url as string);
      setOk(false);
    } catch (err: unknown) {
      setMsg(err instanceof Error ? err.message : "Failed");
    } finally {
      setUploading(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMsg("");
    setOk(false);
    try {
      const res = await fetch("/api/profiles/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          college: college.trim(),
          skills: skills.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 10),
          bio: bio.trim(),
          portfolio_links: portfolio.split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 10),
          avatar_url: avatarUrl.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(errText(data, "Could not save profile"));
      setOk(true);
      router.refresh();
    } catch (err: unknown) {
      setMsg(err instanceof Error ? err.message : "Failed");
    } finally {
      setLoading(false);
    }
  }

  const inputClass = "brutal-input mt-1 w-full px-4 py-3 font-medium outline-none";
  const labelClass = "font-black uppercase text-sm";

  return (
    <form onSubmit={submit} className="brutal-card flex flex-col gap-4 p-6 md:p-8">
      <div>
        <label htmlFor="profile-name" className={labelClass}>
          Display name
        </label>
        <input
          id="profile-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={inputClass}
          placeholder="Your name as students see it"
        />
      </div>
      <div>
        <label htmlFor="profile-college" className={labelClass}>
          College
        </label>
        <input
          id="profile-college"
          value={college}
          onChange={(e) => setCollege(e.target.value)}
          className={inputClass}
          placeholder="e.g. IIT Bombay"
        />
      </div>
      <div>
        <label htmlFor="profile-skills" className={labelClass}>
          Skills (comma separated)
        </label>
        <input
          id="profile-skills"
          value={skills}
          onChange={(e) => setSkills(e.target.value)}
          className={inputClass}
          placeholder="Design, Video editing, React"
        />
      </div>
      <div>
        <label htmlFor="profile-bio" className={labelClass}>
          About me
        </label>
        <textarea
          id="profile-bio"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          rows={4}
          placeholder="What do you do? Passed-out work, rates, availability…"
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor="profile-portfolio" className={labelClass}>
          Portfolio links (one per line)
        </label>
        <textarea
          id="profile-portfolio"
          value={portfolio}
          onChange={(e) => setPortfolio(e.target.value)}
          rows={3}
          placeholder={"https://behance.net/you\nhttps://your-work.example.com"}
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor="profile-avatar" className={labelClass}>
          Photo (upload, or paste URL below)
        </label>
        <input
          id="profile-avatar-file"
          type="file"
          accept="image/*"
          disabled={uploading}
          onChange={(e) => onAvatarFile(e.target.files?.[0] ?? null)}
          className="brutal-input mt-1 w-full px-4 py-3 font-medium outline-none"
        />
        {uploading && <p className="mt-1 text-sm font-bold">Uploading photo…</p>}
        <div className="mt-2 flex items-center gap-3">
          {avatarUrl.trim().startsWith("http") && (
            // plain img: uploaded Storage URL or user-supplied URL
            <img
              src={avatarUrl.trim()}
              alt=""
              className="h-12 w-12 shrink-0 rounded-full border-2 border-black object-cover"
            />
          )}
          <input
            id="profile-avatar"
            value={avatarUrl}
            onChange={(e) => setAvatarUrl(e.target.value)}
            placeholder="https://… avatar image"
            className="brutal-input flex-1 px-4 py-3 font-medium outline-none"
          />
        </div>
      </div>
      {msg && <p className="font-bold text-red-600">{msg}</p>}
      {ok && (
        <p className="font-bold">
          Profile saved — this is what students see on your talent card and
          gigs you interact with.
        </p>
      )}
      <button
        type="submit"
        disabled={loading || uploading}
        className="brutal-btn self-start rounded-xl bg-black px-6 py-3 font-bold text-white disabled:opacity-50"
      >
        {loading ? "Saving…" : "Save profile"}
      </button>
    </form>
  );
}

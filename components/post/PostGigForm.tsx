"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const DRAFT_KEY = "kaarya:draft:gig";
const MAX_PHOTOS = 4;
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

const categories = ["Design", "Development", "Content", "Video", "Marketing", "Other"];

type Draft = {
  category: string;
  title: string;
  budget: string;
  deadline: string;
  description: string;
  skills: string;
};

const emptyDraft: Draft = {
  category: "Design",
  title: "",
  budget: "1500",
  deadline: "",
  description: "",
  skills: "",
};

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

type PickedPhoto = { file: File; preview: string };

export function PostGigForm({
  authed,
  clerkEnabled,
}: {
  authed: boolean;
  clerkEnabled: boolean;
}) {
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [loaded, setLoaded] = useState(false);
  const [restored, setRestored] = useState(false);
  const [today, setToday] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");
  const [publishedTitle, setPublishedTitle] = useState("");
  const [photos, setPhotos] = useState<PickedPhoto[]>([]);
  const [photoConfirm, setPhotoConfirm] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setToday(new Date().toISOString().slice(0, 10));
    try {
      const raw = window.localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<Draft>;
        setDraft({ ...emptyDraft, ...parsed });
        setRestored(true);
      }
    } catch {
      // corrupted draft: start empty
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded || publishedTitle) return;
    try {
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
      // storage full/blocked: draft just won't persist
    }
  }, [draft, loaded, publishedTitle]);

  useEffect(() => {
    return () => {
      photos.forEach((p) => URL.revokeObjectURL(p.preview));
    };
    // revoke previews on unmount only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function set<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((d) => ({ ...d, [key]: value }));
  }

  function saveDraftNow() {
    try {
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
      // ignore
    }
  }

  function onFilesSelected(files: FileList | null) {
    if (!files?.length) return;
    const accepted: PickedPhoto[] = [];
    for (const file of Array.from(files)) {
      if (photos.length + accepted.length >= MAX_PHOTOS) {
        setMsg(`Maximum ${MAX_PHOTOS} photos`);
        break;
      }
      if (!file.type.startsWith("image/")) {
        setMsg(`“${file.name}” is not an image`);
        continue;
      }
      if (file.size > MAX_PHOTO_BYTES) {
        setMsg(`“${file.name}” is over 5MB`);
        continue;
      }
      accepted.push({ file, preview: URL.createObjectURL(file) });
    }
    if (accepted.length) {
      setPhotos((prev) => [...prev, ...accepted]);
      setPhotoConfirm(false);
      setMsg("");
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function removePhoto(index: number) {
    setPhotos((prev) => {
      const gone = prev[index];
      if (gone) URL.revokeObjectURL(gone.preview);
      return prev.filter((_, i) => i !== index);
    });
    setPhotoConfirm(false);
  }

  async function uploadPhotos(): Promise<string[]> {
    const urls: string[] = [];
    for (let i = 0; i < photos.length; i++) {
      setMsg(`Uploading photos… (${i + 1}/${photos.length})`);
      const fd = new FormData();
      fd.append("file", photos[i].file);
      const res = await fetch("/api/uploads/gig-photos", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(errText(data, "Photo upload failed"));
      urls.push(data.url as string);
    }
    return urls;
  }

  async function publish() {
    if (clerkEnabled && !authed) {
      if (photos.length > 0 && !photoConfirm) {
        setPhotoConfirm(true);
        setMsg(
          "Photos can't be saved in a draft — creating your account now will lose them. Click publish again to continue without photos."
        );
        return;
      }
      saveDraftNow();
      window.location.assign(`/sign-up?next=${encodeURIComponent("/post-gig")}`);
      return;
    }

    setLoading(true);
    setMsg("");
    try {
      // Profile preflight so signed-in-but-incomplete users redirect to
      // onboarding BEFORE any photo uploads happen.
      if (authed) {
        try {
          const meRes = await fetch("/api/profiles/me");
          if (meRes.ok) {
            const me = await meRes.json();
            const p = me.profile;
            const complete = !!(
              p &&
              typeof p.college === "string" &&
              p.college.trim() &&
              Array.isArray(p.skills) &&
              p.skills.some((s: string) => s.trim().length > 0)
            );
            if (!complete) {
              if (photos.length > 0 && !photoConfirm) {
                setPhotoConfirm(true);
                setMsg(
                  "Complete your profile first — selected photos won't carry over. Click publish again to continue."
                );
                return;
              }
              saveDraftNow();
              window.location.assign(`/onboarding?next=${encodeURIComponent("/post-gig")}`);
              return;
            }
          }
        } catch {
          // preflight is advisory; the POST below enforces the gate
        }
      }

      const photoUrls = photos.length ? await uploadPhotos() : [];

      const res = await fetch("/api/gigs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: draft.title,
          category: draft.category,
          budget: Number(draft.budget),
          deadline: draft.deadline,
          description: draft.description,
          skills: draft.skills.split(",").map((s) => s.trim()).filter(Boolean),
          photos: photoUrls,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 201) {
        try {
          window.localStorage.removeItem(DRAFT_KEY);
        } catch {
          // ignore
        }
        setPublishedTitle(draft.title || "Untitled");
        return;
      }
      if (res.status === 403 && errText(data, "").startsWith("Complete profile")) {
        saveDraftNow();
        window.location.assign(`/onboarding?next=${encodeURIComponent("/post-gig")}`);
        return;
      }
      if (res.status === 401 && clerkEnabled) {
        saveDraftNow();
        window.location.assign(`/sign-up?next=${encodeURIComponent("/post-gig")}`);
        return;
      }
      throw new Error(errText(data, "Publish failed"));
    } catch (e: unknown) {
      setMsg(e instanceof Error ? e.message : "Failed");
    } finally {
      setLoading(false);
    }
  }

  if (publishedTitle) {
    return (
      <div className="brutal-card mt-6 p-6 md:p-8 text-center">
        <h2 className="text-2xl font-black mb-2">Gig published</h2>
        <p className="font-medium mb-6">“{publishedTitle}” is now open for applications.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link
            href="/gigs"
            className="brutal-btn rounded-xl bg-black px-6 py-3 font-bold text-white"
          >
            Browse gigs
          </Link>
          <button
            type="button"
            onClick={() => {
              setPublishedTitle("");
              setDraft(emptyDraft);
              setPhotos([]);
            }}
            className="brutal-btn rounded-xl bg-white px-6 py-3 font-bold"
          >
            Post another
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="brutal-card mt-6 space-y-5 p-6">
      {restored && (
        <p className="text-sm font-bold">Draft restored from this browser.</p>
      )}

      <div>
        <label className="font-black">Category</label>
        <div className="mt-2 flex flex-wrap gap-2">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => set("category", c)}
              className={`rounded-full border-2 border-black px-4 py-2 font-bold ${
                draft.category === c ? "bg-black text-white" : "bg-white"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label htmlFor="gig-title" className="font-black">
          Title
        </label>
        <input
          id="gig-title"
          value={draft.title}
          onChange={(e) => set("title", e.target.value)}
          placeholder="e.g. Fest poster pack — 5 creatives"
          className="brutal-input mt-2 w-full px-4 py-3 font-medium outline-none"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="gig-budget" className="font-black">
            Budget (₹)
          </label>
          <input
            id="gig-budget"
            value={draft.budget}
            onChange={(e) => set("budget", e.target.value)}
            inputMode="numeric"
            className="brutal-input mt-2 w-full px-4 py-3 font-medium outline-none"
          />
          <p className="mt-1 text-sm font-medium">
            Suggested: ₹500–₹5,000. 12% platform fee on release.
          </p>
        </div>
        <div>
          <label htmlFor="gig-deadline" className="font-black">
            Deadline
          </label>
          <input
            id="gig-deadline"
            type="date"
            min={today || undefined}
            value={draft.deadline}
            onChange={(e) => set("deadline", e.target.value)}
            className="brutal-input mt-2 w-full px-4 py-3 font-medium outline-none"
          />
        </div>
      </div>

      <div>
        <label htmlFor="gig-description" className="font-black">
          Description
        </label>
        <textarea
          id="gig-description"
          rows={5}
          value={draft.description}
          onChange={(e) => set("description", e.target.value)}
          placeholder="Deliverables, size, style refs, drive links…"
          className="brutal-input mt-2 w-full px-4 py-3 font-medium outline-none"
        />
      </div>

      <div>
        <label htmlFor="gig-skills" className="font-black">
          Skills needed (comma separated, optional)
        </label>
        <input
          id="gig-skills"
          value={draft.skills}
          onChange={(e) => set("skills", e.target.value)}
          placeholder="e.g. Photoshop, Illustration"
          className="brutal-input mt-2 w-full px-4 py-3 font-medium outline-none"
        />
      </div>

      <div>
        <label htmlFor="gig-photos" className="font-black">
          Photos (optional, up to {MAX_PHOTOS}, 5MB each)
        </label>
        <input
          ref={fileInputRef}
          id="gig-photos"
          type="file"
          accept="image/*"
          multiple
          onChange={(e) => onFilesSelected(e.target.files)}
          className="brutal-input mt-2 w-full px-4 py-3 font-medium outline-none"
        />
        {photos.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-3">
            {photos.map((p, i) => (
              <div key={p.preview} className="relative">
                <img
                  src={p.preview}
                  alt={p.file.name}
                  className="h-24 w-24 border-2 border-black object-cover"
                />
                <button
                  type="button"
                  onClick={() => removePhoto(i)}
                  aria-label={`Remove ${p.file.name}`}
                  className="brutal-btn absolute -top-2 -right-2 grid h-6 w-6 place-items-center rounded-full bg-white text-xs font-black"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {msg && <p className="font-bold text-red-600">{msg}</p>}

      <button
        type="button"
        onClick={publish}
        disabled={loading}
        className="brutal-btn rounded-xl bg-black px-6 py-3 font-bold text-white disabled:opacity-50"
      >
        {loading ? "Publishing…" : clerkEnabled && !authed ? "Save draft + create account" : "Publish gig"}
      </button>
      <p className="text-sm font-medium">
        Draft saves in this browser. Account creation happens at publish —
        your wording stays put. Photos upload at publish (signed-in only).
      </p>
    </div>
  );
}

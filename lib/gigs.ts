// Ported from mobile KaarYA-main/lib/queries.ts — validation, categories, transitions.
export type GigStatus =
  | "open"
  | "assigned"
  | "escrow_funded"
  | "in_progress"
  | "delivered"
  | "revision_requested"
  | "completed"
  | "cancelled";

export const ALLOWED_TRANSITIONS: Record<
  GigStatus,
  { from: GigStatus[]; role: "client" | "executor" | "system" }
> = {
  open: { from: [], role: "system" },
  assigned: { from: ["open"], role: "client" },
  escrow_funded: { from: ["assigned", "open"], role: "system" },
  in_progress: { from: ["assigned", "escrow_funded"], role: "executor" },
  delivered: { from: ["in_progress", "revision_requested"], role: "executor" },
  revision_requested: { from: ["delivered"], role: "client" },
  completed: { from: ["delivered", "escrow_funded", "in_progress"], role: "system" },
  cancelled: { from: ["open", "assigned", "in_progress"], role: "client" },
};

export function canMoveGig(from: string, to: GigStatus): boolean {
  return ALLOWED_TRANSITIONS[to]?.from.includes(from as GigStatus) ?? false;
}

const CATEGORY_MAP: Record<string, string> = {
  design: "Design",
  video: "Video",
  code: "Development",
  development: "Development",
  marketing: "Marketing",
  writing: "Content",
  content: "Content",
  other: "Other",
};

export function normalizeCategory(input: string): string {
  return CATEGORY_MAP[input.toLowerCase()] ?? "Other";
}

export function validateGigInput(input: {
  title: string;
  budget: number;
  skills?: string[];
}): void {
  const title = (input.title ?? "").trim();
  if (!title) throw new Error("Gig title is required.");
  if (title.length > 120) throw new Error("Gig title must be under 120 characters.");
  if (typeof input.budget !== "number" || isNaN(input.budget) || input.budget < 100) {
    throw new Error("Budget must be at least ₹100.");
  }
  if (input.skills && input.skills.length > 10) throw new Error("Max 10 skills.");
}

export function paiseToRupees(paise: number | null): number {
  return (paise ?? 0) / 100;
}

import { z } from "zod";

// Shared validators — use in forms AND Route Handlers. Single source of truth.

export const gigSchema = z.object({
  title: z.string().min(8, "Title too short").max(120),
  category: z.enum(["Design", "Development", "Content", "Video", "Marketing", "Other"]),
  budget: z.coerce.number().int().min(100, "Min ₹100").max(100000),
  deadline: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Deadline must be YYYY-MM-DD")
    .refine((val) => val >= new Date().toISOString().slice(0, 10), "Deadline cannot be in the past"),
  description: z.string().min(20, "Add deliverables, size, refs").max(5000),
  skills: z.array(z.string().trim().min(1).max(40)).max(10).default([]),
  photos: z.array(z.string().url().max(1000)).max(4).default([]),
  reference_links: z.array(z.string().url().max(1000)).max(6).default([]),
});

export const applicationSchema = z.object({
  gig_id: z.string().uuid(),
  message: z.string().trim().min(10).max(2000),
  bid: z.coerce.number().int().min(100).max(100000),
  days: z.coerce.number().int().min(1).max(60),
});

export const applicationActionSchema = z.object({
  action: z.enum(["reject"]),
});

export const createOrderSchema = z.object({
  gig_id: z.string().uuid(),
  application_id: z.string().uuid(),
});

export const refundSchema = z.object({
  action: z.enum(["reopen", "cancel"]).default("reopen"),
});

export const withdrawalSchema = z.object({
  amount: z.coerce.number().int().min(100, "Min withdrawal ₹100").max(100000),
  upi_id: z
    .string()
    .trim()
    .regex(/^[\w.\-]{2,}@[a-zA-Z]{2,}$/, "Invalid UPI id")
    .max(100),
});

export const profileUpdateSchema = z.object({
  name: z.string().min(1).max(80).optional(),
  college: z.string().max(120).optional(),
  bio: z.string().max(1000).optional(),
  skills: z.array(z.string().trim().min(1).max(40)).max(10).optional(),
  portfolio_links: z.array(z.string().url().max(500)).max(10).optional(),
  avatar_url: z.string().max(500).optional(),
});

export const gigUpdateSchema = z
  .object({
    action: z.enum(["cancel", "start", "deliver", "request-revision"]),
    deliverable_url: z.string().url().max(500).optional(),
    note: z.string().max(2000).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.action === "deliver" && !data.deliverable_url) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["deliverable_url"],
        message: "Deliverable URL required",
      });
    }
  });

export const reviewSchema = z.object({
  gig_id: z.string().uuid(),
  stars: z.coerce.number().int().min(1).max(5),
  comment: z.string().max(1000).optional(),
});

export type GigInput = z.infer<typeof gigSchema>;
export type ApplicationInput = z.infer<typeof applicationSchema>;
export type CreateOrderInput = z.infer<typeof createOrderSchema>;

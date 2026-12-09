/**
 * Escrow helpers — student-to-student.
 * Poster funds 100% on accept -> held -> released on approve minus 12% fee.
 */

export const PLATFORM_FEE_PCT = 12;
export const AUTO_RELEASE_DAYS = 7;
export const MIN_BUDGET = 100;

export function platformFee(amountInr: number): number {
  return Math.round((amountInr * PLATFORM_FEE_PCT) / 100);
}

export function doerPayout(amountInr: number): number {
  return amountInr - platformFee(amountInr);
}

export function toPaise(inr: number): number {
  return Math.round(inr * 100);
}

export type OrderStatus = "created" | "funded" | "released" | "refunded" | "failed";

export const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  created: ["funded", "failed"],
  funded: ["released", "refunded"],
  released: [],
  refunded: [],
  failed: [],
};

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return ORDER_TRANSITIONS[from]?.includes(to) ?? false;
}

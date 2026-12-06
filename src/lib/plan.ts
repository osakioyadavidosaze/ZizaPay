import type { Business } from "@/lib/types";

export const FREE_LIMITS = {
  receiptsPerMonth: 15,
  activeDebts: 5,
};

export function hasActivePlan(business: Business | null): boolean {
  if (!business || business.plan === "free") return false;
  if (!business.plan_expires_at) return false;
  return new Date(business.plan_expires_at).getTime() > Date.now();
}

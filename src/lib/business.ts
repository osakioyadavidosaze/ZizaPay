import { createClient } from "@/lib/supabase/server";
import type { Business } from "@/lib/types";

/** Fetch the current user's business profile (created automatically on signup). */
export async function getMyBusiness(): Promise<Business | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from("businesses")
    .select("*")
    .eq("owner_id", user.id)
    .maybeSingle();

  return (data as Business) ?? null;
}

export async function requireBusiness(): Promise<Business> {
  const business = await getMyBusiness();
  if (!business) throw new Error("No business profile found.");
  return business;
}

/** Count receipts created this calendar month for a business. */
export async function countReceiptsThisMonth(
  businessId: string,
): Promise<number> {
  const supabase = await createClient();
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  const { count } = await supabase
    .from("receipts")
    .select("id", { count: "exact", head: true })
    .eq("business_id", businessId)
    .gte("created_at", start);
  return count ?? 0;
}

/** Count active (unpaid/partial) debts for a business. */
export async function countActiveDebts(businessId: string): Promise<number> {
  const supabase = await createClient();
  const { count } = await supabase
    .from("debts")
    .select("id", { count: "exact", head: true })
    .eq("business_id", businessId)
    .in("status", ["unpaid", "partial"]);
  return count ?? 0;
}
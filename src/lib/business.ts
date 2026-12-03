import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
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
  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError) throw new Error(`Could not verify session: ${userError.message}`);
  if (!user) redirect("/login");

  const { data: existingBusiness, error: lookupError } = await supabase
    .from("businesses")
    .select("*")
    .eq("owner_id", user.id)
    .maybeSingle();

  if (lookupError) {
    throw new Error(`Could not load business profile: ${lookupError.message}`);
  }
  if (existingBusiness) return existingBusiness as Business;

  const username =
    typeof user.user_metadata?.username === "string"
      ? user.user_metadata.username
      : user.email?.split("@")[0] || "My Shop";
  const businessName =
    typeof user.user_metadata?.business_name === "string"
      ? user.user_metadata.business_name
      : `${username}'s Shop`;
  const phone =
    typeof user.user_metadata?.phone === "string"
      ? user.user_metadata.phone
      : null;

  const { data: newBusiness, error: insertError } = await supabase
    .from("businesses")
    .insert({
      owner_id: user.id,
      business_name: businessName,
      owner_name: username,
      phone,
      email: user.email ?? null,
    })
    .select("*")
    .single();

  if (!insertError && newBusiness) return newBusiness as Business;

  if (insertError?.code === "23505") {
    const { data: concurrentBusiness, error: concurrentLookupError } =
      await supabase
        .from("businesses")
        .select("*")
        .eq("owner_id", user.id)
        .single();
    if (!concurrentLookupError && concurrentBusiness) {
      return concurrentBusiness as Business;
    }
  }

  throw new Error(
    `Could not create business profile: ${insertError?.message ?? "No profile was returned."}`,
  );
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
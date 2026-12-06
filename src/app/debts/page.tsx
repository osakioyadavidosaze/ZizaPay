import { AppShell } from "@/components/AppShell";
import { DebtsLedger } from "@/components/DebtsLedger";
import { requireBusiness, countActiveDebts } from "@/lib/business";
import { createClient } from "@/lib/supabase/server";
import type { Debt } from "@/lib/types";

export default async function DebtsPage() {
  const business = await requireBusiness();
  const supabase = await createClient();

  const [{ data: debts }, activeCount] = await Promise.all([
    supabase
      .from("debts")
      .select("*")
      .eq("business_id", business.id)
      .order("created_at", { ascending: false }),
    countActiveDebts(business.id),
  ]);

  return (
    <AppShell business={business}>
      <DebtsLedger
        business={business}
        initialDebts={(debts as Debt[]) ?? []}
        activeCount={activeCount}
      />
    </AppShell>
  );
}
import { AppShell } from "@/components/AppShell";
import { ReceiptBuilder } from "@/components/ReceiptBuilder";
import { requireBusiness, countReceiptsThisMonth } from "@/lib/business";
import { createClient } from "@/lib/supabase/server";
import type { Customer } from "@/lib/types";

export default async function NewReceiptPage() {
  const business = await requireBusiness();
  const supabase = await createClient();

  const [{ data: customers }, monthCount] = await Promise.all([
    supabase
      .from("customers")
      .select("*")
      .eq("business_id", business.id)
      .order("name"),
    countReceiptsThisMonth(business.id),
  ]);

  return (
    <AppShell business={business}>
      <ReceiptBuilder
        business={business}
        customers={(customers as Customer[]) ?? []}
        monthReceiptCount={monthCount}
      />
    </AppShell>
  );
}
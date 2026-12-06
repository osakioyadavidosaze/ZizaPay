import { AppShell } from "@/components/AppShell";
import { Dashboard } from "@/components/Dashboard";
import { requireBusiness } from "@/lib/business";
import { createClient } from "@/lib/supabase/server";
import type { Expense, Receipt } from "@/lib/types";

export default async function DashboardPage() {
  const business = await requireBusiness();
  const supabase = await createClient();

  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  ).toISOString();
  const startOfMonth = new Date(
    now.getFullYear(),
    now.getMonth(),
    1,
  ).toISOString();

  const [
    { data: todayReceipts },
    { data: todayExpenses },
    { data: monthReceipts },
    { data: monthExpenses },
    { data: debts },
    { data: recent },
  ] = await Promise.all([
    supabase
      .from("receipts")
      .select("*")
      .eq("business_id", business.id)
      .gte("created_at", startOfToday),
    supabase
      .from("expenses")
      .select("*")
      .eq("business_id", business.id)
      .gte("spent_at", startOfToday)
      .order("spent_at", { ascending: false }),
    supabase
      .from("receipts")
      .select("*")
      .eq("business_id", business.id)
      .gte("created_at", startOfMonth),
    supabase
      .from("expenses")
      .select("*")
      .eq("business_id", business.id)
      .gte("spent_at", startOfMonth),
    supabase
      .from("debts")
      .select("*")
      .eq("business_id", business.id)
      .in("status", ["unpaid", "partial"]),
    supabase
      .from("receipts")
      .select("*")
      .eq("business_id", business.id)
      .order("created_at", { ascending: false })
      .limit(6),
  ]);

  const tReceipts = (todayReceipts as Receipt[]) ?? [];
  const tExpenses = (todayExpenses as Expense[]) ?? [];
  const mReceipts = (monthReceipts as Receipt[]) ?? [];
  const mExpenses = (monthExpenses as Expense[]) ?? [];
  const openDebts = (debts ?? []) as {
    total_owed_ngn: number;
    amount_paid_ngn: number;
  }[];

  const todayRevenue = tReceipts.reduce((s, r) => s + r.total_ngn, 0);
  const todayExpenseTotal = tExpenses.reduce((s, e) => s + e.amount_ngn, 0);
  const totalDebt = openDebts.reduce(
    (s, d) => s + (d.total_owed_ngn - d.amount_paid_ngn),
    0,
  );

  const monthLabel = now.toLocaleDateString("en-NG", {
    month: "long",
    year: "numeric",
  });

  return (
    <AppShell business={business}>
      <Dashboard
        business={business}
        todayRevenue={todayRevenue}
        todayExpenses={tExpenses}
        todayExpenseTotal={todayExpenseTotal}
        totalDebt={totalDebt}
        monthReceipts={mReceipts}
        monthExpenses={mExpenses}
        monthLabel={monthLabel}
        recentReceipts={(recent as Receipt[]) ?? []}
      />
    </AppShell>
  );
}
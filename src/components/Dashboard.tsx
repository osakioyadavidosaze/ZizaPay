"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Business, Expense, Receipt } from "@/lib/types";
import { formatDate, naira } from "@/lib/format";
import { exportMonthlyPnlCsv } from "@/lib/pnl";
import { hasActivePlan } from "@/lib/plan";
import { ExpenseLogger } from "@/components/ExpenseLogger";
import { UpgradeZaziPayModal } from "@/components/UpgradeZaziPayModal";
import { Card, StatCard } from "@/components/ui";

export function Dashboard({
  business,
  todayRevenue,
  todayExpenses,
  todayExpenseTotal,
  totalDebt,
  monthReceipts,
  monthExpenses,
  monthLabel,
  recentReceipts,
}: {
  business: Business;
  todayRevenue: number;
  todayExpenses: Expense[];
  todayExpenseTotal: number;
  totalDebt: number;
  monthReceipts: Receipt[];
  monthExpenses: Expense[];
  monthLabel: string;
  recentReceipts: Receipt[];
}) {
  const router = useRouter();
  const [showUpgrade, setShowUpgrade] = useState(false);
  const pro = hasActivePlan(business);

  const netToday = todayRevenue - todayExpenseTotal;

  function exportPnl() {
    if (!pro) {
      setShowUpgrade(true);
      return;
    }
    exportMonthlyPnlCsv(business.business_name, monthLabel, monthReceipts, monthExpenses);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold">
            {greeting()}, {business.owner_name || "boss"} 👋
          </h1>
          <p className="text-sm opacity-70">{monthLabel} · {business.business_name}</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={exportPnl}
            className="rounded-xl border border-black/10 bg-white/60 px-3 py-2 text-sm font-medium shadow dark:border-white/10 dark:bg-white/5"
          >
            {pro ? "Export P&L (CSV)" : "Export P&L · Pro 🔒"}
          </button>
          <Link
            href="/receipts/new"
            className="rounded-xl bg-gradient-to-r from-emerald-500 to-violet-500 px-4 py-2 text-sm font-semibold text-white shadow"
          >
            + New receipt
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Today's revenue" value={naira(todayRevenue)} accent="emerald" />
        <StatCard label="Today's expenses" value={naira(todayExpenseTotal)} accent="rose" />
        <StatCard
          label={netToday < 0 ? "Net loss today" : "Net profit today"}
          value={naira(netToday)}
          accent={netToday < 0 ? "rose" : "violet"}
        />
        <StatCard label="Unpaid debts" value={naira(totalDebt)} accent="amber" />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <ExpenseLogger business={business} todayExpenses={todayExpenses} />

        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Recent receipts</h2>
            <Link href="/receipts/new" className="text-sm text-emerald-600 dark:text-emerald-400">
              View all
            </Link>
          </div>
          {recentReceipts.length === 0 ? (
            <p className="py-6 text-center text-sm opacity-60">
              No receipts yet. Create your first one in 10 seconds.
            </p>
          ) : (
            <div className="space-y-1">
              {recentReceipts.map((r) => (
                <Link
                  key={r.id}
                  href={`/r?id=${r.id}`}
                  className="flex items-center justify-between rounded-lg bg-black/5 px-3 py-2 text-sm transition hover:bg-black/10 dark:bg-white/5 dark:hover:bg-white/10"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">
                      #{r.receipt_number} · {r.customer_name || "Walk-in"}
                    </p>
                    <p className="text-xs opacity-60">
                      {formatDate(r.created_at)} · {r.kind}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">{naira(r.total_ngn)}</p>
                    {r.balance_ngn > 0 ? (
                      <p className="text-xs text-rose-500">bal {naira(r.balance_ngn)}</p>
                    ) : (
                      <p className="text-xs text-emerald-500">paid</p>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>

      {!pro ? (
        <Card className="bg-gradient-to-r from-emerald-500/10 to-violet-500/10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-bold">Unlock Zazi Pay Pro ⚡</h2>
              <p className="text-sm opacity-70">
                Unlimited receipts, no watermark, custom themes & full P&L export.
              </p>
            </div>
            <button
              onClick={() => setShowUpgrade(true)}
              className="rounded-xl bg-gradient-to-r from-emerald-500 to-violet-500 px-5 py-2.5 font-semibold text-white shadow"
            >
              Upgrade · from ₦2,000/mo
            </button>
          </div>
        </Card>
      ) : null}

      {showUpgrade ? (
        <UpgradeZaziPayModal
          business={business}
          open={showUpgrade}
          onClose={() => setShowUpgrade(false)}
          onUpgraded={() => {
            setShowUpgrade(false);
            router.refresh();
          }}
        />
      ) : null}
    </div>
  );
}

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}
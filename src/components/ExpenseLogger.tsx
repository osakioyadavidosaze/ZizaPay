"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Business, Expense, ExpenseCategory } from "@/lib/types";
import { naira } from "@/lib/format";
import { Card, Spinner } from "@/components/ui";

const CATEGORIES: { value: ExpenseCategory; label: string; icon: string }[] = [
  { value: "restock", label: "Restock", icon: "📦" },
  { value: "fuel", label: "Fuel / Generator", icon: "⛽" },
  { value: "transport", label: "Transport / Delivery", icon: "🚚" },
  { value: "rent_data", label: "Rent / Data", icon: "🏠" },
  { value: "staff", label: "Staff", icon: "👥" },
  { value: "other", label: "Other", icon: "🧾" },
];

export function ExpenseLogger({
  business,
  todayExpenses,
}: {
  business: Business;
  todayExpenses: Expense[];
}) {
  const router = useRouter();
  const supabase = createClient();

  const [category, setCategory] = useState<ExpenseCategory>("restock");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState<number>(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const todayTotal = todayExpenses.reduce((s, e) => s + e.amount_ngn, 0);

  async function log(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (amount <= 0) {
      setError("Enter an amount greater than zero.");
      return;
    }
    setBusy(true);
    const { error: insErr } = await supabase.from("expenses").insert({
      business_id: business.id,
      category,
      description: description.trim() || null,
      amount_ngn: amount,
      spent_at: new Date().toISOString(),
    });
    setBusy(false);
    if (insErr) {
      setError(insErr.message);
      return;
    }
    setAmount(0);
    setDescription("");
    router.refresh();
  }

  async function remove(id: string) {
    await supabase.from("expenses").delete().eq("id", id);
    router.refresh();
  }

  const catLabel = (c: ExpenseCategory) =>
    CATEGORIES.find((x) => x.value === c)?.label ?? c;
  const catIcon = (c: ExpenseCategory) =>
    CATEGORIES.find((x) => x.value === c)?.icon ?? "•";

  return (
    <Card>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-semibold">Quick expense logger</h2>
        <span className="text-sm opacity-70">Today: {naira(todayTotal)}</span>
      </div>

      <form onSubmit={log} className="space-y-3">
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {CATEGORIES.map((c) => (
            <button
              key={c.value}
              type="button"
              onClick={() => setCategory(c.value)}
              className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-2 text-xs font-medium transition ${
                category === c.value
                  ? "border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  : "border-black/10 dark:border-white/10"
              }`}
            >
              <span className="text-base">{c.icon}</span>
              {c.label}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What was it for? (optional)"
            className="rounded-xl border border-black/10 bg-white/80 px-3 py-2.5 dark:border-white/10 dark:bg-black/30"
          />
          <input
            type="number"
            min={0}
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value))}
            placeholder="Amount (₦)"
            className="rounded-xl border border-black/10 bg-white/80 px-3 py-2.5 dark:border-white/10 dark:bg-black/30"
          />
        </div>
        {error ? (
          <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-600 dark:text-rose-400">
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={busy}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-violet-500 px-4 py-3 font-semibold text-white shadow disabled:opacity-60"
        >
          {busy ? <Spinner label="Logging…" /> : "Log expense"}
        </button>
      </form>

      {todayExpenses.length > 0 ? (
        <div className="mt-4 space-y-1">
          <p className="text-xs uppercase tracking-wide opacity-60">
            Today&apos;s expenses
          </p>
          {todayExpenses.map((e) => (
            <div
              key={e.id}
              className="flex items-center justify-between rounded-lg bg-black/5 px-2 py-1.5 text-sm dark:bg-white/5"
            >
              <span className="truncate">
                {catIcon(e.category)} {catLabel(e.category)}
                {e.description ? ` · ${e.description}` : ""}
              </span>
              <div className="flex items-center gap-2">
                <span className="font-semibold">{naira(e.amount_ngn)}</span>
                <button
                  onClick={() => remove(e.id)}
                  className="text-rose-500"
                  aria-label="Delete expense"
                >
                  ✕
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </Card>
  );
}
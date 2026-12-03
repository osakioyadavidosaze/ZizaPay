"use client";

import type { Expense, Receipt } from "@/lib/types";
import { downloadCsv, formatDate } from "@/lib/format";

export function exportMonthlyPnlCsv(
  businessName: string,
  monthLabel: string,
  receipts: Receipt[],
  expenses: Expense[],
): void {
  const revenue = receipts.reduce((s, r) => s + r.total_ngn, 0);
  const expTotal = expenses.reduce((s, e) => s + e.amount_ngn, 0);
  const profit = revenue - expTotal;

  const rows: (string | number)[][] = [
    ["Zazi Pay — Monthly Profit & Loss"],
    ["Business", businessName],
    ["Period", monthLabel],
    [],
    ["REVENUE"],
    ["Date", "Receipt #", "Customer", "Type", "Total (NGN)", "Paid (NGN)", "Balance (NGN)"],
    ...receipts.map((r) => [
      formatDate(r.created_at),
      r.receipt_number,
      r.customer_name ?? "Walk-in",
      r.kind,
      r.total_ngn,
      r.amount_paid_ngn,
      r.balance_ngn,
    ]),
    ["", "", "", "Total Revenue", revenue, "", ""],
    [],
    ["EXPENSES"],
    ["Date", "Category", "Description", "Amount (NGN)"],
    ...expenses.map((e) => [
      formatDate(e.spent_at),
      e.category,
      e.description ?? "",
      e.amount_ngn,
    ]),
    ["", "", "Total Expenses", expTotal],
    [],
    ["SUMMARY"],
    ["Total Revenue (NGN)", revenue],
    ["Total Expenses (NGN)", expTotal],
    ["Net Profit / Loss (NGN)", profit],
  ];

  downloadCsv(
    `ZaziPay-PnL-${monthLabel.replace(/\s+/g, "-")}.csv`,
    rows,
  );
}
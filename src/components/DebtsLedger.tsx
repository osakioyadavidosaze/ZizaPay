"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Business, Debt, DebtStatus } from "@/lib/types";
import { formatDate, naira, toDateInput, whatsappLink } from "@/lib/format";
import { FREE_LIMITS, hasActivePlan } from "@/lib/plan";
import { UpgradeZaziPayModal } from "@/components/UpgradeZaziPayModal";
import { Card, Spinner } from "@/components/ui";

type Filter = "all" | DebtStatus;

export function DebtsLedger({
  business,
  initialDebts,
  activeCount,
}: {
  business: Business;
  initialDebts: Debt[];
  activeCount: number;
}) {
  const router = useRouter();
  const supabase = createClient();

  const [debts, setDebts] = useState<Debt[]>(initialDebts);
  const [filter, setFilter] = useState<Filter>("all");
  const [showForm, setShowForm] = useState(false);
  const [payFor, setPayFor] = useState<Debt | null>(null);
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // New debt form
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [total, setTotal] = useState<number>(0);
  const [dueDate, setDueDate] = useState("");
  const [notes, setNotes] = useState("");

  // Part payment
  const [payAmount, setPayAmount] = useState<number>(0);

  const pro = hasActivePlan(business);
  const activeNow = debts.filter((d) => d.status !== "paid").length;
  const atDebtLimit = !pro && activeNow >= FREE_LIMITS.activeDebts;

  const totals = useMemo(() => {
    const outstanding = debts
      .filter((d) => d.status !== "paid")
      .reduce((s, d) => s + (d.total_owed_ngn - d.amount_paid_ngn), 0);
    return { outstanding };
  }, [debts]);

  const filtered = useMemo(
    () => (filter === "all" ? debts : debts.filter((d) => d.status === filter)),
    [debts, filter],
  );

  async function refresh() {
    const { data } = await supabase
      .from("debts")
      .select("*")
      .eq("business_id", business.id)
      .order("created_at", { ascending: false });
    setDebts((data as Debt[]) ?? []);
    router.refresh();
  }

  async function addDebt(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (atDebtLimit) {
      setShowUpgrade(true);
      return;
    }
    if (!name.trim() || total <= 0) {
      setError("Enter a customer name and amount owed.");
      return;
    }
    setBusy(true);
    const { error: insErr } = await supabase.from("debts").insert({
      business_id: business.id,
      customer_name: name.trim(),
      customer_phone: phone.trim() || null,
      total_owed_ngn: total,
      amount_paid_ngn: 0,
      due_date: dueDate || null,
      notes: notes.trim() || null,
      status: "unpaid",
    });
    setBusy(false);
    if (insErr) {
      setError(insErr.message);
      return;
    }
    setName("");
    setPhone("");
    setTotal(0);
    setDueDate("");
    setNotes("");
    setShowForm(false);
    await refresh();
  }

  async function recordPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!payFor) return;
    setError(null);
    if (payAmount <= 0) {
      setError("Enter a valid amount.");
      return;
    }
    setBusy(true);
    const newPaid = Math.min(
      payFor.total_owed_ngn,
      payFor.amount_paid_ngn + payAmount,
    );
    const newStatus: DebtStatus =
      newPaid >= payFor.total_owed_ngn
        ? "paid"
        : newPaid > 0
          ? "partial"
          : "unpaid";
    const { error: upErr } = await supabase
      .from("debts")
      .update({
        amount_paid_ngn: newPaid,
        status: newStatus,
      })
      .eq("id", payFor.id);
    setBusy(false);
    if (upErr) {
      setError(upErr.message);
      return;
    }
    setPayFor(null);
    setPayAmount(0);
    await refresh();
  }

  async function markPaid(d: Debt) {
    setBusy(true);
    await supabase
      .from("debts")
      .update({ amount_paid_ngn: d.total_owed_ngn, status: "paid" })
      .eq("id", d.id);
    setBusy(false);
    await refresh();
  }

  async function deleteDebt(id: string) {
    setBusy(true);
    await supabase.from("debts").delete().eq("id", id);
    setBusy(false);
    await refresh();
  }

  function reminderText(d: Debt): string {
    const bal = d.total_owed_ngn - d.amount_paid_ngn;
    const lines = [
      `Hello ${d.customer_name}, this is a friendly reminder from *${business.business_name}*.`,
      ``,
      `Your outstanding balance is *${naira(bal)}*${d.due_date ? ` (due ${formatDate(d.due_date)})` : ""}.`,
    ];
    if (business.bank_account_number) {
      lines.push(``);
      lines.push(`You can pay into:`);
      lines.push(
        `${business.bank_name ? business.bank_name + " · " : ""}${business.bank_account_number}${business.bank_account_name ? " · " + business.bank_account_name : ""}`,
      );
    }
    lines.push(``);
    lines.push(`Thank you for your patronage! 🙏`);
    return lines.join("\n");
  }

  const statusBadge: Record<DebtStatus, string> = {
    unpaid: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
    partial: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    paid: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold">Customer debts · Pay Me Later</h1>
          <p className="text-sm opacity-70">
            Outstanding: <span className="font-semibold">{naira(totals.outstanding)}</span>
            {!pro ? ` · ${activeNow}/${FREE_LIMITS.activeDebts} active (free)` : " · Pro"}
          </p>
        </div>
        <button
          onClick={() => {
            setError(null);
            setShowForm(true);
          }}
          className="rounded-xl bg-gradient-to-r from-emerald-500 to-violet-500 px-4 py-2 text-sm font-semibold text-white shadow"
        >
          + New debt
        </button>
      </div>

      <div className="flex gap-2">
        {(["all", "unpaid", "partial", "paid"] as Filter[]).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-xl px-3 py-1.5 text-sm font-medium capitalize transition ${
              filter === f
                ? "bg-emerald-500 text-white shadow"
                : "border border-black/10 bg-white/60 dark:border-white/10 dark:bg-white/5"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <Card>
          <p className="py-8 text-center text-sm opacity-60">
            No debts here yet. Tap “New debt” when a customer buys on credit.
          </p>
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {filtered.map((d) => {
            const bal = d.total_owed_ngn - d.amount_paid_ngn;
            return (
              <Card key={d.id} className="flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{d.customer_name}</p>
                    <p className="text-xs opacity-60">
                      {d.customer_phone || "No phone"}
                      {d.due_date ? ` · due ${formatDate(d.due_date)}` : ""}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold uppercase ${statusBadge[d.status]}`}
                  >
                    {d.status}
                  </span>
                </div>

                <div className="flex items-end justify-between">
                  <div>
                    <p className="text-xs opacity-60">Balance</p>
                    <p className="text-lg font-extrabold">{naira(bal)}</p>
                  </div>
                  <div className="text-right text-xs opacity-60">
                    <p>Total {naira(d.total_owed_ngn)}</p>
                    <p>Paid {naira(d.amount_paid_ngn)}</p>
                  </div>
                </div>

                {d.notes ? (
                  <p className="rounded-lg bg-black/5 px-2 py-1 text-xs opacity-70 dark:bg-white/5">
                    {d.notes}
                  </p>
                ) : null}

                <div className="flex flex-wrap gap-2">
                  {d.status !== "paid" ? (
                    <>
                      <button
                        onClick={() => {
                          setPayFor(d);
                          setPayAmount(0);
                          setError(null);
                        }}
                        className="flex-1 rounded-lg bg-emerald-500 px-3 py-2 text-sm font-semibold text-white"
                      >
                        Part-payment
                      </button>
                      <a
                        href={whatsappLink(d.customer_phone, reminderText(d))}
                        target="_blank"
                        rel="noreferrer"
                        className="flex-1 rounded-lg bg-violet-500 px-3 py-2 text-center text-sm font-semibold text-white"
                      >
                        Remind (WhatsApp)
                      </a>
                      <button
                        onClick={() => markPaid(d)}
                        disabled={busy}
                        className="rounded-lg border border-emerald-500/40 px-3 py-2 text-sm font-semibold text-emerald-600 dark:text-emerald-400"
                      >
                        Mark paid
                      </button>
                    </>
                  ) : (
                    <span className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
                      ✓ Fully paid
                    </span>
                  )}
                  <button
                    onClick={() => deleteDebt(d.id)}
                    disabled={busy}
                    className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm font-semibold text-rose-600 dark:text-rose-400"
                  >
                    Delete
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {error && !payFor && !showForm ? (
        <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-600 dark:text-rose-400">
          {error}
        </p>
      ) : null}

      {/* New debt modal */}
      {showForm ? (
        <Modal onClose={() => setShowForm(false)} title="New customer debt">
          <form onSubmit={addDebt} className="space-y-3">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Customer name"
              className="w-full rounded-xl border border-black/10 bg-white/80 px-3 py-2.5 dark:border-white/10 dark:bg-black/30"
            />
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Phone (for WhatsApp reminders)"
              className="w-full rounded-xl border border-black/10 bg-white/80 px-3 py-2.5 dark:border-white/10 dark:bg-black/30"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={0}
                value={total}
                onChange={(e) => setTotal(Number(e.target.value))}
                placeholder="Total owed (₦)"
                className="w-full rounded-xl border border-black/10 bg-white/80 px-3 py-2.5 dark:border-white/10 dark:bg-black/30"
              />
              <input
                type="date"
                value={dueDate}
                min={toDateInput()}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-xl border border-black/10 bg-white/80 px-3 py-2.5 dark:border-white/10 dark:bg-black/30"
              />
            </div>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Notes (optional)"
              rows={2}
              className="w-full rounded-xl border border-black/10 bg-white/80 px-3 py-2.5 dark:border-white/10 dark:bg-black/30"
            />
            {atDebtLimit ? (
              <p className="rounded-lg bg-amber-500/10 px-3 py-2 text-sm text-amber-600 dark:text-amber-400">
                Free plan allows {FREE_LIMITS.activeDebts} active debts. Upgrade to add more.
              </p>
            ) : null}
            {error ? (
              <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-600 dark:text-rose-400">
                {error}
              </p>
            ) : null}
            <button
              type="submit"
              disabled={busy || atDebtLimit}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-violet-500 px-4 py-3 font-semibold text-white shadow disabled:opacity-60"
            >
              {busy ? <Spinner label="Saving…" /> : atDebtLimit ? "Upgrade to add more" : "Save debt"}
            </button>
          </form>
        </Modal>
      ) : null}

      {/* Part payment modal */}
      {payFor ? (
        <Modal
          onClose={() => {
            setPayFor(null);
            setError(null);
          }}
          title={`Part-payment · ${payFor.customer_name}`}
        >
          <form onSubmit={recordPayment} className="space-y-3">
            <p className="text-sm opacity-70">
              Balance:{" "}
              <span className="font-semibold">
                {naira(payFor.total_owed_ngn - payFor.amount_paid_ngn)}
              </span>
            </p>
            <input
              type="number"
              min={0}
              value={payAmount}
              onChange={(e) => setPayAmount(Number(e.target.value))}
              placeholder="Amount paid now (₦)"
              className="w-full rounded-xl border border-black/10 bg-white/80 px-3 py-2.5 dark:border-white/10 dark:bg-black/30"
            />
            {error ? (
              <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-600 dark:text-rose-400">
                {error}
              </p>
            ) : null}
            <button
              type="submit"
              disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 font-semibold text-white shadow disabled:opacity-60"
            >
              {busy ? <Spinner label="Recording…" /> : "Record payment"}
            </button>
          </form>
        </Modal>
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

function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md animate-fade-in rounded-t-3xl border border-black/10 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-[#0d0d12] sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold">{title}</h2>
          <button onClick={onClose} className="text-lg opacity-60 hover:opacity-100">
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
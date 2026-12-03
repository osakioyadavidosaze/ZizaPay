"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import type {
  Business,
  Customer,
  LineItem,
  PaymentMethod,
  Receipt,
  ReceiptKind,
  ReceiptStatus,
} from "@/lib/types";
import { naira, whatsappLink } from "@/lib/format";
import { ReceiptCard, type ReceiptCardData } from "@/components/ReceiptCard";
import { exportNodeAsPdf, exportNodeAsPng, receiptShareText } from "@/lib/export";
import { FREE_LIMITS, hasActivePlan } from "@/lib/plan";
import { UpgradeZaziPayModal } from "@/components/UpgradeZaziPayModal";
import { Card, Spinner } from "@/components/ui";

const PAYMENT_METHODS: { value: PaymentMethod; label: string }[] = [
  { value: "transfer", label: "Transfer" },
  { value: "cash", label: "Cash" },
  { value: "pos", label: "POS" },
  { value: "paystack", label: "Paystack" },
];

const emptyItem = (): LineItem => ({ item_name: "", qty: 1, unit_price_ngn: 0 });

export function ReceiptBuilder({
  business,
  customers,
  monthReceiptCount,
}: {
  business: Business;
  customers: Customer[];
  monthReceiptCount: number;
}) {
  const router = useRouter();
  const supabase = createClient();
  const cardRef = useRef<HTMLDivElement>(null);

  const [kind, setKind] = useState<ReceiptKind>("receipt");
  const [customerId, setCustomerId] = useState<string>("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [items, setItems] = useState<LineItem[]>([emptyItem()]);
  const [discount, setDiscount] = useState<number>(0);
  const [delivery, setDelivery] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [amountPaid, setAmountPaid] = useState<number>(0);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<Receipt | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showUpgrade, setShowUpgrade] = useState(false);

  const subtotal = useMemo(
    () => items.reduce((s, it) => s + (it.qty || 0) * (it.unit_price_ngn || 0), 0),
    [items],
  );
  const total = Math.max(0, subtotal - (discount || 0) + (delivery || 0));
  const status: ReceiptStatus =
    kind === "receipt"
      ? "paid"
      : amountPaid >= total && total > 0
        ? "paid"
        : amountPaid > 0
          ? "partial"
          : "unpaid";
  const effectivePaid = kind === "receipt" ? total : Math.min(amountPaid, total);
  const balance = Math.max(0, total - effectivePaid);

  const pro = hasActivePlan(business);
  const atReceiptLimit =
    !pro && monthReceiptCount >= FREE_LIMITS.receiptsPerMonth;

  function updateItem(i: number, patch: Partial<LineItem>) {
    setItems((prev) => prev.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));
  }
  function addItem() {
    setItems((prev) => [...prev, emptyItem()]);
  }
  function removeItem(i: number) {
    setItems((prev) => (prev.length === 1 ? prev : prev.filter((_, idx) => idx !== i)));
  }

  function pickCustomer(id: string) {
    setCustomerId(id);
    const c = customers.find((x) => x.id === id);
    if (c) {
      setCustomerName(c.name);
      setCustomerPhone(c.phone ?? "");
    }
  }

  async function generate() {
    setError(null);
    const cleanItems = items.filter(
      (it) => it.item_name.trim() && it.qty > 0 && it.unit_price_ngn >= 0,
    );
    if (cleanItems.length === 0) {
      setError("Add at least one item with a name, quantity and price.");
      return;
    }
    if (atReceiptLimit) {
      setShowUpgrade(true);
      return;
    }

    setSaving(true);
    try {
      // Allocate the next receipt number from the business counter.
      const nextNumber = `ZP-${business.receipt_counter + 1}`;
      const { data, error: insErr } = await supabase
        .from("receipts")
        .insert({
          business_id: business.id,
          receipt_number: nextNumber,
          kind,
          status,
          customer_id: customerId || null,
          customer_name: customerName.trim() || null,
          customer_phone: customerPhone.trim() || null,
          items: cleanItems,
          subtotal_ngn: subtotal,
          discount_ngn: discount || 0,
          delivery_fee_ngn: delivery || 0,
          total_ngn: total,
          amount_paid_ngn: effectivePaid,
          balance_ngn: balance,
          payment_method: kind === "receipt" ? paymentMethod : paymentMethod,
          note: note.trim() || null,
        })
        .select()
        .single();

      if (insErr) throw insErr;

      // Bump the counter.
      await supabase
        .from("businesses")
        .update({ receipt_counter: business.receipt_counter + 1 })
        .eq("id", business.id);

      setSaved(data as Receipt);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to generate receipt.");
    } finally {
      setSaving(false);
    }
  }

  function resetAll() {
    setSaved(null);
    setItems([emptyItem()]);
    setDiscount(0);
    setDelivery(0);
    setAmountPaid(0);
    setNote("");
    setCustomerId("");
    setCustomerName("");
    setCustomerPhone("");
  }

  const verifyUrl =
    saved && typeof window !== "undefined"
      ? `${window.location.origin}/r?id=${saved.id}`
      : "";

  const shareText = saved
    ? receiptShareText({
        businessName: business.business_name,
        receiptNumber: saved.receipt_number,
        customerName: saved.customer_name,
        items: saved.items,
        total: saved.total_ngn,
        amountPaid: saved.amount_paid_ngn,
        balance: saved.balance_ngn,
        status: saved.status,
        verifyUrl,
      })
    : "";

  const cardData: ReceiptCardData | null = saved
    ? {
        receipt_number: saved.receipt_number,
        kind: saved.kind,
        status: saved.status,
        business_name: business.business_name,
        phone: business.phone,
        address: business.address,
        logo_url: business.logo_url,
        bank_name: business.bank_name,
        bank_account_number: business.bank_account_number,
        customer_name: saved.customer_name,
        items: saved.items,
        subtotal_ngn: saved.subtotal_ngn,
        discount_ngn: saved.discount_ngn,
        delivery_fee_ngn: saved.delivery_fee_ngn,
        total_ngn: saved.total_ngn,
        amount_paid_ngn: saved.amount_paid_ngn,
        balance_ngn: saved.balance_ngn,
        note: saved.note,
        receipt_footer: business.receipt_footer,
        created_at: saved.created_at,
      }
    : null;

  // ----- Saved / preview state -----
  if (saved && cardData) {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold">
              {saved.kind === "invoice" ? "Invoice" : "Receipt"} generated 🎉
            </h1>
            <p className="text-sm opacity-70">#{saved.receipt_number}</p>
          </div>
          <Link
            href="/dashboard"
            className="rounded-xl border border-black/10 bg-white/60 px-3 py-2 text-sm font-medium dark:border-white/10 dark:bg-white/5"
          >
            Dashboard
          </Link>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="no-print space-y-3">
            <Card>
              <h2 className="mb-2 font-semibold">Share & export</h2>
              <div className="grid gap-2">
                <a
                  href={whatsappLink(
                    saved.customer_phone,
                    shareText,
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-xl bg-emerald-500 px-4 py-3 text-center font-semibold text-white shadow transition hover:scale-[1.02]"
                >
                  Share to WhatsApp
                </a>
                <button
                  onClick={() =>
                    cardRef.current &&
                    exportNodeAsPng(cardRef.current, `${saved.receipt_number}.png`)
                  }
                  className="rounded-xl bg-violet-500 px-4 py-3 font-semibold text-white shadow transition hover:scale-[1.02]"
                >
                  Download PNG image
                </button>
                <button
                  onClick={() =>
                    cardRef.current &&
                    exportNodeAsPdf(cardRef.current, `${saved.receipt_number}.pdf`)
                  }
                  className="rounded-xl border border-black/10 bg-white/60 px-4 py-3 font-semibold shadow dark:border-white/10 dark:bg-white/5"
                >
                  Download / Print PDF
                </button>
                <button
                  onClick={() => window.print()}
                  className="rounded-xl border border-black/10 bg-white/60 px-4 py-3 font-semibold shadow dark:border-white/10 dark:bg-white/5"
                >
                  Print
                </button>
                <button
                  onClick={resetAll}
                  className="rounded-xl border border-black/10 bg-white/60 px-4 py-3 font-semibold shadow dark:border-white/10 dark:bg-white/5"
                >
                  Create another
                </button>
              </div>
              <p className="mt-3 break-all text-xs opacity-60">
                Verification link: {verifyUrl}
              </p>
            </Card>
          </div>

          <div id="receipt-print-area">
            <div ref={cardRef}>
              <ReceiptCard data={cardData} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ----- Builder state -----
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold">New receipt / invoice</h1>
          <p className="text-sm opacity-70">
            {pro
              ? "Pro plan · unlimited"
              : `Free plan · ${monthReceiptCount}/${FREE_LIMITS.receiptsPerMonth} receipts this month`}
          </p>
        </div>
        {!pro ? (
          <button
            onClick={() => setShowUpgrade(true)}
            className="rounded-xl bg-gradient-to-r from-emerald-500 to-violet-500 px-4 py-2 text-sm font-semibold text-white shadow"
          >
            Upgrade to Pro
          </button>
        ) : null}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Form */}
        <div className="space-y-4">
          <Card>
            <label className="mb-2 block text-sm font-medium">Type</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => {
                  setKind("receipt");
                  setAmountPaid(0);
                }}
                className={`rounded-xl px-4 py-3 font-semibold transition ${
                  kind === "receipt"
                    ? "bg-emerald-500 text-white shadow"
                    : "border border-black/10 bg-white/60 dark:border-white/10 dark:bg-white/5"
                }`}
              >
                Receipt (Paid)
              </button>
              <button
                onClick={() => setKind("invoice")}
                className={`rounded-xl px-4 py-3 font-semibold transition ${
                  kind === "invoice"
                    ? "bg-violet-500 text-white shadow"
                    : "border border-black/10 bg-white/60 dark:border-white/10 dark:bg-white/5"
                }`}
              >
                Invoice (Unpaid)
              </button>
            </div>
          </Card>

          <Card>
            <label className="mb-2 block text-sm font-medium">Customer</label>
            {customers.length > 0 ? (
              <select
                value={customerId}
                onChange={(e) => pickCustomer(e.target.value)}
                className="mb-2 w-full rounded-xl border border-black/10 bg-white/80 px-3 py-2.5 dark:border-white/10 dark:bg-black/30"
              >
                <option value="">— Walk-in / new customer —</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            ) : null}
            <div className="grid grid-cols-2 gap-2">
              <input
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Customer name"
                className="w-full rounded-xl border border-black/10 bg-white/80 px-3 py-2.5 dark:border-white/10 dark:bg-black/30"
              />
              <input
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="Phone (for WhatsApp)"
                className="w-full rounded-xl border border-black/10 bg-white/80 px-3 py-2.5 dark:border-white/10 dark:bg-black/30"
              />
            </div>
          </Card>

          <Card>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-sm font-medium">Items</label>
              <button
                onClick={addItem}
                className="rounded-lg bg-emerald-500/10 px-3 py-1 text-sm font-semibold text-emerald-600 dark:text-emerald-400"
              >
                + Add item
              </button>
            </div>
            <div className="space-y-2">
              {items.map((it, i) => (
                <div key={i} className="grid grid-cols-12 gap-2">
                  <input
                    value={it.item_name}
                    onChange={(e) => updateItem(i, { item_name: e.target.value })}
                    placeholder="Item name"
                    className="col-span-5 rounded-xl border border-black/10 bg-white/80 px-3 py-2 dark:border-white/10 dark:bg-black/30"
                  />
                  <input
                    type="number"
                    min={1}
                    value={it.qty}
                    onChange={(e) =>
                      updateItem(i, { qty: Number(e.target.value) })
                    }
                    className="col-span-2 rounded-xl border border-black/10 bg-white/80 px-2 py-2 text-center dark:border-white/10 dark:bg-black/30"
                  />
                  <input
                    type="number"
                    min={0}
                    value={it.unit_price_ngn}
                    onChange={(e) =>
                      updateItem(i, { unit_price_ngn: Number(e.target.value) })
                    }
                    placeholder="₦ unit"
                    className="col-span-4 rounded-xl border border-black/10 bg-white/80 px-3 py-2 dark:border-white/10 dark:bg-black/30"
                  />
                  <button
                    onClick={() => removeItem(i)}
                    className="col-span-1 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400"
                    aria-label="Remove item"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
            <p className="mt-2 text-right text-sm opacity-70">
              Subtotal: {naira(subtotal)}
            </p>
          </Card>

          <Card>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-sm font-medium">
                  Discount (₦)
                </label>
                <input
                  type="number"
                  min={0}
                  value={discount}
                  onChange={(e) => setDiscount(Number(e.target.value))}
                  className="w-full rounded-xl border border-black/10 bg-white/80 px-3 py-2.5 dark:border-white/10 dark:bg-black/30"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">
                  Delivery fee (₦)
                </label>
                <input
                  type="number"
                  min={0}
                  value={delivery}
                  onChange={(e) => setDelivery(Number(e.target.value))}
                  className="w-full rounded-xl border border-black/10 bg-white/80 px-3 py-2.5 dark:border-white/10 dark:bg-black/30"
                />
              </div>
            </div>
            <div className="mt-3">
              <label className="mb-1 block text-sm font-medium">
                Payment method
              </label>
              <div className="grid grid-cols-4 gap-2">
                {PAYMENT_METHODS.map((m) => (
                  <button
                    key={m.value}
                    onClick={() => setPaymentMethod(m.value)}
                    className={`rounded-xl px-2 py-2 text-sm font-medium transition ${
                      paymentMethod === m.value
                        ? "bg-emerald-500 text-white shadow"
                        : "border border-black/10 bg-white/60 dark:border-white/10 dark:bg-white/5"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
            {kind === "invoice" ? (
              <div className="mt-3">
                <label className="mb-1 block text-sm font-medium">
                  Amount paid now (₦)
                </label>
                <input
                  type="number"
                  min={0}
                  value={amountPaid}
                  onChange={(e) => setAmountPaid(Number(e.target.value))}
                  className="w-full rounded-xl border border-black/10 bg-white/80 px-3 py-2.5 dark:border-white/10 dark:bg-black/30"
                />
              </div>
            ) : null}
            <div className="mt-3">
              <label className="mb-1 block text-sm font-medium">
                Note (optional)
              </label>
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Thank you for your patronage!"
                className="w-full rounded-xl border border-black/10 bg-white/80 px-3 py-2.5 dark:border-white/10 dark:bg-black/30"
              />
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-black/10 pt-3 dark:border-white/10">
              <span className="font-semibold">Total</span>
              <span className="text-lg font-extrabold">{naira(total)}</span>
            </div>
            {kind === "invoice" && balance > 0 ? (
              <p className="mt-1 text-right text-sm text-rose-600 dark:text-rose-400">
                Balance due: {naira(balance)}
              </p>
            ) : null}
            {error ? (
              <p className="mt-3 rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-600 dark:text-rose-400">
                {error}
              </p>
            ) : null}
            <button
              onClick={generate}
              disabled={saving || atReceiptLimit}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-violet-500 px-4 py-3 font-semibold text-white shadow-lg transition hover:scale-[1.02] disabled:opacity-60"
            >
              {saving ? (
                <Spinner label="Generating…" />
              ) : atReceiptLimit ? (
                "Monthly limit reached — Upgrade"
              ) : (
                "Generate Receipt"
              )}
            </button>
          </Card>
        </div>

        {/* Live preview */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <p className="mb-2 text-center text-xs uppercase tracking-wide opacity-60">
            Live preview
          </p>
          <ReceiptCard
            data={{
              receipt_number: `ZP-${business.receipt_counter + 1}`,
              kind,
              status,
              business_name: business.business_name,
              phone: business.phone,
              address: business.address,
              logo_url: business.logo_url,
              bank_name: business.bank_name,
              bank_account_number: business.bank_account_number,
              customer_name: customerName || null,
              items: items.filter((i) => i.item_name.trim()),
              subtotal_ngn: subtotal,
              discount_ngn: discount || 0,
              delivery_fee_ngn: delivery || 0,
              total_ngn: total,
              amount_paid_ngn: effectivePaid,
              balance_ngn: balance,
              note: note || null,
              receipt_footer: business.receipt_footer,
              created_at: new Date().toISOString(),
            }}
          />
        </div>
      </div>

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
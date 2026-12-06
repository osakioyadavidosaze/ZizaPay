"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Business } from "@/lib/types";
import { naira } from "@/lib/format";
import {
  PAYSTACK_PUBLIC_KEY,
  PLAN_PRICES,
  makeReference,
  nairaToKobo,
  startPaystack,
  type PaystackResponse,
  type PlanKey,
} from "@/lib/paystack";
import { Spinner } from "@/components/ui";

const PERKS = [
  "Unlimited receipts & invoices",
  "Remove the 'Zazi Pay' watermark",
  "Unlock custom receipt themes",
  "Full monthly Profit & Loss CSV / PDF export",
];

export function UpgradeZaziPayModal({
  business,
  open,
  onClose,
  onUpgraded,
}: {
  business: Business;
  open: boolean;
  onClose: () => void;
  onUpgraded?: () => void;
}) {
  const [plan, setPlan] = useState<PlanKey>("monthly");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const supabase = createClient();

  useEffect(() => {
    if (!open) {
      setError(null);
      setLoading(false);
    }
  }, [open]);

  if (!open) return null;

  async function pay() {
    setError(null);
    setLoading(true);
    const reference = makeReference("ZAZI-PRO");
    const amount = PLAN_PRICES[plan];

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();
      if (userError) throw userError;

      // Record a pending payment row first.
      await supabase.from("zazipay_payments").insert({
        business_id: business.id,
        reference,
        plan,
        amount_ngn: amount,
        status: "pending",
      });

      await startPaystack({
        key: PAYSTACK_PUBLIC_KEY,
        email: user?.email || "shop@zazipay.app",
        amount: nairaToKobo(amount),
        currency: "NGN",
        ref: reference,
        metadata: {
          business_id: business.id,
          plan,
          custom_fields: [
            { display_name: "Business", variable_name: "business", value: business.business_name },
          ],
        },
        callback: function (response: PaystackResponse): void {
          void handleSuccess(response, reference);
        },
        onClose: function (): void {
          setLoading(false);
        },
      });
    } catch (e) {
      setLoading(false);
      setError(e instanceof Error ? e.message : "Could not start payment.");
    }
  }

  async function handleSuccess(
    response: PaystackResponse,
    reference: string,
  ) {
    try {
      if (response.status !== "success") {
        await supabase
          .from("zazipay_payments")
          .update({ status: "failed", paystack_data: response })
          .eq("reference", reference);
        setLoading(false);
        setError("Payment was not successful. Please try again.");
        return;
      }

      const verification = await fetch("/api/payments/paystack/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference }),
      });
      const result = await verification.json();
      if (!verification.ok) {
        throw new Error(result.error || "Could not verify payment.");
      }

      setLoading(false);
      onUpgraded?.();
      onClose();
    } catch (e) {
      setLoading(false);
      setError(e instanceof Error ? e.message : "Failed to confirm payment.");
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md animate-fade-in rounded-t-3xl border border-black/10 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-[#0d0d12] sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-xl font-black tracking-tight">
              Upgrade to{" "}
              <span className="bg-gradient-to-r from-emerald-500 to-violet-500 bg-clip-text text-transparent">
                Zazi Pay Pro
              </span>
            </h2>
            <p className="mt-1 text-sm opacity-70">
              For shop owners who mean business.
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-lg opacity-60 hover:opacity-100"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <ul className="mt-4 space-y-2">
          {PERKS.map((p) => (
            <li key={p} className="flex items-start gap-2 text-sm">
              <span className="mt-0.5 text-emerald-500">✓</span>
              <span>{p}</span>
            </li>
          ))}
        </ul>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <PlanCard
            active={plan === "monthly"}
            title="Monthly"
            price={PLAN_PRICES.monthly}
            onClick={() => setPlan("monthly")}
          />
          <PlanCard
            active={plan === "yearly"}
            title="Yearly"
            price={PLAN_PRICES.yearly}
            badge="Save 25%"
            onClick={() => setPlan("yearly")}
          />
        </div>

        {error ? (
          <p className="mt-3 rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-600 dark:text-rose-400">
            {error}
          </p>
        ) : null}

        <button
          onClick={pay}
          disabled={loading}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-violet-500 px-4 py-3 font-semibold text-white shadow-lg transition hover:scale-[1.02] disabled:opacity-60"
        >
          {loading ? (
            <Spinner label="Opening Paystack…" />
          ) : (
            `Pay ${naira(PLAN_PRICES[plan])} & activate`
          )}
        </button>
        <p className="mt-2 text-center text-[11px] opacity-60">
          Secured by Paystack · Live payment · Card, bank transfer, USSD & more
        </p>
      </div>
    </div>
  );
}

function PlanCard({
  active,
  title,
  price,
  badge,
  onClick,
}: {
  active: boolean;
  title: string;
  price: number;
  badge?: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`relative rounded-2xl border-2 p-4 text-left transition ${
        active
          ? "border-emerald-500 bg-emerald-500/5 shadow"
          : "border-black/10 dark:border-white/10"
      }`}
    >
      {badge ? (
        <span className="absolute -top-2 right-2 rounded-full bg-violet-500 px-2 py-0.5 text-[10px] font-bold text-white">
          {badge}
        </span>
      ) : null}
      <p className="text-sm font-semibold">{title}</p>
      <p className="mt-1 text-lg font-extrabold">{naira(price)}</p>
      <p className="text-xs opacity-60">/{title === "Monthly" ? "month" : "year"}</p>
    </button>
  );
}
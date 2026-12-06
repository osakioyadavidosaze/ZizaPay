import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ReceiptCard, type ReceiptCardData } from "@/components/ReceiptCard";
import type { PublicReceipt } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function PublicReceiptPage({
  searchParams,
}: {
  searchParams: { id?: string };
}) {
  const id = searchParams.id;
  if (!id) notFound();

  const supabase = await createClient();
  const { data } = await supabase
    .from("public_receipts")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!data) notFound();
  const r = data as PublicReceipt;

  const cardData: ReceiptCardData = {
    receipt_number: r.receipt_number,
    kind: r.kind,
    status: r.status,
    business_name: r.business_name,
    phone: r.phone,
    address: r.address,
    logo_url: r.logo_url,
    customer_name: r.customer_name,
    items: r.items,
    subtotal_ngn: r.subtotal_ngn,
    discount_ngn: r.discount_ngn,
    delivery_fee_ngn: r.delivery_fee_ngn,
    total_ngn: r.total_ngn,
    amount_paid_ngn: r.amount_paid_ngn,
    balance_ngn: r.balance_ngn,
    note: r.note,
    receipt_footer: r.receipt_footer,
    created_at: r.created_at,
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 px-4 py-8 text-gray-900 dark:from-obsidian dark:via-[#0b0b10] dark:to-black dark:text-gray-100">
      <div className="mx-auto max-w-md">
        <div className="mb-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-emerald-500 to-violet-500 text-white shadow-lg">
              ⚡
            </span>
            <span className="font-extrabold tracking-tight">
              Zazi<span className="text-emerald-500">Pay</span>
            </span>
          </Link>
          <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
            Verified receipt ✓
          </span>
        </div>

        <ReceiptCard data={cardData} />

        <p className="mt-4 text-center text-xs opacity-60">
          This receipt is verified and generated with Zazi Pay · Ziza Ecosystem
        </p>
      </div>
    </main>
  );
}
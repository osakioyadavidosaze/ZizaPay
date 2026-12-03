import type { LineItem, ReceiptKind, ReceiptStatus } from "@/lib/types";
import { formatDate, naira } from "@/lib/format";

export interface ReceiptCardData {
  receipt_number: string;
  kind: ReceiptKind;
  status: ReceiptStatus;
  business_name: string;
  phone: string | null;
  address: string | null;
  logo_url: string | null;
  bank_name?: string | null;
  bank_account_number?: string | null;
  customer_name: string | null;
  items: LineItem[];
  subtotal_ngn: number;
  discount_ngn: number;
  delivery_fee_ngn: number;
  total_ngn: number;
  amount_paid_ngn: number;
  balance_ngn: number;
  note: string | null;
  receipt_footer?: string | null;
  created_at: string;
}

/**
 * Branded, print-ready digital receipt / invoice card.
 * Keep styling self-contained (no external CSS) so html-to-image & print match.
 */
export function ReceiptCard({ data }: { data: ReceiptCardData }) {
  const isInvoice = data.kind === "invoice";
  const showBalance = isInvoice || data.balance_ngn > 0;
  const stampLabel = data.status === "paid" ? "PAID" : "BALANCE DUE";
  const stampColor =
    data.status === "paid"
      ? "text-emerald-600 border-emerald-500"
      : "text-rose-600 border-rose-500";

  return (
    <div
      className="mx-auto w-full max-w-md rounded-2xl border border-black/10 bg-white p-6 text-gray-900 shadow-xl"
      style={{ fontFamily: "var(--font-sans)" }}
    >
      {/* Header */}
      <div className="flex items-start gap-3 border-b border-dashed border-gray-300 pb-4">
        {data.logo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={data.logo_url}
            alt={data.business_name}
            className="h-14 w-14 rounded-xl object-cover"
          />
        ) : (
          <div className="grid h-14 w-14 place-items-center rounded-xl bg-gradient-to-br from-emerald-500 to-violet-500 text-2xl text-white">
            ⚡
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-extrabold leading-tight">
            {data.business_name}
          </h2>
          {data.phone ? (
            <p className="text-xs text-gray-500">Tel: {data.phone}</p>
          ) : null}
          {data.address ? (
            <p className="text-xs text-gray-500">{data.address}</p>
          ) : null}
        </div>
        <div className="text-right">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
            {isInvoice ? "Invoice" : "Receipt"}
          </p>
          <p className="text-sm font-bold">#{data.receipt_number}</p>
        </div>
      </div>

      {/* Meta */}
      <div className="flex items-center justify-between py-3 text-xs text-gray-600">
        <span>{formatDate(data.created_at)}</span>
        <span className="relative">
          <span
            className={`inline-block -rotate-3 rounded-md border-2 px-2 py-0.5 text-[11px] font-black uppercase tracking-wider ${stampColor}`}
          >
            {stampLabel}
          </span>
        </span>
      </div>

      {/* Customer */}
      {data.customer_name ? (
        <div className="mb-3 rounded-lg bg-gray-50 px-3 py-2 text-sm">
          <span className="text-gray-500">Billed to: </span>
          <span className="font-semibold">{data.customer_name}</span>
        </div>
      ) : null}

      {/* Items */}
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-gray-300 text-left text-xs uppercase text-gray-500">
            <th className="py-2">Item</th>
            <th className="py-2 text-center">Qty</th>
            <th className="py-2 text-right">Unit (₦)</th>
            <th className="py-2 text-right">Amount (₦)</th>
          </tr>
        </thead>
        <tbody>
          {data.items.map((it, i) => (
            <tr key={i} className="border-b border-gray-100">
              <td className="py-2 pr-2">{it.item_name}</td>
              <td className="py-2 text-center">{it.qty}</td>
              <td className="py-2 text-right">{naira(it.unit_price_ngn)}</td>
              <td className="py-2 text-right font-medium">
                {naira(it.qty * it.unit_price_ngn)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Totals */}
      <div className="mt-4 space-y-1 text-sm">
        <Row label="Subtotal" value={naira(data.subtotal_ngn)} />
        {data.discount_ngn > 0 ? (
          <Row label="Discount" value={`- ${naira(data.discount_ngn)}`} />
        ) : null}
        {data.delivery_fee_ngn > 0 ? (
          <Row label="Delivery" value={naira(data.delivery_fee_ngn)} />
        ) : null}
        <div className="flex justify-between border-t border-gray-300 pt-2 text-base font-extrabold">
          <span>Total</span>
          <span>{naira(data.total_ngn)}</span>
        </div>
        {showBalance ? (
          <>
            <Row label="Amount paid" value={naira(data.amount_paid_ngn)} />
            <div className="flex justify-between text-base font-extrabold text-rose-600">
              <span>Balance due</span>
              <span>{naira(data.balance_ngn)}</span>
            </div>
          </>
        ) : null}
      </div>

      {/* Bank details on invoices with a balance */}
      {showBalance &&
      data.bank_account_number &&
      data.status !== "paid" ? (
        <div className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
          <p className="font-semibold">Pay into:</p>
          <p>
            {data.bank_name ? `${data.bank_name} · ` : ""}
            {data.bank_account_number}
          </p>
        </div>
      ) : null}

      {data.note ? (
        <p className="mt-3 whitespace-pre-wrap text-xs text-gray-600">
          {data.note}
        </p>
      ) : null}

      {/* Footer */}
      <div className="mt-5 border-t border-dashed border-gray-300 pt-3 text-center">
        <p className="text-xs text-gray-500">
          {data.receipt_footer || "Generated with Zazi Pay"}
        </p>
        <p className="mt-1 text-[10px] font-semibold uppercase tracking-widest text-gray-400">
          Zazi Pay · Ziza Ecosystem
        </p>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-gray-600">
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}
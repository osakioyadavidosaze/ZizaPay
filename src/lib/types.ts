export type Plan = "free" | "monthly" | "yearly";
export type ReceiptKind = "receipt" | "invoice";
export type ReceiptStatus = "paid" | "unpaid" | "partial";
export type PaymentMethod = "transfer" | "cash" | "pos" | "paystack";
export type DebtStatus = "unpaid" | "partial" | "paid";
export type ExpenseCategory =
  | "restock"
  | "fuel"
  | "transport"
  | "rent_data"
  | "staff"
  | "other";

export interface LineItem {
  item_name: string;
  qty: number;
  unit_price_ngn: number;
}

export interface Business {
  id: string;
  owner_id: string;
  business_name: string;
  owner_name: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  logo_url: string | null;
  bank_name: string | null;
  bank_account_name: string | null;
  bank_account_number: string | null;
  receipt_footer: string | null;
  plan: Plan;
  plan_expires_at: string | null;
  receipt_counter: number;
  created_at: string;
  updated_at: string;
}

export interface Receipt {
  id: string;
  business_id: string;
  receipt_number: string;
  kind: ReceiptKind;
  status: ReceiptStatus;
  customer_id: string | null;
  customer_name: string | null;
  customer_phone: string | null;
  items: LineItem[];
  subtotal_ngn: number;
  discount_ngn: number;
  delivery_fee_ngn: number;
  total_ngn: number;
  amount_paid_ngn: number;
  balance_ngn: number;
  payment_method: PaymentMethod | null;
  note: string | null;
  created_at: string;
  updated_at: string;
}

export interface Customer {
  id: string;
  business_id: string;
  name: string;
  phone: string | null;
  created_at: string;
}

export interface Debt {
  id: string;
  business_id: string;
  customer_name: string;
  customer_phone: string | null;
  total_owed_ngn: number;
  amount_paid_ngn: number;
  due_date: string | null;
  notes: string | null;
  status: DebtStatus;
  created_at: string;
  updated_at: string;
}

export interface Expense {
  id: string;
  business_id: string;
  category: ExpenseCategory;
  description: string | null;
  amount_ngn: number;
  spent_at: string;
  created_at: string;
}

export interface ZazipayPayment {
  id: string;
  business_id: string;
  reference: string;
  plan: "monthly" | "yearly";
  amount_ngn: number;
  status: "pending" | "success" | "failed";
  paystack_data: unknown;
  created_at: string;
}

/** Public receipt shape returned by the public_receipts view. */
export interface PublicReceipt {
  id: string;
  receipt_number: string;
  kind: ReceiptKind;
  status: ReceiptStatus;
  customer_name: string | null;
  items: LineItem[];
  subtotal_ngn: number;
  discount_ngn: number;
  delivery_fee_ngn: number;
  total_ngn: number;
  amount_paid_ngn: number;
  balance_ngn: number;
  note: string | null;
  created_at: string;
  business_name: string;
  phone: string | null;
  address: string | null;
  logo_url: string | null;
  receipt_footer: string | null;
}
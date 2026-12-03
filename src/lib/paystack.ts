export const PAYSTACK_PUBLIC_KEY =
  process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY?.trim() ?? "";

export const PLAN_PRICES = {
  monthly: Number(process.env.NEXT_PUBLIC_ZIZA_PAID_PRICE_MONTHLY ?? 2000),
  yearly: Number(process.env.NEXT_PUBLIC_ZIZA_PAID_PRICE_YEARLY ?? 18000),
} as const;

export type PlanKey = keyof typeof PLAN_PRICES;

export interface PaystackConfig {
  key: string;
  email: string;
  amount: number; // in kobo
  currency?: string;
  ref: string;
  metadata?: Record<string, unknown>;
  callback: (response: PaystackResponse) => void;
  onClose: () => void;
}

export interface PaystackResponse {
  reference: string;
  status: string;
  trans: string;
  transaction: string;
  message?: string;
}

declare global {
  interface Window {
    PaystackPop?: {
      setup: (config: PaystackConfig) => { openIframe: () => void };
      new: (config: PaystackConfig) => { openIframe: () => void };
    };
  }
}

let paystackScriptPromise: Promise<void> | null = null;

/** Inject Paystack Inline JS once. */
export function loadPaystack(): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Paystack is browser-only."));
  }
  if (window.PaystackPop) return Promise.resolve();
  if (paystackScriptPromise) return paystackScriptPromise;

  paystackScriptPromise = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://js.paystack.co/v1/inline.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      paystackScriptPromise = null;
      reject(new Error("Failed to load Paystack script."));
    };
    document.body.appendChild(script);
  });

  return paystackScriptPromise;
}

/** Launch the Paystack inline checkout. */
export async function startPaystack(config: PaystackConfig): Promise<void> {
  if (!config.key) {
    throw new Error(
      "Paystack is not configured. Add NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY.",
    );
  }
  if (!config.ref) throw new Error("Payment reference is required.");
  if (!Number.isFinite(config.amount) || config.amount <= 0) {
    throw new Error("Payment amount must be greater than zero.");
  }

  await loadPaystack();
  const popup = window.PaystackPop;
  if (!popup) throw new Error("Paystack not available.");
  const handler = popup.setup(config);
  handler.openIframe();
}

export function nairaToKobo(naira: number): number {
  return Math.round(naira * 100);
}

export function makeReference(prefix = "ZP"): string {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `${prefix}-${Date.now()}-${rand}`;
}
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const { reference } = await request.json();
    if (!reference || typeof reference !== "string") {
      return NextResponse.json(
        { error: "Payment reference is required." },
        { status: 400 },
      );
    }

    const secretKey = process.env.PAYSTACK_SECRET_KEY?.trim();
    if (!secretKey) {
      return NextResponse.json(
        { error: "Paystack is not configured on the server." },
        { status: 500 },
      );
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { data: payment, error: paymentError } = await supabase
      .from("zazipay_payments")
      .select("*")
      .eq("reference", reference)
      .maybeSingle();
    if (paymentError || !payment) {
      return NextResponse.json(
        { error: "Payment record not found." },
        { status: 404 },
      );
    }

    const { data: business } = await supabase
      .from("businesses")
      .select("id, owner_id")
      .eq("id", payment.business_id)
      .maybeSingle();
    if (!business || business.owner_id !== user.id) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const verifyResponse = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      {
        headers: { Authorization: `Bearer ${secretKey}` },
        cache: "no-store",
      },
    );
    const verifyJson = await verifyResponse.json();
    if (!verifyResponse.ok) {
      return NextResponse.json(
        { error: verifyJson.message || "Paystack verification failed." },
        { status: 502 },
      );
    }

    const transaction = verifyJson.data;
    const amountInNgn = Number(transaction.amount) / 100;
    const transactionBusinessId =
      transaction.metadata?.business_id ?? transaction.metadata?.businessId;
    if (
      transaction.status !== "success" ||
      transactionBusinessId !== business.id ||
      amountInNgn !== Number(payment.amount_ngn) ||
      transaction.currency !== "NGN"
    ) {
      await supabase
        .from("zazipay_payments")
        .update({ status: "failed", paystack_data: transaction })
        .eq("reference", reference);
      return NextResponse.json(
        { error: "Payment could not be verified or did not match this account." },
        { status: 400 },
      );
    }

    const expires = new Date();
    if (payment.plan === "monthly") expires.setMonth(expires.getMonth() + 1);
    else expires.setFullYear(expires.getFullYear() + 1);

    const [{ error: paymentUpdateError }, { error: businessUpdateError }] =
      await Promise.all([
        supabase
          .from("zazipay_payments")
          .update({ status: "success", paystack_data: transaction })
          .eq("reference", reference),
        supabase
          .from("businesses")
          .update({ plan: payment.plan, plan_expires_at: expires.toISOString() })
          .eq("id", business.id),
      ]);

    if (paymentUpdateError || businessUpdateError) {
      return NextResponse.json(
        { error: "Payment verified but the plan update failed." },
        { status: 500 },
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Could not verify Paystack payment.",
      },
      { status: 500 },
    );
  }
}

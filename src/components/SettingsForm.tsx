"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Business } from "@/lib/types";
import { hasActivePlan } from "@/lib/plan";
import { naira } from "@/lib/format";
import { UpgradeZaziPayModal } from "@/components/UpgradeZaziPayModal";
import { Card, Spinner } from "@/components/ui";

export function SettingsForm({ business }: { business: Business }) {
  const router = useRouter();
  const supabase = createClient();
  const fileRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    business_name: business.business_name,
    owner_name: business.owner_name ?? "",
    phone: business.phone ?? "",
    email: business.email ?? "",
    address: business.address ?? "",
    logo_url: business.logo_url ?? "",
    bank_name: business.bank_name ?? "",
    bank_account_name: business.bank_account_name ?? "",
    bank_account_number: business.bank_account_number ?? "",
    receipt_footer: business.receipt_footer ?? "Generated with Zazi Pay",
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showUpgrade, setShowUpgrade] = useState(false);

  const pro = hasActivePlan(business);

  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function uploadLogo(file: File) {
    setError(null);
    setMsg(null);
    setUploading(true);
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || "png";
      const path = `${business.owner_id}/${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("zazipay-logos")
        .upload(path, file, { upsert: true, contentType: file.type });
      if (upErr) throw upErr;

      const { data } = supabase.storage
        .from("zazipay-logos")
        .getPublicUrl(path);

      set("logo_url", data.publicUrl);
      setMsg("Logo uploaded. Save changes to apply.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMsg(null);
    setSaving(true);
    const { error: upErr } = await supabase
      .from("businesses")
      .update({
        business_name: form.business_name.trim() || "My Shop",
        owner_name: form.owner_name.trim() || null,
        phone: form.phone.trim() || null,
        email: form.email.trim() || null,
        address: form.address.trim() || null,
        logo_url: form.logo_url.trim() || null,
        bank_name: form.bank_name.trim() || null,
        bank_account_name: form.bank_account_name.trim() || null,
        bank_account_number: form.bank_account_number.trim() || null,
        receipt_footer: form.receipt_footer.trim() || "Generated with Zazi Pay",
      })
      .eq("id", business.id);
    setSaving(false);
    if (upErr) {
      setError(upErr.message);
      return;
    }
    setMsg("Settings saved ✓");
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold">Business settings</h1>
        <p className="text-sm opacity-70">
          Your logo, contact & bank details appear on receipts and reminders.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <form onSubmit={save} className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="grid h-20 w-20 place-items-center overflow-hidden rounded-2xl border border-black/10 bg-black/5 dark:border-white/10 dark:bg-white/5">
                {form.logo_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={form.logo_url} alt="logo" className="h-full w-full object-cover" />
                ) : (
                  <span className="text-2xl">⚡</span>
                )}
              </div>
              <div>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) uploadLogo(f);
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading}
                  className="rounded-xl bg-violet-500 px-4 py-2 text-sm font-semibold text-white shadow disabled:opacity-60"
                >
                  {uploading ? "Uploading…" : "Upload logo"}
                </button>
                {form.logo_url ? (
                  <button
                    type="button"
                    onClick={() => set("logo_url", "")}
                    className="ml-2 text-sm text-rose-500"
                  >
                    Remove
                  </button>
                ) : null}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Business name" value={form.business_name} onChange={(v) => set("business_name", v)} />
              <Field label="Owner name" value={form.owner_name} onChange={(v) => set("owner_name", v)} />
              <Field label="Phone" value={form.phone} onChange={(v) => set("phone", v)} />
              <Field label="Email" value={form.email} onChange={(v) => set("email", v)} />
            </div>
            <Field label="Address" value={form.address} onChange={(v) => set("address", v)} />

            <div>
              <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide opacity-60">
                Bank details (for invoices & reminders)
              </h3>
              <div className="grid gap-3 sm:grid-cols-3">
                <Field label="Bank name" value={form.bank_name} onChange={(v) => set("bank_name", v)} />
                <Field label="Account name" value={form.bank_account_name} onChange={(v) => set("bank_account_name", v)} />
                <Field label="Account number" value={form.bank_account_number} onChange={(v) => set("bank_account_number", v)} />
              </div>
            </div>

            <Field label="Receipt footer note" value={form.receipt_footer} onChange={(v) => set("receipt_footer", v)} />

            {error ? (
              <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-600 dark:text-rose-400">
                {error}
              </p>
            ) : null}
            {msg ? (
              <p className="rounded-lg bg-emerald-500/10 px-3 py-2 text-sm text-emerald-600 dark:text-emerald-400">
                {msg}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={saving}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-violet-500 px-4 py-3 font-semibold text-white shadow disabled:opacity-60 sm:w-auto"
            >
              {saving ? <Spinner label="Saving…" /> : "Save changes"}
            </button>
          </form>
        </Card>

        <div className="space-y-4">
          <Card>
            <h3 className="font-semibold">Plan</h3>
            <p className="mt-1 text-sm opacity-70">
              {pro
                ? `Zazi Pay ${business.plan === "yearly" ? "Yearly" : "Monthly"} Pro`
                : "Free plan"}
            </p>
            {business.plan_expires_at ? (
              <p className="text-xs opacity-60">
                {pro ? "Renews / expires" : "Expired"}:{" "}
                {new Date(business.plan_expires_at).toLocaleDateString("en-NG")}
              </p>
            ) : null}
            {pro ? (
              <p className="mt-2 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                ✓ Pro features unlocked
              </p>
            ) : (
              <button
                onClick={() => setShowUpgrade(true)}
                className="mt-3 w-full rounded-xl bg-gradient-to-r from-emerald-500 to-violet-500 px-4 py-2.5 text-sm font-semibold text-white shadow"
              >
                Upgrade · from {naira(2000)}/mo
              </button>
            )}
          </Card>

          <Card>
            <h3 className="font-semibold">Account</h3>
            <p className="mt-1 break-all text-xs opacity-60">
              Owner ID: {business.owner_id}
            </p>
            <p className="mt-1 text-xs opacity-60">
              Receipt counter: {business.receipt_counter}
            </p>
          </Card>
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

function Field({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <label className="mb-1 block text-sm font-medium">{label}</label>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-black/10 bg-white/80 px-3 py-2.5 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 dark:border-white/10 dark:bg-black/30"
      />
    </div>
  );
}
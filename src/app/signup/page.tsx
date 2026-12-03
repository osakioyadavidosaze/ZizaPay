"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthLayout } from "@/components/AuthLayout";
import { createClient } from "@/lib/supabase/client";
import { Spinner } from "@/components/ui";

export default function SignupPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    const supabase = createClient();

    const uname = username.trim().replace(/\s+/g, "");
    const emailToUse = email.trim()
      ? email.trim()
      : `${uname}@login.ziza.invalid`;

    const { data, error: signUpError } = await supabase.auth.signUp({
      email: emailToUse,
      password,
      options: {
        data: {
          username: uname,
          business_name: businessName.trim() || `${uname}'s Shop`,
          phone: phone.trim() || null,
        },
      },
    });

    if (signUpError) {
      setLoading(false);
      setError(signUpError.message);
      return;
    }

    // If email confirmation is disabled, data.session exists -> go straight in.
    // The DB trigger (handle_new_user) auto-creates the business profile.
    if (data.session) {
      router.push("/dashboard");
      router.refresh();
      return;
    }

    setLoading(false);
    setInfo(
      "Account created! Check your email to confirm, then log in. Your shop profile is ready.",
    );
  }

  return (
    <AuthLayout
      title="Create your shop"
      subtitle="Sign up with a username — no email verification needed to start."
      footer={
        <>
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-emerald-600 dark:text-emerald-400"
          >
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-3">
        <div>
          <label className="mb-1 block text-sm font-medium">Username</label>
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            placeholder="e.g. blessedshop"
            className="w-full rounded-xl border border-black/10 bg-white/80 px-3 py-2.5 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 dark:border-white/10 dark:bg-black/30"
          />
          <p className="mt-1 text-xs opacity-60">
            We&apos;ll use <code>{username || "username"}@login.ziza.invalid</code>{" "}
            if you leave email blank.
          </p>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">
            Business name
          </label>
          <input
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            required
            placeholder="e.g. Blessed Fabrics & More"
            className="w-full rounded-xl border border-black/10 bg-white/80 px-3 py-2.5 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 dark:border-white/10 dark:bg-black/30"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-sm font-medium">
              Email (optional)
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@email.com"
              className="w-full rounded-xl border border-black/10 bg-white/80 px-3 py-2.5 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 dark:border-white/10 dark:bg-black/30"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">
              Phone (optional)
            </label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0803…"
              className="w-full rounded-xl border border-black/10 bg-white/80 px-3 py-2.5 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 dark:border-white/10 dark:bg-black/30"
            />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            placeholder="At least 6 characters"
            className="w-full rounded-xl border border-black/10 bg-white/80 px-3 py-2.5 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 dark:border-white/10 dark:bg-black/30"
          />
        </div>
        {error ? (
          <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-600 dark:text-rose-400">
            {error}
          </p>
        ) : null}
        {info ? (
          <p className="rounded-lg bg-emerald-500/10 px-3 py-2 text-sm text-emerald-600 dark:text-emerald-400">
            {info}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-violet-500 px-4 py-3 font-semibold text-white shadow-lg transition hover:scale-[1.02] disabled:opacity-60"
        >
          {loading ? <Spinner label="Creating account…" /> : "Create free account"}
        </button>
      </form>
    </AuthLayout>
  );
}
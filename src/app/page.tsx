import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect("/dashboard");

  return (
    <main className="relative min-h-screen overflow-hidden bg-gradient-to-br from-gray-50 via-white to-gray-100 text-gray-900 dark:from-obsidian dark:via-[#0b0b10] dark:to-black dark:text-gray-100">
      <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-emerald-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-violet-500/20 blur-3xl" />

      <div className="relative mx-auto flex min-h-screen max-w-6xl flex-col px-6 py-8">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-emerald-500 to-violet-500 text-white shadow-lg">
              ⚡
            </span>
            <span className="text-lg font-extrabold tracking-tight">
              Zazi<span className="text-emerald-500">Pay</span>
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-xl px-3 py-2 text-sm font-medium hover:bg-black/5 dark:hover:bg-white/5"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="rounded-xl bg-gradient-to-r from-emerald-500 to-violet-500 px-4 py-2 text-sm font-semibold text-white shadow-lg transition hover:scale-105"
            >
              Get started
            </Link>
          </div>
        </header>

        <section className="flex flex-1 flex-col items-center justify-center py-16 text-center">
          <span className="mb-4 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
            The Ziza Ecosystem · Built for Nigeria 🇳🇬
          </span>
          <h1 className="max-w-3xl text-4xl font-black leading-tight tracking-tight sm:text-6xl">
            Smart receipts in{" "}
            <span className="bg-gradient-to-r from-emerald-500 to-violet-500 bg-clip-text text-transparent">
              10 seconds
            </span>
            .
          </h1>
          <p className="mt-5 max-w-xl text-base opacity-70 sm:text-lg">
            Generate branded receipts & invoices, track customer debt ("Pay Me
            Later"), and know your daily profit — all from your phone. No
            paperwork. No wahala.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/signup"
              className="rounded-2xl bg-gradient-to-r from-emerald-500 to-violet-500 px-8 py-3 font-semibold text-white shadow-xl transition hover:scale-105"
            >
              Create free account
            </Link>
            <Link
              href="/login"
              className="rounded-2xl border border-black/10 bg-white/60 px-8 py-3 font-semibold shadow backdrop-blur transition hover:scale-105 dark:border-white/10 dark:bg-white/5"
            >
              I already have an account
            </Link>
          </div>

          <div className="mt-16 grid w-full max-w-4xl gap-4 sm:grid-cols-3">
            {[
              { t: "Branded Receipts", d: "Logo, Naira items, PAID stamp, WhatsApp & PDF share.", i: "🧾" },
              { t: "Debt Ledger", d: "Track who owes you & send polite reminders in 1 tap.", i: "💳" },
              { t: "Daily Books", d: "Revenue, expenses & profit/loss at a glance.", i: "📊" },
            ].map((f) => (
              <div
                key={f.t}
                className="rounded-2xl border border-black/10 bg-white/70 p-5 text-left shadow-glass backdrop-blur-xl dark:border-white/10 dark:bg-white/5"
              >
                <div className="text-2xl">{f.i}</div>
                <h3 className="mt-3 font-bold">{f.t}</h3>
                <p className="mt-1 text-sm opacity-70">{f.d}</p>
              </div>
            ))}
          </div>
        </section>

        <footer className="py-6 text-center text-xs opacity-60">
          Zazi Pay · Ziza Pay · Ziza Ecosystem
        </footer>
      </div>
    </main>
  );
}
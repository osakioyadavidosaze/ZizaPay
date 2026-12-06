"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ThemeToggle } from "@/components/ThemeToggle";
import type { Business } from "@/lib/types";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: "📊" },
  { href: "/receipts/new", label: "New Receipt", icon: "🧾" },
  { href: "/debts", label: "Debts", icon: "💳" },
  { href: "/settings", label: "Settings", icon: "⚙️" },
];

export function AppShell({
  business,
  children,
}: {
  business: Business;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 text-gray-900 dark:from-obsidian dark:via-[#0b0b10] dark:to-black dark:text-gray-100">
      <header className="sticky top-0 z-30 border-b border-black/10 bg-white/70 backdrop-blur-xl dark:border-white/10 dark:bg-black/40">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <Link href="/dashboard" className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-emerald-500 to-violet-500 text-white shadow-lg">
              ⚡
            </span>
            <span className="font-extrabold tracking-tight">
              Zazi<span className="text-emerald-500">Pay</span>
            </span>
          </Link>
          <span className="ml-2 hidden truncate rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-600 sm:inline dark:text-emerald-400">
            {business.business_name}
            {business.plan !== "free" ? " · PRO" : ""}
          </span>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <button
              onClick={signOut}
              className="hidden rounded-xl border border-black/10 bg-white/60 px-3 py-2 text-sm font-medium shadow-sm transition hover:scale-105 sm:inline-block dark:border-white/10 dark:bg-white/5"
            >
              Log out
            </button>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              type="button"
              aria-label="Toggle mobile menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-black/10 bg-white/60 text-lg shadow-sm backdrop-blur transition hover:scale-105 sm:hidden dark:border-white/10 dark:bg-white/5"
            >
              {mobileMenuOpen ? "✕" : "☰"}
            </button>
          </div>
        </div>
        <nav className="mx-auto hidden max-w-6xl gap-1 overflow-x-auto px-3 pb-2 sm:flex">
          {NAV.map((item) => {
            const active =
              item.href === "/receipts/new"
                ? pathname.startsWith("/receipts")
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`whitespace-nowrap rounded-xl px-3 py-2 text-sm font-medium transition ${
                  active
                    ? "bg-gradient-to-r from-emerald-500 to-violet-500 text-white shadow"
                    : "hover:bg-black/5 dark:hover:bg-white/5"
                }`}
              >
                <span className="mr-1">{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </nav>

        {mobileMenuOpen && (
          <nav className="border-t border-black/10 bg-white/95 px-4 py-3 sm:hidden backdrop-blur-xl dark:border-white/10 dark:bg-black/95">
            <div className="mb-3 flex items-center justify-between">
              <span className="truncate rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                {business.business_name}
                {business.plan !== "free" ? " · PRO" : ""}
              </span>
            </div>
            <div className="flex flex-col gap-1">
              {NAV.map((item) => {
                const active =
                  item.href === "/receipts/new"
                    ? pathname.startsWith("/receipts")
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                      active
                        ? "bg-gradient-to-r from-emerald-500 to-violet-500 text-white shadow"
                        : "hover:bg-black/5 dark:hover:bg-white/5"
                    }`}
                  >
                    <span className="mr-2 text-base">{item.icon}</span>
                    {item.label}
                  </Link>
                );
              })}
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  signOut();
                }}
                className="mt-2 w-full rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2.5 text-left text-sm font-medium text-red-600 transition hover:bg-red-500/20 dark:text-red-400"
              >
                🚪 Log out
              </button>
            </div>
          </nav>
        )}
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
      <footer className="mx-auto max-w-6xl px-4 py-8 text-center text-xs opacity-60">
        Zazi Pay · Ziza Ecosystem · Built for Nigerian small businesses
      </footer>
    </div>
  );
}
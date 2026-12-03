"use client";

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
              className="rounded-xl border border-black/10 bg-white/60 px-3 py-2 text-sm font-medium shadow-sm transition hover:scale-105 dark:border-white/10 dark:bg-white/5"
            >
              Log out
            </button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-3 pb-2">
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
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
      <footer className="mx-auto max-w-6xl px-4 py-8 text-center text-xs opacity-60">
        Zazi Pay · Ziza Ecosystem · Built for Nigerian small businesses
      </footer>
    </div>
  );
}
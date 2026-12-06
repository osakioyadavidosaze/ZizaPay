import type { ReactNode } from "react";

export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-2xl border border-black/10 bg-white/70 p-5 shadow-glass backdrop-blur-xl dark:border-white/10 dark:bg-white/5 ${className}`}
    >
      {children}
    </div>
  );
}

export function StatCard({
  label,
  value,
  accent = "emerald",
  hint,
}: {
  label: string;
  value: string;
  accent?: "emerald" | "violet" | "rose" | "amber";
  hint?: string;
}) {
  const accents: Record<string, string> = {
    emerald: "from-emerald-500/20 to-emerald-500/0 text-emerald-600 dark:text-emerald-400",
    violet: "from-violet-500/20 to-violet-500/0 text-violet-600 dark:text-violet-400",
    rose: "from-rose-500/20 to-rose-500/0 text-rose-600 dark:text-rose-400",
    amber: "from-amber-500/20 to-amber-500/0 text-amber-600 dark:text-amber-400",
  };
  return (
    <div
      className={`rounded-2xl border border-black/10 bg-gradient-to-br p-4 shadow-glass backdrop-blur-xl dark:border-white/10 ${accents[accent]}`}
    >
      <p className="text-xs font-medium uppercase tracking-wide opacity-80">
        {label}
      </p>
      <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
        {value}
      </p>
      {hint ? <p className="mt-1 text-xs opacity-70">{hint}</p> : null}
    </div>
  );
}

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex items-center gap-2 text-sm opacity-80">
      <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
      {label ? <span>{label}</span> : null}
    </div>
  );
}
"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

export function ThemeToggle() {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const current = resolvedTheme ?? theme ?? "dark";
  const isDark = current === "dark";

  return (
    <button
      type="button"
      aria-label="Toggle dark / light mode"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-black/10 bg-white/60 text-lg shadow-sm backdrop-blur transition hover:scale-105 dark:border-white/10 dark:bg-white/5"
    >
      {mounted && isDark ? "\u2600\ufe0f" : "\ud83c\udf19"}
    </button>
  );
}
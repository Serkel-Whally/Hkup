"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "../providers";

export function ThemeToggle() {
  const { resolvedTheme, mounted, cycleTheme } = useTheme();
  const isDark = mounted && resolvedTheme === "dark";
  const Icon = isDark ? Moon : Sun;
  const label = isDark ? "Switch to light mode" : "Switch to dark mode";

  return (
    <button
      type="button"
      onClick={cycleTheme}
      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 transition hover:border-sky-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
      aria-label={label}
      title={label}
    >
      <Icon aria-hidden="true" size={18} />
    </button>
  );
}

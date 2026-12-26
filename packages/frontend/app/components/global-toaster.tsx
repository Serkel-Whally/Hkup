"use client";

import { Toaster } from "sonner";
import { useTheme } from "../providers";

export function GlobalToaster() {
  const { resolvedTheme } = useTheme();
  return (
    <Toaster
      theme={resolvedTheme}
      position="top-right"
      expand={false}
      closeButton
      richColors
      offset={16}
      toastOptions={{
        duration: 4000,
        classNames: {
          toast: "border border-slate-200 bg-white text-slate-800 shadow-lg dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100",
          title: "font-semibold text-slate-900 dark:text-slate-50",
          description: "text-slate-600 dark:text-slate-300",
          actionButton: "bg-sky-600 text-white",
          cancelButton: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200",
        },
      }}
    />
  );
}

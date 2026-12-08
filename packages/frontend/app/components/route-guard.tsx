"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { clearAuthSession } from "@/app/lib/auth";

const API_URL = "/backend";
const PROTECTED_ROOTS = [
  "/dashboard", "/checkout", "/payment", "/transactions",
  "/wallet", "/profile", "/settings", "/notifications",
];

function isProtectedPath(pathname: string) {
  return PROTECTED_ROOTS.some((root) => pathname === root || pathname.startsWith(root + "/"));
}

export function RouteGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [checkedPath, setCheckedPath] = useState("");

  useEffect(() => {
    let active = true;

    if (!isProtectedPath(pathname)) {
      setCheckedPath(pathname);
      return () => { active = false; };
    }

    setCheckedPath("");
    const target = typeof window !== "undefined"
      ? window.location.pathname + window.location.search + window.location.hash
      : pathname;

    // The HttpOnly session cookie is the source of truth. Do not require a
    // JavaScript-readable token or localStorage marker before checking it.
    fetch(`${API_URL}/api/auth/me`, {
      method: "GET",
      cache: "no-store",
      credentials: "include",
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("Session is no longer valid");
        const data = await response.json().catch(() => ({}));
        if (!data.user) throw new Error("Session could not be verified");
        if (active) setCheckedPath(pathname);
      })
      .catch(() => {
        if (!active) return;
        clearAuthSession();
        router.replace(`/login?next=${encodeURIComponent(target)}`);
      });

    return () => { active = false; };
  }, [pathname, router]);

  if (isProtectedPath(pathname) && checkedPath !== pathname) {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-50 px-5 text-slate-600">
        <div className="text-center" role="status" aria-live="polite">
          <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-2 border-sky-200 border-t-sky-600" />
          <p className="text-sm font-semibold">Verifying your session…</p>
        </div>
      </main>
    );
  }

  return <>{children}</>;
}

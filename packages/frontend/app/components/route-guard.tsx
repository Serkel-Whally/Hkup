"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { clearAuthSession, getSafeNextPath, isGuestOnlyPath, isProtectedPath } from "@/app/lib/auth";

const API_URL = "/backend";
const RECHECK_AFTER_MS = 30_000;

async function hasValidSession() {
  try {
    const response = await fetch(`${API_URL}/api/auth/me`, { method: "GET", cache: "no-store", credentials: "include" });
    if (!response.ok) return false;
    const data = await response.json().catch(() => ({}));
    return Boolean(data.user);
  } catch {
    return false;
  }
}

export function RouteGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [checkedPath, setCheckedPath] = useState("");
  const [recheck, setRecheck] = useState(0);
  const lastCheck = useRef(0);
  const protectedPath = isProtectedPath(pathname);
  const guestOnly = isGuestOnlyPath(pathname);

  useEffect(() => {
    let active = true;

    if (!protectedPath && !guestOnly) {
      setCheckedPath(pathname);
      return () => { active = false; };
    }

    setCheckedPath("");
    const target = window.location.pathname + window.location.search + window.location.hash;

    hasValidSession().then((valid) => {
      if (!active) return;
      lastCheck.current = Date.now();
      if (guestOnly) {
        if (valid) router.replace(getSafeNextPath(new URLSearchParams(window.location.search).get("next")));
        else setCheckedPath(pathname);
        return;
      }
      if (valid) {
        setCheckedPath(pathname);
      } else {
        clearAuthSession();
        router.replace(`/login?next=${encodeURIComponent(target)}`);
      }
    });

    return () => { active = false; };
  }, [pathname, protectedPath, guestOnly, recheck, router]);

  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) setRecheck((n) => n + 1);
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  useEffect(() => {
    if (!protectedPath) return;
    const onVisible = () => {
      if (document.visibilityState !== "visible" || Date.now() - lastCheck.current < RECHECK_AFTER_MS) return;
      hasValidSession().then((valid) => {
        lastCheck.current = Date.now();
        if (valid) return;
        clearAuthSession();
        router.replace(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
      });
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [protectedPath, router]);

  if ((protectedPath || guestOnly) && checkedPath !== pathname) {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-50 px-5 text-slate-600">
        <div className="text-center" role="status" aria-live="polite">
          <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-2 border-sky-200 border-t-sky-600" />
          <p className="text-sm font-semibold">{guestOnly ? "Loading…" : "Verifying your session…"}</p>
        </div>
      </main>
    );
  }

  return <>{children}</>;
}

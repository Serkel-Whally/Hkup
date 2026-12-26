"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/app/components/dashboard-shell";
import {
  CheckCircle2, ChevronRight, CreditCard, Headphones, Settings2,
  ShoppingBag, ShieldCheck, UserRound, Wallet,
} from "lucide-react";
import { getAuthSession } from "@/app/lib/auth";

type ProfileUser = { name: string; email: string; phone: string };

const profileItems = [
  { href: "/settings", icon: Settings2, title: "Account", description: "Manage your account and preferences" },
  { href: "/wallet", icon: Wallet, title: "Wallet", description: "View your balance and wallet activity" },
  { href: "/buy-data", icon: ShoppingBag, title: "Buy Data", description: "Purchase data bundles for any network" },
  { href: "/transactions", icon: CreditCard, title: "Transaction", description: "View your purchases and payment history" },
  { href: "/terms", icon: ShieldCheck, title: "Terms & Conditions", description: "Read the terms for using CelluLite Data" },
];

export default function ProfilePage() {
  const [user, setUser] = useState<ProfileUser>({ name: "Customer", email: "", phone: "" });

  useEffect(() => {
    const session = getAuthSession();
    if (session?.user) {
      setUser({
        name: session.user.name || "Customer",
        email: session.user.email || "",
        phone: session.user.phone || "",
      });
    }
  }, []);

  const initials = user.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "C";

  return (
    <DashboardShell active="/profile">
      <main className="mx-auto max-w-4xl space-y-6 pb-12">
        <header className="pt-2">
          <p className="text-sm font-bold uppercase tracking-[.2em] text-cyan-700 dark:text-cyan-300">Your account</p>
          <h1 className="mt-2 text-4xl font-bold tracking-tight text-slate-950 dark:text-white">Profile</h1>
          <p className="mt-2 text-lg text-slate-500 dark:text-slate-400">Manage your CelluLite Data account and services.</p>
        </header>

        <section className="overflow-hidden rounded-[30px] border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0b1014]">
          <div
            className="relative flex min-h-[142px] items-start justify-center overflow-hidden bg-[#eaf3f5] px-5 pt-7 dark:bg-[#10191d]"
            style={{ backgroundImage: "radial-gradient(circle at 18px 18px, rgba(100,116,139,.15) 1.5px, transparent 2px), radial-gradient(circle at 54px 48px, rgba(100,116,139,.12) 2px, transparent 2.5px), linear-gradient(135deg, rgba(14,165,233,.07), transparent 55%)", backgroundSize: "42px 42px, 68px 68px, 100% 100%" }}
          >
            <div className="rounded-full border border-slate-300/70 bg-white/85 px-5 py-3 text-base text-slate-600 shadow-sm backdrop-blur dark:border-slate-600/60 dark:bg-[#202a2d]/90 dark:text-slate-300">Welcome to your profile.</div>
          </div>
          <div className="relative px-5 pb-7 text-center sm:px-8">
            <div className="-mt-14 flex justify-center">
              <div aria-label={`${user.name} avatar`} className="grid h-28 w-28 place-items-center rounded-full border-[5px] border-white bg-gradient-to-br from-cyan-700 to-sky-500 text-3xl font-semibold tracking-wide text-white shadow-lg dark:border-[#0b1014]">{initials}</div>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              <h2 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white">{user.name}</h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"><CheckCircle2 size={13} /> Active account</span>
            </div>
            <p className="mt-2 text-base text-slate-500 dark:text-slate-400">{user.email || "Your CelluLite Data account"}</p>
            {user.phone && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{user.phone}</p>}
          </div>
        </section>

        <section className="overflow-hidden rounded-[30px] border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0b1014]">
          <div className="divide-y divide-slate-100 px-4 dark:divide-slate-800 sm:px-5">
            {profileItems.map(({ href, icon: Icon, title, description }) => (
              <Link key={href} href={href} className="group flex min-h-[88px] items-center gap-4 px-1 py-4 transition hover:bg-slate-50/80 dark:hover:bg-white/[.035] sm:px-2">
                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"><Icon size={24} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-lg font-semibold text-slate-900 dark:text-white">{title}</span>
                  <span className="mt-2 block text-base text-slate-500 dark:text-slate-400">{description}</span>
                </span>
                <ChevronRight size={22} className="shrink-0 text-slate-400 transition group-hover:translate-x-0.5" />
              </Link>
            ))}
          </div>
        </section>

        <section className="overflow-hidden rounded-[30px] border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0b1014]">
          <div className="flex items-center gap-4 px-5 py-5 sm:px-7">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"><Headphones size={25} /></span>
            <div><h2 className="text-xl font-bold text-slate-900 dark:text-white">Support</h2><p className="mt-2 text-base text-slate-500 dark:text-slate-400">We're here whenever you need a hand.</p></div>
          </div>
          <div className="border-t border-slate-100 px-4 dark:border-slate-800 sm:px-5">
            <Link href="/support" className="group flex min-h-[88px] items-center gap-4 px-1 py-4 transition hover:bg-slate-50/80 dark:hover:bg-white/[.035] sm:px-2">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"><Headphones size={24} /></span>
              <span className="min-w-0 flex-1"><span className="block text-lg font-semibold text-slate-900 dark:text-white">Help centre</span><span className="mt-2 block text-base text-slate-500 dark:text-slate-400">Get help with orders, payments and your account</span></span>
              <ChevronRight size={22} className="shrink-0 text-slate-400 transition group-hover:translate-x-0.5" />
            </Link>
          </div>
        </section>
      </main>
    </DashboardShell>
  );
}
